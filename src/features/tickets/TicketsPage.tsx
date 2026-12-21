import { ArrowRight, ChevronRight, Ticket as TicketIcon } from 'lucide-react'
import { type Ticket } from '../../shared/api'
import { usePagedResource } from '../../shared/query/usePagedResource'
import { Empty, ErrorNotice, Loading, Status } from '../../shared/ui'

export function TicketsPage({ open }: { open: (id: string) => void }) {
  const r = usePagedResource<Ticket>('listTickets')
  const { cursor, setCursor } = r
  return <section className="section page-section"><div className="eyebrow accent">ADMISSION</div><h1>Tickets</h1>
    <p className="muted">View tickets issued for your orders.</p><ErrorNotice error={r.error} retry={r.refresh} />
    {r.loading ? <Loading /> : r.data && (r.data.items.length ? <div className="list-panel">{r.data.items.map(t => <button className="list-row" key={t.id} onClick={() => open(t.id)}>
      <div className="list-icon"><TicketIcon size={21} /></div><div className="grow"><strong>Ticket {t.id}</strong><p>Event #{t.eventId} · Order #{t.orderId}</p></div><Status value={t.status} /><ChevronRight size={18} />
    </button>)}</div> : <Empty title="No tickets yet">Tickets appear after a paid order is processed.</Empty>)}
    <div className="pagination">{cursor && <button className="secondary" onClick={() => setCursor('')}>First page</button>}
      {r.data?.nextCursor && <button className="secondary" onClick={() => setCursor(r.data!.nextCursor!)}>Next <ArrowRight size={16} /></button>}</div>
  </section>
}
