const { app, BrowserWindow, shell } = require("electron");
const path = require("path");
const { spawn } = require("child_process");

const PORT = process.env.PORT || "3000";
let mainWindow = null;
let serverProc = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: "#0B0A09",
    title: "AnkaOS X",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  const startUrl = process.env.ANKA_START_URL || `http://localhost:${PORT}`;
  if (app.isPackaged && !process.env.ANKA_START_URL) {
    mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  } else {
    mainWindow.loadURL(startUrl);
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  if (!app.isPackaged && !process.env.ANKA_START_URL) {
    serverProc = spawn("npx", ["tsx", "server.ts"], {
      cwd: path.join(__dirname, ".."),
      shell: true,
      stdio: "inherit",
    });
    setTimeout(createWindow, 1800);
  } else {
    createWindow();
  }
});

app.on("window-all-closed", () => {
  if (serverProc) {
    serverProc.kill();
    serverProc = null;
  }
  if (process.platform !== "darwin") {
    app.quit();
  }
});
