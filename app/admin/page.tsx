import Link from 'next/link'
import { adminOr404, liveTitles, pendingEntries } from '@/lib/admin'
import { approveEntry, rejectEntry } from '@/lib/actions'
import { CATEGORIES } from '@/lib/categories'
import { runChecks, similarTitle, worstLevel, type Check } from '@/lib/checks'
import { ago } from '@/lib/format'

const FLAG = { block: ['bad', 'Blocked'], warn: ['warn', 'Check'], ok: ['good', 'Clean'] } as const
const REASONS = ['Not a working config', 'Duplicate of a live entry', 'Low effort or off topic', 'Contains a secret', 'Unclear license or not theirs to share']

export default async function Queue({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  await adminOr404()
  const { id } = await searchParams
  const [queue, live] = await Promise.all([pendingEntries(), liveTitles()])
  if (!queue.length)
    return (
      <div className="empty">
        <h2>Queue is clear</h2>
        <p>Nothing waiting for review. New submissions land here before anyone else sees them.</p>
      </div>
    )

  const withChecks = queue.map((e) => {
    const checks: Check[] = runChecks({ category: e.category, body: e.body })
    const twin = similarTitle(e.title, live)
    if (twin) checks.splice(1, 0, { level: 'warn', message: `Looks close to a live entry: “${twin.title}”.` })
    return { e, checks, level: worstLevel(checks) }
  })
  const cur = withChecks.find((x) => String(x.e.id) === id) ?? withChecks[0]
  const { e, checks, level } = cur
  const blocked = level === 'block'

  return (
    <div className="qgrid">
      <ol className="qlist">
        {withChecks.map(({ e: x, level: l }) => (
          <li key={x.id}>
            <Link href={`/admin?id=${x.id}`} className="qitem" aria-current={x.id === e.id ? 'true' : undefined}>
              <b>{x.title}</b>
              <small>
                <span className={`flag ${FLAG[l][0]}`}>{FLAG[l][1]}</span>
                <span>{CATEGORIES[x.category].name}</span>
                <span>{x.author}</span>
                <span>{ago(x.created_at)}</span>
              </small>
            </Link>
          </li>
        ))}
      </ol>
      <section className="rev">
        <div className="meta">
          <span className="cat">{CATEGORIES[e.category].name}</span>
          <span>by {e.author}</span>
          <span>submitted {ago(e.created_at)}</span>
          {e.works_with.length > 0 && <span>{e.works_with.join(', ')}</span>}
          <span>{e.license}</span>
          {e.source_url && <a href={e.source_url} rel="noopener nofollow">source</a>}
        </div>
        <h2>{e.title}</h2>
        {e.description && <p>{e.description}</p>}
        <ul className="checks">
          {checks.map((c, i) => (
            <li key={i} className={c.level === 'block' ? 'bad' : c.level}>
              <i>{c.level === 'ok' ? '✓' : '!'}</i>
              <span>{c.message}</span>
            </li>
          ))}
        </ul>
        <div className="codecard">
          <div className="bar"><code>{e.file_path}</code></div>
          <pre><code>{e.body}</code></pre>
        </div>
        <div className="act">
          <form action={approveEntry}>
            <input type="hidden" name="entryId" value={e.id} />
            <button className="btn r" disabled={blocked}>Approve</button>
            <button className="btn y" name="pick" value="1" disabled={blocked}>Approve as staff pick</button>
          </form>
          <span className="sp" />
          <form action={rejectEntry} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <input type="hidden" name="entryId" value={e.id} />
            <label htmlFor="reason" className="sample">Reason</label>
            <select id="reason" name="reason" defaultValue={blocked ? 'Contains a secret' : REASONS[0]}>
              {REASONS.map((r) => <option key={r}>{r}</option>)}
            </select>
            <button className="btn g">Reject</button>
          </form>
        </div>
      </section>
    </div>
  )
}
