import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ToastProvider } from './context/ToastContext';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { ArenaRedirectPage } from './pages/ArenaRedirectPage';
import { LandingPage } from './pages/LandingPage';
import { LevelCompletedPage } from './pages/LevelCompletedPage';
import { LevelPage } from './pages/LevelPage';
import { RegisterPage } from './pages/RegisterPage';
import { StudentResultPage } from './pages/StudentResultPage';

const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route path="/quiz" element={<ArenaRedirectPage />} />
            <Route path="/quiz/level/:levelNumber" element={<LevelPage />} />
            <Route path="/quiz/level/:levelNumber/completed" element={<LevelCompletedPage />} />

            <Route path="/results/my-result" element={<StudentResultPage />} />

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
      </ToastProvider>
    </BrowserRouter>
  );
}
