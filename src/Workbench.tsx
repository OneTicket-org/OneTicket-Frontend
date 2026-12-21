import { useMemo, useRef, useState } from 'react'
import { Braces, Copy, Play, RotateCcw } from 'lucide-react'
import { call, newKey, operations, type Operation, type Schema, type Values, type Result } from './api'
import { ErrorNotice } from './components'

function initial(schema?: Schema | null): unknown {
  if (!schema) return undefined
  if (schema.type === 'object' || schema.properties) {
    const obj: Record<string, unknown> = {}
    for (const key of schema.required || []) obj[key] = initial(schema.properties?.[key])
    return obj
  }
  if (schema.enum?.length) return schema.enum[0]
  if (schema.type === 'array') return []
  if (schema.type === 'integer' || schema.type === 'number') return schema.minimum || 1
  if (schema.type === 'boolean') return false
  if (schema.format === 'date-time') return new Date().toISOString()
  return ''
}
function Field({ name, schema, value, onChange, required }: {
  name: string; schema: Schema; value: unknown; onChange: (v: unknown) => void; required: boolean
}) {
  if (schema.type === 'object' || schema.properties) {
    const obj = (value || {}) as Record<string, unknown>
    return <fieldset className="nested"><legend>{name}</legend>
      {Object.entries(schema.properties || {}).map(([k, s]) => <Field key={k} name={k} schema={s} value={obj[k]}
        required={!!schema.required?.includes(k)} onChange={v => onChange({ ...obj, [k]: v })} />)}
    </fieldset>
  }
  const label = name + (required ? ' *' : '')
  return <label className="field">{label}
    {schema.enum ? <select value={String(value ?? '')} onChange={e => onChange(e.target.value)}>
      {!required && <option value="">Select…</option>}{schema.enum.map(x => <option key={x} value={x}>{x}</option>)}
    </select> : schema.type === 'boolean' ? <input type="checkbox" checked={!!value} onChange={e => onChange(e.target.checked)} />
      : schema.type === 'array' ? <input defaultValue={Array.isArray(value) ? value.join(', ') : ''} placeholder="Comma-separated values"
        onChange={e => onChange(e.target.value.split(',').map(x => x.trim()).filter(Boolean).map(x => schema.items?.type === 'integer' ? Number(x) : x))} />
      : <input value={String(value ?? '')} type={schema.type === 'integer' || schema.type === 'number' ? 'number' : 'text'}
        min={schema.minimum} max={schema.maximum} maxLength={schema.maxLength} required={required}
        placeholder={schema.format === 'date-time' ? '2027-05-01T20:00:00+02:00' : undefined}
        onChange={e => onChange(schema.type === 'integer' || schema.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)} />}
    {schema.description && <small>{schema.description}</small>}
  </label>
}
export function Workbench() {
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
  const op = operations.find(o => o.id === selected)!
  const services = [...new Set(operations.map(o => o.service))]
  const visible = useMemo(() => operations.filter(o => service === 'All services' || o.service === service), [service])
  function choose(next: Operation) {
    const b = initial(next.schema)
    setSelected(next.id); setValues({}); setBody(b); setRaw(JSON.stringify(b ?? {}, null, 2))
    setRawMode(false); setResult(null); setError(null); key.current = newKey()
  }
  function changeService(s: string) {
    setService(s)
    const first = operations.find(o => s === 'All services' || o.service === s)
    if (first) choose(first)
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
    setBusy(true); setError(null); setResult(null)
    try {
      const r = await call(op.id, values, op.schema ? payload : undefined, { key: key.current })
      setResult(r)
      if (r.etag && op.method === 'GET') setValues(v => ({ ...v, 'If-Match': r.etag! }))
      key.current = newKey()
    } catch (err) { setError(err) } finally { setBusy(false) }
  }
  return <div className="workbench">
    <aside className="operation-list">
      <label className="field">Service<select value={service} onChange={e => changeService(e.target.value)}>
        <option>All services</option>{services.map(s => <option key={s}>{s}</option>)}
      </select></label>
      <div className="operation-scroll">{visible.map(o => <button key={o.id} className={'operation-link ' + (o.id === selected ? 'selected' : '')} onClick={() => choose(o)}>
        <span className={'method method-' + o.method.toLowerCase()}>{o.method}</span><span>{o.id}</span>
      </button>)}</div>
    </aside>
    <section className="panel operation-detail">
      <div className="eyebrow">{op.service}</div>
      <h2>{op.summary}</h2><p className="muted">{op.description || op.id}</p>
      <div className="endpoint"><span className={'method method-' + op.method.toLowerCase()}>{op.method}</span> <code>{op.path}</code></div>
      {op.internal && <div className="notice">Internal service operation. This endpoint is documented for reference and is not called by the browser.</div>}
      <form onSubmit={send}>
        {op.params.filter(p => p.name.toLowerCase() !== 'idempotency-key').map(p => <label className="field" key={p.in + p.name}>
          {p.name} <span className="muted">({p.in}{p.required ? ', required' : ''})</span>
          <input required={p.required} value={values[p.name] || ''} onChange={e => setValues(v => ({ ...v, [p.name]: e.target.value }))} />
          {p.description && <small>{p.description}</small>}
        </label>)}
        {op.schema && <div className="body-editor">
          <div className="row-between"><h3>Request body</h3><button type="button" className="text-button" onClick={toggleRaw}><Braces size={16} /> {rawMode ? 'Form view' : 'JSON view'}</button></div>
          {rawMode ? <textarea aria-label="JSON request body" className="code-input" value={raw} onChange={e => setRaw(e.target.value)} rows={12} />
            : <Field name="Body" schema={op.schema} value={body} required onChange={setBody} />}
        </div>}
        {!op.internal && <button className="primary" disabled={busy}><Play size={16} /> {busy ? 'Sending…' : 'Send request'}</button>}
      </form>
      <ErrorNotice error={error} />
      {result && <div className="response">
        <div className="row-between"><h3>Response · {result.status}</h3>
          <button className="text-button" onClick={async () => { try { await navigator.clipboard.writeText(JSON.stringify(result.data, null, 2)); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { setCopied(false) } }}><Copy size={15} /> {copied ? 'Copied' : 'Copy'}</button>
        </div>
        <pre>{JSON.stringify(result.data, null, 2) ?? 'No content'}</pre>
        {result.etag && <small>ETag: {result.etag}</small>}
      </div>}
      <button className="text-button reset" onClick={() => choose(op)}><RotateCcw size={15} /> Reset form</button>
    </section>
  </div>
}
