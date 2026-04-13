'use client'
import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Bell, ChevronDown, Command, X, TrendingUp, TrendingDown } from 'lucide-react'
import { clsx } from 'clsx'

const TICKER_ITEMS = [
  { symbol: 'PENDAPATAN', value: 'Rp 2.4M',   change: +12.4, up: true },
  { symbol: 'PENGELUARAN', value: 'Rp 1.8M',  change: -3.2,  up: false },
  { symbol: 'LABA',        value: 'Rp 620K',  change: +8.7,  up: true },
  { symbol: 'BURN',        value: 'Rp 180K',  change: +2.1,  up: false },
  { symbol: 'RUNWAY',      value: '14.2 bln', change: -0.8,  up: false },
  { symbol: 'INVOICE',     value: '23 terbuka', change: +5,  up: false },
  { symbol: 'ANGGARAN',    value: '78% terpakai', change: +4.3, up: false },
  { symbol: 'VENDOR',      value: '12 aktif', change: 0,     up: true },
]

// Ticker tidak pakai framer-motion — pakai CSS animation agar lebih ringan
function TickerTape() {
  const doubled = [...TICKER_ITEMS, ...TICKER_ITEMS]
  return (
    <div className="overflow-hidden flex-1 mx-4">
      <div className="flex gap-6 whitespace-nowrap animate-ticker">
        {doubled.map((item, i) => (
          <div key={i} className="flex items-center gap-2 text-2xs font-mono">
            <span className="text-text-muted tracking-widest">{item.symbol}</span>
            <span className="text-text-primary font-semibold">{item.value}</span>
            <span className={clsx('flex items-center gap-0.5', item.up ? 'text-emerald-DEFAULT' : 'text-rose-DEFAULT')}>
              {item.up ? <TrendingUp size={9} /> : <TrendingDown size={9} />}
              {item.change > 0 ? '+' : ''}{item.change}%
            </span>
            <span className="text-text-dim">│</span>
          </div>
        ))}
      </div>
    </div>
  )
}

const PERINTAH = [
  { label: 'Ke Dashboard',        shortcut: 'G D', href: '/dashboard' },
  { label: 'Upload Invoice',      shortcut: 'U I', href: '/invoices' },
  { label: 'Lihat Anggaran',      shortcut: 'G A', href: '/budgets' },
  { label: 'Persetujuan Pending', shortcut: 'G P', href: '/approvals' },
  { label: 'Scorecard Vendor',    shortcut: 'G V', href: '/vendors' },
  { label: 'Jalankan Simulasi',   shortcut: 'G S', href: '/scenarios' },
]

function CommandPalette({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('')
  const filtered = PERINTAH.filter(c => c.label.toLowerCase().includes(query.toLowerCase()))

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-void/70 backdrop-blur-sm" />
      <motion.div
        initial={{ scale: 0.96, y: -16 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.96, y: -16 }}
        transition={{ duration: 0.18 }}
        className="relative w-full max-w-lg glass-dark rounded-card border border-cyan-DEFAULT/20 shadow-terminal overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-white/5">
          <Search size={15} className="text-cyan-DEFAULT flex-shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Cari perintah, halaman, data..."
            className="flex-1 bg-transparent text-sm text-text-primary placeholder-text-muted outline-none font-mono"
          />
          <button onClick={onClose} className="text-text-muted hover:text-text-secondary">
            <X size={13} />
          </button>
        </div>
        <div className="py-1 max-h-64 overflow-y-auto">
          {filtered.map((cmd, i) => (
            <a
              key={i}
              href={cmd.href}
              onClick={onClose}
              className="flex items-center justify-between px-4 py-2.5 hover:bg-cyan-subtle transition-colors group"
            >
              <span className="text-sm text-text-secondary group-hover:text-text-primary">{cmd.label}</span>
              <span className="text-2xs font-mono text-text-muted bg-surface px-2 py-0.5 rounded border border-border">
                {cmd.shortcut}
              </span>
            </a>
          ))}
        </div>
        <div className="px-4 py-2 border-t border-white/5 flex gap-4 text-2xs text-text-dim font-mono">
          <span>↑↓ navigasi</span><span>↵ pilih</span><span>esc tutup</span>
        </div>
      </motion.div>
    </motion.div>
  )
}

const NOTIFIKASI = [
  { type: 'warning', msg: 'Anggaran Marketing 94% terpakai', time: '2 mnt lalu' },
  { type: 'alert',   msg: 'Invoice duplikat terdeteksi: INV-2024-089', time: '15 mnt lalu' },
  { type: 'info',    msg: 'Prediksi arus kas Q3 diperbarui', time: '1 jam lalu' },
  { type: 'success', msg: 'Invoice INV-2024-091 disetujui', time: '2 jam lalu' },
]

// Jam — pakai state yang hanya update setiap menit, bukan setiap detik
function LiveClock() {
  const [waktu, setWaktu] = useState('')

  useEffect(() => {
    const update = () => setWaktu(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }))
    update()
    // Update setiap menit, bukan setiap detik — hemat CPU
    const t = setInterval(update, 60_000)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="flex items-center gap-2 flex-shrink-0">
      <div className="dot-live" />
      <span className="text-2xs font-mono text-text-muted tabular-nums">{waktu}</span>
      <span className="text-2xs font-mono text-text-dim">WIB</span>
    </div>
  )
}

export function TopBar() {
  const [showCommand, setShowCommand] = useState(false)
  const [showNotif, setShowNotif] = useState(false)

  const handleKey = useCallback((e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setShowCommand(true) }
    if (e.key === 'Escape') { setShowCommand(false); setShowNotif(false) }
  }, [])

  useEffect(() => {
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [handleKey])

  return (
    <>
      <header className="glass-dark border-b border-white/5 h-12 flex items-center px-4 gap-4 sticky top-0 z-30">
        <LiveClock />
        <div className="w-px h-4 bg-border" />
        <TickerTape />
        <div className="w-px h-4 bg-border" />

        {/* Tombol cari */}
        <button
          onClick={() => setShowCommand(true)}
          className="flex items-center gap-2 glass rounded-glass px-3 py-1.5 text-xs text-text-muted hover:text-text-secondary hover:border-cyan-DEFAULT/20 transition-all group"
        >
          <Search size={12} className="group-hover:text-cyan-DEFAULT transition-colors" />
          <span className="hidden sm:block">Cari</span>
          <span className="hidden sm:flex items-center gap-1 ml-2 text-2xs bg-surface px-1.5 py-0.5 rounded border border-border font-mono">
            <Command size={9} /> K
          </span>
        </button>

        {/* Notifikasi */}
        <div className="relative">
          <button
            onClick={() => setShowNotif(!showNotif)}
            className="relative p-1.5 rounded-glass text-text-muted hover:text-text-secondary hover:bg-white/5 transition-all"
          >
            <Bell size={15} />
            <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 bg-rose-DEFAULT rounded-full" />
          </button>

          <AnimatePresence>
            {showNotif && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                transition={{ duration: 0.12 }}
                className="absolute right-0 top-full mt-2 w-76 glass-dark rounded-panel border border-white/8 shadow-terminal overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-text-primary">Notifikasi</span>
                  <span className="text-2xs text-cyan-DEFAULT font-mono">{NOTIFIKASI.length} baru</span>
                </div>
                {NOTIFIKASI.map((n, i) => (
                  <div key={i} className="px-4 py-3 border-b border-white/5 hover:bg-white/3 transition-colors last:border-0">
                    <div className="flex items-start gap-2">
                      <div className={clsx('w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0', {
                        'bg-amber-DEFAULT':   n.type === 'warning',
                        'bg-rose-DEFAULT':    n.type === 'alert',
                        'bg-cyan-DEFAULT':    n.type === 'info',
                        'bg-emerald-DEFAULT': n.type === 'success',
                      })} />
                      <div>
                        <p className="text-xs text-text-secondary">{n.msg}</p>
                        <p className="text-2xs text-text-muted mt-0.5 font-mono">{n.time}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Profil */}
        <button className="flex items-center gap-2 glass rounded-glass px-2.5 py-1.5 hover:border-cyan-DEFAULT/20 transition-all">
          <div className="w-6 h-6 rounded-full bg-cyan-gradient flex items-center justify-center text-void text-2xs font-bold">
            A
          </div>
          <span className="text-xs text-text-secondary hidden sm:block">Admin</span>
          <ChevronDown size={11} className="text-text-muted" />
        </button>
      </header>

      <AnimatePresence>
        {showCommand && <CommandPalette onClose={() => setShowCommand(false)} />}
      </AnimatePresence>
    </>
  )
}
