import { ListPage } from '@/components/ListPage'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'New' }

export default async function NewPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  return (
    <>
      <section className="catband">
        <div className="wrap">
          <h1>New</h1>
          <p>Everything, newest first. This is where the community finds things before they hit the front page.</p>
        </div>
      </section>
      <ListPage basePath="/new" heading="Latest" searchParams={await searchParams} fixedSort="new" />
    </>
  )
}
