import postgres from 'postgres'

declare global {
  // eslint-disable-next-line no-var
  var __sql: postgres.Sql | undefined
}

function connect() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not set')
  // prepare:false keeps it working behind transaction poolers (Neon, Supabase)
  return postgres(url, { prepare: false, max: 5, idle_timeout: 20 })
}

export function db(): postgres.Sql {
  if (!globalThis.__sql) globalThis.__sql = connect()
  return globalThis.__sql
}
