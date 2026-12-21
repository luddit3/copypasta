import { NextResponse, type NextRequest } from 'next/server'
import { randomBytes } from 'node:crypto'
import { STATE_COOKIE, appUrl, safeNext } from '@/lib/auth'

// Starts GitHub sign-in. Asks for no scopes: public profile only.
export async function GET(req: NextRequest) {
  const clientId = process.env.GITHUB_CLIENT_ID
  if (!clientId) return new NextResponse('GitHub sign-in is not configured (GITHUB_CLIENT_ID).', { status: 500 })
  const state = randomBytes(16).toString('base64url')
  const next = safeNext(req.nextUrl.searchParams.get('next'))
  const url = new URL('https://github.com/login/oauth/authorize')
  url.searchParams.set('client_id', clientId)
  url.searchParams.set('redirect_uri', `${appUrl(req.nextUrl.origin)}/auth/callback`)
  url.searchParams.set('state', state)
  url.searchParams.set('allow_signup', 'true')
  const res = NextResponse.redirect(url)
  res.cookies.set(STATE_COOKIE, JSON.stringify({ state, next }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/auth',
    maxAge: 600,
  })
  return res
}
