import { useQuery } from '@tanstack/react-query'
import * as api from './api'

export const usageKeys = { all: ['usage'] as const }

export function useUsage({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: usageKeys.all,
    queryFn: ({ signal }) => api.getUsage(signal),
    enabled,
  })
}
