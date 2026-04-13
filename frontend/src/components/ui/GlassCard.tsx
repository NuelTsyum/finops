'use client'
import { motion, HTMLMotionProps } from 'framer-motion'
import { clsx } from 'clsx'

type GlowColor = 'cyan' | 'emerald' | 'rose' | 'violet' | 'amber' | 'none'

interface GlassCardProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  children: React.ReactNode
  glow?: GlowColor
  hover?: boolean
  padding?: 'none' | 'sm' | 'md' | 'lg'
  className?: string
  animate?: boolean
}

const glowMap: Record<GlowColor, string> = {
  cyan:    'border-glow-cyan',
  emerald: 'border-glow-emerald',
  rose:    'border-glow-rose',
  violet:  'border-glow-violet',
  amber:   'border-glow-amber',
  none:    '',
}

const paddingMap = {
  none: '',
  sm:   'p-3',
  md:   'p-5',
  lg:   'p-6',
}

export function GlassCard({
  children,
  glow = 'none',
  hover = false,
  padding = 'md',
  className,
  animate = true,
  ...props
}: GlassCardProps) {
  return (
    <motion.div
      initial={animate ? { opacity: 0, y: 12 } : false}
      animate={animate ? { opacity: 1, y: 0 } : false}
      transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
      className={clsx(
        'glass rounded-panel',
        paddingMap[padding],
        glow !== 'none' && glowMap[glow],
        hover && 'glass-hover cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  )
}

// ── Stat inside a card ────────────────────────────────────────────────────────
interface StatProps {
  label: string
  value: string
  change?: number
  changeLabel?: string
  mono?: boolean
}

export function Stat({ label, value, change, changeLabel, mono = true }: StatProps) {
  const isUp   = change !== undefined && change > 0
  const isDown = change !== undefined && change < 0

  return (
    <div className="space-y-1">
      <p className="text-2xs text-text-muted uppercase tracking-widest font-medium">{label}</p>
      <p className={clsx('text-2xl font-bold text-text-primary', mono && 'font-mono tabular-nums')}>
        {value}
      </p>
      {change !== undefined && (
        <span className={clsx(isUp ? 'badge-up' : isDown ? 'badge-down' : 'badge-flat')}>
          {isUp ? '▲' : isDown ? '▼' : '—'} {Math.abs(change).toFixed(1)}%
          {changeLabel && <span className="ml-1 opacity-70">{changeLabel}</span>}
        </span>
      )}
    </div>
  )
}

// ── Section header ────────────────────────────────────────────────────────────
interface SectionHeaderProps {
  title: string
  subtitle?: string
  accent?: GlowColor
  action?: React.ReactNode
}

export function SectionHeader({ title, subtitle, accent = 'cyan', action }: SectionHeaderProps) {
  const accentColorMap: Record<GlowColor, string> = {
    cyan:    'bg-cyan-DEFAULT',
    emerald: 'bg-emerald-DEFAULT',
    rose:    'bg-rose-DEFAULT',
    violet:  'bg-violet-DEFAULT',
    amber:   'bg-amber-DEFAULT',
    none:    'bg-text-muted',
  }
  return (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-3">
        <div className={clsx('w-0.5 h-5 rounded-full', accentColorMap[accent])} />
        <div>
          <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
          {subtitle && <p className="text-2xs text-text-muted mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}
