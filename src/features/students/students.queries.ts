import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { PanelStudentCreatePayload, PanelStudentUpdatePayload } from '../../types/panel'
import {
  createStudent,
  fetchStudentExams,
  fetchStudentPapers,
  fetchStudentDetail,
  fetchStudentRows,
  fetchStudents,
  updateStudent,
  type StudentListParams,
  type StudentRowParams,
} from './students.api'

export const studentKeys = {
  all: ['panel', 'students'] as const,
  list: (params: StudentListParams) => [...studentKeys.all, 'list', params] as const,
  rows: (params: StudentRowParams) => [...studentKeys.all, 'rows', params] as const,
  detail: (studentId: number) => [...studentKeys.all, 'detail', studentId] as const,
}

export function useStudentsQuery(params: StudentListParams) {
  return useQuery({
    queryKey: studentKeys.list(params),
    queryFn: () => fetchStudents(params),
    placeholderData: keepPreviousData,
  })
}

/** Accounts and records without an account, for the student list page. */
export function useStudentRowsQuery(params: StudentRowParams) {
  return useQuery({
    queryKey: studentKeys.rows(params),
    queryFn: () => fetchStudentRows(params),
    placeholderData: keepPreviousData,
  })
}

export function useStudentDetailQuery(studentId: number | null) {
  return useQuery({
    queryKey: studentKeys.detail(studentId ?? 0),
    queryFn: () => fetchStudentDetail(studentId as number),
    enabled: studentId !== null,
  })
}

export function useUpdateStudentMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      studentId,
      payload,
    }: {
      studentId: number
      payload: PanelStudentUpdatePayload
    }) => updateStudent(studentId, payload),
    onSuccess: () => {
      // The change can affect both the student list/detail and the dashboard metrics.
      queryClient.invalidateQueries({ queryKey: ['panel'] })
    },
  })
}

export function useCreateStudentMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: PanelStudentCreatePayload) => createStudent(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['panel'] })
    },
  })
}

export function useStudentExamsQuery(studentId: number, page: number) {
  return useQuery({
    queryKey: [...studentKeys.detail(studentId), 'exams', page],
    queryFn: () => fetchStudentExams(studentId, { page, per_page: 15 }),
    placeholderData: keepPreviousData,
  })
}

export function useStudentPapersQuery(studentId: number, page: number) {
  return useQuery({
    queryKey: [...studentKeys.detail(studentId), 'papers', page],
    queryFn: () => fetchStudentPapers(studentId, { page, per_page: 15 }),
    placeholderData: keepPreviousData,
  })
}
