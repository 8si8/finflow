import { useStore } from '@/store'
import type { AppView } from '@/types'
import { formatCurrency } from '@/lib/utils'

const NAV_ITEMS: { view: AppView; icon: string; label: string }[] = [
  { view: 'dashboard',     icon: '◈', label: 'Dashboard' },
  { view: 'transactions',  icon: '↕', label: 'Transactions' },
  { view: 'goals',         icon: '◎', label: 'Goals' },
  { view: 'categories',    icon: '⊞', label: 'Categories' },
  { view: 'import',        icon: '⊕', label: 'Import' },
  { view: 'settings',      icon: '◌', label: 'Settings' },
]

export function Sidebar() {
  const { activeView, setActiveView, transactions, settings, isDemoData } = useStore()

  const totalNet = transactions
    .filter(t => !t.excluded)
    .reduce((sum, t) => t.type === 'credit' ? sum + t.amount : sum - t.amount, 0)

  return (
    <aside className="hidden md:flex flex-col w-56 shrink-0 bg-surface-1 border-r border-border h-screen sticky top-0">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-border">
        <div className="flex items-center gap-2">
          <span className="text-accent-green text-xl font-display font-bold tracking-tight">Fin</span>
          <span className="text-text-primary text-xl font-display font-bold tracking-tight">Flow</span>
          <span className="ml-auto w-2 h-2 rounded-full bg-accent-green animate-pulse-green" />
        </div>
        <p className="text-text-muted text-xs font-body mt-1">Personal Finance</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {NAV_ITEMS.map(({ view, icon, label }) => (
          <button
            key={view}
            onClick={() => setActiveView(view)}
            className={[
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-body transition-all duration-150',
              activeView === view
                ? 'bg-accent-green/10 text-accent-green border border-accent-green/20'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-2',
            ].join(' ')}
          >
            <span className="font-mono text-base leading-none w-4 text-center">{icon}</span>
            <span>{label}</span>
            {view === 'import' && (
              <span className="ml-auto text-[10px] bg-accent-blue/20 text-accent-blue px-1.5 py-0.5 rounded font-mono">CSV</span>
            )}
          </button>
        ))}
      </nav>

      {/* Bottom stats */}
      <div className="px-4 py-4 border-t border-border space-y-3">
        {isDemoData && (
          <div className="text-[10px] font-mono text-accent-amber bg-accent-amber/10 border border-accent-amber/20 rounded-lg px-2 py-1.5 text-center">
            DEMO DATA
          </div>
        )}
        <div className="bg-surface-2 rounded-lg p-3">
          <div className="text-[10px] text-text-muted font-body uppercase tracking-wider mb-1">Net Position</div>
          <div className={['font-display font-bold text-sm', totalNet >= 0 ? 'text-accent-green' : 'text-accent-red'].join(' ')}>
            {totalNet >= 0 ? '+' : ''}{formatCurrency(totalNet, settings)}
          </div>
          <div className="text-[10px] text-text-muted font-body mt-0.5">{transactions.length} transactions</div>
        </div>
        <div className="text-[10px] text-text-muted font-body text-center">All data stored locally</div>
      </div>
    </aside>
  )
}

// Mobile top bar
export function MobileNav() {
  const { activeView, setActiveView } = useStore()
  const MOBILE_NAV = NAV_ITEMS.slice(0, 5)
  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface-1 border-t border-border">
      <div className="flex mobile-nav-safe">
        {MOBILE_NAV.map(({ view, icon, label }) => (
          <button
            key={view}
            onClick={() => setActiveView(view)}
            className={[
              'flex-1 flex flex-col items-center gap-1 py-3 text-xs font-body transition-colors',
              activeView === view ? 'text-accent-green' : 'text-text-muted',
            ].join(' ')}
          >
            <span className="font-mono text-base">{icon}</span>
            <span className="text-[10px]">{label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
