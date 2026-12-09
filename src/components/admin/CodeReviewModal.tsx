import { useEffect, useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { apiGetStudentCodeAnswers, apiGradeStudentCode } from '../../lib/api';
import type { StudentCodeAnswersResponse } from '../../types';
import { CCodeBlock } from '../CCodeBlock';

interface CodeReviewModalProps {
  studentId: number | null;
  onClose: () => void;
  onGraded: () => void;
}

export function CodeReviewModal({ studentId, onClose, onGraded }: CodeReviewModalProps) {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [payload, setPayload] = useState<StudentCodeAnswersResponse | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({});

  useEffect(() => {
    if (studentId == null) return;

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);

    let active = true;
    async function loadCodeAnswers() {
      setLoading(true);
      setError('');
      setPayload(null);

      try {
        const res = await apiGetStudentCodeAnswers(studentId!);
        if (!active) return;

        setPayload(res);
        const initScores: Record<string, number> = {};
        res.answers.forEach((ans) => {
          initScores[String(ans.answer_id)] = Number(ans.marks_obtained) || 0;
        });
        setScores(initScores);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load code answers.');
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadCodeAnswers();
    return () => {
      active = false;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [studentId, onClose]);

  if (studentId == null) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiGradeStudentCode(studentId, scores);
      addToast(`Saved Level 5 code evaluation for ${payload?.name ?? 'student'}.`, 'success');
      onGraded();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save score.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="cr-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="code-review-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cr-modal-dialog animate-fade-up">
        <div className="cyber-card border-info border-opacity-50 text-light overflow-hidden">
          <div className="d-flex justify-content-between align-items-center p-4 border-bottom border-secondary border-opacity-25">
            <div>
              <h5 id="code-review-modal-title" className="font-display text-white mb-0">
                Level 5 Code Evaluation
              </h5>
              <div className="small text-info">
                {loading
                  ? 'Loading...'
                  : payload
                    ? `${payload.name} (Roll No: ${payload.roll_number} • ${payload.batch})`
                    : ''}
              </div>
            </div>
            <button
              type="button"
              className="btn-close btn-close-white"
              aria-label="Close"
              onClick={onClose}
            />
          </div>

          <form onSubmit={handleSubmit}>
            <div className="p-4" style={{ maxHeight: '65vh', overflowY: 'auto' }}>
              {loading && (
                <div className="text-center py-4 text-secondary">
                  <span className="spinner-border spinner-border-sm text-info me-2" />
                  Loading submitted C programs...
                </div>
              )}

              {!loading && error && <div className="alert alert-danger border-0">{error}</div>}

              {!loading && !error && payload && payload.answers.length === 0 && (
                <div className="text-secondary text-center py-3">
                  No coding answers submitted yet.
                </div>
              )}

              {!loading &&
                !error &&
                payload &&
                payload.answers.map((ans) => {
                  const currentScore = scores[String(ans.answer_id)] ?? 0;
                  const maxMarks = Math.max(1, ans.max_marks || 1);
                  const scoreValues = Array.from({ length: maxMarks + 1 }, (_, i) => i);

                  return (
                    <div
                      key={ans.answer_id}
                      className="mb-4 p-3 rounded-3"
                      style={{
                        background: 'rgba(4, 9, 24, 0.85)',
                        border: '1px solid rgba(34, 211, 238, 0.25)',
                      }}
                    >
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <div className="fw-semibold text-white">
                          Q{ans.question_order}: {ans.question_text}
                        </div>
                        <span
                          className={`badge ${
                            ans.review_status === 'Pending Review'
                              ? 'bg-warning text-dark'
                              : 'bg-success'
                          }`}
                        >
                          {ans.review_status}
                        </span>
                      </div>

                      <div className="code-window mb-3">
                        <div className="code-window-header py-1 px-3">
                          <div className="code-dots">
                            <span style={{ background: '#ef4444' }} />
                            <span style={{ background: '#f59e0b' }} />
                            <span style={{ background: '#10b981' }} />
                          </div>
                          <span className="font-mono text-info">student_solution_{ans.question_order}.c</span>
                        </div>
                        <CCodeBlock
                          code={ans.submitted_code || '// No code submitted'}
                          maxHeight={260}
                        />
                      </div>

                      {ans.reference_answer && (
                        <details className="mb-3">
                          <summary className="small font-mono text-success cursor-pointer user-select-none mb-2">
                            <i className="bi bi-check2-circle me-1" />
                            View Official Reference Solution
                          </summary>
                          <div className="code-window border-success border-opacity-50">
                            <CCodeBlock code={ans.reference_answer} maxHeight={180} />
                          </div>
                        </details>
                      )}

                      <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                        <span className="small text-light fw-semibold">Assign Score:</span>
                        <div className="btn-group" role="group">
                          {scoreValues.map((val) => {
                            const selected = currentScore === val;
                            const label =
                              maxMarks === 1
                                ? val === 0
                                  ? '0 (Incorrect)'
                                  : '1 (Correct)'
                                : `${val} / ${maxMarks}`;
                            const btnStyle =
                              val === 0
                                ? selected
                                  ? 'btn-danger'
                                  : 'btn-outline-danger'
                                : selected
                                  ? 'btn-success'
                                  : 'btn-outline-success';

                            return (
                              <button
                                key={val}
                                type="button"
                                className={`btn btn-sm px-3 ${btnStyle}`}
                                onClick={() =>
                                  setScores((prev) => ({ ...prev, [String(ans.answer_id)]: val }))
                                }
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>

            <div className="d-flex justify-content-end gap-2 p-3 px-4 border-top border-secondary border-opacity-25">
              <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
                Close
              </button>
              <button
                type="submit"
                className="btn btn-cyber"
                disabled={saving || loading || !payload || payload.answers.length === 0}
              >
                {saving ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" />
                    Saving...
                  </>
                ) : (
                  <>
                    <i className="bi bi-check2-circle me-1" />
                    Submit Score
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
