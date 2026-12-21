import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import App from './App'
import { createQueryClient } from './shared/query/apiQueries'
import { configureDemoControls, configureDemoTransport } from './shared/api'
import './styles.css'

const queryClient = createQueryClient()
configureDemoTransport(async (operation, values, body) => {
  const { mockCall } = await import('./demo/adapter')
  return mockCall(operation, values, body)
})
configureDemoControls({
  reset: async () => { const { resetDemo } = await import('./demo/store'); resetDemo() },
  settleOrder: async id => { const { settleDemoOrder } = await import('./demo/store'); settleDemoOrder(id) },
})
createRoot(document.getElementById('root')!).render(
  <StrictMode><QueryClientProvider client={queryClient}><BrowserRouter><App /></BrowserRouter></QueryClientProvider></StrictMode>,
)
