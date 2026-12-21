import { http } from '../../lib/api'
import { withoutEmptyValues } from '../../lib/params'
import type { DataResponse } from '../../types/api'
import type {
  CalendarEvent,
  CalendarEventPayload,
  CalendarSettingsPayload,
  CalendarSettingsValues,
  CalendarWarning,
} from '../../types/panel'

export interface CalendarListParams {
  /** Inclusive Istanbul dates, `YYYY-MM-DD`. */
  from: string
  to: string
  type?: string
  classroom_id?: string
  /** An organization id, or `none` for independent educators' events. */
  organization_id?: string
}

/** Save responses carry the conflict warnings next to the event. */
export interface CalendarSaveResult {
  event: CalendarEvent
  warnings: CalendarWarning[]
}

export async function fetchCalendarEvents(params: CalendarListParams): Promise<CalendarEvent[]> {
  const { data } = await http.get<DataResponse<CalendarEvent[]>>('/panel/calendar/events', {
    params: withoutEmptyValues(params),
  })

  return data.data
}

export async function fetchCalendarEvent(eventId: number): Promise<CalendarEvent> {
  const { data } = await http.get<DataResponse<CalendarEvent>>(`/panel/calendar/events/${eventId}`)

  return data.data
}

export async function saveCalendarEvent(eventId: number | null, payload: CalendarEventPayload): Promise<CalendarSaveResult> {
  const { data } =
    eventId === null
      ? await http.post<DataResponse<CalendarEvent> & { warnings?: CalendarWarning[] }>('/panel/calendar/events', payload)
      : await http.put<DataResponse<CalendarEvent> & { warnings?: CalendarWarning[] }>(`/panel/calendar/events/${eventId}`, payload)

  return { event: data.data, warnings: data.warnings ?? [] }
}

export async function deleteCalendarEvent(eventId: number): Promise<void> {
  await http.delete(`/panel/calendar/events/${eventId}`)
}

export async function checkCalendarEvent(payload: CalendarEventPayload): Promise<CalendarWarning[]> {
  const { data } = await http.post<DataResponse<{ warnings: CalendarWarning[] }>>('/panel/calendar/check', payload)

  return data.data.warnings
}

export async function fetchCalendarSettings(organizationId: number | null): Promise<CalendarSettingsPayload> {
  const { data } = await http.get<DataResponse<CalendarSettingsPayload>>('/panel/calendar/settings', {
    params: withoutEmptyValues({ organization_id: organizationId }),
  })

  return data.data
}

export async function updateCalendarSettings(
  organizationId: number | null,
  values: CalendarSettingsValues,
): Promise<CalendarSettingsPayload> {
  const { data } = await http.put<DataResponse<CalendarSettingsPayload>>('/panel/calendar/settings', {
    ...values,
    organization_id: organizationId,
  })

  return data.data
}

/** Downloads the visible range as an iCalendar file (Google / Apple / Outlook). */
export async function downloadCalendarIcs(params: CalendarListParams): Promise<void> {
  const response = await http.get<Blob>('/panel/calendar/export', {
    params: withoutEmptyValues(params),
    responseType: 'blob',
  })

  const url = URL.createObjectURL(response.data)
  const link = document.createElement('a')
  link.href = url
  link.download = `menthor-takvim-${params.from}.ics`
  link.click()
  URL.revokeObjectURL(url)
}
