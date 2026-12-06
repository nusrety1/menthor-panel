import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { PanelStudentUpdatePayload } from '../../types/panel'
import {
  fetchStudentDetail,
  fetchStudents,
  updateStudent,
  type StudentListParams,
} from './students.api'

export const studentKeys = {
  all: ['panel', 'students'] as const,
  list: (params: StudentListParams) => [...studentKeys.all, 'list', params] as const,
  detail: (studentId: number) => [...studentKeys.all, 'detail', studentId] as const,
}

export function useStudentsQuery(params: StudentListParams) {
  return useQuery({
    queryKey: studentKeys.list(params),
    queryFn: () => fetchStudents(params),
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
