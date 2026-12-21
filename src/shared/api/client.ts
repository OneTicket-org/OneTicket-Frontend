import { operations } from './catalogue'
import { apiBase, demoMode } from './config'
import { getDemoTransport } from './demoTransport'
import type { Operation, Result, Values } from './contracts'

export class ApiError extends Error {
  status: number
  code?: string
  fields: string[]
  constructor(message: string, status = 0, code?: string, fields: string[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fields = fields
  }
}
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected error occurred.'
}
export function newKey(): string {
  return globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2)
}
export function operationById(id: string): Operation {
  const op = operations.find(item => item.id === id)
  if (!op) throw new ApiError('Unknown operation.')
  return op
}
export function buildUrl(op: Operation, values: Values): string {
  let path = op.path.replace(/\{([^}]+)\}/g, (_, key: string) => {
    if (!values[key]?.trim()) throw new ApiError('Enter ' + key + ' before continuing.')
    return encodeURIComponent(values[key].trim())
  })
  const query = new URLSearchParams()
  for (const p of op.params.filter(p => p.in === 'query')) {
    if (values[p.name]?.trim()) query.set(p.name, values[p.name].trim())
  }
  if (query.size) path += '?' + query.toString()
  return apiBase + path
}
function problemError(status: number, body: unknown): ApiError {
  const p = body && typeof body === 'object' ? body as Record<string, unknown> : {}
  const raw = Array.isArray(p.errors) ? p.errors : Array.isArray(p.violations) ? p.violations : []
  const fields = raw.map(v => {
    if (typeof v === 'string') return v
    const item = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>
    return [item.field || item.name || item.path, item.message || item.detail || item.reason].filter(Boolean).join(': ')
  }).filter(Boolean)
  const fallback: Record<number, string> = {
    400: 'Please check the request details.', 401: 'This request requires a signed-in session.',
    403: 'You do not have permission for this action.', 404: 'The requested resource is unavailable.',
    409: 'The resource has changed or is no longer available.', 412: 'The resource changed. Refresh it and try again.',
    429: 'Too many requests. Please try again later.', 501: 'This operation is not implemented yet.',
    503: 'The service is temporarily unavailable.',
  }
  return new ApiError(String(p.detail || p.title || fallback[status] || 'The request failed.'), status, typeof p.code === 'string' ? p.code : undefined, fields)
}
export async function call<T = unknown>(
  id: string, values: Values = {}, body?: unknown, options: { key?: string; signal?: AbortSignal } = {},
): Promise<Result<T>> {
  const op = operationById(id)
  if (op.internal) throw new ApiError('This operation is reserved for internal services.')
  const url = buildUrl(op, values)
  if (demoMode) {
    const adapter = getDemoTransport()
    if (!adapter) throw new ApiError('The demo adapter has not been configured.')
    return await adapter(op, values, body) as Result<T>
  }
  const headers = new Headers({ Accept: 'application/json, application/problem+json' })
  if (body !== undefined) headers.set('Content-Type', op.contentType || 'application/json')
  for (const p of op.params.filter(p => p.in === 'header')) {
    const value = p.name.toLowerCase() === 'idempotency-key' ? options.key || newKey() : values[p.name]
    if (value) headers.set(p.name, value)
  }
  const controller = new AbortController()
  const abort = () => controller.abort()
  if (options.signal?.aborted) controller.abort()
  options.signal?.addEventListener('abort', abort, { once: true })
  const timer = window.setTimeout(abort, 15000)
  try {
    const response = await fetch(url, { method: op.method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: controller.signal })
    const text = await response.text()
    let data: unknown = null
    if (text) {
      try { data = JSON.parse(text) } catch {
        if (response.ok) throw new ApiError('The gateway returned an unexpected response.', 502)
        data = { detail: text.slice(0, 500) }
      }
    }
    if (!response.ok && response.status !== 304) throw problemError(response.status, data)
    return { data: data as T, status: response.status, etag: response.headers.get('ETag'), location: response.headers.get('Location') }
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (controller.signal.aborted) throw new ApiError('The request timed out or was cancelled. Check the service and try again.')
    throw new ApiError('Cannot reach the gateway. Check that it is running and try again.')
  } finally {
    window.clearTimeout(timer)
    options.signal?.removeEventListener('abort', abort)
  }
}
