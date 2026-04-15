import Papa from 'papaparse'
import type { CsvColumnMapping, CsvColumnType } from '@/types'

export interface ParsedCsv {
  headers: string[]
  rows: string[][]
  sampleRows: string[][]
}

// ─── Parse a File into raw rows ───────────────────────────────────────────────

export async function parseCsvFile(file: File): Promise<ParsedCsv> {
  return new Promise((resolve, reject) => {
    Papa.parse<string[]>(file, {
      skipEmptyLines: true,
      complete: (results) => {
        const raw = results.data as string[][]
        if (raw.length < 2) {
          reject(new Error('CSV appears to be empty or has no data rows'))
          return
        }
        const headers = raw[0].map(h => h.trim())
        const rows = raw.slice(1)
        resolve({
          headers,
          rows,
          sampleRows: rows.slice(0, 5),
        })
      },
      error: (err) => reject(new Error(err.message)),
    })
  })
}

// ─── Auto-detect column roles ─────────────────────────────────────────────────

const DATE_PATTERNS = /date|time|posted|transaction.?date|trans.*date|value.?date|settled/i
const DESC_PATTERNS = /description|desc|detail|memo|narrative|particulars|reference|name|payee|merchant|note/i
const AMOUNT_PATTERNS = /^amount$|^total$|^value$|^sum$|transaction.?amount/i
const DEBIT_PATTERNS = /debit|withdrawal|out|money.?out|spent|charge|dr/i
const CREDIT_PATTERNS = /credit|deposit|in|money.?in|received|payment|cr/i
const BALANCE_PATTERNS = /balance|running.?balance|closing/i
const MERCHANT_PATTERNS = /merchant|vendor|shop|store|payee|counterparty/i

export function autoDetectColumns(headers: string[]): CsvColumnMapping[] {
  const used = new Set<CsvColumnType>()

  return headers.map((header) => {
    const h = header.toLowerCase().trim()

    if (!used.has('date') && DATE_PATTERNS.test(h)) {
      used.add('date')
      return { csvHeader: header, mappedTo: 'date' as CsvColumnType }
    }
    if (!used.has('merchant') && MERCHANT_PATTERNS.test(h)) {
      used.add('merchant')
      return { csvHeader: header, mappedTo: 'merchant' as CsvColumnType }
    }
    if (!used.has('description') && DESC_PATTERNS.test(h)) {
      used.add('description')
      return { csvHeader: header, mappedTo: 'description' as CsvColumnType }
    }
    if (!used.has('debit_amount') && DEBIT_PATTERNS.test(h)) {
      used.add('debit_amount')
      return { csvHeader: header, mappedTo: 'debit_amount' as CsvColumnType }
    }
    if (!used.has('credit_amount') && CREDIT_PATTERNS.test(h)) {
      used.add('credit_amount')
      return { csvHeader: header, mappedTo: 'credit_amount' as CsvColumnType }
    }
    if (!used.has('amount') && AMOUNT_PATTERNS.test(h)) {
      used.add('amount')
      return { csvHeader: header, mappedTo: 'amount' as CsvColumnType }
    }
    if (!used.has('balance') && BALANCE_PATTERNS.test(h)) {
      used.add('balance')
      return { csvHeader: header, mappedTo: 'balance' as CsvColumnType }
    }

    return { csvHeader: header, mappedTo: 'ignore' as CsvColumnType }
  })
}

// ─── Date format detection ────────────────────────────────────────────────────

const DATE_FORMATS: Array<{ format: string, regex: RegExp }> = [
  { format: 'yyyy-MM-dd', regex: /^\d{4}-\d{2}-\d{2}$/ },
  { format: 'dd/MM/yyyy', regex: /^\d{2}\/\d{2}\/\d{4}$/ },
  { format: 'MM/dd/yyyy', regex: /^\d{2}\/\d{2}\/\d{4}$/ },
  { format: 'dd-MM-yyyy', regex: /^\d{2}-\d{2}-\d{4}$/ },
  { format: 'dd MMM yyyy', regex: /^\d{2}\s[A-Za-z]{3}\s\d{4}$/ },
  { format: 'MMM dd yyyy', regex: /^[A-Za-z]{3}\s\d{2}\s\d{4}$/ },
  { format: 'yyyyMMdd', regex: /^\d{8}$/ },
  { format: 'd/M/yyyy', regex: /^\d{1,2}\/\d{1,2}\/\d{4}$/ },
  { format: 'dd.MM.yyyy', regex: /^\d{2}\.\d{2}\.\d{4}$/ },
]

export function detectDateFormat(samples: string[]): string {
  const clean = samples.filter(Boolean).map(s => s.trim())
  for (const { format, regex } of DATE_FORMATS) {
    if (clean.every(s => regex.test(s))) return format
  }
  return 'yyyy-MM-dd'
}

// ─── Parse a single date string ───────────────────────────────────────────────

export function parseDate(raw: string, format: string): string | null {
  const s = raw.trim()
  if (!s) return null
  try {
    // Handle ISO already
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
      const d = new Date(s)
      if (!isNaN(d.getTime())) return s.slice(0, 10)
    }

    // Map format tokens to extraction logic
    if (format === 'dd/MM/yyyy' || format === 'd/M/yyyy') {
      const parts = s.split('/')
      if (parts.length < 3) return null
      const [d, m, y] = parts
      return `${y.padStart(4,'0')}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`
    }
    if (format === 'MM/dd/yyyy') {
      const parts = s.split('/')
      if (parts.length < 3) return null
      const [m, d, y] = parts
      return `${y.padStart(4,'0')}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`
    }
    if (format === 'dd-MM-yyyy') {
      const parts = s.split('-')
      if (parts.length < 3) return null
      const [d, m, y] = parts
      return `${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`
    }
    if (format === 'dd.MM.yyyy') {
      const parts = s.split('.')
      if (parts.length < 3) return null
      const [d, m, y] = parts
      return `${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`
    }
    if (format === 'yyyyMMdd') {
      return `${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6,8)}`
    }
    if (format === 'dd MMM yyyy' || format === 'MMM dd yyyy') {
      const d = new Date(s)
      if (!isNaN(d.getTime())) {
        return d.toISOString().slice(0, 10)
      }
    }

    // Fallback
    const d = new Date(s)
    if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10)
    return null
  } catch {
    return null
  }
}

// ─── Parse amount string ──────────────────────────────────────────────────────

export function parseAmount(raw: string): number | null {
  if (!raw || raw.trim() === '' || raw.trim() === '-') return null
  // Remove currency symbols, spaces, parentheses for negatives
  let s = raw.trim()
  const negative = s.startsWith('(') && s.endsWith(')') || s.startsWith('-')
  s = s.replace(/[^0-9.,]/g, '')
  if (!s) return null

  // Handle European format (1.234,56) vs US/UK (1,234.56)
  if (s.includes(',') && s.includes('.')) {
    const lastComma = s.lastIndexOf(',')
    const lastDot = s.lastIndexOf('.')
    if (lastComma > lastDot) {
      // European: 1.234,56
      s = s.replace(/\./g, '').replace(',', '.')
    } else {
      // US/UK: 1,234.56
      s = s.replace(/,/g, '')
    }
  } else if (s.includes(',')) {
    // Could be 1,234 or 1,23 (European decimal)
    const parts = s.split(',')
    if (parts.length === 2 && parts[1].length <= 2) {
      s = s.replace(',', '.')
    } else {
      s = s.replace(/,/g, '')
    }
  }

  const n = parseFloat(s)
  if (isNaN(n)) return null
  return negative ? -n : n
}
