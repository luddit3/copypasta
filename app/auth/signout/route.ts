import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE, appUrl, endSession } from '@/lib/auth'

// Sign out is a plain form POST (not a server action), so it keeps working
// in a tab opened before a new deploy, and the full page load afterwards
// drops anything the browser cached while signed in.
export async function POST(req: NextRequest) {
  const cookie = await endSession(req.cookies.get(SESSION_COOKIE)?.value)
  const res = NextResponse.redirect(`${appUrl(req.nextUrl.origin)}/`, 303)
  res.cookies.set(cookie.name, cookie.value, cookie.options)
  res.headers.set('Cache-Control', 'no-store')
  return res
}

// Someone who opens /auth/signout directly just goes home.
export function GET(req: NextRequest) {
  return NextResponse.redirect(`${appUrl(req.nextUrl.origin)}/`, 303)
}
