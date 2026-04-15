import React, { type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes } from 'react'

function cn(...args: (string | undefined | null | boolean)[]): string {
  return args.filter(Boolean).join(' ')
}

// ─── Card ─────────────────────────────────────────────────────────────────────

interface CardProps {
  children: ReactNode
  className?: string
  glow?: boolean
  onClick?: () => void
}
export function Card({ children, className, glow, onClick }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'bg-surface-1 border border-border rounded-xl p-4',
        glow && 'shadow-[0_0_30px_rgba(0,229,160,0.06)]',
        onClick && 'cursor-pointer hover:border-border-light transition-colors',
        className
      )}
    >
      {children}
    </div>
  )
}

// ─── StatCard ─────────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string
  value: string
  sub?: string
  trend?: number | null
  icon?: string
  color?: string
  className?: string
}
export function StatCard({ label, value, sub, trend, icon, color = '#00e5a0', className }: StatCardProps) {
  return (
    <Card className={cn('animate-slide-up', className)}>
      <div className="flex items-start justify-between mb-3">
        <span className="text-text-secondary text-xs font-body uppercase tracking-wider">{label}</span>
        {icon && (
          <span className="text-lg opacity-70">{icon}</span>
        )}
      </div>
      <div className="flex items-end gap-2">
        <span className="font-display text-2xl font-bold text-text-primary" style={{ color: color === '#00e5a0' ? undefined : color }}>
          {value}
        </span>
        {trend !== null && trend !== undefined && (
          <span className={cn(
            'text-xs font-mono mb-1',
            trend > 0 ? 'text-accent-green' : 'text-accent-red'
          )}>
            {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </span>
        )}
      </div>
      {sub && <p className="text-text-secondary text-xs mt-1 font-body">{sub}</p>}
    </Card>
  )
}

// ─── Button ───────────────────────────────────────────────────────────────────

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  children: ReactNode
}
export function Button({ variant = 'secondary', size = 'md', className, children, ...props }: ButtonProps) {
  const base = 'inline-flex items-center gap-2 font-body font-medium rounded-lg transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed'
  const variants = {
    primary: 'bg-accent-green text-surface hover:bg-accent-green-dim',
    secondary: 'bg-surface-2 border border-border text-text-primary hover:border-border-light hover:bg-surface-3',
    ghost: 'text-text-secondary hover:text-text-primary hover:bg-surface-2',
    danger: 'bg-accent-red/10 border border-accent-red/30 text-accent-red hover:bg-accent-red/20',
  }
  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  }
  return (
    <button className={cn(base, variants[variant], sizes[size], className)} {...props}>
      {children}
    </button>
  )
}

// ─── Input ────────────────────────────────────────────────────────────────────

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}
export function Input({ label, error, className, ...props }: InputProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="text-xs text-text-secondary font-body uppercase tracking-wider">{label}</label>}
      <input
        className={cn(
          'bg-surface-2 border border-border rounded-lg px-3 py-2 text-sm text-text-primary font-body',
          'placeholder:text-text-muted',
          'focus:outline-none focus:border-accent-green/50 focus:ring-1 focus:ring-accent-green/20',
          'transition-colors',
          error && 'border-accent-red/50',
          className
        )}
        {...props}
      />
      {error && <span className="text-xs text-accent-red">{error}</span>}
    </div>
  )
}

// ─── Select ───────────────────────────────────────────────────────────────────

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  options: { value: string; label: string }[]
}
export function Select({ label, options, className, ...props }: SelectProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="text-xs text-text-secondary font-body uppercase tracking-wider">{label}</label>}
      <select
        className={cn(
          'bg-surface-2 border border-border rounded-lg px-3 py-2 text-sm text-text-primary font-body',
          'focus:outline-none focus:border-accent-green/50',
          'transition-colors appearance-none',
          className
        )}
        {...props}
      >
        {options.map(o => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  )
}

// ─── Badge ────────────────────────────────────────────────────────────────────

interface BadgeProps {
  children: ReactNode
  color?: string
  variant?: 'solid' | 'outline'
}
export function Badge({ children, color = '#4d9fff', variant = 'outline' }: BadgeProps) {
  const style = variant === 'solid'
    ? { backgroundColor: color, color: '#0f1117' }
    : { borderColor: color + '40', color, backgroundColor: color + '18' }
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-mono border"
      style={style}
    >
      {children}
    </span>
  )
}

// ─── Progress bar ─────────────────────────────────────────────────────────────

interface ProgressBarProps {
  value: number  // 0-100
  color?: string
  height?: number
  animated?: boolean
}
export function ProgressBar({ value, color = '#00e5a0', height = 6, animated = false }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value))
  return (
    <div className="w-full bg-surface-3 rounded-full overflow-hidden" style={{ height }}>
      <div
        className={cn('h-full rounded-full transition-all duration-700', animated && 'animate-pulse-green')}
        style={{ width: `${clamped}%`, backgroundColor: color }}
      />
    </div>
  )
}

// ─── Empty state ──────────────────────────────────────────────────────────────

interface EmptyStateProps {
  icon?: string
  title: string
  description?: string
  action?: ReactNode
}
export function EmptyState({ icon = '📭', title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-4">
      <span className="text-5xl mb-4 opacity-60">{icon}</span>
      <h3 className="font-display font-semibold text-text-primary mb-2">{title}</h3>
      {description && <p className="text-text-secondary text-sm mb-4 max-w-sm font-body">{description}</p>}
      {action}
    </div>
  )
}

// ─── Modal ────────────────────────────────────────────────────────────────────

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  children: ReactNode
  width?: string
}
export function Modal({ isOpen, onClose, title, children, width = 'max-w-lg' }: ModalProps) {
  if (!isOpen) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className={cn('relative w-full bg-surface-1 border border-border rounded-2xl shadow-2xl animate-slide-up', width)}>
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h2 className="font-display font-semibold text-text-primary">{title}</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary transition-colors p-1">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

// ─── Toggle ───────────────────────────────────────────────────────────────────

interface ToggleProps {
  checked: boolean
  onChange: (v: boolean) => void
  label?: string
}
export function Toggle({ checked, onChange, label }: ToggleProps) {
  return (
    <label className="flex items-center gap-3 cursor-pointer">
      <div
        onClick={() => onChange(!checked)}
        className={cn(
          'relative w-10 h-5 rounded-full transition-colors duration-200',
          checked ? 'bg-accent-green' : 'bg-surface-3 border border-border'
        )}
      >
        <div className={cn(
          'absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200',
          checked && 'translate-x-5'
        )} />
      </div>
      {label && <span className="text-sm text-text-secondary font-body">{label}</span>}
    </label>
  )
}

// ─── Tooltip ──────────────────────────────────────────────────────────────────

interface TooltipProps {
  content: string
  children: ReactNode
}
export function Tooltip({ content, children }: TooltipProps) {
  return (
    <div className="relative group">
      {children}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-surface-3 border border-border text-xs text-text-secondary rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 font-body">
        {content}
      </div>
    </div>
  )
}
