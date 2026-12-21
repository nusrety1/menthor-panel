import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { PanelSubjectPayload, PanelTopicPayload } from '../../types/panel'
import {
  fetchOrganizationSubjects,
  fetchSubjectCatalog,
  fetchTopics,
  saveSubject,
  saveTopic,
  updateOrganizationSubjects,
} from './subjects.api'

export const subjectKeys = {
  catalog: ['panel', 'subject-catalog'] as const,
  topics: (subjectId: number) => ['panel', 'subject-topics', subjectId] as const,
  organization: (organizationId: number | null) => ['panel', 'organization-subjects', organizationId] as const,
}

export function useSubjectCatalogQuery() {
  return useQuery({ queryKey: subjectKeys.catalog, queryFn: () => fetchSubjectCatalog() })
}

export function useTopicsQuery(subjectId: number) {
  return useQuery({ queryKey: subjectKeys.topics(subjectId), queryFn: () => fetchTopics(subjectId) })
}

export function useOrganizationSubjectsQuery(organizationId: number | null, enabled = true) {
  return useQuery({
    queryKey: subjectKeys.organization(organizationId),
    queryFn: () => fetchOrganizationSubjects(organizationId),
    enabled,
  })
}

/** Subjects feed pickers everywhere in the panel: every change refreshes them all. */
function useInvalidatePanel() {
  const queryClient = useQueryClient()

  return () => queryClient.invalidateQueries({ queryKey: ['panel'] })
}

export function useSaveSubjectMutation() {
  const invalidate = useInvalidatePanel()

  return useMutation({
    mutationFn: ({ subjectId, payload }: { subjectId: number | null; payload: PanelSubjectPayload }) => saveSubject(subjectId, payload),
    onSuccess: invalidate,
  })
}

export function useSaveTopicMutation() {
  const invalidate = useInvalidatePanel()

  return useMutation({
    mutationFn: ({ subjectId, topicId, payload }: { subjectId: number; topicId: number | null; payload: PanelTopicPayload }) =>
      saveTopic(topicId === null ? { subjectId, topicId: null } : { subjectId, topicId }, payload),
    onSuccess: invalidate,
  })
}

export function useUpdateOrganizationSubjectsMutation() {
  const invalidate = useInvalidatePanel()

  return useMutation({
    mutationFn: ({ organizationId, subjectIds }: { organizationId: number | null; subjectIds: number[] }) =>
      updateOrganizationSubjects(organizationId, subjectIds),
    onSuccess: invalidate,
  })
}
