import { http } from '../../lib/api'
import type { DataResponse } from '../../types/api'
import type {
  Capability,
  CapabilityPayload,
  CapabilityRehearsal,
  CapabilityRevision,
  CapabilityRole,
} from '../../types/panel'

export async function fetchCapabilities(): Promise<Capability[]> {
  const { data } = await http.get<DataResponse<Capability[]>>('/panel/capabilities')

  return data.data
}

export async function saveCapability(key: string | null, payload: CapabilityPayload): Promise<Capability> {
  const { data } =
    key === null
      ? await http.post<DataResponse<Capability>>('/panel/capabilities', payload)
      : await http.put<DataResponse<Capability>>(`/panel/capabilities/${key}`, payload)

  return data.data
}

/** Restores a built-in capability's defaults; deletes a composed one. */
export async function removeCapability(key: string): Promise<void> {
  await http.delete(`/panel/capabilities/${key}`)
}

export async function fetchCapabilityRevisions(key: string): Promise<CapabilityRevision[]> {
  const { data } = await http.get<DataResponse<CapabilityRevision[]>>(`/panel/capabilities/${key}/revisions`)

  return data.data
}

export async function rehearseCapability(payload: {
  key: string | null
  role: CapabilityRole
  message: string
  draft: CapabilityPayload
}): Promise<CapabilityRehearsal> {
  // The answer comes from the AI and can take several steps.
  const { data } = await http.post<DataResponse<CapabilityRehearsal>>('/panel/capabilities/rehearse', payload, {
    timeout: 120_000,
  })

  return data.data
}
