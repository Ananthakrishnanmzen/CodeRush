import { useEffect, useState } from 'react';
import type { LevelInfo, StudentProfile } from '../../types';

interface HackerRankHeaderProps {
  student: StudentProfile;
  level: LevelInfo;
  answeredCount: number;
  totalQuestions: number;
  modeLabel: string;
}

const ALL_LEVELS = [1, 2, 3, 4, 5];

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function HackerRankHeader({
  student,
  level,
  answeredCount,
  totalQuestions,
  modeLabel,
}: HackerRankHeaderProps) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    setElapsed(0);
    const id = window.setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [level.number]);

  return (
    <div className="hr-topbar">
      {/* Left: Stage Title & Mini Level Stepper */}
      <div className="d-flex flex-wrap align-items-center gap-3">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <span className="badge bg-info bg-opacity-10 text-info border border-info border-opacity-30 font-mono">
              LEVEL 0{level.number} / 05
            </span>
            <span className="font-mono small text-secondary">{modeLabel}</span>
          </div>
          <h5 className="font-display fw-bold text-white mb-0">{level.title}</h5>
        </div>

        <div className="d-none d-xl-flex align-items-center gap-1 ms-2">
          {ALL_LEVELS.map((num) => (
            <span
              key={num}
              className="badge font-mono px-2 py-1"
              style={{
                background:
                  num < level.number
                    ? 'rgba(0, 234, 100, 0.14)'
                    : num === level.number
                      ? 'rgba(0, 240, 255, 0.2)'
                      : 'rgba(15, 23, 42, 0.7)',
                color:
                  num < level.number ? '#4ade80' : num === level.number ? '#00f0ff' : '#64748b',
                border:
                  num === level.number
                    ? '1px solid rgba(0, 240, 255, 0.5)'
                    : '1px solid rgba(148, 163, 184, 0.2)',
              }}
            >
              {num < level.number ? <i className="bi bi-check-lg" /> : `L${num}`}
            </span>
          ))}
        </div>
      </div>

      {/* Right: Stopwatch, Progress, Challenger */}
      <div className="d-flex flex-wrap align-items-center gap-2 gap-md-3">
        <div className="hr-timer-pill" title="Elapsed time on this level">
          <i className="bi bi-stopwatch" />
          <span>{formatElapsed(elapsed)}</span>
        </div>

        <span className="badge bg-dark border border-secondary border-opacity-50 px-3 py-2 font-mono text-light">
          <i className="bi bi-check2-square text-info me-1" />
          {answeredCount} / {totalQuestions} Done
        </span>

        <div className="text-end d-none sm-block d-sm-block">
          <div className="small fw-semibold text-white lh-sm">{student.name}</div>
          <div className="font-mono text-info" style={{ fontSize: '0.72rem' }}>
            #{student.roll_number} &bull; {student.batch}
          </div>
        </div>
      </div>
    </div>
  );
}
