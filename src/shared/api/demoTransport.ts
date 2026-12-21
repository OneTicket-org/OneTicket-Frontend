import type { Operation, Result, Values } from './contracts'

type DemoTransport = (operation: Operation, values: Values, body: unknown) => Promise<Result>
let transport: DemoTransport | undefined

export function configureDemoTransport(adapter: DemoTransport) {
  transport = adapter
}

export function getDemoTransport() {
  return transport
}
