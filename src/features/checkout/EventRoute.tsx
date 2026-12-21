import { useLocation, useNavigate, useParams } from 'react-router-dom'
import type { EventItem } from '../../shared/api'
import { useResource } from '../../shared/query/apiQueries'
import { ErrorNotice, Loading, Modal } from '../../shared/ui'
import { EventDialog } from './EventDialog'

function EventContent({ id }: { id: string }) {
  const event = useResource<EventItem>('getEvent', { eventId: id })
  const navigate = useNavigate()
  const location = useLocation()
  const close = () => navigate('/discover' + location.search, { replace: true })
  if (event.loading || event.error || !event.data) return <Modal title="Event details" close={close}>
    <div className="dialog-body">{event.loading ? <Loading /> : <ErrorNotice error={event.error} retry={event.refresh} />}</div>
  </Modal>
  return <EventDialog event={event.data} close={close} onOrder={orderId => navigate('/orders/' + orderId, { replace: true })} />
}

export function EventRoute() {
  const { eventId } = useParams()
  if (!eventId || !/^[1-9]\d*$/.test(eventId)) return <div className="notice" role="alert">Event not found.</div>
  return <EventContent id={eventId} />
}
