import { notFound } from 'next/navigation'
import { CATEGORIES, isCategory } from '@/lib/categories'
import { ListPage } from '@/components/ListPage'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params
  return isCategory(category) ? { title: CATEGORIES[category].name, description: CATEGORIES[category].blurb } : {}
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>
  searchParams: Promise<{ sort?: string; p?: string }>
}) {
  const { category } = await params
  if (!isCategory(category)) notFound()
  const c = CATEGORIES[category]
  return (
    <>
      <section className="catband">
        <div className="wrap">
          <h1>{c.name}</h1>
          <p>{c.blurb}</p>
        </div>
      </section>
      <ListPage basePath={`/${category}`} heading={c.name} category={category} searchParams={await searchParams} />
    </>
  )
}
