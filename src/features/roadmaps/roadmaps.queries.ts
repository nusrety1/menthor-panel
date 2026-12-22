import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { fetchRoadmapDetail, fetchRoadmapExams, fetchRoadmaps, type RoadmapListParams } from './roadmaps.api'

export function useRoadmapsQuery(params: RoadmapListParams) {
  return useQuery({
    queryKey: ['panel', 'roadmaps', 'list', params],
    queryFn: () => fetchRoadmaps(params),
    placeholderData: keepPreviousData,
  })
}

export function useRoadmapDetailQuery(roadmapId: number) {
  return useQuery({
    queryKey: ['panel', 'roadmaps', 'detail', roadmapId],
    queryFn: () => fetchRoadmapDetail(roadmapId),
  })
}

export function useRoadmapExamsQuery() {
  return useQuery({
    queryKey: ['panel', 'roadmaps', 'exams'],
    queryFn: fetchRoadmapExams,
    staleTime: 60_000,
  })
}
