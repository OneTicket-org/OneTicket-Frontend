import { useRef, useState } from 'react'
import { getDemoControls, newKey } from '../../shared/api'
import { useApiAction } from '../../shared/query/apiQueries'

export function useOrderActions(id: number, refresh: () => void, changed: () => void) {
  const execute = useApiAction()
  const key = useRef(newKey())
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  async function cancel() {
    if (!window.confirm('Cancel this order?')) return
    setBusy(true); setError(null)
    try {
      await execute('cancelOrder', { orderId: String(id) }, undefined, { key: key.current })
      refresh(); changed()
    } catch (e) { setError(e) } finally { setBusy(false) }
  }
  async function simulatePayment() {
    setBusy(true); setError(null)
    try { await getDemoControls().settleOrder(id); refresh(); changed() }
    catch (e) { setError(e) } finally { setBusy(false) }
  }
  return { error, busy, cancel, simulatePayment }
}
