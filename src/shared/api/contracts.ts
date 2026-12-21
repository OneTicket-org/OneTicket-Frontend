export type Schema = {
  type?: string
  description?: string
  properties?: Record<string, Schema>
  required?: string[]
  items?: Schema
  enum?: (string | number)[]
  format?: string
  minimum?: number
  maximum?: number
  minLength?: number
  maxLength?: number
  minItems?: number
  pattern?: string
  nullable?: boolean
}
export type Parameter = { name: string; in: 'path' | 'query' | 'header'; required: boolean; schema: Schema; description: string }
export type Operation = {
  id: string; service: string; method: string; path: string; summary: string
  description: string; params: Parameter[]; contentType: string | null
  schema: Schema | null; internal: boolean
}
export type EventItem = {
  id: number; title: string; genre: string; startsAt: string; salesOpenAt: string
  venue: { id: number; name: string; city: string; country: string; timeZone: string }
}
export type Seat = { id: number; eventId: number; label: string; sector: string; state: string; price: Money; etag?: string }
export type Money = { amount: string; currency: string }
export type Page<T> = { items: T[]; nextCursor: string | null; limit: number }
export type Hold = { id?: number; holdId?: number; eventId: number; seatId?: number; seat?: { id: number; label: string }; expiresAt: string; status?: string }
export type Order = { id: number; eventId: number; status: string; total: Money; paymentId: string; createdAt: string; holdIds?: number[]; lines?: { holdId: number; seat: { id: number; label: string }; price: Money }[] }
export type Ticket = { id: string; orderId: number; eventId: number; seatId?: number; seat?: { id: number; label: string }; status: string; documentReady?: boolean; issuedAt?: string }
export type Result<T = unknown> = { data: T; status: number; etag: string | null; location: string | null }
export type Values = Record<string, string>

