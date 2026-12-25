// Checks that the website can reach its database, and says plainly what is wrong if it cannot.
// Run: node scripts/check-database.mjs   (with DATABASE_URI set; see the project notes for production)
//
// It prints the database's host name only, never the password or the connection string.

import pg from 'pg'

const uri = (process.env.DATABASE_URI ?? '').trim()
if (!uri) {
  console.log('DATABASE_URI is not set, so there is nothing to test.')
  process.exit(1)
}

let host = '(could not read)'
try {
  host = new URL(uri).hostname
} catch {
  console.log('The connection string is not a valid address. Check _neon.txt has only the one line.')
}
console.log('Database host:', host)

const client = new pg.Client({ connectionString: uri.replace(/sslmode=(prefer|require|verify-ca)/, 'sslmode=verify-full'), connectionTimeoutMillis: 20000 })
const started = Date.now()
try {
  await client.connect()
  console.log(`Connected in ${Date.now() - started} ms.`)
  const now = await client.query('select now() as now, current_database() as db')
  console.log('Database:', now.rows[0].db, '| server time:', now.rows[0].now.toISOString())

  const migrations = await client.query('select name from payload_migrations order by id desc limit 1').catch((e) => ({ error: e }))
  console.log('Latest migration applied:', migrations.error ? `(could not read: ${migrations.error.message})` : (migrations.rows[0]?.name ?? '(none)'))

  const pages = await client.query('select count(*)::int as n from pages').catch((e) => ({ error: e }))
  console.log('Pages stored:', pages.error ? `(could not read: ${pages.error.message})` : pages.rows[0].n)
  console.log('RESULT: the database is reachable with this connection string.')
} catch (err) {
  console.log('RESULT: the database could NOT be used.')
  console.log('Error code:', err.code ?? '(none)')
  console.log('Message:', err.message)
  process.exitCode = 1
} finally {
  await client.end().catch(() => {})
}
