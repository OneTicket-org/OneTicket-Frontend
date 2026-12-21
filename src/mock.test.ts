import { beforeEach, describe, expect, it } from 'vitest'
import { operationById, type EventItem, type Order, type Page, type Seat, type Ticket, type Hold } from './shared/api'
import { mockCall } from './demo/adapter'
import { resetDemo, settleDemoOrder } from './demo/store'

beforeEach(() => resetDemo())
describe('demo purchase flow', () => {
  it('holds a seat, creates an order and issues a ticket after settlement', async () => {
    const events = (await mockCall(operationById('listEvents'), {}, undefined)).data as Page<EventItem>
    const eventId = events.items[0].id
    const seats = (await mockCall(operationById('listEventSeats'), { eventId: String(eventId) }, undefined)).data as Page<Seat>
    const seat = seats.items[0]
    const hold = (await mockCall(operationById('placeHold'), { eventId: String(eventId) }, { seatId: seat.id })).data as Hold
    const order = (await mockCall(operationById('createOrder'), {}, { holdIds: [hold.id] })).data as Order
    expect(order.status).toBe('PENDING')
    expect(order.total).toEqual(seat.price)
    settleDemoOrder(order.id)
    const tickets = (await mockCall(operationById('listTickets'), { orderId: String(order.id) }, undefined)).data as Page<Ticket>
    expect(tickets.items).toHaveLength(1)
    expect(tickets.items[0].seat?.label).toBe(seat.label)
  })
  it('rejects a second hold on the same seat', async () => {
    const values = { eventId: '1001' }
    await mockCall(operationById('placeHold'), values, { seatId: 1 })
    await expect(mockCall(operationById('placeHold'), values, { seatId: 1 })).rejects.toMatchObject({ status: 409 })
  })
  it('releases a held seat', async () => {
    const hold = (await mockCall(operationById('placeHold'), { eventId: '1001' }, { seatId: 1 })).data as Hold
    await mockCall(operationById('releaseHold'), { holdId: String(hold.id) }, undefined)
    const seat = (await mockCall(operationById('getEventSeat'), { eventId: '1001', seatId: '1' }, undefined)).data as Seat
    expect(seat.state).toBe('FREE')
  })
})
