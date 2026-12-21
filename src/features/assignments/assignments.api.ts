import { http } from '../../lib/api'
import { withoutEmptyValues } from '../../lib/params'
import type { DataResponse, PaginatedResponse } from '../../types/api'
import type { PanelAssignment } from '../../types/panel'

/**
 * Homework (read only). An organization administrator gets their organization's;
 * a global administrator every educator's (`organization_id=none`: independent
 * educators only).
 */
export interface AssignmentListParams {
  page: number
  per_page: number
  search?: string
  organization_id?: string
  master_id?: string
  subject_id?: string
  status?: string
  due_from?: string
  due_to?: string
}

export async function fetchAssignments(params: AssignmentListParams): Promise<PaginatedResponse<PanelAssignment>> {
  const { data } = await http.get<PaginatedResponse<PanelAssignment>>('/panel/assignments', {
    params: withoutEmptyValues(params),
  })

  return data
}

export async function fetchAssignmentDetail(assignmentId: number): Promise<PanelAssignment> {
  const { data } = await http.get<DataResponse<PanelAssignment>>(`/panel/assignments/${assignmentId}`)

  return data.data
}
