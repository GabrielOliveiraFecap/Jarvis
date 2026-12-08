import { app, ipcMain, BrowserWindow, dialog } from 'electron'
import {
  getApplication,
  listApplications,
  listModes,
  getLastModeActivation,
  getSetting,
  setSetting,
  updateApplicationPath
} from './config/configStore'
import { launchApplication } from './launcher'
import { listRunningProcesses, isApplicationRunning } from './processList'
import { activateMode } from './modeManager'
import { applyStartWithWindows } from './autoStart'
import { extname } from 'node:path'

//cadastro da "rota"
//tipo app.get('/version', () => ...)
export function registerIpcHandlers() {
  ipcMain.handle('app:getVersion', () => app.getVersion())

  ipcMain.handle('modes:lastActivation', async () => {
    const lastModeActivation = await getLastModeActivation()
    return lastModeActivation
  })

  ipcMain.handle('applications:launch', async (event, id) => {
    const application = await getApplication(id)
    if (!application) {
      throw new Error('Aplicação desconhecida')
    }
    return launchApplication(application)
  })

  ipcMain.handle('applications:list', async () => {
    const applications = await listApplications()
    const processes = await listRunningProcesses()
    const resultado = applications.map((application) => {
      return {
        id: application.id,
        name: application.name,
        running: isApplicationRunning(application, processes)
      }
    })
    return resultado
  })

  ipcMain.handle('modes:activate', (event, id) => {
    return activateMode(id)
  })

  ipcMain.handle('modes:list', async () => {
    const modes = await listModes()
    const result = []

    for (const mode of modes) {
      const applications = []

      for (const applicationId of mode.applicationIds) {
        const application = await getApplication(applicationId)
        if (application) {
          applications.push(application.name)
        }
      }

      result.push({ id: mode.id, name: mode.name, applications })
    }

    return result
  })

  const allowedSettings = ['userName', 'startWithWindows']
  ipcMain.handle('settings:get', async (event, key) => {
    if (!allowedSettings.includes(key)) {
      throw new Error('Configuração desconhecida')
    }
    const setting = await getSetting(key)
    return setting
  })

  ipcMain.handle('settings:set', async (event, key, value) => {
    if (!allowedSettings.includes(key)) {
      throw new Error('Configuração desconhecida')
    }
    if (typeof value !== 'string' || value.trim() === '') {
      throw new Error('Valor vazio')
    }
    if (key === 'startWithWindows' && value !== 'true' && value !== 'false') {
      throw new Error('Valor inválido')
    }
    await setSetting(key, value)

    if (key === 'startWithWindows') {
      applyStartWithWindows(value === 'true')
    }
  })

  ipcMain.handle('applications:chooseExecutable', async (event, id) => {
    const application = await getApplication(id)
    if (!application) throw new Error('Aplicação desconhecida')

    const window = BrowserWindow.fromWebContents(event.sender)
    const result = await dialog.showOpenDialog(window, {
      properties: ['openFile'],
      filters: [{ name: 'Executáveis', extensions: ['exe'] }]
    })
    if (result.canceled) return false
    const filePath = result.filePaths[0]
    const extension = extname(filePath)

    if (process.platform === 'win32' && extension.toLowerCase() !== '.exe') {
      throw new Error('Aplicação não é um executável')
    }

    await updateApplicationPath(id, filePath)
    return true
  })
}
