import { http } from '../../lib/api'
import { withoutEmptyValues } from '../../lib/params'
import type { DataResponse, PaginatedResponse } from '../../types/api'
import type {
  PanelExam,
  PanelMaster,
  PanelMasterDetail,
  PanelMasterPayload,
  PanelPaper,
  PanelRosterStudent,
  PanelRosterStudentPayload,
} from '../../types/panel'

export interface MasterListParams {
  page: number
  per_page: number
  search?: string
  status?: string
  organization_id?: string
  subject_id?: string
}

export interface MasterSubListParams {
  page: number
  per_page: number
  search?: string
  source?: string
  status?: string
  exam_id?: number
  student_id?: number
}

export async function fetchMasters(params: MasterListParams): Promise<PaginatedResponse<PanelMaster>> {
  const { data } = await http.get<PaginatedResponse<PanelMaster>>('/panel/masters', {
    params: withoutEmptyValues(params),
  })

  return data
}

export async function fetchMasterDetail(masterId: number): Promise<PanelMasterDetail> {
  const { data } = await http.get<DataResponse<PanelMasterDetail>>(`/panel/masters/${masterId}`)

  return data.data
}

export async function createMaster(payload: PanelMasterPayload): Promise<PanelMaster> {
  const { data } = await http.post<DataResponse<PanelMaster>>('/panel/masters', payload)

  return data.data
}

export async function updateMaster(masterId: number, payload: PanelMasterPayload): Promise<PanelMaster> {
  const { data } = await http.put<DataResponse<PanelMaster>>(`/panel/masters/${masterId}`, payload)

  return data.data
}

/** Downloads the educator's graduation certificate through the authenticated client. */
export async function downloadMasterCertificate(masterId: number): Promise<void> {
  const response = await http.get<Blob>(`/panel/masters/${masterId}/certificate`, {
    responseType: 'blob',
  })

  const disposition = String(response.headers['content-disposition'] ?? '')
  const match = /filename="?([^";]+)"?/i.exec(disposition)
  const url = URL.createObjectURL(response.data)
  const link = document.createElement('a')
  link.href = url
  link.download = match?.[1] ?? `diploma-${masterId}`
  link.click()
  URL.revokeObjectURL(url)
}

export async function fetchMasterExams(
  masterId: number,
  params: MasterSubListParams,
): Promise<PaginatedResponse<PanelExam>> {
  const { data } = await http.get<PaginatedResponse<PanelExam>>(`/panel/masters/${masterId}/exams`, {
    params: withoutEmptyValues(params),
  })

  return data
}

export async function fetchMasterPapers(
  masterId: number,
  params: MasterSubListParams,
): Promise<PaginatedResponse<PanelPaper>> {
  const { data } = await http.get<PaginatedResponse<PanelPaper>>(`/panel/masters/${masterId}/papers`, {
    params: withoutEmptyValues(params),
  })

  return data
}

export async function fetchMasterStudents(
  masterId: number,
  search?: string,
): Promise<PanelRosterStudent[]> {
  const { data } = await http.get<DataResponse<PanelRosterStudent[]>>(
    `/panel/masters/${masterId}/students`,
    { params: withoutEmptyValues({ search }) },
  )

  return data.data
}

export async function fetchRosterStudent(studentId: number): Promise<PanelRosterStudent> {
  const { data } = await http.get<DataResponse<PanelRosterStudent>>(`/panel/students/${studentId}`)

  return data.data
}

export async function addRosterStudent(
  masterId: number,
  payload: PanelRosterStudentPayload,
): Promise<PanelRosterStudent> {
  const { data } = await http.post<DataResponse<PanelRosterStudent>>(
    `/panel/masters/${masterId}/students`,
    payload,
  )

  return data.data
}

export async function updateRosterStudent(
  studentId: number,
  payload: PanelRosterStudentPayload,
): Promise<PanelRosterStudent> {
  const { data } = await http.put<DataResponse<PanelRosterStudent>>(`/panel/students/${studentId}`, payload)

  return data.data
}

export async function deleteRosterStudent(studentId: number): Promise<void> {
  await http.delete(`/panel/students/${studentId}`)
}
