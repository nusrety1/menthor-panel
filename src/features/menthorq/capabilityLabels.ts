import type { Capability, CapabilityRevision, CapabilityRole } from '../../types/panel'

export const capabilityRoleLabels: Record<CapabilityRole, string> = {
  student: 'Öğrenci',
  educator: 'Eğitimci',
}

export const capabilityRoles = Object.keys(capabilityRoleLabels) as CapabilityRole[]

export const capabilityEventLabels: Record<CapabilityRevision['event'], string> = {
  created: 'Eklendi',
  updated: 'Düzenlendi',
  reset: 'Varsayılana döndürüldü',
  deleted: 'Silindi',
}

export function capabilityKindLabel(capability: Capability): string {
  if (capability.type === 'custom') return 'Özel'

  return capability.kind === 'action' ? 'İşlem (onaylı)' : 'Bilgi'
}

const valueLabels: Record<string, string> = {
  easy: 'Kolay',
  medium: 'Orta',
  hard: 'Zor',
  mixed: 'Karışık',
  weakest: 'En zayıf önce',
  strongest: 'En güçlü önce',
  recent: 'En yeni önce',
  highest: 'En yüksek önce',
  lowest: 'En düşük önce',
}

export function capabilityValueLabel(value: string): string {
  return valueLabels[value] ?? value
}
