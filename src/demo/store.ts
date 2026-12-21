import { ApiError, newKey, type EventItem, type Money, type Seat, type Values, type Order, type Ticket, type Hold } from '../shared/api'

type Venue = EventItem['venue']
export type StoredHold = Hold & { id: number; seatId: number; status: string }
export type Payment = { id: string; orderId: number; amount: Money; status: string; createdAt: string }
export type Refund = { id: string; paymentId: string; status: string }
export type Scan = { id: number; ticketId: string; eventId: number; seat?: { id: number; label: string }; gate: string | null; scannedAt: string }
export type State = {
  venues: Venue[]; events: EventItem[]; seats: Seat[]; holds: StoredHold[]; orders: Order[]
  payments: Payment[]; refunds: Refund[]; tickets: Ticket[]; scans: Scan[]
}
const storageKey = 'oneticket-demo-v1'
function seed(): State {
  const venues: Venue[] = [
    { id: 101, name: 'Teatro Regio', city: 'Torino', country: 'IT', timeZone: 'Europe/Rome' },
    { id: 102, name: 'Alcatraz', city: 'Milano', country: 'IT', timeZone: 'Europe/Rome' },
    { id: 103, name: 'Auditorium Parco', city: 'Roma', country: 'IT', timeZone: 'Europe/Rome' },
  ]
  const start = (days: number) => new Date(Date.now() + days * 86400000).toISOString()
  const events: EventItem[] = [
    { id: 1001, title: 'Moonlight Orchestra', genre: 'Classical', startsAt: start(25), salesOpenAt: start(-5), venue: venues[0] },
    { id: 1002, title: 'Electric Lines Live', genre: 'Electronic', startsAt: start(37), salesOpenAt: start(-5), venue: venues[1] },
    { id: 1003, title: 'Jazz After Hours', genre: 'Jazz', startsAt: start(49), salesOpenAt: start(-5), venue: venues[2] },
  ]
  let id = 1
  const seats = events.flatMap(e => ['A', 'B', 'C', 'D', 'E', 'F'].flatMap(row => Array.from({ length: 10 }, (_, n): Seat => ({
    id: id++, eventId: e.id, label: row + (n + 1), sector: row <= 'B' ? 'Premium' : 'Standard',
    state: (n === 3 && row === 'C') || (n === 7 && row === 'D') ? 'SOLD' : 'FREE',
    price: { amount: row <= 'B' ? '65.00' : '39.00', currency: 'EUR' },
  }))))
  return { venues, events, seats, holds: [], orders: [], payments: [], refunds: [], tickets: [], scans: [] }
}
let state: State | undefined
export function current(): State {
  if (!state) {
    try { const saved = localStorage.getItem(storageKey); state = saved ? JSON.parse(saved) as State : seed() }
    catch { state = seed() }
  }
  for (const hold of state.holds) {
    if (hold.status === 'ACTIVE' && Date.parse(hold.expiresAt) <= Date.now()) {
      hold.status = 'EXPIRED'
      const seat = state.seats.find(s => s.id === hold.seatId)
      if (seat?.state === 'HELD') seat.state = 'FREE'
    }
  }
  return state
}
export function save() { try { localStorage.setItem(storageKey, JSON.stringify(state)) } catch { /* Storage may be unavailable. */ } }
export function resetDemo() { state = seed(); save() }
export const fail = (status: number, message: string): never => { throw new ApiError(message, status) }
export function find<T>(items: T[], predicate: (item: T) => boolean): T {
  return items.find(predicate) ?? fail(404, 'The requested resource was not found.')
}
export function next(items: { id: number }[]) { return Math.max(0, ...items.map(i => i.id)) + 1 }
export function page<T>(items: T[], v: Values) {
  const limit = Math.max(1, Math.min(200, Number(v.limit) || 50))
  const offset = Math.max(0, Number(v.cursor) || 0)
  return { items: items.slice(offset, offset + limit), nextCursor: offset + limit < items.length ? String(offset + limit) : null, limit }
}
export function settleDemoOrder(id: number) {
  const s = current()
  const order = find(s.orders, o => o.id === id)
  if (order.status !== 'PENDING') return
  order.status = 'PAID'
  const payment = find(s.payments, p => p.id === order.paymentId)
  payment.status = 'SUCCEEDED'
  for (const hold of s.holds.filter(h => order.holdIds?.includes(h.id))) {
    hold.status = 'CONFIRMED'
    const seat = find(s.seats, x => x.id === hold.seatId)
    seat.state = 'SOLD'
    s.tickets.push({ id: newKey(), orderId: order.id, eventId: order.eventId, seatId: seat.id, seat: { id: seat.id, label: seat.label }, status: 'VALID', documentReady: true, issuedAt: new Date().toISOString() })
  }
  save()
}
