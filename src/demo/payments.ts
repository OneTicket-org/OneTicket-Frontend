import { newKey, type Money, type Operation, type Result, type Values } from '../shared/api'
import { fail, find, type Payment } from './store'
import type { DemoContext } from './context'

export function handlePayments(op: Operation, v: Values, context: DemoContext): Result | undefined {
  const { s, b, number, event, hold, order, ticket, out } = context
  switch (op.id) {
    case 'createPayment': {
      const id = 'pay_' + newKey().replaceAll('-', '').slice(0, 20).toUpperCase()
      const payment: Payment = { id, orderId: Number(b.orderId), amount: b.amount as Money, status: 'PENDING', createdAt: new Date().toISOString() }
      s.payments.push(payment); return out(payment, 201)
    }
    case 'getPayment': return out(find(s.payments, p => p.id === v.paymentId))
    case 'requestRefund': {
      const payment = find(s.payments, p => p.id === v.paymentId)
      if (payment.status !== 'SUCCEEDED') return fail(409, 'Only successful payments can be refunded.')
      const refund = { id: 'rfd_' + newKey().replaceAll('-', '').slice(0, 20).toUpperCase(), paymentId: payment.id, status: 'PENDING' }
      s.refunds.push(refund); return out(refund, 201)
    }
    case 'getRefund': return out(find(s.refunds, r => r.id === v.refundId))
    default: return undefined
  }
}
