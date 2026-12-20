import { http } from '../../lib/api'
import { withoutEmptyValues } from '../../lib/params'
import type { DataResponse, PaginatedResponse } from '../../types/api'
import type {
  PanelExam,
  PanelPaper,
  PanelStudent,
  PanelStudentCreatePayload,
  PanelStudentDetail,
  PanelStudentUpdatePayload,
} from '../../types/panel'

export interface StudentListParams {
  page: number
  per_page: number
  search?: string
  status?: string
  education_level?: string
  organization_id?: number
  affiliation?: string
  master_id?: number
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

export async function createStudent(payload: PanelStudentCreatePayload): Promise<PanelStudent> {
  const { data } = await http.post<DataResponse<PanelStudent>>('/panel/users', payload)

  return data.data
}

export async function fetchStudentExams(
  studentId: number,
  params: { page: number; per_page: number },
): Promise<PaginatedResponse<PanelExam>> {
  const { data } = await http.get<PaginatedResponse<PanelExam>>(`/panel/users/${studentId}/exams`, {
    params,
  })

  return data
}

export async function fetchStudentPapers(
  studentId: number,
  params: { page: number; per_page: number },
): Promise<PaginatedResponse<PanelPaper>> {
  const { data } = await http.get<PaginatedResponse<PanelPaper>>(`/panel/users/${studentId}/papers`, {
    params,
  })

  return data
}
