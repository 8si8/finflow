import { useState } from 'react'
import { useStore } from '@/store'
import { Card, Button, Select, Toggle, Modal, Input } from '@/components/shared/ui'
import { CURRENCY_OPTIONS } from '@/data/defaults'
import { generateDemoData } from '@/data/sampleData'
import { storage } from '@/lib/storage'
import { formatCurrency } from '@/lib/utils'

export function SettingsPage() {
  const {
    settings, updateSettings, clearAllData, loadDemoData,
    transactions, goals, isDemoData, setActiveView,
  } = useStore()

  const [showClearConfirm, setShowClearConfirm]   = useState(false)
  const [showDemoConfirm, setShowDemoConfirm]     = useState(false)
  const [clearConfirmText, setClearConfirmText]   = useState('')
  const [importError, setImportError]             = useState<string | null>(null)
  const [importSuccess, setImportSuccess]         = useState(false)

  const currentCurrency = CURRENCY_OPTIONS.find(c => c.code === settings.currency) ?? CURRENCY_OPTIONS[0]

  const handleCurrency = (code: string) => {
    const opt = CURRENCY_OPTIONS.find(c => c.code === code)
    if (opt) updateSettings({ currency: opt.code, currencySymbol: opt.symbol })
  }

  const handleExportAll = () => {
    const data = {
      transactions: storage.getTransactions(),
      accounts: storage.getAccounts(),
      categories: storage.getCategories(),
      rules: storage.getRules(),
      goals: storage.getGoals(),
      settings: storage.getSettings(),
      exportedAt: new Date().toISOString(),
      version: '1.0.0',
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `finflow_backup_${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImportBackup = () => {
    setImportError(null)
    setImportSuccess(false)
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      try {
        const text = await file.text()
        const data = JSON.parse(text)
        if (!data.transactions && !data.goals) {
          setImportError('This doesn\'t look like a FinFlow backup file.')
          return
        }
        if (data.transactions) storage.saveTransactions(data.transactions)
        if (data.accounts)     storage.saveAccounts(data.accounts)
        if (data.categories)   storage.saveCategories(data.categories)
        if (data.rules)        storage.saveRules(data.rules)
        if (data.goals)        storage.saveGoals(data.goals)
        if (data.settings)     storage.saveSettings(data.settings)
        setImportSuccess(true)
        setTimeout(() => window.location.reload(), 1000)
      } catch {
        setImportError('Failed to read backup file. Make sure it\'s a valid JSON backup.')
      }
    }
    input.click()
  }

  const handleClearAll = () => {
    if (clearConfirmText !== 'DELETE') return
    clearAllData()
    storage.setOnboarded()
    setShowClearConfirm(false)
    setClearConfirmText('')
    window.location.reload()
  }

  const handleLoadDemo = () => {
    loadDemoData(generateDemoData())
    setShowDemoConfirm(false)
    setActiveView('dashboard')
  }

  const totalIncome  = transactions.filter(t => t.type === 'credit' && !t.excluded).reduce((s, t) => s + t.amount, 0)
  const totalSpend   = transactions.filter(t => t.type === 'debit'  && !t.excluded).reduce((s, t) => s + t.amount, 0)
  const netPosition  = totalIncome - totalSpend

  return (
    <div className="space-y-5 animate-fade-in max-w-2xl">
      <h1 className="font-display font-bold text-xl text-text-primary">Settings</h1>

      {/* ── Demo data banner ─────────────────────────────────────────────── */}
      {isDemoData && (
        <div className="flex items-center justify-between gap-4 p-4 bg-accent-amber/10 border border-accent-amber/30 rounded-xl">
          <div>
            <p className="text-sm font-display font-semibold text-accent-amber">Demo data is loaded</p>
            <p className="text-xs font-body text-text-muted mt-0.5">
              You're viewing sample transactions. Clear them and import your own CSV to get started.
            </p>
          </div>
          <Button variant="danger" size="sm" onClick={() => setShowClearConfirm(true)}>
            Clear demo data
          </Button>
        </div>
      )}

      {/* ── Currency & Display ───────────────────────────────────────────── */}
      <Card>
        <h2 className="font-display font-semibold text-text-primary mb-4">Currency & Display</h2>
        <div className="space-y-4">

          {/* Currency picker with live preview */}
          <div>
            <Select
              label="Currency"
              value={settings.currency}
              options={CURRENCY_OPTIONS.map(c => ({ value: c.code, label: `${c.symbol}  ${c.name}  (${c.code})` }))}
              onChange={e => handleCurrency(e.target.value)}
            />
            <div className="mt-2 flex items-center gap-3 p-3 bg-surface-2 rounded-xl border border-border">
              <span className="text-text-muted text-xs font-body">Preview:</span>
              <span className="font-mono text-sm text-text-primary">
                {currentCurrency.symbol}1,234.56
              </span>
              <span className="text-text-muted text-xs font-body mx-1">·</span>
              <span className="font-mono text-sm text-accent-green">
                +{formatCurrency(netPosition, settings)}
              </span>
              <span className="text-text-muted text-xs font-body">(your net position)</span>
            </div>
          </div>

          <Select
            label="Date format"
            value={settings.dateFormat}
            options={[
              { value: 'dd/MM/yyyy', label: 'DD/MM/YYYY  (UK / EU)' },
              { value: 'MM/dd/yyyy', label: 'MM/DD/YYYY  (US)' },
              { value: 'yyyy-MM-dd', label: 'YYYY-MM-DD  (ISO)' },
            ]}
            onChange={e => updateSettings({ dateFormat: e.target.value })}
          />

          <Toggle
            checked={settings.defaultExcludeTransfers}
            onChange={v => updateSettings({ defaultExcludeTransfers: v })}
            label="Exclude internal transfers from spending totals"
          />
        </div>
      </Card>

      {/* ── Data summary ─────────────────────────────────────────────────── */}
      <Card>
        <h2 className="font-display font-semibold text-text-primary mb-4">Your Data</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          {[
            { label: 'Transactions', value: transactions.length.toString() },
            { label: 'Goals',        value: goals.length.toString() },
            { label: 'Storage used', value: storage.estimateSize() },
            { label: 'Net position', value: formatCurrency(netPosition, settings), color: netPosition >= 0 ? 'text-accent-green' : 'text-accent-red' },
          ].map(s => (
            <div key={s.label} className="bg-surface-2 rounded-xl p-3 text-center">
              <p className={`font-mono font-bold text-sm ${s.color ?? 'text-text-primary'}`}>{s.value}</p>
              <p className="text-[10px] text-text-muted font-body mt-0.5 uppercase tracking-wider">{s.label}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-text-muted font-body">
          All data lives in your browser's localStorage — nothing is sent to any server.
          Export a backup before clearing browser data.
        </p>
      </Card>

      {/* ── Backup & Restore ─────────────────────────────────────────────── */}
      <Card>
        <h2 className="font-display font-semibold text-text-primary mb-1">Backup & Restore</h2>
        <p className="text-xs text-text-muted font-body mb-4">
          Export a full JSON backup of everything. Import it on any device to restore.
        </p>
        <div className="flex gap-3 flex-wrap">
          <Button variant="secondary" onClick={handleExportAll}>
            ↓ Export backup
          </Button>
          <Button variant="secondary" onClick={handleImportBackup}>
            ↑ Import backup
          </Button>
        </div>
        {importError && (
          <p className="mt-3 text-xs text-accent-red font-body bg-accent-red/10 border border-accent-red/20 rounded-lg px-3 py-2">
            {importError}
          </p>
        )}
        {importSuccess && (
          <p className="mt-3 text-xs text-accent-green font-body bg-accent-green/10 border border-accent-green/20 rounded-lg px-3 py-2">
            ✓ Backup imported — reloading…
          </p>
        )}
      </Card>

      {/* ── Demo data ────────────────────────────────────────────────────── */}
      <Card>
        <h2 className="font-display font-semibold text-text-primary mb-1">Demo Data</h2>
        <p className="text-xs text-text-muted font-body mb-4">
          Load 6 months of realistic sample transactions to explore the app. You can clear it at any time.
        </p>
        <div className="flex gap-3 flex-wrap">
          <Button
            variant="secondary"
            onClick={() => setShowDemoConfirm(true)}
          >
            Load demo data
          </Button>
          {isDemoData && (
            <Button variant="danger" onClick={() => setShowClearConfirm(true)}>
              ✕ Remove demo data
            </Button>
          )}
        </div>
      </Card>

      {/* ── Danger zone ──────────────────────────────────────────────────── */}
      <Card>
        <h2 className="font-display font-semibold text-accent-red mb-1">Danger Zone</h2>
        <p className="text-xs text-text-muted font-body mb-4">
          Permanently delete all transactions, goals, accounts, and custom categories.
          This cannot be undone — export a backup first.
        </p>
        <Button variant="danger" onClick={() => setShowClearConfirm(true)}>
          ⚠ Clear all data
        </Button>
      </Card>

      {/* ── About ────────────────────────────────────────────────────────── */}
      <Card>
        <h2 className="font-display font-semibold text-text-primary mb-3">About FinFlow</h2>
        <div className="space-y-1 text-xs font-body text-text-muted">
          <p>Version 1.1.0</p>
          <p>React · TypeScript · Vite · Recharts · Zustand · Capacitor</p>
          <p>100% client-side — no server, no tracking, no accounts required.</p>
        </div>
      </Card>

      {/* ── Clear confirm modal ───────────────────────────────────────────── */}
      <Modal isOpen={showClearConfirm} onClose={() => { setShowClearConfirm(false); setClearConfirmText('') }} title="Clear all data?">
        <div className="space-y-4">
          <div className="bg-accent-red/10 border border-accent-red/20 rounded-xl p-4">
            <p className="text-sm font-body text-text-primary font-medium mb-1">This will permanently delete:</p>
            <ul className="text-xs text-text-secondary font-body space-y-1 mt-2">
              <li>• {transactions.length} transactions</li>
              <li>• {goals.length} savings goals</li>
              <li>• All custom categories and rules</li>
              <li>• All account data</li>
            </ul>
          </div>
          <p className="text-xs text-text-muted font-body">
            Type <span className="font-mono text-accent-red font-bold">DELETE</span> to confirm.
          </p>
          <Input
            value={clearConfirmText}
            onChange={e => setClearConfirmText(e.target.value.toUpperCase())}
            placeholder="Type DELETE to confirm"
            className="font-mono"
          />
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" onClick={() => { setShowClearConfirm(false); setClearConfirmText('') }}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={clearConfirmText !== 'DELETE'}
              onClick={handleClearAll}
            >
              Delete everything
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Demo load confirm modal ───────────────────────────────────────── */}
      <Modal isOpen={showDemoConfirm} onClose={() => setShowDemoConfirm(false)} title="Load demo data?">
        <div className="space-y-4">
          <p className="text-sm font-body text-text-secondary">
            This will add 6 months of sample transactions across 2 accounts, plus 3 savings goals.
            {transactions.length > 0 && (
              <span className="block mt-2 text-accent-amber">
                ⚠ Your existing {transactions.length} transactions will still be there — demo data is added on top.
              </span>
            )}
          </p>
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" onClick={() => setShowDemoConfirm(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleLoadDemo}>Load demo data</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
