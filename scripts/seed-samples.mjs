// Loads 12 example entries for local development. They are posted by a
// placeholder user "copypasta-samples". Do not run this against production
// unless you want example content on the live site.
import { readFile } from 'node:fs/promises'
import postgres from 'postgres'

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set.')
  process.exit(1)
}
const url = new URL(process.env.DATABASE_URL.trim())
url.searchParams.delete('channel_binding')
const sql = postgres(url.toString(), { prepare: false, max: 1 })
const samples = JSON.parse(await readFile(new URL('../seed/samples.json', import.meta.url), 'utf8'))

const [u] = await sql`
  insert into users (github_id, login, name) values (-1, 'copypasta-samples', 'Sample content')
  on conflict (github_id) do update set login = excluded.login returning id`

let added = 0
for (const s of samples) {
  const r = await sql`
    insert into entries (slug, category, title, description, body, file_path, works_with, license, author_id,
                         status, staff_pick, points, published_at, created_at)
    values (${'sample-' + s.key}, ${s.category}, ${s.title}, ${s.description}, ${s.body}, ${s.file_path},
            ${s.works_with}, ${s.license}, ${u.id}, 'live', ${s.staff_pick}, ${s.points},
            now() - ${s.hours_ago + ' hours'}::interval, now() - ${s.hours_ago + ' hours'}::interval)
    on conflict (slug) do nothing returning id`
  added += r.length
}
console.log(`Added ${added} sample entries (${samples.length - added} already there).`)
await sql.end()
