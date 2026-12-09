import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LevelStepper } from '../components/LevelStepper';
import { apiGetStudentState } from '../lib/api';
import { clearStudentSessionToken, getStudentSessionToken } from '../lib/studentSession';
import type { StudentProfile } from '../types';

export function StudentResultPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [student, setStudent] = useState<StudentProfile | null>(null);

  useEffect(() => {
    document.title = 'CodeRush | Challenge Submitted';
  }, []);

  useEffect(() => {
    let active = true;

    async function loadState() {
      const token = getStudentSessionToken();
      if (!token) {
        navigate('/register', { replace: true });
        return;
      }

      const state = await apiGetStudentState(token);

      if (!active) return;

      if (!state.authenticated || !state.student) {
        clearStudentSessionToken();
        navigate('/register', { replace: true });
        return;
      }

      if (state.is_disqualified) {
        navigate('/disqualified', { replace: true });
        return;
      }

      if (!state.is_completed) {
        navigate('/quiz', { replace: true });
        return;
      }

      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }

      setStudent(state.student);
      setLoading(false);
    }

    void loadState();
    return () => {
      active = false;
    };
  }, [navigate]);

  if (loading || !student) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-info mb-3" role="status" />
        <div className="text-secondary small font-mono">Loading confirmation...</div>
      </div>
    );
  }

  return (
    <div className="row justify-content-center py-4 animate-fade-up">
      <div className="col-lg-8">
        <div className="cr-pass-card p-4 p-md-5 text-center">
          <div className="cr-pass-inner">
            <div className="hero-badge mb-3">
              <i className="bi bi-patch-check-fill" />
              <span>OFFICIAL FINISHER PASS</span>
            </div>

            <h2 className="font-display fw-bold text-white mb-2">Thank You for Participating!</h2>
            <p className="text-secondary font-mono small mb-4">
              {student.name} &bull; Roll No: <span className="text-info">#{student.roll_number}</span> &bull;{' '}
              <span className="badge bg-primary bg-opacity-25 text-info">{student.batch}</span>
            </p>

            <LevelStepper currentLevel={6} className="mb-4" />

            <div
              className="py-4 px-4 rounded-4 mb-4"
              style={{
                background: 'rgba(3, 6, 18, 0.8)',
                border: '1px solid rgba(0, 240, 255, 0.32)',
              }}
            >
              <i
                className="bi bi-shield-check text-info mb-3 d-inline-block"
                style={{ fontSize: '3.2rem', filter: 'drop-shadow(0 0 18px rgba(0,240,255,0.55))' }}
              />
              <h4 className="font-display text-white mb-2">All 5 Levels Submitted</h4>
              <p className="text-light-emphasis mb-0">
                Your responses and C code have been securely locked in. Official results and podium winners will be
                announced by the <span className="text-info fw-semibold">SOURCE</span> organizing team.
              </p>
            </div>

            <div className="d-flex justify-content-center gap-3">
              <Link to="/" className="btn btn-cyber-outline px-4">
                <i className="bi bi-house-door me-2" />
                Back to Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
