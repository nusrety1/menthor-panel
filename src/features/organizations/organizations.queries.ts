import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { PanelOrganizationPayload } from '../../types/panel'
import {
  createOrganization,
  fetchOrganizations,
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

export function useSubjectOptions() {
  return useQuery({
    queryKey: ['panel', 'subjects'],
    queryFn: fetchSubjects,
    staleTime: 5 * 60_000,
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
