import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { PanelMasterPayload, PanelRosterStudentPayload } from '../../types/panel'
import {
  fetchRosterStudent,
  addRosterStudent,
  createMaster,
  deleteRosterStudent,
  fetchMasterDetail,
  fetchMasterExams,
  fetchMasterPapers,
  fetchMasters,
  fetchMasterStudents,
  updateMaster,
  updateRosterStudent,
  type MasterListParams,
  type MasterSubListParams,
} from './masters.api'

export const masterKeys = {
  all: ['panel', 'masters'] as const,
  list: (params: MasterListParams) => [...masterKeys.all, 'list', params] as const,
  detail: (masterId: number) => [...masterKeys.all, 'detail', masterId] as const,
  exams: (masterId: number, params: MasterSubListParams) =>
    [...masterKeys.all, 'detail', masterId, 'exams', params] as const,
  papers: (masterId: number, params: MasterSubListParams) =>
    [...masterKeys.all, 'detail', masterId, 'papers', params] as const,
  students: (masterId: number, search: string) =>
    [...masterKeys.all, 'detail', masterId, 'students', search] as const,
}

export function useMastersQuery(params: MasterListParams) {
  return useQuery({
    queryKey: masterKeys.list(params),
    queryFn: () => fetchMasters(params),
    placeholderData: keepPreviousData,
  })
}

/**
 * A short educator list for select boxes. `organizationId` narrows it for a
 * global administrator (an id, or `none` for independent educators); an
 * organization administrator is always limited to their own by the API.
 */
export function useMasterOptions(search: string, organizationId = '') {
  const params = { page: 1, per_page: 100, search, organization_id: organizationId }

  return useQuery({
    queryKey: masterKeys.list(params),
    queryFn: () => fetchMasters(params),
    placeholderData: keepPreviousData,
    select: (response) => response.data,
  })
}

export function useMasterDetailQuery(masterId: number | null) {
  return useQuery({
    queryKey: masterKeys.detail(masterId ?? 0),
    queryFn: () => fetchMasterDetail(masterId as number),
    enabled: masterId !== null,
  })
}

export function useMasterExamsQuery(masterId: number, params: MasterSubListParams) {
  return useQuery({
    queryKey: masterKeys.exams(masterId, params),
    queryFn: () => fetchMasterExams(masterId, params),
    placeholderData: keepPreviousData,
  })
}

export function useMasterPapersQuery(masterId: number, params: MasterSubListParams) {
  return useQuery({
    queryKey: masterKeys.papers(masterId, params),
    queryFn: () => fetchMasterPapers(masterId, params),
    placeholderData: keepPreviousData,
  })
}

export function useMasterStudentsQuery(masterId: number, search: string) {
  return useQuery({
    queryKey: masterKeys.students(masterId, search),
    queryFn: () => fetchMasterStudents(masterId, search),
    placeholderData: keepPreviousData,
  })
}

export function useSaveMasterMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ masterId, payload }: { masterId: number | null; payload: PanelMasterPayload }) =>
      masterId === null ? createMaster(payload) : updateMaster(masterId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['panel'] })
    },
  })
}

export function useAddRosterStudentMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ masterId, payload }: { masterId: number; payload: PanelRosterStudentPayload }) =>
      addRosterStudent(masterId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['panel'] })
    },
  })
}

export function useRosterStudentQuery(studentId: number | null) {
  return useQuery({
    queryKey: ['panel', 'roster-student', studentId ?? 0],
    queryFn: () => fetchRosterStudent(studentId as number),
    enabled: studentId !== null,
  })
}

export function useUpdateRosterStudentMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ studentId, payload }: { studentId: number; payload: PanelRosterStudentPayload }) =>
      updateRosterStudent(studentId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['panel'] })
    },
  })
}

export function useDeleteRosterStudentMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (studentId: number) => deleteRosterStudent(studentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['panel'] })
    },
  })
}
