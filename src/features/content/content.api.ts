import { http } from '../../lib/api'
import { withoutEmptyValues } from '../../lib/params'
import type { DataResponse, PaginatedResponse } from '../../types/api'
import type { PanelExam, PanelExamDetail, PanelPaper, PanelQuestion } from '../../types/panel'

export interface ExamListParams {
  page: number
  per_page: number
  search?: string
  owner_type?: string
  source?: string
  status?: string
  subject_id?: string
  organization_id?: string
}

export interface QuestionListParams {
  page: number
  per_page: number
  search?: string
  origin?: string
  owner_type?: string
  subject_id?: string
  difficulty?: string
  exam_id?: string
}

export async function fetchExams(params: ExamListParams): Promise<PaginatedResponse<PanelExam>> {
  const { data } = await http.get<PaginatedResponse<PanelExam>>('/panel/exams', {
    params: withoutEmptyValues(params),
  })

  return data
}

export async function fetchExamDetail(examId: number): Promise<PanelExamDetail> {
  const { data } = await http.get<DataResponse<PanelExamDetail>>(`/panel/exams/${examId}`)

  return data.data
}

export async function fetchQuestions(
  params: QuestionListParams,
): Promise<PaginatedResponse<PanelQuestion>> {
  const { data } = await http.get<PaginatedResponse<PanelQuestion>>('/panel/questions', {
    params: withoutEmptyValues(params),
  })

  return data
}

export async function fetchPaperDetail(paperId: number): Promise<PanelPaper> {
  const { data } = await http.get<DataResponse<PanelPaper>>(`/panel/papers/${paperId}`)

  return data.data
}
