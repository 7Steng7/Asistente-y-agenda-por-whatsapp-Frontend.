import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { conversationKeys } from '@/features/conversations/queries'
import * as api from './api'

export const appointmentKeys = {
  all: ['appointments'] as const,
  range: (from: string, to: string) => ['appointments', 'range', from, to] as const,
  availability: (serviceId: string, date: string) =>
    ['appointments', 'availability', serviceId, date] as const,
}

export function useAppointments(from: string, to: string) {
  return useQuery({
    queryKey: appointmentKeys.range(from, to),
    queryFn: ({ signal }) => api.listAppointments(from, to, signal),
    placeholderData: keepPreviousData,
  })
}

export function useAvailability(serviceId: string, date: string) {
  return useQuery({
    queryKey: appointmentKeys.availability(serviceId, date),
    queryFn: ({ signal }) => api.getAvailability(serviceId, date, signal),
    enabled: Boolean(serviceId && date),
    // Slots go fast: always ask again when the picker opens.
    staleTime: 0,
  })
}

/** Refreshes also on error: a conflict means the slot was just taken. */
function useAppointmentMutation<TInput, TOutput>(mutationFn: (input: TInput) => Promise<TOutput>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: appointmentKeys.all })
      // The customer profile shows the next appointment.
      void queryClient.invalidateQueries({ queryKey: conversationKeys.all })
    },
  })
}

export const useCreateAppointment = () => useAppointmentMutation(api.createAppointment)
export const useRescheduleAppointment = () => useAppointmentMutation(api.rescheduleAppointment)
export const useCancelAppointment = () => useAppointmentMutation(api.cancelAppointment)
