'use client'
import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, FileText, CheckCircle, AlertTriangle, X } from 'lucide-react'
import { useUploadInvoice } from '@/hooks/useFinOps'
import { formatIDR, formatDate, riskColor, statusColor } from '@/lib/utils'
import type { Invoice } from '@/types'

export function InvoiceUpload() {
  const [result, setResult] = useState<Invoice | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { mutate: upload, isPending } = useUploadInvoice()

  const onDrop = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    setError(null)
    setResult(null)
    upload(file, {
      onSuccess: (data) => setResult(data),
      onError: (err: any) => setError(err.response?.data?.detail ?? 'Upload failed'),
    })
  }, [upload])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': [], 'image/*': [] },
    maxFiles: 1,
    disabled: isPending,
  })

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors
          ${isDragActive ? 'border-indigo-400 bg-indigo-50' : 'border-gray-200 hover:border-indigo-300 hover:bg-gray-50'}
          ${isPending ? 'opacity-60 cursor-not-allowed' : ''}`}
      >
        <input {...getInputProps()} />
        <Upload className="mx-auto mb-3 text-gray-400" size={36} />
        {isPending ? (
          <div className="space-y-2">
            <p className="text-sm font-medium text-indigo-600">Processing invoice with AI...</p>
            <div className="w-48 mx-auto h-1.5 bg-gray-200 rounded-full overflow-hidden">
              <div className="h-full bg-indigo-500 rounded-full animate-pulse w-3/4" />
            </div>
          </div>
        ) : (
          <>
            <p className="text-sm font-medium text-gray-700">Drop invoice here or click to browse</p>
            <p className="text-xs text-gray-400 mt-1">PDF, JPG, PNG — max 20MB</p>
          </>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <AlertTriangle size={16} />
          {error}
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-600">
              <CheckCircle size={18} />
              <span className="font-semibold text-sm">Invoice Processed</span>
            </div>
            <div className="flex gap-2">
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor(result.status)}`}>{result.status}</span>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${riskColor(result.risk_level)}`}>{result.risk_level} risk</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><span className="text-gray-500">Invoice #</span><p className="font-medium">{result.invoice_number}</p></div>
            <div><span className="text-gray-500">Total</span><p className="font-bold text-lg">{formatIDR(result.total_amount)}</p></div>
            <div><span className="text-gray-500">Date</span><p>{formatDate(result.invoice_date)}</p></div>
            <div><span className="text-gray-500">Due</span><p>{formatDate(result.due_date)}</p></div>
            <div><span className="text-gray-500">Tax (PPN)</span><p>{formatIDR(result.tax_amount)}</p></div>
            <div><span className="text-gray-500">Subtotal</span><p>{formatIDR(result.subtotal)}</p></div>
          </div>

          {/* Anomaly flags */}
          {result.anomaly_flags.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Anomaly Flags</p>
              {result.anomaly_flags.map((f, i) => (
                <div key={i} className={`flex items-center gap-2 text-xs p-2 rounded-lg ${riskColor(f.severity)}`}>
                  <AlertTriangle size={12} />
                  {f.message}
                </div>
              ))}
            </div>
          )}

          {/* Line items */}
          {result.line_items.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Line Items</p>
              <table className="w-full text-xs">
                <thead><tr className="text-gray-400"><th className="text-left pb-1">Description</th><th className="text-right">Qty</th><th className="text-right">Amount</th></tr></thead>
                <tbody>
                  {result.line_items.map((item, i) => (
                    <tr key={i} className="border-t border-gray-100">
                      <td className="py-1">{item.description}</td>
                      <td className="text-right">{item.qty}</td>
                      <td className="text-right font-medium">{formatIDR(item.amount, true)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Journal entries */}
          {result.journal_entries.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Journal Entries</p>
              <table className="w-full text-xs">
                <thead><tr className="text-gray-400"><th className="text-left pb-1">Account</th><th className="text-right">Debit</th><th className="text-right">Credit</th></tr></thead>
                <tbody>
                  {result.journal_entries.map((e, i) => (
                    <tr key={i} className="border-t border-gray-100">
                      <td className="py-1">{e.account}</td>
                      <td className="text-right">{e.debit > 0 ? formatIDR(e.debit, true) : '—'}</td>
                      <td className="text-right">{e.credit > 0 ? formatIDR(e.credit, true) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
