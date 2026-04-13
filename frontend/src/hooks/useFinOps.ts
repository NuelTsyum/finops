'use client'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { dashboardApi, invoiceApi, transactionApi, budgetApi, vendorApi, aiApi, approvalApi, taxApi } from '@/lib/api'
import { toISODate, getPeriodDates } from '@/lib/utils'

// ── Dashboard ─────────────────────────────────────────────────────────────────
export const useDashboard = (period: 'this_month' | 'last_month' | 'this_quarter' | 'this_year' = 'this_month') => {
  const { start, end } = getPeriodDates(period)
  return useQuery({
    queryKey: ['dashboard', period],
    queryFn: () => dashboardApi.getOverview(toISODate(start), toISODate(end)),
    staleTime: 60_000,
  })
}

// ── Invoices ──────────────────────────────────────────────────────────────────
export const useInvoices = (params?: Parameters<typeof invoiceApi.list>[0]) =>
  useQuery({
    queryKey: ['invoices', params],
    queryFn: () => invoiceApi.list(params),
  })

export const useInvoice = (id: string) =>
  useQuery({
    queryKey: ['invoice', id],
    queryFn: () => invoiceApi.get(id),
    enabled: !!id,
  })

export const useUploadInvoice = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (file: File) => invoiceApi.upload(file),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['invoices'] }),
  })
}

export const useUpdateInvoice = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { status?: string } }) => invoiceApi.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['invoices'] }),
  })
}

// ── Transactions ──────────────────────────────────────────────────────────────
export const useTransactions = (params?: Parameters<typeof transactionApi.list>[0]) =>
  useQuery({
    queryKey: ['transactions', params],
    queryFn: () => transactionApi.list(params),
  })

export const useCreateTransaction = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: transactionApi.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

// ── Budgets ───────────────────────────────────────────────────────────────────
export const useBudgets = () =>
  useQuery({ queryKey: ['budgets'], queryFn: () => budgetApi.list() })

export const useBudgetAlerts = () =>
  useQuery({ queryKey: ['budget-alerts'], queryFn: budgetApi.alerts, refetchInterval: 300_000 })

export const useCreateBudget = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: budgetApi.create,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budgets'] }),
  })
}

// ── Vendors ───────────────────────────────────────────────────────────────────
export const useVendors = () =>
  useQuery({ queryKey: ['vendors'], queryFn: vendorApi.list })

export const useVendorScorecard = () =>
  useQuery({ queryKey: ['vendor-scorecard'], queryFn: vendorApi.scorecard })

// ── AI ────────────────────────────────────────────────────────────────────────
export const useForecast = (periods = 6) =>
  useQuery({
    queryKey: ['forecast', periods],
    queryFn: () => aiApi.forecast(periods),
    staleTime: 300_000,
  })

export const useAskAnalyst = () =>
  useMutation({ mutationFn: (question: string) => aiApi.ask(question) })

export const useSimulate = () =>
  useMutation({
    mutationFn: ({ name, assumptions, save }: { name: string; assumptions: Record<string, number>; save?: boolean }) =>
      aiApi.simulate(name, assumptions, save),
  })

// ── Approvals ─────────────────────────────────────────────────────────────────
export const usePendingApprovals = () =>
  useQuery({ queryKey: ['approvals-pending'], queryFn: approvalApi.pending, refetchInterval: 30_000 })

export const useApprovalAction = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, action, notes }: { id: string; action: 'APPROVED' | 'REJECTED'; notes?: string }) =>
      approvalApi.action(id, action, notes),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['approvals-pending'] }),
  })
}

// ── Tax ───────────────────────────────────────────────────────────────────────
export const useTaxSummary = (periodStart: string, periodEnd: string) =>
  useQuery({
    queryKey: ['tax-summary', periodStart, periodEnd],
    queryFn: () => taxApi.summary(periodStart, periodEnd),
    enabled: !!periodStart && !!periodEnd,
  })
