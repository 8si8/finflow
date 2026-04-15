import React, { useState, useRef, useCallback } from 'react'
import { useStore } from '@/store'
import { parseCsvFile, autoDetectColumns, detectDateFormat } from '@/lib/csv/parser'
import { buildTransactions, type BuildResult } from '@/lib/csv/builder'
import type { CsvImportSession, CsvColumnType } from '@/types'
import { generateId } from '@/lib/utils'
import { Button, Card, Select, Modal, Badge, Input } from '@/components/shared/ui'

const COLUMN_TYPE_OPTIONS: { value: CsvColumnType; label: string }[] = [
  { value: 'date',          label: '📅 Date' },
  { value: 'description',   label: '📝 Description' },
  { value: 'amount',        label: '💰 Amount (signed)' },
  { value: 'debit_amount',  label: '💸 Debit Amount' },
  { value: 'credit_amount', label: '💚 Credit Amount' },
  { value: 'merchant',      label: '🏪 Merchant' },
  { value: 'balance',       label: '🏦 Balance' },
  { value: 'reference',     label: '🔖 Reference' },
  { value: 'category',      label: '🏷️ Category' },
  { value: 'ignore',        label: '— Ignore' },
]

const DATE_FORMAT_OPTIONS = [
  { value: 'yyyy-MM-dd',  label: 'YYYY-MM-DD (ISO)' },
  { value: 'dd/MM/yyyy',  label: 'DD/MM/YYYY (UK)' },
  { value: 'MM/dd/yyyy',  label: 'MM/DD/YYYY (US)' },
  { value: 'd/M/yyyy',    label: 'D/M/YYYY' },
  { value: 'dd-MM-yyyy',  label: 'DD-MM-YYYY' },
  { value: 'dd.MM.yyyy',  label: 'DD.MM.YYYY' },
  { value: 'dd MMM yyyy', label: 'DD Mon YYYY' },
  { value: 'yyyyMMdd',    label: 'YYYYMMDD' },
]

type ImportStep = 'upload' | 'map' | 'preview' | 'done'

interface SessionCache { rows: string[][]; headers: string[] }

export function ImportFlow() {
  const { transactions, accounts, addAccount, addTransactions, setActiveView } = useStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const rowCacheRef = useRef<Record<string, SessionCache>>({})

  const [step, setStep]                         = useState<ImportStep>('upload')
  const [sessions, setSessions]                 = useState<CsvImportSession[]>([])
  const [activeSessionId, setActiveSessionId]   = useState<string | null>(null)
  const [newAccountName, setNewAccountName]     = useState('')
  const [showNewAccount, setShowNewAccount]     = useState(false)
  const [isDragging, setIsDragging]             = useState(false)
  const [error, setError]                       = useState<string | null>(null)
  const [previewResult, setPreviewResult]       = useState<BuildResult | null>(null)
  const [isProcessing, setIsProcessing]         = useState(false)

  const session = sessions.find(s => s.id === activeSessionId) ?? null

  const handleFiles = useCallback(async (files: FileList) => {
    setError(null)
    const csvFiles = Array.from(files).filter(
      f => f.name.toLowerCase().endsWith('.csv') || f.type === 'text/csv'
    )
    if (!csvFiles.length) { setError('Please upload .csv files only.'); return }

    setIsProcessing(true)
    const newSessions: CsvImportSession[] = []

    for (const file of csvFiles) {
      try {
        const parsed = await parseCsvFile(file)
        const mappings = autoDetectColumns(parsed.headers)
        const dateColIdx = mappings.findIndex(m => m.mappedTo === 'date')
        const dateSamples = dateColIdx >= 0
          ? parsed.sampleRows.map(r => r[dateColIdx] ?? '').filter(Boolean)
          : []
        const id = generateId()
        rowCacheRef.current[id] = { rows: parsed.rows, headers: parsed.headers }
        newSessions.push({
          id,
          filename: file.name,
          accountId: accounts[0]?.id ?? '',
          accountName: accounts[0]?.name ?? 'Default',
          headers: parsed.headers,
          sampleRows: parsed.sampleRows,
          columnMappings: mappings,
          dateFormat: detectDateFormat(dateSamples),
          amountSign: 'auto',
          status: 'mapping',
          parsedCount: parsed.rows.length,
          importedCount: 0,
          duplicateCount: 0,
        })
      } catch (e) {
        setError(`Failed to parse ${file.name}: ${(e as Error).message}`)
      }
    }

    setIsProcessing(false)
    if (newSessions.length) {
      setSessions(prev => [...prev, ...newSessions])
      setActiveSessionId(newSessions[0].id)
      setStep('map')
    }
  }, [accounts])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false)
    handleFiles(e.dataTransfer.files)
  }, [handleFiles])

  const updateMapping = (sessionId: string, header: string, mappedTo: CsvColumnType) =>
    setSessions(prev => prev.map(s => s.id !== sessionId ? s : {
      ...s,
      columnMappings: s.columnMappings.map(m => m.csvHeader === header ? { ...m, mappedTo } : m),
    }))

  const updateSession = (id: string, patch: Partial<CsvImportSession>) =>
    setSessions(prev => prev.map(s => s.id === id ? { ...s, ...patch } : s))

  const handlePreview = () => {
    if (!session) return
    setError(null)
    const cache = rowCacheRef.current[session.id]
    if (!cache) { setError('File data lost — please re-upload.'); return }
    const existingHashes = new Set(transactions.map(t => t.hash))
    setPreviewResult(buildTransactions(cache.rows.slice(0, 20), cache.headers, session, existingHashes))
    setStep('preview')
  }

  const handleConfirmImport = () => {
    if (!session) return
    setIsProcessing(true)
    try {
      const cache = rowCacheRef.current[session.id]
      if (!cache) throw new Error('File data lost — please re-upload.')
      const existingHashes = new Set(transactions.map(t => t.hash))
      const result = buildTransactions(cache.rows, cache.headers, session, existingHashes)
      addTransactions(result.transactions)
      updateSession(session.id, {
        status: 'complete',
        importedCount: result.transactions.length,
        duplicateCount: result.skipped,
      })
      const next = sessions.find(s => s.id !== session.id && s.status === 'mapping')
      if (next) { setActiveSessionId(next.id); setStep('map') }
      else setStep('done')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setIsProcessing(false)
    }
  }

  const addNewAccount = () => {
    if (!newAccountName.trim()) return
    const acc = addAccount({ name: newAccountName.trim(), type: 'checking', currency: 'GBP', color: '#4d9fff' })
    if (activeSessionId) updateSession(activeSessionId, { accountId: acc.id, accountName: acc.name })
    setNewAccountName(''); setShowNewAccount(false)
  }

  // ── UPLOAD ───────────────────────────────────────────────────────────────────
  if (step === 'upload') return (
    <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-bold text-xl text-text-primary">Import Transactions</h1>
        <Button variant="ghost" size="sm" onClick={() => setActiveView('dashboard')}>← Dashboard</Button>
      </div>
      <Card>
        <div
          className={['border-2 border-dashed rounded-xl p-12 text-center transition-all cursor-pointer',
            isDragging ? 'border-accent-green bg-accent-green/5 scale-[1.01]' : 'border-border hover:border-border-light hover:bg-surface-2/30'].join(' ')}
          onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
          onClick={() => fileRef.current?.click()}
        >
          <div className="text-5xl mb-4">{isProcessing ? '⏳' : '📂'}</div>
          <p className="font-display font-semibold text-text-primary mb-2">{isProcessing ? 'Parsing CSV…' : 'Drop CSV files here'}</p>
          <p className="text-text-secondary text-sm font-body mb-4">or click to browse · multiple files supported</p>
          <Button variant="primary" onClick={e => { e.stopPropagation(); fileRef.current?.click() }}>Choose Files</Button>
          <p className="text-text-muted text-xs mt-4 font-body">All processing is done locally. Your data never leaves your device.</p>
        </div>
        <input ref={fileRef} type="file" accept=".csv,text/csv" multiple className="hidden"
          onChange={e => e.target.files && handleFiles(e.target.files)} />
      </Card>
      {error && <div className="bg-accent-red/10 border border-accent-red/30 rounded-xl p-4 text-sm text-accent-red">{error}</div>}
      <Card>
        <h3 className="font-display font-semibold text-text-primary text-sm mb-3">Supported banks</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-text-secondary">
          {['Monzo','Starling','Barclays','HSBC','Lloyds','NatWest','Chase UK','Revolut','Amex','Nationwide','Santander','Any CSV'].map(b => (
            <div key={b} className="flex items-center gap-2"><span className="text-accent-green">✓</span>{b}</div>
          ))}
        </div>
      </Card>
      <Card>
        <h3 className="font-display font-semibold text-text-primary text-sm mb-3">Try with sample data</h3>
        <div className="flex flex-wrap gap-2">
          {[{name:'Monzo-style',file:'sample-monzo.csv'},{name:'UK Bank',file:'sample-bank-uk.csv'},{name:'Credit Card',file:'sample-credit-card.csv'}].map(s => (
            <a key={s.file} href={s.file} download className="text-xs font-mono text-accent-blue bg-accent-blue/10 border border-accent-blue/20 px-3 py-1.5 rounded-lg hover:underline">↓ {s.name}</a>
          ))}
        </div>
      </Card>
    </div>
  )

  // ── MAP ───────────────────────────────────────────────────────────────────────
  if (step === 'map' && session) return (
    <div className="space-y-5 animate-fade-in max-w-3xl mx-auto">
      <div className="flex items-center gap-3 flex-wrap">
        <Button variant="ghost" size="sm" onClick={() => setStep('upload')}>←</Button>
        <h1 className="font-display font-bold text-xl text-text-primary">Map Columns</h1>
        <span className="font-mono text-xs text-text-muted bg-surface-2 border border-border px-2 py-1 rounded-lg">{session.filename} · {session.parsedCount} rows</span>
      </div>
      {sessions.length > 1 && (
        <div className="flex gap-1.5 flex-wrap">
          {sessions.map(s => (
            <button key={s.id} onClick={() => setActiveSessionId(s.id)}
              className={['text-xs font-mono px-3 py-1.5 rounded-lg border transition-colors',
                s.id === activeSessionId ? 'border-accent-green/50 text-accent-green bg-accent-green/10' : 'border-border text-text-secondary'].join(' ')}>
              {s.status === 'complete' ? '✓ ' : ''}{s.filename}
            </button>
          ))}
        </div>
      )}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5 pb-5 border-b border-border">
          <Select label="Account" value={session.accountId}
            options={[...accounts.map(a => ({value:a.id,label:a.name})),{value:'__new__',label:'+ New account…'}]}
            onChange={e => { if (e.target.value==='__new__'){setShowNewAccount(true);return}; const a=accounts.find(x=>x.id===e.target.value); updateSession(session.id,{accountId:e.target.value,accountName:a?.name??''}) }} />
          <Select label="Date format" value={session.dateFormat} options={DATE_FORMAT_OPTIONS}
            onChange={e => updateSession(session.id,{dateFormat:e.target.value})} />
          <Select label="Amount sign" value={session.amountSign}
            options={[{value:'auto',label:'Auto-detect'},{value:'normal',label:'Normal (+ve = in)'},{value:'inverted',label:'Inverted (+ve = out)'}]}
            onChange={e => updateSession(session.id,{amountSign:e.target.value as CsvImportSession['amountSign']})} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border">
                <th className="px-3 py-2 text-left text-text-muted font-normal">CSV Column</th>
                <th className="px-3 py-2 text-left text-text-muted font-normal">Map To</th>
                {session.sampleRows.slice(0,3).map((_,i)=>(
                  <th key={i} className="px-3 py-2 text-left text-text-muted font-normal hidden sm:table-cell">Sample {i+1}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {session.columnMappings.map(({csvHeader,mappedTo}) => {
                const idx = session.headers.indexOf(csvHeader)
                const isKey = !['ignore','balance','reference'].includes(mappedTo)
                return (
                  <tr key={csvHeader} className="border-b border-border/40 hover:bg-surface-2/30">
                    <td className={['px-3 py-2.5 font-mono', isKey?'text-accent-green':'text-text-muted'].join(' ')}>{csvHeader}</td>
                    <td className="px-3 py-2.5">
                      <select className="bg-surface-2 border border-border rounded-lg px-2 py-1.5 text-xs text-text-primary focus:outline-none focus:border-accent-green/50"
                        value={mappedTo} onChange={e => updateMapping(session.id,csvHeader,e.target.value as CsvColumnType)}>
                        {COLUMN_TYPE_OPTIONS.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    </td>
                    {session.sampleRows.slice(0,3).map((row,i)=>(
                      <td key={i} className="px-3 py-2.5 font-mono text-text-muted max-w-[140px] truncate hidden sm:table-cell">{row[idx]??'—'}</td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
      {error && <div className="bg-accent-red/10 border border-accent-red/30 rounded-xl p-3 text-sm text-accent-red">{error}</div>}
      <div className="flex gap-3 justify-between">
        <Button variant="ghost" onClick={() => setStep('upload')}>Cancel</Button>
        <Button variant="primary" onClick={handlePreview}>Preview Import →</Button>
      </div>
      <Modal isOpen={showNewAccount} onClose={() => setShowNewAccount(false)} title="Add Account">
        <div className="space-y-4">
          <Input label="Account name" value={newAccountName} onChange={e=>setNewAccountName(e.target.value)}
            placeholder="e.g. Barclays Current Account" onKeyDown={e=>e.key==='Enter'&&addNewAccount()} />
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setShowNewAccount(false)}>Cancel</Button>
            <Button variant="primary" onClick={addNewAccount} disabled={!newAccountName.trim()}>Add Account</Button>
          </div>
        </div>
      </Modal>
    </div>
  )

  // ── PREVIEW ───────────────────────────────────────────────────────────────────
  if (step === 'preview' && session && previewResult) return (
    <div className="space-y-5 animate-fade-in max-w-3xl mx-auto">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => setStep('map')}>←</Button>
        <h1 className="font-display font-bold text-xl text-text-primary">Preview Import</h1>
        <span className="text-xs font-mono text-text-muted">{session.filename}</span>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Card className="text-center"><p className="text-2xl font-display font-bold text-accent-green">{session.parsedCount}</p><p className="text-xs text-text-muted mt-1">Rows in file</p></Card>
        <Card className="text-center"><p className="text-2xl font-display font-bold text-accent-amber">{previewResult.skipped}</p><p className="text-xs text-text-muted mt-1">Dupes skipped</p></Card>
        <Card className="text-center"><p className="text-2xl font-display font-bold text-accent-red">{previewResult.errors.length}</p><p className="text-xs text-text-muted mt-1">Parse errors</p></Card>
      </div>
      {previewResult.transactions.length > 0 ? (
        <Card className="overflow-hidden p-0">
          <div className="px-4 py-3 border-b border-border bg-surface-2">
            <p className="text-xs text-text-muted">Showing first {previewResult.transactions.length} rows · full import will process all {session.parsedCount}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-border bg-surface-2/50">
                <th className="px-3 py-2 text-left text-text-muted font-normal">Date</th>
                <th className="px-3 py-2 text-left text-text-muted font-normal">Merchant</th>
                <th className="px-3 py-2 text-left text-text-muted font-normal hidden sm:table-cell">Description</th>
                <th className="px-3 py-2 text-left text-text-muted font-normal">Category</th>
                <th className="px-3 py-2 text-right text-text-muted font-normal">Amount</th>
                <th className="px-3 py-2 text-center text-text-muted font-normal">Type</th>
              </tr></thead>
              <tbody>
                {previewResult.transactions.map(tx => (
                  <tr key={tx.id} className="border-b border-border/40">
                    <td className="px-3 py-2 font-mono text-text-muted">{tx.date}</td>
                    <td className="px-3 py-2 text-text-primary max-w-[140px] truncate">{tx.merchant}</td>
                    <td className="px-3 py-2 text-text-muted max-w-[160px] truncate hidden sm:table-cell">{tx.description}</td>
                    <td className="px-3 py-2 text-text-secondary">{tx.category}</td>
                    <td className="px-3 py-2 text-right font-mono">{tx.amount.toFixed(2)}</td>
                    <td className="px-3 py-2 text-center"><Badge color={tx.type==='credit'?'#00e5a0':'#ff4d6a'}>{tx.type}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card><div className="py-8 text-center"><p className="text-4xl mb-3">🤔</p><p className="font-display font-semibold text-text-primary mb-1">No transactions parsed</p><p className="text-text-muted text-sm">Check column mappings — ensure Date and Amount are mapped.</p></div></Card>
      )}
      {previewResult.errors.length > 0 && (
        <Card><p className="text-xs font-mono text-accent-amber mb-2">⚠ {previewResult.errors.length} rows skipped:</p>
          <div className="space-y-1 max-h-28 overflow-y-auto">{previewResult.errors.map((e,i)=><p key={i} className="text-xs font-mono text-text-muted">{e}</p>)}</div>
        </Card>
      )}
      {error && <div className="bg-accent-red/10 border border-accent-red/30 rounded-xl p-3 text-sm text-accent-red">{error}</div>}
      <div className="flex gap-3 justify-between">
        <Button variant="ghost" onClick={() => setStep('map')}>← Back</Button>
        <Button variant="primary" disabled={previewResult.transactions.length===0||isProcessing} onClick={handleConfirmImport}>
          {isProcessing ? 'Importing…' : `Import All ${session.parsedCount} Rows →`}
        </Button>
      </div>
    </div>
  )

  // ── DONE ─────────────────────────────────────────────────────────────────────
  if (step === 'done') {
    const total = sessions.reduce((s,sess)=>s+sess.importedCount,0)
    const dupes = sessions.reduce((s,sess)=>s+sess.duplicateCount,0)
    return (
      <div className="animate-fade-in max-w-md mx-auto text-center py-16 space-y-6">
        <div className="text-6xl">🎉</div>
        <h1 className="font-display font-bold text-2xl text-text-primary">Import Complete!</h1>
        <div className="bg-surface-1 border border-border rounded-2xl p-5 text-left space-y-3">
          {sessions.filter(s=>s.status==='complete').map(s=>(
            <div key={s.id} className="flex items-center justify-between text-sm">
              <span className="text-text-secondary truncate max-w-[180px]">{s.filename}</span>
              <span className="font-mono text-accent-green shrink-0">+{s.importedCount} imported</span>
            </div>
          ))}
          {dupes > 0 && <p className="text-xs text-text-muted border-t border-border pt-2">{dupes} duplicate rows skipped.</p>}
        </div>
        <p className="text-text-secondary"><span className="text-accent-green font-display font-bold text-2xl">{total}</span> transactions added</p>
        <div className="flex gap-3 justify-center">
          <Button variant="secondary" onClick={() => { setStep('upload'); setSessions([]); setPreviewResult(null) }}>Import More</Button>
          <Button variant="primary" onClick={() => setActiveView('dashboard')}>View Dashboard →</Button>
        </div>
      </div>
    )
  }

  return null
}
