import type { AppSettings } from '@/types'

// ─── ID generation ────────────────────────────────────────────────────────────

export function generateId(): string {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`
}

// ─── Transaction dedup hash ───────────────────────────────────────────────────

export function hashTransaction(date: string, description: string, amount: number): string {
  const str = `${date}|${description.toLowerCase().trim()}|${amount.toFixed(2)}`
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash).toString(36)
}

// ─── Currency formatting ──────────────────────────────────────────────────────

export function formatCurrency(amount: number, settings?: Partial<AppSettings>): string {
  const symbol = settings?.currencySymbol ?? '£'
  const abs = Math.abs(amount)
  const formatted = abs >= 1000
    ? abs.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : abs.toFixed(2)
  return `${symbol}${formatted}`
}

export function formatCurrencyCompact(amount: number, settings?: Partial<AppSettings>): string {
  const symbol = settings?.currencySymbol ?? '£'
  const abs = Math.abs(amount)
  if (abs >= 1_000_000) return `${symbol}${(abs / 1_000_000).toFixed(1)}M`
  if (abs >= 1_000) return `${symbol}${(abs / 1_000).toFixed(1)}k`
  return `${symbol}${abs.toFixed(0)}`
}

// ─── Date utilities ───────────────────────────────────────────────────────────

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7) // YYYY-MM
}

export function monthLabel(key: string): string {
  const [y, m] = key.split('-')
  const date = new Date(parseInt(y), parseInt(m) - 1, 1)
  return date.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' })
}

export function monthLabelFull(key: string): string {
  const [y, m] = key.split('-')
  const date = new Date(parseInt(y), parseInt(m) - 1, 1)
  return date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
}

// ─── Merchant normalisation ───────────────────────────────────────────────────

const STRIP_PATTERNS = [
  /\*[A-Z0-9]+$/,         // card codes
  /\s+\d{4,}$/,           // trailing numbers
  /#\d+/g,                // hash references
  /\s+(ltd|plc|inc|llc|gmbh|limited|uk|gb)\.?$/i,
  /\s+payments?$/i,
  /\s+(online|internet|contactless|tap|self.?checkout)$/i,
  /[^\w\s&'.\-]/g,        // non-word chars except common ones
]

export function normaliseMerchant(raw: string): string {
  let s = raw.trim()
  for (const p of STRIP_PATTERNS) s = s.replace(p, '')
  return s.trim().replace(/\s+/g, ' ')
    .split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ')
    .trim()
}

// ─── Percentage ───────────────────────────────────────────────────────────────

export function pct(value: number, total: number): number {
  if (total === 0) return 0
  return Math.round((value / total) * 1000) / 10
}

// ─── Trend ───────────────────────────────────────────────────────────────────

export function trendPct(current: number, previous: number): number | null {
  if (previous === 0) return null
  return Math.round(((current - previous) / Math.abs(previous)) * 1000) / 10
}

// ─── Clamp ────────────────────────────────────────────────────────────────────

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v))
}

// ─── Deep clone ───────────────────────────────────────────────────────────────

export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj))
}

// ─── Colour manipulation ──────────────────────────────────────────────────────

export function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

// ─── Array helpers ────────────────────────────────────────────────────────────

export function groupBy<T>(arr: T[], key: (item: T) => string): Record<string, T[]> {
  return arr.reduce((acc, item) => {
    const k = key(item)
    if (!acc[k]) acc[k] = []
    acc[k].push(item)
    return acc
  }, {} as Record<string, T[]>)
}

export function sumBy<T>(arr: T[], key: (item: T) => number): number {
  return arr.reduce((sum, item) => sum + key(item), 0)
}

export function sortByDesc<T>(arr: T[], key: (item: T) => number): T[] {
  return [...arr].sort((a, b) => key(b) - key(a))
}

// ─── CSV safe string ─────────────────────────────────────────────────────────

export function csvEscape(val: string | number): string {
  const s = String(val)
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}
