import 'server-only'
import { notFound } from 'next/navigation'
import { db } from './db'
import { getUser } from './auth'
import type { Entry } from './entries'

/** Admin pages 404 for everyone else, so the area isn't advertised. */
export async function adminOr404() {
  const u = await getUser()
  if (!u?.is_admin) notFound()
  return u
}

export async function adminStats() {
  const [s] = await db()<{ pending: number; approved: number; rejected: number; picks: number }[]>`
    select
      (select count(*)::int from entries where status = 'pending') as pending,
      (select count(*)::int from admin_log where action = 'approve' and not undone and created_at > now() - interval '7 days') as approved,
      (select count(*)::int from admin_log where action = 'reject' and not undone and created_at > now() - interval '7 days') as rejected,
      (select count(*)::int from entries where status = 'live' and staff_pick) as picks`
  return s
}

export async function pendingEntries() {
  return db()<Entry[]>`
    select e.id::int as id, e.slug, e.category, e.title, e.description, e.body, e.file_path, e.works_with, e.license,
      e.source_url, e.status, e.staff_pick, e.reject_reason, e.points, e.comment_count, e.created_at, e.published_at,
      e.author_id::int as author_id, u.login as author, false as voted
    from entries e join users u on u.id = e.author_id
    where e.status = 'pending' order by e.created_at`
}

export async function liveTitles() {
  return db()<{ title: string; slug: string }[]>`select title, slug from entries where status = 'live'`
}

export async function manageableEntries() {
  return db()<Pick<Entry, 'id' | 'slug' | 'title' | 'category' | 'points' | 'staff_pick' | 'status' | 'published_at' | 'author'>[]>`
    select e.id::int as id, e.slug, e.title, e.category, e.points, e.staff_pick, e.status, e.published_at, u.login as author
    from entries e join users u on u.id = e.author_id
    where e.status in ('live','hidden') order by e.published_at desc limit 500`
}

export async function recentLog() {
  return db()<{ id: number; action: string; detail: string | null; undone: boolean; created_at: Date; admin: string; title: string; slug: string }[]>`
    select l.id::int as id, l.action, l.detail, l.undone, l.created_at, u.login as admin, e.title, e.slug
    from admin_log l join users u on u.id = l.admin_id join entries e on e.id = l.entry_id
    order by l.created_at desc limit 200`
}
