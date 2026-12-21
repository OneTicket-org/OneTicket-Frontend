import type { Operation, Result, Values } from '../shared/api'
import { fail, find, next, page, type Scan } from './store'
import type { DemoContext } from './context'

export function handleTicketing(op: Operation, v: Values, context: DemoContext): Result | undefined {
  const { s, b, number, event, hold, order, ticket, out } = context
  switch (op.id) {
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
    default: return undefined
  }
}
