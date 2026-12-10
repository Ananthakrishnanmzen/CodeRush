import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { apiDeleteStudent, apiGetAllStudents } from '../../lib/api';
import type { RegisteredStudentRow } from '../../types';

interface StudentsManagerProps {
  onMutated: () => void;
}

export function StudentsManager({ onMutated }: StudentsManagerProps) {
  const { addToast } = useToast();
  const [students, setStudents] = useState<RegisteredStudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [batch, setBatch] = useState('');

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiGetAllStudents();
      setStudents(data);
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Unable to load students.', 'danger');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  const handleDelete = async (student: RegisteredStudentRow) => {
    if (
      !window.confirm(
        `Remove student ${student.name} (Roll No: ${student.roll_number}) and all their answers?`
      )
    ) {
      return;
    }

    try {
      await apiDeleteStudent(student.id);
      addToast(`Removed ${student.name} (${student.roll_number}).`, 'info');
      await loadStudents();
      onMutated();
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Failed to delete student.', 'danger');
    }
  };

  const filtered = students.filter((s) => {
    if (batch && s.batch !== batch) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.roll_number.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q)
    );
  });

  return (
    <div className="cyber-card p-3 p-md-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
        <div>
          <h5 className="font-display fw-bold text-white mb-1">
            <i className="bi bi-people-fill text-info me-2" />
            All Registered Students ({filtered.length})
          </h5>
          <div className="small text-secondary">
            Includes students who have registered but not submitted any levels yet.
          </div>
        </div>
        <button type="button" className="btn btn-sm btn-cyber-outline" onClick={() => void loadStudents()}>
          <i className="bi bi-arrow-clockwise me-1" />
          Refresh
        </button>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-md-7">
          <input
            type="text"
            className="form-control cyber-input"
            placeholder="Filter by name, roll number, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="col-md-5">
          <select
            className="form-select cyber-input"
            value={batch}
            onChange={(e) => setBatch(e.target.value)}
          >
            <option value="">All Batches</option>
            <option value="BCA A">BCA A</option>
            <option value="BCA B">BCA B</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-4 text-secondary">
          <span className="spinner-border spinner-border-sm text-info me-2" />
          Loading students...
        </div>
      ) : (
        <>
          {/* Mobile Card List */}
          <div className="d-md-none d-grid gap-3">
            {filtered.map((s) => {
              const fr = Array.isArray(s.final_results) ? s.final_results[0] : s.final_results;
              return (
                <div key={s.id} className="gf-mobile-card">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <div>
                      <div className="fw-bold text-white">
                        <span className="font-mono text-info me-2">#{s.roll_number}</span>
                        {s.name}
                      </div>
                      <div className="small text-secondary font-mono text-break">{s.email}</div>
                    </div>
                    <span className="badge bg-primary bg-opacity-25 text-info">{s.batch}</span>
                  </div>
                  <div className="d-flex justify-content-between align-items-center pt-2 border-top border-secondary border-opacity-25">
                    <div className="d-flex align-items-center gap-2">
                      <span className="font-display fw-bold text-white small">
                        {s.is_disqualified ? 0 : fr ? fr.total_score : 0}/{fr ? fr.total_marks : 30}
                      </span>
                      {s.is_disqualified ? (
                        <span className="badge bg-danger">Disqualified</span>
                      ) : fr?.is_completed ? (
                        <span className="badge bg-success bg-opacity-20 text-success">Completed</span>
                      ) : (
                        <span className="badge bg-secondary bg-opacity-25 text-light">Not Completed</span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger py-0 px-2"
                      onClick={() => void handleDelete(s)}
                    >
                      <i className="bi bi-trash" />
                    </button>
                  </div>
                </div>
              );
            })}
            {filtered.length === 0 && (
              <div className="text-center text-secondary py-4 small">No registered students found.</div>
            )}
          </div>

          {/* Desktop Table */}
          <div className="d-none d-md-block table-responsive">
            <table
              className="table table-dark table-hover align-middle mb-0"
              style={{ '--bs-table-bg': 'transparent' } as React.CSSProperties}
            >
              <thead>
                <tr className="text-info border-secondary">
                  <th>Roll No</th>
                  <th>Name</th>
                  <th>Batch</th>
                  <th>Email</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => {
                  const fr = Array.isArray(s.final_results) ? s.final_results[0] : s.final_results;
                  return (
                    <tr key={s.id}>
                      <td className="font-mono text-info fw-semibold">{s.roll_number}</td>
                      <td className="text-white fw-semibold">{s.name}</td>
                      <td>
                        <span className="badge bg-primary bg-opacity-25 text-info">{s.batch}</span>
                      </td>
                      <td className="small text-secondary">{s.email}</td>
                      <td className="font-display">
                        {s.is_disqualified
                          ? `0 / ${fr ? fr.total_marks : 30}`
                          : fr
                            ? `${fr.total_score} / ${fr.total_marks}`
                            : '0 / 30'}
                      </td>
                      <td>
                        {s.is_disqualified ? (
                          <span className="badge bg-danger">Disqualified</span>
                        ) : fr?.is_completed ? (
                          <span className="badge bg-success bg-opacity-20 text-success">Completed</span>
                        ) : (
                          <span className="badge bg-secondary bg-opacity-25 text-light">
                            Not Completed
                          </span>
                        )}
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          title="Delete student registration"
                          onClick={() => void handleDelete(s)}
                        >
                          <i className="bi bi-trash" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center text-secondary py-4">
                      No registered students found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
