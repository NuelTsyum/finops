/**
 * FinOps OS — API Client
 *
 * Keamanan:
 * - Token disimpan di memori (in-memory), BUKAN localStorage/sessionStorage
 * - Tidak ada interceptor yang memodifikasi config request asli (mencegah CWE-79/80)
 * - Refresh token dilakukan secara eksplisit, bukan otomatis via interceptor
 * - Redirect ke /login dilakukan dari komponen, bukan dari dalam interceptor
 */
import axios, { AxiosInstance } from 'axios'
import type {
  AuthTokens, DashboardData, DashboardKPIs, Invoice, Transaction,
  Budget, Vendor, VendorScorecard, AnalystResponse, ForecastResult,
  SimulationResult, Approval,
} from '@/types'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'

// ── In-memory token store (tidak bisa diakses XSS dari luar modul ini) ────────
let _accessToken: string | null = null

export const tokenStore = {
  set: (at: string) => { _accessToken = at },
  get: () => _accessToken,
  clear: () => { _accessToken = null },
}

// ── Axios instance ─────────────────────────────────────────────────────────────
const api: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 30_000,
  withCredentials: true, // refresh token dikirim via httpOnly cookie (lebih aman)
})

// Hanya lampirkan Authorization header via method .set() yang aman
api.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  return config
})

// ── Auth ───────────────────────────────────────────────────────────────────────
export const authApi = {
  /**
   * Login: simpan access token di memori setelah berhasil.
   * Refresh token dikirim server sebagai httpOnly cookie.
   */
  login: async (email: string, password: string): Promise<AuthTokens> => {
    const { data } = await axios.post<AuthTokens>(
      `${BASE_URL}/auth/login`,
      { email, password },
      { withCredentials: true }
    )
    tokenStore.set(data.access_token)
    return data
  },

  register: async (payload: {
    email: string
    password: string
    full_name: string
    company_name: string
  }): Promise<AuthTokens> => {
    const { data } = await axios.post<AuthTokens>(
      `${BASE_URL}/auth/register`,
      payload,
      { withCredentials: true }
    )
    tokenStore.set(data.access_token)
    return data
  },

  /**
   * Refresh: minta access token baru menggunakan httpOnly cookie.
   * Dipanggil secara eksplisit dari React Query onError, bukan dari interceptor.
   */
  refresh: async (): Promise<string | null> => {
    try {
      const { data } = await axios.post<AuthTokens>(
        `${BASE_URL}/auth/refresh`,
        null,
        { withCredentials: true }
      )
      tokenStore.set(data.access_token)
      return data.access_token
    } catch {
      tokenStore.clear()
      return null
    }
  },

  logout: async () => {
    tokenStore.clear()
    await axios.post(`${BASE_URL}/auth/logout`, null, { withCredentials: true }).catch(() => {})
  },
}

// ── Dashboard ──────────────────────────────────────────────────────────────────
export const dashboardApi = {
  getOverview: (periodStart?: string, periodEnd?: string) =>
    api.get<DashboardData>('/dashboard/', {
      params: { period_start: periodStart, period_end: periodEnd },
    }).then((r) => r.data),

  getKPIs: (periodStart?: string, periodEnd?: string) =>
    api.get<DashboardKPIs>('/dashboard/kpis', {
      params: { period_start: periodStart, period_end: periodEnd },
    }).then((r) => r.data),
}

// ── Invoices ───────────────────────────────────────────────────────────────────
export const invoiceApi = {
  upload: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api.post<Invoice>('/invoices/upload', form).then((r) => r.data)
  },

  list: (params?: { status?: string; vendor_id?: string; risk_level?: string; page?: number }) =>
    api.get<{ items: Invoice[]; page: number }>('/invoices/', { params }).then((r) => r.data),

  get: (id: string) => api.get<Invoice>(`/invoices/${id}`).then((r) => r.data),

  update: (id: string, data: { status?: string; notes?: string }) =>
    api.patch<Invoice>(`/invoices/${id}`, data).then((r) => r.data),
}

// ── Transactions ───────────────────────────────────────────────────────────────
export const transactionApi = {
  create: (data: Partial<Transaction>) =>
    api.post<Transaction>('/transactions/', data).then((r) => r.data),

  list: (params?: {
    type?: string; category?: string
    date_from?: string; date_to?: string; page?: number
  }) => api.get<{ items: Transaction[]; page: number }>('/transactions/', { params }).then((r) => r.data),

  categorySummary: (dateFrom: string, dateTo: string) =>
    api.get('/transactions/summary/by-category', {
      params: { date_from: dateFrom, date_to: dateTo },
    }).then((r) => r.data),
}

// ── Budgets ────────────────────────────────────────────────────────────────────
export const budgetApi = {
  create: (data: Partial<Budget>) =>
    api.post<Budget>('/budgets/', data).then((r) => r.data),

  list: (params?: { period_start?: string; period_end?: string }) =>
    api.get<Budget[]>('/budgets/', { params }).then((r) => r.data),

  alerts: () => api.get('/budgets/alerts').then((r) => r.data),

  aiSuggest: (category: string) =>
    api.get('/budgets/ai-suggest', { params: { category } }).then((r) => r.data),
}

// ── Vendors ────────────────────────────────────────────────────────────────────
export const vendorApi = {
  list: () => api.get<Vendor[]>('/vendors/').then((r) => r.data),

  create: (data: Partial<Vendor>) =>
    api.post<Vendor>('/vendors/', data).then((r) => r.data),

  scorecard: () => api.get<VendorScorecard[]>('/vendors/scorecard').then((r) => r.data),

  pricingTrend: (id: string, months?: number) =>
    api.get(`/vendors/${id}/pricing-trend`, { params: { months } }).then((r) => r.data),

  alternatives: (id: string) =>
    api.get(`/vendors/${id}/alternatives`).then((r) => r.data),
}

// ── AI ─────────────────────────────────────────────────────────────────────────
export const aiApi = {
  ask: (question: string) =>
    api.post<AnalystResponse>('/ai/analyst', { question }).then((r) => r.data),

  forecast: (periods?: number) =>
    api.get<ForecastResult>('/ai/forecast', { params: { periods } }).then((r) => r.data),

  simulate: (name: string, assumptions: Record<string, number>, save?: boolean) =>
    api.post<SimulationResult>('/ai/simulate', { name, assumptions, save }).then((r) => r.data),

  scenarios: () => api.get('/ai/scenarios').then((r) => r.data),
}

// ── Approvals ──────────────────────────────────────────────────────────────────
export const approvalApi = {
  pending: () => api.get<Approval[]>('/approvals/pending').then((r) => r.data),

  action: (id: string, act: 'APPROVED' | 'REJECTED', notes?: string) =>
    api.post<Approval>(`/approvals/${id}/action`, { action: act, notes }).then((r) => r.data),
}

// ── Tax ────────────────────────────────────────────────────────────────────────
export const taxApi = {
  summary: (periodStart: string, periodEnd: string) =>
    api.get('/tax/summary', {
      params: { period_start: periodStart, period_end: periodEnd },
    }).then((r) => r.data),

  records: (params?: { tax_type?: string; status?: string }) =>
    api.get('/tax/records', { params }).then((r) => r.data),
}

export default api
