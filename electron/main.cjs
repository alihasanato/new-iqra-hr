// Electron main process for IQRA HR Desktop Application
const { app, BrowserWindow, dialog, ipcMain, Menu } = require("electron");
const { autoUpdater } = require("electron-updater");
const fs = require("fs");
const path = require("path");
const net = require("net");

let mainWindow;
let appUrl;
let updateStatus = { state: "idle" };

autoUpdater.autoDownload = false;
autoUpdater.autoInstallOnAppQuit = true;
autoUpdater.allowPrerelease = false;

function setUpdateStatus(state, details = {}) {
  updateStatus = { state, ...details };
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("app-update-status", updateStatus);
  }
}

autoUpdater.on("checking-for-update", () => setUpdateStatus("checking"));
autoUpdater.on("update-available", (info) =>
  setUpdateStatus("available", { version: info.version }),
);
autoUpdater.on("update-not-available", (info) =>
  setUpdateStatus("not-available", { version: info.version }),
);
autoUpdater.on("download-progress", (progress) =>
  setUpdateStatus("downloading", {
    version: autoUpdater.updateInfo?.version,
    percent: Math.round(progress.percent),
  }),
);
autoUpdater.on("update-downloaded", (info) =>
  setUpdateStatus("downloaded", { version: info.version }),
);
autoUpdater.on("error", (error) =>
  setUpdateStatus("error", { message: error.message }),
);

ipcMain.handle("app-update-get-status", () => updateStatus);
ipcMain.handle("app-get-version", () => app.getVersion());
ipcMain.handle("app-update-check", async () => {
  if (!app.isPackaged) {
    setUpdateStatus("not-available", { version: app.getVersion() });
    return updateStatus;
  }
  try {
    await autoUpdater.checkForUpdates();
    return updateStatus;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Update check failed.";
    setUpdateStatus("error", { message });
    return updateStatus;
  }
});
ipcMain.handle("app-update-download", async () => {
  if (!app.isPackaged || updateStatus.state !== "available") {
    throw new Error("There is no available update to download.");
  }
  return autoUpdater.downloadUpdate();
});
ipcMain.handle("app-update-install", () => {
  if (updateStatus.state !== "downloaded") {
    throw new Error("The update has not finished downloading.");
  }
  autoUpdater.quitAndInstall();
});

function getAvailablePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      if (!address || typeof address === "string") {
        probe.close();
        reject(new Error("Could not determine an available local port."));
        return;
      }

      probe.close((error) => {
        if (error) {
          reject(error);
        } else {
          resolve(address.port);
        }
      });
    });
  });
}

function getStartupErrorMessage(error, configPath) {
  const message = error instanceof Error ? error.message : String(error);
  const isSrvLookupError =
    (error &&
      typeof error === "object" &&
      "syscall" in error &&
      error.syscall === "querySrv") ||
    message.includes("querySrv");

  if (isSrvLookupError) {
    return `${message}\n\nThe app loaded MONGODB_URI, but this computer could not resolve the MongoDB Atlas DNS record. Check that the hostname in this file matches the connection string in Atlas:\n${configPath}\n\nIf the hostname is correct, try another network or DNS resolver, or use the standard (mongodb://) connection string from Atlas instead of the SRV (mongodb+srv://) string. This error occurs before MongoDB checks the username or password.`;
  }

  if (message.includes("INITIAL_ADMIN_PASSWORD")) {
    return `${message}\n\nAdd INITIAL_ADMIN_PASSWORD to:\n${configPath}`;
  }

  return message;
}

async function startBackend() {
  const configPath = path.join(app.getPath("userData"), ".env");
  require("dotenv").config({ path: configPath });

  if (!process.env.MONGODB_URI || !process.env.MONGODB_URI.trim()) {
    if (!fs.existsSync(configPath)) {
      fs.writeFileSync(
        configPath,
        "MONGODB_URI=\nMONGODB_DB_NAME=iqra_hr\nINITIAL_ADMIN_PASSWORD=\n",
        { flag: "wx" },
      );
    }

    throw new Error(
      `MongoDB is not configured. Edit this file, then restart the app:\n${configPath}\n\nSet MONGODB_URI and MONGODB_DB_NAME. Set INITIAL_ADMIN_PASSWORD only when creating a new database.`,
    );
  }

  const port = String(await getAvailablePort());
  process.env.NODE_ENV = "production";
  process.env.HOST = "127.0.0.1";
  process.env.PORT = port;
  process.env.IQRA_APP_PATH = app.getAppPath();
  process.env.IQRA_WEB_PATH = path.join(app.getAppPath(), "app-build");
  process.env.IQRA_ELECTRON = "true";

  const { serverReady } = require(
    path.join(app.getAppPath(), "app-build", "server.cjs"),
  );
  await serverReady;

  return `http://127.0.0.1:${port}`;
}

function createWindow(appUrl) {
  // 1. Remove the default application menu ("File", "Edit", "View", "Window", etc.)
  Menu.setApplicationMenu(null);

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 700,
    title: "IQRA HR Portal",
    icon: app.isPackaged
      ? path.join(process.resourcesPath, "logo.ico")
      : path.join(__dirname, "..", "src", "images", "logo.ico"),
    backgroundColor: "#0F172A",
    frame: false, // frameless window for custom desktop titlebar
    titleBarStyle: "hidden",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      devTools: true,
    },
  });

  // Explicitly remove menu on the window instance as well
  mainWindow.removeMenu();

  mainWindow.webContents.on("before-input-event", (event, input) => {
    const opensDevTools =
      input.key === "F12" ||
      (input.control && input.shift && ["I", "J"].includes(input.key.toUpperCase()));

    if (opensDevTools && input.type === "keyDown") {
      event.preventDefault();
      mainWindow.webContents.openDevTools();
    }
  });

  mainWindow.loadURL(appUrl);

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

// IPC Window Controls
ipcMain.on("window-minimize", () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on("window-maximize", () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.on("window-close", () => {
  if (mainWindow) mainWindow.close();
});

ipcMain.handle("print-to-pdf", async (_event, options) => {
  if (!mainWindow) {
    throw new Error("The report window is not available.");
  }

  const requestedName =
    typeof options?.filename === "string" ? path.basename(options.filename) : "";
  const defaultName = requestedName.toLowerCase().endsWith(".pdf")
    ? requestedName
    : `${requestedName || "report"}.pdf`;
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: "Save report as PDF",
    defaultPath: defaultName,
    filters: [{ name: "PDF", extensions: ["pdf"] }],
  });
  if (canceled || !filePath) return { canceled: true };

  const pdf = await mainWindow.webContents.printToPDF({
    printBackground: true,
    pageSize: "A4",
  });
  await fs.promises.writeFile(filePath, pdf);
  return { canceled: false };
});

app.whenReady().then(() => {
  const appUrlPromise = app.isPackaged
    ? startBackend()
    : Promise.resolve(
        process.env.VITE_DEV_SERVER_URL || "http://localhost:3000",
      );

  appUrlPromise
    .then((url) => {
      appUrl = url;
      createWindow(url);
      if (app.isPackaged) {
        mainWindow.webContents.once("did-finish-load", () => {
          setTimeout(() => {
            autoUpdater.checkForUpdates().catch((error) => {
              const message =
                error instanceof Error ? error.message : "Update check failed.";
              setUpdateStatus("error", { message });
            });
          }, 5000);
        });
      }
    })
    .catch((error) => {
      console.error("Failed to start IQRA HR:", error);
      const configPath = path.join(app.getPath("userData"), ".env");
      const detail = getStartupErrorMessage(error, configPath);
      dialog.showErrorBox("Unable to start IQRA HR", detail);
      app.quit();
    });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0 && appUrl) {
      createWindow(appUrl);
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
