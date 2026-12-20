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
  | 'kpss-onlisans'
  | 'kpss-ortaogretim'
  | 'kpss-lisans'
  | 'dgs'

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
  /** Null organization: a global administrator who sees and manages everything. */
  is_super_admin: boolean
  organization: { id: number; name: string } | null
  created_at: string | null
  updated_at: string | null
}

/** A panel administrator account as the management screen lists it. */
export interface PanelAccount {
  id: number
  name: string
  email: string
  status: UserStatus
  is_super_admin: boolean
  organization: { id: number; name: string } | null
  created_at: string | null
  updated_at: string | null
}

export interface PanelAccountPayload {
  name: string
  email: string
  /** Required on create; omit (or blank) on edit to keep the current one. */
  password?: string
  status: UserStatus
  /** Null makes the account a global administrator. */
  organization_id: number | null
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
  exams_count?: number
  masters?: StudentMasterLink[]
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
  exams: number
  papers: number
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
  masters: StudentMasterLink[]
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
  password?: string
}

/** Body of `POST /panel/users`. */
export interface PanelStudentCreatePayload {
  name: string
  email: string
  password: string
  age?: number | null
  education_level?: EducationLevel | null
  status?: UserStatus
  organization_id?: number | null
}

/** An educator the student is assigned to, through a roster entry. */
export interface StudentMasterLink {
  roster_id: number
  id: number
  name: string | null
  student_number: string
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
  masters: { total: number; active: number; new_last_7_days: number }
  exams: { total: number; by_masters: number; by_users: number }
  questions: { total: number; ai: number; educator: number }
  papers: { total: number }
  roster: { total: number; linked: number }
  organizations: { total: number }
}

/* ---------------------------------------------------------------- Kurumlar */

export interface PanelOrganization {
  id: number
  name: string
  slug: string
  users_count?: number
  masters_count?: number
  students_count?: number
  created_at: string | null
  updated_at: string | null
}

export interface PanelOrganizationPayload {
  name: string
  slug?: string | null
}

export interface PanelSubject {
  id: number
  name: string
  language: string | null
}

/* ------------------------------------------------------------- Eğitimciler */

export type MasterGender = 'male' | 'female'

export interface PanelMaster {
  id: number
  name: string
  email: string
  phone: string | null
  gender: MasterGender | null
  graduated_school: string | null
  age: number | null
  experience_years: number | null
  bio: string | null
  status: UserStatus
  profile_photo_url: string | null
  graduation_certificate_uploaded: boolean
  organization?: OrganizationRef | null
  subjects?: OrganizationRef[]
  students_count?: number
  papers_count?: number
  exams_count?: number
  created_at: string | null
  updated_at: string | null
}

export interface PanelMasterStats {
  exams: number
  ai_exams: number
  manual_exams: number
  questions: number
  ai_questions: number
  educator_questions: number
  papers: number
  graded_papers: number
  students: number
  linked_students: number
}

export interface PanelMasterDetail extends PanelMaster {
  stats: PanelMasterStats
}

export interface PanelMasterPayload {
  name?: string
  email?: string
  password?: string | null
  phone?: string | null
  gender?: MasterGender | null
  graduated_school?: string | null
  age?: number | null
  experience_years?: number | null
  bio?: string | null
  status?: UserStatus
  organization_id?: number | null
  subjects?: number[]
}

/** A roster entry: a student as the educator registered them. */
export interface PanelRosterPaperSummary {
  id: number
  exam_id: number | null
  exam_name: string | null
  subject: string | null
  grade: string | null
  exam_date: string | null
}

export interface PanelRosterStudent {
  id: number
  name: string
  student_number: string
  master?: OrganizationRef | null
  organization?: OrganizationRef | null
  user?: { id: number; name: string; email: string } | null
  papers_count?: number
  papers?: PanelRosterPaperSummary[]
  created_at: string | null
}

export interface PanelRosterStudentPayload {
  name?: string | null
  student_number?: string
  user_id?: number | null
}

/* ----------------------------------------------------- Sınavlar ve sorular */

export type ExamSource = 'school_subject' | 'exam_format' | 'manual'
export type ExamStatus = 'generating' | 'ready' | 'failed' | 'in_progress' | 'completed'
export type ExamDifficulty = 'easy' | 'medium' | 'hard' | 'mixed'
export type QuestionOrigin = 'ai' | 'educator'
export type OwnerType = 'master' | 'user'

export interface ExamOwner {
  type: OwnerType | null
  id: number
  name: string | null
}

export interface ExamResult {
  answered: number
  correct: number
  wrong: number
  empty: number
  score: number
}

export interface PanelExam {
  id: number
  title: string
  source: ExamSource
  status: ExamStatus
  difficulty: ExamDifficulty | null
  owner: ExamOwner
  organization: OrganizationRef | null
  subject: OrganizationRef | null
  exam_format: OrganizationRef | null
  question_count: number
  questions_count: number
  papers_count: number
  duration_minutes: number | null
  options_per_question: number
  points_per_question: number
  result: ExamResult | null
  generation_error: string | null
  generated_at: string | null
  completed_at: string | null
  last_activity_at: string | null
  created_at: string | null
}

export interface QuestionOption {
  id: string
  text: string
}

export interface PanelQuestionFields {
  id: number
  exam_id: number
  question_number: number
  origin: QuestionOrigin | null
  subject_id: number | null
  subject_name: string | null
  topic_name: string | null
  difficulty: ExamDifficulty | null
  content: string
  options: QuestionOption[]
  answer_key: string | null
  explanation: string | null
  points: number
  created_at: string | null
}

export interface PanelExamQuestion extends PanelQuestionFields {
  answered_choice_id: string | null
  is_correct: boolean | null
}

export interface PanelExamDetail extends PanelExam {
  topic: OrganizationRef | null
  questions: PanelExamQuestion[]
}

export interface PanelQuestion extends PanelQuestionFields {
  exam: {
    id: number
    title: string
    source: ExamSource
    status: ExamStatus
    owner: ExamOwner
  } | null
}

/* ---------------------------------------------------------- Sınav kağıtları */

export interface PaperStroke {
  color?: string | null
  width?: number | null
  erase?: boolean | null
  points: { x: number; y: number }[]
}

export interface PanelPaperPage {
  id: number
  position: number
  url: string
  width: number | null
  height: number | null
  strokes: PaperStroke[]
}

export interface PanelPaper {
  id: number
  master: OrganizationRef | null
  student: { id: number; name: string; student_number: string; user_id: number | null } | null
  student_name: string | null
  student_number: string | null
  exam: { id: number; title: string } | null
  exam_name: string | null
  exam_date: string | null
  subject: string | null
  grade: string | null
  page_count: number
  thumb_url: string | null
  created_at: string | null
  updated_at: string | null
  pages?: PanelPaperPage[]
}
