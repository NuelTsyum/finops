'use client'
import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bot, Send, Loader2, AlertTriangle, TrendingUp, TrendingDown, Info } from 'lucide-react'
import { GlassCard, SectionHeader } from '@/components/ui/GlassCard'
import { useAskAnalyst } from '@/hooks/useFinOps'
import { clsx } from 'clsx'
import type { AnalystResponse } from '@/types'

const INSIGHTS = [
  {
    icon: AlertTriangle,
    color: '#ffaa00',
    judul: 'Anggaran Marketing Melebihi Batas',
    isi: 'Anggaran marketing terlampaui 13.3% periode ini. Pertimbangkan realokasi dari Perjalanan (37% belum terpakai).',
    waktu: '2 mnt lalu',
  },
  {
    icon: TrendingDown,
    color: '#ff3366',
    judul: 'Risiko Arus Kas — 30 Hari',
    isi: 'Prediksi AI menunjukkan potensi kekurangan kas di bulan November jika burn rate saat ini berlanjut.',
    waktu: '1 jam lalu',
  },
  {
    icon: TrendingUp,
    color: '#00ff88',
    judul: 'Pendapatan Naik 12.4%',
    isi: 'Pertumbuhan pendapatan melampaui pertumbuhan pengeluaran (3.2%). Margin laba terus membaik.',
    waktu: '3 jam lalu',
  },
  {
    icon: Info,
    color: '#00d4ff',
    judul: 'Peringatan Vendor',
    isi: 'PT. Sumber Makmur rata-rata terlambat 8.3 hari — 2.1x di atas rata-rata vendor Anda. Tinjau kontrak.',
    waktu: '5 jam lalu',
  },
]

function InsightCard({ insight, index }: { insight: typeof INSIGHTS[0]; index: number }) {
  const Icon = insight.icon
  return (
    <motion.div
      initial={{ opacity: 0, x: 10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.07 }}
      className="glass rounded-glass p-3 border transition-all duration-150 hover:scale-[1.01] cursor-default"
      style={{
        borderColor: `${insight.color}20`,
        background: `linear-gradient(135deg, ${insight.color}08 0%, transparent 100%)`,
      }}
    >
      <div className="flex items-start gap-2.5">
        <div className="p-1.5 rounded flex-shrink-0 mt-0.5" style={{ background: `${insight.color}15` }}>
          <Icon size={12} style={{ color: insight.color }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <p className="text-xs font-semibold" style={{ color: insight.color }}>{insight.judul}</p>
            <span className="text-2xs text-text-dim font-mono flex-shrink-0">{insight.waktu}</span>
          </div>
          <p className="text-2xs text-text-muted leading-relaxed">{insight.isi}</p>
        </div>
      </div>
    </motion.div>
  )
}

interface Pesan {
  peran: 'user' | 'asisten'
  isi: string
  error?: boolean
}

const SARAN_PERTANYAAN = [
  'Kenapa profit turun?',
  'Departemen mana paling boros?',
  'Prediksi cashflow bulan depan?',
  'Vendor mana yang bermasalah?',
]

export function AIInsightsPanel() {
  const [tab, setTab] = useState<'insights' | 'chat'>('insights')
  const [pesan, setPesan] = useState<Pesan[]>([
    { peran: 'asisten', isi: 'Halo! Saya AI Analis Keuangan Anda. Tanyakan apa saja tentang keuangan perusahaan.' },
  ])
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const { mutate: tanya, isPending } = useAskAnalyst()

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [pesan])

  const kirim = (q: string) => {
    if (!q.trim() || isPending) return
    setPesan(prev => [...prev, { peran: 'user', isi: q }])
    setInput('')
    tanya(q, {
      onSuccess: (res: AnalystResponse) => {
        setPesan(prev => [...prev, {
          peran: 'asisten',
          isi: res.error ? 'Maaf, terjadi kesalahan. Pastikan OpenAI API key sudah dikonfigurasi.' : res.answer,
          error: !!res.error,
        }])
      },
      onError: () => {
        setPesan(prev => [...prev, { peran: 'asisten', isi: 'Permintaan gagal. Silakan coba lagi.', error: true }])
      },
    })
  }

  return (
    <GlassCard animate={false} padding="none" className="flex flex-col h-full">
      <div className="flex items-center justify-between px-5 pt-5 pb-0">
        <SectionHeader title="AI Intelijen" subtitle="Didukung GPT-4" accent="violet" />
        <div className="flex glass rounded-glass overflow-hidden border border-border mb-4">
          {(['insights', 'chat'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={clsx(
                'px-3 py-1.5 text-2xs font-mono transition-all',
                tab === t ? 'bg-violet-subtle text-violet-DEFAULT' : 'text-text-muted hover:text-text-secondary'
              )}
            >
              {t === 'insights' ? '⚡ Wawasan' : '💬 Chat'}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {tab === 'insights' ? (
          <motion.div
            key="insights"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="px-5 pb-5 space-y-2.5 overflow-y-auto flex-1"
          >
            {INSIGHTS.map((ins, i) => <InsightCard key={i} insight={ins} index={i} />)}
          </motion.div>
        ) : (
          <motion.div
            key="chat"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="flex flex-col flex-1 overflow-hidden"
          >
            <div className="flex-1 overflow-y-auto px-5 py-3 space-y-3 no-scrollbar">
              {pesan.map((msg, i) => (
                <div key={i} className={clsx('flex gap-2', msg.peran === 'user' ? 'flex-row-reverse' : '')}>
                  <div className={clsx(
                    'w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0',
                    msg.peran === 'user' ? 'bg-cyan-gradient' : 'bg-violet-subtle border border-violet-DEFAULT/30'
                  )}>
                    {msg.peran === 'user'
                      ? <span className="text-void text-2xs font-bold">A</span>
                      : <Bot size={12} className="text-violet-DEFAULT" />
                    }
                  </div>
                  <div className={clsx(
                    'max-w-[80%] rounded-glass px-3 py-2 text-xs leading-relaxed',
                    msg.peran === 'user'
                      ? 'bg-cyan-subtle border border-cyan-DEFAULT/20 text-text-primary rounded-tr-sm'
                      : msg.error
                      ? 'bg-rose-subtle border border-rose-DEFAULT/20 text-rose-DEFAULT rounded-tl-sm'
                      : 'glass border border-white/8 text-text-secondary rounded-tl-sm'
                  )}>
                    {msg.isi}
                  </div>
                </div>
              ))}
              {isPending && (
                <div className="flex gap-2">
                  <div className="w-6 h-6 rounded-full bg-violet-subtle border border-violet-DEFAULT/30 flex items-center justify-center">
                    <Bot size={12} className="text-violet-DEFAULT" />
                  </div>
                  <div className="glass rounded-glass rounded-tl-sm px-3 py-2.5 border border-white/8">
                    <Loader2 size={12} className="animate-spin text-violet-DEFAULT" />
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {pesan.length <= 1 && (
              <div className="px-5 pb-2 flex flex-wrap gap-1.5">
                {SARAN_PERTANYAAN.map(q => (
                  <button
                    key={q}
                    onClick={() => kirim(q)}
                    className="text-2xs bg-violet-subtle border border-violet-DEFAULT/20 text-violet-DEFAULT px-2.5 py-1 rounded-full hover:bg-violet-DEFAULT/20 transition-colors font-mono"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            <div className="px-5 pb-5 pt-2 border-t border-white/5">
              <div className="flex gap-2">
                <input
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && kirim(input)}
                  placeholder="Tanya tentang keuangan perusahaan..."
                  disabled={isPending}
                  className="input-glass flex-1 text-xs"
                />
                <button
                  onClick={() => kirim(input)}
                  disabled={isPending || !input.trim()}
                  className="p-2.5 bg-violet-subtle border border-violet-DEFAULT/30 text-violet-DEFAULT rounded-glass hover:bg-violet-DEFAULT/20 disabled:opacity-40 transition-all"
                >
                  <Send size={13} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </GlassCard>
  )
}
