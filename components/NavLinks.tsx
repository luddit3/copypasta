'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LINKS: [string, string][] = [
  ['/', 'Top'],
  ['/new', 'New'],
  ['/agents', 'Agents'],
  ['/skills', 'Skills'],
  ['/harness', 'Harness'],
]

export function NavLinks({ admin }: { admin: boolean }) {
  const path = usePathname()
  const links = admin ? [...LINKS, ['/admin', 'Admin'] as [string, string]] : LINKS
  return (
    <nav>
      {links.map(([href, label]) => {
        const on = href === '/' ? path === '/' : path === href || path.startsWith(href + '/')
        return (
          <Link key={href} href={href} aria-current={on ? 'page' : undefined}>
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
