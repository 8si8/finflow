import { useStore } from '@/store'
import { storage } from '@/lib/storage'
import { generateDemoData } from '@/data/sampleData'
import { Button } from '@/components/shared/ui'

export function Onboarding() {
  const { loadDemoData } = useStore()

  const handleDemo = () => {
    loadDemoData(generateDemoData())
    // loadDemoData calls storage.setOnboarded() — reload to enter AppShell
    window.location.reload()
  }

  const handleImport = () => {
    storage.setOnboarded()
    // Mark settings as onboarded and reload to enter AppShell
    const settings = storage.getSettings()
    if (settings) {
      storage.saveSettings({ ...settings, completedOnboarding: true })
    } else {
      storage.saveSettings({
        currency: 'GBP',
        currencySymbol: '£',
        dateFormat: 'dd/MM/yyyy',
        weekStartsOn: 1,
        defaultExcludeTransfers: true,
        theme: 'dark',
        completedOnboarding: true,
      })
    }
    window.location.reload()
  }

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-6 bg-grid-pattern bg-grid">
      <div className="max-w-2xl w-full space-y-8 animate-slide-up">

        {/* Logo */}
        <div className="text-center">
          <div className="inline-flex items-center gap-1 mb-6">
            <span className="text-accent-green text-5xl font-display font-bold tracking-tighter">Fin</span>
            <span className="text-text-primary text-5xl font-display font-bold tracking-tighter">Flow</span>
          </div>
          <h1 className="font-display font-bold text-3xl text-text-primary mb-3">
            Your finances, finally clear.
          </h1>
          <p className="text-text-secondary font-body text-lg max-w-md mx-auto leading-relaxed">
            Import your bank CSVs, understand your spending, track savings goals —
            all privately in your browser.
          </p>
        </div>

        {/* Feature grid */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { icon: '🔒', title: '100% Private',     desc: 'All data stays in your browser. Nothing is ever sent to a server.' },
            { icon: '📊', title: 'Smart Analysis',   desc: 'Auto-categorise spending, detect subscriptions, find savings.' },
            { icon: '📁', title: 'Any Bank CSV',     desc: 'Works with Monzo, Starling, Barclays, HSBC, Chase, Revolut & more.' },
            { icon: '🎯', title: 'Goal Tracking',    desc: 'Set savings goals and see exactly if you\'re on track to hit them.' },
          ].map(f => (
            <div key={f.title} className="bg-surface-1 border border-border rounded-xl p-4 hover:border-border-light transition-colors">
              <span className="text-2xl block mb-2">{f.icon}</span>
              <h3 className="font-display font-semibold text-text-primary mb-1 text-sm">{f.title}</h3>
              <p className="text-text-muted text-xs font-body leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button variant="primary" size="lg" onClick={handleImport}>
            Import My CSV →
          </Button>
          <Button variant="secondary" size="lg" onClick={handleDemo}>
            Explore with demo data
          </Button>
        </div>

        <p className="text-center text-text-muted text-xs font-body">
          No signup · No server · Works offline · Open source
        </p>
      </div>
    </div>
  )
}
