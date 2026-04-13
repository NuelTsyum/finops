'use client'
import { useVendorScorecard } from '@/hooks/useFinOps'
import { formatIDR } from '@/lib/utils'
import { Star, AlertTriangle, TrendingUp } from 'lucide-react'

export default function VendorsPage() {
  const { data: vendors, isLoading } = useVendorScorecard()

  return (
    <div className="p-6 space-y-6 max-w-screen-xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Vendor Intelligence</h1>
        <p className="text-sm text-gray-500 mt-0.5">AI-ranked vendor performance scorecard</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Rank</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Vendor</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Total Spend</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Invoices</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Avg Delay</th>
              <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Reliability</th>
              <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Score</th>
              <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
            </tr>
          </thead>
          <tbody>
            {isLoading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-gray-50">
                    {Array.from({ length: 8 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-gray-100 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              : vendors?.map((v, idx) => (
                  <tr key={v.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-gray-400 font-medium">#{idx + 1}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{v.name}</p>
                      {v.email && <p className="text-xs text-gray-400">{v.email}</p>}
                    </td>
                    <td className="px-4 py-3 text-right font-medium">{formatIDR(v.total_spend, true)}</td>
                    <td className="px-4 py-3 text-right text-gray-500">{v.total_invoices}</td>
                    <td className="px-4 py-3 text-right">
                      <span className={`text-xs font-medium ${v.avg_delay_days > 7 ? 'text-red-500' : 'text-gray-500'}`}>
                        {v.avg_delay_days.toFixed(1)}d
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Star size={12} className={v.reliability_score > 0.8 ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'} />
                        <span className="text-xs font-medium">{(v.reliability_score * 100).toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <div className="w-16 bg-gray-100 rounded-full h-1.5">
                          <div
                            className={`h-1.5 rounded-full ${v.composite_score > 0.6 ? 'bg-emerald-500' : v.composite_score > 0.3 ? 'bg-yellow-500' : 'bg-red-500'}`}
                            style={{ width: `${Math.max(0, v.composite_score * 100)}%` }}
                          />
                        </div>
                        <span className="text-xs text-gray-500">{(v.composite_score * 100).toFixed(0)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {v.risk_flag ? (
                        <span className="flex items-center justify-center gap-1 text-xs text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                          <AlertTriangle size={10} />
                          Risk
                        </span>
                      ) : (
                        <span className="flex items-center justify-center gap-1 text-xs text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                          <TrendingUp size={10} />
                          Good
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
