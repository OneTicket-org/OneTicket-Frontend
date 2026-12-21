import { X } from 'lucide-react'
import { demoMode, getDemoControls } from '../../shared/api'
import { useQueryClient } from '@tanstack/react-query'
import { Workbench } from './Workbench'

export function OperationsPage() {
  const client = useQueryClient()
  return <section className="section page-section"><div className="eyebrow accent">DEVELOPMENT TOOLS</div><h1>API operations</h1>
    <p className="muted">Explore the documented contracts and send requests to available services.</p>
    {demoMode && <div className="demo-controls"><span>Demo data is stored in this browser.</span>
      <button className="text-button" onClick={async () => {
        if (window.confirm('Reset all local demo data?')) {
          await getDemoControls().reset()
          void client.invalidateQueries({ queryKey: ['api'] })
        }
      }}><X size={15} /> Reset demo data</button></div>}
    <Workbench />
  </section>
}
