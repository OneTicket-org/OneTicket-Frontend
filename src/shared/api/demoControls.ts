type DemoControls = {
  reset: () => Promise<void>
  settleOrder: (id: number) => Promise<void>
}
let controls: DemoControls | undefined
export function configureDemoControls(value: DemoControls) { controls = value }
export function getDemoControls(): DemoControls {
  if (!controls) throw new Error('Demo controls are not configured.')
  return controls
}
