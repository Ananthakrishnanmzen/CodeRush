import { useState, type FormEvent, type KeyboardEvent } from 'react';
import type { LevelInfo, PublicQuestion, StudentProfile } from '../../types';
import { LevelStepper } from '../LevelStepper';

interface LevelCodeProps {
  student: StudentProfile;
  level: LevelInfo;
  questions: PublicQuestion[];
  submitting: boolean;
  onSubmit: (answers: Record<string, string>) => Promise<void>;
}

export function LevelCode({ student, level, questions, submitting, onSubmit }: LevelCodeProps) {
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    questions.forEach((q) => {
      initial[String(q.id)] = q.starter_code || '';
    });
    return initial;
  });

  const handleTabIndent = (e: KeyboardEvent<HTMLTextAreaElement>, questionId: number) => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const target = e.currentTarget;
    const start = target.selectionStart;
    const end = target.selectionEnd;
    const value = answers[String(questionId)] ?? '';
    const updated = value.slice(0, start) + '    ' + value.slice(end);
    setAnswers((prev) => ({ ...prev, [String(questionId)]: updated }));
    window.requestAnimationFrame(() => {
      target.selectionStart = target.selectionEnd = start + 4;
    });
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit(answers);
  };

  return (
    <div className="row justify-content-center animate-fade-up">
      <div className="col-lg-10">
        <div className="cyber-card p-3 p-md-4 mb-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
            <div>
              <span className="badge bg-warning bg-opacity-10 text-warning border border-warning border-opacity-50 px-3 py-2 mb-2 font-mono">
                <i className="bi bi-trophy-fill me-1" />
                FINAL STAGE &bull; LEVEL {level.number} OF 5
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

          <LevelStepper currentLevel={level.number} />
        </div>

        <form onSubmit={handleFormSubmit} id="code-level-form">
          {questions.map((q, idx) => {
            const code = answers[String(q.id)] ?? '';
            const lineCount = Math.max(11, code.split('\n').length);
            return (
              <div key={q.id} className="cyber-card p-4 p-md-5 mb-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                  <span className="font-display text-info fw-bold">
                    CODING TASK {idx + 1} / {questions.length}
                  </span>
                  <span className="badge bg-primary bg-opacity-20 text-light border border-primary border-opacity-25 font-mono">
                    {q.marks} MARK &bull; MANUAL ADMIN REVIEW
                  </span>
                </div>

                <h5 className="text-white fw-semibold lh-base mb-4">{q.question_text}</h5>

                <div className="code-window mb-2">
                  <div className="code-window-header flex-wrap gap-2">
                    <div className="d-flex align-items-center gap-2">
                      <div className="code-dots">
                        <span style={{ background: '#ef4444' }} />
                        <span style={{ background: '#f59e0b' }} />
                        <span style={{ background: '#10b981' }} />
                      </div>
                      <span className="font-mono text-info">solution_{idx + 1}.c (GCC)</span>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      {q.starter_code && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-info py-0 px-2 font-mono"
                          style={{ fontSize: '0.75rem' }}
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [String(q.id)]: q.starter_code }))
                          }
                        >
                          <i className="bi bi-arrow-counterclockwise me-1" />
                          Reset
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary py-0 px-2 font-mono"
                        style={{ fontSize: '0.75rem' }}
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [String(q.id)]: '' }))
                        }
                      >
                        <i className="bi bi-eraser me-1" />
                        Clear
                      </button>
                    </div>
                  </div>

                  <div className="code-editor-shell">
                    <div className="code-line-gutter" aria-hidden="true">
                      {Array.from({ length: lineCount }, (_, i) => (
                        <div key={i}>{i + 1}</div>
                      ))}
                    </div>
                    <textarea
                      className="form-control code-textarea flex-grow-1"
                      id={`code_${q.id}`}
                      rows={lineCount}
                      spellCheck={false}
                      value={code}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [String(q.id)]: e.target.value }))
                      }
                      onKeyDown={(e) => handleTabIndent(e, q.id)}
                    />
                  </div>

                  <div
                    className="d-flex justify-content-between align-items-center px-3 py-2 font-mono text-secondary border-top border-secondary border-opacity-25"
                    style={{ fontSize: '0.72rem', background: 'rgba(12, 20, 42, 0.85)' }}
                  >
                    <span>Tab inserts 4 spaces &bull; UTF-8</span>
                    <span>
                      {code.split('\n').length} lines &bull; {code.length} chars
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
            <div className="text-secondary small">
              <i className="bi bi-shield-check text-info me-1" />
              Your C programs are saved directly for official SOURCE evaluation.
            </div>
            <button type="submit" className="btn btn-cyber btn-lg px-5" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" />
                  Submitting Code...
                </>
              ) : (
                <>
                  <i className="bi bi-play-fill me-2" />
                  Submit Final Code
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
