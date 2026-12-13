import { request } from '@/shared/api/client'

export const WEEKDAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const
export type Weekday = (typeof WEEKDAYS)[number]

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  monday: 'Lunes',
  tuesday: 'Martes',
  wednesday: 'Miércoles',
  thursday: 'Jueves',
  friday: 'Viernes',
  saturday: 'Sábado',
  sunday: 'Domingo',
}

/** "HH:MM" in the time zone of the business. */
export interface TimeRange {
  start: string
  end: string
}

export interface Service {
  /** Missing on a service that was just added in the form: the API assigns it. */
  id?: string
  name: string
  duration_minutes: number
  /** Local currency without decimals. */
  price: number | null
  description: string
}

export interface Faq {
  question: string
  answer: string
}

export interface CompanySettings {
  id: string
  name: string
  timezone: string
  about: string
  faqs: Faq[]
  services: Service[]
  opening_hours: Partial<Record<Weekday, TimeRange[]>>
  booking: { min_notice_minutes: number; max_days_ahead: number }
  retention_days: number
  whatsapp_connected: boolean
}

export type CompanyPatch = Partial<Omit<CompanySettings, 'id' | 'whatsapp_connected'>>

export interface FaqSuggestion {
  id: string
  question: string
  conversation_id: string
  created_at: string
}

export const getCompany = (signal: AbortSignal) => request<CompanySettings>('/company', { signal })

export const updateCompany = (patch: CompanyPatch) =>
  request<CompanySettings>('/company', { method: 'PATCH', body: patch })

export const listFaqSuggestions = (signal: AbortSignal) =>
  request<FaqSuggestion[]>('/company/faq-suggestions', { signal })

export const dismissFaqSuggestion = (id: string) =>
  request<void>(`/company/faq-suggestions/${encodeURIComponent(id)}/dismiss`, { method: 'POST' })

/** Both roles may add one; with `suggestion_id` it also closes that suggestion. */
export const addFaq = (faq: Faq & { suggestion_id?: string }) =>
  request<Faq>('/company/faqs', { method: 'POST', body: faq })
