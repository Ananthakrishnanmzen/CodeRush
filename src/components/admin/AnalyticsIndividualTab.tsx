import { useMemo, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { apiDeleteStudent, apiGradeSingleAnswer } from '../../lib/api';
import type { AdminAnalyticsData } from '../../types';
import { CCodeBlock } from '../CCodeBlock';

interface AnalyticsIndividualTabProps {
  analytics: AdminAnalyticsData;
  onRefresh: () => void;
  onInspectViolations: (studentId: number) => void;
}

export function AnalyticsIndividualTab({
  analytics,
  onRefresh,
  onInspectViolations,
}: AnalyticsIndividualTabProps) {
  const { addToast } = useToast();
  const [search, setSearch] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [gradingId, setGradingId] = useState<number | null>(null);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return analytics.students;
    return analytics.students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.roll_number.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.batch.toLowerCase().includes(q)
    );
  }, [analytics.students, search]);

  const safeIdx = Math.min(selectedIdx, Math.max(0, filteredStudents.length - 1));
  const student = filteredStudents[safeIdx];

  const answersByQuestionId = useMemo(() => {
    if (!student) return new Map();
    return new Map(
      analytics.answers
        .filter((a) => a.student_id === student.id)
        .map((a) => [a.question_id, a])
    );
  }, [analytics.answers, student]);

  const handleGrade = async (answerId: number, score: number) => {
    setGradingId(answerId);
    try {
      await apiGradeSingleAnswer(answerId, score);
      addToast('Updated score on student sheet.', 'success');
      onRefresh();
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Unable to grade answer.', 'danger');
    } finally {
      setGradingId(null);
    }
  };

  const handleDelete = async () => {
    if (!student) return;
    if (
      !window.confirm(
        `Permanently delete ${student.name} (#${student.roll_number}) and all their responses?`
      )
    ) {
      return;
    }
    try {
      await apiDeleteStudent(student.id);
      addToast(`Deleted ${student.name} (#${student.roll_number}).`, 'info');
      setSelectedIdx(0);
      onRefresh();
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Delete failed.', 'danger');
    }
  };

  if (analytics.students.length === 0) {
    return (
      <div className="gf-section-card text-center text-secondary py-5 font-mono small">
        No students have registered yet. Individual response sheets will appear here once students join.
      </div>
    );
  }

  return (
    <div className="d-grid gap-3">
      {/* Respondent Pager Bar */}
      <div className="gf-section-card">
        <div className="row g-2 align-items-center">
          <div className="col-md-4">
            <input
              type="text"
              className="form-control cyber-input"
              placeholder="Search student or roll..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setSelectedIdx(0);
              }}
            />
          </div>
          <div className="col-md-5">
            <select
              className="form-select cyber-input"
              value={safeIdx}
              onChange={(e) => setSelectedIdx(Number(e.target.value))}
              aria-label="Select individual student"
            >
              {filteredStudents.map((s, idx) => (
                <option key={s.id} value={idx}>
                  #{s.roll_number} — {s.name} ({s.batch}) • {s.total_score}/{s.total_marks}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3 d-flex align-items-center justify-content-between justify-content-md-end gap-2">
            <button
              type="button"
              className="btn btn-sm btn-cyber-outline px-3"
              disabled={safeIdx === 0}
              onClick={() => setSelectedIdx((i) => Math.max(0, i - 1))}
            >
              <i className="bi bi-chevron-left" />
            </button>
            <span className="font-mono small text-info fw-semibold">
              {filteredStudents.length > 0 ? `${safeIdx + 1} of ${filteredStudents.length}` : '0 of 0'}
            </span>
            <button
              type="button"
              className="btn btn-sm btn-cyber-outline px-3"
              disabled={safeIdx >= filteredStudents.length - 1}
              onClick={() =>
                setSelectedIdx((i) => Math.min(filteredStudents.length - 1, i + 1))
              }
            >
              <i className="bi bi-chevron-right" />
            </button>
          </div>
        </div>
      </div>

      {!student ? (
        <div className="gf-section-card text-center text-secondary py-4">
          No matching students found.
        </div>
      ) : (
        <>
          {/* Student Summary Header Sheet */}
          <div className="gf-section-card">
            <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
              <div>
                <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                  <h4 className="font-display fw-bold text-white mb-0">{student.name}</h4>
                  <span className="badge bg-primary bg-opacity-25 text-info font-mono">
                    #{student.roll_number} &bull; {student.batch}
                  </span>
                  {student.is_disqualified ? (
                    <span className="badge bg-danger">DISQUALIFIED</span>
                  ) : student.is_completed ? (
                    <span className="badge bg-success bg-opacity-20 text-success">COMPLETED</span>
                  ) : (
                    <span className="badge bg-warning bg-opacity-20 text-warning">
                      IN PROGRESS ({student.levels_completed}/5 levels)
                    </span>
                  )}
                </div>
                <div className="small text-secondary font-mono">
                  {student.email} &bull; Registered {new Date(student.registered_at).toLocaleString()}
                </div>
              </div>

              <div className="d-flex flex-wrap align-items-center gap-2">
                <div className="text-end me-2">
                  <div className="font-mono text-secondary" style={{ fontSize: '0.7rem' }}>
                    SCORE
                  </div>
                  <div className="font-display fs-4 fw-bold text-info">
                    {student.is_disqualified ? 0 : student.total_score} / {student.total_marks}
                  </div>
                </div>

                <button
                  type="button"
                  className={`btn btn-sm font-mono ${
                    student.is_disqualified
                      ? 'btn-danger'
                      : student.violation_count > 0
                        ? 'btn-outline-warning'
                        : 'btn-outline-success'
                  }`}
                  onClick={() => onInspectViolations(student.id)}
                >
                  <i className="bi bi-shield-exclamation me-1" />
                  Strikes: {student.violation_count}/3
                </button>

                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger"
                  title="Delete response"
                  onClick={() => void handleDelete()}
                >
                  <i className="bi bi-trash" />
                </button>
              </div>
            </div>
          </div>

          {/* Individual Question-by-Question Answer Sheet */}
          {analytics.levels.map((lvl) => {
            const lvlQs = analytics.questions.filter((q) => q.level_id === lvl.id);
            return (
              <div key={lvl.id} className="gf-section-card">
                <h6 className="font-display fw-bold text-info mb-3">
                  Level {lvl.number}: {lvl.title}
                </h6>
                <div className="d-grid gap-3">
                  {lvlQs.map((q) => {
                    const ans = answersByQuestionId.get(q.id);
                    const answered = Boolean(ans);
                    const borderColor = !answered
                      ? 'rgba(148, 163, 184, 0.25)'
                      : ans.is_correct
                        ? '#10b981'
                        : ans.review_status === 'Pending Review'
                          ? '#f59e0b'
                          : '#f43f5e';

                    return (
                      <div
                        key={q.id}
                        className="gf-mobile-card"
                        style={{ borderLeft: `4px solid ${borderColor}` }}
                      >
                        <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                          <div className="fw-medium text-white small">
                            <span className="font-mono text-info me-2">Q{q.order_num}.</span>
                            {q.question_text}
                          </div>
                          <span className="badge bg-dark border border-secondary border-opacity-50 font-mono">
                            {answered ? `${ans.marks_obtained} / ${q.marks} pt` : 'Not answered'}
                          </span>
                        </div>

                        {q.question_type === 'MCQ' && (
                          <div className="small font-mono">
                            <span className="text-secondary">Submitted: </span>
                            <span className={ans?.is_correct ? 'text-success' : 'text-danger'}>
                              {ans?.selected_option ? `Option ${ans.selected_option}` : 'None'}
                            </span>
                            {!ans?.is_correct && (
                              <span className="text-success ms-3">
                                Correct: Option {q.correct_option}
                              </span>
                            )}
                          </div>
                        )}

                        {q.question_type === 'SHORT_ANSWER' && (
                          <div className="small font-mono">
                            <span className="text-secondary">Submitted: </span>
                            <span className={ans?.is_correct ? 'text-success' : 'text-danger'}>
                              {ans?.submitted_answer || '(Blank)'}
                            </span>
                            {!ans?.is_correct && (
                              <span className="text-success ms-3">
                                Expected: {q.expected_output}
                              </span>
                            )}
                          </div>
                        )}

                        {q.question_type === 'CODE' && ans && (
                          <div className="mt-2">
                            <div className="code-window mb-2">
                              <CCodeBlock
                                code={ans.submitted_answer || '// Empty submission'}
                                maxHeight={200}
                              />
                            </div>
                            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                              <span className="small font-mono text-warning">{ans.review_status}</span>
                              <div className="btn-group btn-group-sm">
                                <button
                                  type="button"
                                  className={`btn ${
                                    ans.marks_obtained === 0 && ans.review_status === 'Reviewed'
                                      ? 'btn-danger'
                                      : 'btn-outline-danger'
                                  }`}
                                  disabled={gradingId === ans.id}
                                  onClick={() => void handleGrade(ans.id, 0)}
                                >
                                  0 pts
                                </button>
                                <button
                                  type="button"
                                  className={`btn ${
                                    ans.marks_obtained >= 1 ? 'btn-success' : 'btn-outline-success'
                                  }`}
                                  disabled={gradingId === ans.id}
                                  onClick={() => void handleGrade(ans.id, q.marks)}
                                >
                                  {q.marks} pt
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
