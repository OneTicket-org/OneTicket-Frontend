import { useNavigate, useParams } from 'react-router-dom'
import { dateLabel, type Ticket } from '../../shared/api'
import { useResource } from '../../shared/query/apiQueries'
import { ErrorNotice, Loading, Modal, Status } from '../../shared/ui'

export function TicketRoute() {
  const { ticketId } = useParams()
  const navigate = useNavigate()
  const ticket = useResource<Ticket>('getTicket', { ticketId: ticketId || '' })
  const close = () => navigate('/tickets', { replace: true })
  const selected = ticket.data
  return <Modal title="Ticket details" close={close}><div className="dialog-body">
    <ErrorNotice error={ticket.error} retry={ticket.refresh} />
    {ticket.loading ? <Loading /> : selected && <>
      <div className="detail-row"><span>Ticket</span><code>{selected.id}</code></div>
      <div className="detail-row"><span>Event</span><strong>#{selected.eventId}</strong></div>
      <div className="detail-row"><span>Order</span><strong>#{selected.orderId}</strong></div>
      {selected.seat && <div className="detail-row"><span>Seat</span><strong>{selected.seat.label}</strong></div>}
      {selected.issuedAt && <div className="detail-row"><span>Issued</span><strong>{dateLabel(selected.issuedAt)}</strong></div>}
      {selected.documentReady !== undefined && <div className="detail-row"><span>Document</span><strong>{selected.documentReady ? 'Ready' : 'Processing'}</strong></div>}
      <div className="detail-row"><span>Status</span><Status value={selected.status} /></div>
    </>}
  </div></Modal>
}
