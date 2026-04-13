'use client'
import { motion } from 'framer-motion'
import { ArrowUpRight, ArrowDownRight, ArrowLeftRight, ExternalLink } from 'lucide-react'
import { GlassCard, SectionHeader } from '@/components/ui/GlassCard'
import { clsx } from 'clsx'

const DATA_TRANSAKSI = [
  { id: '1', date: '15 Agu 2024', description: 'PT. Maju Teknologi — Invoice #089', category: 'Software',    amount: -4_500_000,  type: 'EXPENSE', status: 'LUNAS',   risk: 'RENDAH' },
  { id: '2', date: '14 Agu 2024', description: 'Pembayaran Klien — PT. Sinar Abadi', category: 'Pendapatan', amount: +12_000_000, type: 'INCOME',  status: 'SELESAI', risk: 'RENDAH' },
  { id: '3', date: '14 Agu 2024', description: 'Google Ads — Kampanye Agustus',      category: 'Marketing',  amount: -2_800_000,  type: 'EXPENSE', status: 'LUNAS',   risk: 'SEDANG' },
  { id: '4', date: '13 Agu 2024', description: 'Gaji Karyawan — Agustus 2024',       category: 'Gaji',       amount: -18_500_000, type: 'EXPENSE', status: 'LUNAS',   risk: 'RENDAH' },
  { id: '5', date: '12 Agu 2024', description: 'AWS Cloud Services',                  category: 'Software',   amount: -1_200_000,  type: 'EXPENSE', status: 'PENDING', risk: 'RENDAH' },
  { id: '6', date: '11 Agu 2024', description: 'Pembayaran Klien — CV. Berkah Jaya', category: 'Pendapatan', amount: +8_500_000,  type: 'INCOME',  status: 'SELESAI', risk: 'RENDAH' },
  { id: '7', date: '10 Agu 2024', description: 'Sewa Kantor — Q3 2024',               category: 'Sewa',       amount: -6_000_000,  type: 'EXPENSE', status: 'LUNAS',   risk: 'RENDAH' },
  { id: '8', date: '09 Agu 2024', description: 'Invoice Vendor — Jumlah Tidak Wajar', category: 'Operasional',amount: -9_900_000,  type: 'EXPENSE', status: 'REVIEW',  risk: 'TINGGI' },
]

const STATUS_STYLE: Record<string, string> = {
  LUNAS:   'text-emerald-DEFAULT bg-emerald-subtle border-emerald-DEFAULT/20',
  SELESAI: 'text-cyan-DEFAULT bg-cyan-subtle border-cyan-DEFAULT/20',
  PENDING: 'text-amber-DEFAULT bg-amber-subtle border-amber-DEFAULT/20',
  REVIEW:  'text-rose-DEFAULT bg-rose-subtle border-rose-DEFAULT/20',
}

const RISK_STYLE: Record<string, string> = {
  RENDAH: 'text-text-muted',
  SEDANG: 'text-amber-DEFAULT',
  TINGGI: 'text-rose-DEFAULT',
}

const WARNA_KATEGORI: Record<string, string> = {
  Software:    '#00d4ff',
  Pendapatan:  '#00ff88',
  Marketing:   '#8b5cf6',
  Gaji:        '#ffaa00',
  Sewa:        '#3b82f6',
  Operasional: '#ff3366',
}

export function RecentTransactions() {
  const fmt = (v: number) => {
    const abs = Math.abs(v)
    const str = abs >= 1_000_000
      ? `Rp ${(abs / 1_000_000).toFixed(2)}M`
      : `Rp ${(abs / 1_000).toFixed(0)}K`
    return { str, positif: v > 0 }
  }

  return (
    <GlassCard animate={false} padding="none" className="overflow-hidden">
      <div className="p-5 pb-0">
        <SectionHeader
          title="Transaksi Terbaru"
          subtitle="Aktivitas keuangan terakhir"
          accent="cyan"
          action={
            <button className="text-2xs text-cyan-DEFAULT font-mono hover:text-cyan-dim transition-colors flex items-center gap-1">
              Lihat semua <ExternalLink size={10} />
            </button>
          }
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/5">
              {['TANGGAL', 'KETERANGAN', 'KATEGORI', 'JUMLAH', 'STATUS', 'RISIKO'].map(h => (
                <th key={h} className="px-5 py-2.5 text-left text-2xs font-mono text-text-dim tracking-widest">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DATA_TRANSAKSI.map((txn, i) => {
              const { str, positif } = fmt(txn.amount)
              const catColor = WARNA_KATEGORI[txn.category] ?? '#7a9cc4'
              const isLarge = Math.abs(txn.amount) > 10_000_000

              return (
                <motion.tr
                  key={txn.id}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className={clsx(
                    'border-b border-white/3 group transition-colors duration-100',
                    'hover:bg-white/3',
                    isLarge && 'bg-amber-subtle/20',
                    txn.risk === 'TINGGI' && 'bg-rose-subtle/15'
                  )}
                >
                  <td className="px-5 py-3 text-2xs font-mono text-text-muted whitespace-nowrap">{txn.date}</td>

                  <td className="px-5 py-3 max-w-[200px]">
                    <div className="flex items-center gap-2">
                      <div className={clsx('p-1 rounded flex-shrink-0', positif ? 'bg-emerald-subtle' : 'bg-rose-subtle')}>
                        {txn.type === 'INCOME'
                          ? <ArrowUpRight size={10} className="text-emerald-DEFAULT" />
                          : txn.type === 'EXPENSE'
                          ? <ArrowDownRight size={10} className="text-rose-DEFAULT" />
                          : <ArrowLeftRight size={10} className="text-cyan-DEFAULT" />
                        }
                      </div>
                      <span className="text-xs text-text-secondary truncate group-hover:text-text-primary transition-colors">
                        {txn.description}
                      </span>
                    </div>
                  </td>

                  <td className="px-5 py-3">
                    <span
                      className="text-2xs font-mono px-2 py-0.5 rounded-full border"
                      style={{ color: catColor, background: `${catColor}15`, borderColor: `${catColor}25` }}
                    >
                      {txn.category}
                    </span>
                  </td>

                  <td className="px-5 py-3">
                    <span className={clsx('text-sm font-bold font-mono tabular-nums', positif ? 'text-emerald-DEFAULT' : 'text-rose-DEFAULT')}>
                      {positif ? '+' : '-'}{str}
                    </span>
                  </td>

                  <td className="px-5 py-3">
                    <span className={clsx('text-2xs font-mono px-2 py-0.5 rounded-full border', STATUS_STYLE[txn.status] ?? 'text-text-muted bg-surface border-border')}>
                      {txn.status}
                    </span>
                  </td>

                  <td className="px-5 py-3">
                    <span className={clsx('text-2xs font-mono', RISK_STYLE[txn.risk])}>
                      {txn.risk === 'TINGGI' ? '⚠ ' : ''}{txn.risk}
                    </span>
                  </td>
                </motion.tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </GlassCard>
  )
}
