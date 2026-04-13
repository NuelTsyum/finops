'use client'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { useSimulate } from '@/hooks/useFinOps'
import { aiApi } from '@/lib/api'
import { useQuery } from '@tanstack/react-query'
import { GlassCard, SectionHeader } from '@/components/ui/GlassCard'
import { Play, Save, TrendingUp, TrendingDown, AlertTriangle, FlaskConical } from 'lucide-react'
import { clsx } from 'clsx'
import type { SimulationResult } from '@/types'

function NeonSlider({ label, value, onChange, min, max, step, format }: {
  label: string; value: number; onChange: (v: number) => void
  min: number; max: number; step: number; format?: (v: number) => string
}) {
  const pct = ((value - min) / (max - min)) * 100
  const display = format ? format(value) : String(value)
  return (
    <div>
      <div className="flex justify-between items-center mb-1.5">
        <span className="text-2xs text-text-muted font-mono uppercase tracking-widest">{label}</span>
        <span className="text-xs font-bold font-mono text-cyan-DEFAULT">{display}</span>
      </div>
      <div className="relative h-1.5 bg-surface rounded-full">
        <div className="absolute h-full bg-cyan-DEFAULT rounded-full" style={{ width: `${pct}%`, boxShadow: '0 0 8px rgba(0,212,255,0.6)' }} />
        <input
          type="range" min={min} max={max} step={step} value={value}
          onChange={e => onChange(Number(e.target.value))}
          className="absolute inset-0 w-full opacity-0 cursor-pointer h-full"
        />
      </div>
    </div>
  )
}

export default function ScenariosPage() {
  const [name, setName] = useState('New Scenario')
  const [assumptions, setAssumptions] = useState({
    hire_count: 0, avg_salary: 8_000_000, marketing_increase_pct: 0,
    revenue_growth_pct: 0, capex: 0, price_increase_pct: 0,
  })
  const [result, setResult] = useState<SimulationResult | null>(null)
  const { mutate: simulate, isPending } = useSimulate()
  const { data: saved } = useQuery({ queryKey: ['scenarios'], queryFn: aiApi.scenarios })

  const set = (k: string) => (v: number) => setAssumptions(prev => ({ ...prev, [k]: v }))
  const fmt = (v: number) => v >= 1_000_000 ? `Rp ${(v/1_000_000).toFixed(1)}M` : `Rp ${(v/1_000).toFixed(0)}K`
  const run = (save = false) => simulate({ name, assumptions, save }, { onSuccess: setResult })

  return (
    <div className="p-5 space-y-5 max-w-screen-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-lg font-bold text-text-primary">Scenario Simulation</h1>
        <p className="text-2xs text-text-muted font-mono mt-0.5">Model financial impact before committing resources</p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Assumptions */}
        <GlassCard glow="cyan" padding="lg">
          <SectionHeader title="Assumptions" subtitle="Adjust parameters" accent="cyan" />

          <div className="mb-4">
            <label className="block text-2xs text-text-muted font-mono mb-1.5 uppercase tracking-widest">Scenario Name</label>
            <input value={name} onChange={e => setName(e.target.value)} className="input-glass w-full" />
          </div>

          <div className="space-y-5">
            <NeonSlider label="New Hires" value={assumptions.hire_count} onChange={set('hire_count')} min={0} max={50} step={1} />
            <NeonSlider label="Avg Salary / Month" value={assumptions.avg_salary} onChange={set('avg_salary')} min={3_000_000} max={50_000_000} step={500_000} format={fmt} />
            <NeonSlider label="Marketing Increase" value={assumptions.marketing_increase_pct} onChange={set('marketing_increase_pct')} min={0} max={200} step={5} format={v => `+${v}%`} />
            <NeonSlider label="Revenue Growth" value={assumptions.revenue_growth_pct} onChange={set('revenue_growth_pct')} min={-50} max={200} step={5} format={v => `${v > 0 ? '+' : ''}${v}%`} />
            <NeonSlider label="CAPEX (one-time)" value={assumptions.capex} onChange={set('capex')} min={0} max={500_000_000} step={5_000_000} format={fmt} />
            <NeonSlider label="Price Increase" value={assumptions.price_increase_pct} onChange={set('price_increase_pct')} min={0} max={50} step={1} format={v => `+${v}%`} />
          </div>

          <div className="flex gap-3 mt-6">
            <button onClick={() => run(false)} disabled={isPending} className="btn-cyan flex-1 flex items-center justify-center gap-2 disabled:opacity-50">
              <Play size={13} /> {isPending ? 'Running...' : 'Run Simulation'}
            </button>
            <button onClick={() => run(true)} disabled={isPending || !result} className="btn-glass flex items-center gap-1.5 disabled:opacity-30">
              <Save size={13} /> Save
            </button>
          </div>
        </GlassCard>

        {/* Results */}
        <GlassCard glow={result ? (result.projected.monthly_profit > result.baseline.monthly_profit ? 'emerald' : 'rose') : 'none'} padding="lg">
          <SectionHeader title="Projected Impact" subtitle={result ? `Model: ${result.impact.roi_months ? `ROI in ${result.impact.roi_months}mo` : 'Calculated'}` : 'Run simulation to see results'} accent={result ? (result.projected.monthly_profit > result.baseline.monthly_profit ? 'emerald' : 'rose') : 'cyan'} />

          {!result ? (
            <div className="flex flex-col items-center justify-center h-64 text-text-muted">
              <FlaskConical size={36} className="mb-3 opacity-30" />
              <p className="text-xs font-mono">Adjust parameters and run simulation</p>
            </div>
          ) : (
            <div className="space-y-4">
              {result.warnings.length > 0 && (
                <div className="space-y-1.5">
                  {result.warnings.map((w, i) => (
                    <div key={i} className="flex items-start gap-2 text-2xs font-mono p-2.5 bg-amber-subtle border border-amber-DEFAULT/20 rounded-glass text-amber-DEFAULT">
                      <AlertTriangle size={10} className="mt-0.5 flex-shrink-0" />
                      {w}
                    </div>
                  ))}
                </div>
              )}

              {/* Comparison grid */}
              <div className="grid grid-cols-3 gap-2 text-2xs font-mono text-center">
                <div />
                <div className="bg-surface rounded-glass py-1.5 text-text-muted">BASELINE</div>
                <div className="bg-cyan-subtle border border-cyan-DEFAULT/20 rounded-glass py-1.5 text-cyan-DEFAULT">PROJECTED</div>

                {[
                  { label: 'Revenue/mo', base: result.baseline.monthly_revenue, proj: result.projected.monthly_revenue },
                  { label: 'Expenses/mo', base: result.baseline.monthly_expenses, proj: result.projected.monthly_expenses },
                  { label: 'Profit/mo', base: result.baseline.monthly_profit, proj: result.projected.monthly_profit },
                ].map(({ label, base, proj }) => {
                  const better = proj > base
                  return (
                    <>
                      <div key={label} className="text-left text-text-muted flex items-center py-1">{label}</div>
                      <div className="bg-surface/50 rounded py-1.5 text-text-secondary">{fmt(base)}</div>
                      <div className={clsx('rounded py-1.5 font-bold', better ? 'bg-emerald-subtle text-emerald-DEFAULT' : 'bg-rose-subtle text-rose-DEFAULT')}>
                        {fmt(proj)}
                      </div>
                    </>
                  )
                })}
              </div>

              {/* Impact summary */}
              <div className="border-t border-white/5 pt-3 space-y-2">
                {[
                  { label: 'Profit Impact/mo', value: result.impact.profit_impact },
                  { label: 'Cashflow Impact/mo', value: result.impact.cashflow_impact },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between items-center text-xs font-mono">
                    <span className="text-text-muted">{label}</span>
                    <span className={clsx('font-bold flex items-center gap-1', value >= 0 ? 'text-emerald-DEFAULT' : 'text-rose-DEFAULT')}>
                      {value >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                      {value >= 0 ? '+' : ''}{fmt(value)}
                    </span>
                  </div>
                ))}
                {result.projected.runway_months && (
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-text-muted">Runway</span>
                    <span className="text-cyan-DEFAULT font-bold">{result.projected.runway_months}mo</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Saved scenarios */}
      {saved && saved.length > 0 && (
        <div>
          <SectionHeader title="Saved Scenarios" accent="violet" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {saved.map((s: any, i: number) => {
              const impact = s.results?.impact?.profit_impact ?? 0
              const color = impact >= 0 ? '#00ff88' : '#ff3366'
              return (
                <motion.div
                  key={s.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="glass rounded-panel p-4 border border-white/5 hover:border-violet-DEFAULT/20 transition-all"
                >
                  <div className="flex items-start justify-between mb-2">
                    <p className="text-xs font-semibold text-text-primary">{s.name}</p>
                    <span className="text-2xs font-mono font-bold flex items-center gap-0.5" style={{ color }}>
                      {impact >= 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                      {fmt(Math.abs(impact))}
                    </span>
                  </div>
                  <p className="text-2xs text-text-muted font-mono">{s.created_at?.slice(0, 10)}</p>
                  {s.results?.warnings?.length > 0 && (
                    <div className="mt-2 text-2xs font-mono text-amber-DEFAULT bg-amber-subtle border border-amber-DEFAULT/20 px-2 py-1 rounded">
                      {s.results.warnings.length} warning{s.results.warnings.length > 1 ? 's' : ''}
                    </div>
                  )}
                </motion.div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
