// FinOps OS — TypeScript Type Definitions

export type UserRole = 'SUPER_ADMIN' | 'COMPANY_ADMIN' | 'FINANCE' | 'MANAGER' | 'VIEWER'
export type TransactionType = 'INCOME' | 'EXPENSE' | 'TRANSFER'
export type InvoiceStatus = 'PENDING' | 'PROCESSING' | 'APPROVED' | 'PAID' | 'REJECTED' | 'DUPLICATE'
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'ESCALATED'
export type BudgetPeriod = 'MONTHLY' | 'QUARTERLY' | 'YEARLY'

// ── Auth ──────────────────────────────────────────────────────────────────────
export interface AuthTokens {
  access_token: string
  refresh_token: string
  token_type: string
  user_id: string
  role: UserRole
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
export interface DashboardKPIs {
  revenue: number
  expenses: number
  net_profit: number
  profit_margin_pct: number
  cash_balance: number
  monthly_burn: number
  runway_months: number | null
  pending_invoices_count: number
  pending_invoices_amount: number
  period_start: string
  period_end: string
}

export interface CashflowPoint {
  period: string  // "YYYY-MM"
  inflow: number
  outflow: number
  net: number
}

export interface ExpenseCategory {
  category: string
  amount: number
}

export interface BudgetUtilization {
  id: string
  category: string
  planned: number
  actual: number
  utilization_pct: number
  over_budget: boolean
  alert_threshold: number
}

export interface DashboardData {
  kpis: DashboardKPIs
  cashflow_trend: CashflowPoint[]
  expense_breakdown: ExpenseCategory[]
  budget_utilization: BudgetUtilization[]
}

// ── Invoice ───────────────────────────────────────────────────────────────────
export interface LineItem {
  description: string
  qty: number
  unit_price: number
  amount: number
}

export interface JournalEntry {
  account: string
  debit: number
  credit: number
}

export interface AnomalyFlag {
  rule: string
  severity: RiskLevel
  message: string
}

export interface Invoice {
  id: string
  invoice_number: string
  vendor_id: string | null
  invoice_date: string | null
  due_date: string | null
  subtotal: number
  tax_amount: number
  total_amount: number
  currency: string
  status: InvoiceStatus
  risk_level: RiskLevel
  anomaly_flags: AnomalyFlag[]
  line_items: LineItem[]
  journal_entries: JournalEntry[]
  file_url: string | null
  created_at: string
}

// ── Transaction ───────────────────────────────────────────────────────────────
export interface Transaction {
  id: string
  type: TransactionType
  amount: number
  description: string
  transaction_date: string
  category: string | null
  vendor_id: string | null
  department_id: string | null
  reference_no: string | null
  tags: string[]
  created_at: string
}

// ── Budget ────────────────────────────────────────────────────────────────────
export interface Budget {
  id: string
  category: string
  period: BudgetPeriod
  period_start: string
  period_end: string
  planned_amount: number
  actual_amount: number
  alert_threshold: number
  ai_suggested: number | null
  notes: string | null
  department_id: string | null
}

// ── Vendor ────────────────────────────────────────────────────────────────────
export interface Vendor {
  id: string
  name: string
  tax_id: string | null
  email: string | null
  phone: string | null
  payment_terms: number
  avg_delay_days: number
  reliability_score: number
  total_spend: number
}

export interface VendorScorecard extends Vendor {
  avg_invoice_amount: number
  total_invoices: number
  composite_score: number
  risk_flag: boolean
}

// ── AI ────────────────────────────────────────────────────────────────────────
export interface AnalystResponse {
  answer: string
  sql: string | null
  data: Record<string, unknown>[]
  error: string | null
}

export interface ForecastPoint {
  period: string
  predicted_net: number
  predicted_inflow: number
  predicted_outflow: number
  lower_bound: number
  upper_bound: number
  confidence: number
  model: string
}

export interface ForecastResult {
  forecasts: ForecastPoint[]
  warnings: string[]
  model_used: string | null
  periods_forecasted: number
}

export interface SimulationResult {
  baseline: { monthly_revenue: number; monthly_expenses: number; monthly_profit: number; runway_months: number | null }
  projected: { monthly_revenue: number; monthly_expenses: number; monthly_profit: number; monthly_burn: number; runway_months: number | null }
  impact: { profit_impact: number; cashflow_impact: number; roi_months: number | null; payroll_addition: number; marketing_addition: number }
  warnings: string[]
  scenario_id?: string
}

// ── Approval ──────────────────────────────────────────────────────────────────
export interface Approval {
  id: string
  invoice_id: string | null
  transaction_id: string | null
  status: ApprovalStatus
  amount: number
  ai_risk_score: number | null
  ai_flags: AnomalyFlag[]
  notes: string | null
  requested_by: string
  assigned_to: string | null
  reviewed_at: string | null
  created_at: string
}
