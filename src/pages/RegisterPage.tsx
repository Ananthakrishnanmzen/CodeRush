import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import {
  clearStudentSessionToken,
  getStudentSessionToken,
  parseRegistrationRpcError,
  setStudentSessionToken,
} from '../lib/studentSession';
import { supabase } from '../lib/supabase';
import type { StudentStateResponse } from '../types';

interface FormErrors {
  name?: string;
  roll_number?: string;
  batch?: string;
  email?: string;
  general?: string;
}

export function RegisterPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [checkingSession, setCheckingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);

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
      const token = getStudentSessionToken();
      if (!token) {
        if (active) setCheckingSession(false);
        return;
      }

      const { data, error } = await supabase.rpc('get_student_state', {
        p_session_token: token,
      });

      if (!active) return;

      const state = data as StudentStateResponse | null;
      if (!error && state?.authenticated) {
        navigate('/quiz', { replace: true });
        return;
      }

      if (!error && state && !state.authenticated) {
        clearStudentSessionToken();
      }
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
      const { data, error } = await supabase.rpc('register_student', {
        p_name: name.trim(),
        p_roll_number: rollNumber.trim(),
        p_batch: batch,
        p_email: email.trim().toLowerCase(),
      });

      if (error) {
        const parsed = parseRegistrationRpcError(error.message);
        setErrors({ [parsed.field]: parsed.message });
        addToast('Please fix the errors highlighted below.', 'danger');
        return;
      }

      const payload = data as {
        session_token: string;
        student: { name: string };
      };

      setStudentSessionToken(payload.session_token);
      addToast(`Welcome to CodeRush, ${payload.student.name}! Level 1 is unlocked.`, 'success');
      navigate('/quiz/level/1', { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to register right now.';
      setErrors({ general: message });
      addToast(message, 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-info mb-3" role="status" />
        <div className="text-secondary small">Checking arena session...</div>
      </div>
    );
  }

  return (
    <div className="row justify-content-center py-3 animate-fade-up">
      <div className="col-md-8 col-lg-6">
        <div className="cyber-card p-4 p-md-5">
          <div className="text-center mb-4">
            <div className="hero-badge mb-3">
              <i className="bi bi-person-badge-fill" />
              <span>PLAYER REGISTRATION</span>
            </div>
            <h2 className="font-display fw-bold text-white mb-2">Join CodeRush</h2>
            <p className="text-secondary small mb-0">
              Enter your details below to unlock Level 1 of the C Programming Coding Challenge.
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

            <div className="mb-3">
              <label htmlFor="id_roll_number" className="form-label fw-semibold text-light">
                <i className="bi bi-hash me-1 text-info" />
                Roll Number
              </label>
              <input
                type="text"
                id="id_roll_number"
                className="form-control cyber-input"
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

            <div className="mb-3">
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
