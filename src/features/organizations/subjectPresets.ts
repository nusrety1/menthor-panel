/**
 * Ready-made subject sets for registering an organization: picking one adds
 * its subjects (by slug, from the main subjects table) to the selection, which
 * can then be adjusted one by one. A preset is only a shortcut, not data.
 */
export interface SubjectPreset {
  key: string
  label: string
  description: string
  slugs: string[]
}

export const subjectPresets: SubjectPreset[] = [
  {
    key: 'kpss-gy-gk',
    label: 'KPSS Genel Yetenek–Genel Kültür',
    description: 'Türkçe, Matematik, Geometri, Tarih, Coğrafya, Vatandaşlık, Güncel Bilgiler',
    slugs: ['turkish-language', 'mathematics', 'geometry', 'history', 'geography', 'civics', 'current-affairs'],
  },
  {
    key: 'lgs',
    label: 'LGS',
    description: 'Türkçe, Matematik, Fen Bilimleri, İnkılap Tarihi, Din Kültürü, İngilizce',
    slugs: ['turkish-language', 'mathematics', 'science', 'revolution-history', 'religious-culture-and-ethics', 'english'],
  },
  {
    key: 'ortaokul',
    label: 'Ortaokul (5–8)',
    description: 'Türkçe, Matematik, Fen Bilimleri, Sosyal Bilgiler, İnkılap Tarihi, Din Kültürü, İngilizce',
    slugs: ['turkish-language', 'mathematics', 'science', 'social-studies', 'revolution-history', 'religious-culture-and-ethics', 'english'],
  },
  {
    key: 'yks',
    label: 'Lise / YKS (TYT–AYT)',
    description: 'Türk Dili ve Edebiyatı, Türkçe, Matematik, Geometri, Fizik, Kimya, Biyoloji, Tarih, Coğrafya, Felsefe grubu, Din Kültürü',
    slugs: [
      'turkish-language',
      'literature',
      'mathematics',
      'geometry',
      'physics',
      'chemistry',
      'biology',
      'history',
      'geography',
      'philosophy',
      'psychology',
      'sociology',
      'logic',
      'religious-culture-and-ethics',
    ],
  },
]
