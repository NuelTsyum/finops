'use client'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { useDashboard, useForecast } from '@/hooks/useFinOps'
import { KPIGrid } from '@/components/dashboard/KPIGrid'
import { CashflowChart } from '@/components/charts/CashflowChart'
import { ExpenseDonut, BudgetUtilizationChart } from '@/components/charts/ExpenseCharts'
import { RecentTransactions } from '@/components/dashboard/RecentTransactions'
import { AIInsightsPanel } from '@/components/dashboard/AIInsightsPanel'
import { RefreshCw, Calendar } from 'lucide-react'
import { clsx } from 'clsx'

type Period = 'this_month' | 'last_month' | 'this_quarter' | 'this_year'

const PERIODS: { value: Period; label: string }[] = [
  { value: 'this_month',   label: 'MTD' },
  { value: 'last_month',   label: 'LM' },
  { value: 'this_quarter', label: 'QTD' },
  { value: 'this_year',    label: 'YTD' },
]

export default function DashboardPage() {
  const [period, setPeriod] = useState<Period>('this_month')
  const { data, isLoading, refetch, isFetching } = useDashboard(period)
  const { data: forecast } = useForecast(3)

  return (
    <div className="p-5 space-y-5 max-w-screen-2xl mx-auto">

      {/* ── Page header ──────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-lg font-bold text-text-primary tracking-tight">
            Financial Overview
            <span className="ml-2 text-2xs font-mono text-cyan-DEFAULT align-middle">LIVE</span>
          </h1>
          <p className="text-2xs text-text-muted font-mono mt-0.5">
            PT. MAJU BERSAMA · JAKARTA · IDR
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Period selector */}
          <div className="flex glass rounded-glass overflow-hidden border border-border">
            {PERIODS.map(p => (
              <button
                key={p.value}
                onClick={() => setPeriod(p.value)}
                className={clsx(
                  'px-3 py-1.5 text-2xs font-mono transition-all border-r border-border last:border-0',
                  period === p.value
                    ? 'bg-cyan-subtle text-cyan-DEFAULT'
                    : 'text-text-muted hover:text-text-secondary hover:bg-white/3'
                )}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Refresh */}
          <button
            onClick={() => refetch()}
            className="p-2 glass rounded-glass border border-border text-text-muted hover:text-cyan-DEFAULT hover:border-cyan-DEFAULT/30 transition-all"
          >
            <RefreshCw size={13} className={clsx(isFetching && 'animate-spin')} />
          </button>
        </div>
      </motion.div>

      {/* ── KPI row ───────────────────────────────────────────────────────── */}
      <KPIGrid kpis={data?.kpis} loading={isLoading} />

      {/* ── Cashflow chart (full width) ───────────────────────────────────── */}
      <CashflowChart
        historical={data?.cashflow_trend}
        forecast={forecast?.forecasts}
      />

      {/* ── Middle row: Expense donut + Budget bars ───────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ExpenseDonut data={data?.expense_breakdown} />
        <BudgetUtilizationChart data={data?.budget_utilization} />
      </div>

      {/* ── Bottom row: Transactions + AI panel ──────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2">
          <RecentTransactions />
        </div>
        <div className="xl:col-span-1 min-h-[480px]">
          <AIInsightsPanel />
        </div>
      </div>

    </div>
  )
}
