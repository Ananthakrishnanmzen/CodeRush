import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { isLocalDemoMode } from '../lib/api';
import { resetLocalDemoData } from '../lib/localDemoStore';
import { ParticlesCanvas } from './ParticlesCanvas';

export function Layout({ children }: { children: ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);
  const { toasts, addToast, dismissToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <>
      <ParticlesCanvas />

      <nav className="navbar navbar-expand-lg cr-navbar py-3">
        <div className="container">
          <Link className="cr-brand" to="/" onClick={() => setNavOpen(false)}>
            <span className="cr-brand-icon">
              <i className="bi bi-terminal-fill" />
            </span>
            <span>CodeRush</span>
            <span
              className="badge bg-info bg-opacity-10 text-info border border-info border-opacity-25 font-mono d-none d-sm-inline-flex align-items-center gap-1 ms-1"
              style={{ fontSize: '0.65rem', WebkitTextFillColor: '#22d3ee' }}
            >
              <span className="cr-live-dot" />
              SOURCE
            </span>
          </Link>

          <button
            className="navbar-toggler border-secondary"
            type="button"
            aria-label="Toggle navigation"
            aria-expanded={navOpen}
            onClick={() => setNavOpen((prev) => !prev)}
          >
            <span className="navbar-toggler-icon" />
          </button>

          <div className={`collapse navbar-collapse ${navOpen ? 'show' : ''}`} id="crNavbar">
            <ul className="navbar-nav ms-auto align-items-lg-center gap-2 mt-3 mt-lg-0">
              <li className="nav-item">
                <Link
                  className={`nav-link text-light fw-medium cr-nav-pill ${isActive('/') ? 'active-link' : ''}`}
                  to="/"
                  onClick={() => setNavOpen(false)}
                >
                  <i className="bi bi-house-door me-1" />
                  Home
                </Link>
              </li>
              <li className="nav-item">
                <Link
                  className={`nav-link text-light fw-medium cr-nav-pill ${
                    isActive('/register') || isActive('/quiz') ? 'active-link' : ''
                  }`}
                  to="/register"
                  onClick={() => setNavOpen(false)}
                >
                  <i className="bi bi-lightning-charge-fill text-info me-1" />
                  Arena
                </Link>
              </li>
              <li className="nav-item">
                <Link
                  className={`nav-link text-secondary fw-medium cr-nav-pill ${isActive('/admin') ? 'active-link' : ''}`}
                  to="/admin/login"
                  onClick={() => setNavOpen(false)}
                >
                  <i className="bi bi-shield-lock me-1" />
                  Admin
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </nav>

      <main className="cr-main-wrapper py-4 py-md-5">
        <div className="container">
          {isLocalDemoMode && (
            <div className="alert cyber-card border-info border-opacity-40 text-light mb-4 py-2 px-3" role="status">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div className="d-flex align-items-center gap-2 small">
                  <span className="badge bg-info bg-opacity-15 text-info border border-info border-opacity-40 font-mono">
                    LOCAL PREVIEW MODE
                  </span>
                  <span className="text-light-emphasis">
                    Running locally in your browser with all 5 levels &amp; 30 challenges. Add{' '}
                    <code>VITE_SUPABASE_URL</code> &amp; <code>VITE_SUPABASE_ANON_KEY</code> in{' '}
                    <code>.env</code> or Vercel to switch automatically to live <strong>supabase.co</strong>.
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-info py-0 px-2 font-mono"
                  style={{ fontSize: '0.74rem' }}
                  onClick={() => {
                    resetLocalDemoData();
                    addToast('Local preview session & demo data reset.', 'info');
                    navigate('/register', { replace: true });
                  }}
                >
                  <i className="bi bi-arrow-counterclockwise me-1" />
                  Reset Demo
                </button>
              </div>
            </div>
          )}

          {toasts.length > 0 && (
            <div className="mb-4">
              {toasts.map((toast) => (
                <div
                  key={toast.id}
                  className={`alert alert-${toast.variant} alert-dismissible fade show cyber-card border-0 text-light`}
                  role="alert"
                >
                  <i className="bi bi-info-circle-fill text-info me-2" />
                  {toast.text}
                  <button
                    type="button"
                    className="btn-close btn-close-white"
                    aria-label="Close"
                    onClick={() => dismissToast(toast.id)}
                  />
                </div>
              ))}
            </div>
          )}

          {children}
        </div>
      </main>

      <footer className="cr-footer">
        <div className="container text-center">
          <div className="font-display fw-bold fs-5 text-white mb-1">CodeRush</div>
          <div className="text-secondary small mb-2 font-mono">
            &lt; C PROGRAMMING CODING CHALLENGE /&gt;
          </div>
          <div className="small text-info fw-semibold">
            Organized by <span className="text-white">SOURCE</span> &mdash; Santhigiri Outreach for Upskilling, Research,
            Creativity and Exploration
          </div>
        </div>
      </footer>
    </>
  );
}
