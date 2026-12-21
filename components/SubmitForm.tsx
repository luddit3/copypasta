'use client'
import { useActionState } from 'react'
import { submitEntry, type SubmitState } from '@/lib/actions'
import { LICENSES, WORKS_WITH } from '@/lib/categories'

export function SubmitForm() {
  const [state, action, pending] = useActionState<SubmitState, FormData>(submitEntry, {})
  const f = state.fields ?? {}
  const v = (k: string) => (typeof f[k] === 'string' ? (f[k] as string) : undefined)
  const works = Array.isArray(f.works_with) ? f.works_with : []
  // key forces the uncontrolled fields to take the returned values after an error
  return (
    <form className="form" action={action} key={JSON.stringify(f)}>
      <div>
        <label htmlFor="title">Title <span className="hint">what it does, in plain words</span></label>
        <input id="title" name="title" type="text" required minLength={5} maxLength={90} defaultValue={v('title')} placeholder="A test fixer that is not allowed to skip tests" />
      </div>
      <div className="two">
        <div>
          <label htmlFor="category">Category</label>
          <select id="category" name="category" required defaultValue={v('category') ?? ''}>
            <option value="" disabled>Choose one</option>
            <option value="agents">Agent</option>
            <option value="skills">Skill</option>
            <option value="harness">Harness (CLAUDE.md, hooks, MCP, rules)</option>
          </select>
        </div>
        <div>
          <label htmlFor="file_path">File path <span className="hint">where it goes</span></label>
          <input id="file_path" name="file_path" type="text" maxLength={200} defaultValue={v('file_path')} placeholder=".claude/agents/test-fixer.md" />
        </div>
      </div>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend style={{ fontWeight: 600, marginBottom: 6 }}>Works with</legend>
        <div className="chips">
          {WORKS_WITH.map((w) => (
            <label key={w}>
              <input type="checkbox" name="works_with" value={w} defaultChecked={works.includes(w)} />
              {w}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="description">Short description <span className="hint">one or two sentences</span></label>
        <input id="description" name="description" type="text" maxLength={280} defaultValue={v('description')} />
      </div>
      <div>
        <label htmlFor="body">The config <span className="hint">paste the whole file. Never include real keys or passwords.</span></label>
        <textarea id="body" name="body" required spellCheck={false} defaultValue={v('body')} placeholder={'---\nname: my-agent\ndescription: ...\n---'} />
      </div>
      <div className="two">
        <div>
          <label htmlFor="license">License</label>
          <select id="license" name="license" defaultValue={v('license') ?? 'MIT'}>
            {LICENSES.map((l) => <option key={l}>{l}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="source_url">Source link <span className="hint">optional, e.g. a GitHub repo</span></label>
          <input id="source_url" name="source_url" type="url" defaultValue={v('source_url')} placeholder="https://github.com/..." />
        </div>
      </div>
      <p className="err" role="alert">{state.error}</p>
      <div>
        <button className="btn r" type="submit" disabled={pending}>{pending ? 'Checking…' : 'Submit for review'}</button>
      </div>
    </form>
  )
}
