import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from './api'

export const teamKeys = { all: ['team'] as const }

export function useTeam() {
  return useQuery({ queryKey: teamKeys.all, queryFn: ({ signal }) => api.getTeam(signal) })
}

function useTeamMutation<TInput, TOutput>(mutationFn: (input: TInput) => Promise<TOutput>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: teamKeys.all }),
  })
}

export const useInvite = () => useTeamMutation(api.invite)
export const useRevokeInvitation = () => useTeamMutation(api.revokeInvitation)
export const useUpdateMember = () => useTeamMutation(api.updateMember)
