import Link from 'next/link'
import { getUser } from '@/lib/auth'
import { mySubmissions } from '@/lib/entries'
import { ago } from '@/lib/format'
import { SubmitForm } from '@/components/SubmitForm'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Submit a config' }

const STATUS = { pending: 'Waiting for review', live: 'Live', rejected: 'Not approved', hidden: 'Hidden' } as const

export default async function SubmitPage() {
  const user = await getUser()
  const mine = user ? await mySubmissions(user.id) : []
  return (
    <main className="wrap">
      <h1 style={{ fontSize: 'clamp(32px,4vw,46px)', marginBottom: 8 }}>Submit a config</h1>
      <p style={{ color: 'var(--mute)', maxWidth: '62ch', margin: '0 0 22px' }}>
        Share an agent, skill or harness setup you actually use. Every submission is checked for secrets and reviewed before it goes
        live. After that, votes decide where it ranks.
      </p>
      {user ? (
        <SubmitForm />
      ) : (
        <div className="notice">
          <b>Sign in to submit</b>
          We use your GitHub account so people know who shared what. We only read your public profile.
          <div style={{ marginTop: 12 }}>
            <a className="btn r" href="/auth/github?next=/submit">Sign in with GitHub</a>
          </div>
        </div>
      )}
      {mine.length > 0 && (
        <section style={{ marginTop: 40, maxWidth: 760 }}>
          <h2 style={{ fontSize: 24, marginBottom: 8 }}>Your submissions</h2>
          <ul className="mine">
            {mine.map((m) => (
              <li key={m.slug}>
                <Link href={`/e/${m.slug}`}>{m.title}</Link>
                <span className={`status ${m.status}`}>{STATUS[m.status]}</span>
                <span className="sample">{ago(m.created_at)}</span>
                {m.status === 'rejected' && m.reject_reason && <span className="sample" style={{ flexBasis: '100%' }}>Reason: {m.reject_reason}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
