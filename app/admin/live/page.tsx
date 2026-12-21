import Link from 'next/link'
import { adminOr404, manageableEntries } from '@/lib/admin'
import { setHidden, setPick } from '@/lib/actions'
import { CATEGORIES } from '@/lib/categories'
import { ago } from '@/lib/format'

export default async function LiveEntries() {
  await adminOr404()
  const rows = await manageableEntries()
  if (!rows.length) return <div className="empty"><h2>No live entries yet</h2><p>Approve something from the queue and it shows up here.</p></div>
  return (
    <div className="scroll">
      <table className="t stack">
        <thead>
          <tr><th>Entry</th><th>Category</th><th>Points</th><th>Staff pick</th><th>On site</th></tr>
        </thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.id} className={e.status === 'hidden' ? 'off' : ''}>
              <td data-l="Entry">
                <Link href={`/e/${e.slug}`}>{e.title}</Link>
                <div className="sample">by {e.author}, {ago(e.published_at)}</div>
              </td>
              <td data-l="Category">{CATEGORIES[e.category].name}</td>
              <td data-l="Points">{e.points}</td>
              <td data-l="Staff pick">
                <form action={setPick}>
                  <input type="hidden" name="entryId" value={e.id} />
                  <input type="hidden" name="on" value={e.staff_pick ? '0' : '1'} />
                  <button className="tog" aria-pressed={e.staff_pick}>{e.staff_pick ? 'Picked' : 'Pick'}</button>
                </form>
              </td>
              <td data-l="On site">
                <form action={setHidden}>
                  <input type="hidden" name="entryId" value={e.id} />
                  <input type="hidden" name="hide" value={e.status === 'hidden' ? '0' : '1'} />
                  <button className="tog">{e.status === 'hidden' ? 'Show' : 'Hide'}</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
