import { useMemo, useState } from 'react'
import { useStore } from '@/store'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import {
  computeMonthlyStats, computeCategoryBreakdown,
  computeMerchantBreakdown, computeSavingsOpportunities,
  computeSummary,
} from '@/lib/analytics'
import { detectRecurring } from '@/lib/categoriser'
import { formatCurrency, formatCurrencyCompact, monthLabel, trendPct, getMonthKey } from '@/lib/utils'
import { StatCard, Card, Badge, Button, ProgressBar, EmptyState } from '@/components/shared/ui'

// ─── Custom tooltip ───────────────────────────────────────────────────────────

function ChartTooltip({ active, payload, label, currencySymbol = '£' }: {
  active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string; currencySymbol?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-surface-2 border border-border rounded-xl p-3 shadow-xl text-xs font-body">
      <p className="text-text-secondary mb-2 font-mono">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="flex justify-between gap-4">
          <span>{p.name}</span>
          <span className="font-mono">{currencySymbol}{Math.abs(p.value).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </p>
      ))}
    </div>
  )
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export function Dashboard() {
  const { transactions, categories, goals, settings, setActiveView, isDemoData } = useStore()
  const sym = settings.currencySymbol

  const [selectedMonth, setSelectedMonth] = useState<string | null>(null)

  const monthlyStats = useMemo(() => computeMonthlyStats(transactions), [transactions])
  const summary = useMemo(() => computeSummary(transactions, categories), [transactions, categories])
  const recurring = useMemo(() => detectRecurring(transactions), [transactions])

  const currentMonthKey = selectedMonth ?? monthlyStats[monthlyStats.length - 1]?.month ?? getMonthKey(new Date().toISOString().slice(0, 10))

  const currentMonthTxs = useMemo(() =>
    transactions.filter(tx => getMonthKey(tx.date) === currentMonthKey),
    [transactions, currentMonthKey]
  )
  const prevMonthKey = useMemo(() => {
    const keys = monthlyStats.map(m => m.month)
    const idx = keys.indexOf(currentMonthKey)
    return idx > 0 ? keys[idx - 1] : null
  }, [monthlyStats, currentMonthKey])

  const prevMonthTxs = useMemo(() =>
    prevMonthKey ? transactions.filter(tx => getMonthKey(tx.date) === prevMonthKey) : [],
    [transactions, prevMonthKey]
  )

  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(currentMonthTxs, categories, prevMonthTxs),
    [currentMonthTxs, categories, prevMonthTxs]
  )

  const merchantBreakdown = useMemo(
    () => computeMerchantBreakdown(currentMonthTxs, 8),
    [currentMonthTxs]
  )

  const opportunities = useMemo(
    () => computeSavingsOpportunities(transactions, categories, monthlyStats.length),
    [transactions, categories, monthlyStats.length]
  )

  const currentStats = monthlyStats.find(m => m.month === currentMonthKey)
  const prevStats = monthlyStats.find(m => m.month === prevMonthKey)

  const chartData = monthlyStats.map(m => ({
    name: monthLabel(m.month),
    Income: m.income,
    Spending: m.spending,
    'Net Flow': m.netFlow,
  }))

  if (transactions.length === 0) {
    return (
      <EmptyState
        icon="📊"
        title="No data yet"
        description="Import your first CSV to see your spending dashboard."
        action={
          <Button variant="primary" onClick={() => setActiveView('import')}>
            Import Transactions
          </Button>
        }
      />
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Demo data banner */}
      {isDemoData && (
        <div className="flex items-center justify-between gap-4 p-3 bg-accent-amber/10 border border-accent-amber/30 rounded-xl">
          <p className="text-xs font-body text-accent-amber">
            <span className="font-semibold">Demo data active</span> — these are sample transactions, not your real finances.
          </p>
          <div className="flex gap-2 shrink-0">
            <Button variant="ghost" size="sm" onClick={() => setActiveView('import')}>Import my CSV</Button>
            <Button variant="danger" size="sm" onClick={() => setActiveView('settings')}>Clear demo</Button>
          </div>
        </div>
      )}

      {/* Month selector */}
      <div className="flex items-center gap-3 flex-wrap">
        <h1 className="font-display font-bold text-xl text-text-primary mr-2">Dashboard</h1>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {monthlyStats.slice(-6).map(m => (
            <button
              key={m.month}
              onClick={() => setSelectedMonth(m.month)}
              className={[
                'px-3 py-1.5 rounded-lg text-xs font-mono whitespace-nowrap transition-colors',
                (selectedMonth ?? monthlyStats[monthlyStats.length - 1]?.month) === m.month
                  ? 'bg-accent-green/20 text-accent-green border border-accent-green/30'
                  : 'bg-surface-2 text-text-secondary border border-border hover:border-border-light',
              ].join(' ')}
            >
              {monthLabel(m.month)}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Monthly Income"
          value={formatCurrency(currentStats?.income ?? 0, settings)}
          icon="💰"
          trend={prevStats ? trendPct(currentStats?.income ?? 0, prevStats.income) : null}
          color="#00e5a0"
          sub={prevStats ? `vs ${formatCurrencyCompact(prevStats.income, settings)} last month` : undefined}
        />
        <StatCard
          label="Monthly Spending"
          value={formatCurrency(currentStats?.spending ?? 0, settings)}
          icon="💸"
          trend={prevStats ? trendPct(currentStats?.spending ?? 0, prevStats.spending) : null}
          color="#ff4d6a"
          sub={`${currentStats?.transactionCount ?? 0} transactions`}
        />
        <StatCard
          label="Net Cash Flow"
          value={`${(currentStats?.netFlow ?? 0) >= 0 ? '+' : ''}${formatCurrency(currentStats?.netFlow ?? 0, settings)}`}
          icon="⚖️"
          color={(currentStats?.netFlow ?? 0) >= 0 ? '#00e5a0' : '#ff4d6a'}
          sub={`Avg: ${formatCurrencyCompact(summary.avgMonthlySaving, settings)}/mo`}
        />
        <StatCard
          label="Savings Rate"
          value={`${currentStats?.savingsRate ?? 0}%`}
          icon="🎯"
          color="#4d9fff"
          sub={`Recurring: ${formatCurrencyCompact(summary.recurringTotal, settings)}/mo`}
        />
      </div>

      {/* Main charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Trend chart */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-text-primary text-sm">Monthly Trends</h2>
            <div className="flex items-center gap-3 text-xs font-body text-text-secondary">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-accent-green inline-block" />Income</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-accent-red inline-block" />Spending</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00e5a0" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#00e5a0" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ff4d6a" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#ff4d6a" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a3448" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#8892a4', fontSize: 11, fontFamily: 'DM Mono' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#8892a4', fontSize: 11, fontFamily: 'DM Mono' }} axisLine={false} tickLine={false} tickFormatter={v => `${sym}${Math.round(v / 1000)}k`} />
              <Tooltip content={<ChartTooltip currencySymbol={sym} />} />
              <Area type="monotone" dataKey="Income" stroke="#00e5a0" strokeWidth={2} fill="url(#incomeGrad)" dot={false} />
              <Area type="monotone" dataKey="Spending" stroke="#ff4d6a" strokeWidth={2} fill="url(#spendGrad)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        {/* Pie chart */}
        <Card>
          <h2 className="font-display font-semibold text-text-primary text-sm mb-4">Spending by Category</h2>
          {categoryBreakdown.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={150}>
                <PieChart>
                  <Pie
                    data={categoryBreakdown.slice(0, 8)}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={2}
                    dataKey="amount"
                    nameKey="categoryName"
                  >
                    {categoryBreakdown.slice(0, 8).map((entry, i) => (
                      <Cell key={i} fill={entry.color} opacity={0.9} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: number) => [`${sym}${val.toFixed(2)}`, '']}
                    contentStyle={{ background: '#1e2535', border: '1px solid #2a3448', borderRadius: 12, fontSize: 12, fontFamily: 'DM Mono' }}
                    itemStyle={{ color: '#e8eaf2' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-1">
                {categoryBreakdown.slice(0, 5).map(cat => (
                  <div key={cat.categoryId} className="flex items-center gap-2 text-xs">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                    <span className="text-text-secondary font-body flex-1 truncate">{cat.icon} {cat.categoryName}</span>
                    <span className="font-mono text-text-primary">{sym}{cat.amount.toFixed(0)}</span>
                    <span className="font-mono text-text-muted">{cat.percentage}%</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-40 text-text-muted text-sm font-body">No spending this month</div>
          )}
        </Card>
      </div>

      {/* Second row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Category bars */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-text-primary text-sm">Category Breakdown</h2>
            <Button variant="ghost" size="sm" onClick={() => setActiveView('categories')}>Manage →</Button>
          </div>
          <div className="space-y-3">
            {categoryBreakdown.slice(0, 7).map(cat => (
              <div key={cat.categoryId}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-body text-text-secondary flex items-center gap-1.5">
                    <span>{cat.icon}</span> {cat.categoryName}
                    {cat.trend !== undefined && (
                      <span className={['text-[10px] font-mono ml-1', cat.trend > 0 ? 'text-accent-red' : 'text-accent-green'].join(' ')}>
                        {cat.trend > 0 ? '↑' : '↓'}{Math.abs(cat.trend)}%
                      </span>
                    )}
                  </span>
                  <div className="flex items-center gap-2">
                    {cat.budget && (
                      <span className={['text-[10px] font-mono', cat.amount > cat.budget ? 'text-accent-red' : 'text-text-muted'].join(' ')}>
                        / {sym}{cat.budget}
                      </span>
                    )}
                    <span className="text-xs font-mono text-text-primary">{sym}{cat.amount.toFixed(0)}</span>
                  </div>
                </div>
                <ProgressBar
                  value={cat.budget ? (cat.amount / cat.budget) * 100 : cat.percentage * 2}
                  color={cat.budget && cat.amount > cat.budget ? '#ff4d6a' : cat.color}
                />
              </div>
            ))}
          </div>
        </Card>

        {/* Recurring */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-text-primary text-sm">Recurring Payments</h2>
            <span className="text-[10px] font-mono text-text-muted">{recurring.length} found</span>
          </div>
          <div className="space-y-2">
            {recurring.slice(0, 8).map((r, i) => (
              <div key={i} className="flex items-center justify-between py-1.5 border-b border-border last:border-0">
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-body text-text-primary truncate">{r.merchant}</p>
                  <p className="text-[10px] font-mono text-text-muted capitalize">{r.frequency}</p>
                </div>
                <div className="text-right shrink-0 ml-2">
                  <p className="text-xs font-mono text-text-primary">{sym}{r.medianAmount.toFixed(2)}</p>
                  <p className="text-[10px] font-mono text-text-muted">{sym}{Math.round(r.annualCost)}/yr</p>
                </div>
              </div>
            ))}
            {recurring.length === 0 && (
              <p className="text-text-muted text-xs text-center py-4 font-body">Need more history to detect recurring payments</p>
            )}
          </div>
        </Card>
      </div>

      {/* Third row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Top merchants */}
        <Card>
          <h2 className="font-display font-semibold text-text-primary text-sm mb-4">Top Merchants</h2>
          <div className="space-y-2">
            {merchantBreakdown.slice(0, 8).map((m, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-text-muted w-4 text-right shrink-0">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-body text-text-primary truncate">{m.merchant}</p>
                    {m.isRecurring && <span className="text-[9px] font-mono text-accent-blue bg-accent-blue/10 px-1 rounded shrink-0">REC</span>}
                  </div>
                  <p className="text-[10px] text-text-muted font-body">{m.transactionCount}× transactions</p>
                </div>
                <span className="text-xs font-mono text-text-primary shrink-0">{sym}{m.amount.toFixed(0)}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Savings opportunities */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-text-primary text-sm">💡 Savings Opportunities</h2>
            <span className="text-[10px] font-mono text-accent-green">
              {sym}{opportunities.reduce((s, o) => s + o.potentialMonthlySaving, 0).toFixed(0)}/mo potential
            </span>
          </div>
          <div className="space-y-3">
            {opportunities.slice(0, 5).map(opp => (
              <div key={opp.id} className="flex items-start gap-3 p-3 bg-surface-2 rounded-xl border border-border">
                <span className="text-lg shrink-0 mt-0.5">
                  {opp.type === 'recurring_cut' ? '✂️' : opp.type === 'category_reduce' ? '📉' : '☕'}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-body text-text-primary font-medium">{opp.title}</p>
                  <p className="text-[11px] font-body text-text-muted mt-0.5 line-clamp-2">{opp.description}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-mono text-accent-green">+{sym}{opp.potentialMonthlySaving.toFixed(0)}/mo</p>
                  <Badge color={opp.difficulty === 'easy' ? '#00e5a0' : opp.difficulty === 'medium' ? '#ffa940' : '#ff4d6a'} variant="outline">
                    {opp.difficulty}
                  </Badge>
                </div>
              </div>
            ))}
            {opportunities.length === 0 && (
              <p className="text-center text-text-muted text-sm py-4 font-body">🎉 No obvious savings opportunities found</p>
            )}
          </div>
        </Card>
      </div>

      {/* Goals preview */}
      {goals.length > 0 && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-text-primary text-sm">Savings Goals</h2>
            <Button variant="ghost" size="sm" onClick={() => setActiveView('goals')}>View All →</Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {goals.map(goal => {
              const pct = Math.min(100, (goal.currentAmount / goal.targetAmount) * 100)
              return (
                <div key={goal.id} className="bg-surface-2 rounded-xl p-3 border border-border">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">{goal.icon}</span>
                    <div>
                      <p className="text-xs font-body text-text-primary font-medium">{goal.name}</p>
                      <p className="text-[10px] font-mono text-text-muted">{sym}{goal.currentAmount.toLocaleString()} / {sym}{goal.targetAmount.toLocaleString()}</p>
                    </div>
                  </div>
                  <ProgressBar value={pct} color={goal.color} />
                  <p className="text-[10px] font-mono text-text-muted mt-1.5">{pct.toFixed(1)}% complete</p>
                </div>
              )
            })}
          </div>
        </Card>
      )}
    </div>
  )
}
