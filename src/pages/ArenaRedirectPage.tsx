import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiGetStudentState } from '../lib/api';
import { clearStudentSessionToken, getStudentSessionToken } from '../lib/studentSession';

export function ArenaRedirectPage() {
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    async function routeStudent() {
      const token = getStudentSessionToken();
      if (!token) {
        navigate('/register', { replace: true });
        return;
      }

      const state = await apiGetStudentState(token);

      if (!active) return;

      if (!state.authenticated) {
        clearStudentSessionToken();
        navigate('/register', { replace: true });
        return;
      }

      if (state.is_disqualified) {
        navigate('/disqualified', { replace: true });
        return;
      }

      if (state.is_completed || state.next_unlocked_level == null) {
        navigate('/results/my-result', { replace: true });
        return;
      }

      navigate(`/quiz/level/${state.next_unlocked_level}`, { replace: true });
    }

    void routeStudent();
    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <div className="text-center py-5">
      <div className="spinner-border text-info mb-3" role="status" />
      <div className="text-secondary small">Loading your arena progress...</div>
    </div>
  );
}
