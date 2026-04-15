import type { Transaction, CsvColumnMapping, CsvImportSession } from '@/types'
import { parseDate, parseAmount } from './parser'
import { normaliseMerchant, generateId, hashTransaction } from '@/lib/utils'

export interface BuildResult {
  transactions: Transaction[]
  errors: string[]
  skipped: number
}

export function buildTransactions(
  rows: string[][],
  headers: string[],
  session: CsvImportSession,
  existingHashes: Set<string>,
): BuildResult {
  const errors: string[] = []
  const transactions: Transaction[] = []
  let skipped = 0

  // Build column index map
  const colIndex: Record<string, number> = {}
  session.columnMappings.forEach(({ csvHeader, mappedTo }) => {
    const idx = headers.indexOf(csvHeader)
    if (idx !== -1) colIndex[mappedTo] = idx
  })

  const get = (row: string[], key: string): string => {
    const idx = colIndex[key]
    return idx !== undefined ? (row[idx] ?? '').trim() : ''
  }

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    if (row.every(c => !c.trim())) continue // skip blank rows

    // --- Date ---
    const rawDate = get(row, 'date')
    const parsedDate = rawDate ? parseDate(rawDate, session.dateFormat) : null
    if (!parsedDate) {
      errors.push(`Row ${i + 2}: could not parse date "${rawDate}"`)
      skipped++
      continue
    }

    // --- Description ---
    const description = get(row, 'description') || get(row, 'merchant') || 'Unknown'

    // --- Merchant ---
    const merchantRaw = get(row, 'merchant') || description
    const merchant = normaliseMerchant(merchantRaw)

    // --- Amount ---
    let amount: number | null = null
    let type: Transaction['type'] = 'debit'

    const rawDebit = get(row, 'debit_amount')
    const rawCredit = get(row, 'credit_amount')
    const rawAmount = get(row, 'amount')

    if (rawDebit || rawCredit) {
      const debitVal = rawDebit ? parseAmount(rawDebit) : null
      const creditVal = rawCredit ? parseAmount(rawCredit) : null

      if (creditVal && Math.abs(creditVal) > 0) {
        amount = Math.abs(creditVal)
        type = 'credit'
      } else if (debitVal && Math.abs(debitVal) > 0) {
        amount = Math.abs(debitVal)
        type = 'debit'
      }
    } else if (rawAmount) {
      const parsed = parseAmount(rawAmount)
      if (parsed !== null) {
        amount = Math.abs(parsed)
        // Determine type from sign
        let isCredit = parsed > 0
        if (session.amountSign === 'inverted') isCredit = !isCredit
        // Heuristic: if sign is 'auto', check description for income keywords
        if (session.amountSign === 'auto') {
          const descLower = description.toLowerCase()
          if (descLower.match(/credit|deposit|salary|payroll|income|refund|received/)) {
            isCredit = parsed > 0
          }
        }
        type = isCredit ? 'credit' : 'debit'
      }
    }

    if (amount === null || isNaN(amount)) {
      errors.push(`Row ${i + 2}: could not parse amount`)
      skipped++
      continue
    }

    if (amount === 0) {
      skipped++
      continue
    }

    // --- Dedup ---
    const hash = hashTransaction(parsedDate, description, amount)
    if (existingHashes.has(hash)) {
      skipped++
      continue
    }
    existingHashes.add(hash)

    transactions.push({
      id: generateId(),
      date: parsedDate,
      description,
      merchant,
      amount,
      type,
      category: 'other', // will be categorised later
      accountId: session.accountId,
      accountName: session.accountName,
      source: session.filename,
      excluded: false,
      tags: [],
      rawDescription: description,
      hash,
    })
  }

  return { transactions, errors, skipped }
}
