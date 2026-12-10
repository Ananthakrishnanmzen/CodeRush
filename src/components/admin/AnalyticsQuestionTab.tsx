import { useMemo, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { apiGradeSingleAnswer } from '../../lib/api';
import type { AdminAnalyticsData } from '../../types';
import { CCodeBlock } from '../CCodeBlock';

interface AnalyticsQuestionTabProps {
  analytics: AdminAnalyticsData;
  onRefresh: () => void;
}

export function AnalyticsQuestionTab({ analytics, onRefresh }: AnalyticsQuestionTabProps) {
  const { addToast } = useToast();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [gradingId, setGradingId] = useState<number | null>(null);

  const questions = analytics.questions;
  const activeQuestion = questions[selectedIdx] ?? questions[0];

  const studentById = useMemo(
    () => new Map(analytics.students.map((s) => [s.id, s])),
    [analytics.students]
  );

  const questionAnswers = useMemo(() => {
    if (!activeQuestion) return [];
    return analytics.answers.filter((a) => a.question_id === activeQuestion.id);
  }, [analytics.answers, activeQuestion]);

  const groupedNonCode = useMemo(() => {
    if (!activeQuestion || activeQuestion.question_type === 'CODE') return [];
    const groups = new Map<
      string,
      { label: string; isCorrect: boolean; count: number; students: string[] }
    >();

    questionAnswers.forEach((a) => {
      const student = studentById.get(a.student_id);
      const studentLabel = student ? `${student.name} (#${student.roll_number})` : `Student #${a.student_id}`;
      let key = '';
      let label = '';

      if (activeQuestion.question_type === 'MCQ') {
        key = a.selected_option || '(Blank)';
        const optText =
          a.selected_option === 'A'
            ? activeQuestion.option_a
            : a.selected_option === 'B'
              ? activeQuestion.option_b
              : a.selected_option === 'C'
                ? activeQuestion.option_c
                : a.selected_option === 'D'
                  ? activeQuestion.option_d
                  : 'No option selected';
        label = a.selected_option ? `Option ${a.selected_option}: ${optText}` : '(No option selected)';
      } else {
        key = a.submitted_answer.trim() || '(Blank)';
        label = key;
      }

      const existing = groups.get(key) ?? {
        label,
        isCorrect: a.is_correct,
        count: 0,
        students: [],
      };
      existing.count += 1;
      existing.isCorrect = existing.isCorrect || a.is_correct;
      existing.students.push(studentLabel);
      groups.set(key, existing);
    });

    return Array.from(groups.values()).sort((a, b) => b.count - a.count);
  }, [activeQuestion, questionAnswers, studentById]);

  const handleGradeAnswer = async (answerId: number, score: number) => {
    setGradingId(answerId);
    try {
      await apiGradeSingleAnswer(answerId, score);
      addToast('Score saved.', 'success');
      onRefresh();
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Failed to save grade.', 'danger');
    } finally {
      setGradingId(null);
    }
  };

  if (!activeQuestion) {
    return (
      <div className="gf-section-card text-center text-secondary py-5">
        No questions available.
      </div>
    );
  }

  return (
    <div className="d-grid gap-3">
      {/* Google Forms Question Selector Bar */}
      <div className="gf-section-card">
        <div className="row g-2 align-items-center">
          <div className="col-md-8">
            <select
              className="form-select cyber-input"
              value={selectedIdx}
              onChange={(e) => setSelectedIdx(Number(e.target.value))}
              aria-label="Select question to inspect"
            >
              {questions.map((q, idx) => (
                <option key={q.id} value={idx}>
                  L{q.level_number} Q{q.order_num} ({q.question_type}): {q.question_text.slice(0, 72)}
                  {q.question_text.length > 72 ? '...' : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4 d-flex align-items-center justify-content-between justify-content-md-end gap-2">
            <button
              type="button"
              className="btn btn-sm btn-cyber-outline px-3"
              disabled={selectedIdx === 0}
              onClick={() => setSelectedIdx((i) => Math.max(0, i - 1))}
            >
              <i className="bi bi-chevron-left" />
            </button>
            <span className="font-mono small text-info fw-semibold">
              {selectedIdx + 1} of {questions.length}
            </span>
            <button
              type="button"
              className="btn btn-sm btn-cyber-outline px-3"
              disabled={selectedIdx >= questions.length - 1}
              onClick={() => setSelectedIdx((i) => Math.min(questions.length - 1, i + 1))}
            >
              <i className="bi bi-chevron-right" />
            </button>
          </div>
        </div>
      </div>

      {/* Question Prompt & Answer Key Card */}
      <div className="gf-section-card">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <span className="badge bg-info bg-opacity-15 text-info font-mono">
            LEVEL {activeQuestion.level_number} &bull; Q{activeQuestion.order_num} &bull;{' '}
            {activeQuestion.question_type}
          </span>
          <span className="font-mono small text-secondary">
            {questionAnswers.length} response{questionAnswers.length === 1 ? '' : 's'} &bull;{' '}
            {activeQuestion.marks} mark
          </span>
        </div>

        <h5 className="text-white fw-semibold mb-3">{activeQuestion.question_text}</h5>

        {activeQuestion.code_snippet && (
          <div className="code-window mb-3">
            <CCodeBlock code={activeQuestion.code_snippet} />
          </div>
        )}

        {activeQuestion.image_url && (
          <div className="mb-3 text-center">
            <img
              src={activeQuestion.image_url}
              alt="Question Flowchart"
              style={{ maxWidth: '100%', maxHeight: 320, borderRadius: 12, border: '1px solid rgba(0,240,255,0.28)' }}
            />
          </div>
        )}

        <div
          className="p-3 rounded-3 font-mono small"
          style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.3)' }}
        >
          <span className="text-success fw-bold">Answer Key: </span>
          {activeQuestion.question_type === 'MCQ' && (
            <span className="text-light">Option {activeQuestion.correct_option}</span>
          )}
          {activeQuestion.question_type === 'SHORT_ANSWER' && (
            <span className="text-light">{activeQuestion.expected_output}</span>
          )}
          {activeQuestion.question_type === 'CODE' && (
            <div className="mt-2 code-window">
              <CCodeBlock code={activeQuestion.expected_output || '// Manual grading'} />
            </div>
          )}
        </div>
      </div>

      {/* Responses List */}
      {questionAnswers.length === 0 ? (
        <div className="gf-section-card text-center text-secondary py-4 small font-mono">
          No students have submitted an answer for this question yet.
        </div>
      ) : activeQuestion.question_type === 'CODE' ? (
        <div className="d-grid gap-3">
          {questionAnswers.map((ans) => {
            const student = studentById.get(ans.student_id);
            const busy = gradingId === ans.id;
            return (
              <div key={ans.id} className="gf-section-card">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                  <div>
                    <div className="fw-bold text-white">
                      {student ? `${student.name} (#${student.roll_number})` : `Student #${ans.student_id}`}
                    </div>
                    <div className="small font-mono text-secondary">
                      {student?.batch} &bull; {ans.review_status}
                    </div>
                  </div>

                  <div className="btn-group btn-group-sm">
                    <button
                      type="button"
                      className={`btn ${
                        ans.marks_obtained === 0 && ans.review_status === 'Reviewed'
                          ? 'btn-danger'
                          : 'btn-outline-danger'
                      }`}
                      disabled={busy}
                      onClick={() => void handleGradeAnswer(ans.id, 0)}
                    >
                      0 (Incorrect)
                    </button>
                    <button
                      type="button"
                      className={`btn ${
                        ans.marks_obtained >= 1 ? 'btn-success' : 'btn-outline-success'
                      }`}
                      disabled={busy}
                      onClick={() => void handleGradeAnswer(ans.id, activeQuestion.marks)}
                    >
                      {activeQuestion.marks} (Correct)
                    </button>
                  </div>
                </div>

                <div className="code-window">
                  <CCodeBlock code={ans.submitted_answer || '// No code submitted'} maxHeight={260} />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="d-grid gap-3">
          {groupedNonCode.map((group) => (
            <div
              key={group.label}
              className="gf-section-card"
              style={{
                borderLeft: `4px solid ${group.isCorrect ? '#10b981' : '#f43f5e'}`,
              }}
            >
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                <div className="fw-semibold text-white font-mono">{group.label}</div>
                <div className="d-flex align-items-center gap-2">
                  <span
                    className={`badge font-mono ${
                      group.isCorrect
                        ? 'bg-success bg-opacity-20 text-success'
                        : 'bg-danger bg-opacity-20 text-danger'
                    }`}
                  >
                    {group.isCorrect ? '✓ Correct' : '✕ Incorrect'}
                  </span>
                  <span className="badge bg-info bg-opacity-15 text-info font-mono">
                    {group.count} {group.count === 1 ? 'response' : 'responses'}
                  </span>
                </div>
              </div>
              <div className="d-flex flex-wrap gap-1 mt-2">
                {group.students.map((stu, i) => (
                  <span
                    key={i}
                    className="badge bg-dark border border-secondary border-opacity-50 text-light-emphasis fw-normal"
                  >
                    {stu}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
