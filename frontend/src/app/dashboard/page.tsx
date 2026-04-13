'use client'
import { useState } from 'react'
import { useDashboard, useForecast, useBudgetAlerts } from '@/hooks/useFinOps'
import { KPIGrid } from '@/components/dashboard/KPIGrid'
import { CashflowChart } from '@/components/charts/CashflowChart'
import { ExpenseDonut, BudgetUtilizationChart } from '@/components/charts/ExpenseCharts'
import { AnalystChat } from '@/components/dashboard/AnalystChat'
import { AlertTriangle, RefreshCw } from 'lucide-react'

type Period = 'this_month' | 'last_month' | 'this_quarter' | 'this_year'

const PERIOD_OPTIONS: { value: Period; label: string }[] = [
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'this_quarter', label: 'This Quarter' },
  { value: 'this_year', label: 'This Year' },
]

export default function DashboardPage() {
  const [period, setPeriod] = useState<Period>('this_month')
  const { data, isLoading, refetch } = useDashboard(period)
  const { data: forecast } = useForecast(6)
  const { data: alerts } = useBudgetAlerts()

  return (
    <div className="p-6 space-y-6 max-w-screen-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Financial Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">Real-time overview of your company finances</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-white border border-gray-200 rounded-xl overflow-hidden">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setPeriod(opt.value)}
                className={`px-4 py-2 text-sm font-medium transition-colors
                  ${period === opt.value ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => refetch()}
            className="p-2 bg-white border border-gray-200 rounded-xl hover:bg-gray-50"
          >
            <RefreshCw size={16} className="text-gray-500" />
          </button>
        </div>
      </div>

      {/* Budget alerts banner */}
      {alerts && alerts.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={16} className="text-yellow-600" />
            <span className="text-sm font-semibold text-yellow-800">
              {alerts.length} Budget Alert{alerts.length > 1 ? 's' : ''}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {alerts.map((a: any) => (
              <span
                key={a.id}
                className={`text-xs px-2.5 py-1 rounded-full ${
                  a.over_budget ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                }`}
              >
                {a.category}: {a.utilization_pct}% used {a.over_budget ? '⚠️ OVER' : ''}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* KPI Grid */}
      <KPIGrid kpis={data?.kpis!} loading={isLoading} />

      {/* Cashflow Chart */}
      <CashflowChart
        historical={data?.cashflow_trend ?? []}
        forecast={forecast?.forecasts}
      />

      {/* Forecast warnings */}
      {forecast?.warnings && forecast.warnings.length > 0 && (
        <div className="space-y-2">
          {forecast.warnings.map((w, i) => (
            <div
              key={i}
              className="flex items-center gap-2 text-sm bg-orange-50 border border-orange-200 text-orange-700 px-4 py-2.5 rounded-xl"
            >
              <AlertTriangle size={14} />
              {w}
            </div>
          ))}
        </div>
      )}

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ExpenseDonut data={data?.expense_breakdown ?? []} />
        <BudgetUtilizationChart data={data?.budget_utilization ?? []} />
      </div>

      {/* AI Analyst */}
      <AnalystChat />
    </div>
  )
}
