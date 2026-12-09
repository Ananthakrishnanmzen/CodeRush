import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { supabase } from '../lib/supabase';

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
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!active) return;
      if (session) {
        const { data: isAdmin } = await supabase.rpc('check_is_admin');
        if (!active) return;
        if (isAdmin === true) {
          navigate('/admin', { replace: true });
          return;
        }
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
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.session) {
        setErrorMsg('Invalid admin credentials or insufficient permissions.');
        addToast('Invalid admin credentials or insufficient permissions.', 'danger');
        return;
      }

      const { data: isAdmin, error: adminErr } = await supabase.rpc('check_is_admin');
      if (adminErr || isAdmin !== true) {
        await supabase.auth.signOut();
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
              Sign in with your Supabase Admin email and password.
            </p>
          </div>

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
