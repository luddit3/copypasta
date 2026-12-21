import Link from 'next/link'
import { CATEGORIES, type Category } from '@/lib/categories'
import { categoryCounts } from '@/lib/entries'

export async function Sidebar() {
  const counts = await categoryCounts()
  return (
    <aside>
      <div className="box">
        <h3>How ranking works</h3>
        <p>
          Entries rise with upvotes and sink with age, like Hacker News. Staff picks are hand-chosen while the community grows,
          and get a badge but no extra points. Every submission is reviewed before it goes live.
        </p>
        <Link className="btn r" href="/submit">Share your config</Link>
      </div>
      <div className="box">
        <h3>Browse</h3>
        <ul>
          {(Object.keys(CATEGORIES) as Category[]).map((k) => (
            <li key={k}>
              <Link href={`/${k}`}>{CATEGORIES[k].name}</Link>
              <span>{counts[k] ?? 0}</span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}
