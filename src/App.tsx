import './App.css'
import { AuthProvider } from './contexts/AuthContext'
import { SoundProvider } from './contexts/SoundContext'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ProtectedRoute } from './components/ProtectedRoute'
import { PublicRoute } from './components/PublicRoute'
import { LoadingWrapper } from './components/LoadingWrapper'
import { ROUTES } from './constants/routes'
import { Toaster } from '@/components/ui/sonner'
import { OrientationLock } from '@/components/OrientationLock'

// Páginas públicas
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import EmailVerificationPage from './pages/EmailVerificationPage'
import RegistrationSuccessPage from './pages/RegistrationSuccessPage'
import TermsAndConditionsPage from './pages/TermsAndConditionsPage'
import PrivacyPolicyPage from './pages/PrivacyPolicyPage'

// Páginas protegidas
import CompleteProfilePage from './pages/CompleteProfilePage'
import CompleteAdditionalFormPage from './pages/CompleteAdditionalFormPage'
import ProfileSuccessPage from './pages/ProfileSuccessPage'

// Dashboards
import SuperAdminDashboardPage from './pages/dashboard/superadmin/SuperAdminDashboardPage'
import AdminDashboardPage from './pages/dashboard/admin/AdminDashboardPage'
import ClassroomUserManagementPage from './pages/dashboard/admin/ClassroomUserManagementPage'
import StudentManagementPage from './pages/dashboard/admin/StudentManagementPage'
import AdminCentersPage from './pages/dashboard/admin/AdminCentersPage'
import AdminClassroomsPage from './pages/dashboard/admin/AdminClassroomsPage'
import StudentDashboardPage from './pages/dashboard/student/StudentDashboardPage'
import AdventurePlayerPage from './pages/dashboard/student/AdventurePlayerPage'
import LabelVariantsPage from './pages/examples/LabelVariantsPage'
import FormComponentsPage from './pages/examples/FormComponentsPage'
import SoundDemoPage from './pages/examples/SoundDemoPage'
import RankingPage from './pages/dashboard/student/RankingPage'
import StudentHomePage from './pages/dashboard/student/StudentHomePage'

// Dashboard Shell
import { DashboardShell } from './pages/dashboard/DashboardShell'

// SuperAdmin Management Pages
import UserManagementPage from './pages/dashboard/superadmin/UserManagementPage'
import CenterManagementPage from './pages/dashboard/superadmin/CenterManagementPage'
import ClassroomManagementPage from './pages/dashboard/superadmin/ClassroomManagementPage'

// New Game Content Management Pages
import WorldsManagementPage from './pages/dashboard/superadmin/WorldsManagementPage'
import AdventuresManagementPage from './pages/dashboard/superadmin/AdventuresManagementPage'
import ChallengesManagementPage from './pages/dashboard/superadmin/ChallengesManagementPage'
import MechanicTypesManagementPage from './pages/dashboard/superadmin/MechanicTypesManagementPage'
import QuestionsManagementPage from './pages/dashboard/superadmin/QuestionsManagementPage'
import MultimediaManagementPage from './pages/dashboard/superadmin/MultimediaManagementPage'
import ScenesManagementPage from './pages/dashboard/superadmin/ScenesManagementPage'
import DialoguesManagementPage from './pages/dashboard/superadmin/DialoguesManagementPage'
import CharactersManagementPage from './pages/dashboard/superadmin/CharactersManagementPage'
import ChatboxAdminPage from './pages/dashboard/admin/ChatboxAdminPage'
import TimelinePage from './pages/dashboard/superadmin/TimelinePage'

// Admin Statistics Pages
import AdminStatisticsPage from './pages/dashboard/admin/AdminStatisticsPage'
import AdminGlobalRankingPage from './pages/dashboard/admin/AdminGlobalRankingPage'
import AdminStudentProgressPage from './pages/dashboard/admin/AdminStudentProgressPage'
import StudentResponseAnalytics from './pages/admin/StudentResponseAnalytics'

// Orientation Panel
import { OrientationPanelPage } from './pages/admin/OrientationPanelPage'

// Admin Content Pages
import AdminWorldsPage from './pages/dashboard/admin/content/AdminWorldsPage'
import AdminAdventuresPage from './pages/dashboard/admin/content/AdminAdventuresPage'
import AdminMechanicTypesPage from './pages/dashboard/admin/content/AdminMechanicTypesPage'
import AdminChallengesPage from './pages/dashboard/admin/content/AdminChallengesPage'
import AdminQuestionsPage from './pages/dashboard/admin/content/AdminQuestionsPage'
import AdminMultimediaPage from './pages/dashboard/admin/content/AdminMultimediaPage'
import AdminScenesPage from './pages/dashboard/admin/content/AdminScenesPage'
import AdminDialoguesPage from './pages/dashboard/admin/content/AdminDialoguesPage'
import AdminCharactersPage from './pages/dashboard/admin/content/AdminCharactersPage'

function App() {
  return (
    <LoadingWrapper>
      <AuthProvider>
        <SoundProvider>
          <BrowserRouter>
        <Routes>
          {/* Rutas públicas */}
          <Route
            path={ROUTES.AUTH.REGISTER}
            element={
              <PublicRoute restricted>
                <RegisterPage />
              </PublicRoute>
            }
          />
          <Route
            path={ROUTES.AUTH.REGISTRATION_SUCCESS}
            element={
              <PublicRoute>
                <RegistrationSuccessPage />
              </PublicRoute>
            }
          />
          <Route
            path={ROUTES.AUTH.LOGIN}
            element={
              <PublicRoute restricted>
                <LoginPage />
              </PublicRoute>
            }
          />
          <Route
            path={ROUTES.AUTH.FORGOT_PASSWORD}
            element={
              <PublicRoute restricted>
                <ForgotPasswordPage />
              </PublicRoute>
            }
          />
          <Route
            path={ROUTES.AUTH.RESET_PASSWORD}
            element={
              <PublicRoute>
                <ResetPasswordPage />
              </PublicRoute>
            }
          />
          <Route
            path={ROUTES.AUTH.VERIFY_EMAIL}
            element={
              <PublicRoute restricted>
                <EmailVerificationPage />
              </PublicRoute>
            }
          />
          
          {/* Rutas legales públicas */}
          <Route
            path={ROUTES.LEGAL.TERMS}
            element={<TermsAndConditionsPage />}
          />
          <Route
            path={ROUTES.LEGAL.PRIVACY}
            element={<PrivacyPolicyPage />}
          />
          
          {/* Rutas de ejemplos */}
          <Route
            path={ROUTES.EXAMPLES.LABEL_VARIANTS}
            element={<LabelVariantsPage />}
          />
          <Route
            path={ROUTES.EXAMPLES.FORM_COMPONENTS}
            element={<FormComponentsPage />}
          />
          <Route
            path={ROUTES.EXAMPLES.SOUND_DEMO}
            element={<SoundDemoPage />}
          />

          {/* Rutas protegidas */}
          <Route
            path={ROUTES.PROFILE.COMPLETE}
            element={
              <ProtectedRoute checkProfile={false}>
                <CompleteProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path={ROUTES.PROFILE.ADDITIONAL_FORMS}
            element={
              <ProtectedRoute checkProfile={true} checkAdditionalForm={false}>
                <CompleteAdditionalFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path={ROUTES.PROFILE.SUCCESS}
            element={
              <ProtectedRoute>
                <ProfileSuccessPage />
              </ProtectedRoute>
            }
          />

          {/* Rutas de home */}	
          <Route
            path={ROUTES.HOME.STUDENT}
            element={
              <ProtectedRoute requiredRole="student" checkProfile={true} checkAdditionalForm={true}>
                <OrientationLock>
                  <StudentHomePage />
                </OrientationLock>
              </ProtectedRoute>
            }
          />

          {/* Rutas de dashboard con rutas anidadas */}
          <Route path="/dashboard" element={<DashboardShell />}>
            {/* SuperAdmin Routes */}
            <Route
              path="superadmin"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <SuperAdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/users"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <UserManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/centers"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <CenterManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/classrooms"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <ClassroomManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/classroom-users"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <ClassroomUserManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/classroom/:classroomId/users"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <ClassroomUserManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/students"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <StudentManagementPage />
                </ProtectedRoute>
              }
            />
            
            {/* Game Content Management Routes */}
            <Route
              path="superadmin/worlds"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <WorldsManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/adventures"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <AdventuresManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/challenges"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <ChallengesManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/mechanic-types"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <MechanicTypesManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/questions"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <QuestionsManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/multimedia"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <MultimediaManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/scenes"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <ScenesManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/dialogues"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <DialoguesManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/characters"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <CharactersManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/timeline"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <TimelinePage />
                </ProtectedRoute>
              }
            />

            {/* Admin Routes */}
            <Route
              path="admin"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/students"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <StudentManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/centers"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <AdminCentersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/classrooms"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <AdminClassroomsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/classrooms/:classroomId/users"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <ClassroomUserManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/chatbox"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <ChatboxAdminPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/statistics"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <AdminStatisticsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/statistics/ranking"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <AdminGlobalRankingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/statistics/students"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <AdminStudentProgressPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/statistics/analytics"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <StudentResponseAnalytics />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/statistics/orientation"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <OrientationPanelPage userRole="admin" />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/orientation"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <OrientationPanelPage userRole="admin" />
                </ProtectedRoute>
              }
            />
            
            {/* Admin Content Routes */}
            <Route
              path="admin/content/worlds"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <AdminWorldsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/content/adventures"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <AdminAdventuresPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/content/challenges"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <AdminChallengesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/content/questions"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <AdminQuestionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/content/mechanics"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <AdminMechanicTypesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/content/multimedia"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <AdminMultimediaPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/content/scenes"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <AdminScenesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/content/dialogues"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <AdminDialoguesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/content/characters"
              element={
                <ProtectedRoute requiredRole="admin" checkProfile={true}>
                  <AdminCharactersPage />
                </ProtectedRoute>
              }
            />
            
            {/* Chatbox Admin también para SuperAdmin */}
            <Route
              path="superadmin/chatbox"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <ChatboxAdminPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/statistics"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <AdminStatisticsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/statistics/ranking"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <AdminGlobalRankingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/statistics/students"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <AdminStudentProgressPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/statistics/analytics"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <StudentResponseAnalytics />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/statistics/orientation"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <OrientationPanelPage userRole="superadmin" />
                </ProtectedRoute>
              }
            />
            <Route
              path="superadmin/orientation"
              element={
                <ProtectedRoute requiredRole="superadmin" checkProfile={true}>
                  <OrientationPanelPage userRole="superadmin" />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Student Routes fuera del DashboardShell para independencia */}
          <Route
            path="/dashboard/student"
            element={
              <ProtectedRoute requiredRole="student" checkProfile={true}>
                <OrientationLock>
                  <StudentDashboardPage />
                </OrientationLock>
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/student/ranking"
            element={
              <ProtectedRoute requiredRole="student" checkProfile={true}>
                <OrientationLock>
                  <RankingPage />
                </OrientationLock>
              </ProtectedRoute>
            }
          />
          
          {/* Adventure Player Route */}
          <Route
            path="/play/:adventureId"
            element={
              <ProtectedRoute requiredRole="student" checkProfile={true}>
                <OrientationLock>
                  <AdventurePlayerPage />
                </OrientationLock>
              </ProtectedRoute>
            }
          />

          {/* Rutas de error */}
          <Route
            path={ROUTES.ERROR.INVALID_ROLE}
            element={
              <ProtectedRoute checkProfile={true}>
                <div className="min-h-screen flex items-center justify-center p-4 bg-background">
                  <div className="text-center">
                    <h1 className="text-2xl font-bold mb-4">Acceso no autorizado</h1>
                    <p>No tienes los permisos necesarios para acceder a esta página.</p>
                  </div>
                </div>
              </ProtectedRoute>
            }
          />

          {/* Redirección por defecto */}
          <Route
            path={ROUTES.ROOT}
            element={<Navigate to={ROUTES.AUTH.LOGIN} />}
          />
        </Routes>
        <Toaster />
      </BrowserRouter>
      </SoundProvider>
    </AuthProvider>
    </LoadingWrapper>
  )
}

export default App
