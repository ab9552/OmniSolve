const {
  app,
  BrowserWindow,
  globalShortcut,
  ipcMain,
  desktopCapturer,
  session,
} = require("electron");
const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");
const http = require("http");

let mainWindow = null;
let serverProcess = null;
let contentProtectionEnabled = true;
let alwaysOnTopEnabled = true;

const PORT = process.env.PORT || 3000;
const APP_URL = process.env.ELECTRON_START_URL || `http://localhost:${PORT}`;

function checkServerReady(url, retries = 35) {
  return new Promise((resolve) => {
    const attempt = (remaining) => {
      http
        .get(`${url}/api/health`, (res) => {
          if (res.statusCode === 200) {
            resolve(true);
          } else if (remaining > 0) {
            setTimeout(() => attempt(remaining - 1), 250);
          } else {
            resolve(false);
          }
        })
        .on("error", () => {
          if (remaining > 0) {
            setTimeout(() => attempt(remaining - 1), 250);
          } else {
            resolve(false);
          }
        });
    };
    attempt(retries);
  });
}

function resolveDistPaths() {
  const unpackedDist = path.join(process.resourcesPath || "", "app.asar.unpacked", "dist");
  const localDist = path.join(__dirname, "..", "dist");
  const distDir = fs.existsSync(path.join(unpackedDist, "server.cjs"))
    ? unpackedDist
    : localDist;
  return {
    distDir,
    serverFile: path.join(distDir, "server.cjs"),
  };
}

async function ensureBackendRunning() {
  const alreadyUp = await checkServerReady(APP_URL, 2);
  if (alreadyUp) return;

  const { distDir, serverFile } = resolveDistPaths();
  const userDataDir = app.getPath("userData");
  const dbmsDir = path.join(userDataDir, "dbms");
  const userEnvFile = path.join(userDataDir, ".env");

  if (!fs.existsSync(dbmsDir)) {
    fs.mkdirSync(dbmsDir, { recursive: true });
  }

  // Run bundled server.cjs using Electron's embedded Node runtime (no system Node required)
  serverProcess = spawn(process.execPath, [serverFile], {
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      NODE_ENV: "production",
      DIST_DIR: distDir,
      DBMS_DIR: dbmsDir,
      ENV_FILE: userEnvFile,
    },
    stdio: "inherit",
  });

  await checkServerReady(APP_URL, 40);
}

function toggleWindowVisibility() {
  if (!mainWindow) return;
  if (mainWindow.isVisible()) {
    mainWindow.hide();
  } else {
    mainWindow.show();
    mainWindow.focus();
  }
}

async function createWindow() {
  await ensureBackendRunning();

  // Allow screen capture inside Electron while keeping this window excluded
  session.defaultSession.setDisplayMediaRequestHandler(
    (_request, callback) => {
      desktopCapturer
        .getSources({ types: ["screen", "window"] })
        .then((sources) => {
          const primaryScreen =
            sources.find((s) => s.id.startsWith("screen:")) || sources[0];
          callback({ video: primaryScreen });
        })
        .catch(() => callback({}));
    }
  );

  mainWindow = new BrowserWindow({
    width: 1220,
    height: 820,
    minWidth: 860,
    minHeight: 620,
    title: "ScreenSolve",
    icon: path.join(__dirname, "icon.png"),
    backgroundColor: "#020617",
    skipTaskbar: false,
    alwaysOnTop: alwaysOnTopEnabled,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Core OS-level screen-share exclusion (Windows WDA_EXCLUDEFROMCAPTURE / macOS NSWindow.sharingType = .none)
  mainWindow.setContentProtection(contentProtectionEnabled);
  if (alwaysOnTopEnabled) {
    mainWindow.setAlwaysOnTop(true, "screen-saver");
  }

  mainWindow.loadURL(APP_URL);

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function registerGlobalHotkeys() {
  globalShortcut.register("Alt+H", () => {
    toggleWindowVisibility();
  });

  globalShortcut.register("Alt+S", () => {
    if (mainWindow) {
      if (!mainWindow.isVisible()) mainWindow.show();
      mainWindow.webContents.send("global-hotkey-solve");
    }
  });
}

ipcMain.handle("electron-get-state", () => ({
  isElectron: true,
  contentProtection: contentProtectionEnabled,
  alwaysOnTop: alwaysOnTopEnabled,
}));

ipcMain.handle("electron-set-content-protection", (_event, enabled) => {
  contentProtectionEnabled = Boolean(enabled);
  if (mainWindow) {
    mainWindow.setContentProtection(contentProtectionEnabled);
  }
  return { contentProtection: contentProtectionEnabled };
});

ipcMain.handle("electron-set-always-on-top", (_event, enabled) => {
  alwaysOnTopEnabled = Boolean(enabled);
  if (mainWindow) {
    mainWindow.setAlwaysOnTop(
      alwaysOnTopEnabled,
      alwaysOnTopEnabled ? "screen-saver" : "normal"
    );
  }
  return { alwaysOnTop: alwaysOnTopEnabled };
});

ipcMain.handle("electron-toggle-hide", () => {
  toggleWindowVisibility();
  return { visible: mainWindow ? mainWindow.isVisible() : false };
});

app.whenReady().then(async () => {
  await createWindow();
  registerGlobalHotkeys();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
  if (serverProcess) {
    serverProcess.kill();
    serverProcess = null;
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
