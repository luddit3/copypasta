import Link from 'next/link'
import { getUser } from '@/lib/auth'
import { listEntries, PAGE_SIZE, SORTS, isSort, type Sort } from '@/lib/entries'
import type { Category } from '@/lib/categories'
import { EntryList } from './Entry'
import { Sidebar } from './Sidebar'

export async function ListPage({
  basePath,
  heading,
  category,
  searchParams,
  fixedSort,
}: {
  basePath: string
  heading: string
  category?: Category
  searchParams: { sort?: string; p?: string }
  fixedSort?: Sort
}) {
  const user = await getUser()
  const sort: Sort = fixedSort ?? (isSort(searchParams.sort) ? searchParams.sort : 'hot')
  const page = Math.max(1, Number(searchParams.p) || 1)
  const rows = await listEntries({ sort, category, page, userId: user?.id ?? null })
  const more = rows.length > PAGE_SIZE
  const href = (s: Sort, p = 1) => `${basePath}?${new URLSearchParams({ ...(s !== 'hot' && { sort: s }), ...(p > 1 && { p: String(p) }) })}`.replace(/\?$/, '')
  return (
    <main className="wrap">
      <div className="cols">
        <div>
          <div className="lhead">
            <h2>{heading}</h2>
            {!fixedSort && (
              <div className="tabs" role="group" aria-label="Sort">
                {SORTS.map(([k, n]) => (
                  <Link key={k} href={href(k)} aria-current={k === sort ? 'true' : undefined}>
                    {n}
                  </Link>
                ))}
              </div>
            )}
          </div>
          <EntryList entries={rows.slice(0, PAGE_SIZE)} signedIn={!!user} offset={(page - 1) * PAGE_SIZE} />
          <div className="pager">
            {page > 1 && <Link className="btn g" href={href(sort, page - 1)}>Previous</Link>}
            {more && <Link className="btn g" href={href(sort, page + 1)}>More</Link>}
          </div>
        </div>
        <Sidebar />
      </div>
    </main>
  )
}
