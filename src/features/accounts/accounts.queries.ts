import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { PanelAccountPayload } from '../../types/panel'
import {
  createAccount,
  fetchAccounts,
  updateAccount,
  type AccountListParams,
} from './accounts.api'

export const accountKeys = {
  all: ['panel', 'accounts'] as const,
  list: (params: AccountListParams) => [...accountKeys.all, 'list', params] as const,
}

export function useAccountsQuery(params: AccountListParams) {
  return useQuery({
    queryKey: accountKeys.list(params),
    queryFn: () => fetchAccounts(params),
    placeholderData: keepPreviousData,
  })
}

export function useSaveAccountMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      panelUserId,
      payload,
    }: {
      panelUserId: number | null
      payload: PanelAccountPayload
    }) => (panelUserId === null ? createAccount(payload) : updateAccount(panelUserId, payload)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: accountKeys.all })
    },
  })
}
