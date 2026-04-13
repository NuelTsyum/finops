'use client'
import { useState } from 'react'
import { usePendingApprovals, useApprovalAction } from '@/hooks/useFinOps'
import { formatIDR, formatDate, riskColor } from '@/lib/utils'
import { CheckCircle, XCircle, AlertTriangle, Clock } from 'lucide-react'

export default function ApprovalsPage() {
  const { data: approvals, isLoading } = usePendingApprovals()
  const { mutate: action, isPending } = useApprovalAction()
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [processing, setProcessing] = useState<string | null>(null)

  const handle = (id: string, act: 'APPROVED' | 'REJECTED') => {
    setProcessing(id)
    action(
      { id, action: act, notes: notes[id] },
      { onSettled: () => setProcessing(null) }
    )
  }

  return (
    <div className="p-6 space-y-6 max-w-screen-xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Approval Queue</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {approvals?.length ?? 0} pending approval{approvals?.length !== 1 ? 's' : ''}
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl p-5 shadow-sm animate-pulse h-28" />
          ))}
        </div>
      ) : approvals?.length === 0 ? (
        <div className="bg-white rounded-xl p-12 shadow-sm text-center">
          <CheckCircle size={40} className="mx-auto text-emerald-400 mb-3" />
          <p className="font-medium text-gray-700">All caught up!</p>
          <p className="text-sm text-gray-400 mt-1">No pending approvals</p>
        </div>
      ) : (
        <div className="space-y-3">
          {approvals?.map((a) => (
            <div key={a.id} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-3">
                    <Clock size={14} className="text-yellow-500" />
                    <span className="text-sm font-semibold text-gray-800">
                      {formatIDR(a.amount)}
                    </span>
                    {a.ai_risk_score !== null && (
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        a.ai_risk_score > 0.7 ? 'bg-red-100 text-red-600' :
                        a.ai_risk_score > 0.4 ? 'bg-yellow-100 text-yellow-600' :
                        'bg-green-100 text-green-600'
                      }`}>
                        AI Risk: {(a.ai_risk_score * 100).toFixed(0)}%
                      </span>
                    )}
                  </div>

                  {a.ai_flags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {a.ai_flags.map((f, i) => (
                        <span key={i} className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${riskColor(f.severity)}`}>
                          <AlertTriangle size={10} />
                          {f.message}
                        </span>
                      ))}
                    </div>
                  )}

                  <p className="text-xs text-gray-400">
                    Requested {formatDate(a.created_at)}
                    {a.invoice_id && ` · Invoice ${a.invoice_id.slice(0, 8)}...`}
                  </p>

                  <input
                    value={notes[a.id] ?? ''}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [a.id]: e.target.value }))}
                    placeholder="Add review notes (optional)"
                    className="w-full text-xs border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-300"
                  />
                </div>

                <div className="flex gap-2 flex-shrink-0">
                  <button
                    onClick={() => handle(a.id, 'APPROVED')}
                    disabled={isPending && processing === a.id}
                    className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white text-sm rounded-xl hover:bg-emerald-700 disabled:opacity-60 transition-colors"
                  >
                    <CheckCircle size={14} />
                    Approve
                  </button>
                  <button
                    onClick={() => handle(a.id, 'REJECTED')}
                    disabled={isPending && processing === a.id}
                    className="flex items-center gap-1.5 px-4 py-2 bg-red-50 text-red-600 border border-red-200 text-sm rounded-xl hover:bg-red-100 disabled:opacity-60 transition-colors"
                  >
                    <XCircle size={14} />
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
