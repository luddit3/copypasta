export const metadata = { title: 'Sign-in problem', robots: { index: false } }

export default async function SignInError({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const { reason } = await searchParams
  return (
    <main className="wrap">
      <div className="notice bad" style={{ maxWidth: 640 }}>
        <b>Sign-in didn’t work</b>
        {(reason ?? 'Something went wrong.').slice(0, 200)}
        <div style={{ marginTop: 12 }}><a className="btn r" href="/auth/github">Try again</a></div>
      </div>
    </main>
  )
}
