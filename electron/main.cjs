// Electron main process for IQRA HR Desktop Application
const { app, BrowserWindow, dialog, ipcMain, Menu } = require('electron');
const fs = require('fs');
const path = require('path');
const net = require('net');

let mainWindow;
let appUrl;

function getAvailablePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      if (!address || typeof address === 'string') {
        probe.close();
        reject(new Error('Could not determine an available local port.'));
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

async function startBackend() {
  const dataDirectory = app.getPath('userData');
  fs.mkdirSync(dataDirectory, { recursive: true });

  process.env.NODE_ENV = 'production';
  process.env.HOST = '127.0.0.1';
  process.env.PORT = String(await getAvailablePort());
  process.env.IQRA_APP_PATH = app.getAppPath();
  process.env.IQRA_WEB_PATH = path.join(app.getAppPath(), 'app-build');
  process.env.IQRA_DATA_DIR = dataDirectory;
  process.env.IQRA_ELECTRON = 'true';

  const { serverReady } = require(path.join(app.getAppPath(), 'app-build', 'server.cjs'));
  await serverReady;

  return `http://127.0.0.1:${process.env.PORT}`;
}

function createWindow(appUrl) {
  // 1. Remove the default application menu ("File", "Edit", "View", "Window", etc.)
  Menu.setApplicationMenu(null);

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 700,
    title: 'IQRA HR Portal',
    backgroundColor: '#0F172A',
    frame: false, // frameless window for custom desktop titlebar
    titleBarStyle: 'hidden',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });

  // Explicitly remove menu on the window instance as well
  mainWindow.removeMenu();

  // 2. Disable default context menu
  mainWindow.webContents.on('context-menu', (e) => {
    e.preventDefault();
  });

  mainWindow.loadURL(appUrl);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// IPC Window Controls
ipcMain.on('window-minimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on('window-maximize', () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.on('window-close', () => {
  if (mainWindow) mainWindow.close();
});

app.whenReady().then(() => {
  const appUrlPromise = app.isPackaged
    ? startBackend()
    : Promise.resolve(process.env.VITE_DEV_SERVER_URL || 'http://localhost:3000');

  appUrlPromise
    .then((url) => {
      appUrl = url;
      createWindow(url);
    })
    .catch((error) => {
      console.error('Failed to start IQRA HR:', error);
      dialog.showErrorBox('Unable to start IQRA HR', error.message);
      app.quit();
    });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0 && appUrl) {
      createWindow(appUrl);
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
