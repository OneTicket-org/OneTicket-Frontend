import { useRef, useState } from 'react'
import { newKey } from '../../shared/api'
import { useApiAction } from '../../shared/query/apiQueries'

export function useRefund(paymentId: string) {
  const execute = useApiAction()
  const key = useRef(newKey())
  const [error, setError] = useState<unknown>(null)
  const [refund, setRefund] = useState('')
  const [busy, setBusy] = useState(false)
  async function requestRefund() {
    if (!window.confirm('Request a refund for this payment?')) return
    setBusy(true); setError(null)
    try {
      const result = await execute<{ id: string; status: string }>('requestRefund', { paymentId }, undefined, { key: key.current })
      setRefund(result.data.id + ' · ' + result.data.status)
    } catch (e) { setError(e) } finally { setBusy(false) }
  }
  return { error, refund, busy, requestRefund }
}
