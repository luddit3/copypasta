// Applies db/schema.sql. Safe to run on every deploy.
import { readFile } from 'node:fs/promises'
import postgres from 'postgres'

if (!process.env.DATABASE_URL) {
  // During `npm run build` without a database (CI, local builds) skip quietly.
  if (process.argv.includes('--if-configured')) {
    console.log('DATABASE_URL not set; skipping migration.')
    process.exit(0)
  }
  console.error('DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.')
  process.exit(1)
}
const sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 1, onnotice: () => {} })
const schema = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8')
await sql.unsafe(schema)
console.log('Schema is up to date.')
await sql.end()
