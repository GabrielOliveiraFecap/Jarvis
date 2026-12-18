import { getDatabase } from '../database'
import { basename } from 'node:path'

//pega o resultado de uma consulta no banco, de applications e transforma num objeto com todas as caracteristicas
//necessárias
function rowToApplication(row) {
  return {
    id: row.id,
    name: row.name,
    processName: row.process_name,
    executablePath: row.executable_path,
    args: JSON.parse(row.args),
    alwaysLaunch: row.always_launch === 1,
    riotProduct: row.riot_product ? JSON.parse(row.riot_product) : null
  }
}

//conecta com o banco, armazena o resultado do select das aplicaoes e
//lista todas as aplicacoes, o .all puxa todas as linhas/registros e retorna elas como objetos, parte do map
export async function listApplications() {
  const db = getDatabase()
  const rows = db.prepare('SELECT * FROM applications').all()
  return rows.map(rowToApplication)
}

//pega a conexao com o banco, e puxa todas as informacoes das aplicacoes com base no id passado "vscode"
//o rowToApplication transforma num objeto com todas as informacoes que foram retornadas, padronizando
//de executable_path no banco pra executablePath no codigo
export async function getApplication(id) {
  const db = getDatabase()
  const row = db.prepare('SELECT * FROM applications WHERE id = ?').get(id)
  if (row === undefined) {
    return undefined
  }
  return rowToApplication(row)
}

// o select pega os ids das aplicaoces da tabela intermediaria de modos e aplicacoes, buscando de um modo
// especificado, e ordenando pela ordem que as aplicacoes tem q ser abertas (riot client e lol exemplo)
// e entao retorna como objeto o id do modo? o nome, e os ids das aplicacoes q ele contem
function rowToMode(row) {
  const db = getDatabase()
  const links = db
    .prepare('SELECT application_id FROM mode_applications WHERE mode_id = ? ORDER BY position')
    .all(row.id)

  return {
    id: row.id,
    name: row.name,
    applicationIds: links.map((link) => link.application_id)
  }
}

export async function listModes() {
  const db = getDatabase()
  const rows = db.prepare('SELECT * FROM modes').all()
  return rows.map(rowToMode)
}

// conecta cm o banco e recebe todas as colunas de um registro da tabela modos com base no id passado
// dai chama row to mode para converter tudo oq recebeu em um modelo de objeto
export async function getMode(id) {
  const db = getDatabase()
  const row = db.prepare('SELECT * FROM modes WHERE id = ?').get(id)
  if (row === undefined) {
    return undefined
  }
  return rowToMode(row)
}

export async function recordModeActivation(modeId) {
  const db = getDatabase()
  db.prepare('INSERT INTO mode_activations (mode_id, activated_at) VALUES (?, ?)').run(
    modeId,
    new Date().toISOString()
  )
}

export async function getLastModeActivation() {
  const db = getDatabase()
  const row = db
    .prepare(
      'SELECT m.name, ma.activated_at FROM mode_activations ma JOIN modes m ON ma.mode_id = m.id ORDER BY ma.id DESC LIMIT 1'
    )
    .get()
  if (row === undefined) {
    return null
  }
  return {
    modeName: row.name,
    activatedAt: row.activated_at
  }
}

export async function getSetting(key) {
  const db = getDatabase()
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key)
  if (row === undefined) {
    return null
  }

  return row.value
}

export async function setSetting(key, value) {
  const db = getDatabase()
  db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).run(key, value)
}

export async function updateApplicationPath(id, executablePath) {
  const db = getDatabase()
  const result = db
    .prepare(`UPDATE applications SET executable_path = ? WHERE id = ?`)
    .run(executablePath, id)

  if (result.changes === 0) throw new Error('Aplicação desconhecida')
}

export async function addApplication(name, executablePath, args = [], alwaysLaunch, riotProduct) {
  const db = getDatabase()

  const id = basename(executablePath.toLowerCase(), '.exe')
  const processName = basename(executablePath)

  args = JSON.stringify(args)

  alwaysLaunch = alwaysLaunch === true ? 1 : 0

  riotProduct = riotProduct ? JSON.stringify(riotProduct) : null

  db.prepare(
    `INSERT INTO applications(id, name, process_name, executable_path, args, always_launch, riot_product) 
    VALUES(?, ?, ?, ?, ?, ?, ?)`
  ).run(id, name, processName, executablePath, args, alwaysLaunch, riotProduct)

  return id
}

export async function removeApplication(id) {
  const db = getDatabase()

  const consulta = db
    .prepare(`SELECT application_id FROM mode_applications WHERE application_id=?`)
    .get(id)

  if (consulta !== undefined) throw new Error('Aplicação está num modo')

  const result = db.prepare(`DELETE FROM applications WHERE id=?`).run(id)

  if (result.changes === 0) throw new Error('Erro ao deletar')

  return id
}
