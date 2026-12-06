import { http } from '../../lib/api'
import type { DataResponse, PaginatedResponse } from '../../types/api'
import type { PanelStudent, PanelStudentDetail, PanelStudentUpdatePayload } from '../../types/panel'

export interface StudentListParams {
  page: number
  per_page: number
  search?: string
  status?: string
  education_level?: string
  organization_id?: number
}

export async function fetchStudents(
  params: StudentListParams,
): Promise<PaginatedResponse<PanelStudent>> {
  const { data } = await http.get<PaginatedResponse<PanelStudent>>('/panel/users', {
    params: withoutEmptyValues(params),
  })

  return data
}

export async function fetchStudentDetail(studentId: number): Promise<PanelStudentDetail> {
  const { data } = await http.get<DataResponse<PanelStudentDetail>>(`/panel/users/${studentId}`)

  return data.data
}

export async function updateStudent(
  studentId: number,
  payload: PanelStudentUpdatePayload,
): Promise<PanelStudent> {
  const { data } = await http.put<DataResponse<PanelStudent>>(`/panel/users/${studentId}`, payload)

  return data.data
}

function withoutEmptyValues(params: StudentListParams): Record<string, string | number> {
  const result: Record<string, string | number> = {}

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') {
      continue
    }

    result[key] = value
  }

  return result
}
