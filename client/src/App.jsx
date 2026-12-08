import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import AdminDashboard from './pages/AdminDashboard';
import DepartmentManagement from './pages/DepartmentManagement';
import FacultyManagement from './pages/FacultyManagement';
import StudentManagement from './pages/StudentManagement';
import CourseManagement from './pages/CourseManagement';
import SemesterManagement from './pages/SemesterManagement';
import CourseOfferingManagement from './pages/CourseOfferingManagement';
import AllRegistrationsPage from './pages/AllRegistrationsPage';
import CourseRegistrationPage from './pages/CourseRegistrationPage';
import FacultyMarksManagement from './pages/FacultyMarksManagement';
import StudentAcademicResults from './pages/StudentAcademicResults';
import ReportsAnalytics from './pages/ReportsAnalytics';
import DatabaseDemoPage from './pages/DatabaseDemoPage';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />

            {/* Protected Dashboard Layout Routes */}
            <Route
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<AdminDashboard />} />
              <Route path="/database-demo" element={<DatabaseDemoPage />} />
              <Route path="/reports" element={<ReportsAnalytics />} />

              {/* Student Features */}
              <Route
                path="/register-courses"
                element={
                  <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
                    <CourseRegistrationPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-grades"
                element={
                  <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
                    <StudentAcademicResults />
                  </ProtectedRoute>
                }
              />

              {/* Faculty Features */}
              <Route
                path="/faculty-marks"
                element={
                  <ProtectedRoute allowedRoles={['FACULTY', 'ADMIN']}>
                    <FacultyMarksManagement />
                  </ProtectedRoute>
                }
              />

              {/* Admin Management Features */}
              <Route
                path="/departments"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <DepartmentManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/faculty"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <FacultyManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/students"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <StudentManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/courses"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <CourseManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/semesters"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <SemesterManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/offerings"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'FACULTY']}>
                    <CourseOfferingManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/registrations"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <AllRegistrationsPage />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
