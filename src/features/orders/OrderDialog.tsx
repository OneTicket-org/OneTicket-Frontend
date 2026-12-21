import { Check } from 'lucide-react'
import { demoMode, money, type Order } from '../../shared/api'
import { useResource } from '../../shared/query/apiQueries'
import { ErrorNotice, Loading, Modal, Status } from '../../shared/ui'
import { PaymentStatus } from './PaymentStatus'
import { useOrderActions } from './useOrderActions'

export function OrderDialog({ id, close, changed }: { id: number; close: () => void; changed: () => void }) {
  const resource = useResource<Order>('getOrder', { orderId: String(id) })
  const { error, busy, cancel, simulatePayment } = useOrderActions(id, resource.refresh, changed)
  const order = resource.data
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
        {demoMode && <button className="primary" disabled={busy} onClick={simulatePayment}><Check size={16} /> Simulate payment</button>}
        <button className="secondary" disabled={busy} onClick={cancel}>Cancel order</button></>}
      <button className="text-button" onClick={resource.refresh}>Refresh status</button>
    </>}
  </div></Modal>
}
