import { useEffect } from 'react'
import { ArrowDown, Compass, Ticket as TicketIcon, Tickets, Wrench } from 'lucide-react'
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { demoMode } from './shared/api'
import { RouteBoundary } from './shared/ui/RouteBoundary'
import { DiscoverPage } from './features/discover/DiscoverPage'
import { EventRoute } from './features/checkout/EventRoute'
import { OrdersPage } from './features/orders/OrdersPage'
import { OrderRoute } from './features/orders/OrderRoute'
import { TicketsPage } from './features/tickets/TicketsPage'
import { TicketRoute } from './features/tickets/TicketRoute'
import { OperationsPage } from './features/operations/OperationsPage'

const navigation = [
  { label: 'Discover', path: '/discover', icon: Compass },
  { label: 'Orders', path: '/orders', icon: Tickets },
  { label: 'Tickets', path: '/tickets', icon: TicketIcon },
  { label: 'Operations', path: '/operations', icon: Wrench },
]

function NotFound() {
  return <section className="empty"><h1>Page not found</h1><p>The requested page does not exist.</p>
    <Link className="secondary" to="/discover">Back to events</Link></section>
}

export default function App() {
  const location = useLocation()
  const navigate = useNavigate()
  useEffect(() => {
    const section = navigation.find(item => location.pathname.startsWith(item.path))?.label
      || (location.pathname.startsWith('/events/') ? 'Discover' : 'OneTicket')
    document.title = section + ' — OneTicket'
  }, [location.pathname])
  const discover = <DiscoverPage open={event => navigate('/events/' + event.id + location.search)} />
  const orders = <OrdersPage open={id => navigate('/orders/' + id)} />
  const tickets = <TicketsPage open={id => navigate('/tickets/' + encodeURIComponent(id))} />
  return <><header className="topbar"><div className="top-inner">
    <Link className="brand-button" to="/discover" aria-label="OneTicket home">
      <div className="brand"><span className="brand-icon"><TicketIcon size={23} strokeWidth={2.2} /></span><span>One<span className="brand-light">Ticket</span></span></div>
    </Link>
    <nav aria-label="Main navigation">{navigation.map(({ label, path, icon: Icon }) =>
      <NavLink key={path} to={path} className={({ isActive }) => isActive || (path === '/discover' && location.pathname.startsWith('/events/')) ? 'active' : ''}>
        <Icon size={17} /> {label}
      </NavLink>)}</nav>
    <span className="mode"><i /> {demoMode ? 'Demo workspace' : 'Gateway mode'}</span>
  </div></header>
    <main className="main">
      <RouteBoundary key={location.pathname}>
        <Routes>
          <Route path="/" element={<Navigate to="/discover" replace />} />
          <Route path="/discover" element={discover} />
          <Route path="/events/:eventId" element={<>{discover}<EventRoute /></>} />
          <Route path="/orders" element={orders} />
          <Route path="/orders/:orderId" element={<>{orders}<OrderRoute /></>} />
          <Route path="/tickets" element={tickets} />
          <Route path="/tickets/:ticketId" element={<>{tickets}<TicketRoute /></>} />
          <Route path="/operations" element={<OperationsPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </RouteBoundary>
    </main>
    <footer><span>OneTicket</span><span>Events & ticketing workspace</span><ArrowDown size={14} /></footer>
  </>
}
