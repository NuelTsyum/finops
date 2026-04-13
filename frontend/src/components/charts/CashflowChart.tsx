'use client'
import { useState } from 'react'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts'
import { GlassCard, SectionHeader } from '@/components/ui/GlassCard'
import { clsx } from 'clsx'
import type { CashflowPoint, ForecastPoint } from '@/types'

const DATA_HISTORIS: CashflowPoint[] = [
  { period: 'Jan', inflow: 1_800_000, outflow: 1_400_000, net: 400_000 },
  { period: 'Feb', inflow: 2_100_000, outflow: 1_600_000, net: 500_000 },
  { period: 'Mar', inflow: 1_950_000, outflow: 1_750_000, net: 200_000 },
  { period: 'Apr', inflow: 2_400_000, outflow: 1_800_000, net: 600_000 },
  { period: 'Mei', inflow: 2_200_000, outflow: 1_900_000, net: 300_000 },
  { period: 'Jun', inflow: 2_600_000, outflow: 1_850_000, net: 750_000 },
  { period: 'Jul', inflow: 2_800_000, outflow: 2_100_000, net: 700_000 },
  { period: 'Agu', inflow: 2_400_000, outflow: 1_780_000, net: 620_000 },
]

const DATA_PREDIKSI: ForecastPoint[] = [
  { period: 'Sep', predicted_net: 680_000, predicted_inflow: 2_500_000, predicted_outflow: 1_820_000, lower_bound: 500_000, upper_bound: 860_000, confidence: 0.8, model: 'prophet' },
  { period: 'Okt', predicted_net: 720_000, predicted_inflow: 2_650_000, predicted_outflow: 1_930_000, lower_bound: 520_000, upper_bound: 920_000, confidence: 0.8, model: 'prophet' },
  { period: 'Nov', predicted_net: 580_000, predicted_inflow: 2_400_000, predicted_outflow: 1_820_000, lower_bound: 380_000, upper_bound: 780_000, confidence: 0.75, model: 'prophet' },
]

// Tooltip sederhana — TANPA framer-motion (tidak kompatibel di dalam Recharts)
function Tooltip_({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  const fmt = (v: number) => v >= 1_000_000 ? `Rp ${(v / 1_000_000).toFixed(2)}M` : `Rp ${(v / 1_000).toFixed(0)}K`
  return (
    <div className="glass-dark rounded-glass border border-cyan-DEFAULT/20 p-3 shadow-terminal text-xs font-mono min-w-[150px]">
      <p className="text-cyan-DEFAULT font-semibold mb-2 text-2xs tracking-widest uppercase">{label}</p>
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex justify-between gap-4 py-0.5">
          <span style={{ color: p.color }} className="opacity-80">{p.name}</span>
          <span className="text-text-primary font-semibold">{fmt(p.value)}</span>
        </div>
      ))}
    </div>
  )
}

const PERIODE = ['1B', '3B', '6B', '1T', 'SEMUA'] as const
type Periode = typeof PERIODE[number]

interface CashflowChartProps {
  historical?: CashflowPoint[]
  forecast?: ForecastPoint[]
}

export function CashflowChart({ historical = DATA_HISTORIS, forecast = DATA_PREDIKSI }: CashflowChartProps) {
  const [periode, setPeriode] = useState<Periode>('6B')
  const [tampilPrediksi, setTampilPrediksi] = useState(true)

  const dataPrediksi = tampilPrediksi
    ? forecast.map(f => ({
        period: f.period,
        inflow: f.predicted_inflow,
        outflow: f.predicted_outflow,
        net: f.predicted_net,
      }))
    : []

  const semuaData = [...historical, ...dataPrediksi]
  const periodeAwalPrediksi = dataPrediksi[0]?.period

  return (
    <GlassCard animate={false} padding="lg">
      <div className="flex items-center justify-between mb-5">
        <SectionHeader
          title="Analisis Arus Kas"
          subtitle={tampilPrediksi ? `Historis + prediksi AI ${forecast.length} bulan` : 'Data historis'}
          accent="cyan"
        />

        <div className="flex items-center gap-3">
          <button
            onClick={() => setTampilPrediksi(!tampilPrediksi)}
            className={clsx(
              'text-2xs font-mono px-3 py-1.5 rounded-full border transition-all',
              tampilPrediksi
                ? 'bg-violet-subtle border-violet-DEFAULT/30 text-violet-DEFAULT'
                : 'border-border text-text-muted hover:border-violet-DEFAULT/20'
            )}
          >
            {tampilPrediksi ? '◉' : '○'} Prediksi
          </button>

          <div className="flex glass rounded-glass overflow-hidden border border-border">
            {PERIODE.map(p => (
              <button
                key={p}
                onClick={() => setPeriode(p)}
                className={clsx(
                  'px-3 py-1.5 text-2xs font-mono transition-all border-r border-border last:border-0',
                  periode === p
                    ? 'bg-cyan-subtle text-cyan-DEFAULT'
                    : 'text-text-muted hover:text-text-secondary'
                )}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={semuaData} margin={{ top: 5, right: 5, left: 5, bottom: 0 }}>
          <defs>
            <linearGradient id="gradMasuk" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00d4ff" stopOpacity={0.2} />
              <stop offset="100%" stopColor="#00d4ff" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="gradKeluar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ff3366" stopOpacity={0.18} />
              <stop offset="100%" stopColor="#ff3366" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="gradNet" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00ff88" stopOpacity={0.18} />
              <stop offset="100%" stopColor="#00ff88" stopOpacity={0} />
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,212,255,0.06)" />
          <XAxis
            dataKey="period"
            tick={{ fill: '#3d5a7a', fontSize: 10, fontFamily: 'monospace' }}
            tickLine={false}
            axisLine={{ stroke: 'rgba(0,212,255,0.1)' }}
          />
          <YAxis
            tickFormatter={v => v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : `${(v / 1_000).toFixed(0)}K`}
            tick={{ fill: '#3d5a7a', fontSize: 10, fontFamily: 'monospace' }}
            tickLine={false}
            axisLine={false}
            width={50}
          />
          <Tooltip content={<Tooltip_ />} />

          {periodeAwalPrediksi && (
            <ReferenceLine
              x={periodeAwalPrediksi}
              stroke="rgba(139,92,246,0.5)"
              strokeDasharray="4 4"
              label={{ value: 'PREDIKSI', fill: '#8b5cf6', fontSize: 9, fontFamily: 'monospace' }}
            />
          )}

          <Area type="monotone" dataKey="inflow"  name="Masuk"  stroke="#00d4ff" strokeWidth={2} fill="url(#gradMasuk)"  dot={false} isAnimationActive={false} />
          <Area type="monotone" dataKey="outflow" name="Keluar" stroke="#ff3366" strokeWidth={2} fill="url(#gradKeluar)" dot={false} isAnimationActive={false} />
          <Area type="monotone" dataKey="net"     name="Bersih" stroke="#00ff88" strokeWidth={1.5} fill="url(#gradNet)" strokeDasharray="6 3" dot={false} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>

      <div className="flex items-center gap-5 mt-3 pt-3 border-t border-white/5">
        {[
          { color: '#00d4ff', label: 'Kas Masuk' },
          { color: '#ff3366', label: 'Kas Keluar' },
          { color: '#00ff88', label: 'Bersih' },
          ...(tampilPrediksi ? [{ color: '#8b5cf6', label: 'Zona Prediksi' }] : []),
        ].map(item => (
          <div key={item.label} className="flex items-center gap-1.5">
            <div className="w-4 h-px" style={{ background: item.color }} />
            <span className="text-2xs text-text-muted font-mono">{item.label}</span>
          </div>
        ))}
      </div>
    </GlassCard>
  )
}
