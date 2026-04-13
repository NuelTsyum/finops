'use client'
import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useDropzone } from 'react-dropzone'
import { useInvoices, useUploadInvoice } from '@/hooks/useFinOps'
import { GlassCard, SectionHeader } from '@/components/ui/GlassCard'
import { Upload, FileText, CheckCircle, AlertTriangle, ChevronDown, Filter } from 'lucide-react'
import { clsx } from 'clsx'
import type { InvoiceStatus } from '@/types'

const STATUS_COLORS: Record<string, string> = {
  PENDING:    '#ffaa00',
  PROCESSING: '#00d4ff',
  APPROVED:   '#00ff88',
  PAID:       '#00ff88',
  REJECTED:   '#ff3366',
  DUPLICATE:  '#8b5cf6',
}

const RISK_COLORS: Record<string, string> = {
  LOW:      '#00ff88',
  MEDIUM:   '#ffaa00',
  HIGH:     '#ff3366',
  CRITICAL: '#ff3366',
}

const STATUS_FILTERS = ['ALL', 'PENDING', 'PROCESSING', 'APPROVED', 'PAID', 'REJECTED', 'DUPLICATE'] as const

function UploadZone() {
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const { mutate: upload, isPending } = useUploadInvoice()

  const onDrop = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    setError(null)
    setResult(null)
    upload(file, {
      onSuccess: setResult,
      onError: (err: any) => setError(err.response?.data?.detail ?? 'Upload failed'),
    })
  }, [upload])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': [], 'image/*': [] },
    maxFiles: 1,
    disabled: isPending,
  })

  const fmt = (v: number) => v >= 1_000_000 ? `Rp ${(v/1_000_000).toFixed(2)}M` : `Rp ${(v/1_000).toFixed(0)}K`

  return (
    <GlassCard glow="cyan" padding="lg">
      <SectionHeader title="Upload Invoice" subtitle="AI-powered OCR extraction" accent="cyan" />

      <div
        {...getRootProps()}
        className={clsx(
          'border-2 border-dashed rounded-panel p-8 text-center cursor-pointer transition-all duration-300',
          isDragActive
            ? 'border-cyan-DEFAULT bg-cyan-subtle shadow-glow-cyan'
            : 'border-border hover:border-cyan-DEFAULT/40 hover:bg-cyan-subtle/50',
          isPending && 'opacity-60 cursor-not-allowed'
        )}
      >
        <input {...getInputProps()} />

        {isPending ? (
          <div className="space-y-3">
            <div className="w-12 h-12 mx-auto rounded-full bg-cyan-subtle border border-cyan-DEFAULT/30 flex items-center justify-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
              >
                <Upload size={20} className="text-cyan-DEFAULT" />
              </motion.div>
            </div>
            <p className="text-sm font-mono text-cyan-DEFAULT">Processing with AI...</p>
            <div className="w-48 mx-auto h-0.5 bg-surface rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-cyan-DEFAULT rounded-full"
                animate={{ x: ['-100%', '200%'] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                style={{ width: '60%' }}
              />
            </div>
          </div>
        ) : (
          <>
            <div className="w-12 h-12 mx-auto rounded-full bg-cyan-subtle border border-cyan-DEFAULT/20 flex items-center justify-center mb-3">
              <Upload size={20} className="text-cyan-DEFAULT" />
            </div>
            <p className="text-sm font-medium text-text-secondary">
              {isDragActive ? 'Drop invoice here' : 'Drag & drop or click to upload'}
            </p>
            <p className="text-2xs text-text-muted font-mono mt-1">PDF · JPG · PNG · max 20MB</p>
          </>
        )}
      </div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 p-3 bg-rose-subtle border border-rose-DEFAULT/20 rounded-glass text-xs text-rose-DEFAULT mt-3"
        >
          <AlertTriangle size={13} />
          {error}
        </motion.div>
      )}

      {result && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 glass rounded-glass p-4 border border-emerald-DEFAULT/20 bg-emerald-subtle/30 space-y-3"
        >
          <div className="flex items-center gap-2">
            <CheckCircle size={14} className="text-emerald-DEFAULT" />
            <span className="text-xs font-semibold text-emerald-DEFAULT">Invoice Processed</span>
            <span
              className="ml-auto text-2xs font-mono px-2 py-0.5 rounded-full border"
              style={{ color: RISK_COLORS[result.risk_level], background: `${RISK_COLORS[result.risk_level]}15`, borderColor: `${RISK_COLORS[result.risk_level]}25` }}
            >
              {result.risk_level} RISK
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            {[
              ['Invoice #', result.invoice_number],
              ['Total', fmt(result.total_amount)],
              ['Tax (PPN)', fmt(result.tax_amount)],
              ['Status', result.status],
            ].map(([k, v]) => (
              <div key={k}>
                <span className="text-text-muted">{k}</span>
                <p className="text-text-primary font-semibold">{v}</p>
              </div>
            ))}
          </div>

          {result.anomaly_flags?.length > 0 && (
            <div className="space-y-1">
              {result.anomaly_flags.map((f: any, i: number) => (
                <div key={i} className="flex items-center gap-2 text-2xs p-2 rounded bg-rose-subtle border border-rose-DEFAULT/15 text-rose-DEFAULT">
                  <AlertTriangle size={10} />
                  {f.message}
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}
    </GlassCard>
  )
}

export default function InvoicesPage() {
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [page, setPage] = useState(1)
  const { data, isLoading } = useInvoices({
    status: statusFilter === 'ALL' ? undefined : statusFilter as InvoiceStatus,
    page,
  })

  const fmt = (v: number) => v >= 1_000_000 ? `Rp ${(v/1_000_000).toFixed(2)}M` : `Rp ${(v/1_000).toFixed(0)}K`

  return (
    <div className="p-5 space-y-5 max-w-screen-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-text-primary">Invoice Management</h1>
          <p className="text-2xs text-text-muted font-mono mt-0.5">AI-powered OCR · Auto journal entries · Anomaly detection</p>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-1">
          <UploadZone />
        </div>

        <div className="lg:col-span-2 space-y-4">
          {/* Filters */}
          <div className="flex items-center gap-2 flex-wrap">
            <Filter size={12} className="text-text-muted" />
            {STATUS_FILTERS.map(f => (
              <button
                key={f}
                onClick={() => { setStatusFilter(f); setPage(1) }}
                className={clsx(
                  'px-3 py-1 text-2xs font-mono rounded-full border transition-all',
                  statusFilter === f
                    ? 'bg-cyan-subtle border-cyan-DEFAULT/30 text-cyan-DEFAULT'
                    : 'border-border text-text-muted hover:border-cyan-DEFAULT/20 hover:text-text-secondary'
                )}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Table */}
          <GlassCard padding="none" animate={false}>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-white/5">
                  {['INVOICE #', 'DATE', 'AMOUNT', 'STATUS', 'RISK', 'FLAGS'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-2xs font-mono text-text-dim tracking-widest">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading
                  ? Array.from({ length: 6 }).map((_, i) => (
                      <tr key={i} className="border-b border-white/3">
                        {Array.from({ length: 6 }).map((_, j) => (
                          <td key={j} className="px-4 py-3">
                            <div className="h-3 bg-surface rounded animate-pulse" />
                          </td>
                        ))}
                      </tr>
                    ))
                  : data?.items.map((inv, i) => {
                      const sc = STATUS_COLORS[inv.status] ?? '#7a9cc4'
                      const rc = RISK_COLORS[inv.risk_level] ?? '#7a9cc4'
                      return (
                        <motion.tr
                          key={inv.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: i * 0.03 }}
                          className="border-b border-white/3 hover:bg-white/3 transition-colors"
                        >
                          <td className="px-4 py-3 font-mono text-text-primary font-medium">{inv.invoice_number}</td>
                          <td className="px-4 py-3 font-mono text-text-muted">{inv.invoice_date ?? '—'}</td>
                          <td className="px-4 py-3 font-mono font-bold text-text-primary">{fmt(inv.total_amount)}</td>
                          <td className="px-4 py-3">
                            <span className="text-2xs font-mono px-2 py-0.5 rounded-full border" style={{ color: sc, background: `${sc}15`, borderColor: `${sc}25` }}>
                              {inv.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-2xs font-mono" style={{ color: rc }}>{inv.risk_level}</span>
                          </td>
                          <td className="px-4 py-3">
                            {inv.anomaly_flags.length > 0
                              ? <span className="text-2xs font-mono text-rose-DEFAULT bg-rose-subtle px-2 py-0.5 rounded-full">{inv.anomaly_flags.length} flag{inv.anomaly_flags.length > 1 ? 's' : ''}</span>
                              : <span className="text-text-dim">—</span>
                            }
                          </td>
                        </motion.tr>
                      )
                    })
                }
              </tbody>
            </table>

            <div className="flex items-center justify-between px-4 py-3 border-t border-white/5">
              <span className="text-2xs font-mono text-text-muted">Page {page} · {data?.items.length ?? 0} records</span>
              <div className="flex gap-2">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-glass text-2xs disabled:opacity-30">← Prev</button>
                <button onClick={() => setPage(p => p + 1)} disabled={(data?.items.length ?? 0) < 20} className="btn-glass text-2xs disabled:opacity-30">Next →</button>
              </div>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  )
}
