import { useState, type FormEvent } from 'react';
import type { LevelInfo, PublicQuestion, StudentProfile } from '../../types';
import { CCodeBlock } from '../CCodeBlock';
import { HackerRankHeader } from './HackerRankHeader';

interface LevelShortProps {
  student: StudentProfile;
  level: LevelInfo;
  questions: PublicQuestion[];
  submitting: boolean;
  onSubmit: (answers: Record<string, string>) => Promise<void>;
}

export function LevelShort({ student, level, questions, submitting, onSubmit }: LevelShortProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [confirmUnanswered, setConfirmUnanswered] = useState(false);

  const total = questions.length;
  const currentQuestion = questions[currentIdx];
  const answeredCount = questions.filter((q) => (answers[String(q.id)] ?? '').trim().length > 0).length;
  const unansweredCount = Math.max(0, total - answeredCount);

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

  const currentVal = answers[String(currentQuestion.id)] ?? '';

  return (
    <form onSubmit={handleFormSubmit} className="animate-fade-up">
      <div className="hr-shell">
        <HackerRankHeader
          student={student}
          level={level}
          answeredCount={answeredCount}
          totalQuestions={total}
          modeLabel="LOGIC & STDOUT PREDICTION"
        />

        {/* Question Palette Rail */}
        <div className="hr-rail">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span className="font-mono small text-secondary me-1">SCENARIOS:</span>
            {questions.map((q, idx) => {
              const isAns = (answers[String(q.id)] ?? '').trim().length > 0;
              const isCur = idx === currentIdx;
              return (
                <button
                  key={q.id}
                  type="button"
                  className={`hr-q-btn ${isCur ? 'current' : isAns ? 'answered' : ''}`}
                  onClick={() => {
                    setCurrentIdx(idx);
                    setConfirmUnanswered(false);
                  }}
                >
                  Q{idx + 1}
                </button>
              );
            })}
          </div>
          <span className="font-mono small text-secondary d-none d-sm-inline">
            Type exact output or keyword (no quotes)
          </span>
        </div>

        {/* Split-Pane Workspace */}
        <div className="hr-split">
          {/* LEFT PANE: Scenario Description */}
          <div className="hr-pane-left hr-no-select">
            <div className="d-flex align-items-center gap-2 mb-3">
              <span className="font-display text-info fw-bold">
                SCENARIO 0{currentIdx + 1} / 0{total}
              </span>
              <span className="badge font-mono hr-diff-medium">MEDIUM</span>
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
                  <span className="font-mono text-info">program_{currentIdx + 1}.c</span>
                  <span className="font-mono text-secondary">C99 / GCC</span>
                </div>
                <CCodeBlock code={currentQuestion.code_snippet} />
              </div>
            )}

            <div className="hr-sample-box">
              <div className="text-info fw-semibold mb-1">
                <i className="bi bi-terminal-fill me-2" />
                Output Format Rules
              </div>
              <ul className="mb-0 ps-3 text-secondary small">
                <li>Enter only the exact expected word, output, or C keyword.</li>
                <li>Do not include quotation marks around your answer.</li>
                <li>Match exact casing (e.g., uppercase output vs lowercase C keyword).</li>
              </ul>
            </div>
          </div>

          {/* RIGHT PANE: Output Terminal Input Console */}
          <div className="hr-pane-right">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="font-mono small text-info fw-semibold letter-spacing-1">
                STDOUT ANSWER CONSOLE
              </span>
              {currentVal.trim().length > 0 && (
                <span className="badge bg-success bg-opacity-15 text-success border border-success border-opacity-30 font-mono">
                  <i className="bi bi-check-lg me-1" />
                  ANSWER RECORDED
                </span>
              )}
            </div>

            <div className="code-window mb-3">
              <div className="code-window-header">
                <div className="code-dots">
                  <span style={{ background: '#ef4444' }} />
                  <span style={{ background: '#f59e0b' }} />
                  <span style={{ background: '#10b981' }} />
                </div>
                <span className="font-mono">terminal &bull; scenario_{currentIdx + 1}</span>
                {currentVal && (
                  <button
                    type="button"
                    className="btn btn-sm btn-link text-secondary text-decoration-none p-0 font-mono"
                    style={{ fontSize: '0.72rem' }}
                    onClick={() =>
                      setAnswers((prev) => ({ ...prev, [String(currentQuestion.id)]: '' }))
                    }
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="p-3">
                <label
                  htmlFor={`short_${currentQuestion.id}`}
                  className="form-label font-mono small text-secondary mb-2"
                >
                  <span className="text-success">$</span> ./evaluate_scenario_{currentIdx + 1} &rarr;
                  Your Answer:
                </label>
                <input
                  type="text"
                  className="form-control cyber-input font-mono fs-5"
                  id={`short_${currentQuestion.id}`}
                  placeholder="Type exact output here..."
                  autoComplete="off"
                  spellCheck={false}
                  value={currentVal}
                  onChange={(e) => {
                    setAnswers((prev) => ({ ...prev, [String(currentQuestion.id)]: e.target.value }));
                    setConfirmUnanswered(false);
                  }}
                />
                <div className="d-flex justify-content-between font-mono text-secondary mt-2" style={{ fontSize: '0.72rem' }}>
                  <span>Whitespace is automatically trimmed on submit</span>
                  <span>{currentVal.trim().length} chars</span>
                </div>
              </div>
            </div>

            <div className="flex-grow-1" />

            {confirmUnanswered && unansweredCount > 0 && (
              <div className="alert alert-warning border-warning border-opacity-50 bg-warning bg-opacity-10 text-warning small mb-3">
                <i className="bi bi-exclamation-triangle-fill me-2" />
                <strong>{unansweredCount}</strong> scenario{unansweredCount > 1 ? 's have' : ' has'}{' '}
                no answer yet. Review above or click <strong>Submit Anyway</strong>.
              </div>
            )}

            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 pt-3 border-top border-secondary border-opacity-25">
              <button
                type="button"
                className="btn btn-cyber-outline btn-sm px-3 py-2"
                disabled={currentIdx === 0 || submitting}
                onClick={() => {
                  setCurrentIdx((i) => Math.max(0, i - 1));
                  setConfirmUnanswered(false);
                }}
              >
                <i className="bi bi-arrow-left me-1" />
                Prev
              </button>

              <div className="d-flex gap-2">
                {currentIdx < total - 1 && (
                  <button
                    type="button"
                    className="btn btn-cyber-outline btn-sm px-3 py-2"
                    onClick={() => {
                      setCurrentIdx((i) => Math.min(total - 1, i + 1));
                      setConfirmUnanswered(false);
                    }}
                  >
                    Next
                    <i className="bi bi-arrow-right ms-1" />
                  </button>
                )}

                {(currentIdx === total - 1 || answeredCount === total) && (
                  <button type="submit" className="btn hr-btn-green" disabled={submitting}>
                    {submitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" />
                        Submitting...
                      </>
                    ) : confirmUnanswered ? (
                      <>
                        <i className="bi bi-check2-all me-1" />
                        Submit Anyway
                      </>
                    ) : (
                      <>
                        <i className="bi bi-check2-all me-1" />
                        Submit Level {level.number}
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
