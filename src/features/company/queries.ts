import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from './api'

export const companyKeys = {
  all: ['company'] as const,
  settings: ['company', 'settings'] as const,
  suggestions: ['company', 'faq-suggestions'] as const,
}

export function useCompany() {
  return useQuery({
    queryKey: companyKeys.settings,
    queryFn: ({ signal }) => api.getCompany(signal),
  })
}

export function useFaqSuggestions() {
  return useQuery({
    queryKey: companyKeys.suggestions,
    queryFn: ({ signal }) => api.listFaqSuggestions(signal),
  })
}

function useCompanyMutation<TInput, TOutput>(mutationFn: (input: TInput) => Promise<TOutput>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: companyKeys.all }),
  })
}

export const useUpdateCompany = () => useCompanyMutation(api.updateCompany)
export const useAddFaq = () => useCompanyMutation(api.addFaq)
export const useDismissSuggestion = () => useCompanyMutation(api.dismissFaqSuggestion)
