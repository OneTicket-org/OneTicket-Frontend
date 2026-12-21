import { AlertCircle, LoaderCircle, RefreshCw, X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { ApiError, errorMessage } from './api'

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
export function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const panel = useRef<HTMLDivElement>(null)
  const closeRef = useRef(close)
  closeRef.current = close
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const old = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panel.current?.focus()
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current()
      if (e.key === 'Tab' && panel.current) {
        const nodes = [...panel.current.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]')]
        const first = nodes[0], last = nodes[nodes.length - 1]
        if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { e.preventDefault(); last?.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() }
      }
    }
    document.addEventListener('keydown', key)
    return () => { document.body.style.overflow = old; document.removeEventListener('keydown', key); previous?.focus() }
  }, [])
  return <div className="overlay" onMouseDown={e => { if (e.target === e.currentTarget) close() }}>
    <div className="dialog" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={panel}>
      <div className="dialog-head"><h2>{title}</h2><button className="icon-button" onClick={close} aria-label="Close"><X size={20} /></button></div>
      {children}
    </div>
  </div>
}
export function Status({ value }: { value: string }) {
  return <span className={'status status-' + value.toLowerCase()}><i />{value.replaceAll('_', ' ')}</span>
}
export function EventArt({ genre, compact = false }: { genre: string; compact?: boolean }) {
  const variant = /elect|rock|live/i.test(genre) ? 'electric' : /jazz/i.test(genre) ? 'jazz' : 'classical'
  return <div className={'event-art art-' + variant + (compact ? ' compact' : '')} aria-hidden="true">
    <svg viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice">
      {variant === 'classical' ? <>
        <circle cx="266" cy="40" r="27" fill="#ffcc8a" opacity=".92" />
        {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M-20 ${182+i*5} Q90 ${-28+i*10} 191 ${110+i*4} T390 ${68+i*10}`} fill="none" stroke="#f6a884" strokeWidth="1.5" opacity=".65" />)}
      </> : variant === 'electric' ? <>
        {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${-50+i*22} 190 L${105+i*14} -15 L${172+i*19} 190`} fill="none" stroke={i % 3 ? '#80cddd' : '#f5b2fb'} strokeWidth="2" opacity=".8" />)}
      </> : <>
        {Array.from({ length: 12 }, (_, i) => <ellipse key={i} cx="242" cy="108" rx={15+i*13} ry={10+i*8} transform="rotate(-25 242 108)" fill="none" stroke="#ffd889" strokeWidth="2" opacity=".75" />)}
      </>}
    </svg>
    <span className="art-mark">OT / LIVE</span>
  </div>
}
