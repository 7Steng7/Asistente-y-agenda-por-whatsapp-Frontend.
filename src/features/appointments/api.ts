import { request } from '@/shared/api/client'

export type AppointmentStatus = 'confirmed' | 'rescheduled' | 'cancelled'

export interface Appointment {
  id: string
  contact_id: string
  contact_name: string | null
  service_id: string
  service_name: string
  starts_at: string
  ends_at: string
  status: AppointmentStatus
  created_by: 'assistant' | 'staff'
  created_by_name: string | null
  conversation_id: string | null
}

export interface Availability {
  service_id: string
  date: string
  /** UTC instants where the service fits. */
  starts: string[]
}

/** `from` and `to` are instants; the API accepts up to 62 days. */
export const listAppointments = (from: string, to: string, signal: AbortSignal) =>
  request<Appointment[]>('/appointments', { query: { from, to }, signal })

export const getAvailability = (serviceId: string, date: string, signal: AbortSignal) =>
  request<Availability>('/availability', { query: { service_id: serviceId, date }, signal })

export const createAppointment = (input: {
  contact_id: string
  service_id: string
  starts_at: string
}) => request<Appointment>('/appointments', { method: 'POST', body: input })

const path = (id: string) => `/appointments/${encodeURIComponent(id)}`

export const rescheduleAppointment = ({ id, starts_at }: { id: string; starts_at: string }) =>
  request<Appointment>(path(id), { method: 'PATCH', body: { starts_at } })

export const cancelAppointment = (id: string) => request<void>(path(id), { method: 'DELETE' })
