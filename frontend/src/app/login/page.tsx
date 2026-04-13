'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { authApi } from '@/lib/api'
import { Zap, Loader2, TrendingUp, Shield, Sparkles } from 'lucide-react'

const FEATURES = [
  { icon: TrendingUp, label: 'AI Cashflow Forecasting' },
  { icon: Shield,     label: 'Anomaly Detection' },
  { icon: Sparkles,   label: 'GPT-4 Financial Analyst' },
]

export default function LoginPage() {
  const router = useRouter()
  const [isRegister, setIsRegister] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ email: '', password: '', full_name: '', company_name: '' })

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(prev => ({ ...prev, [k]: e.target.value }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const tokens = isRegister
        ? await authApi.register(form)
        : await authApi.login(form.email, form.password)
      // Token sudah disimpan di memori oleh authApi.login/register
      router.push('/dashboard')
    } catch (err: any) {
      setError(err.response?.data?.detail ?? 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated background orbs */}
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(0,212,255,0.12) 0%, transparent 70%)' }}
      />
      <motion.div
        animate={{ scale: [1.2, 1, 1.2], opacity: [0.2, 0.4, 0.2] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
        className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 70%)' }}
      />
      <motion.div
        animate={{ scale: [1, 1.3, 1], opacity: [0.15, 0.3, 0.15] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 4 }}
        className="absolute top-3/4 left-1/2 w-64 h-64 rounded-full blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(0,255,136,0.08) 0%, transparent 70%)' }}
      />

      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-cyan-gradient mb-4 shadow-glow-cyan">
            <Zap size={28} className="text-void" />
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">FinOps OS</h1>
          <p className="text-xs text-text-muted font-mono mt-1">AI FINANCIAL TERMINAL · v1.0</p>
        </motion.div>

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-dark rounded-card border border-cyan-DEFAULT/15 p-8 shadow-terminal"
        >
          <h2 className="text-base font-semibold text-text-primary mb-6">
            {isRegister ? 'Create account' : 'Sign in to terminal'}
          </h2>

          <form onSubmit={submit} className="space-y-4">
            {isRegister && (
              <>
                <div>
                  <label className="block text-2xs text-text-muted font-mono mb-1.5 uppercase tracking-widest">Full Name</label>
                  <input type="text" required value={form.full_name} onChange={set('full_name')} className="input-glass w-full" placeholder="John Doe" />
                </div>
                <div>
                  <label className="block text-2xs text-text-muted font-mono mb-1.5 uppercase tracking-widest">Company Name</label>
                  <input type="text" required value={form.company_name} onChange={set('company_name')} className="input-glass w-full" placeholder="PT. Maju Bersama" />
                </div>
              </>
            )}

            <div>
              <label className="block text-2xs text-text-muted font-mono mb-1.5 uppercase tracking-widest">Email</label>
              <input type="email" required value={form.email} onChange={set('email')} className="input-glass w-full" placeholder="you@company.com" />
            </div>

            <div>
              <label className="block text-2xs text-text-muted font-mono mb-1.5 uppercase tracking-widest">Password</label>
              <input type="password" required minLength={8} value={form.password} onChange={set('password')} className="input-glass w-full" placeholder="••••••••" />
            </div>

            {error && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-xs text-rose-DEFAULT bg-rose-subtle border border-rose-DEFAULT/20 px-3 py-2 rounded-glass font-mono"
              >
                {error}
              </motion.p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-cyan py-3 flex items-center justify-center gap-2 font-semibold disabled:opacity-60"
            >
              {loading && <Loader2 size={14} className="animate-spin" />}
              {isRegister ? 'Create Account' : 'Access Terminal'}
            </button>
          </form>

          <p className="text-center text-xs text-text-muted mt-6 font-mono">
            {isRegister ? 'Already have access?' : 'No account?'}{' '}
            <button onClick={() => { setIsRegister(!isRegister); setError('') }} className="text-cyan-DEFAULT hover:text-cyan-dim transition-colors">
              {isRegister ? 'Sign in' : 'Register'}
            </button>
          </p>
        </motion.div>

        {/* Feature pills */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="flex justify-center gap-3 mt-6 flex-wrap"
        >
          {FEATURES.map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-center gap-1.5 glass rounded-full px-3 py-1.5 border border-white/5">
              <Icon size={10} className="text-cyan-DEFAULT" />
              <span className="text-2xs text-text-muted font-mono">{label}</span>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  )
}
