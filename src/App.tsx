import { lazy, Suspense, useCallback, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { CodingIntroSplash } from './components/CodingIntroSplash';
import { Layout } from './components/Layout';
import { ToastProvider } from './context/ToastContext';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { ArenaRedirectPage } from './pages/ArenaRedirectPage';
import { DisqualifiedPage } from './pages/DisqualifiedPage';
import { LandingPage } from './pages/LandingPage';
import { LevelCompletedPage } from './pages/LevelCompletedPage';
import { LevelPage } from './pages/LevelPage';
import { RegisterPage } from './pages/RegisterPage';
import { StudentResultPage } from './pages/StudentResultPage';

const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);

function AppRouter() {
  const location = useLocation();
  const navigate = useNavigate();

  const isAdminRoute =
    location.pathname.startsWith('/admin') || location.pathname.startsWith('/results/admin');

  // In-memory state resets on EVERY fresh load and browser refresh,
  // guaranteeing the intro plays first and then redirects to Home (/).
  const [introDone, setIntroDone] = useState<boolean>(() => isAdminRoute);

  const handleIntroComplete = useCallback(() => {
    setIntroDone(true);
    navigate('/', { replace: true });
  }, [navigate]);

  if (!introDone && !isAdminRoute) {
    if (location.pathname !== '/intro') {
      return <Navigate to="/intro" replace />;
    }
    return <CodingIntroSplash visible onComplete={handleIntroComplete} />;
  }

  return (
    <Layout>
      <Routes>
        <Route path="/intro" element={<Navigate to="/" replace />} />
        <Route path="/" element={<LandingPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route path="/quiz" element={<ArenaRedirectPage />} />
        <Route path="/quiz/level/:levelNumber" element={<LevelPage />} />
        <Route path="/quiz/level/:levelNumber/completed" element={<LevelCompletedPage />} />

        <Route path="/results/my-result" element={<StudentResultPage />} />
        <Route path="/disqualified" element={<DisqualifiedPage />} />

        {/* Admin routes (plus legacy Django path aliases) */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route
          path="/admin"
          element={
            <Suspense
              fallback={
                <div className="text-center py-5">
                  <div className="spinner-border text-info mb-3" role="status" />
                  <div className="text-secondary small">Loading admin portal...</div>
                </div>
              }
            >
              <AdminDashboardPage />
            </Suspense>
          }
        />
        <Route path="/results/admin-login" element={<Navigate to="/admin/login" replace />} />
        <Route path="/results/admin-dashboard" element={<Navigate to="/admin" replace />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AppRouter />
      </ToastProvider>
    </BrowserRouter>
  );
}
