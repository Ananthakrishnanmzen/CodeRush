import { Fragment } from 'react';

interface LevelStepperProps {
  currentLevel: number;
  className?: string;
}

const ALL_LEVELS = [1, 2, 3, 4, 5];

export function LevelStepper({ currentLevel, className = '' }: LevelStepperProps) {
  return (
    <div className={`level-stepper ${className}`.trim()}>
      {ALL_LEVELS.map((num, idx) => (
        <Fragment key={num}>
          <div
            className={`level-node ${
              num < currentLevel ? 'done' : num === currentLevel ? 'active' : ''
            }`}
          >
            {num < currentLevel ? <i className="bi bi-check-lg" /> : num}
          </div>
          {idx < ALL_LEVELS.length - 1 && (
            <div style={{ width: 22, height: 2, background: 'rgba(148,163,184,0.25)' }} />
          )}
        </Fragment>
      ))}
    </div>
  );
}
