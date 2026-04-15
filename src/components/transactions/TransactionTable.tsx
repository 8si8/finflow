import { useState, useMemo, useCallback } from 'react'
import { useStore } from '@/store'
import { formatCurrency, getMonthKey, monthLabel, csvEscape } from '@/lib/utils'
import { Button, Card, Input, Select, Badge, Modal, Toggle, EmptyState } from '@/components/shared/ui'

const PAGE_SIZE = 50

export function TransactionTable() {
  const { transactions, categories, accounts, settings, updateTransaction, bulkUpdateTransactions, deleteTransaction, setActiveView } = useStore()
  const sym = settings.currencySymbol

  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('all')
  const [filterAccount, setFilterAccount] = useState('all')
  const [filterType, setFilterType] = useState('all')
  const [filterMonth, setFilterMonth] = useState('all')
  const [showExcluded, setShowExcluded] = useState(false)
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [editTx, setEditTx] = useState<string | null>(null)
  const [sortField, setSortField] = useState<'date' | 'amount' | 'merchant'>('date')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const months = useMemo(() => {
    const keys = [...new Set(transactions.map(tx => getMonthKey(tx.date)))].sort().reverse()
    return keys
  }, [transactions])

  const catOptions = useMemo(() => [
    { value: 'all', label: 'All Categories' },
    ...categories.map(c => ({ value: c.id, label: `${c.icon} ${c.name}` })),
  ], [categories])

  const accountOptions = useMemo(() => [
    { value: 'all', label: 'All Accounts' },
    ...accounts.map(a => ({ value: a.id, label: a.name })),
  ], [accounts])

  const monthOptions = useMemo(() => [
    { value: 'all', label: 'All Time' },
    ...months.map(m => ({ value: m, label: monthLabel(m) })),
  ], [months])

  const filtered = useMemo(() => {
    let txs = [...transactions]
    if (!showExcluded) txs = txs.filter(tx => !tx.excluded)
    if (filterCategory !== 'all') txs = txs.filter(tx => tx.category === filterCategory)
    if (filterAccount !== 'all') txs = txs.filter(tx => tx.accountId === filterAccount)
    if (filterType !== 'all') txs = txs.filter(tx => tx.type === filterType)
    if (filterMonth !== 'all') txs = txs.filter(tx => getMonthKey(tx.date) === filterMonth)
    if (search) {
      const q = search.toLowerCase()
      txs = txs.filter(tx =>
        tx.merchant.toLowerCase().includes(q) ||
        tx.description.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q)
      )
    }
    txs.sort((a, b) => {
      let cmp = 0
      if (sortField === 'date') cmp = a.date.localeCompare(b.date)
      if (sortField === 'amount') cmp = a.amount - b.amount
      if (sortField === 'merchant') cmp = a.merchant.localeCompare(b.merchant)
      return sortDir === 'desc' ? -cmp : cmp
    })
    return txs
  }, [transactions, search, filterCategory, filterAccount, filterType, filterMonth, showExcluded, sortField, sortDir])

  const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)

  const totalFiltered = useMemo(() => {
    const debits = filtered.filter(t => t.type === 'debit' && !t.excluded).reduce((s, t) => s + t.amount, 0)
    const credits = filtered.filter(t => t.type === 'credit' && !t.excluded).reduce((s, t) => s + t.amount, 0)
    return { debits, credits, net: credits - debits }
  }, [filtered])

  const toggleSelect = useCallback((id: string) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const selectAll = useCallback(() => {
    if (selected.size === paginated.length) {
      setSelected(new Set())
    } else {
      setSelected(new Set(paginated.map(tx => tx.id)))
    }
  }, [paginated, selected.size])

  const handleBulkExclude = (excluded: boolean) => {
    bulkUpdateTransactions([...selected], { excluded })
    setSelected(new Set())
  }

  const handleBulkCategory = (category: string) => {
    bulkUpdateTransactions([...selected], { category })
    setSelected(new Set())
  }

  const handleExport = () => {
    const rows = [
      ['Date', 'Merchant', 'Description', 'Amount', 'Type', 'Category', 'Account', 'Excluded'],
      ...filtered.map(tx => [
        tx.date, csvEscape(tx.merchant), csvEscape(tx.description),
        tx.amount.toFixed(2), tx.type, tx.category, tx.accountName, tx.excluded ? 'yes' : 'no',
      ]),
    ]
    const csv = rows.map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `finflow_export_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const editingTx = editTx ? transactions.find(t => t.id === editTx) : null

  const sortIcon = (field: typeof sortField) => {
    if (sortField !== field) return <span className="text-text-muted">↕</span>
    return <span className="text-accent-green">{sortDir === 'desc' ? '↓' : '↑'}</span>
  }

  const handleSort = (field: typeof sortField) => {
    if (sortField === field) setSortDir(d => d === 'desc' ? 'asc' : 'desc')
    else { setSortField(field); setSortDir('desc') }
    setPage(0)
  }

  if (transactions.length === 0) {
    return (
      <EmptyState
        icon="📋"
        title="No transactions yet"
        description="Import a CSV file to see your transactions here."
        action={<Button variant="primary" onClick={() => setActiveView('import')}>Import CSV</Button>}
      />
    )
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display font-bold text-xl text-text-primary">Transactions</h1>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={handleExport}>Export CSV</Button>
          <Button variant="primary" size="sm" onClick={() => setActiveView('import')}>+ Import</Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <Input
            placeholder="Search merchant, description…"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(0) }}
            className="col-span-2 md:col-span-3 lg:col-span-2"
          />
          <Select
            options={monthOptions}
            value={filterMonth}
            onChange={e => { setFilterMonth(e.target.value); setPage(0) }}
          />
          <Select
            options={catOptions}
            value={filterCategory}
            onChange={e => { setFilterCategory(e.target.value); setPage(0) }}
          />
          <Select
            options={accountOptions}
            value={filterAccount}
            onChange={e => { setFilterAccount(e.target.value); setPage(0) }}
          />
          <Select
            options={[
              { value: 'all', label: 'All Types' },
              { value: 'debit', label: 'Debits' },
              { value: 'credit', label: 'Credits' },
              { value: 'transfer', label: 'Transfers' },
            ]}
            value={filterType}
            onChange={e => { setFilterType(e.target.value); setPage(0) }}
          />
        </div>
        <div className="flex items-center gap-4 mt-3 pt-3 border-t border-border">
          <Toggle checked={showExcluded} onChange={setShowExcluded} label="Show excluded" />
          <div className="ml-auto flex items-center gap-4 text-xs font-mono">
            <span className="text-text-muted">{filtered.length} transactions</span>
            <span className="text-accent-red">Out: {sym}{totalFiltered.debits.toFixed(2)}</span>
            <span className="text-accent-green">In: {sym}{totalFiltered.credits.toFixed(2)}</span>
            <span className={totalFiltered.net >= 0 ? 'text-accent-green' : 'text-accent-red'}>
              Net: {totalFiltered.net >= 0 ? '+' : ''}{sym}{totalFiltered.net.toFixed(2)}
            </span>
          </div>
        </div>
      </Card>

      {/* Bulk actions */}
      {selected.size > 0 && (
        <div className="flex items-center gap-2 p-3 bg-accent-blue/10 border border-accent-blue/30 rounded-xl flex-wrap">
          <span className="text-xs font-mono text-accent-blue">{selected.size} selected</span>
          <Button size="sm" variant="ghost" onClick={() => handleBulkExclude(true)}>Exclude</Button>
          <Button size="sm" variant="ghost" onClick={() => handleBulkExclude(false)}>Include</Button>
          <select
            className="bg-surface-2 border border-border rounded-lg px-3 py-1.5 text-xs text-text-primary font-body"
            onChange={e => e.target.value && handleBulkCategory(e.target.value)}
            defaultValue=""
          >
            <option value="" disabled>Recategorise…</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
          </select>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>Clear</Button>
        </div>
      )}

      {/* Table */}
      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-body">
            <thead>
              <tr className="border-b border-border bg-surface-2">
                <th className="px-4 py-3 text-left w-8">
                  <input
                    type="checkbox"
                    checked={selected.size === paginated.length && paginated.length > 0}
                    onChange={selectAll}
                    className="accent-accent-green"
                  />
                </th>
                <th className="px-3 py-3 text-left text-text-muted uppercase tracking-wider cursor-pointer select-none" onClick={() => handleSort('date')}>
                  Date {sortIcon('date')}
                </th>
                <th className="px-3 py-3 text-left text-text-muted uppercase tracking-wider cursor-pointer select-none" onClick={() => handleSort('merchant')}>
                  Merchant {sortIcon('merchant')}
                </th>
                <th className="px-3 py-3 text-left text-text-muted uppercase tracking-wider hidden md:table-cell">Account</th>
                <th className="px-3 py-3 text-left text-text-muted uppercase tracking-wider">Category</th>
                <th className="px-3 py-3 text-right text-text-muted uppercase tracking-wider cursor-pointer select-none" onClick={() => handleSort('amount')}>
                  Amount {sortIcon('amount')}
                </th>
                <th className="px-3 py-3 text-center text-text-muted uppercase tracking-wider hidden lg:table-cell">Status</th>
                <th className="px-3 py-3 w-8" />
              </tr>
            </thead>
            <tbody>
              {paginated.map(tx => {
                const cat = categories.find(c => c.id === tx.category)
                const acc = accounts.find(a => a.id === tx.accountId)
                return (
                  <tr
                    key={tx.id}
                    className={[
                      'border-b border-border/50 hover:bg-surface-2/50 transition-colors group',
                      tx.excluded && 'opacity-40',
                      selected.has(tx.id) && 'bg-accent-blue/5',
                    ].filter(Boolean).join(' ')}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selected.has(tx.id)}
                        onChange={() => toggleSelect(tx.id)}
                        className="accent-accent-green"
                      />
                    </td>
                    <td className="px-3 py-3 font-mono text-text-muted whitespace-nowrap">{tx.date}</td>
                    <td className="px-3 py-3">
                      <div className="font-body text-text-primary max-w-[180px] truncate">{tx.merchant}</div>
                      <div className="text-text-muted text-[10px] max-w-[180px] truncate hidden sm:block">{tx.description !== tx.merchant && tx.description}</div>
                    </td>
                    <td className="px-3 py-3 hidden md:table-cell">
                      {acc && (
                        <span className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: acc.color }} />
                          <span className="text-text-muted truncate max-w-[100px]">{acc.name}</span>
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        onClick={() => setEditTx(tx.id)}
                        className="flex items-center gap-1 hover:text-accent-green transition-colors"
                      >
                        <span>{cat?.icon ?? '📦'}</span>
                        <span className="text-text-secondary">{cat?.name ?? tx.category}</span>
                      </button>
                      {tx.subcategory && (
                        <div className="text-[10px] text-text-muted">{tx.subcategory}</div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right font-mono whitespace-nowrap">
                      <span className={tx.type === 'credit' ? 'text-accent-green' : 'text-text-primary'}>
                        {tx.type === 'credit' ? '+' : '-'}{sym}{tx.amount.toFixed(2)}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center hidden lg:table-cell">
                      <div className="flex items-center justify-center gap-1">
                        {tx.isRecurring && <span className="text-[9px] font-mono text-accent-blue bg-accent-blue/10 px-1 rounded">REC</span>}
                        {tx.excluded && <span className="text-[9px] font-mono text-text-muted bg-surface-3 px-1 rounded">EXC</span>}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => setEditTx(tx.id)}
                          className="text-text-muted hover:text-accent-blue p-1 transition-colors"
                          title="Edit"
                        >✎</button>
                        <button
                          onClick={() => updateTransaction(tx.id, { excluded: !tx.excluded })}
                          className="text-text-muted hover:text-accent-amber p-1 transition-colors"
                          title={tx.excluded ? 'Include' : 'Exclude'}
                        >{tx.excluded ? '◉' : '○'}</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <span className="text-xs font-mono text-text-muted">
              {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filtered.length)} of {filtered.length}
            </span>
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" disabled={page === 0} onClick={() => setPage(p => p - 1)}>←</Button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const p = page < 3 ? i : page - 2 + i
                if (p >= totalPages) return null
                return (
                  <Button key={p} size="sm" variant={p === page ? 'primary' : 'ghost'} onClick={() => setPage(p)}>
                    {p + 1}
                  </Button>
                )
              })}
              <Button size="sm" variant="ghost" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>→</Button>
            </div>
          </div>
        )}
      </Card>

      {/* Edit modal */}
      <Modal isOpen={!!editTx} onClose={() => setEditTx(null)} title="Edit Transaction">
        {editingTx && (
          <div className="space-y-4">
            <div className="bg-surface-2 rounded-xl p-3 space-y-1">
              <p className="text-sm font-body text-text-primary font-medium">{editingTx.merchant}</p>
              <p className="text-xs font-mono text-text-muted">{editingTx.date} · {sym}{editingTx.amount.toFixed(2)}</p>
              <p className="text-xs font-body text-text-muted">{editingTx.description}</p>
            </div>

            <div className="space-y-3">
              <Select
                label="Category"
                value={editingTx.category}
                options={categories.map(c => ({ value: c.id, label: `${c.icon} ${c.name}` }))}
                onChange={e => updateTransaction(editingTx.id, { category: e.target.value })}
              />
              {editingTx.category && categories.find(c => c.id === editingTx.category)?.subcategories.length ? (
                <Select
                  label="Subcategory"
                  value={editingTx.subcategory ?? ''}
                  options={[
                    { value: '', label: '— None —' },
                    ...(categories.find(c => c.id === editingTx.category)?.subcategories ?? []).map(s => ({ value: s, label: s }))
                  ]}
                  onChange={e => updateTransaction(editingTx.id, { subcategory: e.target.value || undefined })}
                />
              ) : null}
              <Input
                label="Notes"
                value={editingTx.notes ?? ''}
                placeholder="Add a note…"
                onChange={e => updateTransaction(editingTx.id, { notes: e.target.value })}
              />
              <Toggle
                checked={editingTx.excluded}
                onChange={v => updateTransaction(editingTx.id, { excluded: v })}
                label="Exclude from spending analysis"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button variant="danger" size="sm" onClick={() => { deleteTransaction(editingTx.id); setEditTx(null) }}>
                Delete
              </Button>
              <Button variant="primary" className="ml-auto" onClick={() => setEditTx(null)}>
                Done
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
