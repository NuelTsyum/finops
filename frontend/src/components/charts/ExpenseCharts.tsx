'use client'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { GlassCard, SectionHeader } from '@/components/ui/GlassCard'
import { clsx } from 'clsx'
import type { ExpenseCategory, BudgetUtilization } from '@/types'

const DATA_PENGELUARAN: ExpenseCategory[] = [
  { category: 'Gaji',        amount: 820_000 },
  { category: 'Marketing',   amount: 340_000 },
  { category: 'Operasional', amount: 280_000 },
  { category: 'Software',    amount: 180_000 },
  { category: 'Perjalanan',  amount: 95_000 },
  { category: 'Lainnya',     amount: 65_000 },
]

const DATA_ANGGARAN: BudgetUtilization[] = [
  { id: '1', category: 'Gaji',        planned: 900_000,  actual: 820_000,  utilization_pct: 91,  over_budget: false, alert_threshold: 80 },
  { id: '2', category: 'Marketing',   planned: 300_000,  actual: 340_000,  utilization_pct: 113, over_budget: true,  alert_threshold: 80 },
  { id: '3', category: 'Operasional', planned: 350_000,  actual: 280_000,  utilization_pct: 80,  over_budget: false, alert_threshold: 80 },
  { id: '4', category: 'Software',    planned: 200_000,  actual: 180_000,  utilization_pct: 90,  over_budget: false, alert_threshold: 80 },
  { id: '5', category: 'Perjalanan',  planned: 150_000,  actual: 95_000,   utilization_pct: 63,  over_budget: false, alert_threshold: 80 },
]

const WARNA_NEON = ['#00d4ff', '#00ff88', '#8b5cf6', '#ffaa00', '#ff3366', '#3b82f6']

// Tooltip sederhana — TANPA framer-motion
function TooltipSederhana({ active, payload }: any) {
  if (!active || !payload?.length) return null
  const d = payload[0]
  const fmt = (v: number) => v >= 1_000_000 ? `Rp ${(v / 1_000_000).toFixed(2)}M` : `Rp ${(v / 1_000).toFixed(0)}K`
  return (
    <div className="glass-dark rounded-glass border border-white/10 p-3 text-xs font-mono shadow-terminal">
      <p style={{ color: d.payload.fill ?? d.color }} className="font-semibold mb-1">
        {d.name || d.payload.category}
      </p>
      <p className="text-text-primary">{fmt(d.value)}</p>
    </div>
  )
}

export function ExpenseDonut({ data = DATA_PENGELUARAN }: { data?: ExpenseCategory[] }) {
  const [aktif, setAktif] = useState<number | null>(null)
  const total = data.reduce((s, d) => s + d.amount, 0)
  const fmt = (v: number) => v >= 1_000_000 ? `Rp ${(v / 1_000_000).toFixed(1)}M` : `Rp ${(v / 1_000).toFixed(0)}K`

  return (
    <GlassCard animate={false} padding="lg">
      <SectionHeader title="Rincian Pengeluaran" subtitle="Per kategori" accent="violet" />

      <div className="flex items-center gap-4">
        <div className="relative flex-shrink-0">
          <ResponsiveContainer width={160} height={160}>
            <PieChart>
              <Pie
                data={data}
                dataKey="amount"
                nameKey="category"
                cx="50%"
                cy="50%"
                innerRadius={48}
                outerRadius={72}
                paddingAngle={3}
                onMouseEnter={(_, i) => setAktif(i)}
                onMouseLeave={() => setAktif(null)}
                isAnimationActive={false}
              >
                {data.map((_, i) => (
                  <Cell
                    key={i}
                    fill={WARNA_NEON[i % WARNA_NEON.length]}
                    opacity={aktif === null || aktif === i ? 1 : 0.3}
                    stroke="transparent"
                    style={{
                      filter: aktif === i ? `drop-shadow(0 0 8px ${WARNA_NEON[i % WARNA_NEON.length]}80)` : 'none',
                      transition: 'opacity 0.2s ease',
                    }}
                  />
                ))}
              </Pie>
              <Tooltip content={<TooltipSederhana />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <p className="text-2xs text-text-muted font-mono">TOTAL</p>
            <p className="text-sm font-bold font-mono text-text-primary">{fmt(total)}</p>
          </div>
        </div>

        <div className="flex-1 space-y-2">
          {data.map((item, i) => {
            const pct = (item.amount / total * 100).toFixed(1)
            const color = WARNA_NEON[i % WARNA_NEON.length]
            return (
              <div
                key={item.category}
                onMouseEnter={() => setAktif(i)}
                onMouseLeave={() => setAktif(null)}
                className={clsx(
                  'flex items-center gap-2 transition-opacity cursor-default',
                  aktif !== null && aktif !== i ? 'opacity-40' : 'opacity-100'
                )}
              >
                <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: color, boxShadow: `0 0 6px ${color}80` }} />
                <span className="text-2xs text-text-secondary flex-1 truncate">{item.category}</span>
                <span className="text-2xs font-mono" style={{ color }}>{pct}%</span>
              </div>
            )
          })}
        </div>
      </div>
    </GlassCard>
  )
}

export function BudgetUtilizationChart({ data = DATA_ANGGARAN }: { data?: BudgetUtilization[] }) {
  return (
    <GlassCard animate={false} padding="lg">
      <SectionHeader title="Anggaran vs Realisasi" subtitle="Utilisasi periode ini" accent="amber" />

      <div className="space-y-3">
        {data.map((b, i) => {
          const pct = Math.min(b.utilization_pct, 100)
          const isOver = b.over_budget
          const isAlert = b.utilization_pct >= b.alert_threshold && !isOver
          const color = isOver ? '#ff3366' : isAlert ? '#ffaa00' : '#00d4ff'
          const fmt = (v: number) => v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : `${(v / 1_000).toFixed(0)}K`

          return (
            <motion.div
              key={b.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-2xs text-text-secondary font-medium">{b.category}</span>
                <div className="flex items-center gap-2">
                  <span className="text-2xs font-mono text-text-muted">
                    {fmt(b.actual)} / {fmt(b.planned)}
                  </span>
                  <span
                    className="text-2xs font-mono font-bold px-1.5 py-0.5 rounded"
                    style={{ color, background: `${color}15` }}
                  >
                    {b.utilization_pct.toFixed(0)}%
                  </span>
                </div>
              </div>
              <div className="h-1.5 bg-surface rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.7, delay: i * 0.05 }}
                  className="h-full rounded-full"
                  style={{ background: color, boxShadow: `0 0 6px ${color}50` }}
                />
              </div>
            </motion.div>
          )
        })}
      </div>
    </GlassCard>
  )
}
