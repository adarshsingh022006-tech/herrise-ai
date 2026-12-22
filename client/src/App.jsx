import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/ToastProvider';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RoleProtectedRoute } from './components/RoleProtectedRoute';

import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import OnboardingPage from './pages/OnboardingPage';
import DashboardPage from './pages/DashboardPage';
import TransactionsPage from './pages/TransactionsPage';
import PassportPage from './pages/PassportPage';
import LoanSimulatorPage from './pages/LoanSimulatorPage';
import StressSimulatorPage from './pages/StressSimulatorPage';
import GrowthPlannerPage from './pages/GrowthPlannerPage';
import CoachPage from './pages/CoachPage';
import SchemesPage from './pages/SchemesPage';
import MentorsPage from './pages/MentorsPage';
import ConsultationsPage from './pages/ConsultationsPage';
import MentorDashboardPage from './pages/MentorDashboardPage';
import SettingsPage from './pages/SettingsPage';
import AdminPage from './pages/AdminPage';
import PrivacyPage from './pages/PrivacyPage';
import UserGuidePage from './pages/UserGuidePage';
import BusinessDigitalTwinPage from './pages/BusinessDigitalTwinPage';
import LoanDocumentDecoderPage from './pages/LoanDocumentDecoderPage';
import FraudShieldPage from './pages/FraudShieldPage';
import CommunitySavingsPage from './pages/CommunitySavingsPage';

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<AuthPage mode="login" />} />
                <Route path="/register" element={<AuthPage mode="register" />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/guide" element={<UserGuidePage />} />

                <Route
                  path="/onboarding"
                  element={
                    <ProtectedRoute allowIncompleteOnboarding>
                      <OnboardingPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/transactions"
                  element={
                    <ProtectedRoute>
                      <TransactionsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/passport"
                  element={
                    <ProtectedRoute>
                      <PassportPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/loan-simulator"
                  element={
                    <ProtectedRoute>
                      <LoanSimulatorPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/stress-simulator"
                  element={
                    <ProtectedRoute>
                      <StressSimulatorPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/growth-planner"
                  element={
                    <ProtectedRoute>
                      <GrowthPlannerPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/business-digital-twin"
                  element={
                    <ProtectedRoute>
                      <BusinessDigitalTwinPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/loan-document-decoder"
                  element={
                    <ProtectedRoute>
                      <LoanDocumentDecoderPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/community-savings"
                  element={
                    <ProtectedRoute>
                      <CommunitySavingsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/fraud-shield"
                  element={
                    <ProtectedRoute>
                      <FraudShieldPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/coach"
                  element={
                    <ProtectedRoute>
                      <CoachPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/schemes" element={<SchemesPage />} />
                <Route
                  path="/mentors"
                  element={
                    <ProtectedRoute>
                      <MentorsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/consultations"
                  element={
                    <ProtectedRoute>
                      <ConsultationsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <ProtectedRoute>
                      <SettingsPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/mentor-dashboard"
                  element={
                    <RoleProtectedRoute roles={['mentor', 'admin']}>
                      <MentorDashboardPage />
                    </RoleProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <RoleProtectedRoute roles={['admin']}>
                      <AdminPage />
                    </RoleProtectedRoute>
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
