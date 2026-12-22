import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/ToastProvider';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RoleProtectedRoute } from './components/RoleProtectedRoute';
import { BrandLogo } from './components/BrandLogo';
import { LoadingSkeleton } from './components/LoadingSkeleton';

import LandingPage from './pages/LandingPage';

const AuthPage = lazy(() => import('./pages/AuthPage'));
const OnboardingPage = lazy(() => import('./pages/OnboardingPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const TransactionsPage = lazy(() => import('./pages/TransactionsPage'));
const PassportPage = lazy(() => import('./pages/PassportPage'));
const LoanSimulatorPage = lazy(() => import('./pages/LoanSimulatorPage'));
const StressSimulatorPage = lazy(() => import('./pages/StressSimulatorPage'));
const GrowthPlannerPage = lazy(() => import('./pages/GrowthPlannerPage'));
const CoachPage = lazy(() => import('./pages/CoachPage'));
const SchemesPage = lazy(() => import('./pages/SchemesPage'));
const MentorsPage = lazy(() => import('./pages/MentorsPage'));
const ConsultationsPage = lazy(() => import('./pages/ConsultationsPage'));
const MentorDashboardPage = lazy(() => import('./pages/MentorDashboardPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'));
const UserGuidePage = lazy(() => import('./pages/UserGuidePage'));
const BusinessDigitalTwinPage = lazy(() => import('./pages/BusinessDigitalTwinPage'));
const LoanDocumentDecoderPage = lazy(() => import('./pages/LoanDocumentDecoderPage'));
const FraudShieldPage = lazy(() => import('./pages/FraudShieldPage'));
const CommunitySavingsPage = lazy(() => import('./pages/CommunitySavingsPage'));

const queryClient = new QueryClient();

function PageFallback() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm dark:border-slate-800 dark:bg-[#0f1522]">
        <BrandLogo showTagline />
        <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
          Loading module...
        </span>
      </div>
      <LoadingSkeleton rows={3} />
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Suspense fallback={<PageFallback />}>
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
              </Suspense>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
