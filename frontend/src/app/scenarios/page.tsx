'use client'
import { useQuery } from '@tanstack/react-query'
import { ScenarioSimulator } from '@/components/dashboard/ScenarioSimulator'
import { aiApi } from '@/lib/api'
import { formatIDR, formatDate } from '@/lib/utils'
import { FlaskConical, TrendingUp, TrendingDown } from 'lucide-react'

export default function ScenariosPage() {
  const { data: scenarios } = useQuery({
    queryKey: ['scenarios'],
    queryFn: aiApi.scenarios,
  })

  return (
    <div className="p-6 space-y-6 max-w-screen-xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Scenario Simulation</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Model the financial impact of business decisions before committing
        </p>
      </div>

      <ScenarioSimulator />

      {/* Saved scenarios */}
      {scenarios && scenarios.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <FlaskConical size={16} className="text-indigo-500" />
            Saved Scenarios
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {scenarios.map((s: any) => {
              const impact = s.results?.impact?.profit_impact ?? 0
              return (
                <div key={s.id} className="border border-gray-100 rounded-xl p-4 hover:border-indigo-200 transition-colors">
                  <div className="flex items-start justify-between mb-2">
                    <p className="font-medium text-sm text-gray-800">{s.name}</p>
                    <span className={`flex items-center gap-1 text-xs font-semibold ${impact >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                      {impact >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                      {formatIDR(Math.abs(impact), true)}/mo
                    </span>
                  </div>
                  {s.description && (
                    <p className="text-xs text-gray-400 mb-2">{s.description}</p>
                  )}
                  <p className="text-xs text-gray-400">{formatDate(s.created_at)}</p>
                  {s.results?.warnings?.length > 0 && (
                    <div className="mt-2 text-xs text-yellow-600 bg-yellow-50 px-2 py-1 rounded">
                      {s.results.warnings.length} warning{s.results.warnings.length > 1 ? 's' : ''}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
