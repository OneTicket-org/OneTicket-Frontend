import { useEffect, useMemo, useRef, useState } from 'react'
import { newKey, operations, type Operation, type Values, type Result } from '../../shared/api'
import { useApiAction } from '../../shared/query/apiQueries'
import { initial } from './SchemaField'

export function useWorkbench() {
  const execute = useApiAction()
  const [selected, setSelected] = useState('listEvents')
  const [service, setService] = useState('All services')
  const [values, setValues] = useState<Values>({})
  const [body, setBody] = useState<unknown>(undefined)
  const [raw, setRaw] = useState('')
  const [rawMode, setRawMode] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const key = useRef(newKey())
  const lastRequest = useRef('')
  const op = operations.find(o => o.id === selected)!
  const services = [...new Set(operations.map(o => o.service))]
  const visible = useMemo(() => operations.filter(o => service === 'All services' || o.service === service), [service])
  const dirty = Object.values(values).some(Boolean) || (rawMode
    ? raw !== JSON.stringify(initial(op.schema) ?? {}, null, 2)
    : JSON.stringify(body) !== JSON.stringify(initial(op.schema)))
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  function choose(next: Operation) {
    if (busy || (dirty && !window.confirm('Discard the current request form?'))) return false
    const b = initial(next.schema)
    setSelected(next.id); setValues({}); setBody(b); setRaw(JSON.stringify(b ?? {}, null, 2))
    setRawMode(false); setResult(null); setError(null); key.current = newKey(); lastRequest.current = ''
    return true
  }
  function changeService(s: string) {
    const first = operations.find(o => s === 'All services' || o.service === s)
    if (first && choose(first)) setService(s)
  }
  function toggleRaw() {
    if (rawMode) {
      try { setBody(JSON.parse(raw)); setRawMode(false); setError(null) } catch { setError(new Error('The JSON body is invalid.')) }
    } else { setRaw(JSON.stringify(body ?? {}, null, 2)); setRawMode(true); setError(null) }
  }
  async function send(e: React.FormEvent) {
    e.preventDefault()
    if (op.internal) return
    let payload = body
    if (rawMode) {
      try { payload = JSON.parse(raw) } catch { setError(new Error('The JSON body is invalid.')); return }
    }
    if (op.method === 'DELETE' && !window.confirm('Delete this resource?')) return
    if (['cancelOrder', 'releaseHold', 'requestRefund', 'scanTicket'].includes(op.id) && !window.confirm('Confirm this action?')) return
    const fingerprint = JSON.stringify([op.id, values, payload])
    if (lastRequest.current && lastRequest.current !== fingerprint) key.current = newKey()
    lastRequest.current = fingerprint
    setBusy(true); setError(null); setResult(null)
    try {
      const r = await execute(op.id, values, op.schema ? payload : undefined, { key: key.current })
      setResult(r)
      if (r.etag && op.method === 'GET') setValues(v => ({ ...v, 'If-Match': r.etag! }))
      key.current = newKey()
    } catch (err) { setError(err) } finally { setBusy(false) }
  }
  return { selected, service, values, setValues, body, setBody, raw, setRaw, rawMode, result, error, busy, copied, setCopied,
    op, services, visible, choose, changeService, toggleRaw, send }
}
