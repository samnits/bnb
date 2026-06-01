'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ReactNode, useState } from 'react'
import { useTheme } from './ThemeProvider'

const navItems = [
  { href: '/', label: 'Dashboard', icon: '◉' },
  { href: '/areas', label: 'Areas', icon: '▦' },
  { href: '/items', label: 'All Items', icon: '☰' },
  { href: '/budget', label: 'Budget', icon: '◐' },
]

export function Sidebar() {
  const pathname = usePathname()
  const { theme, toggle } = useTheme()
  const [collapsed, setCollapsed] = useState(false)

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/'
    return pathname.startsWith(href)
  }

  return (
    <aside className={`${collapsed ? 'w-20' : 'w-64'} surface border-r flex flex-col transition-all duration-300 sticky top-0 h-screen shrink-0`}>
      {/* Logo */}
      <div className="p-5 border-b border-[color:var(--border)] flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shrink-0">
          <svg viewBox="0 0 24 24" className="w-6 h-6 text-white" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12 L12 3 L21 12" />
            <path d="M5 10 V21 H19 V10" />
            <rect x="9" y="14" width="6" height="7" rx="1" />
          </svg>
        </div>
        {!collapsed && (
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-base leading-tight">Stayly</h1>
            <p className="text-[10px] text-muted uppercase tracking-wider">BnB Planner</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map(item => {
          const active = isActive(item.href)
          return (
            <Link key={item.href} href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                active
                  ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md'
                  : 'text-muted hover:bg-[color:var(--border)] hover:text-[color:var(--text)]'
              }`}>
              <span className="text-lg w-6 text-center">{item.icon}</span>
              {!collapsed && <span>{item.label}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Bottom controls */}
      <div className="p-3 border-t border-[color:var(--border)] space-y-1">
        <button onClick={toggle}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-muted hover:bg-[color:var(--border)] transition">
          <span className="text-lg w-6 text-center">{theme === 'dark' ? '☀' : '☾'}</span>
          {!collapsed && <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>}
        </button>
        <button onClick={() => setCollapsed(c => !c)}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-muted hover:bg-[color:var(--border)] transition">
          <span className="text-lg w-6 text-center">{collapsed ? '→' : '←'}</span>
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 min-w-0 overflow-x-hidden">
        <div className="max-w-6xl mx-auto px-6 lg:px-10 py-8 fade-in">{children}</div>
      </main>
    </div>
  )
}
