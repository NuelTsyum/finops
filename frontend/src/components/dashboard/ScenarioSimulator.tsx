'use client'
import { useState } from 'react'
import { useSimulate } from '@/hooks/useFinOps'
import { formatIDR } from '@/lib/utils'
import { TrendingUp, TrendingDown, AlertTriangle, Play, Save } from 'lucide-react'
import type { SimulationResult } from '@/types'

interface SliderFieldProps {
  label: string
  value: number
  onChange: (v: number) => void
  min: number
  max: number
  step: number
  format?: (v: number) => string
}

function SliderField({ label, value, onChange, min, max, step, format }: SliderFieldProps) {
  const display = format ? format(value) : value.toString()
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-gray-600">{label}</span>
        <span className="font-semibold text-indigo-600">{display}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-indigo-600" />
    </div>
  )
}

function ImpactRow({ label, value, positive }: { label: string; value: number; positive?: boolean }) {
  const isGood = positive !== undefined ? (positive ? value > 0 : value < 0) : value > 0
  return (
    <div className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0">
      <span className="text-sm text-gray-600">{label}</span>
      <span className={`text-sm font-semibold flex items-center gap-1 ${isGood ? 'text-emerald-600' : 'text-red-500'}`}>
        {value > 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
        {formatIDR(Math.abs(value), true)}
      </span>
    </div>
  )
}

export function ScenarioSimulator() {
  const [name, setName] = useState('New Scenario')
  const [assumptions, setAssumptions] = useState({
    hire_count: 0,
    avg_salary: 8_000_000,
    marketing_increase_pct: 0,
    revenue_growth_pct: 0,
    capex: 0,
    price_increase_pct: 0,
  })
  const [result, setResult] = useState<SimulationResult | null>(null)
  const { mutate: simulate, isPending } = useSimulate()

  const set = (key: string) => (v: number) => setAssumptions((prev) => ({ ...prev, [key]: v }))

  const run = (save = false) => {
    simulate({ name, assumptions, save }, {
      onSuccess: setResult,
    })
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Assumptions panel */}
      <div className="bg-white rounded-xl p-5 shadow-sm space-y-5">
        <div>
          <h3 className="font-semibold text-gray-800 mb-1">Scenario Assumptions</h3>
          <input value={name} onChange={(e) => setName(e.target.value)}
            className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300"
            placeholder="Scenario name" />
        </div>

        <SliderField label="New Hires" value={assumptions.hire_count} onChange={set('hire_count')} min={0} max={50} step={1} />
        <SliderField label="Avg Salary / Month" value={assumptions.avg_salary} onChange={set('avg_salary')} min={3_000_000} max={50_000_000} step={500_000} format={(v) => formatIDR(v, true)} />
        <SliderField label="Marketing Increase" value={assumptions.marketing_increase_pct} onChange={set('marketing_increase_pct')} min={0} max={200} step={5} format={(v) => `+${v}%`} />
        <SliderField label="Revenue Growth" value={assumptions.revenue_growth_pct} onChange={set('revenue_growth_pct')} min={-50} max={200} step={5} format={(v) => `${v > 0 ? '+' : ''}${v}%`} />
        <SliderField label="CAPEX (one-time)" value={assumptions.capex} onChange={set('capex')} min={0} max={500_000_000} step={5_000_000} format={(v) => formatIDR(v, true)} />
        <SliderField label="Price Increase" value={assumptions.price_increase_pct} onChange={set('price_increase_pct')} min={0} max={50} step={1} format={(v) => `+${v}%`} />

        <div className="flex gap-2 pt-2">
          <button onClick={() => run(false)} disabled={isPending}
            className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 text-white text-sm py-2.5 rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-colors">
            <Play size={14} /> {isPending ? 'Running...' : 'Run Simulation'}
          </button>
          <button onClick={() => run(true)} disabled={isPending || !result}
            className="px-4 flex items-center gap-1 border border-gray-200 text-gray-600 text-sm py-2.5 rounded-xl hover:bg-gray-50 disabled:opacity-40 transition-colors">
            <Save size={14} /> Save
          </button>
        </div>
      </div>

      {/* Results panel */}
      <div className="bg-white rounded-xl p-5 shadow-sm">
        <h3 className="font-semibold text-gray-800 mb-4">Projected Impact</h3>
        {!result ? (
          <div className="flex items-center justify-center h-48 text-gray-400 text-sm">
            Run a simulation to see results
          </div>
        ) : (
          <div className="space-y-4">
            {/* Warnings */}
            {result.warnings.length > 0 && (
              <div className="space-y-1">
                {result.warnings.map((w, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs bg-yellow-50 text-yellow-700 p-2.5 rounded-lg">
                    <AlertTriangle size={12} className="mt-0.5 flex-shrink-0" />
                    {w}
                  </div>
                ))}
              </div>
            )}

            {/* Comparison table */}
            <div className="grid grid-cols-3 gap-2 text-xs text-center">
              <div />
              <div className="font-semibold text-gray-500 bg-gray-50 rounded-lg py-1">Baseline</div>
              <div className="font-semibold text-indigo-600 bg-indigo-50 rounded-lg py-1">Projected</div>

              {[
                { label: 'Monthly Revenue', base: result.baseline.monthly_revenue, proj: result.projected.monthly_revenue },
                { label: 'Monthly Expenses', base: result.baseline.monthly_expenses, proj: result.projected.monthly_expenses },
                { label: 'Monthly Profit', base: result.baseline.monthly_profit, proj: result.projected.monthly_profit },
                { label: 'Runway', base: result.baseline.runway_months ? `${result.baseline.runway_months}mo` : '∞', proj: result.projected.runway_months ? `${result.projected.runway_months}mo` : '∞' },
              ].map(({ label, base, proj }) => (
                <>
                  <div key={label} className="text-left text-gray-600 flex items-center">{label}</div>
                  <div className="bg-gray-50 rounded py-1 font-medium">{typeof base === 'number' ? formatIDR(base, true) : base}</div>
                  <div className={`rounded py-1 font-semibold ${typeof proj === 'number' && typeof base === 'number' && proj > base ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>
                    {typeof proj === 'number' ? formatIDR(proj, true) : proj}
                  </div>
                </>
              ))}
            </div>

            {/* Impact summary */}
            <div className="border-t border-gray-100 pt-3">
              <ImpactRow label="Profit Impact / Month" value={result.impact.profit_impact} />
              <ImpactRow label="Cashflow Impact / Month" value={result.impact.cashflow_impact} />
              {result.impact.roi_months && (
                <div className="flex justify-between py-2 text-sm">
                  <span className="text-gray-600">ROI Payback</span>
                  <span className="font-semibold text-blue-600">{result.impact.roi_months} months</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
