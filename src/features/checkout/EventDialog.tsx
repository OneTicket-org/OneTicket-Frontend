import { CalendarDays, Clock3, MapPin, ArrowRight } from 'lucide-react'
import { dateLabel, money, type EventItem } from '../../shared/api'
import { Empty, ErrorNotice, EventArt, Loading, Modal } from '../../shared/ui'
import { useCheckout } from './useCheckout'

export function EventDialog(props: { event: EventItem; close: () => void; onOrder: (id: number) => void }) {
  const { event } = props
  const { seats, loading, error, selected, holds, busy, total, checkout, release, attemptClose, toggleSeat, retry } = useCheckout(props)
  return <Modal title="Select your seats" close={attemptClose}>
    <div className="dialog-body">
      <div className="event-summary"><EventArt genre={event.genre} compact /><div><span className="tag">{event.genre}</span><h3>{event.title}</h3>
        <p className="meta"><CalendarDays size={15} /> {dateLabel(event.startsAt, event.venue.timeZone)}</p>
        <p className="meta"><MapPin size={15} /> {event.venue.name}</p></div></div>
      <ErrorNotice error={error} retry={retry} />
      {loading ? <Loading label="Loading seat map…" /> : <>
        <div className="seat-legend"><span><i className="free" /> Available</span><span><i className="chosen" /> Selected</span><span><i className="taken" /> Unavailable</span></div>
        <div className="stage-line">STAGE</div>
        <div className="seat-grid">{seats.map(s => <button key={s.id} title={s.label + ' · ' + money(s.price) + ' · ' + s.state}
          aria-label={s.label + ', ' + money(s.price) + ', ' + s.state} aria-pressed={selected.includes(s.id)}
          disabled={busy || !!holds.length || (s.state !== 'FREE' && !selected.includes(s.id))}
          className={'seat ' + (selected.includes(s.id) ? 'chosen' : s.state === 'FREE' ? 'free' : 'taken')}
          onClick={() => toggleSeat(s.id)}>{s.label}</button>)}</div>
        {!seats.length && <Empty title="No seats available">The seat map may not be configured yet.</Empty>}
      </>}
      <div className="checkout-bar"><div><strong>{selected.length} seat{selected.length === 1 ? '' : 's'} selected</strong><p>{money({ amount: total.toFixed(2), currency: seats[0]?.price.currency || 'EUR' })}</p></div>
        <button className="primary" disabled={!selected.length || busy || loading} onClick={checkout}>{busy ? 'Processing…' : 'Continue to order'} <ArrowRight size={17} /></button></div>
      {!!holds.length && <div className="row-between"><small><Clock3 size={14} /> Holds expire automatically.</small><button className="text-button" disabled={busy} onClick={release}>Release holds</button></div>}
    </div>
  </Modal>
}
