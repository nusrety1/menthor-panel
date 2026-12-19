import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  fetchExamDetail,
  fetchExams,
  fetchPaperDetail,
  fetchQuestions,
  type ExamListParams,
  type QuestionListParams,
} from './content.api'

export const contentKeys = {
  exams: (params: ExamListParams) => ['panel', 'exams', 'list', params] as const,
  exam: (examId: number) => ['panel', 'exams', 'detail', examId] as const,
  questions: (params: QuestionListParams) => ['panel', 'questions', 'list', params] as const,
  paper: (paperId: number) => ['panel', 'papers', 'detail', paperId] as const,
}

export function useExamsQuery(params: ExamListParams) {
  return useQuery({
    queryKey: contentKeys.exams(params),
    queryFn: () => fetchExams(params),
    placeholderData: keepPreviousData,
  })
}

export function useExamDetailQuery(examId: number) {
  return useQuery({
    queryKey: contentKeys.exam(examId),
    queryFn: () => fetchExamDetail(examId),
  })
}

export function useQuestionsQuery(params: QuestionListParams) {
  return useQuery({
    queryKey: contentKeys.questions(params),
    queryFn: () => fetchQuestions(params),
    placeholderData: keepPreviousData,
  })
}

export function usePaperDetailQuery(paperId: number) {
  return useQuery({
    queryKey: contentKeys.paper(paperId),
    queryFn: () => fetchPaperDetail(paperId),
  })
}
