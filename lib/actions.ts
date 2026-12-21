'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { randomBytes } from 'node:crypto'
import { db } from './db'
import { destroySession, getUser, requireAdmin, requireUser } from './auth'
import { isCategory, LICENSES, WORKS_WITH } from './categories'
import { runChecks, safeHttpsUrl, slugify, worstLevel } from './checks'

const MAX_PENDING_PER_USER = 5

export async function signOut() {
  await destroySession()
  redirect('/')
}

export async function toggleVote(formData: FormData) {
  const user = await requireUser()
  const entryId = Number(formData.get('entryId'))
  if (!Number.isInteger(entryId)) return
  const sql = db()
  await sql.begin(async (tx) => {
    const [e] = await tx`select id from entries where id = ${entryId} and status = 'live' for update`
    if (!e) return
    const added = await tx`insert into votes (user_id, entry_id) values (${user.id}, ${entryId}) on conflict do nothing returning 1`
    if (added.length) {
      await tx`update entries set points = points + 1 where id = ${entryId}`
    } else {
      await tx`delete from votes where user_id = ${user.id} and entry_id = ${entryId}`
      await tx`update entries set points = greatest(points - 1, 1) where id = ${entryId}`
    }
  })
  revalidatePath('/', 'layout')
}

export async function addComment(formData: FormData) {
  const user = await requireUser()
  const entryId = Number(formData.get('entryId'))
  const body = String(formData.get('body') ?? '').trim().slice(0, 2000)
  if (!body || !Number.isInteger(entryId)) return
  const sql = db()
  const [e] = await sql<{ slug: string }[]>`select slug from entries where id = ${entryId} and status = 'live'`
  if (!e) return
  await sql.begin(async (tx) => {
    await tx`insert into comments (entry_id, author_id, body) values (${entryId}, ${user.id}, ${body})`
    await tx`update entries set comment_count = comment_count + 1 where id = ${entryId}`
  })
  revalidatePath(`/e/${e.slug}`)
}

export type SubmitState = { error?: string; fields?: Record<string, string | string[]> }

export async function submitEntry(_prev: SubmitState, formData: FormData): Promise<SubmitState> {
  const user = await getUser()
  if (!user) return { error: 'Sign in with GitHub to submit.' }

  const get = (k: string) => String(formData.get(k) ?? '').trim()
  const fields = {
    title: get('title'),
    category: get('category'),
    file_path: get('file_path'),
    description: get('description'),
    body: String(formData.get('body') ?? '').replace(/\r\n/g, '\n').trimEnd(),
    license: get('license'),
    source_url: get('source_url'),
    works_with: formData.getAll('works_with').map(String).filter((w) => (WORKS_WITH as readonly string[]).includes(w)),
  }
  const fail = (error: string): SubmitState => ({ error, fields })

  if (fields.title.length < 5 || fields.title.length > 90) return fail('Give it a title between 5 and 90 characters.')
  if (!isCategory(fields.category)) return fail('Choose a category.')
  if (!fields.body) return fail('Paste the config itself.')
  if (fields.body.length > 50000) return fail('That file is over 50,000 characters. Trim it or link to it.')
  if (fields.description.length > 280) return fail('Keep the description under 280 characters.')
  if (fields.file_path.length > 200) return fail('That file path is too long.')
  const license = (LICENSES as readonly string[]).includes(fields.license) ? fields.license : 'MIT'
  const source = fields.source_url ? safeHttpsUrl(fields.source_url) : null
  if (fields.source_url && !source) return fail('The source link must start with https://')

  const checks = runChecks({ category: fields.category, body: fields.body })
  if (worstLevel(checks) === 'block') return fail(checks.find((c) => c.level === 'block')!.message)

  const sql = db()
  const [{ n }] = await sql<{ n: number }[]>`select count(*)::int as n from entries where author_id = ${user.id} and status = 'pending'`
  if (n >= MAX_PENDING_PER_USER) return fail(`You already have ${n} submissions waiting for review. Try again once they are reviewed.`)

  const slug = `${slugify(fields.title)}-${randomBytes(3).toString('hex')}`
  await sql`
    insert into entries (slug, category, title, description, body, file_path, works_with, license, source_url, author_id)
    values (${slug}, ${fields.category}, ${fields.title}, ${fields.description}, ${fields.body}, ${fields.file_path},
            ${fields.works_with}, ${license}, ${source}, ${user.id})`
  revalidatePath('/admin')
  redirect(`/e/${slug}?submitted=1`)
}

// ---------- admin ----------

type Action = 'approve' | 'reject' | 'pick' | 'unpick' | 'hide' | 'unhide'

async function logAction(adminId: number, entryId: number, action: Action | 'undo', detail: string | null = null) {
  await db()`insert into admin_log (admin_id, entry_id, action, detail) values (${adminId}, ${entryId}, ${action}, ${detail})`
}

function done() {
  revalidatePath('/', 'layout')
}

export async function approveEntry(formData: FormData) {
  const admin = await requireAdmin()
  const id = Number(formData.get('entryId'))
  const pick = formData.get('pick') === '1'
  const r = await db()`
    update entries set status = 'live', staff_pick = ${pick}, published_at = coalesce(published_at, now()), reject_reason = null
    where id = ${id} and status = 'pending' returning id`
  if (r.length) await logAction(admin.id, id, 'approve', pick ? 'staff pick' : null)
  done()
}

export async function rejectEntry(formData: FormData) {
  const admin = await requireAdmin()
  const id = Number(formData.get('entryId'))
  const reason = String(formData.get('reason') ?? 'Not a working config').slice(0, 200)
  const r = await db()`update entries set status = 'rejected', reject_reason = ${reason} where id = ${id} and status = 'pending' returning id`
  if (r.length) await logAction(admin.id, id, 'reject', reason)
  done()
}

export async function setPick(formData: FormData) {
  const admin = await requireAdmin()
  const id = Number(formData.get('entryId'))
  const on = formData.get('on') === '1'
  const r = await db()`update entries set staff_pick = ${on} where id = ${id} and status in ('live','hidden') returning id`
  if (r.length) await logAction(admin.id, id, on ? 'pick' : 'unpick')
  done()
}

export async function setHidden(formData: FormData) {
  const admin = await requireAdmin()
  const id = Number(formData.get('entryId'))
  const hide = formData.get('hide') === '1'
  const r = await db()`
    update entries set status = ${hide ? 'hidden' : 'live'}
    where id = ${id} and status = ${hide ? 'live' : 'hidden'} returning id`
  if (r.length) await logAction(admin.id, id, hide ? 'hide' : 'unhide')
  done()
}

/** Reverses one logged action, if the entry is still in the state that action left it in. */
export async function undoAction(formData: FormData) {
  const admin = await requireAdmin()
  const logId = Number(formData.get('logId'))
  const sql = db()
  await sql.begin(async (tx) => {
    const [l] = await tx<{ entry_id: number; action: Action }[]>`
      select entry_id::int as entry_id, action from admin_log where id = ${logId} and not undone and action <> 'undo' for update`
    if (!l) return
    const id = l.entry_id
    const changed =
      l.action === 'approve'
        ? await tx`update entries set status = 'pending', staff_pick = false where id = ${id} and status = 'live' returning id`
        : l.action === 'reject'
          ? await tx`update entries set status = 'pending', reject_reason = null where id = ${id} and status = 'rejected' returning id`
          : l.action === 'pick' || l.action === 'unpick'
            ? await tx`update entries set staff_pick = ${l.action === 'unpick'} where id = ${id} returning id`
            : await tx`update entries set status = ${l.action === 'hide' ? 'live' : 'hidden'}
                       where id = ${id} and status = ${l.action === 'hide' ? 'hidden' : 'live'} returning id`
    if (!changed.length) return
    await tx`update admin_log set undone = true where id = ${logId}`
    await tx`insert into admin_log (admin_id, entry_id, action, detail) values (${admin.id}, ${id}, 'undo', ${l.action})`
  })
  done()
}
