import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

// Says which settings are present and whether the database answers, without
// revealing any values. Open /health after a deploy to check the setup.
const EXPLAIN: Record<string, string> = {
  '42P01': 'Connected, but the tables are missing. Add DATABASE_URL as a Build variable and redeploy so the build creates them.',
  '28P01': 'The database rejected the username or password in DATABASE_URL.',
  '3D000': 'The database name in DATABASE_URL does not exist.',
  '42704': 'The database rejected an option in DATABASE_URL.',
  ENOTFOUND: 'The host name in DATABASE_URL could not be found.',
  CONNECT_TIMEOUT: 'Timed out connecting to the database.',
}

export async function GET() {
  const settings = Object.fromEntries(
    ['DATABASE_URL', 'GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET', 'ADMIN_GITHUB_LOGINS', 'APP_URL'].map((k) => [k, !!process.env[k]]),
  )
  let database: { ok: boolean; entries?: number; problem?: string; code?: string }
  if (!settings.DATABASE_URL) {
    database = { ok: false, problem: 'DATABASE_URL is not set on the Worker.' }
  } else {
    try {
      const [r] = await db()<{ n: number }[]>`select count(*)::int as n from entries`
      database = { ok: true, entries: r.n }
    } catch (e) {
      const code = String((e as { code?: string }).code ?? 'UNKNOWN')
      console.error('health check failed', code, (e as Error).message)
      database = { ok: false, code, problem: EXPLAIN[code] ?? 'Could not query the database.' }
    }
  }
  const ok = database.ok && Object.values(settings).every(Boolean)
  return NextResponse.json({ ok, settings, database }, { status: ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } })
}
