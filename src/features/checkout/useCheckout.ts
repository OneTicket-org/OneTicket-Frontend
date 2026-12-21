import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { call, newKey, type EventItem, type Hold, type Order, type Page, type Seat } from '../../shared/api'
import { useApiAction } from '../../shared/query/apiQueries'

type Phase =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'releasing' }
  | { kind: 'failed'; error: unknown }

function useSeatMap(eventId: number) {
  return useQuery({
    queryKey: ['api', 'seatMap', eventId],
    queryFn: async ({ signal }) => {
      const seats: Seat[] = []
      let cursor = ''
      for (let i = 0; i < 100; i++) {
        const page = await call<Page<Seat>>('listEventSeats', { eventId: String(eventId), limit: '100', cursor }, undefined, { signal })
        seats.push(...page.data.items)
        if (!page.data.nextCursor || page.data.nextCursor === cursor) break
        cursor = page.data.nextCursor
      }
      return seats
    },
  })
}

export function useCheckout({ event, close, onOrder }: { event: EventItem; close: () => void; onOrder: (id: number) => void }) {
  const map = useSeatMap(event.id)
  const execute = useApiAction()
  const [selected, setSelected] = useState<number[]>([])
  const [holds, setHolds] = useState<Hold[]>([])
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const [keys, setKeys] = useState<{ seats: Record<number, string>; order: string }>(() => ({ seats: {}, order: newKey() }))
  const seats = map.data ?? []
  const busy = phase.kind === 'submitting' || phase.kind === 'releasing'
  const total = seats.filter(s => selected.includes(s.id)).reduce((sum, s) => sum + Number(s.price.amount), 0)
  const error = phase.kind === 'failed' ? phase.error : map.error

  async function checkout() {
    setPhase({ kind: 'submitting' })
    const created = [...holds]
    // Keep the same keys when a request fails so a retry represents the same action.
    const actionKeys = { seats: { ...keys.seats }, order: keys.order }
    try {
      for (const seatId of selected) {
        if (created.some(h => h.seatId === seatId)) continue
        actionKeys.seats[seatId] ||= newKey()
        setKeys({ ...actionKeys, seats: { ...actionKeys.seats } })
        const seat = seats.find(s => s.id === seatId)
        const r = await execute<Hold>('placeHold', { eventId: String(event.id), ...(seat?.etag ? { 'If-Match': seat.etag } : {}) }, { seatId }, { key: actionKeys.seats[seatId] })
        created.push({ ...r.data, seatId })
        setHolds([...created])
      }
      const ids = created.map(h => h.id ?? h.holdId).filter((id): id is number => id !== undefined)
      if (ids.length !== selected.length) throw new Error('The service did not return a hold ID.')
      const r = await execute<Order>('createOrder', {}, { holdIds: ids }, { key: actionKeys.order })
      if (!r.data.id) throw new Error('The service did not return an order ID.')
      setPhase({ kind: 'idle' })
      onOrder(r.data.id)
    } catch (error) { setPhase({ kind: 'failed', error }) }
  }

  async function release() {
    setPhase({ kind: 'releasing' })
    const remaining = [...holds]
    try {
      for (const hold of holds) {
        const id = hold.id ?? hold.holdId
        if (id === undefined) continue
        await execute('releaseHold', { holdId: String(id) })
        remaining.splice(remaining.indexOf(hold), 1)
        setHolds([...remaining])
      }
      setSelected([])
      setKeys({ seats: {}, order: newKey() })
      setPhase({ kind: 'idle' })
    } catch (error) { setPhase({ kind: 'failed', error }) }
  }

  function attemptClose() {
    if (busy) return
    if (holds.length && !window.confirm('Some seats are held. They will remain held until released or expired. Close anyway?')) return
    close()
  }
  function toggleSeat(id: number) {
    setSelected(ids => ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id])
  }
  function retry() { setPhase({ kind: 'idle' }); void map.refetch() }
  return { seats, loading: map.isPending, error, selected, holds, busy, total, checkout, release, attemptClose, toggleSeat, retry }
}
