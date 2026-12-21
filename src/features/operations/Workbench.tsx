import { Braces, Copy, Play, RotateCcw } from 'lucide-react'
import { ErrorNotice } from '../../shared/ui'
import { Field } from './SchemaField'
import { useWorkbench } from './useWorkbench'

export function Workbench() {
  const { selected, service, values, setValues, body, setBody, raw, setRaw, rawMode, result, error, busy, copied, setCopied,
    op, services, visible, choose, changeService, toggleRaw, send } = useWorkbench()
  return <div className="workbench">
    <aside className="operation-list">
      <label className="field">Service<select value={service} disabled={busy} onChange={e => changeService(e.target.value)}>
        <option>All services</option>{services.map(s => <option key={s}>{s}</option>)}
      </select></label>
      <div className="operation-scroll">{visible.map(o => <button key={o.id} disabled={busy} className={'operation-link ' + (o.id === selected ? 'selected' : '')} onClick={() => choose(o)}>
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
