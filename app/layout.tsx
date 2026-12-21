import type { Metadata } from 'next'
import { Archivo, Inter, JetBrains_Mono } from 'next/font/google'
import Link from 'next/link'
import { getUser } from '@/lib/auth'
import { signOut } from '@/lib/actions'
import { NavLinks } from '@/components/NavLinks'
import './globals.css'

const archivo = Archivo({ subsets: ['latin'], weight: ['500', '700', '800'], variable: '--f-head' })
const inter = Inter({ subsets: ['latin'], variable: '--f-body' })
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '600'], variable: '--f-mono' })

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || 'https://copypasta.dev'),
  title: { default: 'copypasta.dev', template: '%s · copypasta.dev' },
  description: 'Agent definitions, skills and harness setups for AI coding tools, ranked by the people who use them.',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser()
  return (
    <html lang="en" className={`${archivo.variable} ${inter.variable} ${mono.variable}`}>
      <body>
        <header>
          <div className="wrap top">
            <Link className="logo" href="/" aria-label="copypasta home">
              <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
                <rect x="2" y="6" width="22" height="26" rx="5" fill="#ffc93c" />
                <rect x="9" y="2" width="22" height="26" rx="5" fill="#fff" />
                <path d="M14 10c3 0 3 3 6 3s3-3 6-3M14 15c3 0 3 3 6 3s3-3 6-3M14 20c3 0 3 3 6 3s3-3 6-3" stroke="#d7261e" strokeWidth="2.2" fill="none" strokeLinecap="round" />
              </svg>
              copypasta<span>.dev</span>
            </Link>
            <NavLinks admin={!!user?.is_admin} />
            {user ? (
              <form action={signOut} className="user">
                {user.avatar_url && <img src={user.avatar_url} alt="" width={32} height={32} />}
                <span className="sr">Signed in as {user.login}</span>
                <button type="submit">Sign out</button>
              </form>
            ) : (
              <a className="signin" href="/auth/github">Sign in</a>
            )}
            <Link className="btn y" href="/submit">Submit</Link>
          </div>
        </header>
        {children}
        <footer>
          <div className="wrap">
            <div>
              <b>copypasta.dev</b>
              <br />
              Agents, skills and harness setups, ranked by the people who use them.
            </div>
            <div>Every submission is reviewed before it goes live.</div>
          </div>
        </footer>
      </body>
    </html>
  )
}
