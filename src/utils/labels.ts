import type { BadgeTone } from '../components/ui/Badge'
import type {
  EducationLevel,
  ErrorReason,
  ExamDifficulty,
  ExamSource,
  ExamStatus,
  MasterGender,
  MasteryLevel,
  OwnerType,
  QuestionOrigin,
  UserStatus,
} from '../types/panel'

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
  'kpss-onlisans': 'KPSS Önlisans',
  'kpss-ortaogretim': 'KPSS Ortaöğretim',
  'kpss-lisans': 'KPSS Lisans',
  dgs: 'DGS',
  ekpss: 'EKPSS',
  'meb-ags': 'MEB-AGS',
  msu: 'MSÜ',
  ales: 'ALES',
  dhbt: 'DHBT',
  'dib-mbsts': 'DİB-MBSTS',
  'yds-ingilizce': 'YDS (İngilizce)',
  'yokdil-ingilizce': 'YÖKDİL (İngilizce)',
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

export function optionsOf<T extends string>(map: Record<T, string>): { value: T; label: string }[] {
  return (Object.keys(map) as T[]).map((value) => ({ value, label: map[value] }))
}

export const masterGenderLabels: Record<MasterGender, string> = {
  male: 'Erkek',
  female: 'Kadın',
}

export const examSourceLabels: Record<ExamSource, string> = {
  school_subject: 'Ders (AI)',
  exam_format: 'Sınav formatı (AI)',
  manual: 'Eğitimci (elle)',
}

export const examSourceTones: Record<ExamSource, BadgeTone> = {
  school_subject: 'brand',
  exam_format: 'brand',
  manual: 'success',
}

export const examStatusLabels: Record<ExamStatus, string> = {
  generating: 'Üretiliyor',
  ready: 'Hazır',
  failed: 'Başarısız',
  in_progress: 'Çözülüyor',
  completed: 'Tamamlandı',
}

export const examStatusTones: Record<ExamStatus, BadgeTone> = {
  generating: 'warning',
  ready: 'brand',
  failed: 'danger',
  in_progress: 'warning',
  completed: 'success',
}

export const examDifficultyLabels: Record<ExamDifficulty, string> = {
  easy: 'Kolay',
  medium: 'Orta',
  hard: 'Zor',
  mixed: 'Karışık',
}

export const questionOriginLabels: Record<QuestionOrigin, string> = {
  ai: 'Yapay zeka',
  educator: 'Eğitimci',
}

export const questionOriginTones: Record<QuestionOrigin, BadgeTone> = {
  ai: 'brand',
  educator: 'success',
}

export const ownerTypeLabels: Record<OwnerType, string> = {
  master: 'Eğitimci',
  user: 'Öğrenci',
}

export const affiliationLabels = {
  independent: 'Bağımsız (kendi başına)',
  affiliated: 'Kurum veya eğitimciye bağlı',
  organization: 'Kuruma bağlı',
  master: 'Eğitimciye bağlı',
} as const

export type Affiliation = keyof typeof affiliationLabels
