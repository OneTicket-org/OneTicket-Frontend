import { ApiError, type Operation, type Result, type Values } from '../shared/api'
import { createContext } from './context'
import { handleCatalogue } from './catalogue'
import { handleInventory } from './inventory'
import { handlePayments } from './payments'
import { handleTicketing } from './ticketing'

const handlers = [handleCatalogue, handleInventory, handlePayments, handleTicketing]

export async function mockCall(op: Operation, values: Values, body: unknown): Promise<Result> {
  await new Promise(resolve => setTimeout(resolve, 120))
  const context = createContext(values, body)
  for (const handle of handlers) {
    const result = handle(op, values, context)
    if (result) return result
  }
  throw new ApiError('This operation is not available in the demo.', 501)
}
