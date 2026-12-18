import { contextBridge, ipcRenderer } from 'electron'

// Custom APIs for renderer
const api = {
  getVersion: () => ipcRenderer.invoke('app:getVersion'),
  launchApplication: (id) => ipcRenderer.invoke('applications:launch', id),
  listApplications: () => ipcRenderer.invoke('applications:list'),
  listModes: () => ipcRenderer.invoke('modes:list'),
  activateMode: (id) => ipcRenderer.invoke('modes:activate', id),
  lastModeActivation: () => ipcRenderer.invoke('modes:lastActivation'),
  getSettings: (key) => ipcRenderer.invoke('settings:get', key),
  setSettings: (key, value) => ipcRenderer.invoke('settings:set', key, value),
  chooseExecutable: (id) => ipcRenderer.invoke('applications:chooseExecutable', id),
  addApplication: (name) => ipcRenderer.invoke('applications:add', name),
  removeApplication: (id) => ipcRenderer.invoke('applications:remove', id)
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  window.api = api
}
