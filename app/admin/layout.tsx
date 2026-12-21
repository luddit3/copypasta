import { adminOr404, adminStats } from '@/lib/admin'
import { AdminTabs } from '@/components/AdminTabs'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Admin', robots: { index: false } }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await adminOr404()
  const s = await adminStats()
  return (
    <>
      <section className="aband">
        <div className="wrap">
          <h1>Admin</h1>
          <p className="sub">Every submission waits here until you approve it. Votes rank what you let through; staff picks are your thumb on the scale.</p>
          <div className="kpis">
            <div className="hot"><b>{s.pending}</b><small>waiting for review</small></div>
            <div><b>{s.approved}</b><small>approved, last 7 days</small></div>
            <div><b>{s.rejected}</b><small>rejected, last 7 days</small></div>
            <div><b>{s.picks}</b><small>staff picks live</small></div>
          </div>
          <AdminTabs pending={s.pending} />
        </div>
      </section>
      <main className="wrap">{children}</main>
    </>
  )
}
