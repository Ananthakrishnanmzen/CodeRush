import { useState, type FormEvent, type KeyboardEvent } from 'react';
import type { LevelInfo, PublicQuestion, StudentProfile } from '../../types';
import { HackerRankHeader } from './HackerRankHeader';

interface LevelCodeProps {
  student: StudentProfile;
  level: LevelInfo;
  questions: PublicQuestion[];
  submitting: boolean;
  onSubmit: (answers: Record<string, string>) => Promise<void>;
}

interface SyntaxReport {
  ok: boolean;
  messages: string[];
}

function runQuickCSanityCheck(source: string): SyntaxReport {
  const trimmed = source.trim();
  if (!trimmed) {
    return { ok: false, messages: ['Error: Editor is empty. Write your C solution before submitting.'] };
  }

  const messages: string[] = [];
  let braces = 0;
  let parens = 0;
  let brackets = 0;

  for (const ch of trimmed) {
    if (ch === '{') braces++;
    else if (ch === '}') braces--;
    else if (ch === '(') parens++;
    else if (ch === ')') parens--;
    else if (ch === '[') brackets++;
    else if (ch === ']') brackets--;
  }

  if (braces !== 0) messages.push('Warning: Unbalanced curly braces { } detected.');
  if (parens !== 0) messages.push('Warning: Unbalanced parentheses ( ) detected.');
  if (brackets !== 0) messages.push('Warning: Unbalanced square brackets [ ] detected.');
  if (!trimmed.includes('return')) {
    messages.push('Hint: Make sure your code returns the expected value using `return`.');
  }

  if (messages.length === 0) {
    return {
      ok: true,
      messages: [
        'Quick Check Passed: Delimiters balanced and return statement detected.',
        'Note: Final scoring is performed by the SOURCE judging panel upon submission.',
      ],
    };
  }
  return { ok: false, messages };
}

export function LevelCode({ student, level, questions, submitting, onSubmit }: LevelCodeProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [fontSize, setFontSize] = useState(14);
  const [syntaxReport, setSyntaxReport] = useState<Record<string, SyntaxReport>>({});
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    questions.forEach((q) => {
      initial[String(q.id)] = q.starter_code || '';
    });
    return initial;
  });

  const total = questions.length;
  const currentQuestion = questions[currentIdx];

  const modifiedCount = questions.filter((q) => {
    const val = (answers[String(q.id)] ?? '').trim();
    const starter = (q.starter_code ?? '').trim();
    return val.length > 0 && val !== starter;
  }).length;

  const handleEditorKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>, questionId: number) => {
    const target = e.currentTarget;
    const value = answers[String(questionId)] ?? '';
    const start = target.selectionStart;
    const end = target.selectionEnd;

    if (e.key === 'Tab') {
      e.preventDefault();
      const updated = value.slice(0, start) + '    ' + value.slice(end);
      setAnswers((prev) => ({ ...prev, [String(questionId)]: updated }));
      window.requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 4;
      });
      return;
    }

    if (e.key === 'Enter') {
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const currentLine = value.slice(lineStart, start);
      const indentMatch = currentLine.match(/^[ \t]*/);
      const indent = indentMatch ? indentMatch[0] : '';
      const extraIndent = currentLine.trimEnd().endsWith('{') ? '    ' : '';
      if (indent || extraIndent) {
        e.preventDefault();
        const insertion = '\n' + indent + extraIndent;
        const updated = value.slice(0, start) + insertion + value.slice(end);
        setAnswers((prev) => ({ ...prev, [String(questionId)]: updated }));
        window.requestAnimationFrame(() => {
          target.selectionStart = target.selectionEnd = start + insertion.length;
        });
      }
    }
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit(answers);
  };

  if (!currentQuestion) {
    return (
      <div className="cyber-card p-5 text-center text-secondary">
        No coding tasks found for Level {level.number}.
      </div>
    );
  }

  const code = answers[String(currentQuestion.id)] ?? '';
  const lineCount = Math.max(14, code.split('\n').length);
  const activeReport = syntaxReport[String(currentQuestion.id)];
  const sampleCases = currentQuestion.sample_test_cases ?? [];

  return (
    <form onSubmit={handleFormSubmit} id="code-level-form" className="animate-fade-up">
      <div className="hr-shell">
        <HackerRankHeader
          student={student}
          level={level}
          answeredCount={modifiedCount}
          totalQuestions={total}
          modeLabel="HACKERRANK C IDE FINALE"
        />

        {/* Task Switcher Rail */}
        <div className="hr-rail">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span className="font-mono small text-secondary me-1">CODING TASKS:</span>
            {questions.map((q, idx) => {
              const isCur = idx === currentIdx;
              const isEdited =
                (answers[String(q.id)] ?? '').trim().length > 0 &&
                (answers[String(q.id)] ?? '').trim() !== (q.starter_code ?? '').trim();
              return (
                <button
                  key={q.id}
                  type="button"
                  className={`hr-q-btn px-3 ${isCur ? 'current' : isEdited ? 'answered' : ''}`}
                  onClick={() => setCurrentIdx(idx)}
                >
                  <i className="bi bi-code-slash" />
                  <span>Task {idx + 1}</span>
                  {isEdited && !isCur && <i className="bi bi-check-lg" />}
                </button>
              );
            })}
          </div>
          <span className="badge bg-warning bg-opacity-10 text-warning border border-warning border-opacity-30 font-mono">
            <i className="bi bi-shield-check me-1" />
            Both tasks submit together
          </span>
        </div>

        {/* HackerRank Split-Pane IDE */}
        <div className="hr-split-code">
          {/* LEFT PANE: Problem Statement & Sample Cases */}
          <div className="hr-pane-left hr-no-select">
            <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
              <span className="font-display text-info fw-bold">
                CODING TASK 0{currentIdx + 1} / 0{total}
              </span>
              <span className="badge font-mono hr-diff-hard">HARD</span>
              <span className="badge bg-primary bg-opacity-20 text-light border border-primary border-opacity-25 font-mono">
                {currentQuestion.marks} MARK
              </span>
            </div>

            <h5 className="text-white fw-semibold lh-base mb-4">{currentQuestion.question_text}</h5>

            {sampleCases.length > 0 && (
              <div className="mb-4">
                <div className="font-mono small text-info fw-semibold letter-spacing-1 mb-2">
                  SAMPLE CASES
                </div>
                <div className="d-grid gap-2">
                  {sampleCases.map((tc, i) => (
                    <div key={tc.order_num ?? i} className="hr-sample-box">
                      <div className="row g-2">
                        <div className="col-6">
                          <div className="text-secondary" style={{ fontSize: '0.72rem' }}>
                            INPUT #{i + 1}
                          </div>
                          <div className="text-light">{tc.input_data}</div>
                        </div>
                        <div className="col-6 border-start border-secondary border-opacity-25">
                          <div className="text-secondary" style={{ fontSize: '0.72rem' }}>
                            EXPECTED RETURN
                          </div>
                          <div className="text-success fw-semibold">{tc.expected_output}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="hr-sample-box text-secondary small">
              <div className="text-warning fw-semibold mb-1">
                <i className="bi bi-journal-check me-1" />
                Evaluation Guidelines
              </div>
              <ul className="mb-0 ps-3">
                <li>Write clean, concise C syntax strictly matching the task constraints.</li>
                <li>Switch between Task 1 and Task 2 tabs above before final submission.</li>
                <li>Both C solutions are saved directly for official SOURCE admin review.</li>
              </ul>
            </div>
          </div>

          {/* RIGHT PANE: Dark IDE Code Editor + Diagnostics Console */}
          <div className="hr-pane-right-editor">
            {/* Editor Toolbar */}
            <div className="code-window-header flex-wrap gap-2">
              <div className="d-flex align-items-center gap-2">
                <div className="code-dots">
                  <span style={{ background: '#ef4444' }} />
                  <span style={{ background: '#f59e0b' }} />
                  <span style={{ background: '#10b981' }} />
                </div>
                <span className="badge bg-info bg-opacity-10 text-info border border-info border-opacity-25 font-mono">
                  C (GCC 14)
                </span>
                <span className="font-mono text-secondary d-none sm-inline d-sm-inline">
                  solution_{currentIdx + 1}.c
                </span>
              </div>

              <div className="d-flex align-items-center gap-2">
                <div className="btn-group btn-group-sm">
                  <button
                    type="button"
                    className="btn btn-outline-secondary py-0 px-2 font-mono"
                    title="Decrease font size"
                    onClick={() => setFontSize((s) => Math.max(12, s - 1))}
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary py-0 px-2 font-mono"
                    title="Increase font size"
                    onClick={() => setFontSize((s) => Math.min(18, s + 1))}
                  >
                    A+
                  </button>
                </div>

                {currentQuestion.starter_code && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-info py-0 px-2 font-mono"
                    style={{ fontSize: '0.74rem' }}
                    onClick={() =>
                      setAnswers((prev) => ({
                        ...prev,
                        [String(currentQuestion.id)]: currentQuestion.starter_code,
                      }))
                    }
                  >
                    <i className="bi bi-arrow-counterclockwise me-1" />
                    Reset Stub
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary py-0 px-2 font-mono"
                  style={{ fontSize: '0.74rem' }}
                  onClick={() =>
                    setAnswers((prev) => ({ ...prev, [String(currentQuestion.id)]: '' }))
                  }
                >
                  <i className="bi bi-eraser me-1" />
                  Clear
                </button>
              </div>
            </div>

            {/* Editor Surface with Dynamic Line Gutter */}
            <div className="code-editor-shell flex-grow-1">
              <div
                className="code-line-gutter"
                style={{ fontSize: `${fontSize}px` }}
                aria-hidden="true"
              >
                {Array.from({ length: lineCount }, (_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>
              <textarea
                className="form-control code-textarea flex-grow-1"
                id={`code_${currentQuestion.id}`}
                rows={lineCount}
                spellCheck={false}
                style={{ fontSize: `${fontSize}px` }}
                value={code}
                onChange={(e) =>
                  setAnswers((prev) => ({ ...prev, [String(currentQuestion.id)]: e.target.value }))
                }
                onKeyDown={(e) => handleEditorKeyDown(e, currentQuestion.id)}
              />
            </div>

            {/* Bottom HackerRank Console & Actions */}
            <div className="hr-console">
              {activeReport && (
                <div
                  className={`p-2 px-3 rounded-3 mb-3 font-mono small ${
                    activeReport.ok
                      ? 'bg-success bg-opacity-10 text-success border border-success border-opacity-30'
                      : 'bg-warning bg-opacity-10 text-warning border border-warning border-opacity-30'
                  }`}
                >
                  {activeReport.messages.map((msg, i) => (
                    <div key={i}>
                      <i
                        className={`bi ${
                          activeReport.ok ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill'
                        } me-2`}
                      />
                      {msg}
                    </div>
                  ))}
                </div>
              )}

              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div className="d-flex align-items-center gap-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-cyber-outline font-mono py-2 px-3"
                    onClick={() =>
                      setSyntaxReport((prev) => ({
                        ...prev,
                        [String(currentQuestion.id)]: runQuickCSanityCheck(code),
                      }))
                    }
                  >
                    <i className="bi bi-bug me-1" />
                    Check Syntax
                  </button>

                  {currentIdx < total - 1 ? (
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-info font-mono py-2 px-3"
                      onClick={() => setCurrentIdx((i) => Math.min(total - 1, i + 1))}
                    >
                      Next Task <i className="bi bi-arrow-right ms-1" />
                    </button>
                  ) : (
                    total > 1 && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary font-mono py-2 px-3"
                        onClick={() => setCurrentIdx(0)}
                      >
                        <i className="bi bi-arrow-left me-1" /> Task 1
                      </button>
                    )
                  )}
                </div>

                <div className="d-flex align-items-center gap-3">
                  <span className="font-mono text-secondary d-none d-md-inline" style={{ fontSize: '0.72rem' }}>
                    {code.split('\n').length} lines &bull; {code.length} chars
                  </span>
                  <button type="submit" className="btn hr-btn-green px-4" disabled={submitting}>
                    {submitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-send-check-fill me-2" />
                        Submit Final Code
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
