import { useEffect, useState, type FormEvent } from 'react';
import type { LevelInfo, PublicQuestion, StudentProfile } from '../../types';
import { CCodeBlock } from '../CCodeBlock';
import { LevelStepper } from '../LevelStepper';

interface LevelMcqProps {
  student: StudentProfile;
  level: LevelInfo;
  questions: PublicQuestion[];
  submitting: boolean;
  onSubmit: (answers: Record<string, string>) => Promise<void>;
}

const OPTION_KEYS = [
  { key: 'A', field: 'option_a' },
  { key: 'B', field: 'option_b' },
  { key: 'C', field: 'option_c' },
  { key: 'D', field: 'option_d' },
] as const;

export function LevelMcq({ student, level, questions, submitting, onSubmit }: LevelMcqProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [confirmUnanswered, setConfirmUnanswered] = useState(false);

  const total = questions.length;
  const currentQuestion = questions[currentIdx];
  const answeredCount = Object.values(answers).filter(Boolean).length;
  const unansweredCount = Math.max(0, total - answeredCount);
  const progressPct = total > 0 ? Math.round(((currentIdx + 1) / total) * 100) : 0;

  const handleSelect = (questionId: number, option: string) => {
    setAnswers((prev) => ({ ...prev, [String(questionId)]: option }));
    setConfirmUnanswered(false);
  };

  // Keyboard shortcuts: A/B/C/D to answer, Left/Right arrows to navigate
  useEffect(() => {
    if (!currentQuestion || submitting) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }

      const upper = e.key.toUpperCase();
      if (upper === 'A' || upper === 'B' || upper === 'C' || upper === 'D') {
        handleSelect(currentQuestion.id, upper);
      } else if (e.key === 'ArrowRight' && currentIdx < total - 1) {
        setCurrentIdx((i) => Math.min(total - 1, i + 1));
        setConfirmUnanswered(false);
      } else if (e.key === 'ArrowLeft' && currentIdx > 0) {
        setCurrentIdx((i) => Math.max(0, i - 1));
        setConfirmUnanswered(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentQuestion, currentIdx, total, submitting]);

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (unansweredCount > 0 && !confirmUnanswered) {
      setConfirmUnanswered(true);
      return;
    }
    await onSubmit(answers);
  };

  if (!currentQuestion) {
    return (
      <div className="cyber-card p-5 text-center text-secondary">
        No questions found for Level {level.number}.
      </div>
    );
  }

  return (
    <div className="row justify-content-center animate-fade-up">
      <div className="col-lg-9">
        {/* Top Arena HUD */}
        <div className="cyber-card p-3 p-md-4 mb-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
            <div>
              <span className="badge bg-info bg-opacity-10 text-info border border-info border-opacity-25 px-3 py-2 mb-2 font-mono">
                STAGE 0{level.number} OF 05 &bull; MCQ SPRINT
              </span>
              <h3 className="font-display fw-bold text-white mb-0">{level.title}</h3>
              <div className="text-secondary small">{level.description}</div>
            </div>
            <div className="text-end">
              <div className="small text-secondary font-mono">CHALLENGER</div>
              <div className="fw-semibold text-white">
                {student.name} <span className="text-info font-mono">(#{student.roll_number})</span>
              </div>
            </div>
          </div>

          <LevelStepper currentLevel={level.number} className="mb-3" />

          {/* Question Progress Bar */}
          <div className="d-flex justify-content-between small text-secondary mb-1 font-mono">
            <span>
              Question {currentIdx + 1} / {total}
            </span>
            <span className={answeredCount === total ? 'text-success fw-semibold' : ''}>
              {answeredCount} / {total} Answered
            </span>
          </div>
          <div className="cyber-progress mb-3">
            <div className="cyber-progress-bar" style={{ width: `${progressPct}%` }} />
          </div>

          {/* Direct Question Navigator Pills */}
          <div className="d-flex flex-wrap justify-content-center gap-2">
            {questions.map((q, idx) => {
              const isAnswered = Boolean(answers[String(q.id)]);
              const isCurrent = idx === currentIdx;
              return (
                <button
                  key={q.id}
                  type="button"
                  className={`cr-q-pill ${isCurrent ? 'current' : isAnswered ? 'answered' : ''}`}
                  title={`Jump to Question ${idx + 1}`}
                  onClick={() => {
                    setCurrentIdx(idx);
                    setConfirmUnanswered(false);
                  }}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quiz Form */}
        <form onSubmit={handleFormSubmit} id="mcq-level-form">
          <div key={currentQuestion.id} className="cyber-card p-4 p-md-5 mb-4 animate-fade-up">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="font-display text-info fw-bold">
                QUESTION {currentIdx + 1} / {total}
              </span>
              <span className="badge bg-primary bg-opacity-20 text-light border border-primary border-opacity-25 font-mono">
                {currentQuestion.marks} MARK
              </span>
            </div>

            <h5 className="text-white fw-semibold lh-base mb-4" style={{ whiteSpace: 'pre-line' }}>
              {currentQuestion.question_text}
            </h5>

            {currentQuestion.code_snippet && (
              <div className="code-window mb-4">
                <div className="code-window-header">
                  <div className="code-dots">
                    <span style={{ background: '#ef4444' }} />
                    <span style={{ background: '#f59e0b' }} />
                    <span style={{ background: '#10b981' }} />
                  </div>
                  <span className="font-mono">snippet.c</span>
                </div>
                <CCodeBlock code={currentQuestion.code_snippet} />
              </div>
            )}

            <div className="d-grid gap-3">
              {OPTION_KEYS.map(({ key, field }) => {
                const inputId = `q${currentQuestion.id}_${key.toLowerCase()}`;
                const checked = answers[String(currentQuestion.id)] === key;
                return (
                  <div key={key}>
                    <input
                      className="d-none mcq-radio"
                      type="radio"
                      name={`question_${currentQuestion.id}`}
                      id={inputId}
                      value={key}
                      checked={checked}
                      onChange={() => handleSelect(currentQuestion.id, key)}
                    />
                    <label className="mcq-option-label" htmlFor={inputId}>
                      <span className="mcq-option-key">{key}</span>
                      <span className="text-light flex-grow-1">{currentQuestion[field]}</span>
                      {checked && <i className="bi bi-check-circle-fill text-info fs-5" />}
                    </label>
                  </div>
                );
              })}
            </div>

            {confirmUnanswered && unansweredCount > 0 && (
              <div className="alert alert-warning border-warning border-opacity-50 bg-warning bg-opacity-10 text-warning small mt-4 mb-0 d-flex align-items-center justify-content-between flex-wrap gap-2">
                <div>
                  <i className="bi bi-exclamation-triangle-fill me-2" />
                  You still have <strong>{unansweredCount}</strong> unanswered question
                  {unansweredCount > 1 ? 's' : ''}. Review using the pills above or click{' '}
                  <strong>Submit Anyway</strong>.
                </div>
              </div>
            )}

            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mt-4 pt-3 border-top border-secondary border-opacity-25">
              <button
                type="button"
                className="btn btn-cyber-outline"
                disabled={currentIdx === 0 || submitting}
                onClick={() => {
                  setCurrentIdx((i) => Math.max(0, i - 1));
                  setConfirmUnanswered(false);
                }}
              >
                <i className="bi bi-arrow-left me-1" />
                Previous
              </button>

              <span className="font-mono text-secondary d-none d-md-inline" style={{ fontSize: '0.74rem' }}>
                Keys: [A-D] select &bull; [&larr;/&rarr;] switch
              </span>

              {currentIdx < total - 1 ? (
                <button
                  type="button"
                  className="btn btn-cyber"
                  onClick={() => {
                    setCurrentIdx((i) => Math.min(total - 1, i + 1));
                    setConfirmUnanswered(false);
                  }}
                >
                  Next
                  <i className="bi bi-arrow-right ms-2" />
                </button>
              ) : (
                <button type="submit" className="btn btn-cyber" disabled={submitting}>
                  {submitting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" />
                      Submitting...
                    </>
                  ) : confirmUnanswered ? (
                    <>
                      <i className="bi bi-check2-all me-2" />
                      Submit Anyway
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check2-all me-2" />
                      Submit Level {level.number}
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
