'use client'
import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { AreaChart, Area, ResponsiveContainer } from 'recharts'
import { TrendingUp, TrendingDown, Wallet, Flame, Clock, DollarSign } from 'lucide-react'
import { clsx } from 'clsx'
import { GlassCard } from '@/components/ui/GlassCard'
import type { DashboardKPIs } from '@/types'

// ── Sparkline statis per tren (tidak random setiap render) ────────────────────
const SPARKLINES: Record<string, { v: number }[]> = {
  up:   [40,45,42,50,48,55,52,60,58,65,62,70].map(v => ({ v })),
  down: [70,65,68,60,62,55,58,50,52,45,48,40].map(v => ({ v })),
  flat: [50,52,48,53,49,51,50,52,48,51,50,52].map(v => ({ v })),
}

const WARNA_CHART: Record<string, string> = {
  cyan:    '#00d4ff',
  emerald: '#00ff88',
  rose:    '#ff3366',
  violet:  '#8b5cf6',
  amber:   '#ffaa00',
}

const WARNA_BG: Record<string, string> = {
  cyan:    'rgba(0,212,255,0.08)',
  emerald: 'rgba(0,255,136,0.08)',
  rose:    'rgba(255,51,102,0.08)',
  violet:  'rgba(139,92,246,0.08)',
  amber:   'rgba(255,170,0,0.08)',
}

interface KPICardConfig {
  judul: string
  nilai: number
  prefix?: string
  suffix?: string
  perubahan: number
  ikon: React.ElementType
  warna: 'cyan' | 'emerald' | 'rose' | 'violet' | 'amber'
  tren: 'up' | 'down' | 'flat'
  subjudul?: string
}

function formatNilai(nilai: number, prefix = '', suffix = '') {
  const f = nilai >= 1_000_000_000
    ? `${(nilai / 1_000_000_000).toFixed(1)}M`
    : nilai >= 1_000_000
    ? `${(nilai / 1_000_000).toFixed(1)}jt`
    : nilai >= 1_000
    ? `${(nilai / 1_000).toFixed(0)}rb`
    : nilai.toFixed(0)
  return `${prefix}${f}${suffix}`
}

function KPICard({ config, index }: { config: KPICardConfig; index: number }) {
  const color = WARNA_CHART[config.warna]
  const naik = config.perubahan > 0
  const Icon = config.ikon
  const sparkData = SPARKLINES[config.tren]

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.06 }}
    >
      <GlassCard glow={config.warna} hover animate={false} className="relative overflow-hidden">
        {/* Glow blob latar */}
        <div
          className="absolute -top-4 -right-4 w-20 h-20 rounded-full blur-2xl pointer-events-none"
          style={{ background: WARNA_BG[config.warna] }}
        />

        <div className="relative z-10">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-2xs text-text-muted uppercase tracking-widest font-medium mb-1">
                {config.judul}
              </p>
              <p className="text-xl font-bold font-mono tabular-nums" style={{ color }}>
                {formatNilai(config.nilai, config.prefix, config.suffix)}
              </p>
              {config.subjudul && (
                <p className="text-2xs text-text-muted mt-0.5">{config.subjudul}</p>
              )}
            </div>
            <div
              className="p-2 rounded-glass flex-shrink-0"
              style={{ background: WARNA_BG[config.warna], border: `1px solid ${color}20` }}
            >
              <Icon size={15} style={{ color }} />
            </div>
          </div>

          {/* Sparkline — isAnimationActive=false agar tidak lag */}
          <div className="h-9 -mx-1 mb-3">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sparkData}>
                <defs>
                  <linearGradient id={`sp-${config.warna}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.25} />
                    <stop offset="100%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="v"
                  stroke={color}
                  strokeWidth={1.5}
                  fill={`url(#sp-${config.warna})`}
                  dot={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center gap-2">
            <span className={clsx(
              'flex items-center gap-1 text-2xs font-mono px-2 py-0.5 rounded-full border',
              naik
                ? 'text-emerald-DEFAULT bg-emerald-subtle border-emerald-DEFAULT/20'
                : 'text-rose-DEFAULT bg-rose-subtle border-rose-DEFAULT/20'
            )}>
              {naik ? <TrendingUp size={9} /> : <TrendingDown size={9} />}
              {naik ? '+' : ''}{config.perubahan.toFixed(1)}%
            </span>
            <span className="text-2xs text-text-muted">vs periode lalu</span>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  )
}

interface KPIGridProps {
  kpis?: DashboardKPIs
  loading?: boolean
}

export function KPIGrid({ kpis, loading }: KPIGridProps) {
  const cards: KPICardConfig[] = useMemo(() => [
    {
      judul: 'Total Pendapatan',
      nilai: kpis?.revenue ?? 2_400_000,
      prefix: 'Rp ',
      perubahan: 12.4,
      ikon: TrendingUp,
      warna: 'cyan',
      tren: 'up',
      subjudul: 'Periode ini',
    },
    {
      judul: 'Total Pengeluaran',
      nilai: kpis?.expenses ?? 1_780_000,
      prefix: 'Rp ',
      perubahan: -3.2,
      ikon: DollarSign,
      warna: 'rose',
      tren: 'down',
      subjudul: 'Semua kategori',
    },
    {
      judul: 'Laba Bersih',
      nilai: kpis?.net_profit ?? 620_000,
      prefix: 'Rp ',
      perubahan: kpis?.profit_margin_pct ?? 8.7,
      ikon: TrendingUp,
      warna: 'emerald',
      tren: 'up',
      subjudul: `${(kpis?.profit_margin_pct ?? 25.8).toFixed(1)}% margin`,
    },
    {
      judul: 'Saldo Kas',
      nilai: kpis?.cash_balance ?? 4_200_000,
      prefix: 'Rp ',
      perubahan: 2.1,
      ikon: Wallet,
      warna: 'violet',
      tren: 'up',
    },
    {
      judul: 'Burn Rate/Bulan',
      nilai: kpis?.monthly_burn ?? 180_000,
      prefix: 'Rp ',
      perubahan: 5.3,
      ikon: Flame,
      warna: 'amber',
      tren: 'up',
      subjudul: 'Rata-rata 3 bulan',
    },
    {
      judul: 'Runway',
      nilai: kpis?.runway_months ?? 14.2,
      suffix: ' bln',
      perubahan: -0.8,
      ikon: Clock,
      warna: (kpis?.runway_months ?? 14) < 6 ? 'rose' : (kpis?.runway_months ?? 14) < 12 ? 'amber' : 'emerald',
      tren: 'flat',
      subjudul: 'Pada burn rate saat ini',
    },
  ], [kpis])

  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="glass rounded-panel p-5 animate-pulse h-36" />
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {cards.map((card, i) => (
        <KPICard key={card.judul} config={card} index={i} />
      ))}
    </div>
  )
}
