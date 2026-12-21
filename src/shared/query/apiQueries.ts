import { useCallback } from 'react'
import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { call, operationById, type Result, type Values } from '../api'

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { staleTime: 15_000, retry: false, refetchOnWindowFocus: false }, mutations: { retry: false } },
  })
}

export function useResource<T>(id: string, values: Values = {}) {
  const query = useQuery({
    queryKey: ['api', id, values],
    queryFn: ({ signal }) => call<T>(id, values, undefined, { signal }).then(result => result.data),
  })
  const refresh = useCallback(() => { void query.refetch() }, [query.refetch])
  return { data: query.data ?? null, error: query.error, loading: query.isPending, fetching: query.isFetching, refresh }
}

type Action = { id: string; values: Values; body?: unknown; key?: string }
export function useApiAction() {
  const client = useQueryClient()
  const mutation = useMutation({
    mutationFn: (action: Action) => call(action.id, action.values, action.body, { key: action.key }),
    onSuccess: (_result, action) => {
      if (operationById(action.id).method !== 'GET') void client.invalidateQueries({ queryKey: ['api'] })
    },
  })
  const execute = useCallback(async <T = unknown,>(id: string, values: Values = {}, body?: unknown, options: { key?: string } = {}) => {
    return await mutation.mutateAsync({ id, values, body, key: options.key }) as Result<T>
  }, [mutation.mutateAsync])
  return execute
}
