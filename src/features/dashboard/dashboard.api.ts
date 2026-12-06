import { http } from '../../lib/api'
import type { DataResponse } from '../../types/api'
import type { PanelDashboardStats } from '../../types/panel'

/**
 * Panel ana ekranındaki özet metrikler.
 *
 * Not: Bu uç (`GET /panel/dashboard`) backend tarafında hazır olana kadar 404
 * dönebilir; ekran bu durumu zarifçe karşılar.
 */
export async function fetchDashboard(): Promise<PanelDashboardStats> {
  const { data } = await http.get<DataResponse<PanelDashboardStats>>('/panel/dashboard')

  return data.data
}
