import { useSearchParams } from 'react-router-dom'
import type { Page } from '../api'
import { useResource } from './apiQueries'

export function usePagedResource<T>(operation: string, limit = 20) {
  const [params, setParams] = useSearchParams()
  const cursor = params.get('cursor') || ''
  const resource = useResource<Page<T>>(operation, { cursor, limit: String(limit) })
  function setCursor(value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set('cursor', value)
    else next.delete('cursor')
    setParams(next)
  }
  return { ...resource, cursor, setCursor }
}
