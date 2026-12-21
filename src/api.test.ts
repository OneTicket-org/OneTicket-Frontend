import { describe, expect, it } from 'vitest'
import { buildUrl, dateLabel, money, operationById, operations } from './shared/api'

describe('API contracts', () => {
  it('includes all documented operations', () => {
    expect(operations).toHaveLength(31)
    expect(new Set(operations.map(o => o.id)).size).toBe(31)
    expect(operationById('receivePspEvent').internal).toBe(true)
    expect(operationById('listEmails').internal).toBe(true)
  })
  it('encodes path and query values', () => {
    const url = buildUrl(operationById('listEventSeats'), { eventId: '42', cursor: 'a+b /', limit: '10' })
    expect(url).toBe('/api/v1/events/42/seats?limit=10&cursor=a%2Bb+%2F')
    expect(() => buildUrl(operationById('getEvent'), {})).toThrow('eventId')
  })
  it('formats money and handles invalid dates', () => {
    expect(money({ amount: '45.10', currency: 'EUR' })).toContain('45.10')
    expect(dateLabel('not-a-date')).toBe('not-a-date')
  })
})
