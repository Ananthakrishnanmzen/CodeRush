import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { apiGetPublicExamSettings, apiGetStudentState, apiRegisterStudent } from '../lib/api';
import {
  clearStudentSessionToken,
  getStudentSessionToken,
  parseRegistrationRpcError,
  setStudentSessionToken,
} from '../lib/studentSession';

interface FormErrors {
  name?: string;
  roll_number?: string;
  batch?: string;
  email?: string;
  general?: string;
}

const BARCODE_WIDTHS = [3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 1, 3, 2, 4, 1, 2, 3, 1, 2, 3];

export function RegisterPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [checkingSession, setCheckingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [acceptingResponses, setAcceptingResponses] = useState(true);
  const [closedMessage, setClosedMessage] = useState('');

  const [name, setName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [batch, setBatch] = useState('');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    document.title = 'CodeRush | Student Registration';
  }, []);

  useEffect(() => {
    let active = true;
    async function checkExistingSession() {
      const settings = await apiGetPublicExamSettings();
      if (!active) return;
      setAcceptingResponses(settings.accepting_responses);
      setClosedMessage(settings.closed_message);

      const token = getStudentSessionToken();
      if (!token) {
        if (active) setCheckingSession(false);
        return;
      }

      const state = await apiGetStudentState(token);

      if (!active) return;

      if (state.authenticated) {
        navigate('/quiz', { replace: true });
        return;
      }

      clearStudentSessionToken();
      setCheckingSession(false);
    }

    void checkExistingSession();
    return () => {
      active = false;
    };
  }, [navigate]);

  const validateClientSide = (): FormErrors => {
    const nextErrors: FormErrors = {};
    const trimmedName = name.trim();
    const trimmedRoll = rollNumber.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      nextErrors.name = 'Please enter your full name (at least 2 characters).';
    }

    if (!trimmedRoll) {
      nextErrors.roll_number = 'Roll number is required.';
    } else if (!/^\d+$/.test(trimmedRoll) || parseInt(trimmedRoll, 10) <= 0) {
      nextErrors.roll_number = 'Roll number must be a positive number (e.g., 1, 4, 15, 56).';
    }

    if (batch !== 'BCA A' && batch !== 'BCA B') {
      nextErrors.batch = 'Please select your batch.';
    }

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'A valid email address is required.';
    }

    return nextErrors;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const clientErrors = validateClientSide();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      addToast('Please fix the errors highlighted below.', 'danger');
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const payload = await apiRegisterStudent({
        name: name.trim(),
        rollNumber: rollNumber.trim(),
        batch,
        email: email.trim().toLowerCase(),
      });

      setStudentSessionToken(payload.session_token);
      addToast(`Welcome to CodeRush, ${payload.student.name}! Level 1 is unlocked.`, 'success');
      navigate('/quiz/level/1', { replace: true });
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : 'Unable to register right now.';
      const parsed = parseRegistrationRpcError(rawMessage);
      setErrors({ [parsed.field]: parsed.message });
      addToast('Please fix the errors highlighted below.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-info mb-3" role="status" />
        <div className="text-secondary small font-mono">Checking arena session...</div>
      </div>
    );
  }

  if (!acceptingResponses) {
    return (
      <div className="row justify-content-center py-5 animate-fade-up">
        <div className="col-md-8 col-lg-6">
          <div className="gf-header-card p-4 p-md-5 text-center">
            <i className="bi bi-lock-fill text-warning mb-3 d-inline-block" style={{ fontSize: '3.2rem' }} />
            <h2 className="font-display fw-bold text-white mb-2">Responses Closed</h2>
            <p className="text-light-emphasis mb-4">
              {closedMessage ||
                'CodeRush is currently not accepting new responses. Please contact the SOURCE organizing team.'}
            </p>
            <Link to="/" className="btn btn-cyber-outline px-4">
              <i className="bi bi-house-door me-2" />
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const displayRoll = rollNumber.trim() ? `#${rollNumber.trim()}` : '#---';

  return (
    <div className="row justify-content-center align-items-center g-4 py-2 animate-fade-up">
      {/* Live Holographic Competitor Pass Preview */}
      <div className="col-lg-5 order-2 order-lg-1">
        <div className="cr-pass-card p-4 p-md-4">
          <div className="cr-pass-inner">
            <div className="d-flex justify-content-between align-items-center mb-4">
              <div className="d-flex align-items-center gap-2">
                <span className="cr-brand-icon" style={{ width: 32, height: 32 }}>
                  <i className="bi bi-terminal-fill" />
                </span>
                <div>
                  <div className="font-display fw-bold text-white lh-1">CODERUSH</div>
                  <div className="font-mono text-info" style={{ fontSize: '0.68rem' }}>
                    COMPETITOR PASS
                  </div>
                </div>
              </div>
              <span className="badge bg-info bg-opacity-10 text-info border border-info border-opacity-50 font-mono">
                <span className="cr-live-dot me-1" />
                SOURCE FEST
              </span>
            </div>

            <div
              className="p-3 rounded-4 mb-4"
              style={{
                background: 'rgba(3, 6, 18, 0.72)',
                border: '1px solid rgba(0, 240, 255, 0.2)',
              }}
            >
              <div className="font-mono small text-secondary text-uppercase mb-1">Challenger</div>
              <div className="font-display fs-4 fw-bold text-white text-truncate">
                {name.trim() || 'YOUR NAME'}
              </div>
              <div className="font-mono small text-secondary text-truncate mt-1">
                {email.trim() || 'challenger@santhigiri.edu'}
              </div>
            </div>

            <div className="row g-2 mb-4">
              <div className="col-6">
                <div
                  className="p-2 px-3 rounded-3"
                  style={{ background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(148,163,184,0.18)' }}
                >
                  <div className="font-mono text-secondary" style={{ fontSize: '0.68rem' }}>
                    ROLL NUMBER
                  </div>
                  <div className="font-display fw-bold text-info fs-5">{displayRoll}</div>
                </div>
              </div>
              <div className="col-6">
                <div
                  className="p-2 px-3 rounded-3"
                  style={{ background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(148,163,184,0.18)' }}
                >
                  <div className="font-mono text-secondary" style={{ fontSize: '0.68rem' }}>
                    BATCH
                  </div>
                  <div className="font-display fw-bold text-white fs-5">{batch || 'BCA'}</div>
                </div>
              </div>
            </div>

            <div className="d-flex justify-content-between align-items-end pt-2 border-top border-secondary border-opacity-25">
              <div>
                <div className="font-mono text-success small fw-semibold">
                  <i className="bi bi-unlock-fill me-1" />
                  LEVEL 01 READY
                </div>
                <div className="font-mono text-secondary" style={{ fontSize: '0.7rem' }}>
                  SANTHIGIRI &bull; C ARENA
                </div>
              </div>
              <div className="cr-barcode" aria-hidden="true">
                {BARCODE_WIDTHS.map((w, i) => (
                  <span key={i} style={{ width: w }} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Registration Form */}
      <div className="col-lg-6 order-1 order-lg-2">
        <div className="cyber-card p-4 p-md-5">
          <div className="text-center text-md-start mb-4">
            <div className="hero-badge mb-3">
              <i className="bi bi-person-badge-fill" />
              <span>PLAYER REGISTRATION</span>
            </div>
            <h2 className="font-display fw-bold text-white mb-1">Join the Arena</h2>
            <p className="text-secondary small mb-0">
              Generate your CodeRush Competitor Pass to unlock Level 1 immediately.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            {errors.general && (
              <div className="alert alert-danger border-0 mb-3">
                <i className="bi bi-exclamation-triangle-fill me-2" />
                {errors.general}
              </div>
            )}

            <div className="mb-3">
              <label htmlFor="id_name" className="form-label fw-semibold text-light">
                <i className="bi bi-person me-1 text-info" />
                Full Name
              </label>
              <input
                type="text"
                id="id_name"
                className="form-control cyber-input"
                placeholder="Enter your full name"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              {errors.name && (
                <div className="text-danger small mt-1">
                  <i className="bi bi-exclamation-circle me-1" />
                  {errors.name}
                </div>
              )}
            </div>

            <div className="row g-3 mb-3">
              <div className="col-sm-6">
                <label htmlFor="id_roll_number" className="form-label fw-semibold text-light">
                  <i className="bi bi-hash me-1 text-info" />
                  Roll Number
                </label>
                <input
                  type="text"
                  id="id_roll_number"
                  className="form-control cyber-input font-mono"
                  placeholder="e.g. 1, 15, 56"
                  inputMode="numeric"
                  pattern="[0-9]+"
                  autoComplete="off"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  required
                />
                {errors.roll_number && (
                  <div className="text-danger small mt-1">
                    <i className="bi bi-exclamation-circle me-1" />
                    {errors.roll_number}
                  </div>
                )}
              </div>

              <div className="col-sm-6">
                <label htmlFor="id_batch" className="form-label fw-semibold text-light">
                  <i className="bi bi-diagram-3 me-1 text-info" />
                  Batch
                </label>
                <select
                  id="id_batch"
                  className="form-select cyber-input"
                  value={batch}
                  onChange={(e) => setBatch(e.target.value)}
                  required
                >
                  <option value="">Select your batch</option>
                  <option value="BCA A">BCA A</option>
                  <option value="BCA B">BCA B</option>
                </select>
                {errors.batch && (
                  <div className="text-danger small mt-1">
                    <i className="bi bi-exclamation-circle me-1" />
                    {errors.batch}
                  </div>
                )}
              </div>
            </div>

            <div className="mb-4">
              <label htmlFor="id_email" className="form-label fw-semibold text-light">
                <i className="bi bi-envelope me-1 text-info" />
                Email Address
              </label>
              <input
                type="email"
                id="id_email"
                className="form-control cyber-input"
                placeholder="you@example.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              {errors.email && (
                <div className="text-danger small mt-1">
                  <i className="bi bi-exclamation-circle me-1" />
                  {errors.email}
                </div>
              )}
            </div>

            <button type="submit" className="btn btn-cyber w-100 py-3" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" />
                  ENTERING ARENA...
                </>
              ) : (
                <>
                  <i className="bi bi-rocket-takeoff-fill me-2" />
                  ENTER THE ARENA
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
