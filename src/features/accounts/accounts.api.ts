import { http } from '../../lib/api'
import { withoutEmptyValues } from '../../lib/params'
import type { DataResponse, PaginatedResponse } from '../../types/api'
import type { PanelAccount, PanelAccountPayload } from '../../types/panel'

export interface AccountListParams {
  page: number
  per_page: number
  search?: string
  status?: string
  organization_id?: string
}

export async function fetchAccounts(
  params: AccountListParams,
): Promise<PaginatedResponse<PanelAccount>> {
  const { data } = await http.get<PaginatedResponse<PanelAccount>>('/panel/accounts', {
    params: withoutEmptyValues(params),
  })

  return data
}

export async function createAccount(payload: PanelAccountPayload): Promise<PanelAccount> {
  const { data } = await http.post<DataResponse<PanelAccount>>('/panel/accounts', payload)

  return data.data
}

export async function updateAccount(
  panelUserId: number,
  payload: Partial<PanelAccountPayload>,
): Promise<PanelAccount> {
  const { data } = await http.put<DataResponse<PanelAccount>>(
    `/panel/accounts/${panelUserId}`,
    payload,
  )

  return data.data
}
