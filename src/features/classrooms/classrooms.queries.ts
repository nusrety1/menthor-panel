import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { PanelClassroomPayload } from '../../types/panel'
import {
  createClassroom,
  deleteClassroom,
  fetchClassroomCandidates,
  fetchClassroomDetail,
  fetchClassrooms,
  updateClassroom,
  type ClassroomCandidateParams,
  type ClassroomListParams,
} from './classrooms.api'

export const classroomKeys = {
  all: ['panel', 'classrooms'] as const,
  list: (params: ClassroomListParams) => [...classroomKeys.all, 'list', params] as const,
  options: (organizationId: number | null) => [...classroomKeys.all, 'options', organizationId] as const,
  detail: (classroomId: number) => [...classroomKeys.all, 'detail', classroomId] as const,
  candidates: (params: ClassroomCandidateParams) => [...classroomKeys.all, 'candidates', params] as const,
}

export function useClassroomsQuery(params: ClassroomListParams) {
  return useQuery({
    queryKey: classroomKeys.list(params),
    queryFn: () => fetchClassrooms(params),
    placeholderData: keepPreviousData,
  })
}

/**
 * The classrooms of one organization (or, for `null`, the independent
 * educators' classrooms), for select boxes.
 */
export function useClassroomOptions(organizationId: number | null, enabled = true) {
  return useQuery({
    queryKey: classroomKeys.options(organizationId),
    queryFn: async () =>
      (
        await fetchClassrooms({
          page: 1,
          per_page: 100,
          organization_id: organizationId === null ? 'none' : String(organizationId),
        })
      ).data,
    staleTime: 30_000,
    enabled,
  })
}

export function useClassroomDetailQuery(classroomId: number | null) {
  return useQuery({
    queryKey: classroomKeys.detail(classroomId ?? 0),
    queryFn: () => fetchClassroomDetail(classroomId as number),
    enabled: classroomId !== null,
  })
}

export function useClassroomCandidatesQuery(params: ClassroomCandidateParams, enabled: boolean) {
  return useQuery({
    queryKey: classroomKeys.candidates(params),
    queryFn: () => fetchClassroomCandidates(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useSaveClassroomMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ classroomId, payload }: { classroomId: number | null; payload: PanelClassroomPayload }) =>
      classroomId === null ? createClassroom(payload) : updateClassroom(classroomId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['panel'] })
    },
  })
}

export function useDeleteClassroomMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (classroomId: number) => deleteClassroom(classroomId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['panel'] })
    },
  })
}
