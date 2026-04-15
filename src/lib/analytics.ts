import type {
  Transaction, Category, MonthlyStats, CategoryBreakdown,
  MerchantBreakdown, SavingsOpportunity, SavingsGoal,
} from '@/types'
import { groupBy, sumBy, sortByDesc, pct, trendPct, getMonthKey } from '@/lib/utils'
import { detectRecurring } from '@/lib/categoriser'
import type { RecurringCandidate } from '@/lib/categoriser'
import { differenceInMonths, parseISO } from 'date-fns'

// ─── Filter helpers ───────────────────────────────────────────────────────────

export function getActiveTransactions(transactions: Transaction[], excludeTransfers = true): Transaction[] {
  return transactions.filter(tx => {
    if (tx.excluded && excludeTransfers) return false
    return true
  })
}

export function getSpendingTransactions(transactions: Transaction[]): Transaction[] {
  return transactions.filter(tx => tx.type === 'debit' && !tx.excluded)
}

export function getIncomeTransactions(transactions: Transaction[]): Transaction[] {
  return transactions.filter(tx => tx.type === 'credit' && !tx.excluded)
}

// ─── Monthly stats ────────────────────────────────────────────────────────────

export function computeMonthlyStats(transactions: Transaction[]): MonthlyStats[] {
  const byMonth = groupBy(
    transactions.filter(tx => !tx.excluded),
    tx => getMonthKey(tx.date)
  )

  return Object.entries(byMonth)
    .map(([month, txs]) => {
      const income = sumBy(txs.filter(t => t.type === 'credit'), t => t.amount)
      const spending = sumBy(txs.filter(t => t.type === 'debit'), t => t.amount)
      const netFlow = income - spending
      const savingsRate = income > 0 ? Math.round((netFlow / income) * 100) : 0
      return {
        month,
        income,
        spending,
        netFlow,
        savingsRate: Math.max(0, savingsRate),
        transactionCount: txs.length,
      }
    })
    .sort((a, b) => a.month.localeCompare(b.month))
}

// ─── Category breakdown ───────────────────────────────────────────────────────

export function computeCategoryBreakdown(
  transactions: Transaction[],
  categories: Category[],
  prevTransactions?: Transaction[],
): CategoryBreakdown[] {
  const spending = getSpendingTransactions(transactions)
  const total = sumBy(spending, t => t.amount)
  if (total === 0) return []

  const byCategory = groupBy(spending, t => t.category)
  const prevByCategory = prevTransactions
    ? groupBy(getSpendingTransactions(prevTransactions), t => t.category)
    : {}

  return Object.entries(byCategory)
    .map(([catId, txs]) => {
      const cat = categories.find(c => c.id === catId) ?? {
        id: catId, name: catId, color: '#6b7280', icon: '📦',
        subcategories: [], isSystem: false,
      }
      const amount = sumBy(txs, t => t.amount)
      const prevAmount = prevByCategory[catId] ? sumBy(prevByCategory[catId], t => t.amount) : 0
      return {
        categoryId: catId,
        categoryName: cat.name,
        color: cat.color,
        icon: cat.icon,
        amount,
        percentage: pct(amount, total),
        transactionCount: txs.length,
        trend: prevAmount > 0 ? trendPct(amount, prevAmount) ?? undefined : undefined,
        budget: cat.budgetMonthly,
      }
    })
    .sort((a, b) => b.amount - a.amount)
}

// ─── Merchant breakdown ───────────────────────────────────────────────────────

export function computeMerchantBreakdown(
  transactions: Transaction[],
  topN = 20,
): MerchantBreakdown[] {
  const spending = getSpendingTransactions(transactions)
  const byMerchant = groupBy(spending, t => t.merchant)
  const recurring = detectRecurring(transactions)
  const recurringSet = new Set(recurring.map(r => r.merchant.toLowerCase()))

  return sortByDesc(
    Object.entries(byMerchant).map(([merchant, txs]) => ({
      merchant,
      amount: sumBy(txs, t => t.amount),
      transactionCount: txs.length,
      category: txs[0].category,
      lastSeen: txs.map(t => t.date).sort().slice(-1)[0] ?? '',
      isRecurring: recurringSet.has(merchant.toLowerCase()),
    })),
    m => m.amount
  ).slice(0, topN)
}

// ─── Savings opportunities ────────────────────────────────────────────────────

const NON_ESSENTIAL_SUBS = new Set(['subscriptions', 'entertainment'])

export function computeSavingsOpportunities(
  transactions: Transaction[],
  categories: Category[],
  monthCount: number,
): SavingsOpportunity[] {
  const opps: SavingsOpportunity[] = []
  const recurring = detectRecurring(transactions)

  // 1. Non-essential recurring
  const nonEssential = recurring.filter(r =>
    NON_ESSENTIAL_SUBS.has(r.category) &&
    r.annualCost > 50 &&
    r.frequency !== 'irregular'
  )
  nonEssential.forEach((r, i) => {
    opps.push({
      id: `recurring_${i}`,
      type: 'recurring_cut',
      title: `Cancel ${r.merchant}`,
      description: `You're paying ${r.frequency === 'monthly' ? 'monthly' : r.frequency} for ${r.merchant}. Cutting this saves £${(r.annualCost / 12).toFixed(0)}/mo.`,
      potentialMonthlySaving: r.annualCost / 12,
      potentialAnnualSaving: r.annualCost,
      difficulty: 'easy',
      merchant: r.merchant,
      category: r.category,
    })
  })

  // 2. Category overspend
  const spending = getSpendingTransactions(transactions)
  const byCategory = groupBy(spending, t => t.category)
  const BENCHMARKS: Record<string, number> = {
    food: 400, entertainment: 100, shopping: 200, transport: 150,
  }
  Object.entries(byCategory).forEach(([catId, txs]) => {
    const bench = BENCHMARKS[catId]
    if (!bench) return
    const monthly = sumBy(txs, t => t.amount) / Math.max(1, monthCount)
    if (monthly > bench * 1.3) {
      const excess = monthly - bench
      const cat = categories.find(c => c.id === catId)
      opps.push({
        id: `cat_${catId}`,
        type: 'category_reduce',
        title: `Reduce ${cat?.name ?? catId} spending`,
        description: `Your average ${cat?.name ?? catId} spend is £${monthly.toFixed(0)}/mo vs a typical £${bench}. Trimming to the benchmark saves £${excess.toFixed(0)}/mo.`,
        potentialMonthlySaving: excess,
        potentialAnnualSaving: excess * 12,
        difficulty: 'medium',
        category: catId,
      })
    }
  })

  // 3. High coffee/takeaway spend
  const coffeeSpend = spending.filter(t => t.subcategory === 'Coffee')
  if (coffeeSpend.length > 0) {
    const monthlyCoffee = sumBy(coffeeSpend, t => t.amount) / Math.max(1, monthCount)
    if (monthlyCoffee > 40) {
      opps.push({
        id: 'coffee_tip',
        type: 'merchant_switch',
        title: 'Brew at home more often',
        description: `You're spending ~£${monthlyCoffee.toFixed(0)}/mo on coffee shops. Switching 3 days a week to home brew could save £${(monthlyCoffee * 0.4).toFixed(0)}/mo.`,
        potentialMonthlySaving: monthlyCoffee * 0.4,
        potentialAnnualSaving: monthlyCoffee * 0.4 * 12,
        difficulty: 'easy',
        category: 'food',
      })
    }
  }

  return opps.sort((a, b) => b.potentialMonthlySaving - a.potentialMonthlySaving).slice(0, 8)
}

// ─── Goal calculations ────────────────────────────────────────────────────────

export interface GoalProjection {
  goal: SavingsGoal
  monthsRemaining: number
  monthsRequired: number
  requiredMonthly: number
  projectedCompletion: Date | null
  isOnTrack: boolean
  shortfallMonthly: number
}

export function computeGoalProjection(goal: SavingsGoal): GoalProjection {
  const remaining = goal.targetAmount - goal.currentAmount
  const targetDate = parseISO(goal.targetDate)
  const now = new Date()
  const monthsRemaining = Math.max(0, differenceInMonths(targetDate, now))
  const requiredMonthly = monthsRemaining > 0 ? remaining / monthsRemaining : remaining

  let projectedMonths: number | null = null
  if (goal.monthlyContribution > 0 && remaining > 0) {
    projectedMonths = Math.ceil(remaining / goal.monthlyContribution)
  }

  const projectedCompletion = projectedMonths !== null
    ? new Date(now.getFullYear(), now.getMonth() + projectedMonths, 1)
    : null

  const isOnTrack = goal.monthlyContribution >= requiredMonthly
  const shortfallMonthly = Math.max(0, requiredMonthly - goal.monthlyContribution)

  return {
    goal,
    monthsRemaining,
    monthsRequired: projectedMonths ?? 0,
    requiredMonthly,
    projectedCompletion,
    isOnTrack,
    shortfallMonthly,
  }
}

// ─── Summary stats for current month ─────────────────────────────────────────

export interface SummaryStats {
  currentMonth: MonthlyStats | null
  previousMonth: MonthlyStats | null
  avgMonthlySaving: number
  avgMonthlySpending: number
  avgMonthlyIncome: number
  topCategory: CategoryBreakdown | null
  recurringTotal: number
  totalTransactions: number
}

export function computeSummary(
  allTransactions: Transaction[],
  categories: Category[],
): SummaryStats {
  const stats = computeMonthlyStats(allTransactions)
  const current = stats[stats.length - 1] ?? null
  const previous = stats[stats.length - 2] ?? null

  const avgMonthlySaving = stats.length > 0 ? sumBy(stats, s => s.netFlow) / stats.length : 0
  const avgMonthlySpending = stats.length > 0 ? sumBy(stats, s => s.spending) / stats.length : 0
  const avgMonthlyIncome = stats.length > 0 ? sumBy(stats, s => s.income) / stats.length : 0

  const currentTxs = current
    ? allTransactions.filter(tx => getMonthKey(tx.date) === current.month)
    : []

  const breakdown = computeCategoryBreakdown(currentTxs, categories)
  const topCategory = breakdown[0] ?? null

  const recurring = detectRecurring(allTransactions)
  const recurringTotal = recurring
    .filter(r => r.frequency === 'monthly')
    .reduce((sum, r) => sum + r.medianAmount, 0)

  return {
    currentMonth: current,
    previousMonth: previous,
    avgMonthlySaving,
    avgMonthlySpending,
    avgMonthlyIncome,
    topCategory,
    recurringTotal,
    totalTransactions: allTransactions.length,
  }
}

export type { RecurringCandidate }
