# ScreenSolve Desktop Executable Setup

ScreenSolve includes a standalone **Electron + electron-builder** packaging setup with OS-level screen-share exclusion (`BrowserWindow.setContentProtection(true)`), global hotkeys (`Alt + H` to hide/restore, `Alt + S` to solve), and automatic local DBMS persistence in your OS user-data directory.

## 1. Install Desktop Packaging Tools

Run once in your project folder:
```bash
npm install --save-dev electron electron-builder
```

## 2. Build Standalone Desktop Executables

- **Windows (.exe installer + portable .exe):**
  ```bash
  npm run dist:win
  ```
  Outputs to `release/ScreenSolve-1.0.0-win-x64.exe`

- **macOS (.dmg):**
  ```bash
  npm run dist:mac
  ```
  Outputs to `release/ScreenSolve-1.0.0-mac.dmg`

- **Linux (.AppImage):**
  ```bash
  npm run dist:linux
  ```
  Outputs to `release/ScreenSolve-1.0.0-linux-x64.AppImage`

## 3. Environment Key for Packaged Desktop App

When running the standalone executable, set `GEMINI_API_KEY` in your OS environment variables or place a `.env` file with `GEMINI_API_KEY=...` inside the app's `userData` folder (or project folder when running `npm run electron:build`).
