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
  const [unlockProgress, setUnlockProgress] = useState(12);
  const [info, setInfo] = useState<LevelCompletedInfoResponse | null>(null);

  useEffect(() => {
    let active = true;
    let timerId: number | undefined;
    let progressInterval: number | undefined;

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

      const start = Date.now();
      progressInterval = window.setInterval(() => {
        if (!active) return;
        const pct = Math.min(100, Math.round(((Date.now() - start) / 2500) * 100));
        setUnlockProgress(pct);
      }, 60);

      // 2.5-second celebration before continue button becomes available
      timerId = window.setTimeout(() => {
        if (active) {
          setUnlockProgress(100);
          setUnlocked(true);
        }
        if (progressInterval !== undefined) window.clearInterval(progressInterval);
      }, 2500);
    }

    void verifyCompletion();
    return () => {
      active = false;
      if (timerId !== undefined) window.clearTimeout(timerId);
      if (progressInterval !== undefined) window.clearInterval(progressInterval);
    };
  }, [levelNumber, navigate]);

  if (loading || !info) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-info mb-3" role="status" />
        <div className="text-secondary small font-mono">Verifying stage completion...</div>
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
          <div className="cyber-card p-4 p-md-5 position-relative overflow-hidden">
            <div className="hero-badge mb-4">
              <i className="bi bi-check2-circle" />
              <span>STAGE 0{info.level?.number ?? levelNumber} LOCKED IN</span>
            </div>

            {/* Glowing Energy Portal */}
            <div className="portal-ring mb-4">
              {isFinal ? (
                <i
                  className="bi bi-trophy-fill"
                  style={{ fontSize: '4.2rem', color: '#fbbf24', filter: 'drop-shadow(0 0 22px #f59e0b)' }}
                />
              ) : (
                <i
                  className="bi bi-unlock-fill text-info"
                  style={{ fontSize: '3.9rem', filter: 'drop-shadow(0 0 20px #00f0ff)' }}
                />
              )}
            </div>

            {isFinal ? (
              <>
                <h1 className="celebration-title mb-2">CHALLENGE COMPLETED!</h1>
                <p className="font-mono text-info fs-6 letter-spacing-1 mb-4">
                  ALL 5 STAGES CONQUERED &bull; EXIT CODE 0
                </p>
                {!unlocked ? (
                  <div className="mx-auto" style={{ maxWidth: 340 }}>
                    <div className="text-secondary small font-mono mb-2">
                      <span className="spinner-border spinner-border-sm text-info me-2" />
                      Preparing victory portal... {unlockProgress}%
                    </div>
                    <div className="cyber-progress">
                      <div className="cyber-progress-bar" style={{ width: `${unlockProgress}%` }} />
                    </div>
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
                <h1 className="celebration-title mb-2">LEVEL COMPLETED!</h1>
                <p className="font-mono text-info fs-6 letter-spacing-1 mb-4">
                  STAGE 0{nextLevel} PORTAL UNLOCKED
                </p>
                {!unlocked ? (
                  <div className="mx-auto" style={{ maxWidth: 340 }}>
                    <div className="text-secondary small font-mono mb-2">
                      <span className="spinner-border spinner-border-sm text-info me-2" />
                      Compiling Level {nextLevel}... {unlockProgress}%
                    </div>
                    <div className="cyber-progress">
                      <div className="cyber-progress-bar" style={{ width: `${unlockProgress}%` }} />
                    </div>
                  </div>
                ) : (
                  <Link
                    to={`/quiz/level/${nextLevel}`}
                    className="btn btn-cyber btn-lg px-5 py-3 btn-pulse-glow animate-fade-up"
                  >
                    <i className="bi bi-arrow-right-circle-fill me-2" />
                    ENTER LEVEL {nextLevel}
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
