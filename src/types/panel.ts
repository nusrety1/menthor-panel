export type UserStatus = 'active' | 'passive' | 'banned'

export type EducationLevel =
  | 'grade_5'
  | 'grade_6'
  | 'grade_7'
  | 'grade_8'
  | 'grade_9'
  | 'grade_10'
  | 'grade_11'
  | 'grade_12'
  | 'lgs'
  | 'yks'
  | 'kpss'

export type MasteryLevel = 'novice' | 'developing' | 'proficient' | 'mastered'

export type ErrorReason =
  | 'conceptual'
  | 'procedural'
  | 'careless'
  | 'misread'
  | 'prerequisite'

export interface OrganizationRef {
  id: number
  name: string
}

/** `PanelUserResource` payload. */
export interface PanelUser {
  id: number
  name: string
  email: string
  status: UserStatus
  created_at: string | null
  updated_at: string | null
}

/** `PanelStudentResource` payload (student list item). */
export interface PanelStudent {
  id: number
  name: string
  email: string
  status: UserStatus
  age: number | null
  education_level: EducationLevel | null
  organization?: OrganizationRef | null
  conversations_count: number
  email_verified_at: string | null
  created_at: string | null
  updated_at: string | null
}

/** Per-topic learning progress of a student. */
export interface PanelStudentTopicMastery {
  topic: {
    id: number
    name: string
    subject: OrganizationRef | null
  }
  score: number
  level: MasteryLevel
  evaluations_count: number
  error_breakdown: Record<ErrorReason, number> | null
  last_evaluated_at: string | null
}

export interface PanelStudentStats {
  conversations: number
  topics: number
  evaluations: number
  questions_answered: number
  questions_correct: number
}

/** `PanelStudentDetailResource` payload. */
export interface PanelStudentDetail {
  id: number
  name: string
  email: string
  status: UserStatus
  age: number | null
  education_level: EducationLevel | null
  organization: OrganizationRef | null
  email_verified_at: string | null
  created_at: string | null
  updated_at: string | null
  stats: PanelStudentStats
  topics: PanelStudentTopicMastery[]
}

/** Body of `PUT /panel/users/{userId}` (partial update, all fields optional). */
export interface PanelStudentUpdatePayload {
  name?: string
  email?: string
  age?: number
  education_level?: EducationLevel
  status?: UserStatus
  organization_id?: number | null
}

export interface PanelDashboardUsers {
  total: number
  active: number
  passive: number
  banned: number
  new_last_7_days: number
}

/** `GET /panel/dashboard` payload. */
export interface PanelDashboardStats {
  users: PanelDashboardUsers
  conversations: {
    total: number
    last_7_days: number
  }
  evaluations: {
    total: number
  }
  topics_evaluated: number
}
