import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getUser } from '@/lib/auth'
import { addComment } from '@/lib/actions'
import { CATEGORIES } from '@/lib/categories'
import { getEntry, listComments, related } from '@/lib/entries'
import { ago } from '@/lib/format'
import { CopyButton } from '@/components/CopyButton'
import { EntryMeta, VoteButton } from '@/components/Entry'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ submitted?: string }> }

export async function generateMetadata({ params }: Props) {
  const e = await getEntry((await params).slug, null)
  return e?.status === 'live' ? { title: e.title, description: e.description } : { title: 'Entry', robots: { index: false } }
}

export default async function EntryPage({ params, searchParams }: Props) {
  const { slug } = await params
  const { submitted } = await searchParams
  const user = await getUser()
  const e = await getEntry(slug, user?.id ?? null)
  // Only live entries are public. Authors and admins can see the rest.
  if (!e || (e.status !== 'live' && !(user && (user.is_admin || user.id === e.author_id)))) notFound()
  const [comments, more] = await Promise.all([listComments(e.id), related(e)])
  const cat = CATEGORIES[e.category]
  const where =
    e.category === 'agents' ? (
      <>Save it as <code>{e.file_path || '.claude/agents/<name>.md'}</code> in your project, or under <code>~/.claude/agents/</code> for every project.</>
    ) : e.category === 'skills' ? (
      <>Create the folder and save it as <code>{e.file_path || '.claude/skills/<name>/SKILL.md'}</code>.</>
    ) : (
      <>Save it as <code>{e.file_path || 'the file named above'}</code> at your repo root, or merge it into the file you already have.</>
    )

  return (
    <main className="wrap">
      <div className="cols">
        <div>
          {e.status === 'pending' && (
            <div className="notice">
              <b>{submitted ? 'Thanks, it’s in the review queue' : 'Waiting for review'}</b>
              Only you and the admins can see this page until it’s approved. Once it’s live, votes decide where it ranks.
            </div>
          )}
          {e.status === 'rejected' && (
            <div className="notice bad">
              <b>Not approved</b>
              {e.reject_reason ?? 'This submission was not approved.'}
            </div>
          )}
          {e.status === 'hidden' && (
            <div className="notice bad">
              <b>Hidden</b>
              This entry has been taken off the site.
            </div>
          )}
          <div className="crumbs">
            <Link href="/">Top</Link> / <Link href={`/${e.category}`}>{cat.name}</Link>
          </div>
          <div className="dhead">
            <VoteButton entry={e} signedIn={!!user} />
            <div>
              <h1>{e.title}</h1>
              {e.description && <p>{e.description}</p>}
              <EntryMeta entry={e} />
            </div>
          </div>
          <div className="codecard">
            <div className="bar">
              <code>{e.file_path}</code>
              <CopyButton text={e.body} />
            </div>
            <pre><code>{e.body}</code></pre>
          </div>
          <ol className="how">
            <li>Copy the file above.</li>
            <li>{where}</li>
            <li>Restart your agent session so it picks up the change.</li>
          </ol>

          {e.status === 'live' && (
            <section className="disc" id="discussion">
              <h2>Discussion</h2>
              {comments.length === 0 && <p className="sample">No comments yet.</p>}
              {comments.map((c) => (
                <div className="cm" key={c.id}>
                  <div className="meta"><b>{c.author}</b><span>{ago(c.created_at)}</span></div>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{c.body}</p>
                </div>
              ))}
              {user ? (
                <form className="addc" action={addComment}>
                  <input type="hidden" name="entryId" value={e.id} />
                  <input id="comment" name="body" type="text" maxLength={2000} required placeholder="Add a comment" aria-label="Add a comment" />
                  <button className="btn r">Post</button>
                </form>
              ) : (
                <p><a href={`/auth/github?next=/e/${e.slug}`}>Sign in with GitHub</a> to comment.</p>
              )}
            </section>
          )}
        </div>
        <aside>
          <div className="box">
            <h3>About this entry</h3>
            <dl className="facts">
              <dt>Category</dt><dd>{cat.name}</dd>
              {e.works_with.length > 0 && (<><dt>Works with</dt><dd>{e.works_with.join(', ')}</dd></>)}
              <dt>License</dt><dd>{e.license}</dd>
              <dt>Posted</dt><dd>{ago(e.published_at ?? e.created_at)} by {e.author}</dd>
              <dt>Lines</dt><dd>{e.body.split('\n').length}</dd>
              {e.source_url && (<><dt>Source</dt><dd><a href={e.source_url} rel="noopener nofollow ugc">{new URL(e.source_url).hostname}</a></dd></>)}
            </dl>
          </div>
          {more.length > 0 && (
            <div className="box">
              <h3>More {cat.name.toLowerCase()}</h3>
              <ul>
                {more.map((r) => (
                  <li key={r.slug}><Link href={`/e/${r.slug}`}>{r.title}</Link><span>{r.points}</span></li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </main>
  )
}
