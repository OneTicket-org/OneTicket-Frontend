import { newKey, type Operation, type Result, type Values, type Order } from '../shared/api'
import { fail, find, next, page, type StoredHold } from './store'
import type { DemoContext } from './context'

export function handleInventory(op: Operation, v: Values, context: DemoContext): Result | undefined {
  const { s, b, number, event, hold, order, ticket, out } = context
  switch (op.id) {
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
    default: return undefined
  }
}
