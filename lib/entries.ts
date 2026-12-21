import 'server-only'
import { db } from './db'
import type { Category } from './categories'

export type Entry = {
  id: number
  slug: string
  category: Category
  title: string
  description: string
  body: string
  file_path: string
  works_with: string[]
  license: string
  source_url: string | null
  status: 'pending' | 'live' | 'rejected' | 'hidden'
  staff_pick: boolean
  reject_reason: string | null
  points: number
  comment_count: number
  created_at: Date
  published_at: Date | null
  author_id: number
  author: string
  voted: boolean
}

export type Sort = 'hot' | 'new' | 'top' | 'picks'
export const SORTS: [Sort, string][] = [
  ['hot', 'Hot'],
  ['new', 'New'],
  ['top', 'All-time'],
  ['picks', 'Staff picks'],
]
export const isSort = (s: unknown): s is Sort => SORTS.some(([k]) => k === s)
export const PAGE_SIZE = 30

const cols = (userId: number | null) => db()`
  e.id::int as id, e.slug, e.category, e.title, e.description, e.body, e.file_path, e.works_with, e.license,
  e.source_url, e.status, e.staff_pick, e.reject_reason, e.points, e.comment_count, e.created_at, e.published_at,
  e.author_id::int as author_id, u.login as author,
  ${userId ? db()`exists(select 1 from votes v where v.entry_id = e.id and v.user_id = ${userId})` : db()`false`} as voted`

export async function listEntries(opts: { sort: Sort; category?: Category; page?: number; userId: number | null }) {
  const sql = db()
  const page = Math.max(1, opts.page ?? 1)
  const order =
    opts.sort === 'new'
      ? sql`e.published_at desc`
      : opts.sort === 'top'
        ? sql`e.points desc, e.published_at desc`
        : sql`(e.points - 1) / power(extract(epoch from (now() - e.published_at)) / 3600 + 2, 1.8) desc`
  return sql<Entry[]>`
    select ${cols(opts.userId)}
    from entries e join users u on u.id = e.author_id
    where e.status = 'live'
      ${opts.category ? sql`and e.category = ${opts.category}` : sql``}
      ${opts.sort === 'picks' ? sql`and e.staff_pick` : sql``}
    order by ${order}
    limit ${PAGE_SIZE + 1} offset ${(page - 1) * PAGE_SIZE}`
}

export async function getEntry(slug: string, userId: number | null) {
  const rows = await db()<Entry[]>`
    select ${cols(userId)} from entries e join users u on u.id = e.author_id where e.slug = ${slug}`
  return rows[0] ?? null
}

export async function featuredPick(userId: number | null) {
  const rows = await db()<Entry[]>`
    select ${cols(userId)} from entries e join users u on u.id = e.author_id
    where e.status = 'live' and e.staff_pick
    order by (e.points - 1) / power(extract(epoch from (now() - e.published_at)) / 3600 + 2, 1.8) desc
    limit 1`
  return rows[0] ?? null
}

export async function siteStats() {
  const [s] = await db()<{ entries: number; points: number; picks: number }[]>`
    select count(*)::int as entries, coalesce(sum(points), 0)::int as points,
           count(*) filter (where staff_pick)::int as picks
    from entries where status = 'live'`
  return s
}

export async function categoryCounts() {
  const rows = await db()<{ category: Category; n: number }[]>`
    select category, count(*)::int as n from entries where status = 'live' group by category`
  return Object.fromEntries(rows.map((r) => [r.category, r.n])) as Partial<Record<Category, number>>
}

export async function related(entry: Entry) {
  return db()<{ slug: string; title: string; points: number }[]>`
    select slug, title, points from entries
    where status = 'live' and category = ${entry.category} and id <> ${entry.id}
    order by points desc limit 4`
}

export type Comment = { id: number; body: string; created_at: Date; author: string }
export async function listComments(entryId: number) {
  return db()<Comment[]>`
    select c.id::int as id, c.body, c.created_at, u.login as author
    from comments c join users u on u.id = c.author_id
    where c.entry_id = ${entryId} order by c.created_at`
}

export async function mySubmissions(userId: number) {
  return db()<Pick<Entry, 'slug' | 'title' | 'status' | 'reject_reason' | 'created_at'>[]>`
    select slug, title, status, reject_reason, created_at from entries
    where author_id = ${userId} order by created_at desc limit 20`
}
