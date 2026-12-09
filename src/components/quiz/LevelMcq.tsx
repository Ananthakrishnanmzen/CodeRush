import { useState, type FormEvent } from 'react';
import type { LevelInfo, PublicQuestion, StudentProfile } from '../../types';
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

  const total = questions.length;
  const currentQuestion = questions[currentIdx];
  const answeredCount = Object.values(answers).filter(Boolean).length;
  const progressPct = total > 0 ? Math.round(((currentIdx + 1) / total) * 100) : 0;

  const handleSelect = (questionId: number, option: string) => {
    setAnswers((prev) => ({ ...prev, [String(questionId)]: option }));
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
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
        {/* Top Arena Bar */}
        <div className="cyber-card p-3 p-md-4 mb-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
            <div>
              <span className="badge bg-info bg-opacity-10 text-info border border-info border-opacity-25 px-3 py-2 mb-2">
                LEVEL {level.number} OF 5
              </span>
              <h3 className="font-display fw-bold text-white mb-0">{level.title}</h3>
              <div className="text-secondary small">{level.description}</div>
            </div>
            <div className="text-end">
              <div className="small text-secondary">Challenger</div>
              <div className="fw-semibold text-white">
                {student.name} <span className="text-info">({student.roll_number})</span>
              </div>
            </div>
          </div>

          <LevelStepper currentLevel={level.number} className="mb-3" />

          {/* Question Progress */}
          <div className="d-flex justify-content-between small text-secondary mb-1">
            <span>
              Question {currentIdx + 1} of {total}
            </span>
            <span>
              {answeredCount} / {total} Answered
            </span>
          </div>
          <div className="cyber-progress">
            <div className="cyber-progress-bar" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        {/* Quiz Form */}
        <form onSubmit={handleFormSubmit} id="mcq-level-form">
          <div key={currentQuestion.id} className="cyber-card p-4 p-md-5 mb-4 animate-fade-up">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="font-display text-info fw-bold">
                QUESTION {currentIdx + 1} / {total}
              </span>
              <span className="badge bg-primary bg-opacity-20 text-light border border-primary border-opacity-25">
                {currentQuestion.marks} Mark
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
                <pre className="p-3 m-0 font-mono text-info" style={{ overflowX: 'auto' }}>
                  {currentQuestion.code_snippet}
                </pre>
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
                      <span className="text-light">{currentQuestion[field]}</span>
                    </label>
                  </div>
                );
              })}
            </div>

            <div className="d-flex justify-content-between align-items-center mt-4 pt-3 border-top border-secondary border-opacity-25">
              <button
                type="button"
                className="btn btn-cyber-outline"
                disabled={currentIdx === 0 || submitting}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              >
                <i className="bi bi-arrow-left me-1" />
                Previous Question
              </button>

              {currentIdx < total - 1 ? (
                <button
                  type="button"
                  className="btn btn-cyber"
                  onClick={() => setCurrentIdx((i) => Math.min(total - 1, i + 1))}
                >
                  Next Question
                  <i className="bi bi-arrow-right ms-2" />
                </button>
              ) : (
                <button type="submit" className="btn btn-cyber" disabled={submitting}>
                  {submitting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check2-all me-2" />
                      Submit Level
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
