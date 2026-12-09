import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { clearStudentSessionToken, getStudentSessionToken } from '../lib/studentSession';
import { supabase } from '../lib/supabase';
import type { StudentProfile, StudentStateResponse } from '../types';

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

      const { data, error } = await supabase.rpc('get_student_state', {
        p_session_token: token,
      });

      if (!active) return;

      const state = data as StudentStateResponse | null;
      if (error || !state?.authenticated || !state.student) {
        if (!error) clearStudentSessionToken();
        navigate('/register', { replace: true });
        return;
      }

      if (!state.is_completed) {
        navigate('/quiz', { replace: true });
        return;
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
        <div className="text-secondary small">Loading confirmation...</div>
      </div>
    );
  }

  return (
    <div className="row justify-content-center py-4 animate-fade-up">
      <div className="col-lg-8">
        <div className="cyber-card p-4 p-md-5 text-center">
          <div className="hero-badge mb-3">
            <i className="bi bi-check2-circle" />
            <span>SUBMISSION RECORDED</span>
          </div>

          <h2 className="font-display fw-bold text-white mb-2">Thank You for Participating!</h2>
          <p className="text-secondary mb-4">
            {student.name} &bull; Roll No: <span className="text-info">{student.roll_number}</span> &bull;{' '}
            {student.batch}
          </p>

          <div
            className="py-4 px-4 rounded-4 mb-4"
            style={{
              background: 'rgba(4, 9, 24, 0.78)',
              border: '1px solid rgba(34, 211, 238, 0.3)',
            }}
          >
            <i
              className="bi bi-shield-check text-info mb-3 d-inline-block"
              style={{ fontSize: '3rem' }}
            />
            <h4 className="font-display text-white mb-2">All 5 Levels Submitted</h4>
            <p className="text-light-emphasis mb-0">
              Your responses have been securely saved. Official results will be announced by the{' '}
              <span className="text-info fw-semibold">SOURCE</span> organizing team.
            </p>
          </div>

          <div className="d-flex justify-content-center gap-3">
            <Link to="/" className="btn btn-cyber-outline">
              <i className="bi bi-house-door me-2" />
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
