import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CodeReviewModal } from '../components/admin/CodeReviewModal';
import { QuestionsManager } from '../components/admin/QuestionsManager';
import { StudentsManager } from '../components/admin/StudentsManager';
import { ViolationLogModal } from '../components/admin/ViolationLogModal';
import { useToast } from '../context/ToastContext';
import {
  apiAdminSignOut,
  apiCheckIsAdmin,
  apiGetAdminDashboard,
  apiGetAllStudents,
  isLocalDemoMode,
} from '../lib/api';
import { supabase } from '../lib/supabase';
import type { AdminDashboardData } from '../types';

type AdminTab = 'leaderboard' | 'questions' | 'students';

const EMPTY_DATA: AdminDashboardData = {
  total_registered: 0,
  total_submissions: 0,
  completed_count: 0,
  not_completed_count: 0,
  leaderboard: [],
};

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [authChecked, setAuthChecked] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('leaderboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [batchFilter, setBatchFilter] = useState('');
  const [data, setData] = useState<AdminDashboardData>(EMPTY_DATA);
  const [exporting, setExporting] = useState(false);
  const [realtimeLive, setRealtimeLive] = useState(false);
  const [reviewStudentId, setReviewStudentId] = useState<number | null>(null);
  const [violationStudentId, setViolationStudentId] = useState<number | null>(null);

  useEffect(() => {
    document.title = 'CodeRush | Admin Dashboard';
  }, []);

  // Verify admin authentication
  useEffect(() => {
    let active = true;

    async function verifyAdmin() {
      const isAdmin = await apiCheckIsAdmin();
      if (!active) return;

      if (!isAdmin) {
        addToast('Admin authentication required.', 'warning');
        navigate('/admin/login', { replace: true });
        return;
      }

      setAuthChecked(true);
    }

    void verifyAdmin();
    return () => {
      active = false;
    };
  }, [navigate, addToast]);

  const fetchDashboard = useCallback(async () => {
    try {
      const rpcData = await apiGetAdminDashboard(searchQuery, batchFilter);
      setData(rpcData);
    } catch {
      // Ignore transient refresh errors
    }
  }, [searchQuery, batchFilter]);

  useEffect(() => {
    if (!authChecked) return;
    void fetchDashboard();
  }, [authChecked, fetchDashboard]);

  // Supabase Realtime subscription (live mode) + fallback interval
  useEffect(() => {
    if (!authChecked) return;

    if (isLocalDemoMode) {
      setRealtimeLive(false);
      const localId = window.setInterval(() => {
        void fetchDashboard();
      }, 2500);
      return () => window.clearInterval(localId);
    }

    const channel = supabase
      .channel('coderush-admin-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'students' }, () => {
        void fetchDashboard();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'final_results' }, () => {
        void fetchDashboard();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'level_completions' }, () => {
        void fetchDashboard();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'student_answers' }, () => {
        void fetchDashboard();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'anti_cheat_logs' }, () => {
        void fetchDashboard();
      })
      .subscribe((status) => {
        setRealtimeLive(status === 'SUBSCRIBED');
      });

    const intervalId = window.setInterval(() => {
      void fetchDashboard();
    }, 5000);

    return () => {
      window.clearInterval(intervalId);
      void supabase.removeChannel(channel);
    };
  }, [authChecked, fetchDashboard]);

  const handleLogout = async () => {
    await apiAdminSignOut();
    addToast('You have been logged out of the CodeRush Admin Portal.', 'info');
    navigate('/admin/login', { replace: true });
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const students = await apiGetAllStudents();
      const { exportResultsToExcel } = await import('../lib/excelExport');
      await exportResultsToExcel(students);
      addToast('Downloaded CodeRush_Student_Results.xlsx', 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Excel export failed.', 'danger');
    } finally {
      setExporting(false);
    }
  };

  const handleFilterSubmit = (e: FormEvent) => {
    e.preventDefault();
    void fetchDashboard();
  };

  if (!authChecked) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-info mb-3" role="status" />
        <div className="text-secondary small">Verifying admin portal access...</div>
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      {/* Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <div className="hero-badge mb-2">
            <i className="bi bi-speedometer2" />
            <span>LIVE CONTROL CENTER</span>
          </div>
          <h2 className="font-display fw-bold text-white mb-0">CodeRush Admin Dashboard</h2>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-cyber"
            disabled={exporting}
            onClick={() => void handleExportExcel()}
          >
            {exporting ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" role="status" />
                EXPORTING...
              </>
            ) : (
              <>
                <i className="bi bi-file-earmark-excel-fill me-2" />
                DOWNLOAD EXCEL REPORT
              </>
            )}
          </button>
          <button
            type="button"
            className="btn btn-outline-danger rounded-3"
            onClick={() => void handleLogout()}
          >
            <i className="bi bi-box-arrow-right me-1" />
            Logout
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <div className="cyber-card cyber-card-lift p-3 p-md-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="text-secondary small">Registered Students</span>
              <i className="bi bi-people-fill text-light opacity-75" />
            </div>
            <div className="font-display fs-2 fw-bold text-white">{data.total_registered}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="cyber-card cyber-card-lift p-3 p-md-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="text-secondary small">Quiz Submissions</span>
              <i className="bi bi-send-check-fill text-info" />
            </div>
            <div className="font-display fs-2 fw-bold text-info">{data.total_submissions}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="cyber-card cyber-card-lift p-3 p-md-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="text-secondary small">Completed Challenges</span>
              <i className="bi bi-trophy-fill text-success" />
            </div>
            <div className="font-display fs-2 fw-bold text-success">{data.completed_count}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="cyber-card cyber-card-lift p-3 p-md-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="text-secondary small">Not Completed / Disq.</span>
              <i className="bi bi-shield-exclamation text-danger" />
            </div>
            <div className="font-display fs-2 fw-bold text-warning">
              {data.not_completed_count}
              {(data.disqualified_count ?? 0) > 0 && (
                <span className="fs-6 text-danger ms-2 font-mono">
                  ({data.disqualified_count} disq)
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="d-flex flex-wrap gap-2 mb-4">
        <button
          type="button"
          className={`btn btn-cyber-outline ${activeTab === 'leaderboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('leaderboard')}
        >
          <i className="bi bi-trophy-fill me-2" />
          Live Leaderboard
        </button>
        <button
          type="button"
          className={`btn btn-cyber-outline ${activeTab === 'questions' ? 'active' : ''}`}
          onClick={() => setActiveTab('questions')}
        >
          <i className="bi bi-journal-code me-2" />
          Questions Manager
        </button>
        <button
          type="button"
          className={`btn btn-cyber-outline ${activeTab === 'students' ? 'active' : ''}`}
          onClick={() => setActiveTab('students')}
        >
          <i className="bi bi-people-fill me-2" />
          All Students
        </button>
      </div>

      {activeTab === 'leaderboard' && (
        <>
          {/* Top-3 Fest Champions Podium (excludes disqualified accounts) */}
          {data.leaderboard.some((r) => !r.is_disqualified) && (
            <div className="row g-3 mb-4">
              {data.leaderboard
                .filter((r) => !r.is_disqualified)
                .slice(0, 3)
                .map((leader, idx) => {
                const rank = idx + 1;
                const accent = rank === 1 ? '#fbbf24' : rank === 2 ? '#cbd5e1' : '#fb923c';
                const label = rank === 1 ? 'CHAMPION' : rank === 2 ? 'RUNNER UP' : 'THIRD PLACE';
                return (
                  <div key={leader.student_id} className="col-md-4">
                    <div className={`cr-podium-card cr-podium-${rank} h-100`}>
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <span className="font-mono small fw-bold" style={{ color: accent }}>
                          <i className="bi bi-trophy-fill me-1" />#{rank} {label}
                        </span>
                        <span className="badge bg-primary bg-opacity-25 text-info">{leader.batch}</span>
                      </div>
                      <div className="font-display fs-5 fw-bold text-white text-truncate">
                        {leader.name}
                      </div>
                      <div className="font-mono small text-secondary mb-3">
                        Roll #{leader.roll_number} &bull; {Number(leader.accuracy).toFixed(1).replace(/\.0$/, '')}% accuracy
                      </div>
                      <div className="d-flex justify-content-between align-items-baseline pt-2 border-top border-secondary border-opacity-25">
                        <span className="small text-secondary font-mono">SCORE</span>
                        <span className="font-display fs-4 fw-bold" style={{ color: accent }}>
                          {leader.score} <span className="fs-6 text-secondary">/ {leader.total_marks}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Search & Filter */}
          <div className="cyber-card p-3 p-md-4 mb-4">
            <form onSubmit={handleFilterSubmit} className="row g-3 align-items-end">
              <div className="col-md-6">
                <label htmlFor="search-input" className="form-label small text-secondary">
                  Search Student (Name, Roll Number, Email)
                </label>
                <input
                  type="text"
                  id="search-input"
                  className="form-control cyber-input"
                  placeholder="Search by name, roll number, or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="batch-select" className="form-label small text-secondary">
                  Filter by Batch
                </label>
                <select
                  id="batch-select"
                  className="form-select cyber-input"
                  value={batchFilter}
                  onChange={(e) => setBatchFilter(e.target.value)}
                >
                  <option value="">All Batches</option>
                  <option value="BCA A">BCA A</option>
                  <option value="BCA B">BCA B</option>
                </select>
              </div>
              <div className="col-md-2">
                <button type="submit" className="btn btn-cyber-outline w-100">
                  <i className="bi bi-funnel me-1" />
                  Apply
                </button>
              </div>
            </form>
          </div>

          {/* Live Leaderboard Table */}
          <div className="cyber-card p-3 p-md-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h5 className="font-display fw-bold text-white mb-0">
                <i className="bi bi-trophy-fill text-info me-2" />
                Live Leaderboard
              </h5>
              <span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 px-3 py-2 font-mono d-inline-flex align-items-center gap-2">
                <span className="cr-live-dot" />
                {isLocalDemoMode
                  ? 'LOCAL PREVIEW SYNC'
                  : realtimeLive
                    ? 'SUPABASE REALTIME LIVE'
                    : 'AUTO-UPDATING EVERY 5S'}
              </span>
            </div>

            <div className="table-responsive">
              <table
                className="table table-dark table-hover align-middle mb-0"
                style={{ '--bs-table-bg': 'transparent' } as React.CSSProperties}
              >
                <thead>
                  <tr className="text-info border-secondary">
                    <th>Rank</th>
                    <th>Name</th>
                    <th>Roll Number</th>
                    <th>Batch</th>
                    <th>Score</th>
                    <th>Correct / Incorrect</th>
                    <th>Accuracy</th>
                    <th>Status</th>
                    <th>Proctoring</th>
                    <th>Code Review</th>
                  </tr>
                </thead>
                <tbody>
                  {data.leaderboard.map((row) => (
                    <tr key={row.student_id}>
                      <td className="font-display fw-bold text-info">
                        {row.is_disqualified ? (
                          <span className="text-danger">DQ</span>
                        ) : (
                          `#${row.rank}`
                        )}
                      </td>
                      <td className="fw-semibold text-white">{row.name}</td>
                      <td className="font-mono text-light">{row.roll_number}</td>
                      <td>
                        <span className="badge bg-primary bg-opacity-25 text-info">
                          {row.batch}
                        </span>
                      </td>
                      <td className="font-display fw-bold text-white">
                        {row.is_disqualified ? (
                          <span className="text-danger">0 / {row.total_marks}</span>
                        ) : (
                          `${row.score} / ${row.total_marks}`
                        )}
                      </td>
                      <td className="small">
                        <span className="text-success">{row.correct_answers}</span> /{' '}
                        <span className="text-danger">{row.incorrect_answers}</span>
                      </td>
                      <td>{Number(row.accuracy).toFixed(2).replace(/\.00$/, '')}%</td>
                      <td>
                        {row.is_disqualified ? (
                          <span className="badge bg-danger text-white">Disqualified</span>
                        ) : row.is_completed ? (
                          <span className="badge bg-success bg-opacity-20 text-success">
                            Completed
                          </span>
                        ) : (
                          <span className="badge bg-warning bg-opacity-20 text-warning">
                            In Progress
                          </span>
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`btn btn-sm font-mono ${
                            row.is_disqualified
                              ? 'btn-danger'
                              : (row.violation_count ?? 0) > 0
                                ? 'btn-outline-warning'
                                : 'btn-outline-success'
                          }`}
                          onClick={() => setViolationStudentId(row.student_id)}
                        >
                          <i className="bi bi-shield-check me-1" />
                          {row.violation_count ?? 0}/3
                        </button>
                      </td>
                      <td>
                        {row.has_code ? (
                          <button
                            type="button"
                            className={`btn btn-sm ${
                              row.code_status === 'Pending Review'
                                ? 'btn-warning'
                                : 'btn-cyber-outline'
                            }`}
                            onClick={() => setReviewStudentId(row.student_id)}
                          >
                            <i className="bi bi-code-square me-1" />
                            {row.code_status === 'Pending Review' ? 'Review Code' : 'Reviewed'}
                          </button>
                        ) : (
                          <span className="text-secondary small">Not Submitted</span>
                        )}
                      </td>
                    </tr>
                  ))}

                  {data.leaderboard.length === 0 && (
                    <tr>
                      <td colSpan={10} className="text-center text-secondary py-4">
                        No quiz submissions yet. Live results will appear here automatically.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === 'questions' && <QuestionsManager />}

      {activeTab === 'students' && <StudentsManager onMutated={() => void fetchDashboard()} />}

      <CodeReviewModal
        studentId={reviewStudentId}
        onClose={() => setReviewStudentId(null)}
        onGraded={() => void fetchDashboard()}
      />

      <ViolationLogModal
        studentId={violationStudentId}
        onClose={() => setViolationStudentId(null)}
        onUpdated={() => void fetchDashboard()}
      />
    </div>
  );
}
