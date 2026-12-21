import type { Money } from './contracts'

export function money(value?: Money): string {
  if (!value) return '—'
  try { return new Intl.NumberFormat('en-GB', { style: 'currency', currency: value.currency }).format(Number(value.amount)) }
  catch { return value.amount + ' ' + value.currency }
}
export function dateLabel(value: string, zone?: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  try { return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: zone }).format(date) }
  catch { return date.toLocaleString() }
}
