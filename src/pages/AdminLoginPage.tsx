import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { apiAdminSignIn, apiCheckIsAdmin, isLocalDemoMode } from '../lib/api';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    document.title = 'CodeRush | Admin Login';
  }, []);

  useEffect(() => {
    let active = true;

    async function checkAdminSession() {
      const isAdmin = await apiCheckIsAdmin();
      if (!active) return;
      if (isAdmin) {
        navigate('/admin', { replace: true });
        return;
      }
      setChecking(false);
    }

    void checkAdminSession();
    return () => {
      active = false;
    };
  }, [navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      const ok = await apiAdminSignIn(email, password);
      if (!ok) {
        setErrorMsg('Invalid admin credentials or insufficient permissions.');
        addToast('Invalid admin credentials or insufficient permissions.', 'danger');
        return;
      }

      navigate('/admin', { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed.';
      setErrorMsg(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-info mb-3" role="status" />
        <div className="text-secondary small">Checking admin session...</div>
      </div>
    );
  }

  return (
    <div className="row justify-content-center py-4 animate-fade-up">
      <div className="col-md-6 col-lg-5">
        <div className="cyber-card p-4 p-md-5">
          <div className="text-center mb-4">
            <div className="hero-badge mb-3">
              <i className="bi bi-shield-lock-fill" />
              <span>ADMIN PORTAL</span>
            </div>
            <h2 className="font-display fw-bold text-white mb-1">CodeRush Admin</h2>
            <p className="text-secondary small mb-0">
              {isLocalDemoMode
                ? 'Sign in with the local preview admin credentials below.'
                : 'Sign in with your Supabase Admin email and password.'}
            </p>
          </div>

          {isLocalDemoMode && (
            <div className="p-3 rounded-3 mb-3 font-mono small" style={{ background: 'rgba(0, 240, 255, 0.08)', border: '1px solid rgba(0, 240, 255, 0.28)' }}>
              <div className="d-flex justify-content-between align-items-center gap-2">
                <div>
                  <div className="text-info fw-semibold">Local Preview Credentials</div>
                  <div className="text-light-emphasis">admin@coderush.local / admin123</div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-info py-1 px-2"
                  onClick={() => {
                    setEmail('admin@coderush.local');
                    setPassword('admin123');
                  }}
                >
                  Fill
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {errorMsg && (
              <div className="alert alert-danger border-0 small mb-3">
                <i className="bi bi-exclamation-triangle-fill me-2" />
                {errorMsg}
              </div>
            )}

            <div className="mb-3">
              <label htmlFor="id_admin_email" className="form-label text-light fw-semibold">
                Admin Email
              </label>
              <input
                type="email"
                id="id_admin_email"
                className="form-control cyber-input"
                placeholder="admin@example.com"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="mb-4">
              <label htmlFor="id_admin_password" className="form-label text-light fw-semibold">
                Password
              </label>
              <input
                type="password"
                id="id_admin_password"
                className="form-control cyber-input"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-cyber w-100 py-3" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" />
                  Signing in...
                </>
              ) : (
                <>
                  <i className="bi bi-box-arrow-in-right me-2" />
                  Login to Dashboard
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
