import { cache } from 'react'
import postgres from 'postgres'

declare global {
  // eslint-disable-next-line no-var
  var __sql: postgres.Sql | undefined
}

// Cloudflare Workers can't reuse a socket across requests, so there we open
// one small client per request. On Node (local dev, Vercel) we keep one pool.
const onWorkers = typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers'

function connect(max: number) {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not set')
  // prepare:false keeps it working behind transaction poolers (Neon, Supabase, Hyperdrive)
  return postgres(url, { prepare: false, max, idle_timeout: 20, connect_timeout: 10 })
}

const perRequest = cache(() => connect(1))

export function db(): postgres.Sql {
  if (onWorkers) return perRequest()
  if (!globalThis.__sql) globalThis.__sql = connect(5)
  return globalThis.__sql
}
