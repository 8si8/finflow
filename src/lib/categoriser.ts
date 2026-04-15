import type { Transaction, CategorizationRule, Category } from '@/types'

// ─── Apply rules to a batch of transactions ───────────────────────────────────

export function categoriseTransactions(
  transactions: Transaction[],
  rules: CategorizationRule[],
  categories: Category[],
): Transaction[] {
  // Sort rules by priority desc
  const sorted = [...rules].sort((a, b) => b.priority - a.priority)

  return transactions.map(tx => {
    const match = findBestRule(tx, sorted)
    if (!match) return tx

    const cat = categories.find(c => c.id === match.categoryId)
    return {
      ...tx,
      category: match.categoryId,
      subcategory: match.subcategory,
      excluded: match.isExclude ?? (match.categoryId === 'transfer'),
      type: match.categoryId === 'income' ? 'credit' : tx.type,
      merchant: tx.merchant,
    }
  })
}

function findBestRule(tx: Transaction, rules: CategorizationRule[]): CategorizationRule | null {
  const haystack = `${tx.merchant} ${tx.description} ${tx.rawDescription}`.toLowerCase()

  for (const rule of rules) {
    try {
      const pattern = new RegExp(rule.pattern, 'i')
      if (pattern.test(haystack)) return rule
    } catch {
      // fallback to substring match if regex is invalid
      if (haystack.includes(rule.pattern.toLowerCase())) return rule
    }
  }
  return null
}

// ─── Single transaction re-categorisation ────────────────────────────────────

export function categoriseOne(
  tx: Transaction,
  rules: CategorizationRule[],
): Partial<Transaction> {
  const sorted = [...rules].sort((a, b) => b.priority - a.priority)
  const match = findBestRule(tx, sorted)
  if (!match) return {}
  return {
    category: match.categoryId,
    subcategory: match.subcategory,
    excluded: match.isExclude ?? (match.categoryId === 'transfer'),
  }
}

// ─── Recurring payment detection ─────────────────────────────────────────────

export interface RecurringCandidate {
  merchant: string
  amounts: number[]
  dates: string[]
  category: string
  medianAmount: number
  frequency: 'weekly' | 'monthly' | 'quarterly' | 'annual' | 'irregular'
  annualCost: number
  isEssential: boolean
}

const ESSENTIAL_CATEGORIES = new Set(['housing', 'health', 'finance', 'transport'])

export function detectRecurring(transactions: Transaction[]): RecurringCandidate[] {
  const debits = transactions.filter(tx => tx.type === 'debit' && !tx.excluded)

  // Group by merchant
  const byMerchant: Record<string, Transaction[]> = {}
  for (const tx of debits) {
    const key = tx.merchant.toLowerCase().trim()
    if (!byMerchant[key]) byMerchant[key] = []
    byMerchant[key].push(tx)
  }

  const results: RecurringCandidate[] = []

  for (const [, txs] of Object.entries(byMerchant)) {
    if (txs.length < 2) continue

    const sorted = [...txs].sort((a, b) => a.date.localeCompare(b.date))
    const amounts = sorted.map(t => t.amount)
    const dates = sorted.map(t => t.date)
    const medianAmount = median(amounts)

    // Check amount consistency: within 20% of median
    const consistent = amounts.every(a => Math.abs(a - medianAmount) / medianAmount < 0.2)
    if (!consistent && txs.length < 3) continue

    // Calculate gaps between transactions
    const gaps: number[] = []
    for (let i = 1; i < dates.length; i++) {
      const d1 = new Date(dates[i - 1]).getTime()
      const d2 = new Date(dates[i]).getTime()
      gaps.push((d2 - d1) / (1000 * 60 * 60 * 24))
    }

    const medGap = median(gaps)
    const frequency = classifyFrequency(medGap)

    // Only flag as recurring if gap is reasonable
    if (frequency === 'irregular' && txs.length < 4) continue

    const annualCost = frequencyToAnnual(medianAmount, frequency)

    results.push({
      merchant: txs[0].merchant,
      amounts,
      dates,
      category: txs[0].category,
      medianAmount,
      frequency,
      annualCost,
      isEssential: ESSENTIAL_CATEGORIES.has(txs[0].category),
    })
  }

  return results.sort((a, b) => b.annualCost - a.annualCost)
}

function classifyFrequency(medianGapDays: number): RecurringCandidate['frequency'] {
  if (medianGapDays < 10) return 'weekly'
  if (medianGapDays < 40) return 'monthly'
  if (medianGapDays < 100) return 'quarterly'
  if (medianGapDays < 400) return 'annual'
  return 'irregular'
}

function frequencyToAnnual(amount: number, freq: RecurringCandidate['frequency']): number {
  const multipliers: Record<RecurringCandidate['frequency'], number> = {
    weekly: 52, monthly: 12, quarterly: 4, annual: 1, irregular: 6,
  }
  return amount * multipliers[freq]
}

function median(arr: number[]): number {
  const sorted = [...arr].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}
