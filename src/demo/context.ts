import type { Result, Values } from '../shared/api'
import { current, find, save } from './store'

export function createContext(v: Values, body: unknown) {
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
  return { s, b, number, event, hold, order, ticket, out }
}
export type DemoContext = ReturnType<typeof createContext>
