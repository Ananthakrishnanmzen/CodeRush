import { useState, type FormEvent } from 'react';
import type { LevelInfo, PublicQuestion, StudentProfile } from '../../types';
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

          <LevelStepper currentLevel={level.number} />
        </div>

        <form onSubmit={handleFormSubmit}>
          {questions.map((q, idx) => (
            <div key={q.id} className="cyber-card p-4 p-md-5 mb-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <span className="font-display text-info fw-bold">
                  OUTPUT CHALLENGE {idx + 1} / {questions.length}
                </span>
                <span className="badge bg-primary bg-opacity-20 text-light border border-primary border-opacity-25">
                  {q.marks} Mark
                </span>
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
                    <span className="font-mono">program_{idx + 1}.c</span>
                  </div>
                  <pre className="p-3 m-0 font-mono text-info" style={{ overflowX: 'auto' }}>
                    {q.code_snippet}
                  </pre>
                </div>
              )}

              <div>
                <label htmlFor={`short_${q.id}`} className="form-label text-light fw-semibold">
                  <i className="bi bi-terminal me-1 text-info" />
                  Predicted Output (One Line)
                </label>
                <input
                  type="text"
                  className="form-control cyber-input font-mono"
                  id={`short_${q.id}`}
                  placeholder="Type exact output here..."
                  autoComplete="off"
                  value={answers[String(q.id)] ?? ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [String(q.id)]: e.target.value }))
                  }
                />
              </div>
            </div>
          ))}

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
