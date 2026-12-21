import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { fetchAssignmentDetail, fetchAssignments, type AssignmentListParams } from './assignments.api'

export const assignmentKeys = {
  list: (params: AssignmentListParams) => ['panel', 'assignments', 'list', params] as const,
  detail: (assignmentId: number) => ['panel', 'assignments', 'detail', assignmentId] as const,
}

export function useAssignmentsQuery(params: AssignmentListParams) {
  return useQuery({
    queryKey: assignmentKeys.list(params),
    queryFn: () => fetchAssignments(params),
    placeholderData: keepPreviousData,
  })
}

export function useAssignmentDetailQuery(assignmentId: number) {
  return useQuery({
    queryKey: assignmentKeys.detail(assignmentId),
    queryFn: () => fetchAssignmentDetail(assignmentId),
  })
}
