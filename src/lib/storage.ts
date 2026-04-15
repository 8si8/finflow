import type { Transaction, Account, Category, CategorizationRule, SavingsGoal, AppSettings } from '@/types'

const PREFIX = 'finflow_v1_'

const KEYS = {
  transactions: `${PREFIX}transactions`,
  accounts: `${PREFIX}accounts`,
  categories: `${PREFIX}categories`,
  rules: `${PREFIX}rules`,
  goals: `${PREFIX}goals`,
  settings: `${PREFIX}settings`,
  onboarded: `${PREFIX}onboarded`,
} as const

function save<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch (e) {
    console.error(`FinFlow: failed to save ${key}`, e)
  }
}

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function remove(key: string): void {
  localStorage.removeItem(key)
}

// ─── Transactions ─────────────────────────────────────────────────────────────

export const storage = {
  getTransactions: (): Transaction[] => load(KEYS.transactions, []),
  saveTransactions: (data: Transaction[]) => save(KEYS.transactions, data),

  getAccounts: (): Account[] => load(KEYS.accounts, []),
  saveAccounts: (data: Account[]) => save(KEYS.accounts, data),

  getCategories: (): Category[] => load(KEYS.categories, []),
  saveCategories: (data: Category[]) => save(KEYS.categories, data),

  getRules: (): CategorizationRule[] => load(KEYS.rules, []),
  saveRules: (data: CategorizationRule[]) => save(KEYS.rules, data),

  getGoals: (): SavingsGoal[] => load(KEYS.goals, []),
  saveGoals: (data: SavingsGoal[]) => save(KEYS.goals, data),

  getSettings: (): AppSettings | null => load(KEYS.settings, null),
  saveSettings: (data: AppSettings) => save(KEYS.settings, data),

  isOnboarded: (): boolean => {
    if (load(KEYS.onboarded, false)) return true
    const txs = load<unknown[]>(KEYS.transactions, [])
    return txs.length > 0
  },
  setOnboarded: () => save(KEYS.onboarded, true),

  clearAll: () => {
    Object.values(KEYS).forEach(k => remove(k))
  },

  estimateSize: (): string => {
    let total = 0
    for (const key of Object.values(KEYS)) {
      const val = localStorage.getItem(key)
      if (val) total += val.length * 2 // UTF-16
    }
    if (total < 1024) return `${total} B`
    if (total < 1024 * 1024) return `${(total / 1024).toFixed(1)} KB`
    return `${(total / (1024 * 1024)).toFixed(2)} MB`
  },
}
