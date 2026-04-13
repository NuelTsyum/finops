'use client'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { useBudgets, useCreateBudget, useBudgetAlerts } from '@/hooks/useFinOps'
import { budgetApi } from '@/lib/api'
import { GlassCard, SectionHeader } from '@/components/ui/GlassCard'
import { Plus, Sparkles, AlertTriangle, TrendingUp } from 'lucide-react'
import { clsx } from 'clsx'

export default function BudgetsPage() {
  const { data: budgets, isLoading } = useBudgets()
  const { data: alerts } = useBudgetAlerts()
  const { mutate: createBudget, isPending } = useCreateBudget()
  const [showForm, setShowForm] = useState(false)
  const [suggestion, setSuggestion] = useState<any>(null)
  const [form, setForm] = useState({ category: '', period: 'MONTHLY', period_start: '', period_end: '', planned_amount: '', alert_threshold: '80' })

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(prev => ({ ...prev, [k]: e.target.value }))

  const fetchSuggestion = async () => {
    if (!form.category) return
    const res = await budgetApi.aiSuggest(form.category)
    setSuggestion(res)
    setForm(prev => ({ ...prev, planned_amount: String(res.suggested_budget) }))
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    createBudget({ ...form, planned_amount: Number(form.planned_amount), alert_threshold: Number(form.alert_threshold) } as any, {
      onSuccess: () => { setShowForm(false); setSuggestion(null) },
    })
  }

  const fmt = (v: number) => v >= 1_000_000 ? `Rp ${(v/1_000_000).toFixed(1)}M` : `Rp ${(v/1_000).toFixed(0)}K`

  return (
    <div className="p-5 space-y-5 max-w-screen-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-text-primary">Budget Control</h1>
          <p className="text-2xs text-text-muted font-mono mt-0.5">Plan · Track · Optimize with AI suggestions</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-cyan flex items-center gap-2">
          <Plus size={14} /> New Budget
        </button>
      </motion.div>

      {/* Alerts */}
      {alerts && alerts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {alerts.map((a: any) => (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className={clsx(
                'glass rounded-glass p-3 border flex items-center gap-3',
                a.over_budget ? 'border-rose-DEFAULT/30 bg-rose-subtle/30' : 'border-amber-DEFAULT/30 bg-amber-subtle/30'
              )}
            >
              <AlertTriangle size={14} className={a.over_budget ? 'text-rose-DEFAULT' : 'text-amber-DEFAULT'} />
              <div>
                <p className="text-xs font-semibold text-text-primary">{a.category}</p>
                <p className={clsx('text-2xs font-mono', a.over_budget ? 'text-rose-DEFAULT' : 'text-amber-DEFAULT')}>
                  {a.utilization_pct}% used {a.over_budget ? '· OVER BUDGET' : '· Near limit'}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Create form */}
      {showForm && (
        <GlassCard glow="cyan" padding="lg">
          <SectionHeader title="Create Budget" accent="cyan" />
          <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-2xs text-text-muted font-mono mb-1.5 uppercase tracking-widest">Category</label>
              <div className="flex gap-2">
                <input required value={form.category} onChange={set('category')} className="input-glass flex-1" placeholder="e.g. Marketing" />
                <button type="button" onClick={fetchSuggestion} className="flex items-center gap-1 px-3 py-2 bg-violet-subtle border border-violet-DEFAULT/30 text-violet-DEFAULT rounded-glass text-2xs font-mono hover:bg-violet-DEFAULT/20 transition-all">
                  <Sparkles size={11} /> AI
                </button>
              </div>
              {suggestion && (
                <p className="text-2xs text-violet-DEFAULT font-mono mt-1">
                  AI: {fmt(suggestion.suggested_budget)} (6mo avg)
                </p>
              )}
            </div>

            <div>
              <label className="block text-2xs text-text-muted font-mono mb-1.5 uppercase tracking-widest">Period</label>
              <select value={form.period} onChange={set('period')} className="input-glass w-full">
                <option value="MONTHLY">Monthly</option>
                <option value="QUARTERLY">Quarterly</option>
                <option value="YEARLY">Yearly</option>
              </select>
            </div>

            <div>
              <label className="block text-2xs text-text-muted font-mono mb-1.5 uppercase tracking-widest">Planned Amount (IDR)</label>
              <input type="number" required value={form.planned_amount} onChange={set('planned_amount')} className="input-glass w-full" placeholder="10000000" />
            </div>

            <div>
              <label className="block text-2xs text-text-muted font-mono mb-1.5 uppercase tracking-widest">Start Date</label>
              <input type="date" required value={form.period_start} onChange={set('period_start')} className="input-glass w-full" />
            </div>

            <div>
              <label className="block text-2xs text-text-muted font-mono mb-1.5 uppercase tracking-widest">End Date</label>
              <input type="date" required value={form.period_end} onChange={set('period_end')} className="input-glass w-full" />
            </div>

            <div>
              <label className="block text-2xs text-text-muted font-mono mb-1.5 uppercase tracking-widest">Alert Threshold (%)</label>
              <input type="number" min="1" max="100" value={form.alert_threshold} onChange={set('alert_threshold')} className="input-glass w-full" />
            </div>

            <div className="md:col-span-2 lg:col-span-3 flex gap-3">
              <button type="submit" disabled={isPending} className="btn-cyan disabled:opacity-50">
                {isPending ? 'Creating...' : 'Create Budget'}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-glass">Cancel</button>
            </div>
          </form>
        </GlassCard>
      )}

      {/* Budget cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {isLoading
          ? Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="glass rounded-panel p-5 animate-pulse h-40" />
            ))
          : budgets?.map((b, i) => {
              const pct = b.planned_amount > 0 ? (b.actual_amount / b.planned_amount) * 100 : 0
              const isOver = pct > 100
              const isAlert = pct >= b.alert_threshold && !isOver
              const color = isOver ? '#ff3366' : isAlert ? '#ffaa00' : '#00d4ff'

              return (
                <motion.div
                  key={b.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="glass rounded-panel p-5 border transition-all hover:scale-[1.01]"
                  style={{ borderColor: `${color}20` }}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="text-sm font-semibold text-text-primary">{b.category}</p>
                      <p className="text-2xs text-text-muted font-mono">{b.period}</p>
                    </div>
                    {isOver && (
                      <span className="text-2xs font-mono text-rose-DEFAULT bg-rose-subtle border border-rose-DEFAULT/20 px-2 py-0.5 rounded-full">OVER</span>
                    )}
                  </div>

                  <div className="space-y-1 mb-3 text-xs font-mono">
                    <div className="flex justify-between">
                      <span className="text-text-muted">Actual</span>
                      <span style={{ color }}>{fmt(b.actual_amount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-muted">Planned</span>
                      <span className="text-text-secondary">{fmt(b.planned_amount)}</span>
                    </div>
                  </div>

                  <div className="h-1 bg-surface rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(pct, 100)}%` }}
                      transition={{ duration: 0.8, delay: i * 0.05 }}
                      className="h-full rounded-full"
                      style={{ background: color, boxShadow: `0 0 8px ${color}60` }}
                    />
                  </div>
                  <p className="text-2xs font-mono mt-1" style={{ color }}>{pct.toFixed(1)}% used</p>
                </motion.div>
              )
            })
        }
      </div>
    </div>
  )
}
