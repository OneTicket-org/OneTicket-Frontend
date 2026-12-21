import type { EventItem, Operation, Result, Values } from '../shared/api'
import { fail, find, next, page } from './store'
import type { DemoContext } from './context'

export function handleCatalogue(op: Operation, v: Values, context: DemoContext): Result | undefined {
  const { s, b, number, event, hold, order, ticket, out } = context
  switch (op.id) {
    case 'listEvents': {
      let items = s.events.filter(e => (!v.title || e.title.toLowerCase().includes(v.title.toLowerCase())) &&
        (!v.genre || e.genre.toLowerCase().includes(v.genre.toLowerCase())) && (!v.city || e.venue.city.toLowerCase().includes(v.city.toLowerCase())) &&
        (!v.country || e.venue.country === v.country.toUpperCase()) && (!v.venueId || e.venue.id === number('venueId')) &&
        (!v.fromDate || Date.parse(e.startsAt) >= Date.parse(v.fromDate)) && (!v.toDate || Date.parse(e.startsAt) <= Date.parse(v.toDate)))
      if (v.sort?.includes('title')) items = [...items].sort((a, b) => a.title.localeCompare(b.title))
      return out(page(items, v))
    }
    case 'getEvent': return out(event())
    case 'listVenues': return out(page(s.venues.filter(x => (!v.city || x.city.toLowerCase().includes(v.city.toLowerCase())) && (!v.country || x.country === v.country.toUpperCase())), v))
    case 'getVenue': return out(find(s.venues, x => x.id === number('venueId')))
    case 'createVenue': {
      const venue = { id: next(s.venues), name: String(b.name), city: String(b.city), country: String(b.country), timeZone: String(b.timeZone) }
      s.venues.push(venue); return out(venue, 201)
    }
    case 'createEvent': case 'replaceEvent': case 'updateEvent': {
      const old = op.id === 'createEvent' ? undefined : event()
      const venue = b.venueId ? find(s.venues, x => x.id === Number(b.venueId)) : old?.venue
      if (!venue) return fail(400, 'A valid venue is required.')
      const item = { ...old, ...b, id: old?.id || next(s.events), venue } as EventItem
      if (!item.title || !item.genre || !Number.isFinite(Date.parse(item.startsAt)) || Date.parse(item.salesOpenAt) >= Date.parse(item.startsAt)) return fail(400, 'Check the event details and dates.')
      if (old) Object.assign(old, item)
      else s.events.push(item)
      return out(item, old ? 200 : 201)
    }
    case 'deleteEvent': s.events = s.events.filter(e => e.id !== event().id); return out(null, 204)
    default: return undefined
  }
}
