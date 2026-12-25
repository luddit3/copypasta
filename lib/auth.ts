import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { createHash, randomBytes } from 'node:crypto'
import { db } from './db'

export const SESSION_COOKIE = 'cp_session'
export const STATE_COOKIE = 'cp_oauth'
const SESSION_DAYS = 30

export type User = { id: number; login: string; name: string | null; avatar_url: string | null; is_admin: boolean }

const hash = (t: string) => createHash('sha256').update(t).digest('hex')

export const adminLogins = () =>
  (process.env.ADMIN_GITHUB_LOGINS ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)

export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return null
  const rows = await db()<User[]>`
    select u.id::int as id, u.login, u.name, u.avatar_url, u.is_admin
    from sessions s join users u on u.id = s.user_id
    where s.token_hash = ${hash(token)} and s.expires_at > now()`
  return rows[0] ?? null
})

export async function requireUser(): Promise<User> {
  const u = await getUser()
  if (!u) throw new Error('Sign in first.')
  return u
}

export async function requireAdmin(): Promise<User> {
  const u = await getUser()
  if (!u?.is_admin) throw new Error('Admins only.')
  return u
}

const sessionCookieOptions = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge,
})

/** Creates a session row and returns the cookie to set on the response. */
export async function createSession(userId: number) {
  const token = randomBytes(32).toString('base64url')
  await db()`insert into sessions (token_hash, user_id, expires_at)
             values (${hash(token)}, ${userId}, now() + ${SESSION_DAYS + ' days'}::interval)`
  return { name: SESSION_COOKIE, value: token, options: sessionCookieOptions(SESSION_DAYS * 86400) }
}

/** True when this session token belongs to a live session. */
export async function sessionIsValid(token: string | undefined) {
  if (!token) return false
  const rows = await db()`select 1 from sessions where token_hash = ${hash(token)} and expires_at > now()`
  return rows.length > 0
}

/** Deletes the session row and returns the cookie that clears it in the browser. */
export async function endSession(token: string | undefined) {
  if (token) await db()`delete from sessions where token_hash = ${hash(token)}`
  return { name: SESSION_COOKIE, value: '', options: sessionCookieOptions(0) }
}

/** Only same-site paths, never //evil.com or absolute URLs. */
export const safeNext = (n: string | null | undefined) => (n && /^\/(?![/\\])/.test(n) ? n : '/')

export const appUrl = (fallbackOrigin: string) => (process.env.APP_URL || fallbackOrigin).replace(/\/$/, '')
