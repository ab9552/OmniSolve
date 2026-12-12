const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  isElectron: true,
  getState: () => ipcRenderer.invoke("electron-get-state"),
  setContentProtection: (enabled) =>
    ipcRenderer.invoke("electron-set-content-protection", enabled),
  setAlwaysOnTop: (enabled) =>
    ipcRenderer.invoke("electron-set-always-on-top", enabled),
  toggleHide: () => ipcRenderer.invoke("electron-toggle-hide"),
  onGlobalSolve: (callback) => {
    const listener = () => callback();
    ipcRenderer.on("global-hotkey-solve", listener);
    return () => ipcRenderer.removeListener("global-hotkey-solve", listener);
  },
});
