import { useEffect, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { apiGetStudentViolations, apiSetStudentDisqualification } from '../../lib/api';
import type { StudentViolationsResponse } from '../../types';

interface ViolationLogModalProps {
  studentId: number | null;
  onClose: () => void;
  onUpdated: () => void;
}

export function ViolationLogModal({ studentId, onClose, onUpdated }: ViolationLogModalProps) {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState<StudentViolationsResponse | null>(null);

  useEffect(() => {
    if (studentId == null) return;

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);

    let active = true;
    async function loadLogs() {
      setLoading(true);
      setError('');
      setData(null);
      try {
        const res = await apiGetStudentViolations(studentId!);
        if (!active) return;
        setData(res);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load proctoring logs.');
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadLogs();
    return () => {
      active = false;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [studentId, onClose]);

  if (studentId == null) return null;

  const handleToggleDisqualification = async () => {
    if (!data) return;
    const nextState = !data.is_disqualified;
    const confirmMsg = nextState
      ? `Disqualify ${data.name} (#${data.roll_number}) from CodeRush?`
      : `Reinstate ${data.name} (#${data.roll_number}) and reset their strike count to 0?`;

    if (!window.confirm(confirmMsg)) return;

    setUpdating(true);
    try {
      await apiSetStudentDisqualification(
        studentId,
        nextState,
        nextState ? 'Manually disqualified by SOURCE Admin.' : ''
      );
      addToast(
        nextState
          ? `Disqualified ${data.name} (#${data.roll_number}).`
          : `Reinstated ${data.name} (#${data.roll_number}) with 0 strikes.`,
        nextState ? 'warning' : 'success'
      );
      onUpdated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div
      className="cr-modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cr-modal-dialog animate-fade-up">
        <div className="cyber-card border-danger border-opacity-50 text-light overflow-hidden">
          <div className="d-flex justify-content-between align-items-center p-4 border-bottom border-secondary border-opacity-25">
            <div>
              <h5 className="font-display text-white mb-0">
                <i className="bi bi-shield-exclamation text-danger me-2" />
                Anti-Cheat Proctoring Audit
              </h5>
              <div className="small text-info">
                {loading
                  ? 'Loading...'
                  : data
                    ? `${data.name} (Roll No: #${data.roll_number} • ${data.batch})`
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

          <div className="p-4" style={{ maxHeight: '62vh', overflowY: 'auto' }}>
            {loading && (
              <div className="text-center py-4 text-secondary">
                <span className="spinner-border spinner-border-sm text-info me-2" />
                Loading violation logs...
              </div>
            )}

            {!loading && error && <div className="alert alert-danger border-0">{error}</div>}

            {!loading && !error && data && (
              <>
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 p-3 rounded-3 mb-4" style={{ background: 'rgba(4, 9, 24, 0.85)', border: '1px solid rgba(148,163,184,0.2)' }}>
                  <div>
                    <div className="small text-secondary font-mono">PROCTORING STATUS</div>
                    <div className="fw-bold">
                      {data.is_disqualified ? (
                        <span className="text-danger">DISQUALIFIED ({data.violation_count} Strikes)</span>
                      ) : (
                        <span className="text-success">ACTIVE ({data.violation_count} / 3 Strikes)</span>
                      )}
                    </div>
                    {data.disqualification_reason && (
                      <div className="small text-warning mt-1">{data.disqualification_reason}</div>
                    )}
                  </div>

                  <button
                    type="button"
                    className={`btn btn-sm ${
                      data.is_disqualified ? 'btn-outline-success' : 'btn-outline-danger'
                    }`}
                    disabled={updating}
                    onClick={() => void handleToggleDisqualification()}
                  >
                    {updating
                      ? 'Updating...'
                      : data.is_disqualified
                        ? 'Reinstate & Reset Strikes'
                        : 'Disqualify Student'}
                  </button>
                </div>

                {data.logs.length === 0 ? (
                  <div className="text-center text-secondary py-3 small font-mono">
                    No anti-cheat violations recorded for this student.
                  </div>
                ) : (
                  <div className="d-grid gap-2">
                    {data.logs.map((log) => (
                      <div
                        key={log.id}
                        className="p-3 rounded-3"
                        style={{
                          background: 'rgba(56, 8, 22, 0.35)',
                          border: '1px solid rgba(244, 63, 94, 0.32)',
                        }}
                      >
                        <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
                          <span className="badge bg-danger font-mono">{log.violation_type}</span>
                          <span className="small font-mono text-secondary">
                            {log.level_number ? `Level ${log.level_number} • ` : ''}
                            {new Date(log.created_at).toLocaleTimeString()}
                          </span>
                        </div>
                        <div className="small text-light-emphasis">{log.details}</div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="d-flex justify-content-end p-3 px-4 border-top border-secondary border-opacity-25">
            <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
