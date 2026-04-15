import { useEffect, useState } from 'react'
import { useStore } from '@/store'
import { storage } from '@/lib/storage'
import { Sidebar, MobileNav } from '@/components/shared/Sidebar'
import { Dashboard } from '@/components/dashboard/Dashboard'
import { TransactionTable } from '@/components/transactions/TransactionTable'
import { ImportFlow } from '@/components/import/ImportFlow'
import { GoalsModule } from '@/components/goals/GoalsModule'
import { CategoryManagement } from '@/components/categories/CategoryManagement'
import { SettingsPage } from '@/components/settings/SettingsPage'
import { Onboarding } from '@/components/Onboarding'

function AppShell() {
  const { activeView } = useStore()
  return (
    <div className="flex h-screen bg-surface overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-6">
          {activeView === 'dashboard'    && <Dashboard />}
          {activeView === 'transactions' && <TransactionTable />}
          {activeView === 'import'       && <ImportFlow />}
          {activeView === 'goals'        && <GoalsModule />}
          {activeView === 'categories'   && <CategoryManagement />}
          {activeView === 'settings'     && <SettingsPage />}
        </div>
      </main>
      <MobileNav />
    </div>
  )
}

export function App() {
  // Determine initial state synchronously from localStorage before first paint
  const [ready, setReady]           = useState(false)
  const [isOnboarded, setIsOnboarded] = useState(false)
  const { initFromStorage } = useStore()

  useEffect(() => {
    // Read from storage synchronously
    const onboarded = storage.isOnboarded()
    setIsOnboarded(onboarded)
    if (onboarded) {
      initFromStorage()
    }
    setReady(true)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready) {
    // Render nothing (or a minimal spinner) until we've read localStorage
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="text-accent-green font-display text-2xl font-bold animate-pulse-green">FinFlow</div>
      </div>
    )
  }

  if (!isOnboarded) {
    return <Onboarding />
  }

  return <AppShell />
}
