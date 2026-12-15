import { differenceInCalendarDays, format, isValid, parseISO } from 'date-fns'


export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount)
  } catch {
    return `${currency} ${Math.round(amount)}`
  }
}

export function formatBudget(min: number, max: number, currency: string): string {
  if (!min && !max) return 'No budget set'
  if (!min || min === max) return `Up to ${formatMoney(max || min, currency)}`
  return `${formatMoney(min, currency)} – ${formatMoney(max, currency)}`
}

export function toDate(iso: string | undefined): Date | null {
  if (!iso) return null
  const d = parseISO(iso)
  return isValid(d) ? d : null
}

export function formatDate(iso: string | undefined, pattern = 'EEE, d MMM yyyy'): string {
  const d = toDate(iso)
  return d ? format(d, pattern) : 'Date to be decided'
}

export function daysUntil(iso: string | undefined, now = new Date()): number | null {
  const d = toDate(iso)
  return d ? differenceInCalendarDays(d, now) : null
}

export function relativeDays(iso: string | undefined): string {
  const n = daysUntil(iso)
  if (n === null) return 'No date'
  if (n === 0) return 'Today'
  if (n === 1) return 'Tomorrow'
  if (n === -1) return 'Yesterday'
  return n > 0 ? `In ${n} days` : `${Math.abs(n)} days ago`
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  const first = parts[0][0] ?? ''
  const last = parts.length > 1 ? parts[parts.length - 1][0] ?? '' : ''
  return (first + last).toUpperCase()
}

export function todayISO(offsetDays = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  return format(d, 'yyyy-MM-dd')
}

export function pluralize(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`
}
