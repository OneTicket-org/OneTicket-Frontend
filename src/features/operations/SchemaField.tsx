import type { Schema } from '../../shared/api'

export function initial(schema?: Schema | null): unknown {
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
export function Field({ name, schema, value, onChange, required }: {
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
