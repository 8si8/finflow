import { useState } from 'react'
import { useStore } from '@/store'
import { Card, Button, Input, Select, Modal, Badge } from '@/components/shared/ui'
import type { Category, CategorizationRule } from '@/types'

const ICON_OPTIONS = ['🏠','🍔','🚗','🛍️','💊','🎬','📱','✈️','💳','💰','🏦','↔️','📦','🎓','🎸','🏋️','☕','🍕','🛒','🐾','👶','💇','🔧','📚','🎮','🏖️']

function CategoryForm({ onSave, onCancel, initial }: {
  onSave: (c: Partial<Category>) => void
  onCancel: () => void
  initial?: Partial<Category>
}) {
  const [form, setForm] = useState<Partial<Category>>(initial ?? { icon: '📦', color: '#94a3b8', subcategories: [] })
  const [subInput, setSubInput] = useState('')

  return (
    <div className="space-y-4">
      <div>
        <label className="text-xs text-text-secondary font-body uppercase tracking-wider block mb-2">Icon</label>
        <div className="flex flex-wrap gap-1.5">
          {ICON_OPTIONS.map(icon => (
            <button key={icon} onClick={() => setForm(f => ({ ...f, icon }))}
              className={['text-lg p-1.5 rounded-lg transition-colors', form.icon === icon ? 'bg-accent-green/20 border border-accent-green/40' : 'hover:bg-surface-2 border border-transparent'].join(' ')}>
              {icon}
            </button>
          ))}
        </div>
      </div>
      <Input label="Category name" value={form.name ?? ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
      <div>
        <label className="text-xs text-text-secondary font-body uppercase tracking-wider block mb-2">Colour</label>
        <input type="color" value={form.color ?? '#94a3b8'} onChange={e => setForm(f => ({ ...f, color: e.target.value }))}
          className="h-8 w-16 rounded cursor-pointer bg-transparent border-0" />
      </div>
      <div>
        <label className="text-xs text-text-secondary font-body uppercase tracking-wider block mb-2">Subcategories</label>
        <div className="flex gap-2 mb-2">
          <input
            className="flex-1 bg-surface-2 border border-border rounded-lg px-3 py-1.5 text-sm text-text-primary font-body focus:outline-none focus:border-accent-green/50"
            value={subInput}
            onChange={e => setSubInput(e.target.value)}
            placeholder="Add subcategory…"
            onKeyDown={e => {
              if (e.key === 'Enter' && subInput.trim()) {
                setForm(f => ({ ...f, subcategories: [...(f.subcategories ?? []), subInput.trim()] }))
                setSubInput('')
              }
            }}
          />
          <Button size="sm" variant="secondary" onClick={() => {
            if (subInput.trim()) {
              setForm(f => ({ ...f, subcategories: [...(f.subcategories ?? []), subInput.trim()] }))
              setSubInput('')
            }
          }}>Add</Button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(form.subcategories ?? []).map(s => (
            <button key={s} onClick={() => setForm(f => ({ ...f, subcategories: f.subcategories?.filter(x => x !== s) }))}
              className="text-xs font-mono bg-surface-2 border border-border px-2 py-0.5 rounded-full text-text-secondary hover:text-accent-red hover:border-accent-red/40 transition-colors">
              {s} ×
            </button>
          ))}
        </div>
      </div>
      <Input label="Monthly budget (optional)" type="number" value={form.budgetMonthly ?? ''} onChange={e => setForm(f => ({ ...f, budgetMonthly: parseFloat(e.target.value) || undefined }))} />
      <div className="flex gap-2 pt-2">
        <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button variant="primary" className="ml-auto" onClick={() => onSave(form)}>Save</Button>
      </div>
    </div>
  )
}

function RuleForm({ onSave, onCancel, initial, categories }: {
  onSave: (r: Partial<CategorizationRule>) => void
  onCancel: () => void
  initial?: Partial<CategorizationRule>
  categories: Category[]
}) {
  const [form, setForm] = useState<Partial<CategorizationRule>>(initial ?? { priority: 50, isExclude: false })
  return (
    <div className="space-y-4">
      <Input
        label="Pattern (regex or plain text)"
        value={form.pattern ?? ''}
        onChange={e => setForm(f => ({ ...f, pattern: e.target.value }))}
        placeholder="e.g. netflix|spotify|amazon"
      />
      <p className="text-xs text-text-muted font-body -mt-2">Matched against merchant name + description. Use | for OR, .*  for wildcards.</p>
      <Select
        label="Category"
        value={form.categoryId ?? ''}
        options={[{ value: '', label: '— Choose category —' }, ...categories.map(c => ({ value: c.id, label: `${c.icon} ${c.name}` }))]}
        onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}
      />
      {form.categoryId && (
        <Select
          label="Subcategory (optional)"
          value={form.subcategory ?? ''}
          options={[
            { value: '', label: '— None —' },
            ...(categories.find(c => c.id === form.categoryId)?.subcategories ?? []).map(s => ({ value: s, label: s })),
          ]}
          onChange={e => setForm(f => ({ ...f, subcategory: e.target.value || undefined }))}
        />
      )}
      <Input label="Priority (higher = checked first)" type="number" value={form.priority ?? 50} onChange={e => setForm(f => ({ ...f, priority: parseInt(e.target.value) || 50 }))} />
      <label className="flex items-center gap-3 cursor-pointer">
        <input type="checkbox" checked={!!form.isExclude} onChange={e => setForm(f => ({ ...f, isExclude: e.target.checked }))} className="accent-accent-green" />
        <span className="text-sm text-text-secondary font-body">Exclude matched transactions from spending (mark as transfer)</span>
      </label>
      <div className="flex gap-2 pt-2">
        <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button variant="primary" className="ml-auto" disabled={!form.pattern || !form.categoryId} onClick={() => onSave(form)}>Save Rule</Button>
      </div>
    </div>
  )
}

export function CategoryManagement() {
  const { categories, rules, addCategory, updateCategory, deleteCategory, addRule, updateRule, deleteRule, recategoriseAll } = useStore()
  const [activeTab, setActiveTab] = useState<'categories' | 'rules'>('categories')
  const [showAddCat, setShowAddCat] = useState(false)
  const [editCatId, setEditCatId] = useState<string | null>(null)
  const [showAddRule, setShowAddRule] = useState(false)
  const [editRuleId, setEditRuleId] = useState<string | null>(null)
  const [ruleSearch, setRuleSearch] = useState('')

  const editCat = editCatId ? categories.find(c => c.id === editCatId) : undefined
  const editRule = editRuleId ? rules.find(r => r.id === editRuleId) : undefined

  const filteredRules = ruleSearch
    ? rules.filter(r => r.pattern.toLowerCase().includes(ruleSearch.toLowerCase()) || r.categoryId.includes(ruleSearch.toLowerCase()))
    : rules

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display font-bold text-xl text-text-primary">Categories & Rules</h1>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={() => { recategoriseAll(); alert('All transactions recategorised!') }}>
            ↺ Re-run rules
          </Button>
          {activeTab === 'categories'
            ? <Button variant="primary" size="sm" onClick={() => setShowAddCat(true)}>+ Category</Button>
            : <Button variant="primary" size="sm" onClick={() => setShowAddRule(true)}>+ Rule</Button>
          }
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface-2 border border-border rounded-xl p-1 w-fit">
        {(['categories', 'rules'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={['px-4 py-2 rounded-lg text-sm font-body capitalize transition-colors', activeTab === tab ? 'bg-surface-3 text-text-primary' : 'text-text-secondary hover:text-text-primary'].join(' ')}
          >
            {tab} <span className="font-mono text-text-muted text-xs">({tab === 'categories' ? categories.length : rules.length})</span>
          </button>
        ))}
      </div>

      {/* Categories tab */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {categories.map(cat => (
            <Card key={cat.id} className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0"
                  style={{ backgroundColor: cat.color + '25', border: `1px solid ${cat.color}40` }}>
                  {cat.icon}
                </div>
                <div>
                  <p className="font-body font-medium text-text-primary text-sm">{cat.name}</p>
                  {cat.budgetMonthly && (
                    <p className="text-[11px] font-mono text-text-muted">Budget: £{cat.budgetMonthly}/mo</p>
                  )}
                  {cat.subcategories.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {cat.subcategories.slice(0, 3).map(s => (
                        <span key={s} className="text-[10px] font-mono text-text-muted bg-surface-3 px-1.5 py-0.5 rounded">{s}</span>
                      ))}
                      {cat.subcategories.length > 3 && (
                        <span className="text-[10px] font-mono text-text-muted">+{cat.subcategories.length - 3}</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                <button onClick={() => setEditCatId(cat.id)} className="text-text-muted hover:text-text-primary p-1 transition-colors">✎</button>
                {!cat.isSystem && (
                  <button onClick={() => deleteCategory(cat.id)} className="text-text-muted hover:text-accent-red p-1 transition-colors">✕</button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Rules tab */}
      {activeTab === 'rules' && (
        <div className="space-y-3">
          <Input
            placeholder="Filter rules by pattern or category…"
            value={ruleSearch}
            onChange={e => setRuleSearch(e.target.value)}
          />
          <Card className="overflow-hidden p-0">
            <table className="w-full text-xs font-body">
              <thead>
                <tr className="border-b border-border bg-surface-2">
                  <th className="px-4 py-3 text-left text-text-muted font-normal">Pattern</th>
                  <th className="px-4 py-3 text-left text-text-muted font-normal">Category</th>
                  <th className="px-4 py-3 text-center text-text-muted font-normal">Priority</th>
                  <th className="px-4 py-3 text-center text-text-muted font-normal">Exclude</th>
                  <th className="px-4 py-3 w-16" />
                </tr>
              </thead>
              <tbody>
                {filteredRules.sort((a, b) => b.priority - a.priority).map(rule => {
                  const cat = categories.find(c => c.id === rule.categoryId)
                  return (
                    <tr key={rule.id} className="border-b border-border/50 hover:bg-surface-2/50 group">
                      <td className="px-4 py-2.5 font-mono text-text-secondary max-w-[200px] truncate">{rule.pattern}</td>
                      <td className="px-4 py-2.5">
                        {cat ? <span className="flex items-center gap-1">{cat.icon} {cat.name}</span> : <span className="text-text-muted">{rule.categoryId}</span>}
                        {rule.subcategory && <div className="text-[10px] text-text-muted">{rule.subcategory}</div>}
                      </td>
                      <td className="px-4 py-2.5 text-center font-mono text-text-muted">{rule.priority}</td>
                      <td className="px-4 py-2.5 text-center">
                        {rule.isExclude && <span className="text-[10px] font-mono text-accent-amber bg-accent-amber/10 px-1.5 rounded">EXC</span>}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => setEditRuleId(rule.id)} className="text-text-muted hover:text-accent-blue p-1">✎</button>
                          <button onClick={() => deleteRule(rule.id)} className="text-text-muted hover:text-accent-red p-1">✕</button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {filteredRules.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-text-muted">No rules found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {/* Modals */}
      <Modal isOpen={showAddCat} onClose={() => setShowAddCat(false)} title="New Category">
        <CategoryForm
          onSave={form => { addCategory({ name: form.name!, icon: form.icon!, color: form.color!, subcategories: form.subcategories ?? [], budgetMonthly: form.budgetMonthly }); setShowAddCat(false) }}
          onCancel={() => setShowAddCat(false)}
        />
      </Modal>
      <Modal isOpen={!!editCatId} onClose={() => setEditCatId(null)} title="Edit Category">
        {editCat && (
          <CategoryForm
            initial={editCat}
            onSave={form => { updateCategory(editCatId!, form); setEditCatId(null) }}
            onCancel={() => setEditCatId(null)}
          />
        )}
      </Modal>
      <Modal isOpen={showAddRule} onClose={() => setShowAddRule(false)} title="New Categorisation Rule">
        <RuleForm
          categories={categories}
          onSave={form => { addRule({ pattern: form.pattern!, categoryId: form.categoryId!, subcategory: form.subcategory, priority: form.priority ?? 50, isExclude: form.isExclude }); setShowAddRule(false) }}
          onCancel={() => setShowAddRule(false)}
        />
      </Modal>
      <Modal isOpen={!!editRuleId} onClose={() => setEditRuleId(null)} title="Edit Rule">
        {editRule && (
          <RuleForm
            initial={editRule}
            categories={categories}
            onSave={form => { updateRule(editRuleId!, form); setEditRuleId(null) }}
            onCancel={() => setEditRuleId(null)}
          />
        )}
      </Modal>
    </div>
  )
}
