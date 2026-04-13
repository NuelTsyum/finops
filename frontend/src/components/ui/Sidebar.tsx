'use client'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Receipt, PieChart, TrendingUp,
  Users, LogOut, ChevronRight, Zap, ShieldCheck,
} from 'lucide-react'
import { clsx } from 'clsx'

const NAV_ITEMS = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard',    warna: 'cyan' },
  { href: '/invoices',  icon: Receipt,         label: 'Invoice',      warna: 'blue',    badge: 3 },
  { href: '/budgets',   icon: PieChart,        label: 'Anggaran',     warna: 'violet' },
  { href: '/approvals', icon: ShieldCheck,     label: 'Persetujuan',  warna: 'amber',   badge: 2 },
  { href: '/vendors',   icon: Users,           label: 'Vendor',       warna: 'emerald' },
  { href: '/scenarios', icon: TrendingUp,      label: 'Simulasi',     warna: 'rose' },
] as const

type Warna = 'cyan' | 'blue' | 'violet' | 'amber' | 'emerald' | 'rose'

const WARNA_MAP: Record<Warna, { teks: string; bg: string; border: string; dot: string }> = {
  cyan:    { teks: 'text-cyan-DEFAULT',    bg: 'bg-cyan-subtle',    border: 'border-cyan-DEFAULT/30',    dot: 'bg-cyan-DEFAULT' },
  blue:    { teks: 'text-blue-neon',       bg: 'bg-blue-subtle',    border: 'border-blue-DEFAULT/30',    dot: 'bg-blue-neon' },
  violet:  { teks: 'text-violet-DEFAULT',  bg: 'bg-violet-subtle',  border: 'border-violet-DEFAULT/30',  dot: 'bg-violet-DEFAULT' },
  amber:   { teks: 'text-amber-DEFAULT',   bg: 'bg-amber-subtle',   border: 'border-amber-DEFAULT/30',   dot: 'bg-amber-DEFAULT' },
  emerald: { teks: 'text-emerald-DEFAULT', bg: 'bg-emerald-subtle', border: 'border-emerald-DEFAULT/30', dot: 'bg-emerald-DEFAULT' },
  rose:    { teks: 'text-rose-DEFAULT',    bg: 'bg-rose-subtle',    border: 'border-rose-DEFAULT/30',    dot: 'bg-rose-DEFAULT' },
}

export function Sidebar() {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)

  return (
    <motion.aside
      animate={{ width: collapsed ? 64 : 220 }}
      transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      className="glass-dark flex flex-col h-screen sticky top-0 z-40 border-r border-white/5 overflow-hidden flex-shrink-0"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/5">
        <div className="relative flex-shrink-0">
          <div className="w-8 h-8 rounded-lg bg-cyan-gradient flex items-center justify-center shadow-glow-cyan">
            <Zap size={16} className="text-void" />
          </div>
          <div className="dot-live absolute -top-0.5 -right-0.5" />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <p className="text-sm font-bold text-text-primary tracking-tight">FinOps OS</p>
              <p className="text-2xs text-text-muted font-mono">v1.0 TERMINAL</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Navigasi */}
      <nav className="flex-1 px-2 py-4 space-y-0.5 overflow-y-auto no-scrollbar">
        {NAV_ITEMS.map((item) => {
          const aktif = pathname === item.href || pathname.startsWith(item.href + '/')
          const c = WARNA_MAP[item.warna as Warna]
          const Icon = item.icon

          return (
            <Link key={item.href} href={item.href}>
              <div className={clsx(
                'relative flex items-center gap-3 px-3 py-2.5 rounded-glass transition-all duration-150 group cursor-pointer',
                aktif
                  ? clsx('glass border', c.bg, c.border)
                  : 'hover:bg-white/5 border border-transparent'
              )}>
                {/* Indikator aktif kiri */}
                {aktif && (
                  <div className={clsx('absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full', c.dot)} />
                )}

                <Icon
                  size={16}
                  className={clsx(
                    'flex-shrink-0 transition-colors',
                    aktif ? c.teks : 'text-text-muted group-hover:text-text-secondary'
                  )}
                />

                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.12 }}
                      className={clsx(
                        'text-sm font-medium flex-1 truncate',
                        aktif ? c.teks : 'text-text-secondary group-hover:text-text-primary'
                      )}
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>

                {/* Badge */}
                {(item as any).badge && !collapsed && (
                  <span className={clsx('text-2xs font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center', c.bg, c.teks)}>
                    {(item as any).badge}
                  </span>
                )}
              </div>
            </Link>
          )
        })}
      </nav>

      {/* Bawah */}
      <div className="px-2 py-3 border-t border-white/5 space-y-0.5">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-glass text-text-muted hover:text-text-secondary hover:bg-white/5 transition-all"
        >
          <motion.div animate={{ rotate: collapsed ? 0 : 180 }} transition={{ duration: 0.2 }}>
            <ChevronRight size={14} />
          </motion.div>
          <AnimatePresence>
            {!collapsed && (
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-xs">
                Ciutkan
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        <Link href="/login">
          <div className="flex items-center gap-3 px-3 py-2 rounded-glass text-text-muted hover:text-rose-DEFAULT hover:bg-rose-subtle transition-all cursor-pointer">
            <LogOut size={14} />
            <AnimatePresence>
              {!collapsed && (
                <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-xs">
                  Keluar
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </Link>
      </div>
    </motion.aside>
  )
}
