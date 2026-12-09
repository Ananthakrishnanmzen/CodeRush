import { useEffect, useState, type FormEvent } from 'react';
import type { LevelInfo, PublicQuestion, StudentProfile } from '../../types';
import { CCodeBlock } from '../CCodeBlock';
import { HackerRankHeader } from './HackerRankHeader';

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
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [confirmUnanswered, setConfirmUnanswered] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const total = questions.length;
  const currentQuestion = questions[currentIdx];
  const answeredCount = Object.values(answers).filter(Boolean).length;
  const unansweredCount = Math.max(0, total - answeredCount);

  const isFlowchartLevel = level.number === 3 || Boolean(currentQuestion?.image_url);
  const difficulty =
    level.number === 1
      ? { label: 'EASY', cls: 'hr-diff-easy' }
      : { label: 'MEDIUM', cls: 'hr-diff-medium' };

  const handleSelect = (questionId: number, option: string) => {
    setAnswers((prev) => ({ ...prev, [String(questionId)]: option }));
    setConfirmUnanswered(false);
  };

  const toggleFlag = (questionId: number) => {
    setFlagged((prev) => ({ ...prev, [String(questionId)]: !prev[String(questionId)] }));
  };

  // Reset zoom when switching questions
  useEffect(() => {
    setZoom(1);
    setLightboxOpen(false);
  }, [currentIdx]);

  // Keyboard shortcuts: A/B/C/D to answer, Left/Right to switch, Esc closes lightbox
  useEffect(() => {
    if (!currentQuestion || submitting) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && lightboxOpen) {
        setLightboxOpen(false);
        return;
      }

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
  }, [currentQuestion, currentIdx, total, submitting, lightboxOpen]);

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

  const currentAnswer = answers[String(currentQuestion.id)] ?? '';
  const isFlagged = Boolean(flagged[String(currentQuestion.id)]);

  return (
    <form onSubmit={handleFormSubmit} className="animate-fade-up">
      <div className="hr-shell">
        <HackerRankHeader
          student={student}
          level={level}
          answeredCount={answeredCount}
          totalQuestions={total}
          modeLabel={isFlowchartLevel ? 'FLOWCHART ASSESSMENT' : 'MCQ ASSESSMENT'}
        />

        {/* HackerRank Question Palette Rail */}
        <div className="hr-rail">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span className="font-mono small text-secondary me-1">CHALLENGES:</span>
            {questions.map((q, idx) => {
              const isAns = Boolean(answers[String(q.id)]);
              const isCur = idx === currentIdx;
              const isFlg = Boolean(flagged[String(q.id)]);
              return (
                <button
                  key={q.id}
                  type="button"
                  className={`hr-q-btn ${isCur ? 'current' : isAns ? 'answered' : ''} ${
                    !isCur && isFlg ? 'flagged' : ''
                  }`}
                  title={`Challenge ${idx + 1}${isAns ? ' (Answered)' : ''}${isFlg ? ' (Flagged)' : ''}`}
                  onClick={() => {
                    setCurrentIdx(idx);
                    setConfirmUnanswered(false);
                  }}
                >
                  <span>{idx + 1}</span>
                  {isFlg && <i className="bi bi-flag-fill" style={{ fontSize: '0.65rem' }} />}
                </button>
              );
            })}
          </div>

          <div className="d-none d-md-flex align-items-center gap-3 font-mono" style={{ fontSize: '0.72rem' }}>
            <span className="text-success">
              <i className="bi bi-circle-fill me-1" style={{ fontSize: '0.5rem' }} />
              Answered
            </span>
            <span className="text-warning">
              <i className="bi bi-flag-fill me-1" />
              Flagged
            </span>
          </div>
        </div>

        {/* Split-Pane HackerRank Workspace */}
        <div className="hr-split">
          {/* LEFT PANE: Problem Statement + Code / Flowchart Image */}
          <div className="hr-pane-left hr-no-select">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div className="d-flex align-items-center gap-2">
                <span className="font-display text-info fw-bold">
                  CHALLENGE {String(currentIdx + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
                </span>
                <span className={`badge font-mono ${difficulty.cls}`}>{difficulty.label}</span>
                <span className="badge bg-primary bg-opacity-20 text-light border border-primary border-opacity-25 font-mono">
                  {currentQuestion.marks} MARK
                </span>
              </div>

              <button
                type="button"
                className={`btn btn-sm font-mono ${
                  isFlagged ? 'btn-warning text-dark' : 'btn-outline-secondary'
                }`}
                style={{ fontSize: '0.75rem' }}
                onClick={() => toggleFlag(currentQuestion.id)}
              >
                <i className={`bi ${isFlagged ? 'bi-flag-fill' : 'bi-flag'} me-1`} />
                {isFlagged ? 'Flagged' : 'Flag'}
              </button>
            </div>

            <h5 className="text-white fw-semibold lh-base mb-4" style={{ whiteSpace: 'pre-line' }}>
              {currentQuestion.question_text}
            </h5>

            {currentQuestion.code_snippet && (
              <div className="code-window mb-3">
                <div className="code-window-header">
                  <div className="code-dots">
                    <span style={{ background: '#ef4444' }} />
                    <span style={{ background: '#f59e0b' }} />
                    <span style={{ background: '#10b981' }} />
                  </div>
                  <span className="font-mono text-info">challenge_{currentIdx + 1}.c</span>
                  <span className="font-mono text-secondary">GCC C</span>
                </div>
                <CCodeBlock code={currentQuestion.code_snippet} />
              </div>
            )}

            {currentQuestion.image_url && (
              <div className="hr-flowchart-stage mb-2">
                <div className="code-window-header flex-wrap gap-2">
                  <div className="d-flex align-items-center gap-2">
                    <i className="bi bi-diagram-3-fill text-info" />
                    <span className="font-mono text-info">
                      flowchart_0{currentIdx + 1}.svg
                    </span>
                  </div>
                  <div className="btn-group btn-group-sm">
                    <button
                      type="button"
                      className="btn btn-outline-secondary py-0 px-2"
                      title="Zoom out"
                      onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))}
                    >
                      <i className="bi bi-zoom-out" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-secondary py-0 px-2 font-mono"
                      style={{ fontSize: '0.72rem' }}
                      onClick={() => setZoom(1)}
                    >
                      {Math.round(zoom * 100)}%
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-secondary py-0 px-2"
                      title="Zoom in"
                      onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}
                    >
                      <i className="bi bi-zoom-in" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-info py-0 px-2"
                      title="Expand fullscreen"
                      onClick={() => setLightboxOpen(true)}
                    >
                      <i className="bi bi-arrows-fullscreen" />
                    </button>
                  </div>
                </div>

                <div className="hr-flowchart-viewport">
                  <img
                    src={currentQuestion.image_url}
                    alt={`Flowchart for Level ${level.number} Question ${currentIdx + 1}`}
                    className="hr-flowchart-img"
                    style={{ transform: `scale(${zoom})` }}
                    onClick={() => setLightboxOpen(true)}
                  />
                </div>
              </div>
            )}

            {!currentQuestion.code_snippet && !currentQuestion.image_url && (
              <div
                className="p-3 rounded-3 font-mono small text-secondary mt-3"
                style={{
                  background: 'rgba(15, 23, 42, 0.5)',
                  border: '1px dashed rgba(148, 163, 184, 0.25)',
                }}
              >
                <i className="bi bi-info-circle text-info me-2" />
                Select the single best option from the answer console on the right.
              </div>
            )}
          </div>

          {/* RIGHT PANE: Answer Selection Console */}
          <div className="hr-pane-right">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="font-mono small text-info fw-semibold letter-spacing-1">
                SELECT ONE OPTION
              </span>
              {currentAnswer && (
                <button
                  type="button"
                  className="btn btn-sm btn-link text-secondary text-decoration-none p-0 font-mono"
                  style={{ fontSize: '0.76rem' }}
                  onClick={() =>
                    setAnswers((prev) => {
                      const next = { ...prev };
                      delete next[String(currentQuestion.id)];
                      return next;
                    })
                  }
                >
                  <i className="bi bi-x-circle me-1" />
                  Clear Selection
                </button>
              )}
            </div>

            <div className="d-grid gap-3 flex-grow-1 align-content-start">
              {OPTION_KEYS.map(({ key, field }) => {
                const inputId = `q${currentQuestion.id}_${key.toLowerCase()}`;
                const checked = currentAnswer === key;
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
                      <span className="text-light flex-grow-1 font-mono" style={{ fontSize: '0.94rem' }}>
                        {currentQuestion[field]}
                      </span>
                      {checked && (
                        <i className="bi bi-check-circle-fill fs-5" style={{ color: '#4ade80' }} />
                      )}
                    </label>
                  </div>
                );
              })}
            </div>

            {confirmUnanswered && unansweredCount > 0 && (
              <div className="alert alert-warning border-warning border-opacity-50 bg-warning bg-opacity-10 text-warning small mt-4 mb-0">
                <i className="bi bi-exclamation-triangle-fill me-2" />
                <strong>{unansweredCount}</strong> challenge{unansweredCount > 1 ? 's are' : ' is'}{' '}
                still unanswered. Use the palette above or click <strong>Submit Anyway</strong>.
              </div>
            )}

            {/* Bottom HackerRank Navigation & Submit Bar */}
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mt-4 pt-3 border-top border-secondary border-opacity-25">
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

              <span
                className="font-mono text-secondary d-none d-sm-inline"
                style={{ fontSize: '0.72rem' }}
              >
                [A-D] pick &bull; [&larr;/&rarr;] switch
              </span>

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

      {/* Fullscreen Flowchart Lightbox */}
      {lightboxOpen && currentQuestion.image_url && (
        <div
          className="cr-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="cyber-card p-3 p-md-4 text-center"
            style={{ maxWidth: '92vw', maxHeight: '92vh', overflow: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="font-display text-info fw-bold">
                Flowchart &bull; Challenge {currentIdx + 1}
              </span>
              <button
                type="button"
                className="btn-close btn-close-white"
                aria-label="Close flowchart preview"
                onClick={() => setLightboxOpen(false)}
              />
            </div>
            <img
              src={currentQuestion.image_url}
              alt={`Expanded Flowchart for Challenge ${currentIdx + 1}`}
              style={{ maxWidth: '100%', maxHeight: '78vh', borderRadius: 12 }}
            />
          </div>
        </div>
      )}
    </form>
  );
}
