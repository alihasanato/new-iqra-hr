// Electron main process for IQRA HR Desktop Application
const {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
} = require("electron");
const { autoUpdater } = require("electron-updater");
const fs = require("fs");
const path = require("path");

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
ipcMain.handle("app-get-version", () => require("../package.json").version);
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

function getPackagedServerUrl() {
  const configPath = path.join(app.getAppPath(), "app-build", "desktop-config.json");
  if (!fs.existsSync(configPath)) {
    throw new Error(
      "This installer was not configured with the organization's application server.",
    );
  }
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const serverUrl =
    typeof config.serverUrl === "string" ? config.serverUrl.trim() : "";
  let parsedUrl;
  try {
    parsedUrl = new URL(serverUrl);
  } catch {
    throw new Error("The installer contains an invalid application server URL.");
  }
  if (
    parsedUrl.protocol !== "https:" ||
    parsedUrl.username ||
    parsedUrl.password ||
    parsedUrl.pathname !== "/" ||
    parsedUrl.search ||
    parsedUrl.hash
  ) {
    throw new Error(
      "The application server URL must be an HTTPS origin without a path.",
    );
  }
  return parsedUrl;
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

  const trustedOrigin = new URL(appUrl).origin;
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  mainWindow.webContents.on("will-navigate", (event, navigationUrl) => {
    if (new URL(navigationUrl).origin !== trustedOrigin) {
      event.preventDefault();
    }
  });
  mainWindow.webContents.once(
    "did-fail-load",
    (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
      if (isMainFrame && errorCode !== -3) {
        dialog.showErrorBox(
          "Unable to connect to IQRA HR",
          `Could not connect to the organization’s IQRA HR service.\n\n${errorDescription}\n${validatedURL}`,
        );
        app.quit();
      }
    },
  );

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
  try {
    const url = app.isPackaged
      ? getPackagedServerUrl().toString()
      : process.env.VITE_DEV_SERVER_URL || "http://localhost:3000";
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
  } catch (error) {
    console.error("Failed to start IQRA HR:", error);
    dialog.showErrorBox(
      "Unable to open IQRA HR",
      error instanceof Error ? error.message : String(error),
    );
    app.quit();
  }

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
