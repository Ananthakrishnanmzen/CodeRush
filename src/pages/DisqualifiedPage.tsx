import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { apiGetStudentState } from '../lib/api';
import { getStudentSessionToken } from '../lib/studentSession';
import type { StudentProfile } from '../types';

interface LocationState {
  reason?: string;
  violations?: number;
}

export function DisqualifiedPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const navState = (location.state as LocationState | null) ?? null;

  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [reason, setReason] = useState<string>(
    navState?.reason || 'Multiple anti-cheat proctoring violations detected.'
  );
  const [violations, setViolations] = useState<number>(navState?.violations ?? 3);

  useEffect(() => {
    document.title = 'CodeRush | Disqualified';
    let active = true;

    async function loadStatus() {
      const token = getStudentSessionToken();
      if (!token) return;
      const state = await apiGetStudentState(token);
      if (!active) return;

      if (!state.authenticated) return;
      if (!state.is_disqualified) {
        // Admin reinstated the student
        navigate('/quiz', { replace: true });
        return;
      }

      if (state.student) setStudent(state.student);
      if (state.disqualification_reason) setReason(state.disqualification_reason);
      if (typeof state.violation_count === 'number') setViolations(state.violation_count);
    }

    void loadStatus();
    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <div className="row justify-content-center py-5 animate-fade-up">
      <div className="col-lg-8">
        <div
          className="cyber-card p-4 p-md-5 text-center"
          style={{
            borderColor: 'rgba(244, 63, 94, 0.7)',
            boxShadow: '0 20px 60px rgba(244, 63, 94, 0.2)',
          }}
        >
          <i
            className="bi bi-x-octagon-fill text-danger mb-3 d-inline-block"
            style={{ fontSize: '4rem', filter: 'drop-shadow(0 0 22px rgba(244,63,94,0.65))' }}
          />

          <div className="badge bg-danger px-3 py-2 font-mono mb-3">
            PROCTORING LOCK &bull; DISQUALIFIED
          </div>

          <h2 className="font-display fw-bold text-white mb-2">Challenge Access Terminated</h2>

          {student && (
            <p className="text-secondary font-mono small mb-4">
              {student.name} &bull; Roll No: <span className="text-danger">#{student.roll_number}</span>{' '}
              &bull; {student.batch}
            </p>
          )}

          <div
            className="p-4 rounded-4 mb-4 text-start"
            style={{
              background: 'rgba(56, 8, 22, 0.5)',
              border: '1px solid rgba(244, 63, 94, 0.4)',
            }}
          >
            <div className="font-mono small text-danger fw-bold mb-1">
              RECORDED STRIKES: {violations} / 3
            </div>
            <div className="text-light mb-2">{reason}</div>
            <div className="small text-secondary mb-0">
              Your session has been locked and flagged on the live SOURCE Admin Control Center. If you
              believe this was caused by a device error, please report immediately to a SOURCE event
              coordinator for manual review.
            </div>
          </div>

          <Link to="/" className="btn btn-cyber-outline px-4">
            <i className="bi bi-house-door me-2" />
            Return to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
