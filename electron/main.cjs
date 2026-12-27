// Electron main process for IQRA HR Desktop Application
const {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  safeStorage,
} = require("electron");
const { autoUpdater } = require("electron-updater");
const fs = require("fs");
const path = require("path");
const net = require("net");
const crypto = require("crypto");

let mainWindow;
let appUrl;
let updateStatus = { state: "idle" };
let setupWindow;

function getConfigPath() {
  return path.join(app.getPath("userData"), "iqra-config.enc");
}

function getLegacyConfigPath() {
  return path.join(app.getPath("userData"), ".env");
}

function getStoredConfig() {
  const configPath = getConfigPath();
  if (fs.existsSync(configPath)) {
    if (!safeStorage.isEncryptionAvailable()) {
      throw new Error(
        "Encrypted configuration is not available on this Windows session.",
      );
    }
    const encrypted = fs.readFileSync(configPath);
    const decrypted = safeStorage.decryptString(encrypted);
    return JSON.parse(decrypted);
  }

  const legacyPath = getLegacyConfigPath();
  if (fs.existsSync(legacyPath)) {
    require("dotenv").config({ path: legacyPath, override: true });
    const config = {
      MONGODB_URI: process.env.MONGODB_URI?.trim() || "",
      MONGODB_DB_NAME: process.env.MONGODB_DB_NAME?.trim() || "iqra-hr",
      INITIAL_ADMIN_PASSWORD:
        process.env.INITIAL_ADMIN_PASSWORD?.trim() || "",
      JWT_SECRET: process.env.JWT_SECRET?.trim() || "",
      ENCRYPTION_KEY: process.env.ENCRYPTION_KEY?.trim() || "",
    };
    if (config.MONGODB_URI) {
      saveStoredConfig(config);
      fs.unlinkSync(legacyPath);
    }
    return config;
  }

  return null;
}

function saveStoredConfig(config) {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error(
      "Windows encrypted storage is not available. Run the app on a supported Windows account.",
    );
  }
  const encrypted = safeStorage.encryptString(JSON.stringify(config));
  fs.writeFileSync(getConfigPath(), encrypted, { mode: 0o600 });
  try {
    fs.unlinkSync(getLegacyConfigPath());
  } catch (_) {}
}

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

ipcMain.handle("setup-get-config", () => {
  try {
    const config = getStoredConfig();
    return {
      dbName: config?.MONGODB_DB_NAME || "iqra-hr",
      encryptedStorageAvailable: safeStorage.isEncryptionAvailable(),
    };
  } catch (error) {
    return {
      dbName: "iqra-hr",
      encryptedStorageAvailable: safeStorage.isEncryptionAvailable(),
      error: error instanceof Error ? error.message : String(error),
    };
  }
});

ipcMain.handle("setup-save-config", async (_event, values) => {
  const mongodbUri =
    typeof values?.mongodbUri === "string" ? values.mongodbUri.trim() : "";
  const dbName =
    typeof values?.dbName === "string" && values.dbName.trim()
      ? values.dbName.trim()
      : "iqra-hr";
  const initialPassword =
    typeof values?.initialPassword === "string"
      ? values.initialPassword.trim()
      : "";

  if (!mongodbUri.startsWith("mongodb://") && !mongodbUri.startsWith("mongodb+srv://")) {
    throw new Error("Enter a valid MongoDB connection URI.");
  }
  if (initialPassword && initialPassword.length < 12) {
    throw new Error(
      "The initial administrator password must contain at least 12 characters.",
    );
  }

  const existing = getStoredConfig();
  saveStoredConfig({
    MONGODB_URI: mongodbUri,
    MONGODB_DB_NAME: dbName,
    INITIAL_ADMIN_PASSWORD: initialPassword,
    JWT_SECRET: existing?.JWT_SECRET || crypto.randomBytes(32).toString("hex"),
    ENCRYPTION_KEY:
      existing?.ENCRYPTION_KEY || crypto.randomBytes(32).toString("hex"),
  });

  const url = await startBackend();
  appUrl = url;
  if (setupWindow && !setupWindow.isDestroyed()) {
    setupWindow.close();
  }
  createWindow(url);
  return { success: true };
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
    return `${message}\n\nThe app loaded MONGODB_URI, but this computer could not resolve the MongoDB Atlas DNS record. Verify the hostname in the MongoDB URI and try another network or DNS resolver, or use the standard mongodb:// connection string instead of mongodb+srv://. This error occurs before MongoDB checks the username or password.`;
  }

  if (message.includes("INITIAL_ADMIN_PASSWORD")) {
    return `${message}\n\nEnter an Initial administrator password in setup when creating an empty database.`;
  }

  return message;
}

function createSetupWindow(errorMessage = "") {
  Menu.setApplicationMenu(null);
  setupWindow = new BrowserWindow({
    width: 620,
    height: 760,
    minWidth: 560,
    minHeight: 680,
    resizable: false,
    title: "IQRA HR Portal - First-time setup",
    icon: app.isPackaged
      ? path.join(process.resourcesPath, "logo.ico")
      : path.join(__dirname, "..", "src", "images", "logo.ico"),
    backgroundColor: "#0F172A",
    frame: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });
  setupWindow.loadFile(path.join(__dirname, "setup.html"));
  setupWindow.webContents.once("did-finish-load", () => {
    if (errorMessage) {
      setupWindow.webContents.send("setup-startup-error", errorMessage);
    }
  });
  setupWindow.on("closed", () => {
    setupWindow = null;
  });
}

async function startBackend() {
  const config = getStoredConfig();
  if (!config?.MONGODB_URI?.trim()) {
    throw new Error("SETUP_REQUIRED");
  }

  process.env.MONGODB_URI = config.MONGODB_URI.trim();
  process.env.MONGODB_DB_NAME =
    config.MONGODB_DB_NAME?.trim() || "iqra-hr";
  process.env.INITIAL_ADMIN_PASSWORD =
    config.INITIAL_ADMIN_PASSWORD?.trim() || "";
  const jwtSecret =
    config.JWT_SECRET?.trim() || crypto.randomBytes(32).toString("hex");
  const encryptionKey =
    config.ENCRYPTION_KEY?.trim() ||
    crypto.randomBytes(32).toString("hex");
  process.env.JWT_SECRET = jwtSecret;
  process.env.ENCRYPTION_KEY = encryptionKey;
  if (!config.JWT_SECRET || !config.ENCRYPTION_KEY) {
    saveStoredConfig({
      ...config,
      JWT_SECRET: jwtSecret,
      ENCRYPTION_KEY: encryptionKey,
    });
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
  if (setupWindow) setupWindow.close();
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
      const detail =
        error instanceof Error && error.message === "SETUP_REQUIRED"
          ? ""
          : getStartupErrorMessage(
              error,
              getLegacyConfigPath(),
            );
      createSetupWindow(detail);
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
