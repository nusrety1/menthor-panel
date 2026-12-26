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
  | 'ekpss'
  | 'meb-ags'
  | 'msu'
  | 'ales'
  | 'dhbt'
  | 'dib-mbsts'
  | 'yds-ingilizce'
  | 'yokdil-ingilizce'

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
  /**
   * The administrator's organization and the subjects it teaches
   * (`subjects: null`: not configured yet, every subject).
   */
  organization: { id: number; name: string; subjects?: SubjectRef[] | null } | null
  created_at: string | null
  updated_at: string | null
}

export interface SubjectRef {
  id: number
  name: string
  slug: string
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
  classrooms?: StudentClassroomLink[]
  email_verified_at: string | null
  created_at: string | null
  updated_at: string | null
}

/**
 * A row of the student list page: an app account, or an educator's roster
 * record that has no app account yet (`id` is then the record's id).
 */
export type PanelStudentRow =
  | (PanelStudent & { kind: 'account' })
  | {
      kind: 'record'
      id: number
      name: string
      email: null
      status: null
      education_level: null
      student_number: string
      organization: OrganizationRef | null
      conversations_count: null
      exams_count: null
      masters: StudentMasterLink[]
      classrooms: StudentClassroomLink[]
      created_at: string | null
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
  /** When the student passed the topic's final exam; null while in progress. */
  completed_at: string | null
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
  classrooms: StudentClassroomLink[]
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
  /** Optional classroom of the student's organization; needs `student_number`. */
  classroom_id?: number | null
  student_number?: string | null
}

/** An educator the student is assigned to, through a roster entry. */
export interface StudentMasterLink {
  roster_id: number
  id: number
  name: string | null
  student_number: string
}

/** A classroom the student sits in, through one of their student records. */
export interface StudentClassroomLink {
  id: number
  name: string
  roster_id: number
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
  /** The subjects the organization teaches; empty: not configured yet (every subject). */
  subjects?: SubjectRef[]
  /** Detail only: how many of the organization's educators teach each subject. */
  subject_usage?: { subject_id: number; masters_count: number }[]
  users_count?: number
  masters_count?: number
  students_count?: number
  created_at: string | null
  updated_at: string | null
}

export interface PanelOrganizationPayload {
  name: string
  slug?: string | null
  subject_ids: number[]
}

export interface PanelSubject {
  id: number
  name: string
  slug: string
  language: string | null
  is_active?: boolean
}

/* ------------------------------------------------------------------- Dersler */

/** The content language the AI writes a subject in (`ar`: Arabic lesson for Turkish speakers). */
export type ContentLanguage = 'tr' | 'ar'

/** A main subject on the subjects screen. */
export interface PanelSubjectAdmin {
  id: number
  name: string
  /** Stable key (presets and the app use it); kept when the name changes. */
  slug: string
  /** Scope note the AI receives: what the subject covers, at which level. */
  description: string | null
  language: ContentLanguage
  /** Grades that have it at school (`grade_5`…`grade_12`); null: every grade, []: official exams only. */
  education_levels: string[] | null
  icon: string | null
  sort_order: number
  is_active: boolean
  topics_count?: number
  active_topics_count?: number | null
  organizations_count?: number
  updated_at: string | null
}

export interface PanelSubjectPayload {
  name: string
  description: string | null
  language: ContentLanguage
  education_levels: string[] | null
  icon: string | null
  sort_order?: number
  is_active: boolean
}

export interface PanelTopic {
  id: number
  subject_id: number
  name: string
  slug: string
  description: string | null
  sort_order: number
  is_active: boolean
}

export interface PanelTopicPayload {
  name: string
  description: string | null
  sort_order?: number
  is_active: boolean
}

/** The subjects an organization teaches. */
export interface OrganizationSubjects {
  organization: OrganizationRef
  /** False: none picked yet, the organization may use every subject. */
  configured: boolean
  subject_ids: number[]
  /** How many of the organization's educators teach each subject. */
  usage: { subject_id: number; masters_count: number }[]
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
  classrooms?: OrganizationRef[]
  students_count?: number
  papers_count?: number
  exams_count?: number
  email_verified_at: string | null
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
  classroom_ids?: number[]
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
  /**
   * Only when adding: the classroom the student joins. Required for an
   * organization's educator once the organization has classrooms.
   */
  classroom_id?: number | null
}

/* ---------------------------------------------------------------- Sınıflar */

/** A student record as the classroom screens list it. */
export interface PanelClassroomStudent {
  id: number
  name: string
  student_number: string
  /** The educator who registered the record; null when registered from the panel. */
  master: OrganizationRef | null
  user: { id: number; name: string; email: string } | null
  classrooms: OrganizationRef[] | null
  papers_count?: number | null
}

/** `PanelClassroomResource` payload. */
export interface PanelClassroom {
  id: number
  name: string
  organization: OrganizationRef | null
  created_by: OrganizationRef | null
  masters: OrganizationRef[]
  students_count?: number
  students?: PanelClassroomStudent[]
  created_at: string | null
  updated_at: string | null
}

/** Body of `POST /panel/classrooms` (and `PUT`, where `organization_id` is ignored). */
export interface PanelClassroomPayload {
  name: string
  organization_id?: number | null
  master_ids: number[]
  student_ids: number[]
  /**
   * Existing app accounts to add. An account with a student record in the
   * classroom's organization reuses it; otherwise `student_number` is required.
   */
  new_accounts?: { user_id: number; student_number: string | null }[]
}

/* ----------------------------------------------------------------- Takvim */

export type CalendarEventType = 'exam' | 'assignment' | 'study_session' | 'activity' | 'holiday' | 'exam_week'
export type CalendarScope = 'organization' | 'classrooms' | 'students'
export type CalendarEventStatus = 'scheduled' | 'cancelled'

/** A calendar event; times carry the Europe/Istanbul offset. */
export interface CalendarEvent {
  id: number
  type: CalendarEventType
  type_label: string
  title: string
  description: string | null
  starts_at: string
  ends_at: string | null
  all_day: boolean
  scope: CalendarScope
  status: CalendarEventStatus
  organization: OrganizationRef | null
  classrooms: OrganizationRef[]
  subject: OrganizationRef | null
  topics: OrganizationRef[]
  exam: { id: number; title: string } | null
  /** Set on an assignment's due-date entry: it follows the assignment and is not edited here. */
  assignment: { id: number; title: string } | null
  created_by: { type: 'master' | 'panel'; id: number; name: string } | null
  can_edit: boolean
  created_at: string | null
  updated_at: string | null
}

/** Body of the event form (create, update, conflict check). Times are Istanbul local. */
export interface CalendarEventPayload {
  type: CalendarEventType
  title: string
  description: string | null
  all_day: boolean
  /** `YYYY-MM-DD` when all day, otherwise `YYYY-MM-DDTHH:mm`. */
  starts_at: string
  ends_at: string | null
  scope: CalendarScope
  classroom_ids: number[]
  subject_id: number | null
  topic_ids: number[]
  status: CalendarEventStatus
  organization_id?: number | null
  event_id?: number | null
}

export interface CalendarWarning {
  code: 'exam_limit_day' | 'exam_limit_week' | 'time_overlap' | 'holiday'
  message: string
  event_ids: number[]
}

export interface CalendarSettingsValues {
  max_exams_per_day: number | null
  max_exams_per_week: number | null
  warn_time_overlap: boolean
  warn_on_holiday: boolean
}

export interface CalendarSettingsPayload {
  organization: OrganizationRef
  settings: CalendarSettingsValues
  defaults: CalendarSettingsValues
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

/* ------------------------------------------------------------- Assignments */

export type AssignmentStatus = 'pending' | 'overdue' | 'submitted' | 'late'

export interface AssignmentFile {
  id: number
  kind: 'image' | 'document'
  name: string
  mime_type: string | null
  size: number
  url: string
  created_at: string | null
}

export interface AssignmentQuestion {
  id: number
  position: number
  type: 'multiple_choice' | 'open_ended'
  type_label: string
  content: string
  options: { key: string; text: string }[]
  answer_key?: string | null
}

export interface AssignmentSubmission {
  id: number
  student: { id: number; name?: string; student_number?: string }
  status: AssignmentStatus
  status_label: string
  is_late: boolean
  content: string | null
  answers: { question_id: number; answer: string | null; is_correct?: boolean | null }[]
  files: AssignmentFile[]
  submitted_at: string
  updated_at: string
}

export interface AssignmentRecipient {
  id: number
  name: string
  student_number: string
  has_account: boolean
  status: AssignmentStatus
  status_label: string
  submission: AssignmentSubmission | null
}

/** `AssignmentResource` (staff view). Lists carry the summary; the detail adds content and recipients. */
export interface PanelAssignment {
  id: number
  title: string
  description: string | null
  due_at: string
  is_past_due: boolean
  subject: OrganizationRef | null
  master: { id: number; name: string } | null
  organization: OrganizationRef | null
  students_count?: number
  submissions_count?: number
  attachments?: AssignmentFile[]
  questions?: AssignmentQuestion[]
  students?: AssignmentRecipient[]
  created_at: string | null
  updated_at: string | null
}

/* ---------------------------------------------------------------- Roadmaps */

export type RoadmapPace = 'behind' | 'on_track' | 'ahead' | 'completed' | 'finished'

export interface RoadmapProgress {
  pace: RoadmapPace
  pace_label: string
  message: string
  weeks_behind: number
  weeks_ahead: number
  percent: number
  /** The share the plan expects to be done by now. */
  planned_percent: number
  topics_total: number
  topics_done: number
  sections: {
    name: string
    topics_total: number
    topics_done: number
    percent: number
    weeks_behind: number
    current_topic: string | null
    expected_topic: string | null
  }[]
}

export interface RoadmapWeek {
  number: number
  phase: 'study' | 'revision'
  state: 'done' | 'missed' | 'current' | 'upcoming'
  starts_on: string
  ends_on: string
  items: { id: number; topic: { id: number; name: string }; section: string; minutes: number; completed_at: string | null }[]
}

/** `RoadmapResource`: a student's weekly plan for an exam. `weeks` comes with the detail only. */
export interface PanelRoadmap {
  id: number
  exam: { id: number; name: string }
  user?: { id: number; name: string; email: string; organization: OrganizationRef | null }
  target_date: string
  days_left: number
  /** The student's time for this exam; null on plans made before it was asked. */
  daily_minutes: number | null
  study_days: number | null
  /** Share of the recommended time the open topics get. */
  topic_time_percent: number
  total_weeks: number
  current_week: number
  progress: RoadmapProgress
  weeks?: RoadmapWeek[]
}

/** An official exam with its stored curriculum. */
export interface PanelRoadmapExam {
  id: number
  name: string
  question_count: number
  duration_minutes: number
  topics_count: number
  total_minutes: number
  roadmaps_count: number
  source_url: string | null
  dates: { date: string; label: string }[]
  sections: { name: string; question_count: number; topics: { id: number; name: string; minutes: number }[] }[]
}

/** Whom a MenthorQ capability is open to. */
export type CapabilityRole = 'student' | 'educator'

export interface CapabilityParameter {
  name: string
  label: string
  type: 'text' | 'texts' | 'integer' | 'boolean' | 'date'
  enum: string[] | null
  min: number | null
  max: number | null
  description: string
  default_description: string
  default: string | number | null
  must_ask: boolean
  can_have_default: boolean
  can_must_ask: boolean
}

export interface Capability {
  key: string
  /** `built_in`: written in code; `custom`: composed in the panel. */
  type: 'built_in' | 'custom'
  kind: 'read' | 'action' | null
  name: string
  description: string
  instructions: string | null
  roles: CapabilityRole[]
  /** The widest set the code allows; null for composed ones, where the sources decide. */
  allowed_roles: CapabilityRole[] | null
  is_active: boolean
  is_customized: boolean
  sources: string[]
  parameters: CapabilityParameter[]
  updated_at: string | null
  updated_by: string | null
}

export interface CapabilityPayload {
  name: string
  description: string
  instructions: string | null
  roles: CapabilityRole[]
  is_active: boolean
  parameters?: Record<string, { description: string; default: string | number | null; must_ask: boolean }>
  sources?: string[]
}

export type CapabilitySnapshot = Pick<Capability, 'name' | 'description' | 'instructions' | 'roles' | 'sources' | 'is_active'> & {
  parameters: Record<string, { description?: string; default?: string | number; must_ask?: boolean }>
}

export interface CapabilityRevision {
  id: number
  event: 'created' | 'updated' | 'reset' | 'deleted'
  changed_by: string | null
  before: CapabilitySnapshot | null
  after: CapabilitySnapshot | null
  created_at: string | null
}

export interface CapabilityRehearsal {
  reply: string
  calls: { key: string; name: string; input: Record<string, unknown> }[]
}
