import { http } from '../../lib/api'
import type { DataResponse, PanelAuthPayload, SuccessPayload } from '../../types/api'
import type { PanelUser } from '../../types/panel'
import type { LoginInput } from './useAuth'

export async function loginRequest(input: LoginInput): Promise<PanelAuthPayload> {
  const { data } = await http.post<DataResponse<PanelAuthPayload>>('/panel/auth/login', input)

  return data.data
}

export async function meRequest(): Promise<PanelUser> {
  const { data } = await http.get<DataResponse<PanelUser>>('/panel/auth/me')

  return data.data
}

export async function logoutRequest(): Promise<void> {
  await http.post<DataResponse<SuccessPayload>>('/panel/auth/logout')
}
