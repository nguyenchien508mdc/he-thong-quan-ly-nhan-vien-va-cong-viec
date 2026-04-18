// frontend/src/App.tsx
import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { AppProvider } from '@/context/AppContext';
import MainLayout from '@/components/layout/MainLayout';
import PrivateRoute from '@/routes/PrivateRoute';

// ============================
// AUTH PAGES
// ============================
import Login from '@/pages/auth/Login';
import Register from '@/pages/auth/Register';
import ResetPassword from '@/pages/auth/ResetPassword';
import ChangePassword from '@/pages/settings/ChangePassword';
import VerifyEmail from '@/pages/auth/VerifyEmail';
import ForgotPassword from '@/pages/auth/ForgotPassword';

// ============================
// DASHBOARD PAGES
// ============================
import Home from '@/pages/dashboard/Index';
import MyTasks from '@/pages/dashboard/MyTasks';
import MyTeam from '@/pages/dashboard/MyTeam';
// import PersonalDashboard from '@/pages/dashboard/PersonalDashboard';
// import MyKPI from '@/pages/dashboard/MyKPI';

// ============================
// EMPLOYEE PAGES
// ============================
import Employees from '@/pages/employees/Index';
import EmployeeDetail from '@/pages/employees/Detail';
import EmployeeCreate from '@/pages/employees/Create';
import EmployeeEdit from '@/pages/employees/Edit';

// ============================
// DEPARTMENT PAGES
// ============================
import Departments from '@/pages/departments/Index';

// ============================
// PROJECT PAGES
// ============================
import Projects from '@/pages/projects/Index';
import ProjectDetail from '@/pages/projects/Detail';
import ProjectKanban from '@/pages/projects/Kanban';
import ProjectGantt from '@/pages/projects/Gantt';

// ============================
// TASK PAGES
// ============================
import Tasks from '@/pages/tasks/Index';
import TaskDetail from '@/pages/tasks/Detail';
import TaskCreate from '@/pages/tasks/Create';
import MyTasksPage from '@/pages/tasks/MyTasks';

// ============================
// LEAVE PAGES
// ============================
import Leaves from '@/pages/leaves/Index';
import LeaveCreate from '@/pages/leaves/Create';
import MyLeaves from '@/pages/leaves/MyRequests';
import PendingLeaves from '@/pages/leaves/PendingApproval';

// ============================
// ATTENDANCE PAGES
// ============================
import Attendance from '@/pages/attendance/Index';
import MyAttendance from '@/pages/attendance/MyAttendance';
import TeamAttendance from '@/pages/attendance/TeamAttendance';
import ManualRecord from '@/pages/attendance/ManualRecord';

// ============================
// ASSET PAGES
// ============================
import Assets from '@/pages/assets/Index';
import MyAssets from '@/pages/assets/MyAssets';
import AssetCreate from '@/pages/assets/Create';

// ============================
// PERFORMANCE PAGES
// ============================
import Performance from '@/pages/performance/Index';
import PerformanceCreate from '@/pages/performance/Create';
import MyReviews from '@/pages/performance/MyReviews';
import PendingReviews from '@/pages/performance/PendingReviews';

// ============================
// NOTIFICATION PAGES
// ============================
import Notifications from '@/pages/notifications/Index';

// ============================
// REPORT PAGES
// ============================
import Reports from '@/pages/reports/Index';
import EmployeeReport from '@/pages/reports/EmployeeReport';
import DepartmentReport from '@/pages/reports/DepartmentReport';
import ProjectReport from '@/pages/reports/ProjectReport';

// ============================
// SETTINGS PAGES
// ============================
import Settings from '@/pages/Settings';
import Profile from '@/pages/settings/Profile';

// ============================
// DEV TOOLS (Optional)
// ============================
import ApiExplorer from '@/pages/dev-tools/ApiExplorer';

// ============================
// ADMIN PAGES
// ============================
import AdminDashboard from '@/pages/AdminDashboard';
import EmployeesPage from '@/pages/admin/EmployeesPage';
import DepartmentsPage from '@/pages/admin/DepartmentsPage';
import ProjectsPage from '@/pages/admin/ProjectsPage';
import TasksPage from '@/pages/admin/TasksPage';
import LeavesPage from '@/pages/admin/LeavesPage';
import AttendancesPage from '@/pages/admin/AttendancesPage';
import PerformanceReviewsPage from '@/pages/admin/PerformanceReviewsPage';
import UsersPage from '@/pages/admin/UsersPage';
import AssetsPage from '@/pages/admin/AssetsPage';
import NotificationsPage from '@/pages/admin/NotificationsPage';
import ActivityLogsPage from '@/pages/admin/ActivityLogsPage';
import AssignmentsPage from '@/pages/admin/AssignmentsPage';
import TaskProgressPage from '@/pages/admin/TaskProgressPage';

// ============================
// ERROR PAGES
// ============================
import NotFound from '@/pages/errors/NotFound';
import Forbidden from '@/pages/errors/Forbidden';
import ServerError from '@/pages/errors/ServerError';

// ============================
// HELPERS
// ============================
import { HelmetProvider } from 'react-helmet-async';
import TestLayout from '@/pages/TestLayout';

const App: React.FC = () => {
  return (
    <HelmetProvider>
      <AuthProvider>
        <AppProvider>
          <Router>
            <Routes>
              {/* ======= AUTH PAGES (không cần layout) ======= */}
              <Route path="/auth/login" element={<Login />} />
              <Route path="/auth/register" element={<Register />} />
              <Route path="/auth/reset-password" element={<ResetPassword />} />
              <Route path="/auth/verify-email" element={<VerifyEmail />} />
              <Route path="/auth/forgot-password" element={<ForgotPassword />} />

              {/* ======= DEV TOOLS ======= */}
              <Route path="/dev/api-explorer" element={<ApiExplorer />} />

              {/* ======= MAIN LAYOUT + PRIVATE ROUTES ======= */}
              <Route
                element={
                  <PrivateRoute>
                    <MainLayout />
                  </PrivateRoute>
                }
              >
                {/* Dashboard */}
                <Route index element={<Home />} />
                <Route path="dashboard" element={<Home />} />
                <Route path="my-tasks" element={<MyTasks />} />
                <Route path="my-team" element={<MyTeam />} />

                {/* Employees */}
                <Route path="employees" element={<Employees />} />
                <Route path="employees/create" element={<EmployeeCreate />} />
                <Route path="employees/:id" element={<EmployeeDetail />} />
                <Route path="employees/:id/edit" element={<EmployeeEdit />} />


                {/* Departments */}
                <Route path="departments" element={<Departments />} />

                {/* Projects */}
                <Route path="projects" element={<Projects />} />
                <Route path="projects/:id" element={<ProjectDetail />} />
                <Route path="projects/:id/kanban" element={<ProjectKanban />} />
                <Route path="projects/:id/gantt" element={<ProjectGantt />} />

                {/* Tasks */}
                <Route path="tasks" element={<Tasks />} />
                <Route path="tasks/:id" element={<TaskDetail />} />
                <Route path="tasks/create" element={<TaskCreate />} />
                <Route path="tasks/me" element={<MyTasksPage />} />

                {/* Leaves */}
                <Route path="leaves" element={<Leaves />} />
                <Route path="leaves/create" element={<LeaveCreate />} />
                <Route path="my-leaves" element={<MyLeaves />} />
                <Route path="pending-leaves" element={<PendingLeaves />} />

                {/* Attendance */}
                <Route path="attendance" element={<Attendance />} />
                <Route path="my-attendance" element={<MyAttendance />} />
                <Route path="team-attendance" element={<TeamAttendance />} />
                <Route path="attendance/manual" element={<ManualRecord />} />

                {/* Assets (Admin/Manager) */}
                <Route path="assets" element={<Assets />} />
                <Route path="assets/create" element={<AssetCreate />} />
                <Route path="assets/me" element={<MyAssets />} />

                {/* Performance Reviews (Admin/Manager) */}
                <Route path="performance" element={<Performance />} />
                <Route path="performance/create" element={<PerformanceCreate />} />
                <Route path="performance/me" element={<MyReviews />} />
                <Route path="pending-reviews" element={<PendingReviews />} />

                {/* Notifications */}
                <Route path="notifications" element={<Notifications />} />

                {/* Reports */}
                <Route path="reports" element={<Reports />} />
                <Route path="reports/employee" element={<EmployeeReport />} />
                <Route path="reports/department" element={<DepartmentReport />} />
                <Route path="reports/project" element={<ProjectReport />} />

                {/* Settings */}
                <Route path="settings" element={<Settings />} />
                <Route path="settings/profile" element={<Profile />} />
                <Route path="settings/change-password" element={<ChangePassword />} />

                {/* ======= ADMIN ROUTES ======= */}
                <Route path="admin/dashboard" element={<AdminDashboard />} />
                <Route path="admin/employees" element={<EmployeesPage />} />
                <Route path="admin/departments" element={<DepartmentsPage />} />
                <Route path="admin/projects" element={<ProjectsPage />} />
                <Route path="admin/tasks" element={<TasksPage />} />
                <Route path="admin/leaves" element={<LeavesPage />} />
                <Route path="admin/attendances" element={<AttendancesPage />} />
                <Route path="admin/performance-reviews" element={<PerformanceReviewsPage />} />
                <Route path="admin/users" element={<UsersPage />} />
                <Route path="admin/assets" element={<AssetsPage />} />
                <Route path="admin/notifications" element={<NotificationsPage />} />
                <Route path="admin/activity-logs" element={<ActivityLogsPage />} />
                <Route path="admin/assignments" element={<AssignmentsPage />} />
                <Route path="admin/task-progress" element={<TaskProgressPage />} />

                {/* Test Layout */}
                <Route path="testLayout" element={<TestLayout />} />

                {/* Error Pages */}
                <Route path="404" element={<NotFound />} />
                <Route path="403" element={<Forbidden />} />
                <Route path="500" element={<ServerError />} />
              </Route>

              {/* Catch all route - 404 Not Found */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Router>
        </AppProvider>
      </AuthProvider>
    </HelmetProvider>
  );
};

export default App;