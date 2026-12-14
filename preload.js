const { contextBridge, ipcRenderer, webUtils } = require("electron");

contextBridge.exposeInMainWorld("backplan", {
  getStore: () => ipcRenderer.invoke("store:get"),
  import: (paths) => ipcRenderer.invoke("library:import", paths),
  importFolder: () => ipcRenderer.invoke("library:importFolder"),
  remove: (id) => ipcRenderer.invoke("library:delete", id),
  toggleFavorite: (id) => ipcRenderer.invoke("library:toggleFavorite", id),
  reveal: (id) => ipcRenderer.invoke("library:reveal", id),
  listMonitors: () => ipcRenderer.invoke("wallpaper:monitors"),
  setWallpaper: (wallpaper) => ipcRenderer.invoke("wallpaper:set", wallpaper),
  updateSettings: (patch) => ipcRenderer.invoke("settings:update", patch),
  pickFolder: () => ipcRenderer.invoke("settings:pickFolder"),
  appInfo: () => ipcRenderer.invoke("app:info"),
  pathForFile: (file) => webUtils.getPathForFile(file),
});
