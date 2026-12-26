import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CapabilityPayload } from '../../types/panel'
import {
  fetchCapabilities,
  fetchCapabilityRevisions,
  rehearseCapability,
  removeCapability,
  saveCapability,
} from './capabilities.api'

export const capabilityKeys = {
  all: ['panel', 'capabilities'] as const,
  revisions: (key: string) => [...capabilityKeys.all, 'revisions', key] as const,
}

export function useCapabilitiesQuery() {
  return useQuery({ queryKey: capabilityKeys.all, queryFn: fetchCapabilities })
}

export function useCapabilityRevisionsQuery(key: string) {
  return useQuery({ queryKey: capabilityKeys.revisions(key), queryFn: () => fetchCapabilityRevisions(key) })
}

export function useSaveCapabilityMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ key, payload }: { key: string | null; payload: CapabilityPayload }) => saveCapability(key, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: capabilityKeys.all }),
  })
}

export function useRemoveCapabilityMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: removeCapability,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: capabilityKeys.all }),
  })
}

export function useRehearseCapabilityMutation() {
  return useMutation({ mutationFn: rehearseCapability })
}
