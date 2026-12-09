import { useState, type FormEvent } from 'react';
import type { LevelInfo, PublicQuestion, StudentProfile } from '../../types';
import { CCodeBlock } from '../CCodeBlock';
import { LevelStepper } from '../LevelStepper';

interface LevelShortProps {
  student: StudentProfile;
  level: LevelInfo;
  questions: PublicQuestion[];
  submitting: boolean;
  onSubmit: (answers: Record<string, string>) => Promise<void>;
}

export function LevelShort({ student, level, questions, submitting, onSubmit }: LevelShortProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const answeredCount = questions.filter((q) => (answers[String(q.id)] ?? '').trim().length > 0).length;
  const pct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit(answers);
  };

  return (
    <div className="row justify-content-center animate-fade-up">
      <div className="col-lg-9">
        <div className="cyber-card p-3 p-md-4 mb-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
            <div>
              <span className="badge bg-info bg-opacity-10 text-info border border-info border-opacity-25 px-3 py-2 mb-2 font-mono">
                STAGE 0{level.number} OF 05 &bull; STDOUT TRACE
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

          <div className="d-flex justify-content-between small text-secondary mb-1 font-mono">
            <span>Output Predictions Completed</span>
            <span className={answeredCount === questions.length ? 'text-success fw-semibold' : ''}>
              {answeredCount} / {questions.length}
            </span>
          </div>
          <div className="cyber-progress">
            <div className="cyber-progress-bar" style={{ width: `${Math.max(8, pct)}%` }} />
          </div>
        </div>

        <form onSubmit={handleFormSubmit}>
          {questions.map((q, idx) => {
            const val = answers[String(q.id)] ?? '';
            const filled = val.trim().length > 0;
            return (
              <div key={q.id} className="cyber-card p-4 p-md-5 mb-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="font-display text-info fw-bold">
                    OUTPUT CHALLENGE {idx + 1} / {questions.length}
                  </span>
                  <div className="d-flex align-items-center gap-2">
                    {filled && (
                      <span className="badge bg-success bg-opacity-20 text-success border border-success border-opacity-25 font-mono">
                        <i className="bi bi-check-lg me-1" />
                        READY
                      </span>
                    )}
                    <span className="badge bg-primary bg-opacity-20 text-light border border-primary border-opacity-25 font-mono">
                      {q.marks} MARK
                    </span>
                  </div>
                </div>

                <h5 className="text-white fw-semibold mb-3">{q.question_text}</h5>

                {q.code_snippet && (
                  <div className="code-window mb-4">
                    <div className="code-window-header">
                      <div className="code-dots">
                        <span style={{ background: '#ef4444' }} />
                        <span style={{ background: '#f59e0b' }} />
                        <span style={{ background: '#10b981' }} />
                      </div>
                      <span className="font-mono text-info">program_{idx + 1}.c</span>
                      <span className="font-mono text-secondary">C99 / GCC</span>
                    </div>
                    <CCodeBlock code={q.code_snippet} />
                  </div>
                )}

                <div>
                  <label htmlFor={`short_${q.id}`} className="form-label text-light fw-semibold font-mono small">
                    <i className="bi bi-terminal me-1 text-info" />
                    $ ./program_{idx + 1} &rarr; PREDICTED STDOUT
                  </label>
                  <input
                    type="text"
                    className="form-control cyber-input font-mono"
                    id={`short_${q.id}`}
                    placeholder="Type exact one-line output here..."
                    autoComplete="off"
                    value={val}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [String(q.id)]: e.target.value }))
                    }
                  />
                </div>
              </div>
            );
          })}

          <div className="text-end">
            <button type="submit" className="btn btn-cyber btn-lg px-5" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" />
                  Submitting Level {level.number}...
                </>
              ) : (
                <>
                  <i className="bi bi-check2-all me-2" />
                  Submit Level {level.number}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
