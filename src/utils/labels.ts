import type { BadgeTone } from '../components/ui/Badge'
import type { EducationLevel, ErrorReason, MasteryLevel, UserStatus } from '../types/panel'

export const userStatusLabels: Record<UserStatus, string> = {
  active: 'Aktif',
  passive: 'Pasif',
  banned: 'Yasaklı',
}

export const userStatusTones: Record<UserStatus, BadgeTone> = {
  active: 'success',
  passive: 'warning',
  banned: 'danger',
}

export const educationLevelLabels: Record<EducationLevel, string> = {
  grade_5: '5. Sınıf',
  grade_6: '6. Sınıf',
  grade_7: '7. Sınıf',
  grade_8: '8. Sınıf',
  grade_9: '9. Sınıf',
  grade_10: '10. Sınıf',
  grade_11: '11. Sınıf',
  grade_12: '12. Sınıf',
  lgs: 'LGS',
  yks: 'YKS',
  kpss: 'KPSS',
}

export const educationLevelOptions: { value: EducationLevel; label: string }[] = (
  Object.keys(educationLevelLabels) as EducationLevel[]
).map((value) => ({ value, label: educationLevelLabels[value] }))

export const userStatusOptions: { value: UserStatus; label: string }[] = (
  Object.keys(userStatusLabels) as UserStatus[]
).map((value) => ({ value, label: userStatusLabels[value] }))

export const masteryLevelLabels: Record<MasteryLevel, string> = {
  novice: 'Başlangıç',
  developing: 'Gelişiyor',
  proficient: 'Yetkin',
  mastered: 'Uzman',
}

export const masteryLevelTones: Record<MasteryLevel, BadgeTone> = {
  novice: 'danger',
  developing: 'warning',
  proficient: 'brand',
  mastered: 'success',
}

export const errorReasonLabels: Record<ErrorReason, string> = {
  conceptual: 'Kavramsal',
  procedural: 'İşlemsel',
  careless: 'Dikkatsizlik',
  misread: 'Yanlış okuma',
  prerequisite: 'Ön koşul',
}

export const errorReasonOrder: ErrorReason[] = [
  'conceptual',
  'procedural',
  'careless',
  'misread',
  'prerequisite',
]

export function labelFor<T extends string>(
  map: Record<T, string>,
  value: T | null | undefined,
  fallback = '—',
): string {
  if (!value) {
    return fallback
  }

  return map[value] ?? fallback
}
