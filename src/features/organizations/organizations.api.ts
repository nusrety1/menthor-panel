import { http } from '../../lib/api'
import { withoutEmptyValues } from '../../lib/params'
import type { DataResponse, PaginatedResponse } from '../../types/api'
import type { PanelOrganization, PanelOrganizationPayload, PanelSubject } from '../../types/panel'

export interface OrganizationListParams {
  page: number
  per_page: number
  search?: string
}

export async function fetchOrganizations(
  params: OrganizationListParams,
): Promise<PaginatedResponse<PanelOrganization>> {
  const { data } = await http.get<PaginatedResponse<PanelOrganization>>('/panel/organizations', {
    params: withoutEmptyValues(params),
  })

  return data
}

export async function createOrganization(
  payload: PanelOrganizationPayload,
): Promise<PanelOrganization> {
  const { data } = await http.post<DataResponse<PanelOrganization>>('/panel/organizations', payload)

  return data.data
}

export async function updateOrganization(
  organizationId: number,
  payload: Partial<PanelOrganizationPayload>,
): Promise<PanelOrganization> {
  const { data } = await http.put<DataResponse<PanelOrganization>>(
    `/panel/organizations/${organizationId}`,
    payload,
  )

  return data.data
}

export async function fetchOrganizationDetail(organizationId: number): Promise<PanelOrganization> {
  const { data } = await http.get<DataResponse<PanelOrganization>>(`/panel/organizations/${organizationId}`)

  return data.data
}

/**
 * Subjects for pickers and filters. An organization administrator always gets
 * their organization's subjects; a global administrator every subject, or one
 * organization's when `organizationId` is given.
 */
export async function fetchSubjects(organizationId: number | null = null): Promise<PanelSubject[]> {
  const { data } = await http.get<DataResponse<PanelSubject[]>>('/panel/subjects', {
    params: withoutEmptyValues({ organization_id: organizationId }),
  })

  return data.data
}
