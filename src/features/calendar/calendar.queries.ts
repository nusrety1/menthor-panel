import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CalendarEventPayload, CalendarSettingsValues } from '../../types/panel'
import {
  deleteCalendarEvent,
  fetchCalendarEvents,
  fetchCalendarSettings,
  saveCalendarEvent,
  updateCalendarSettings,
  type CalendarListParams,
} from './calendar.api'

export const calendarKeys = {
  all: ['panel', 'calendar'] as const,
  events: (params: CalendarListParams) => [...calendarKeys.all, 'events', params] as const,
  settings: (organizationId: number | null) => [...calendarKeys.all, 'settings', organizationId] as const,
}

export function useCalendarEventsQuery(params: CalendarListParams) {
  return useQuery({
    queryKey: calendarKeys.events(params),
    queryFn: () => fetchCalendarEvents(params),
    placeholderData: keepPreviousData,
  })
}

export function useCalendarSettingsQuery(organizationId: number | null, enabled: boolean) {
  return useQuery({
    queryKey: calendarKeys.settings(organizationId),
    queryFn: () => fetchCalendarSettings(organizationId),
    enabled,
  })
}

export function useSaveCalendarEventMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ eventId, payload }: { eventId: number | null; payload: CalendarEventPayload }) =>
      saveCalendarEvent(eventId, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: calendarKeys.all }),
  })
}

export function useDeleteCalendarEventMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (eventId: number) => deleteCalendarEvent(eventId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: calendarKeys.all }),
  })
}

export function useUpdateCalendarSettingsMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ organizationId, values }: { organizationId: number | null; values: CalendarSettingsValues }) =>
      updateCalendarSettings(organizationId, values),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: calendarKeys.all }),
  })
}
