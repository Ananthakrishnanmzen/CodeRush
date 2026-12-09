import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ConfettiCanvas } from '../components/ConfettiCanvas';
import { clearStudentSessionToken, getStudentSessionToken } from '../lib/studentSession';
import { supabase } from '../lib/supabase';
import type { LevelCompletedInfoResponse } from '../types';

export function LevelCompletedPage() {
  const { levelNumber: rawParam } = useParams();
  const levelNumber = Number(rawParam);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [info, setInfo] = useState<LevelCompletedInfoResponse | null>(null);

  useEffect(() => {
    let active = true;
    let timerId: number | undefined;

    async function verifyCompletion() {
      const token = getStudentSessionToken();
      if (!token) {
        navigate('/register', { replace: true });
        return;
      }

      const { data, error } = await supabase.rpc('get_level_completed_info', {
        p_session_token: token,
        p_level_number: levelNumber,
      });

      if (!active) return;

      const res = data as LevelCompletedInfoResponse | null;
      if (error || !res || res.status === 'unauthenticated') {
        if (!error) clearStudentSessionToken();
        navigate('/register', { replace: true });
        return;
      }

      if (res.status !== 'ok') {
        navigate('/quiz', { replace: true });
        return;
      }

      setInfo(res);
      document.title = res.is_final
        ? 'CodeRush | Challenge Completed!'
        : `CodeRush | Level ${res.level?.number ?? levelNumber} Completed!`;
      setLoading(false);

      // 2.5-second celebration before continue button becomes available
      timerId = window.setTimeout(() => {
        if (active) setUnlocked(true);
      }, 2500);
    }

    void verifyCompletion();
    return () => {
      active = false;
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, [levelNumber, navigate]);

  if (loading || !info) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-info mb-3" role="status" />
        <div className="text-secondary small">Verifying level completion...</div>
      </div>
    );
  }

  const isFinal = Boolean(info.is_final);
  const nextLevel = info.next_level_number;

  return (
    <>
      <ConfettiCanvas />

      <div className="row justify-content-center align-items-center py-5">
        <div className="col-lg-8 text-center">
          <div className="cyber-card p-5 position-relative overflow-hidden">
            {/* Glowing Energy Portal */}
            <div className="portal-ring mb-4">
              {isFinal ? (
                <i
                  className="bi bi-trophy-fill text-info"
                  style={{ fontSize: '4rem', filter: 'drop-shadow(0 0 18px #22d3ee)' }}
                />
              ) : (
                <i
                  className="bi bi-unlock-fill text-info"
                  style={{ fontSize: '3.8rem', filter: 'drop-shadow(0 0 18px #22d3ee)' }}
                />
              )}
            </div>

            {isFinal ? (
              <>
                <h1 className="celebration-title mb-3">CHALLENGE COMPLETED!</h1>
                <p className="font-display text-info fs-5 letter-spacing-1 mb-4">
                  ALL 5 LEVELS CONQUERED
                </p>
                {!unlocked ? (
                  <div className="text-secondary small mb-3">
                    <span className="spinner-border spinner-border-sm text-info me-2" />
                    Preparing your victory portal...
                  </div>
                ) : (
                  <Link
                    to="/results/my-result"
                    className="btn btn-cyber btn-lg px-5 py-3 btn-pulse-glow animate-fade-up"
                  >
                    <i className="bi bi-check-circle-fill me-2" />
                    FINISH CHALLENGE
                  </Link>
                )}
              </>
            ) : (
              <>
                <h1 className="celebration-title mb-3">LEVEL COMPLETED!</h1>
                <p className="font-display text-info fs-5 letter-spacing-1 mb-4">
                  NEXT LEVEL UNLOCKED
                </p>
                {!unlocked ? (
                  <div className="text-secondary small mb-3">
                    <span className="spinner-border spinner-border-sm text-info me-2" />
                    Unlocking Level {nextLevel}...
                  </div>
                ) : (
                  <Link
                    to={`/quiz/level/${nextLevel}`}
                    className="btn btn-cyber btn-lg px-5 py-3 btn-pulse-glow animate-fade-up"
                  >
                    <i className="bi bi-arrow-right-circle-fill me-2" />
                    GO TO NEXT LEVEL
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
