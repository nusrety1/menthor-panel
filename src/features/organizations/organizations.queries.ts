import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { PanelOrganizationPayload } from '../../types/panel'
import {
  createOrganization,
  fetchOrganizations,
  fetchOrganizationDetail,
  fetchSubjects,
  updateOrganization,
  type OrganizationListParams,
} from './organizations.api'

export const organizationKeys = {
  all: ['panel', 'organizations'] as const,
  list: (params: OrganizationListParams) => [...organizationKeys.all, 'list', params] as const,
  options: () => [...organizationKeys.all, 'options'] as const,
}

export function useOrganizationsQuery(params: OrganizationListParams) {
  return useQuery({
    queryKey: organizationKeys.list(params),
    queryFn: () => fetchOrganizations(params),
    placeholderData: keepPreviousData,
  })
}

/** Every organization, for select boxes. */
export function useOrganizationOptions() {
  return useQuery({
    queryKey: organizationKeys.options(),
    queryFn: async () => (await fetchOrganizations({ page: 1, per_page: 100 })).data,
    staleTime: 60_000,
  })
}

/**
 * Subjects for pickers and filters: the organization's subjects when one is
 * given (or the administrator belongs to one), otherwise every subject.
 */
export function useSubjectOptions(organizationId: number | null = null) {
  return useQuery({
    queryKey: ['panel', 'subjects', organizationId],
    queryFn: () => fetchSubjects(organizationId),
    staleTime: 5 * 60_000,
  })
}

export function useOrganizationDetailQuery(organizationId: number | null) {
  return useQuery({
    queryKey: ['panel', 'organizations', 'detail', organizationId ?? 0],
    queryFn: () => fetchOrganizationDetail(organizationId as number),
    enabled: organizationId !== null,
  })
}

export function useSaveOrganizationMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      organizationId,
      payload,
    }: {
      organizationId: number | null
      payload: PanelOrganizationPayload
    }) =>
      organizationId === null
        ? createOrganization(payload)
        : updateOrganization(organizationId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['panel'] })
    },
  })
}

/** A filter value (`''`, `'none'` or an id) as the organization of `useSubjectOptions`. */
export function organizationFilterId(value: string): number | null {
  const id = Number(value)

  return Number.isInteger(id) && id > 0 ? id : null
}
