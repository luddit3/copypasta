import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="wrap">
      <div className="empty">
        <h2>Nothing to paste here</h2>
        <p>That page doesn’t exist, or the entry isn’t live.</p>
        <Link className="btn r" href="/">Back to the front page</Link>
      </div>
    </main>
  )
}
