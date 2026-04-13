// Formatting utilities for Indonesian locale

export const formatIDR = (amount: number, compact = false): string => {
  if (compact) {
    if (Math.abs(amount) >= 1_000_000_000) return `Rp ${(amount / 1_000_000_000).toFixed(1)}M`
    if (Math.abs(amount) >= 1_000_000) return `Rp ${(amount / 1_000_000).toFixed(1)}jt`
    if (Math.abs(amount) >= 1_000) return `Rp ${(amount / 1_000).toFixed(0)}rb`
  }
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount)
}

export const formatDate = (dateStr: string | null | undefined): string => {
  if (!dateStr) return '—'
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(dateStr))
}

export const formatPct = (value: number, decimals = 1): string => `${value.toFixed(decimals)}%`

export const formatNumber = (value: number): string =>
  new Intl.NumberFormat('id-ID').format(value)

export const getPeriodDates = (period: 'this_month' | 'last_month' | 'this_quarter' | 'this_year') => {
  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth()

  switch (period) {
    case 'this_month':
      return { start: new Date(y, m, 1), end: new Date(y, m + 1, 0) }
    case 'last_month':
      return { start: new Date(y, m - 1, 1), end: new Date(y, m, 0) }
    case 'this_quarter': {
      const q = Math.floor(m / 3)
      return { start: new Date(y, q * 3, 1), end: new Date(y, q * 3 + 3, 0) }
    }
    case 'this_year':
      return { start: new Date(y, 0, 1), end: new Date(y, 11, 31) }
  }
}

export const toISODate = (d: Date): string => d.toISOString().split('T')[0]

export const riskColor = (level: string): string => ({
  LOW: 'text-green-600 bg-green-50',
  MEDIUM: 'text-yellow-600 bg-yellow-50',
  HIGH: 'text-orange-600 bg-orange-50',
  CRITICAL: 'text-red-600 bg-red-50',
}[level] ?? 'text-gray-600 bg-gray-50')

export const statusColor = (status: string): string => ({
  PENDING: 'text-yellow-700 bg-yellow-100',
  PROCESSING: 'text-blue-700 bg-blue-100',
  APPROVED: 'text-green-700 bg-green-100',
  PAID: 'text-emerald-700 bg-emerald-100',
  REJECTED: 'text-red-700 bg-red-100',
  DUPLICATE: 'text-purple-700 bg-purple-100',
}[status] ?? 'text-gray-700 bg-gray-100')
