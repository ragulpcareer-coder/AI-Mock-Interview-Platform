import { Suspense, lazy } from "react";
import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { InterviewProvider } from "./context/InterviewContext.jsx";
import { SettingsProvider } from "./context/SettingsContext.jsx";
import AppShell from "./layouts/AppShell.jsx";

const AnalyticsPage = lazy(() => import("./pages/AnalyticsPage.jsx"));
const AuthPage = lazy(() => import("./pages/AuthPage.jsx"));
const DashboardPage = lazy(() => import("./pages/DashboardPage.jsx"));
const ForgotPasswordPage = lazy(() => import("./pages/ForgotPasswordPage.jsx"));
const HistoryPage = lazy(() => import("./pages/HistoryPage.jsx"));
const InterviewPage = lazy(() => import("./pages/InterviewPage.jsx"));
const ProfilePage = lazy(() => import("./pages/ProfilePage.jsx"));
const RecruiterConsolePage = lazy(() => import("./pages/RecruiterConsolePage.jsx"));
const ResultsPage = lazy(() => import("./pages/ResultsPage.jsx"));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage.jsx"));
const SetupPage = lazy(() => import("./pages/SetupPage.jsx"));
const SignupPage = lazy(() => import("./pages/SignupPage.jsx"));
const TermsPage = lazy(() => import("./pages/TermsPage.jsx"));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage.jsx"));
const QuickPracticePage = lazy(() => import("./pages/QuickPracticePage.jsx"));

function RouteLoader() {
  return (
    <div className="screen-center">
      <div className="loading-orb" />
      <p>Loading interview workspace...</p>
    </div>
  );
}

function SessionGate() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="screen-center">
        <div className="loading-orb" />
        <p>Loading interview workspace...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

function RootRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return null;
  }

  return <Navigate to={user ? "/dashboard" : "/auth"} replace />;
}

function PublicLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

function RecruiterGate() {
  const { user, loading } = useAuth();

  if (loading) {
    return null;
  }

  if (!user || user.role === "candidate") {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

export default function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <InterviewProvider>
          <Suspense fallback={<RouteLoader />}>
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

              {/* Publicly accessible results for sharing */}
              <Route element={<PublicLayout />}>
                <Route path="/results/:id" element={<ResultsPage />} />
              </Route>

              {/* Protected workspace routes */}
              <Route element={<SessionGate />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/setup" element={<SetupPage />} />
                <Route path="/history" element={<HistoryPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/interview/:id" element={<InterviewPage />} />
                <Route path="/quick-practice" element={<QuickPracticePage />} />
                <Route element={<RecruiterGate />}>
                  <Route path="/recruiter" element={<RecruiterConsolePage />} />
                </Route>
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </InterviewProvider>
      </SettingsProvider>
    </AuthProvider>
  );
}
