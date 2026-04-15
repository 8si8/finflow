import { useState } from 'react'
import { useStore } from '@/store'
import { computeGoalProjection } from '@/lib/analytics'
import { formatCurrency, formatCurrencyCompact } from '@/lib/utils'
import { Card, Button, Input, Select, Modal, ProgressBar, Badge, EmptyState } from '@/components/shared/ui'
import { GOAL_ICONS, GOAL_COLORS } from '@/data/defaults'
import { format, parseISO, addMonths } from 'date-fns'
import type { SavingsGoal } from '@/types'

// ── Deposit modal ─────────────────────────────────────────────────────────────

function DepositModal({ goal, onClose, onSave, sym }: {
  goal: SavingsGoal
  onClose: () => void
  onSave: (amount: number) => void
  sym: string
}) {
  const [amount, setAmount] = useState('')
  const [error, setError]   = useState('')

  const remaining = goal.targetAmount - goal.currentAmount

  const handleSave = () => {
    const n = parseFloat(amount)
    if (isNaN(n) || n <= 0) { setError('Please enter a valid amount greater than 0'); return }
    if (n > remaining * 2)  { setError(`That seems too large — only ${sym}${remaining.toFixed(2)} left to reach the target`); return }
    onSave(n)
  }

  const quickAmounts = [
    goal.monthlyContribution,
    Math.round(goal.monthlyContribution / 2),
    Math.round(remaining),
  ].filter((v, i, a) => v > 0 && a.indexOf(v) === i).slice(0, 3)

  return (
    <Modal isOpen={true} onClose={onClose} title={`Deposit to: ${goal.name}`}>
      <div className="space-y-4">
        <div className="flex items-center gap-3 p-3 bg-surface-2 rounded-xl border border-border">
          <span className="text-2xl">{goal.icon}</span>
          <div>
            <p className="text-sm font-body text-text-primary font-medium">{goal.name}</p>
            <p className="text-xs font-mono text-text-muted">
              {sym}{goal.currentAmount.toLocaleString()} saved · {sym}{remaining.toFixed(2)} to go
            </p>
          </div>
        </div>

        {/* Quick amounts */}
        {quickAmounts.length > 0 && (
          <div>
            <p className="text-xs text-text-muted font-body uppercase tracking-wider mb-2">Quick amounts</p>
            <div className="flex gap-2 flex-wrap">
              {quickAmounts.map(q => (
                <button
                  key={q}
                  onClick={() => { setAmount(q.toFixed(2)); setError('') }}
                  className="text-xs font-mono px-3 py-1.5 bg-surface-2 border border-border rounded-lg hover:border-accent-green/50 hover:text-accent-green transition-colors"
                >
                  {sym}{q.toFixed(2)}
                </button>
              ))}
            </div>
          </div>
        )}

        <Input
          label={`Amount (${sym})`}
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={e => { setAmount(e.target.value); setError('') }}
          placeholder="0.00"
          error={error}
        />

        {amount && !isNaN(parseFloat(amount)) && parseFloat(amount) > 0 && (
          <div className="bg-accent-green/10 border border-accent-green/20 rounded-xl p-3">
            <p className="text-xs font-body text-text-secondary">After this deposit:</p>
            <p className="text-sm font-mono text-accent-green font-semibold mt-1">
              {sym}{(goal.currentAmount + parseFloat(amount)).toFixed(2)} saved
              {' '}
              <span className="text-text-muted font-normal">
                ({Math.min(100, ((goal.currentAmount + parseFloat(amount)) / goal.targetAmount * 100)).toFixed(1)}%)
              </span>
            </p>
          </div>
        )}

        <div className="flex gap-3 justify-end pt-1">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleSave} disabled={!amount}>
            Record deposit
          </Button>
        </div>
      </div>
    </Modal>
  )
}

// ── Goal form ─────────────────────────────────────────────────────────────────

function GoalForm({ onSave, onCancel, onDelete, initial }: {
  onSave: (c: Partial<SavingsGoal>) => void
  onCancel: () => void
  onDelete?: () => void
  initial?: Partial<SavingsGoal>
}) {
  const { settings } = useStore()
  const sym = settings.currencySymbol
  const [form, setForm] = useState<Partial<SavingsGoal>>(initial ?? {
    icon: '🏠',
    color: '#4d9fff',
    targetDate: format(addMonths(new Date(), 24), 'yyyy-MM-dd'),
    monthlyContribution: 200,
    currentAmount: 0,
  })

  return (
    <div className="space-y-4">
      {/* Icon picker */}
      <div>
        <label className="text-xs text-text-secondary font-body uppercase tracking-wider block mb-2">Icon</label>
        <div className="flex flex-wrap gap-1.5">
          {GOAL_ICONS.map(icon => (
            <button
              key={icon}
              onClick={() => setForm(f => ({ ...f, icon }))}
              className={['text-xl p-2 rounded-lg transition-colors border',
                form.icon === icon
                  ? 'bg-accent-green/20 border-accent-green/40'
                  : 'hover:bg-surface-2 border-transparent'].join(' ')}
            >
              {icon}
            </button>
          ))}
        </div>
      </div>

      {/* Colour picker */}
      <div>
        <label className="text-xs text-text-secondary font-body uppercase tracking-wider block mb-2">Colour</label>
        <div className="flex gap-2 flex-wrap">
          {GOAL_COLORS.map(color => (
            <button
              key={color}
              onClick={() => setForm(f => ({ ...f, color }))}
              className={['w-7 h-7 rounded-full border-2 transition-transform',
                form.color === color ? 'border-white scale-110' : 'border-transparent'].join(' ')}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>

      <Input
        label="Goal name"
        value={form.name ?? ''}
        onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
        placeholder="e.g. House deposit, Holiday fund…"
      />

      <div className="grid grid-cols-2 gap-3">
        <Input
          label={`Target amount (${sym})`}
          type="number"
          min="1"
          value={form.targetAmount ?? ''}
          onChange={e => setForm(f => ({ ...f, targetAmount: parseFloat(e.target.value) || 0 }))}
        />
        <Input
          label={`Already saved (${sym})`}
          type="number"
          min="0"
          value={form.currentAmount ?? ''}
          onChange={e => setForm(f => ({ ...f, currentAmount: parseFloat(e.target.value) || 0 }))}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Target date"
          type="date"
          value={form.targetDate ?? ''}
          onChange={e => setForm(f => ({ ...f, targetDate: e.target.value }))}
        />
        <Input
          label={`Monthly saving (${sym})`}
          type="number"
          min="0"
          value={form.monthlyContribution ?? ''}
          onChange={e => setForm(f => ({ ...f, monthlyContribution: parseFloat(e.target.value) || 0 }))}
        />
      </div>

      <Input
        label="Notes (optional)"
        value={form.notes ?? ''}
        onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
        placeholder="What is this goal for?"
      />

      {/* Live calculation */}
      {form.targetAmount && form.monthlyContribution && form.targetAmount > (form.currentAmount ?? 0) && (
        <div className="bg-surface-2 rounded-xl p-3 border border-border">
          <p className="text-xs text-text-muted font-body">At {sym}{form.monthlyContribution}/mo you'll reach this goal in</p>
          <p className="text-sm font-mono text-accent-green font-semibold mt-0.5">
            {Math.ceil(((form.targetAmount - (form.currentAmount ?? 0)) / form.monthlyContribution))} months
          </p>
        </div>
      )}

      <div className="flex gap-2 pt-2">
        {onDelete && (
          <Button variant="danger" size="sm" onClick={onDelete}>Delete goal</Button>
        )}
        <div className="flex gap-2 ml-auto">
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button
            variant="primary"
            disabled={!form.name || !form.targetAmount || !form.targetDate}
            onClick={() => onSave(form)}
          >
            {initial ? 'Save changes' : 'Create goal'}
          </Button>
        </div>
      </div>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export function GoalsModule() {
  const { goals, addGoal, updateGoal, deleteGoal, settings, setActiveView } = useStore()
  const sym = settings.currencySymbol

  const [showAdd, setShowAdd]       = useState(false)
  const [editId, setEditId]         = useState<string | null>(null)
  const [depositGoalId, setDepositGoalId] = useState<string | null>(null)

  const projections = goals.map(g => computeGoalProjection(g))

  const totalSaving = goals.reduce((s, g) => s + g.monthlyContribution, 0)
  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0)
  const totalSaved  = goals.reduce((s, g) => s + g.currentAmount, 0)
  const onTrackCount = projections.filter(p => p.isOnTrack).length

  const editGoal = editId ? goals.find(g => g.id === editId) : undefined
  const depositGoal = depositGoalId ? goals.find(g => g.id === depositGoalId) : undefined

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display font-bold text-xl text-text-primary">Savings Goals</h1>
        <Button variant="primary" onClick={() => setShowAdd(true)}>+ New Goal</Button>
      </div>

      {goals.length === 0 ? (
        <EmptyState
          icon="🎯"
          title="No savings goals yet"
          description="Create your first goal — a house deposit, holiday, emergency fund — and track exactly whether you're on course."
          action={<Button variant="primary" onClick={() => setShowAdd(true)}>Create your first goal</Button>}
        />
      ) : (
        <>
          {/* Summary bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Monthly saving',  value: `${sym}${totalSaving.toFixed(0)}/mo`,                      color: 'text-accent-green' },
              { label: 'Total saved',     value: formatCurrencyCompact(totalSaved, settings),                color: 'text-accent-blue'  },
              { label: 'Total target',    value: formatCurrencyCompact(totalTarget, settings),               color: 'text-text-primary' },
              { label: 'On track',        value: `${onTrackCount} / ${goals.length}`,                        color: onTrackCount === goals.length ? 'text-accent-green' : 'text-accent-amber' },
            ].map(s => (
              <Card key={s.label} className="text-center">
                <p className={`font-display font-bold text-lg ${s.color}`}>{s.value}</p>
                <p className="text-[10px] text-text-muted font-body uppercase tracking-wider mt-0.5">{s.label}</p>
              </Card>
            ))}
          </div>

          {/* Goal cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projections.map(({ goal, monthsRemaining, requiredMonthly, projectedCompletion, isOnTrack, shortfallMonthly }) => {
              const progress  = Math.min(100, (goal.currentAmount / goal.targetAmount) * 100)
              const remaining = goal.targetAmount - goal.currentAmount
              const isComplete = goal.currentAmount >= goal.targetAmount

              return (
                <Card key={goal.id} className="relative overflow-hidden">
                  {/* Colour accent strip */}
                  <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-xl" style={{ backgroundColor: goal.color }} />

                  {/* Header */}
                  <div className="flex items-start justify-between mb-4 pt-1">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{goal.icon}</span>
                      <div>
                        <h3 className="font-display font-semibold text-text-primary leading-tight">{goal.name}</h3>
                        {goal.notes && (
                          <p className="text-xs text-text-muted font-body mt-0.5 max-w-[180px] truncate">{goal.notes}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isComplete ? (
                        <Badge color="#00e5a0" variant="solid">🎉 Complete!</Badge>
                      ) : (
                        <Badge color={isOnTrack ? '#00e5a0' : '#ffa940'} variant="outline">
                          {isOnTrack ? '✓ On track' : '⚠ Behind'}
                        </Badge>
                      )}
                      <button
                        onClick={() => setEditId(goal.id)}
                        className="text-text-muted hover:text-text-primary transition-colors p-1 text-sm"
                        title="Edit goal"
                      >✎</button>
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="mb-4">
                    <div className="flex justify-between text-xs font-mono mb-1.5">
                      <span className="text-text-primary font-semibold">{formatCurrency(goal.currentAmount, settings)}</span>
                      <span className="text-text-muted">of {sym}{goal.targetAmount.toLocaleString()}</span>
                    </div>
                    <ProgressBar value={progress} color={isComplete ? '#00e5a0' : goal.color} height={10} />
                    <div className="flex justify-between text-[10px] font-mono mt-1 text-text-muted">
                      <span>{progress.toFixed(1)}% complete</span>
                      {!isComplete && <span>{sym}{remaining.toLocaleString(undefined, { maximumFractionDigits: 0 })} remaining</span>}
                    </div>
                  </div>

                  {/* Stats */}
                  {!isComplete && (
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      <div className="bg-surface-2 rounded-xl p-2.5">
                        <p className="text-[10px] text-text-muted font-body uppercase tracking-wider mb-0.5">Saving monthly</p>
                        <p className="font-mono font-semibold text-sm text-text-primary">{sym}{goal.monthlyContribution}/mo</p>
                        {!isOnTrack && shortfallMonthly > 0 && (
                          <p className="text-[10px] text-accent-red font-mono mt-0.5">Need +{sym}{shortfallMonthly.toFixed(0)} more</p>
                        )}
                      </div>
                      <div className="bg-surface-2 rounded-xl p-2.5">
                        <p className="text-[10px] text-text-muted font-body uppercase tracking-wider mb-0.5">Required/mo</p>
                        <p className={['font-mono font-semibold text-sm', isOnTrack ? 'text-accent-green' : 'text-accent-red'].join(' ')}>
                          {sym}{requiredMonthly.toFixed(0)}/mo
                        </p>
                        <p className="text-[10px] text-text-muted font-mono mt-0.5">{monthsRemaining}mo to target date</p>
                      </div>
                      <div className="bg-surface-2 rounded-xl p-2.5">
                        <p className="text-[10px] text-text-muted font-body uppercase tracking-wider mb-0.5">Target date</p>
                        <p className="font-mono text-text-primary text-sm">{format(parseISO(goal.targetDate), 'MMM yyyy')}</p>
                      </div>
                      <div className="bg-surface-2 rounded-xl p-2.5">
                        <p className="text-[10px] text-text-muted font-body uppercase tracking-wider mb-0.5">Projected done</p>
                        <p className={['font-mono text-sm', isOnTrack ? 'text-accent-green' : 'text-accent-amber'].join(' ')}>
                          {projectedCompletion ? format(projectedCompletion, 'MMM yyyy') : '—'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Deposit button */}
                  {!isComplete && (
                    <button
                      onClick={() => setDepositGoalId(goal.id)}
                      className="w-full text-xs font-body text-accent-green border border-accent-green/30 hover:bg-accent-green/10 rounded-xl py-2.5 transition-colors flex items-center justify-center gap-2"
                    >
                      <span>+</span> Record a deposit
                    </button>
                  )}
                </Card>
              )
            })}
          </div>
        </>
      )}

      {/* Add goal modal */}
      <Modal isOpen={showAdd} onClose={() => setShowAdd(false)} title="New Savings Goal" width="max-w-xl">
        <GoalForm
          onSave={form => {
            addGoal({
              name: form.name!,
              targetAmount: form.targetAmount!,
              currentAmount: form.currentAmount ?? 0,
              targetDate: form.targetDate!,
              monthlyContribution: form.monthlyContribution ?? 0,
              icon: form.icon ?? '🏠',
              color: form.color ?? '#4d9fff',
              notes: form.notes,
            })
            setShowAdd(false)
          }}
          onCancel={() => setShowAdd(false)}
        />
      </Modal>

      {/* Edit goal modal */}
      <Modal isOpen={!!editId} onClose={() => setEditId(null)} title="Edit Goal" width="max-w-xl">
        {editGoal && (
          <GoalForm
            initial={editGoal}
            onSave={form => { updateGoal(editId!, form); setEditId(null) }}
            onCancel={() => setEditId(null)}
            onDelete={() => { deleteGoal(editId!); setEditId(null) }}
          />
        )}
      </Modal>

      {/* Deposit modal */}
      {depositGoal && (
        <DepositModal
          goal={depositGoal}
          sym={sym}
          onClose={() => setDepositGoalId(null)}
          onSave={amount => {
            updateGoal(depositGoal.id, { currentAmount: depositGoal.currentAmount + amount })
            setDepositGoalId(null)
          }}
        />
      )}
    </div>
  )
}
