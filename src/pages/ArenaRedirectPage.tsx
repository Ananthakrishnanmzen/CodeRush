import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { clearStudentSessionToken, getStudentSessionToken } from '../lib/studentSession';
import { supabase } from '../lib/supabase';
import type { StudentStateResponse } from '../types';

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

      const { data, error } = await supabase.rpc('get_student_state', {
        p_session_token: token,
      });

      if (!active) return;

      const state = data as StudentStateResponse | null;
      if (error || !state?.authenticated) {
        if (!error) clearStudentSessionToken();
        navigate('/register', { replace: true });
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
