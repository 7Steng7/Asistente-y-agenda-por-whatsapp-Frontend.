import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import * as api from './api'

export const conversationKeys = {
  all: ['conversations'] as const,
  lists: ['conversations', 'list'] as const,
  counts: ['conversations', 'counts'] as const,
  one: (id: string) => ['conversations', 'one', id] as const,
}

export function useConversations(filters: api.ConversationFilters) {
  return useInfiniteQuery({
    queryKey: [...conversationKeys.lists, filters],
    queryFn: ({ pageParam, signal }) => api.listConversations(filters, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.next_cursor ?? undefined,
    placeholderData: keepPreviousData,
  })
}

export function useConversationCounts() {
  return useQuery({
    queryKey: conversationKeys.counts,
    queryFn: ({ signal }) => api.getConversationCounts(signal),
  })
}

export function useConversation(id: string) {
  return useQuery({
    queryKey: [...conversationKeys.one(id), 'detail'],
    queryFn: ({ signal }) => api.getConversation(id, signal),
  })
}

export function useMessages(id: string) {
  return useInfiniteQuery({
    queryKey: [...conversationKeys.one(id), 'messages'],
    queryFn: ({ pageParam, signal }) => api.listMessages(id, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.next_cursor ?? undefined,
  })
}

/** Refreshes also on error: a conflict means the screen is out of date. */
function useConversationMutation<TInput>(mutationFn: (input: TInput) => Promise<unknown>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: conversationKeys.all }),
  })
}

export const useSendMessage = (id: string) =>
  useConversationMutation((content: string) => api.sendMessage(id, content))

export const useTakeOver = (id: string) =>
  useConversationMutation<void>(() => api.takeOverConversation(id))

export const useRelease = (id: string) =>
  useConversationMutation<void>(() => api.releaseConversation(id))

export const useClose = (id: string) =>
  useConversationMutation<void>(() => api.closeConversation(id))
