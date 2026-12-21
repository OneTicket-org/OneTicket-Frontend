import { ArrowLeft, ArrowRight, MapPin, Search, SlidersHorizontal, Ticket as TicketIcon } from 'lucide-react'
import { type EventItem, type Page } from '../../shared/api'
import { useResource } from '../../shared/query/apiQueries'
import { Empty, ErrorNotice, Loading } from '../../shared/ui'
import { EventCard } from './EventCard'
import { useDiscoverFilters } from './useDiscoverFilters'

export function DiscoverPage({ open }: { open: (e: EventItem) => void }) {
  const { input, setInput, selectedGenre: genre, setSelectedGenre: setGenre, title, genre: filterGenre, cursor, search, setCursor } = useDiscoverFilters()
  const resource = useResource<Page<EventItem>>('listEvents', { title, genre: filterGenre, cursor, limit: '12' })
  const venues = useResource<Page<EventItem['venue']>>('listVenues', { limit: '100' })
  return <>
    <section className="hero">
      <div className="hero-lines" aria-hidden="true" />
      <div className="hero-content">
        <div className="eyebrow hero-label"><span /> LIVE EVENTS</div>
        <h1>Find your next<br /><em>front-row moment.</em></h1>
        <p>Discover events, choose your seats and keep every ticket in one place.</p>
      </div>
      <div className="hero-ticket" aria-hidden="true"><TicketIcon size={62} strokeWidth={1} /><span>ONE / ENTRY</span></div>
    </section>
    <section className="section">
      <div className="section-heading"><div><div className="eyebrow accent">EXPLORE</div><h2>Discover events</h2></div>
        <span className="subtle">Browse the catalogue</span></div>
      <form className="search-bar" onSubmit={search}>
        <label className="search-input"><Search size={19} /><input placeholder="Search events by title" value={input} onChange={e => setInput(e.target.value)} /></label>
        <label className="genre-input"><SlidersHorizontal size={17} /><select aria-label="Genre" value={genre} onChange={e => setGenre(e.target.value)}>
          <option value="">All genres</option>{['Classical', 'Electronic', 'Jazz', 'Rock', 'Pop', 'Opera'].map(g => <option key={g}>{g}</option>)}
        </select></label>
        <button className="primary">Search</button>
      </form>
      <ErrorNotice error={resource.error} retry={resource.refresh} />
      {resource.loading ? <Loading /> : resource.data && <>
        {resource.data.items.length ? <div className="event-grid">{resource.data.items.map((e, i) => <EventCard key={e.id} event={e} index={i} open={() => open(e)} />)}</div>
          : <Empty title="No events found">Try another search or clear the filters.</Empty>}
        <div className="pagination">
          {cursor && <button className="secondary" onClick={() => setCursor('')}><ArrowLeft size={16} /> First page</button>}
          {resource.data.nextCursor && <button className="secondary" onClick={() => setCursor(resource.data!.nextCursor!)}>Next <ArrowRight size={16} /></button>}
        </div>
      </>}
    </section>
    <section className="venue-strip"><MapPin size={21} /><div><strong>Venues</strong>
      <p>{venues.loading ? 'Loading venues…' : venues.error ? 'Venue information is currently unavailable.' : venues.data?.items.map(v => v.name + ' · ' + v.city).join('     /     ') || 'No venues available yet.'}</p>
    </div></section>
  </>
}
