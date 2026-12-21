import { ArrowRight, CalendarDays, MapPin } from 'lucide-react'
import { dateLabel, type EventItem } from '../../shared/api'
import { EventArt } from '../../shared/ui'

export function EventCard({ event, open, index }: { event: EventItem; open: () => void; index: number }) {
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
