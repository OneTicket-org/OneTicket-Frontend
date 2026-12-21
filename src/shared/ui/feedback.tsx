import { AlertCircle, LoaderCircle, RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { ApiError, errorMessage } from '../api'

export function ErrorNotice({ error, retry }: { error: unknown; retry?: () => void }) {
  if (!error) return null
  const e = error instanceof ApiError ? error : null
  return <div className="notice error" role="alert">
    <AlertCircle size={20} />
    <div><strong>{e?.status ? 'Request failed · ' + e.status : 'Something went wrong'}</strong>
      <p>{errorMessage(error)}</p>
      {!!e?.fields.length && <ul>{e.fields.map((field, i) => <li key={i}>{field}</li>)}</ul>}
      {e?.code && <small>{e.code}</small>}
    </div>
    {retry && <button className="text-button" onClick={retry}><RefreshCw size={15} /> Retry</button>}
  </div>
}
export function Loading({ label = 'Loading…' }: { label?: string }) {
  return <div className="loading" role="status"><LoaderCircle className="spin" size={20} /> {label}</div>
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="empty"><strong>{title}</strong>{children && <p>{children}</p>}</div>
}
