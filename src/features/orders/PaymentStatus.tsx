import { useResource } from '../../shared/query/apiQueries'
import { ErrorNotice, Status } from '../../shared/ui'
import { useRefund } from './useRefund'

export function PaymentStatus({ id }: { id: string }) {
  const payment = useResource<{ status: string }>('getPayment', { paymentId: id })
  const { error, refund, busy, requestRefund } = useRefund(id)
  return <div className="payment-status">
    <div className="detail-row"><span>Payment status</span>{payment.data ? <Status value={payment.data.status} /> : <small>{payment.loading ? 'Loading…' : 'Unavailable'}</small>}</div>
    <ErrorNotice error={payment.error} retry={payment.refresh} /><ErrorNotice error={error} />
    {refund && <p className="notice">Refund requested: {refund}</p>}
    {payment.data?.status === 'SUCCEEDED' && !refund && <button className="text-button" disabled={busy} onClick={requestRefund}>Request refund</button>}
  </div>
}
