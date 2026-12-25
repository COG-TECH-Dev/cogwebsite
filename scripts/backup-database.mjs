// Makes a full copy of the website's database (every page, form, gift and setting) as one file you can restore from.
// Run: node scripts/backup-database.mjs   (with DATABASE_URI set; see the project notes for production)
//
// It needs Docker running: the copy is made with the Postgres tools inside a small Docker container, so nothing has to be
// installed. The file is saved in a "cog-backups" folder in your own user folder (not in the project and not in OneDrive),
// because it holds people's personal details. To restore it into an empty database: psql "<connection string>" -f <file>
//
// It prints the database's host name only, never the password.

import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import pg from 'pg'

const fail = (message) => {
  console.log('BACKUP FAILED:', message)
  process.exit(1)
}

let uri = (process.env.DATABASE_URI ?? '').trim()
if (!uri) fail('DATABASE_URI is not set.')

// Checked first, so a closed Docker Desktop is said plainly and nothing else is attempted.
if (spawnSync('docker', ['info'], { stdio: 'ignore', timeout: 30000 }).status !== 0) {
  fail('Docker Desktop is not running. Start it, wait until it says it is running, then run this again.')
}

let url
try {
  url = new URL(uri)
} catch {
  fail('The connection string is not a valid address. Check _neon.txt has only the one line.')
}
console.log('Database host:', url.hostname)

// Neon's copying tool needs the direct address, not the shared ("pooler") one the website uses.
if (url.hostname.endsWith('.neon.tech') && url.hostname.includes('-pooler.')) {
  const direct = url.hostname.replace('-pooler.', '.')
  uri = uri.replace(url.hostname, direct)
  url = new URL(uri)
  console.log('Using the direct address for the copy:', url.hostname)
}

// The copy must be made by the same version of Postgres as the database, or a newer one.
const client = new pg.Client({ connectionString: uri.replace(/sslmode=(prefer|require|verify-ca)/, 'sslmode=verify-full'), connectionTimeoutMillis: 20000 })
let major
try {
  await client.connect()
  const result = await client.query('show server_version_num')
  major = Math.floor(Number(result.rows[0].server_version_num) / 10000)
} catch (err) {
  fail(`Could not reach the database (${err.code ?? 'no code'}: ${err.message})`)
} finally {
  await client.end().catch(() => {})
}
console.log(`Postgres version ${major}.`)

const dir = (process.env.BACKUP_DIR || path.join(os.homedir(), 'cog-backups')).replace(/\\/g, '/')
fs.mkdirSync(dir, { recursive: true })
const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 13).replace('T', '-')
const file = `cogwebsite-${stamp}.sql`

// A database on this computer is reached from inside the container by a different name.
const local = ['localhost', '127.0.0.1'].includes(url.hostname)
const dockerUri = local ? uri.replace(url.hostname, 'host.docker.internal') : uri

console.log('Copying the database (this can take a minute the first time, while Docker fetches its tools)...')
const run = spawnSync(
  'docker',
  ['run', '--rm', '-e', 'DATABASE_URI', '-v', `${dir}:/backups`, `postgres:${major}`, 'sh', '-c', 'pg_dump --no-owner --no-acl --file="/backups/$0" "$DATABASE_URI"', file],
  { env: { ...process.env, DATABASE_URI: dockerUri }, stdio: ['ignore', 'inherit', 'inherit'] },
)
if (run.error) fail(`Docker could not be started (${run.error.message}). Is Docker Desktop running?`)
if (run.status !== 0) fail('The copy did not finish. The message above says why.')

const target = path.join(dir, file)
if (!fs.existsSync(target) || fs.statSync(target).size === 0) fail('The copy is empty.')
const text = fs.readFileSync(target, 'utf8')
const tables = (text.match(/^CREATE TABLE /gm) ?? []).length
console.log(`BACKUP OK: ${target}`)
console.log(`${Math.round(fs.statSync(target).size / 1024)} KB, ${tables} tables. Keep a second copy somewhere private (not the same computer).`)
