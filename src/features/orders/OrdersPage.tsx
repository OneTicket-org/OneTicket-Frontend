import { ArrowRight, ChevronRight, Tickets } from 'lucide-react'
import { money, type Order } from '../../shared/api'
import { usePagedResource } from '../../shared/query/usePagedResource'
import { Empty, ErrorNotice, Loading, Status } from '../../shared/ui'

export function OrdersPage({ open }: { open: (id: number) => void }) {
  const r = usePagedResource<Order>('listOrders')
  const { cursor, setCursor } = r
  return <section className="section page-section"><div className="eyebrow accent">PURCHASES</div><h1>Orders</h1>
    <p className="muted">Track your orders and payment status.</p><ErrorNotice error={r.error} retry={r.refresh} />
    {r.loading ? <Loading /> : r.data && (r.data.items.length ? <div className="list-panel">{r.data.items.map(o => <button className="list-row" key={o.id} onClick={() => open(o.id)}>
      <div className="list-icon"><Tickets size={21} /></div><div className="grow"><strong>Order #{o.id}</strong><p>Event #{o.eventId} · {money(o.total)}</p></div><Status value={o.status} /><ChevronRight size={18} />
    </button>)}</div> : <Empty title="No orders yet">Choose an event and select seats to get started.</Empty>)}
    <div className="pagination">{cursor && <button className="secondary" onClick={() => setCursor('')}>First page</button>}
      {r.data?.nextCursor && <button className="secondary" onClick={() => setCursor(r.data!.nextCursor!)}>Next <ArrowRight size={16} /></button>}</div>
  </section>
}
