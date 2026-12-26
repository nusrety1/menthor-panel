import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { LoginPage } from './features/auth/LoginPage'
import { ProtectedRoute } from './features/auth/ProtectedRoute'
import { AccountListPage } from './features/accounts/AccountListPage'
import { AssignmentListPage } from './features/assignments/AssignmentListPage'
import { ExamListPage } from './features/content/ExamListPage'
import { QuestionListPage } from './features/content/QuestionListPage'
import { CalendarPage } from './features/calendar/CalendarPage'
import { ClassroomListPage } from './features/classrooms/ClassroomListPage'
import { CapabilityListPage } from './features/menthorq/CapabilityListPage'
import { RoadmapListPage } from './features/roadmaps/RoadmapListPage'
import { SubjectsPage } from './features/subjects/SubjectsPage'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { MasterDetailPage } from './features/masters/MasterDetailPage'
import { MasterListPage } from './features/masters/MasterListPage'
import { OrganizationListPage } from './features/organizations/OrganizationListPage'
import { StudentDetailPage } from './features/students/StudentDetailPage'
import { StudentListPage } from './features/students/StudentListPage'

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="assignments" element={<AssignmentListPage />} />
        <Route path="classrooms" element={<ClassroomListPage />} />
        <Route path="subjects" element={<SubjectsPage />} />
        <Route path="students" element={<StudentListPage />} />
        <Route path="students/:studentId" element={<StudentDetailPage />} />
        <Route path="masters" element={<MasterListPage />} />
        <Route path="masters/:masterId" element={<MasterDetailPage />} />
        <Route path="exams" element={<ExamListPage />} />
        <Route path="questions" element={<QuestionListPage />} />
        <Route path="roadmaps" element={<RoadmapListPage />} />
        <Route path="menthorq" element={<CapabilityListPage />} />
        <Route path="organizations" element={<OrganizationListPage />} />
        <Route path="accounts" element={<AccountListPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
