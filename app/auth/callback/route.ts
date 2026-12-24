import { NextResponse, type NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { SESSION_COOKIE, STATE_COOKIE, adminLogins, appUrl, createSession, safeNext, sessionIsValid } from '@/lib/auth'

type GitHubUser = { id: number; login: string; name: string | null; avatar_url: string }

export async function GET(req: NextRequest) {
  const base = appUrl(req.nextUrl.origin)
  const fail = (msg: string) => NextResponse.redirect(`${base}/signin-error?reason=${encodeURIComponent(msg)}`)

  let saved: { state?: string; next?: string } = {}
  try {
    saved = JSON.parse(req.cookies.get(STATE_COOKIE)?.value ?? '{}')
  } catch {}
  const code = req.nextUrl.searchParams.get('code')
  const state = req.nextUrl.searchParams.get('state')
  const next = `${base}${safeNext(saved.next)}`
  // The browser can load this page twice (a double click on Authorize, or a
  // retry). GitHub accepts each code once, so the second load would fail even
  // though the first one already signed the person in.
  const alreadySignedIn = () => sessionIsValid(req.cookies.get(SESSION_COOKIE)?.value)
  if (!code || !state || state !== saved.state) {
    if (await alreadySignedIn()) return NextResponse.redirect(next)
    return fail('The sign-in link expired. Try again.')
  }

  const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'User-Agent': 'copypasta.dev' },
    body: JSON.stringify({
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: `${base}/auth/callback`,
    }),
  })
  const tok = (await tokenRes.json().catch(() => ({}))) as { access_token?: string; error?: string }
  if (!tok.access_token) {
    if (await alreadySignedIn()) return NextResponse.redirect(next)
    const why = tok.error ?? `HTTP ${tokenRes.status}`
    console.error('github token exchange failed', why)
    return fail(`GitHub did not accept the sign-in (${why}). Try again.`)
  }

  const ghRes = await fetch('https://api.github.com/user', {
    headers: { Authorization: `Bearer ${tok.access_token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'copypasta.dev' },
  })
  if (!ghRes.ok) return fail('Could not read your GitHub profile.')
  const gh = (await ghRes.json()) as GitHubUser

  const isAdmin = adminLogins().includes(gh.login.toLowerCase())
  const [u] = await db()<{ id: number }[]>`
    insert into users (github_id, login, name, avatar_url, is_admin)
    values (${gh.id}, ${gh.login}, ${gh.name}, ${gh.avatar_url}, ${isAdmin})
    on conflict (github_id) do update
      set login = excluded.login, name = excluded.name, avatar_url = excluded.avatar_url, is_admin = excluded.is_admin
    returning id::int as id`
  const session = await createSession(u.id)

  const res = NextResponse.redirect(next)
  res.cookies.set(session.name, session.value, session.options)
  res.cookies.delete({ name: STATE_COOKIE, path: '/auth' })
  return res
}
