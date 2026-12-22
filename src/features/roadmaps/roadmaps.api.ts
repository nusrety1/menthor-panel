import { http } from '../../lib/api'
import { withoutEmptyValues } from '../../lib/params'
import type { DataResponse, PaginatedResponse } from '../../types/api'
import type { PanelRoadmap, PanelRoadmapExam } from '../../types/panel'

/** Students' exam roadmaps. Global administrators only; the API refuses the others. */
export interface RoadmapListParams {
  page: number
  per_page: number
  search?: string
  exam_format_id?: string
}

export async function fetchRoadmaps(params: RoadmapListParams): Promise<PaginatedResponse<PanelRoadmap>> {
  const { data } = await http.get<PaginatedResponse<PanelRoadmap>>('/panel/roadmaps', {
    params: withoutEmptyValues(params),
  })

  return data
}

export async function fetchRoadmapDetail(roadmapId: number): Promise<PanelRoadmap> {
  const { data } = await http.get<DataResponse<PanelRoadmap>>(`/panel/roadmaps/${roadmapId}`)

  return data.data
}

export async function fetchRoadmapExams(): Promise<PanelRoadmapExam[]> {
  const { data } = await http.get<DataResponse<PanelRoadmapExam[]>>('/panel/roadmaps/exams')

  return data.data
}
