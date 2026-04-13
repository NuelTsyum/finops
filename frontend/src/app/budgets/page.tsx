'use client'
import { useState } from 'react'
import { useBudgets, useCreateBudget, useBudgetAlerts } from '@/hooks/useFinOps'
import { budgetApi } from '@/lib/api'
import { formatIDR, formatDate } from '@/lib/utils'
import { Plus, Sparkles, AlertTriangle } from 'lucide-react'

export default function BudgetsPage() {
  const { data: budgets, isLoading } = useBudgets()
  const { data: alerts } = useBudgetAlerts()
  const { mutate: createBudget, isPending } = useCreateBudget()
  const [showForm, setShowForm] = useState(false)
  const [suggestion, setSuggestion] = useState<any>(null)
  const [form, setForm] = useState({
    category: '',
    period: 'MONTHLY',
    period_start: '',
    period_end: '',
    planned_amount: '',
    alert_threshold: '80',
  })

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [k]: e.target.value }))

  const fetchSuggestion = async () => {
    if (!form.category) return
    const res = await budgetApi.aiSuggest(form.category)
    setSuggestion(res)
    setForm((prev) => ({ ...prev, planned_amount: String(res.suggested_budget) }))
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    createBudget(
      {
        ...form,
        planned_amount: Number(form.planned_amount),
        alert_threshold: Number(form.alert_threshold),
      } as any,
      { onSuccess: () => { setShowForm(false); setSuggestion(null) } }
    )
  }

  return (
    <div className="p-6 space-y-6 max-w-screen-xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Budgets</h1>
          <p className="text-sm text-gray-500 mt-0.5">Plan and track spending by category</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors"
        >
          <Plus size={16} />
          New Budget
        </button>
      </div>

      {/* Alerts */}
      {alerts && alerts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {alerts.map((a: any) => (
            <div
              key={a.id}
              className={`flex items-center gap-3 p-3 rounded-xl border ${
                a.over_budget ? 'bg-red-50 border-red-200' : 'bg-yellow-50 border-yellow-200'
              }`}
            >
              <AlertTriangle size={16} className={a.over_budget ? 'text-red-500' : 'text-yellow-500'} />
              <div className="text-sm">
                <p className="font-medium">{a.category}</p>
                <p className={`text-xs ${a.over_budget ? 'text-red-600' : 'text-yellow-600'}`}>
                  {a.utilization_pct}% used · {formatIDR(a.actual, true)} / {formatIDR(a.planned, true)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create form */}
      {showForm && (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-indigo-100">
          <h2 className="font-semibold text-gray-800 mb-4">Create Budget</h2>
          <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <div className="flex gap-2">
                <input
                  required
                  value={form.category}
                  onChange={set('category')}
                  className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  placeholder="e.g. Marketing"
                />
                <button
                  type="button"
                  onClick={fetchSuggestion}
                  className="flex items-center gap-1 px-3 py-2 bg-purple-50 text-purple-600 rounded-xl text-xs font-medium hover:bg-purple-100"
                >
                  <Sparkles size={12} />
                  AI Suggest
                </button>
              </div>
              {suggestion && (
                <p className="text-xs text-purple-600 mt-1">
                  AI suggests: {formatIDR(suggestion.suggested_budget, true)} (based on {suggestion.based_on_months}mo avg)
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Period</label>
              <select
                value={form.period}
                onChange={set('period')}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              >
                <option value="MONTHLY">Monthly</option>
                <option value="QUARTERLY">Quarterly</option>
                <option value="YEARLY">Yearly</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
              <input
                type="date"
                required
                value={form.period_start}
                onChange={set('period_start')}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
              <input
                type="date"
                required
                value={form.period_end}
                onChange={set('period_end')}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Planned Amount (IDR)</label>
              <input
                type="number"
                required
                value={form.planned_amount}
                onChange={set('planned_amount')}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                placeholder="10000000"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Alert Threshold (%)</label>
              <input
                type="number"
                min="1"
                max="100"
                value={form.alert_threshold}
                onChange={set('alert_threshold')}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </div>

            <div className="md:col-span-2 flex gap-3">
              <button
                type="submit"
                disabled={isPending}
                className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-700 disabled:opacity-60 transition-colors"
              >
                {isPending ? 'Creating...' : 'Create Budget'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-6 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Budget list */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white rounded-xl p-5 shadow-sm animate-pulse h-36" />
            ))
          : budgets?.map((b) => {
              const pct = b.planned_amount > 0 ? (b.actual_amount / b.planned_amount) * 100 : 0
              const isOver = pct > 100
              const isAlert = pct >= b.alert_threshold
              return (
                <div key={b.id} className="bg-white rounded-xl p-5 shadow-sm">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-semibold text-gray-800">{b.category}</p>
                      <p className="text-xs text-gray-400">{b.period} · {formatDate(b.period_start)}</p>
                    </div>
                    {isOver && (
                      <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-medium">Over</span>
                    )}
                  </div>
                  <div className="space-y-1 mb-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Actual</span>
                      <span className="font-medium">{formatIDR(b.actual_amount, true)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Planned</span>
                      <span className="font-medium">{formatIDR(b.planned_amount, true)}</span>
                    </div>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all ${isOver ? 'bg-red-500' : isAlert ? 'bg-yellow-500' : 'bg-indigo-500'}`}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                  <p className={`text-xs mt-1 font-medium ${isOver ? 'text-red-600' : isAlert ? 'text-yellow-600' : 'text-gray-400'}`}>
                    {pct.toFixed(1)}% used
                  </p>
                </div>
              )
            })}
      </div>
    </div>
  )
}
