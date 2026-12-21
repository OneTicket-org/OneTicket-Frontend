import { ApiError, newKey, type EventItem, type Money, type Operation, type Result, type Seat, type Values, type Order, type Ticket, type Hold } from './api'

type Venue = EventItem['venue']
type StoredHold = Hold & { id: number; seatId: number; status: string }
type Payment = { id: string; orderId: number; amount: Money; status: string; createdAt: string }
type Refund = { id: string; paymentId: string; status: string }
type Scan = { id: number; ticketId: string; eventId: number; seat?: { id: number; label: string }; gate: string | null; scannedAt: string }
type State = {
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
function current(): State {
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
function save() { try { localStorage.setItem(storageKey, JSON.stringify(state)) } catch { /* Storage may be unavailable. */ } }
export function resetDemo() { state = seed(); save() }
const fail = (status: number, message: string): never => { throw new ApiError(message, status) }
function find<T>(items: T[], predicate: (item: T) => boolean): T {
  return items.find(predicate) ?? fail(404, 'The requested resource was not found.')
}
function next(items: { id: number }[]) { return Math.max(0, ...items.map(i => i.id)) + 1 }
function page<T>(items: T[], v: Values) {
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
export async function mockCall(op: Operation, v: Values, body: unknown): Promise<Result> {
  await new Promise(resolve => setTimeout(resolve, 120))
  const s = current()
  const b = (body || {}) as Record<string, unknown>
  const number = (key: string) => Number(v[key])
  const event = () => find(s.events, e => e.id === number('eventId'))
  const hold = () => find(s.holds, h => h.id === number('holdId'))
  const order = () => find(s.orders, o => o.id === number('orderId'))
  const ticket = () => find(s.tickets, t => t.id === v.ticketId)
  const out = (data: unknown, status = 200): Result => {
    save()
    return { data: structuredClone(data), status, etag: '"demo-v1"', location: null }
  }
  switch (op.id) {
    case 'listEvents': {
      let items = s.events.filter(e => (!v.title || e.title.toLowerCase().includes(v.title.toLowerCase())) &&
        (!v.genre || e.genre.toLowerCase().includes(v.genre.toLowerCase())) && (!v.city || e.venue.city.toLowerCase().includes(v.city.toLowerCase())) &&
        (!v.country || e.venue.country === v.country.toUpperCase()) && (!v.venueId || e.venue.id === number('venueId')) &&
        (!v.fromDate || Date.parse(e.startsAt) >= Date.parse(v.fromDate)) && (!v.toDate || Date.parse(e.startsAt) <= Date.parse(v.toDate)))
      if (v.sort?.includes('title')) items = [...items].sort((a, b) => a.title.localeCompare(b.title))
      return out(page(items, v))
    }
    case 'getEvent': return out(event())
    case 'listVenues': return out(page(s.venues.filter(x => (!v.city || x.city.toLowerCase().includes(v.city.toLowerCase())) && (!v.country || x.country === v.country.toUpperCase())), v))
    case 'getVenue': return out(find(s.venues, x => x.id === number('venueId')))
    case 'createVenue': {
      const venue = { id: next(s.venues), name: String(b.name), city: String(b.city), country: String(b.country), timeZone: String(b.timeZone) }
      s.venues.push(venue); return out(venue, 201)
    }
    case 'createEvent': case 'replaceEvent': case 'updateEvent': {
      const old = op.id === 'createEvent' ? undefined : event()
      const venue = b.venueId ? find(s.venues, x => x.id === Number(b.venueId)) : old?.venue
      if (!venue) return fail(400, 'A valid venue is required.')
      const item = { ...old, ...b, id: old?.id || next(s.events), venue } as EventItem
      if (!item.title || !item.genre || !Number.isFinite(Date.parse(item.startsAt)) || Date.parse(item.salesOpenAt) >= Date.parse(item.startsAt)) return fail(400, 'Check the event details and dates.')
      if (old) Object.assign(old, item)
      else s.events.push(item)
      return out(item, old ? 200 : 201)
    }
    case 'deleteEvent': s.events = s.events.filter(e => e.id !== event().id); return out(null, 204)
    case 'listEventSeats': event(); return out(page(s.seats.filter(x => x.eventId === number('eventId')), v))
    case 'getEventSeat': return out(find(s.seats, x => x.eventId === number('eventId') && x.id === number('seatId')))
    case 'placeHold': {
      event()
      const seat = find(s.seats, x => x.eventId === number('eventId') && x.id === Number(b.seatId))
      if (seat.state !== 'FREE') return fail(409, 'This seat is no longer available.')
      const h: StoredHold = { id: next(s.holds), eventId: seat.eventId, seatId: seat.id, seat: { id: seat.id, label: seat.label }, status: 'ACTIVE', expiresAt: new Date(Date.now() + 10 * 60000).toISOString() }
      seat.state = 'HELD'; s.holds.push(h); return out(h, 201)
    }
    case 'getHold': return out(hold())
    case 'extendHold': {
      const h = hold()
      if (h.status !== 'ACTIVE' || !(Date.parse(String(b.expiresAt)) > Date.parse(h.expiresAt))) return fail(409, 'This hold cannot be extended.')
      h.expiresAt = String(b.expiresAt); return out(h)
    }
    case 'releaseHold': {
      const h = hold()
      if (h.status !== 'ACTIVE') return fail(409, 'This hold is no longer active.')
      h.status = 'RELEASED'; find(s.seats, x => x.id === h.seatId).state = 'FREE'; return out(null, 204)
    }
    case 'createOrder': {
      const ids = Array.isArray(b.holdIds) ? b.holdIds.map(Number) : []
      if (!ids.length || new Set(ids).size !== ids.length) return fail(400, 'Provide unique hold IDs.')
      const holds = ids.map(id => find(s.holds, h => h.id === id))
      if (holds.some(h => h.status !== 'ACTIVE' || h.eventId !== holds[0].eventId)) return fail(409, 'Holds must be active and belong to the same event.')
      const amount = holds.reduce((sum, h) => sum + Number(find(s.seats, x => x.id === h.seatId).price.amount), 0)
      const id = next(s.orders), paymentId = 'pay_' + newKey().replaceAll('-', '').slice(0, 20).toUpperCase()
      const total = { amount: amount.toFixed(2), currency: 'EUR' }
      const lines = holds.map(h => {
        const seat = find(s.seats, x => x.id === h.seatId)
        return { holdId: h.id, seat: { id: seat.id, label: seat.label }, price: seat.price }
      })
      const o: Order = { id, eventId: holds[0].eventId, status: 'PENDING', total, paymentId, createdAt: new Date().toISOString(), holdIds: ids, lines }
      if (s.orders.some(x => x.status === 'PENDING' && x.holdIds?.some(h => ids.includes(h)))) return fail(409, 'A hold is already part of a pending order.')
      s.orders.push(o); s.payments.push({ id: paymentId, orderId: id, amount: total, status: 'PENDING', createdAt: o.createdAt })
      return out(o, 201)
    }
    case 'listOrders': return out(page(s.orders.filter(o => (!v.status || o.status === v.status) && (!v.eventId || o.eventId === number('eventId'))), v))
    case 'getOrder': return out(order())
    case 'cancelOrder': {
      const o = order()
      if (o.status !== 'PENDING') return fail(409, 'Only pending orders can be cancelled in this demo.')
      o.status = 'CANCELLED'
      for (const h of s.holds.filter(x => o.holdIds?.includes(x.id))) {
        h.status = 'RELEASED'; find(s.seats, x => x.id === h.seatId).state = 'FREE'
      }
      return out(o)
    }
    case 'createPayment': {
      const id = 'pay_' + newKey().replaceAll('-', '').slice(0, 20).toUpperCase()
      const payment: Payment = { id, orderId: Number(b.orderId), amount: b.amount as Money, status: 'PENDING', createdAt: new Date().toISOString() }
      s.payments.push(payment); return out(payment, 201)
    }
    case 'getPayment': return out(find(s.payments, p => p.id === v.paymentId))
    case 'requestRefund': {
      const payment = find(s.payments, p => p.id === v.paymentId)
      if (payment.status !== 'SUCCEEDED') return fail(409, 'Only successful payments can be refunded.')
      const refund = { id: 'rfd_' + newKey().replaceAll('-', '').slice(0, 20).toUpperCase(), paymentId: payment.id, status: 'PENDING' }
      s.refunds.push(refund); return out(refund, 201)
    }
    case 'getRefund': return out(find(s.refunds, r => r.id === v.refundId))
    case 'listTickets': return out(page(s.tickets.filter(t => (!v.orderId || t.orderId === number('orderId')) && (!v.eventId || t.eventId === number('eventId'))), v))
    case 'getTicket': return out(ticket())
    case 'scanTicket': {
      const t = ticket()
      if (t.status !== 'VALID' || t.eventId !== Number(b.eventId)) return fail(409, 'This ticket cannot be admitted.')
      t.status = 'SCANNED'
      const scan: Scan = { id: next(s.scans), ticketId: t.id, eventId: t.eventId, seat: t.seat, gate: b.gate ? String(b.gate) : null, scannedAt: new Date().toISOString() }
      s.scans.push(scan); return out(scan, 201)
    }
    case 'getTicketScan': return out(find(s.scans, x => x.ticketId === v.ticketId && x.id === number('scanId')))
    default: return fail(501, 'This operation is not available in the demo.')
  }
}
