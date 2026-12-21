import { useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import { OrderDialog } from './OrderDialog'

export function OrderRoute() {
  const { orderId } = useParams()
  const navigate = useNavigate()
  const client = useQueryClient()
  if (!orderId || !/^[1-9]\d*$/.test(orderId) || !Number.isSafeInteger(Number(orderId))) {
    return <div className="notice" role="alert">Order not found.</div>
  }
  return <OrderDialog id={Number(orderId)} close={() => navigate('/orders', { replace: true })}
    changed={() => { void client.invalidateQueries({ queryKey: ['api'] }) }} />
}
