// ─── Transaction ─────────────────────────────────────────────────────────────

export type TransactionType = 'debit' | 'credit' | 'transfer'

export interface Transaction {
  id: string
  date: string            // ISO date string YYYY-MM-DD
  description: string
  merchant: string        // normalised merchant name
  amount: number          // always positive; type determines direction
  type: TransactionType
  category: string
  subcategory?: string
  accountId: string
  accountName: string
  source: string          // original CSV filename
  notes?: string
  excluded: boolean       // exclude from spending analysis
  isRecurring?: boolean
  tags: string[]
  rawDescription: string  // original before normalisation
  hash: string            // dedup hash
}

export interface TransactionFilter {
  dateFrom?: string
  dateTo?: string
  categories?: string[]
  accounts?: string[]
  types?: TransactionType[]
  minAmount?: number
  maxAmount?: number
  searchText?: string
  excluded?: boolean
}

// ─── Account ─────────────────────────────────────────────────────────────────

export type AccountType = 'checking' | 'savings' | 'credit_card' | 'investment' | 'other'

export interface Account {
  id: string
  name: string
  type: AccountType
  institution?: string
  currency: string
  color: string
}

// ─── Category ────────────────────────────────────────────────────────────────

export interface Category {
  id: string
  name: string
  icon: string
  color: string
  subcategories: string[]
  isSystem: boolean
  budgetMonthly?: number
}

export interface CategorizationRule {
  id: string
  pattern: string         // regex or substring to match merchant/description
  categoryId: string
  subcategory?: string
  priority: number
  isExclude?: boolean     // mark as transfer/exclude
}

// ─── Savings Goals ────────────────────────────────────────────────────────────

export type GoalStatus = 'on_track' | 'behind' | 'ahead' | 'completed' | 'paused'

export interface SavingsGoal {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  targetDate: string      // ISO date string
  monthlyContribution: number
  icon: string
  color: string
  status: GoalStatus
  notes?: string
  createdAt: string
}

// ─── CSV Import ───────────────────────────────────────────────────────────────

export type CsvColumnType =
  | 'date'
  | 'description'
  | 'amount'
  | 'debit_amount'
  | 'credit_amount'
  | 'balance'
  | 'merchant'
  | 'category'
  | 'reference'
  | 'ignore'

export interface CsvColumnMapping {
  csvHeader: string
  mappedTo: CsvColumnType
  dateFormat?: string
}

export interface CsvImportSession {
  id: string
  filename: string
  accountId: string
  accountName: string
  headers: string[]
  sampleRows: string[][]
  columnMappings: CsvColumnMapping[]
  dateFormat: string
  amountSign: 'auto' | 'normal' | 'inverted'
  status: 'mapping' | 'preview' | 'complete' | 'error'
  parsedCount: number
  importedCount: number
  duplicateCount: number
  errorMessage?: string
}

// ─── Analytics ───────────────────────────────────────────────────────────────

export interface MonthlyStats {
  month: string           // YYYY-MM
  income: number
  spending: number
  netFlow: number
  savingsRate: number
  transactionCount: number
}

export interface CategoryBreakdown {
  categoryId: string
  categoryName: string
  color: string
  icon: string
  amount: number
  percentage: number
  transactionCount: number
  trend?: number          // vs previous period %
  budget?: number
}

export interface MerchantBreakdown {
  merchant: string
  amount: number
  transactionCount: number
  category: string
  lastSeen: string
  isRecurring: boolean
}

export interface RecurringPayment {
  merchant: string
  amount: number
  frequency: 'weekly' | 'monthly' | 'quarterly' | 'annual' | 'irregular'
  category: string
  lastDate: string
  nextExpected?: string
  annualCost: number
  isEssential: boolean
}

export interface SavingsOpportunity {
  id: string
  type: 'recurring_cut' | 'category_reduce' | 'merchant_switch' | 'goal_boost'
  title: string
  description: string
  potentialMonthlySaving: number
  potentialAnnualSaving: number
  difficulty: 'easy' | 'medium' | 'hard'
  merchant?: string
  category?: string
}

// ─── App State ────────────────────────────────────────────────────────────────

export interface AppSettings {
  currency: string
  currencySymbol: string
  dateFormat: string
  weekStartsOn: 0 | 1
  defaultExcludeTransfers: boolean
  theme: 'dark'
  completedOnboarding: boolean
}

export type AppView = 'dashboard' | 'transactions' | 'goals' | 'categories' | 'import' | 'settings'
