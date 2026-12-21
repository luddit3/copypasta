'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function AdminTabs({ pending }: { pending: number }) {
  const path = usePathname()
  const tabs: [string, string][] = [
    ['/admin', `Review queue (${pending})`],
    ['/admin/live', 'Live entries'],
    ['/admin/log', 'Log'],
  ]
  return (
    <nav className="atabs" aria-label="Admin sections">
      {tabs.map(([href, label]) => (
        <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>{label}</Link>
      ))}
    </nav>
  )
}
