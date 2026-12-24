'use client'

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="wrap">
      <div className="empty">
        <h2>Something broke on our side</h2>
        <p>Try again in a moment. If it keeps happening, the site may be missing a setting.</p>
        <button className="btn r" onClick={reset}>Try again</button>
        {error.digest && <p className="sample" style={{ marginTop: 16 }}>Error {error.digest}</p>}
      </div>
    </main>
  )
}
