import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, CalendarDays, Check, ChevronRight, Clock3, Compass, MapPin, Search, SlidersHorizontal, Ticket as TicketIcon, Tickets, Wrench, X } from 'lucide-react'
import { call, dateLabel, demoMode, money, newKey, type EventItem, type Hold, type Order, type Page, type Seat, type Ticket, type Values } from './api'
import { Empty, ErrorNotice, EventArt, Loading, Modal, Status } from './components'
import { Workbench } from './Workbench'

function useResource<T>(id: string, values: Values = {}) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [loading, setLoading] = useState(true)
  const [revision, setRevision] = useState(0)
  const signature = JSON.stringify(values)
  const refresh = useCallback(() => setRevision(n => n + 1), [])
  useEffect(() => {
    let active = true
    const controller = new AbortController()
    setLoading(true); setError(null); setData(null)
    call<T>(id, JSON.parse(signature), undefined, { signal: controller.signal }).then(r => {
      if (active) setData(r.data)
    }).catch(e => { if (active) setError(e) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false; controller.abort() }
  }, [id, signature, revision])
  return { data, error, loading, refresh }
}
type View = 'Discover' | 'Orders' | 'Tickets' | 'Operations'
function Logo() {
  return <div className="brand"><span className="brand-icon"><TicketIcon size={23} strokeWidth={2.2} /></span><span>One<span className="brand-light">Ticket</span></span></div>
}
function EventCard({ event, open, index }: { event: EventItem; open: () => void; index: number }) {
  return <article className="event-card">
    <EventArt genre={event.genre} />
    <div className="card-content">
      <div className="card-kicker"><span className="tag">{event.genre}</span><span className="card-index">0{index + 1}</span></div>
      <h3>{event.title}</h3>
      <p className="meta"><CalendarDays size={16} /> {dateLabel(event.startsAt, event.venue.timeZone)}</p>
      <p className="meta"><MapPin size={16} /> {event.venue.name} · {event.venue.city}</p>
      <button className="card-action" onClick={open}>Select seats <ArrowRight size={17} /></button>
    </div>
  </article>
}
function Discover({ open }: { open: (e: EventItem) => void }) {
  const [input, setInput] = useState('')
  const [filters, setFilters] = useState<Values>({})
  const [genre, setGenre] = useState('')
  const [cursor, setCursor] = useState('')
  const [history, setHistory] = useState<string[]>([])
  const resource = useResource<Page<EventItem>>('listEvents', { ...filters, ...(cursor ? { cursor } : {}), limit: '12' })
  const venues = useResource<Page<EventItem['venue']>>('listVenues', { limit: '100' })
  function search(e: React.FormEvent) {
    e.preventDefault(); setFilters({ title: input, genre }); setCursor(''); setHistory([])
  }
  return <>
    <section className="hero">
      <div className="hero-lines" aria-hidden="true" />
      <div className="hero-content">
        <div className="eyebrow hero-label"><span /> LIVE EVENTS</div>
        <h1>Find your next<br /><em>front-row moment.</em></h1>
        <p>Discover events, choose your seats and keep every ticket in one place.</p>
      </div>
      <div className="hero-ticket" aria-hidden="true"><TicketIcon size={62} strokeWidth={1} /><span>ONE / ENTRY</span></div>
    </section>
    <section className="section">
      <div className="section-heading"><div><div className="eyebrow accent">EXPLORE</div><h2>Discover events</h2></div>
        <span className="subtle">Browse the catalogue</span></div>
      <form className="search-bar" onSubmit={search}>
        <label className="search-input"><Search size={19} /><input placeholder="Search events by title" value={input} onChange={e => setInput(e.target.value)} /></label>
        <label className="genre-input"><SlidersHorizontal size={17} /><select aria-label="Genre" value={genre} onChange={e => setGenre(e.target.value)}>
          <option value="">All genres</option>{['Classical', 'Electronic', 'Jazz', 'Rock', 'Pop', 'Opera'].map(g => <option key={g}>{g}</option>)}
        </select></label>
        <button className="primary">Search</button>
      </form>
      <ErrorNotice error={resource.error} retry={resource.refresh} />
      {resource.loading ? <Loading /> : resource.data && <>
        {resource.data.items.length ? <div className="event-grid">{resource.data.items.map((e, i) => <EventCard key={e.id} event={e} index={i} open={() => open(e)} />)}</div>
          : <Empty title="No events found">Try another search or clear the filters.</Empty>}
        <div className="pagination">
          {!!history.length && <button className="secondary" onClick={() => { setCursor(history[history.length - 1]); setHistory(h => h.slice(0, -1)) }}><ArrowLeft size={16} /> Previous</button>}
          {resource.data.nextCursor && <button className="secondary" onClick={() => { setHistory(h => [...h, cursor]); setCursor(resource.data!.nextCursor!) }}>Next <ArrowRight size={16} /></button>}
        </div>
      </>}
    </section>
    <section className="venue-strip"><MapPin size={21} /><div><strong>Venues</strong>
      <p>{venues.loading ? 'Loading venues…' : venues.error ? 'Venue information is currently unavailable.' : venues.data?.items.map(v => v.name + ' · ' + v.city).join('     /     ') || 'No venues available yet.'}</p>
    </div></section>
  </>
}
function EventDialog({ event, close, onOrder }: { event: EventItem; close: () => void; onOrder: (id: number) => void }) {
  const [seats, setSeats] = useState<Seat[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<unknown>(null)
  const [selected, setSelected] = useState<number[]>([])
  const [holds, setHolds] = useState<Hold[]>([])
  const [busy, setBusy] = useState(false)
  const [revision, setRevision] = useState(0)
  const keys = useRef<Record<number, string>>({})
  const orderKey = useRef(newKey())
  useEffect(() => {
    let active = true
    setLoading(true)
    async function load() {
      const all: Seat[] = []
      let cursor = ''
      for (let i = 0; i < 100; i++) {
        const r = await call<Page<Seat>>('listEventSeats', { eventId: String(event.id), limit: '100', cursor })
        all.push(...r.data.items)
        if (!r.data.nextCursor || r.data.nextCursor === cursor) break
        cursor = r.data.nextCursor
      }
      if (active) setSeats(all)
    }
    load().catch(e => { if (active) setError(e) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [event.id, revision])
  const total = seats.filter(s => selected.includes(s.id)).reduce((sum, s) => sum + Number(s.price.amount), 0)
  async function checkout() {
    setBusy(true); setError(null)
    const created = [...holds]
    try {
      for (const seatId of selected) {
        if (created.some(h => h.seatId === seatId)) continue
        keys.current[seatId] ||= newKey()
        const seat = seats.find(s => s.id === seatId)
        const r = await call<Hold>('placeHold', { eventId: String(event.id), ...(seat?.etag ? { 'If-Match': seat.etag } : {}) }, { seatId }, { key: keys.current[seatId] })
        created.push({ ...r.data, seatId }); setHolds([...created])
      }
      const ids = created.map(h => h.id ?? h.holdId).filter((id): id is number => id !== undefined)
      if (ids.length !== selected.length) throw new Error('The service did not return a hold ID.')
      const r = await call<Order>('createOrder', {}, { holdIds: ids }, { key: orderKey.current })
      if (!r.data.id) throw new Error('The service did not return an order ID.')
      onOrder(r.data.id)
    } catch (e) { setError(e) } finally { setBusy(false); setRevision(n => n + 1) }
  }
  async function release() {
    setBusy(true); setError(null)
    const remaining = [...holds]
    try {
      for (const h of holds) {
        const id = h.id ?? h.holdId
        if (id === undefined) continue
        await call('releaseHold', { holdId: String(id) })
        remaining.splice(remaining.indexOf(h), 1); setHolds([...remaining])
      }
      setSelected([]); keys.current = {}; orderKey.current = newKey()
    } catch (e) { setError(e) } finally { setBusy(false); setRevision(n => n + 1) }
  }
  function attemptClose() {
    if (busy) return
    if (holds.length && !window.confirm('Some seats are held. They will remain held until released or expired. Close anyway?')) return
    close()
  }
  return <Modal title="Select your seats" close={attemptClose}>
    <div className="dialog-body">
      <div className="event-summary"><EventArt genre={event.genre} compact /><div><span className="tag">{event.genre}</span><h3>{event.title}</h3>
        <p className="meta"><CalendarDays size={15} /> {dateLabel(event.startsAt, event.venue.timeZone)}</p>
        <p className="meta"><MapPin size={15} /> {event.venue.name}</p></div></div>
      <ErrorNotice error={error} retry={() => { setError(null); setRevision(n => n + 1) }} />
      {loading ? <Loading label="Loading seat map…" /> : <>
        <div className="seat-legend"><span><i className="free" /> Available</span><span><i className="chosen" /> Selected</span><span><i className="taken" /> Unavailable</span></div>
        <div className="stage-line">STAGE</div>
        <div className="seat-grid">{seats.map(s => <button key={s.id} title={s.label + ' · ' + money(s.price) + ' · ' + s.state}
          aria-label={s.label + ', ' + money(s.price) + ', ' + s.state} aria-pressed={selected.includes(s.id)}
          disabled={busy || !!holds.length || (s.state !== 'FREE' && !selected.includes(s.id))}
          className={'seat ' + (selected.includes(s.id) ? 'chosen' : s.state === 'FREE' ? 'free' : 'taken')}
          onClick={() => setSelected(ids => ids.includes(s.id) ? ids.filter(id => id !== s.id) : [...ids, s.id])}>{s.label}</button>)}</div>
        {!seats.length && <Empty title="No seats available">The seat map may not be configured yet.</Empty>}
      </>}
      <div className="checkout-bar"><div><strong>{selected.length} seat{selected.length === 1 ? '' : 's'} selected</strong><p>{money({ amount: total.toFixed(2), currency: seats[0]?.price.currency || 'EUR' })}</p></div>
        <button className="primary" disabled={!selected.length || busy || loading} onClick={checkout}>{busy ? 'Processing…' : 'Continue to order'} <ArrowRight size={17} /></button></div>
      {!!holds.length && <div className="row-between"><small><Clock3 size={14} /> Holds expire automatically.</small><button className="text-button" disabled={busy} onClick={release}>Release holds</button></div>}
    </div>
  </Modal>
}
function PaymentStatus({ id }: { id: string }) {
  const payment = useResource<{ status: string }>('getPayment', { paymentId: id })
  const [error, setError] = useState<unknown>(null)
  const [refund, setRefund] = useState('')
  const [busy, setBusy] = useState(false)
  const key = useRef(newKey())
  async function requestRefund() {
    if (!window.confirm('Request a refund for this payment?')) return
    setBusy(true); setError(null)
    try {
      const r = await call<{ id: string; status: string }>('requestRefund', { paymentId: id }, undefined, { key: key.current })
      setRefund(r.data.id + ' · ' + r.data.status)
    } catch (e) { setError(e) } finally { setBusy(false) }
  }
  return <div className="payment-status">
    <div className="detail-row"><span>Payment status</span>{payment.data ? <Status value={payment.data.status} /> : <small>{payment.loading ? 'Loading…' : 'Unavailable'}</small>}</div>
    <ErrorNotice error={payment.error} retry={payment.refresh} /><ErrorNotice error={error} />
    {refund && <p className="notice">Refund requested: {refund}</p>}
    {payment.data?.status === 'SUCCEEDED' && !refund && <button className="text-button" disabled={busy} onClick={requestRefund}>Request refund</button>}
  </div>
}
function OrderDialog({ id, close, changed }: { id: number; close: () => void; changed: () => void }) {
  const resource = useResource<Order>('getOrder', { orderId: String(id) })
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const key = useRef(newKey())
  const order = resource.data
  async function cancel() {
    if (!window.confirm('Cancel this order?')) return
    setBusy(true); setError(null)
    try { await call('cancelOrder', { orderId: String(id) }, undefined, { key: key.current }); resource.refresh(); changed() }
    catch (e) { setError(e) } finally { setBusy(false) }
  }
  return <Modal title={'Order #' + id} close={close}><div className="dialog-body">
    <ErrorNotice error={resource.error} retry={resource.refresh} /><ErrorNotice error={error} />
    {resource.loading ? <Loading /> : order && <>
      <div className="detail-row"><span>Status</span><Status value={order.status} /></div>
      <div className="detail-row"><span>Event</span><strong>#{order.eventId}</strong></div>
      <div className="detail-row"><span>Total</span><strong>{money(order.total)}</strong></div>
      {order.lines?.map(line => <div className="detail-row" key={line.holdId}><span>Seat {line.seat.label}</span><strong>{money(line.price)}</strong></div>)}
      <div className="detail-row"><span>Payment reference</span><code>{order.paymentId || 'Pending'}</code></div>
      {order.paymentId && <PaymentStatus id={order.paymentId} />}
      {order.status === 'PENDING' && <><p className="muted">Payment and ticket issuance may take a moment. Refresh to check the latest status.</p>
        {demoMode && <button className="primary" onClick={async () => { const { settleDemoOrder } = await import('./mock'); settleDemoOrder(id); resource.refresh(); changed() }}><Check size={16} /> Simulate payment</button>}
        <button className="secondary" disabled={busy} onClick={cancel}>Cancel order</button></>}
      <button className="text-button" onClick={resource.refresh}>Refresh status</button>
    </>}
  </div></Modal>
}
function Orders({ open, revision }: { open: (id: number) => void; revision: number }) {
  const [cursor, setCursor] = useState('')
  const r = useResource<Page<Order>>('listOrders', { cursor, limit: '20' })
  useEffect(() => { r.refresh() }, [revision, r.refresh])
  return <section className="section page-section"><div className="eyebrow accent">PURCHASES</div><h1>Orders</h1>
    <p className="muted">Track your orders and payment status.</p><ErrorNotice error={r.error} retry={r.refresh} />
    {r.loading ? <Loading /> : r.data && (r.data.items.length ? <div className="list-panel">{r.data.items.map(o => <button className="list-row" key={o.id} onClick={() => open(o.id)}>
      <div className="list-icon"><Tickets size={21} /></div><div className="grow"><strong>Order #{o.id}</strong><p>Event #{o.eventId} · {money(o.total)}</p></div><Status value={o.status} /><ChevronRight size={18} />
    </button>)}</div> : <Empty title="No orders yet">Choose an event and select seats to get started.</Empty>)}
    <div className="pagination">{cursor && <button className="secondary" onClick={() => setCursor('')}>First page</button>}
      {r.data?.nextCursor && <button className="secondary" onClick={() => setCursor(r.data!.nextCursor!)}>Next <ArrowRight size={16} /></button>}</div>
  </section>
}
function TicketsPage() {
  const [cursor, setCursor] = useState('')
  const [selected, setSelected] = useState<Ticket | null>(null)
  const r = useResource<Page<Ticket>>('listTickets', { cursor, limit: '20' })
  const close = useCallback(() => setSelected(null), [])
  return <section className="section page-section"><div className="eyebrow accent">ADMISSION</div><h1>Tickets</h1>
    <p className="muted">View tickets issued for your orders.</p><ErrorNotice error={r.error} retry={r.refresh} />
    {r.loading ? <Loading /> : r.data && (r.data.items.length ? <div className="list-panel">{r.data.items.map(t => <button className="list-row" key={t.id} onClick={() => setSelected(t)}>
      <div className="list-icon"><TicketIcon size={21} /></div><div className="grow"><strong>Ticket {t.id}</strong><p>Event #{t.eventId} · Order #{t.orderId}</p></div><Status value={t.status} /><ChevronRight size={18} />
    </button>)}</div> : <Empty title="No tickets yet">Tickets appear after a paid order is processed.</Empty>)}
    <div className="pagination">{cursor && <button className="secondary" onClick={() => setCursor('')}>First page</button>}
      {r.data?.nextCursor && <button className="secondary" onClick={() => setCursor(r.data!.nextCursor!)}>Next <ArrowRight size={16} /></button>}</div>
    {selected && <Modal title="Ticket details" close={close}><div className="dialog-body">
      <div className="detail-row"><span>Ticket</span><code>{selected.id}</code></div>
      <div className="detail-row"><span>Event</span><strong>#{selected.eventId}</strong></div>
      <div className="detail-row"><span>Order</span><strong>#{selected.orderId}</strong></div>
      {selected.seat && <div className="detail-row"><span>Seat</span><strong>{selected.seat.label}</strong></div>}
      {selected.issuedAt && <div className="detail-row"><span>Issued</span><strong>{dateLabel(selected.issuedAt)}</strong></div>}
      {selected.documentReady !== undefined && <div className="detail-row"><span>Document</span><strong>{selected.documentReady ? 'Ready' : 'Processing'}</strong></div>}
      <div className="detail-row"><span>Status</span><Status value={selected.status} /></div>
    </div></Modal>}
  </section>
}
export default function App() {
  const [view, setView] = useState<View>('Discover')
  const [event, setEvent] = useState<EventItem | null>(null)
  const [orderId, setOrderId] = useState<number | null>(null)
  const [revision, setRevision] = useState(0)
  const closeEvent = useCallback(() => setEvent(null), [])
  const closeOrder = useCallback(() => setOrderId(null), [])
  function orderCreated(id: number) { setEvent(null); setView('Orders'); setRevision(n => n + 1); setOrderId(id) }
  const nav = [{ name: 'Discover' as const, icon: Compass }, { name: 'Orders' as const, icon: Tickets }, { name: 'Tickets' as const, icon: TicketIcon }, { name: 'Operations' as const, icon: Wrench }]
  return <><header className="topbar"><div className="top-inner">
    <button className="brand-button" onClick={() => setView('Discover')} aria-label="OneTicket home"><Logo /></button>
    <nav aria-label="Main navigation">{nav.map(({ name, icon: Icon }) => <button key={name} className={view === name ? 'active' : ''} onClick={() => setView(name)}><Icon size={17} /> {name}</button>)}</nav>
    <span className="mode"><i /> {demoMode ? 'Demo workspace' : 'Gateway mode'}</span>
  </div></header>
    <main className="main">
      {view === 'Discover' && <Discover open={setEvent} />}
      {view === 'Orders' && <Orders open={setOrderId} revision={revision} />}
      {view === 'Tickets' && <TicketsPage />}
      {view === 'Operations' && <section className="section page-section"><div className="eyebrow accent">DEVELOPMENT TOOLS</div><h1>API operations</h1>
        <p className="muted">Explore the documented contracts and send requests to available services.</p>
        {demoMode && <div className="demo-controls"><span>Demo data is stored in this browser.</span><button className="text-button" onClick={async () => { if (window.confirm('Reset all local demo data?')) { const { resetDemo } = await import('./mock'); resetDemo(); setRevision(n => n + 1) } }}><X size={15} /> Reset demo data</button></div>}
        <Workbench key={revision} /></section>}
    </main>
    <footer><span>OneTicket</span><span>Events & ticketing workspace</span><ArrowDown size={14} /></footer>
    {event && <EventDialog event={event} close={closeEvent} onOrder={orderCreated} />}
    {orderId !== null && <OrderDialog id={orderId} close={closeOrder} changed={() => setRevision(n => n + 1)} />}
  </>
}
