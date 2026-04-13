'use client'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { usePendingApprovals, useApprovalAction } from '@/hooks/useFinOps'
import { GlassCard, SectionHeader } from '@/components/ui/GlassCard'
import { CheckCircle, XCircle, AlertTriangle, Clock, ShieldCheck } from 'lucide-react'
import { clsx } from 'clsx'

export default function ApprovalsPage() {
  const { data: approvals, isLoading } = usePendingApprovals()
  const { mutate: action, isPending } = useApprovalAction()
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [processing, setProcessing] = useState<string | null>(null)

  const handle = (id: string, act: 'APPROVED' | 'REJECTED') => {
    setProcessing(id)
    action({ id, action: act, notes: notes[id] }, { onSettled: () => setProcessing(null) })
  }

  const fmt = (v: number) => v >= 1_000_000 ? `Rp ${(v/1_000_000).toFixed(2)}M` : `Rp ${(v/1_000).toFixed(0)}K`

  return (
    <div className="p-5 space-y-5 max-w-screen-xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-lg font-bold text-text-primary">Approval Queue</h1>
        <p className="text-2xs text-text-muted font-mono mt-0.5">
          {approvals?.length ?? 0} pending · AI risk-scored
        </p>
      </motion.div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="glass rounded-panel p-5 animate-pulse h-28" />
          ))}
        </div>
      ) : approvals?.length === 0 ? (
        <GlassCard glow="emerald" padding="lg" className="text-center py-16">
          <ShieldCheck size={40} className="mx-auto text-emerald-DEFAULT mb-3" style={{ filter: 'drop-shadow(0 0 12px rgba(0,255,136,0.5))' }} />
          <p className="font-semibold text-text-primary">All clear!</p>
          <p className="text-xs text-text-muted mt-1 font-mono">No pending approvals</p>
        </GlassCard>
      ) : (
        <div className="space-y-3">
          {approvals?.map((a, i) => {
            const risk = a.ai_risk_score ?? 0
            const riskColor = risk > 0.7 ? '#ff3366' : risk > 0.4 ? '#ffaa00' : '#00ff88'
            const riskLabel = risk > 0.7 ? 'HIGH' : risk > 0.4 ? 'MEDIUM' : 'LOW'

            return (
              <motion.div
                key={a.id}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.06 }}
                className="glass rounded-panel p-5 border border-white/5 hover:border-amber-DEFAULT/20 transition-all"
              >
                <div className="flex items-start gap-4">
                  {/* Risk gauge */}
                  <div className="flex-shrink-0 text-center">
                    <div
                      className="w-14 h-14 rounded-full border-2 flex items-center justify-center"
                      style={{ borderColor: riskColor, boxShadow: `0 0 16px ${riskColor}40` }}
                    >
                      <span className="text-xs font-bold font-mono" style={{ color: riskColor }}>
                        {(risk * 100).toFixed(0)}
                      </span>
                    </div>
                    <p className="text-2xs font-mono mt-1" style={{ color: riskColor }}>{riskLabel}</p>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <Clock size={12} className="text-amber-DEFAULT" />
                      <span className="text-base font-bold font-mono text-text-primary">{fmt(a.amount)}</span>
                      {a.invoice_id && (
                        <span className="text-2xs font-mono text-text-muted bg-surface px-2 py-0.5 rounded border border-border">
                          INV {a.invoice_id.slice(0, 8)}
                        </span>
                      )}
                    </div>

                    {a.ai_flags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {a.ai_flags.map((f: any, fi: number) => (
                          <span key={fi} className="flex items-center gap-1 text-2xs font-mono px-2 py-0.5 rounded-full bg-rose-subtle border border-rose-DEFAULT/20 text-rose-DEFAULT">
                            <AlertTriangle size={9} />
                            {f.message}
                          </span>
                        ))}
                      </div>
                    )}

                    <p className="text-2xs text-text-muted font-mono mb-3">
                      Requested {a.created_at?.slice(0, 10)}
                    </p>

                    <input
                      value={notes[a.id] ?? ''}
                      onChange={e => setNotes(prev => ({ ...prev, [a.id]: e.target.value }))}
                      placeholder="Add review notes (optional)..."
                      className="input-glass w-full text-2xs"
                    />
                  </div>

                  <div className="flex flex-col gap-2 flex-shrink-0">
                    <button
                      onClick={() => handle(a.id, 'APPROVED')}
                      disabled={isPending && processing === a.id}
                      className="flex items-center gap-1.5 px-4 py-2 bg-emerald-subtle border border-emerald-DEFAULT/30 text-emerald-DEFAULT text-xs font-mono rounded-glass hover:bg-emerald-DEFAULT/20 disabled:opacity-50 transition-all"
                    >
                      <CheckCircle size={12} /> Approve
                    </button>
                    <button
                      onClick={() => handle(a.id, 'REJECTED')}
                      disabled={isPending && processing === a.id}
                      className="flex items-center gap-1.5 px-4 py-2 bg-rose-subtle border border-rose-DEFAULT/30 text-rose-DEFAULT text-xs font-mono rounded-glass hover:bg-rose-DEFAULT/20 disabled:opacity-50 transition-all"
                    >
                      <XCircle size={12} /> Reject
                    </button>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
