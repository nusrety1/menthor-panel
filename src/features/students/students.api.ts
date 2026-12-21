import { http } from '../../lib/api'
import { withoutEmptyValues } from '../../lib/params'
import type { DataResponse, PaginatedResponse } from '../../types/api'
import type {
  PanelExam,
  PanelPaper,
  PanelStudent,
  PanelStudentCreatePayload,
  PanelStudentDetail,
  PanelStudentRow,
  PanelStudentUpdatePayload,
} from '../../types/panel'

export interface StudentListParams {
  page: number
  per_page: number
  search?: string
  status?: string
  education_level?: string
  /** An organization id, or `none` for accounts without an organization. */
  organization_id?: number | 'none'
  affiliation?: string
  master_id?: number
  classroom_id?: number
}

export async function fetchStudents(
  params: StudentListParams,
): Promise<PaginatedResponse<PanelStudent>> {
  const { data } = await http.get<PaginatedResponse<PanelStudent>>('/panel/users', {
    params: withoutEmptyValues(params),
  })

  return data
}

export interface StudentRowParams extends StudentListParams {
  /** `with`: only app accounts, `without`: only records without an account. */
  account?: 'with' | 'without'
}

/**
 * The student list page: app accounts and the educators' roster records that
 * have no app account yet, in one list.
 */
export async function fetchStudentRows(params: StudentRowParams): Promise<PaginatedResponse<PanelStudentRow>> {
  const { data } = await http.get<PaginatedResponse<PanelStudentRow>>('/panel/users', {
    params: withoutEmptyValues({ ...params, include_records: 1 }),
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
