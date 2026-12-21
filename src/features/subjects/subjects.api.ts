import { http } from '../../lib/api'
import { withoutEmptyValues } from '../../lib/params'
import type { DataResponse } from '../../types/api'
import type {
  OrganizationSubjects,
  PanelSubjectAdmin,
  PanelSubjectPayload,
  PanelTopic,
  PanelTopicPayload,
} from '../../types/panel'

/** Main subjects (an organization administrator only gets the active ones). */
export async function fetchSubjectCatalog(search?: string): Promise<PanelSubjectAdmin[]> {
  const { data } = await http.get<DataResponse<PanelSubjectAdmin[]>>('/panel/subjects/catalog', {
    params: withoutEmptyValues({ search }),
  })

  return data.data
}

export async function saveSubject(subjectId: number | null, payload: PanelSubjectPayload): Promise<PanelSubjectAdmin> {
  const { data } =
    subjectId === null
      ? await http.post<DataResponse<PanelSubjectAdmin>>('/panel/subjects', payload)
      : await http.put<DataResponse<PanelSubjectAdmin>>(`/panel/subjects/${subjectId}`, payload)

  return data.data
}

export async function fetchTopics(subjectId: number): Promise<PanelTopic[]> {
  const { data } = await http.get<DataResponse<PanelTopic[]>>(`/panel/subjects/${subjectId}/topics`)

  return data.data
}

export async function saveTopic(
  target: { subjectId: number; topicId: null } | { subjectId: number; topicId: number },
  payload: PanelTopicPayload,
): Promise<PanelTopic> {
  const { data } =
    target.topicId === null
      ? await http.post<DataResponse<PanelTopic>>(`/panel/subjects/${target.subjectId}/topics`, payload)
      : await http.put<DataResponse<PanelTopic>>(`/panel/topics/${target.topicId}`, payload)

  return data.data
}

/** The organization's subjects; an organization administrator always gets their own. */
export async function fetchOrganizationSubjects(organizationId: number | null): Promise<OrganizationSubjects> {
  const { data } = await http.get<DataResponse<OrganizationSubjects>>('/panel/organization-subjects', {
    params: withoutEmptyValues({ organization_id: organizationId }),
  })

  return data.data
}

export async function updateOrganizationSubjects(organizationId: number | null, subjectIds: number[]): Promise<OrganizationSubjects> {
  const { data } = await http.put<DataResponse<OrganizationSubjects>>('/panel/organization-subjects', {
    organization_id: organizationId,
    subject_ids: subjectIds,
  })

  return data.data
}
