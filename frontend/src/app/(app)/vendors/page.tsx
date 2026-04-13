'use client'
import { motion } from 'framer-motion'
import { useVendorScorecard } from '@/hooks/useFinOps'
import { GlassCard, SectionHeader } from '@/components/ui/GlassCard'
import { AlertTriangle, TrendingUp, Star } from 'lucide-react'
import { clsx } from 'clsx'

export default function VendorsPage() {
  const { data: vendors, isLoading } = useVendorScorecard()

  const fmt = (v: number) => v >= 1_000_000 ? `Rp ${(v/1_000_000).toFixed(1)}M` : `Rp ${(v/1_000).toFixed(0)}K`

  return (
    <div className="p-5 space-y-5 max-w-screen-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-lg font-bold text-text-primary">Vendor Intelligence</h1>
        <p className="text-2xs text-text-muted font-mono mt-0.5">AI-ranked performance scorecard · Reliability analysis</p>
      </motion.div>

      <GlassCard padding="none" animate={false}>
        <div className="p-5 pb-0">
          <SectionHeader title="Vendor Scorecard" subtitle="Ranked by composite performance score" accent="emerald" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-white/5">
                {['RANK', 'VENDOR', 'TOTAL SPEND', 'INVOICES', 'AVG DELAY', 'RELIABILITY', 'SCORE', 'STATUS'].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-2xs font-mono text-text-dim tracking-widest">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading
                ? Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i} className="border-b border-white/3">
                      {Array.from({ length: 8 }).map((_, j) => (
                        <td key={j} className="px-5 py-4">
                          <div className="h-3 bg-surface rounded animate-pulse" />
                        </td>
                      ))}
                    </tr>
                  ))
                : vendors?.map((v, i) => {
                    const scorePct = Math.max(0, v.composite_score * 100)
                    const scoreColor = scorePct > 60 ? '#00ff88' : scorePct > 30 ? '#ffaa00' : '#ff3366'

                    return (
                      <motion.tr
                        key={v.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.04 }}
                        className="border-b border-white/3 hover:bg-white/3 transition-colors group"
                      >
                        <td className="px-5 py-4">
                          <span className="text-2xs font-mono text-text-muted">#{i + 1}</span>
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-semibold text-text-primary group-hover:text-cyan-DEFAULT transition-colors">{v.name}</p>
                          {v.email && <p className="text-2xs text-text-muted font-mono">{v.email}</p>}
                        </td>

                        <td className="px-5 py-4 font-mono font-bold text-text-primary">{fmt(v.total_spend)}</td>

                        <td className="px-5 py-4 font-mono text-text-secondary">{v.total_invoices}</td>

                        <td className="px-5 py-4">
                          <span className={clsx('font-mono text-xs', v.avg_delay_days > 7 ? 'text-rose-DEFAULT' : 'text-text-muted')}>
                            {v.avg_delay_days.toFixed(1)}d
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <div className="flex gap-0.5">
                              {Array.from({ length: 5 }).map((_, si) => (
                                <Star
                                  key={si}
                                  size={10}
                                  className={si < Math.round(v.reliability_score * 5) ? 'text-amber-DEFAULT fill-amber-DEFAULT' : 'text-text-dim'}
                                />
                              ))}
                            </div>
                            <span className="text-2xs font-mono text-text-muted">{(v.reliability_score * 100).toFixed(0)}%</span>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-1 bg-surface rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{ width: `${scorePct}%`, background: scoreColor, boxShadow: `0 0 6px ${scoreColor}60` }}
                              />
                            </div>
                            <span className="text-2xs font-mono" style={{ color: scoreColor }}>
                              {scorePct.toFixed(0)}
                            </span>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          {v.risk_flag ? (
                            <span className="flex items-center gap-1 text-2xs font-mono text-rose-DEFAULT bg-rose-subtle border border-rose-DEFAULT/20 px-2 py-0.5 rounded-full">
                              <AlertTriangle size={9} /> Risk
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-2xs font-mono text-emerald-DEFAULT bg-emerald-subtle border border-emerald-DEFAULT/20 px-2 py-0.5 rounded-full">
                              <TrendingUp size={9} /> Good
                            </span>
                          )}
                        </td>
                      </motion.tr>
                    )
                  })
              }
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  )
}
