import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { apiDeleteQuestion, apiGetLevelsAndQuestions, apiSaveQuestion } from '../../lib/api';
import type { AdminQuestion, LevelInfo } from '../../types';

interface QuestionDraft {
  id?: number;
  level_id: number;
  order_num: number;
  question_type: 'MCQ' | 'SHORT_ANSWER' | 'CODE';
  question_text: string;
  code_snippet: string;
  image_url: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: '' | 'A' | 'B' | 'C' | 'D';
  expected_output: string;
  accepted_answers: string;
  starter_code: string;
  marks: number;
}

export function QuestionsManager() {
  const { addToast } = useToast();
  const [levels, setLevels] = useState<LevelInfo[]>([]);
  const [questions, setQuestions] = useState<AdminQuestion[]>([]);
  const [selectedLevelNum, setSelectedLevelNum] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingDraft, setEditingDraft] = useState<QuestionDraft | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGetLevelsAndQuestions();
      setLevels(res.levels);
      setQuestions(res.questions);
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Unable to load questions.', 'danger');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeLevel = levels.find((l) => l.number === selectedLevelNum) ?? levels[0];
  const filteredQuestions = activeLevel
    ? questions.filter((q) => q.level_id === activeLevel.id)
    : [];

  const openNewDraft = () => {
    if (!activeLevel) return;
    const nextOrder =
      filteredQuestions.reduce((max, q) => Math.max(max, q.order_num), 0) + 1;
    setEditingDraft({
      level_id: activeLevel.id,
      order_num: nextOrder,
      question_type: activeLevel.question_type,
      question_text: '',
      code_snippet: '',
      image_url: '',
      option_a: '',
      option_b: '',
      option_c: '',
      option_d: '',
      correct_option: activeLevel.question_type === 'MCQ' ? 'A' : '',
      expected_output: '',
      accepted_answers: '',
      starter_code:
        activeLevel.question_type === 'CODE'
          ? '#include <stdio.h>\n\nint main() {\n    \n    return 0;\n}\n'
          : '',
      marks: 1,
    });
  };

  const openEditDraft = (q: AdminQuestion) => {
    setEditingDraft({ ...q });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingDraft) return;
    setSaving(true);

    try {
      const payload = {
        level_id: editingDraft.level_id,
        order_num: Number(editingDraft.order_num) || 1,
        question_type: editingDraft.question_type,
        question_text: editingDraft.question_text.trim(),
        code_snippet: editingDraft.code_snippet,
        image_url: editingDraft.image_url.trim(),
        option_a: editingDraft.option_a,
        option_b: editingDraft.option_b,
        option_c: editingDraft.option_c,
        option_d: editingDraft.option_d,
        correct_option:
          editingDraft.question_type === 'MCQ' ? editingDraft.correct_option : '',
        expected_output: editingDraft.expected_output,
        accepted_answers: editingDraft.accepted_answers,
        starter_code: editingDraft.starter_code,
        marks: Math.max(0, Number(editingDraft.marks) || 1),
      };

      await apiSaveQuestion(payload, editingDraft.id);

      addToast(
        editingDraft.id ? 'Question updated successfully.' : 'Question added successfully.',
        'success'
      );
      setEditingDraft(null);
      await loadData();
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Failed to save question.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (q: AdminQuestion) => {
    if (!window.confirm(`Delete Level ${selectedLevelNum} Q${q.order_num}? This also removes related student answers.`)) {
      return;
    }
    try {
      await apiDeleteQuestion(q.id);
      addToast('Question deleted.', 'info');
      await loadData();
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Delete failed.', 'danger');
    }
  };

  if (loading) {
    return (
      <div className="cyber-card p-5 text-center text-secondary">
        <span className="spinner-border spinner-border-sm text-info me-2" />
        Loading questions bank...
      </div>
    );
  }

  return (
    <div className="cyber-card p-3 p-md-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h5 className="font-display fw-bold text-white mb-1">
            <i className="bi bi-journal-code text-info me-2" />
            Questions Bank Manager
          </h5>
          <div className="small text-secondary">
            Manage all 5 levels and questions directly without Django Admin.
          </div>
        </div>
        <button type="button" className="btn btn-cyber btn-sm px-3 py-2" onClick={openNewDraft}>
          <i className="bi bi-plus-lg me-1" />
          Add Question to Level {selectedLevelNum}
        </button>
      </div>

      {/* Level filter pills */}
      <div className="d-flex flex-wrap gap-2 mb-4">
        {levels.map((lvl) => {
          const count = questions.filter((q) => q.level_id === lvl.id).length;
          return (
            <button
              key={lvl.id}
              type="button"
              className={`btn btn-sm btn-cyber-outline ${selectedLevelNum === lvl.number ? 'active' : ''}`}
              onClick={() => {
                setSelectedLevelNum(lvl.number);
                setEditingDraft(null);
              }}
            >
              L{lvl.number}: {lvl.title}{' '}
              <span className="badge bg-info bg-opacity-20 text-info ms-1">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Add / Edit form */}
      {editingDraft && (
        <form
          onSubmit={handleSave}
          className="p-4 rounded-4 mb-4"
          style={{
            background: 'rgba(4, 9, 24, 0.9)',
            border: '1px solid rgba(34, 211, 238, 0.35)',
          }}
        >
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h6 className="font-display text-info mb-0">
              {editingDraft.id ? `Edit Question #${editingDraft.order_num}` : `New Level ${selectedLevelNum} Question`}
            </h6>
            <button
              type="button"
              className="btn-close btn-close-white"
              onClick={() => setEditingDraft(null)}
            />
          </div>

          <div className="row g-3">
            <div className="col-sm-4">
              <label className="form-label small text-secondary">Order</label>
              <input
                type="number"
                min={1}
                className="form-control cyber-input"
                value={editingDraft.order_num}
                onChange={(e) =>
                  setEditingDraft({ ...editingDraft, order_num: Number(e.target.value) })
                }
                required
              />
            </div>
            <div className="col-sm-4">
              <label className="form-label small text-secondary">Marks</label>
              <input
                type="number"
                min={0}
                className="form-control cyber-input"
                value={editingDraft.marks}
                onChange={(e) =>
                  setEditingDraft({ ...editingDraft, marks: Number(e.target.value) })
                }
                required
              />
            </div>
            <div className="col-sm-4">
              <label className="form-label small text-secondary">Type</label>
              <input
                type="text"
                className="form-control cyber-input"
                value={editingDraft.question_type}
                readOnly
              />
            </div>

            <div className="col-12">
              <label className="form-label small text-secondary">Question Text</label>
              <textarea
                rows={3}
                className="form-control cyber-input"
                value={editingDraft.question_text}
                onChange={(e) =>
                  setEditingDraft({ ...editingDraft, question_text: e.target.value })
                }
                required
              />
            </div>

            {editingDraft.question_type !== 'CODE' && (
              <>
                <div className="col-12">
                  <label className="form-label small text-secondary">Code Snippet (optional)</label>
                  <textarea
                    rows={4}
                    className="form-control cyber-input font-mono"
                    value={editingDraft.code_snippet}
                    onChange={(e) =>
                      setEditingDraft({ ...editingDraft, code_snippet: e.target.value })
                    }
                  />
                </div>
                <div className="col-12">
                  <label className="form-label small text-secondary">
                    Flowchart / Diagram Image URL (optional, e.g. /flowcharts/l3_q1.svg)
                  </label>
                  <input
                    type="text"
                    className="form-control cyber-input font-mono"
                    placeholder="/flowcharts/l3_q1.svg"
                    value={editingDraft.image_url}
                    onChange={(e) =>
                      setEditingDraft({ ...editingDraft, image_url: e.target.value })
                    }
                  />
                </div>
              </>
            )}

            {editingDraft.question_type === 'MCQ' && (
              <>
                {(['a', 'b', 'c', 'd'] as const).map((letter) => {
                  const key = `option_${letter}` as
                    | 'option_a'
                    | 'option_b'
                    | 'option_c'
                    | 'option_d';
                  return (
                    <div key={letter} className="col-md-6">
                      <label className="form-label small text-secondary">
                        Option {letter.toUpperCase()}
                      </label>
                      <input
                        type="text"
                        className="form-control cyber-input"
                        value={editingDraft[key]}
                        onChange={(e) =>
                          setEditingDraft({ ...editingDraft, [key]: e.target.value })
                        }
                        required
                      />
                    </div>
                  );
                })}
                <div className="col-md-4">
                  <label className="form-label small text-secondary">Correct Option</label>
                  <select
                    className="form-select cyber-input"
                    value={editingDraft.correct_option}
                    onChange={(e) =>
                      setEditingDraft({
                        ...editingDraft,
                        correct_option: e.target.value as 'A' | 'B' | 'C' | 'D',
                      })
                    }
                    required
                  >
                    <option value="A">Option A</option>
                    <option value="B">Option B</option>
                    <option value="C">Option C</option>
                    <option value="D">Option D</option>
                  </select>
                </div>
              </>
            )}

            {editingDraft.question_type === 'SHORT_ANSWER' && (
              <>
                <div className="col-md-6">
                  <label className="form-label small text-secondary">Expected Output</label>
                  <input
                    type="text"
                    className="form-control cyber-input font-mono"
                    value={editingDraft.expected_output}
                    onChange={(e) =>
                      setEditingDraft({ ...editingDraft, expected_output: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small text-secondary">
                    Alternative Accepted Answers (one per line)
                  </label>
                  <textarea
                    rows={2}
                    className="form-control cyber-input font-mono"
                    value={editingDraft.accepted_answers}
                    onChange={(e) =>
                      setEditingDraft({ ...editingDraft, accepted_answers: e.target.value })
                    }
                  />
                </div>
              </>
            )}

            {editingDraft.question_type === 'CODE' && (
              <>
                <div className="col-12">
                  <label className="form-label small text-secondary">Starter C Code</label>
                  <textarea
                    rows={5}
                    className="form-control cyber-input font-mono"
                    value={editingDraft.starter_code}
                    onChange={(e) =>
                      setEditingDraft({ ...editingDraft, starter_code: e.target.value })
                    }
                  />
                </div>
                <div className="col-12">
                  <label className="form-label small text-secondary">
                    Official Reference Solution (visible to Admins only)
                  </label>
                  <textarea
                    rows={4}
                    className="form-control cyber-input font-mono"
                    value={editingDraft.expected_output}
                    onChange={(e) =>
                      setEditingDraft({ ...editingDraft, expected_output: e.target.value })
                    }
                  />
                </div>
              </>
            )}
          </div>

          <div className="d-flex justify-content-end gap-2 mt-4">
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => setEditingDraft(null)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-cyber" disabled={saving}>
              {saving ? 'Saving...' : 'Save Question'}
            </button>
          </div>
        </form>
      )}

      {/* Question List */}
      <div className="table-responsive">
        <table className="table table-dark table-hover align-middle mb-0" style={{ '--bs-table-bg': 'transparent' } as React.CSSProperties}>
          <thead>
            <tr className="text-info border-secondary">
              <th style={{ width: 64 }}>#</th>
              <th>Question</th>
              <th style={{ width: 170 }}>Answer Key</th>
              <th style={{ width: 80 }}>Marks</th>
              <th style={{ width: 150 }} className="text-end">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredQuestions.map((q) => (
              <tr key={q.id}>
                <td className="font-display text-info fw-bold">Q{q.order_num}</td>
                <td>
                  <div className="text-white fw-medium" style={{ whiteSpace: 'pre-line' }}>
                    {q.question_text}
                  </div>
                  {q.image_url && (
                    <div className="small text-info font-mono mt-1">
                      <i className="bi bi-diagram-3 me-1" />
                      {q.image_url}
                    </div>
                  )}
                  {q.question_type === 'MCQ' && (
                    <div className="small text-secondary mt-1">
                      A: {q.option_a} &bull; B: {q.option_b} &bull; C: {q.option_c} &bull; D:{' '}
                      {q.option_d}
                    </div>
                  )}
                </td>
                <td className="font-mono small">
                  {q.question_type === 'MCQ' && (
                    <span className="badge bg-success bg-opacity-20 text-success">
                      Option {q.correct_option}
                    </span>
                  )}
                  {q.question_type === 'SHORT_ANSWER' && (
                    <span className="text-info">{q.expected_output}</span>
                  )}
                  {q.question_type === 'CODE' && (
                    <span className="text-warning">Manual Review</span>
                  )}
                </td>
                <td>{q.marks}</td>
                <td className="text-end">
                  <div className="btn-group btn-group-sm">
                    <button
                      type="button"
                      className="btn btn-outline-info"
                      onClick={() => openEditDraft(q)}
                    >
                      <i className="bi bi-pencil" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-danger"
                      onClick={() => handleDelete(q)}
                    >
                      <i className="bi bi-trash" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredQuestions.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center text-secondary py-4">
                  No questions in this level yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
