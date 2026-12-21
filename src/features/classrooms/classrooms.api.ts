import { http } from '../../lib/api'
import { withoutEmptyValues } from '../../lib/params'
import type { DataResponse, PaginatedResponse } from '../../types/api'
import type { PanelClassroom, PanelClassroomPayload, PanelClassroomStudent } from '../../types/panel'

export interface ClassroomListParams {
  page: number
  per_page: number
  search?: string
  /** An organization id, or `none` for independent educators' classrooms. */
  organization_id?: string
  master_id?: string
}

/**
 * Which students the classroom form offers (one row per person):
 * the selected educators' students, the organization's students not yet in a
 * classroom, or all of the organization's students. Independent classrooms
 * only offer their educators' students.
 */
export type ClassroomCandidateFilter = 'masters' | 'unassigned' | 'all'

export interface ClassroomCandidateParams {
  organization_id: number | null
  master_ids: number[]
  classroom_id?: number | null
  filter: ClassroomCandidateFilter
}

export async function fetchClassrooms(params: ClassroomListParams): Promise<PaginatedResponse<PanelClassroom>> {
  const { data } = await http.get<PaginatedResponse<PanelClassroom>>('/panel/classrooms', {
    params: withoutEmptyValues(params),
  })

  return data
}

export async function fetchClassroomDetail(classroomId: number): Promise<PanelClassroom> {
  const { data } = await http.get<DataResponse<PanelClassroom>>(`/panel/classrooms/${classroomId}`)

  return data.data
}

export async function fetchClassroomCandidates(params: ClassroomCandidateParams): Promise<PanelClassroomStudent[]> {
  const { data } = await http.get<DataResponse<PanelClassroomStudent[]>>('/panel/classrooms/candidates', {
    params: {
      ...withoutEmptyValues({ organization_id: params.organization_id, classroom_id: params.classroom_id, filter: params.filter }),
      // axios sends arrays as `master_ids[]=1&master_ids[]=2`.
      master_ids: params.master_ids,
    },
  })

  return data.data
}

export async function createClassroom(payload: PanelClassroomPayload): Promise<PanelClassroom> {
  const { data } = await http.post<DataResponse<PanelClassroom>>('/panel/classrooms', payload)

  return data.data
}

export async function updateClassroom(classroomId: number, payload: PanelClassroomPayload): Promise<PanelClassroom> {
  const { data } = await http.put<DataResponse<PanelClassroom>>(`/panel/classrooms/${classroomId}`, payload)

  return data.data
}

export async function deleteClassroom(classroomId: number): Promise<void> {
  await http.delete(`/panel/classrooms/${classroomId}`)
}
