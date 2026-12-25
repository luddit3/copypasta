import Link from 'next/link'
import { CATEGORIES } from '@/lib/categories'
import { toggleVote } from '@/lib/actions'
import { ago, plural } from '@/lib/format'
import type { Entry } from '@/lib/entries'

const Up = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M8 3l6 8H2z" fill="currentColor" />
  </svg>
)

export function VoteButton({ entry, signedIn }: { entry: Entry; signedIn: boolean }) {
  if (!signedIn)
    return (
      <a className="vote" href={`/auth/github?next=/e/${entry.slug}`} aria-label={`Sign in to upvote ${entry.title}`}>
        <Up />
        <span>{entry.points}</span>
      </a>
    )
  return (
    <form action={toggleVote}>
      <input type="hidden" name="entryId" value={entry.id} />
      <button className="vote" aria-pressed={entry.voted} aria-label={`Upvote ${entry.title}`} disabled={entry.status !== 'live'}>
        <Up />
        <span>{entry.points}</span>
      </button>
    </form>
  )
}

export function EntryMeta({ entry }: { entry: Entry }) {
  return (
    <div className="meta">
      <Link className="cat" href={`/${entry.category}`}>
        {CATEGORIES[entry.category].name}
      </Link>
      {entry.staff_pick && <span className="badge">Staff pick</span>}
      <span>by {entry.author}</span>
      <span>{ago(entry.published_at ?? entry.created_at)}</span>
      <Link href={`/e/${entry.slug}#discussion`}>{plural(entry.comment_count, 'comment')}</Link>
      {entry.works_with.length > 0 && <span>{entry.works_with.join(', ')}</span>}
    </div>
  )
}

export function EntryList({ entries, signedIn, offset = 0 }: { entries: Entry[]; signedIn: boolean; offset?: number }) {
  if (!entries.length) return <p className="empty-list">Nothing here yet. Be the first to <Link href="/submit">submit something</Link>.</p>
  return (
    <ol className="list">
      {entries.map((e, i) => (
        <li className="row" key={e.id}>
          <div className="rank">{offset + i + 1}.</div>
          <VoteButton entry={e} signedIn={signedIn} />
          <div>
            <h3>
              <Link href={`/e/${e.slug}`}>{e.title}</Link>
            </h3>
            {e.description && <p>{e.description}</p>}
            <EntryMeta entry={e} />
          </div>
        </li>
      ))}
    </ol>
  )
}
