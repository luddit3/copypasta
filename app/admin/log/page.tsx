import Link from 'next/link'
import { adminOr404, recentLog } from '@/lib/admin'
import { undoAction } from '@/lib/actions'
import { ago } from '@/lib/format'

const VERB: Record<string, string> = {
  approve: 'approved', reject: 'rejected', pick: 'picked', unpick: 'unpicked', hide: 'hid', unhide: 'restored', undo: 'undid a change to',
}

export default async function Log() {
  await adminOr404()
  const rows = await recentLog()
  if (!rows.length) return <div className="empty"><h2>No actions yet</h2><p>Approvals, rejections, picks and hidden entries are listed here.</p></div>
  return (
    <ul className="log">
      {rows.map((l) => (
        <li key={l.id}>
          <time>{ago(l.created_at)}</time>
          <span style={{ textDecoration: l.undone ? 'line-through' : undefined }}>
            {l.admin} {VERB[l.action] ?? l.action} <Link href={`/e/${l.slug}`}>{l.title}</Link>
            {l.detail && l.action !== 'undo' ? `: ${l.detail}` : ''}
          </span>
          {!l.undone && l.action !== 'undo' && (
            <form action={undoAction}>
              <input type="hidden" name="logId" value={l.id} />
              <button className="tog">Undo</button>
            </form>
          )}
        </li>
      ))}
    </ul>
  )
}
