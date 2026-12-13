import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as api from './api'

export const knowledgeKeys = { all: ['knowledge'] as const }

/** Indexing has no event of its own, so the list is read again while a text is pending. */
export const PENDING_POLL_MS = 3000

export function useKnowledge() {
  return useInfiniteQuery({
    queryKey: knowledgeKeys.all,
    queryFn: ({ pageParam, signal }) => api.listEntries(pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.next_cursor ?? undefined,
    refetchInterval: (query) =>
      query.state.data?.pages.some((page) => page.items.some((item) => item.status === 'pending'))
        ? PENDING_POLL_MS
        : false,
  })
}

function useKnowledgeMutation<TInput, TOutput>(mutationFn: (input: TInput) => Promise<TOutput>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: knowledgeKeys.all }),
  })
}

export const useCreateEntry = () => useKnowledgeMutation(api.createEntry)
export const useDeleteEntry = () => useKnowledgeMutation(api.deleteEntry)
