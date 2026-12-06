import { useQuery } from '@tanstack/react-query'
import { fetchDashboard } from './dashboard.api'

export const dashboardKeys = {
  stats: ['panel', 'dashboard'] as const,
}

export function useDashboardQuery() {
  return useQuery({
    queryKey: dashboardKeys.stats,
    queryFn: fetchDashboard,
  })
}
