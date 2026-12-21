import Link from 'next/link'
import { getUser } from '@/lib/auth'
import { featuredPick, siteStats } from '@/lib/entries'
import { ListPage } from '@/components/ListPage'

export const dynamic = 'force-dynamic'

export default async function Home({ searchParams }: { searchParams: Promise<{ sort?: string; p?: string }> }) {
  const sp = await searchParams
  const user = await getUser()
  const [pick, stats] = await Promise.all([featuredPick(user?.id ?? null), siteStats()])
  const preview = pick?.body.split('\n').slice(0, 16).join('\n')
  return (
    <>
      <section className="hero">
        <div className="wrap hgrid">
          <div>
            <h1>The best AI config, voted up by the people who run it</h1>
            <p>Agent definitions, skills and harness setups you can copy straight into your repo. Upvote what works for you.</p>
            {pick ? <Link className="btn y" href={`/e/${pick.slug}`}>Open today&apos;s pick</Link> : <Link className="btn y" href="/submit">Share the first one</Link>}
            <div className="stats">
              <div><b>{stats.entries.toLocaleString('en-US')}</b><small>entries</small></div>
              <div><b>{stats.points.toLocaleString('en-US')}</b><small>upvotes</small></div>
              <div><b>{stats.picks}</b><small>staff picks</small></div>
            </div>
          </div>
          {pick && (
            <Link className="pick" href={`/e/${pick.slug}`} style={{ textDecoration: 'none', display: 'block' }}>
              <div className="bar">
                <span className="dots"><i /><i /><i /></span>
                <code>{pick.file_path}</code>
                <span className="badge">Staff pick</span>
              </div>
              <pre><code>{preview}</code></pre>
              <div className="foot">
                <h3>{pick.title}</h3>
                <span>{pick.points} points · {pick.comment_count} comments</span>
              </div>
            </Link>
          )}
        </div>
      </section>
      <ListPage basePath="/" heading="Front page" searchParams={sp} />
    </>
  )
}
