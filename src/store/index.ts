import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'
import type {
  Transaction, Account, Category, CategorizationRule,
  SavingsGoal, AppSettings, AppView,
} from '@/types'
import { storage } from '@/lib/storage'
import { DEFAULT_CATEGORIES, DEFAULT_RULES, DEFAULT_ACCOUNTS } from '@/data/defaults'
import { categoriseTransactions } from '@/lib/categoriser'
import { generateId } from '@/lib/utils'

interface AppState {
  // Data
  transactions: Transaction[]
  accounts: Account[]
  categories: Category[]
  rules: CategorizationRule[]
  goals: SavingsGoal[]
  settings: AppSettings

  // UI state
  activeView: AppView
  isLoading: boolean
  isDemoData: boolean

  // Actions - transactions
  addTransactions: (txs: Transaction[]) => void
  updateTransaction: (id: string, patch: Partial<Transaction>) => void
  bulkUpdateTransactions: (ids: string[], patch: Partial<Transaction>) => void
  deleteTransaction: (id: string) => void
  recategoriseAll: () => void

  // Actions - accounts
  addAccount: (account: Omit<Account, 'id'>) => Account
  updateAccount: (id: string, patch: Partial<Account>) => void
  deleteAccount: (id: string) => void

  // Actions - categories
  addCategory: (cat: Omit<Category, 'id' | 'isSystem'>) => Category
  updateCategory: (id: string, patch: Partial<Category>) => void
  deleteCategory: (id: string) => void

  // Actions - rules
  addRule: (rule: Omit<CategorizationRule, 'id'>) => void
  updateRule: (id: string, patch: Partial<CategorizationRule>) => void
  deleteRule: (id: string) => void

  // Actions - goals
  addGoal: (goal: Omit<SavingsGoal, 'id' | 'createdAt' | 'status'>) => void
  updateGoal: (id: string, patch: Partial<SavingsGoal>) => void
  deleteGoal: (id: string) => void

  // Actions - settings
  updateSettings: (patch: Partial<AppSettings>) => void

  // Actions - app
  setActiveView: (view: AppView) => void
  loadDemoData: (data: { transactions: Transaction[], accounts: Account[], goals: SavingsGoal[] }) => void
  clearAllData: () => void
  initFromStorage: () => void
}

const DEFAULT_SETTINGS: AppSettings = {
  currency: 'GBP',
  currencySymbol: '£',
  dateFormat: 'dd/MM/yyyy',
  weekStartsOn: 1,
  defaultExcludeTransfers: true,
  theme: 'dark',
  completedOnboarding: false,
}

export const useStore = create<AppState>()(
  subscribeWithSelector((set, get) => ({
    transactions: [],
    accounts: DEFAULT_ACCOUNTS,
    categories: DEFAULT_CATEGORIES,
    rules: DEFAULT_RULES,
    goals: [],
    settings: DEFAULT_SETTINGS,
    activeView: 'dashboard',
    isLoading: false,
    isDemoData: false,

    // ── Transactions ──────────────────────────────────────────────────────────

    addTransactions: (newTxs) => {
      set(state => {
        const existingHashes = new Set(state.transactions.map(t => t.hash))
        const unique = newTxs.filter(tx => !existingHashes.has(tx.hash))
        const categorised = categoriseTransactions(unique, state.rules, state.categories)
        const updated = [...state.transactions, ...categorised]
          .sort((a, b) => b.date.localeCompare(a.date))
        storage.saveTransactions(updated)
        return { transactions: updated }
      })
    },

    updateTransaction: (id, patch) => {
      set(state => {
        const updated = state.transactions.map(tx => tx.id === id ? { ...tx, ...patch } : tx)
        storage.saveTransactions(updated)
        return { transactions: updated }
      })
    },

    bulkUpdateTransactions: (ids, patch) => {
      const idSet = new Set(ids)
      set(state => {
        const updated = state.transactions.map(tx => idSet.has(tx.id) ? { ...tx, ...patch } : tx)
        storage.saveTransactions(updated)
        return { transactions: updated }
      })
    },

    deleteTransaction: (id) => {
      set(state => {
        const updated = state.transactions.filter(tx => tx.id !== id)
        storage.saveTransactions(updated)
        return { transactions: updated }
      })
    },

    recategoriseAll: () => {
      set(state => {
        const recategorised = categoriseTransactions(state.transactions, state.rules, state.categories)
        storage.saveTransactions(recategorised)
        return { transactions: recategorised }
      })
    },

    // ── Accounts ──────────────────────────────────────────────────────────────

    addAccount: (acc) => {
      const account: Account = { ...acc, id: generateId() }
      set(state => {
        const updated = [...state.accounts, account]
        storage.saveAccounts(updated)
        return { accounts: updated }
      })
      return account
    },

    updateAccount: (id, patch) => {
      set(state => {
        const updated = state.accounts.map(a => a.id === id ? { ...a, ...patch } : a)
        storage.saveAccounts(updated)
        return { accounts: updated }
      })
    },

    deleteAccount: (id) => {
      set(state => {
        const updated = state.accounts.filter(a => a.id !== id)
        storage.saveAccounts(updated)
        return { accounts: updated }
      })
    },

    // ── Categories ────────────────────────────────────────────────────────────

    addCategory: (cat) => {
      const category: Category = { ...cat, id: generateId(), isSystem: false }
      set(state => {
        const updated = [...state.categories, category]
        storage.saveCategories(updated)
        return { categories: updated }
      })
      return category
    },

    updateCategory: (id, patch) => {
      set(state => {
        const updated = state.categories.map(c => c.id === id ? { ...c, ...patch } : c)
        storage.saveCategories(updated)
        return { categories: updated }
      })
    },

    deleteCategory: (id) => {
      set(state => {
        const updated = state.categories.filter(c => c.id !== id && !c.isSystem)
        storage.saveCategories(updated)
        return { categories: updated }
      })
    },

    // ── Rules ─────────────────────────────────────────────────────────────────

    addRule: (rule) => {
      set(state => {
        const updated = [...state.rules, { ...rule, id: generateId() }]
        storage.saveRules(updated)
        return { rules: updated }
      })
    },

    updateRule: (id, patch) => {
      set(state => {
        const updated = state.rules.map(r => r.id === id ? { ...r, ...patch } : r)
        storage.saveRules(updated)
        return { rules: updated }
      })
    },

    deleteRule: (id) => {
      set(state => {
        const updated = state.rules.filter(r => r.id !== id)
        storage.saveRules(updated)
        return { rules: updated }
      })
    },

    // ── Goals ─────────────────────────────────────────────────────────────────

    addGoal: (goal) => {
      const newGoal: SavingsGoal = {
        ...goal,
        id: generateId(),
        createdAt: new Date().toISOString().slice(0, 10),
        status: 'on_track',
      }
      set(state => {
        const updated = [...state.goals, newGoal]
        storage.saveGoals(updated)
        return { goals: updated }
      })
    },

    updateGoal: (id, patch) => {
      set(state => {
        const updated = state.goals.map(g => g.id === id ? { ...g, ...patch } : g)
        storage.saveGoals(updated)
        return { goals: updated }
      })
    },

    deleteGoal: (id) => {
      set(state => {
        const updated = state.goals.filter(g => g.id !== id)
        storage.saveGoals(updated)
        return { goals: updated }
      })
    },

    // ── Settings ──────────────────────────────────────────────────────────────

    updateSettings: (patch) => {
      set(state => {
        const updated = { ...state.settings, ...patch }
        storage.saveSettings(updated)
        return { settings: updated }
      })
    },

    // ── App ───────────────────────────────────────────────────────────────────

    setActiveView: (view) => set({ activeView: view }),

    loadDemoData: ({ transactions, accounts, goals }) => {
      const { categories, rules } = get()
      const categorised = categoriseTransactions(transactions, rules, categories)
      storage.saveTransactions(categorised)
      storage.saveAccounts(accounts)
      storage.saveGoals(goals)
      storage.setOnboarded()
      set({ transactions: categorised, accounts, goals, isDemoData: true, activeView: 'dashboard' })
    },

    clearAllData: () => {
      const { settings } = get()  // preserve user's currency/display settings
      storage.clearAll()
      storage.setOnboarded()      // stay in app shell after clearing
      storage.saveSettings(settings)
      set({
        transactions: [],
        accounts: DEFAULT_ACCOUNTS,
        categories: DEFAULT_CATEGORIES,
        rules: DEFAULT_RULES,
        goals: [],
        settings,               // keep their currency preference
        isDemoData: false,
        activeView: 'dashboard',
      })
    },

    initFromStorage: () => {
      const transactions = storage.getTransactions()
      const accounts = storage.getAccounts()
      const categories = storage.getCategories()
      const rules = storage.getRules()
      const goals = storage.getGoals()
      const settings = storage.getSettings()

      set({
        transactions: transactions.length > 0 ? transactions : [],
        accounts: accounts.length > 0 ? accounts : DEFAULT_ACCOUNTS,
        categories: categories.length > 0 ? categories : DEFAULT_CATEGORIES,
        rules: rules.length > 0 ? rules : DEFAULT_RULES,
        goals: goals.length > 0 ? goals : [],
        settings: settings ?? DEFAULT_SETTINGS,
        isDemoData: false,
      })
    },
  }))
)
