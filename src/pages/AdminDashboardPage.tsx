import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';
import { AnalyticsIndividualTab } from '../components/admin/AnalyticsIndividualTab';
import { AnalyticsQuestionTab } from '../components/admin/AnalyticsQuestionTab';
import { AnalyticsSummaryTab } from '../components/admin/AnalyticsSummaryTab';
import { CodeReviewModal } from '../components/admin/CodeReviewModal';
import { QuestionsManager } from '../components/admin/QuestionsManager';
import { StudentsManager } from '../components/admin/StudentsManager';
import { ViolationLogModal } from '../components/admin/ViolationLogModal';
import { useToast } from '../context/ToastContext';
import {
  apiAdminSignOut,
  apiCheckIsAdmin,
  apiGetAdminAnalytics,
  apiGetAdminDashboard,
  apiGetAllStudents,
  apiUpdateExamSettings,
  isLocalDemoMode,
} from '../lib/api';
import { supabase } from '../lib/supabase';
import type { AdminAnalyticsData, AdminDashboardData, ExamSettings } from '../types';

type TopTab = 'responses' | 'leaderboard' | 'questions' | 'students' | 'settings';
type ResponseSubTab = 'summary' | 'question' | 'individual';

const EMPTY_DASHBOARD: AdminDashboardData = {
  total_registered: 0,
  total_submissions: 0,
  completed_count: 0,
  not_completed_count: 0,
  disqualified_count: 0,
  leaderboard: [],
};

const EMPTY_ANALYTICS: AdminAnalyticsData = {
  settings: {
    accepting_responses: true,
    closed_message:
      'CodeRush is currently not accepting new responses. Please contact the SOURCE organizing team.',
    max_violations: 3,
  },
  levels: [],
  questions: [],
  students: [],
  answers: [],
};

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [authChecked, setAuthChecked] = useState(false);
  const [topTab, setTopTab] = useState<TopTab>('responses');
  const [responseSubTab, setResponseSubTab] = useState<ResponseSubTab>('summary');

  const [searchQuery, setSearchQuery] = useState('');
  const [batchFilter, setBatchFilter] = useState('');

  const [data, setData] = useState<AdminDashboardData>(EMPTY_DASHBOARD);
  const [analytics, setAnalytics] = useState<AdminAnalyticsData>(EMPTY_ANALYTICS);

  const [exporting, setExporting] = useState(false);
  const [togglingResponses, setTogglingResponses] = useState(false);
  const [realtimeLive, setRealtimeLive] = useState(false);
  const [syncError, setSyncError] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');

  const [reviewStudentId, setReviewStudentId] = useState<number | null>(null);
  const [violationStudentId, setViolationStudentId] = useState<number | null>(null);
  const fetchAllRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    document.title = 'CodeRush | Admin Analytics Dashboard';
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

  const fetchAll = useCallback(async () => {
    const [dashRes, analyticsRes] = await Promise.allSettled([
      apiGetAdminDashboard(searchQuery, batchFilter),
      apiGetAdminAnalytics(),
    ]);

    const errors: string[] = [];
    if (dashRes.status === 'fulfilled') {
      setData(dashRes.value);
    } else {
      errors.push(dashRes.reason instanceof Error ? dashRes.reason.message : 'Dashboard fetch failed');
    }

    if (analyticsRes.status === 'fulfilled') {
      setAnalytics(analyticsRes.value);
    } else {
      errors.push(
        analyticsRes.reason instanceof Error ? analyticsRes.reason.message : 'Analytics fetch failed'
      );
    }

    if (errors.length > 0) {
      setSyncError(errors.join(' • '));
    } else {
      setSyncError('');
      setLastSyncedAt(new Date().toLocaleTimeString());
    }
  }, [searchQuery, batchFilter]);

  useEffect(() => {
    fetchAllRef.current = fetchAll;
  }, [fetchAll]);

  useEffect(() => {
    if (!authChecked) return;
    void fetchAll();
  }, [authChecked, fetchAll]);

  // Stable Supabase Realtime subscription (explicit admin JWT + burst debounce + 3s fallback)
  useEffect(() => {
    if (!authChecked) return;

    if (isLocalDemoMode) {
      setRealtimeLive(false);
      const localId = window.setInterval(() => {
        void fetchAllRef.current();
      }, 2500);
      return () => window.clearInterval(localId);
    }

    let cancelled = false;
    let debounceTimer: number | undefined;
    let coreChannel: ReturnType<typeof supabase.channel> | null = null;
    let extraChannel: ReturnType<typeof supabase.channel> | null = null;

    const triggerDebouncedFetch = () => {
      if (debounceTimer !== undefined) window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => {
        void fetchAllRef.current();
      }, 250);
    };

    const {
      data: { subscription: authSub },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.access_token) {
        void supabase.realtime.setAuth(session.access_token);
      }
    });

    async function setupRealtime() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (cancelled) return;

      // Critical for RLS-protected postgres_changes: ensure Realtime socket has the Admin JWT
      if (session?.access_token) {
        await supabase.realtime.setAuth(session.access_token);
      }

      if (cancelled) return;

      coreChannel = supabase
        .channel(`coderush-admin-core-${Date.now()}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'students' }, triggerDebouncedFetch)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'final_results' }, triggerDebouncedFetch)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'level_completions' }, triggerDebouncedFetch)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'student_answers' }, triggerDebouncedFetch)
        .subscribe((status) => {
          if (!cancelled) {
            setRealtimeLive(status === 'SUBSCRIBED');
          }
        });

      // Keep newer tables on a separate channel so older schemas never break core Realtime
      extraChannel = supabase
        .channel(`coderush-admin-extra-${Date.now()}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'anti_cheat_logs' }, triggerDebouncedFetch)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'exam_settings' }, triggerDebouncedFetch)
        .subscribe();
    }

    void setupRealtime();

    // Snappy 3-second polling fallback guarantees live updates even if a network blocks WebSockets
    const intervalId = window.setInterval(() => {
      void fetchAllRef.current();
    }, 3000);

    return () => {
      cancelled = true;
      if (debounceTimer !== undefined) window.clearTimeout(debounceTimer);
      window.clearInterval(intervalId);
      authSub.unsubscribe();
      if (coreChannel) void supabase.removeChannel(coreChannel);
      if (extraChannel) void supabase.removeChannel(extraChannel);
    };
  }, [authChecked]);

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

  const handleQuickToggleAccepting = async () => {
    setTogglingResponses(true);
    try {
      const nextSettings: ExamSettings = {
        ...analytics.settings,
        accepting_responses: !analytics.settings.accepting_responses,
      };
      const updated = await apiUpdateExamSettings(nextSettings);
      setAnalytics((prev) => ({ ...prev, settings: updated }));
      addToast(
        updated.accepting_responses
          ? 'CodeRush is now ACCEPTING responses.'
          : 'CodeRush responses are now CLOSED.',
        updated.accepting_responses ? 'success' : 'warning'
      );
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Unable to toggle responses.', 'danger');
    } finally {
      setTogglingResponses(false);
    }
  };

  const handleCopyLink = async () => {
    const url = `${window.location.origin}/register`;
    try {
      await navigator.clipboard.writeText(url);
      addToast('Copied student registration link!', 'success');
    } catch {
      addToast(`Student link: ${url}`, 'info');
    }
  };

  const handleFilterSubmit = (e: FormEvent) => {
    e.preventDefault();
    void fetchAll();
  };

  if (!authChecked) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-info mb-3" role="status" />
        <div className="text-secondary small font-mono">Verifying admin portal access...</div>
      </div>
    );
  }

  const totalQuestions = analytics.questions.length || 30;
  const totalMarks = analytics.questions.reduce((sum, q) => sum + q.marks, 0) || 30;
  const podiumLeaders = data.leaderboard.filter((r) => !r.is_disqualified).slice(0, 3);

  return (
    <div className="animate-fade-up">
      {/* GOOGLE FORMS-STYLE MASTER HEADER */}
      <div className="gf-header-card mb-4">
        <div className="p-3 p-md-4">
          <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
            <div>
              <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                <span className="badge bg-info bg-opacity-10 text-info border border-info border-opacity-30 font-mono">
                  <span className="cr-live-dot me-1" />
                  {isLocalDemoMode
                    ? 'LOCAL PREVIEW'
                    : realtimeLive
                      ? 'REALTIME SYNC'
                      : 'AUTO-SYNC 3S'}
                  {lastSyncedAt ? ` • ${lastSyncedAt}` : ''}
                </span>
                <span className="badge bg-primary bg-opacity-20 text-light font-mono">
                  {data.total_registered} REGISTERED
                </span>
                <span className="badge bg-success bg-opacity-20 text-success font-mono">
                  {data.total_submissions} RESPONSES
                </span>
              </div>
              <h2 className="font-display fw-bold text-white mb-1 fs-4 fs-md-2">
                CodeRush Control &amp; Analytics
              </h2>
              <div className="text-secondary small">
                SOURCE &bull; Google Forms–style Response Analytics, Proctoring &amp; Live Leaderboard
              </div>
            </div>

            {/* Right Quick Action Cluster */}
            <div className="d-flex flex-wrap align-items-center gap-2 w-100 w-lg-auto justify-content-between justify-content-lg-end">
              {/* Signature Google Forms "Accepting responses" Switch */}
              <label
                htmlFor="header-accepting-toggle"
                className={`d-inline-flex align-items-center gap-2 px-3 py-2 rounded-3 small fw-semibold ${
                  analytics.settings.accepting_responses
                    ? 'text-success border border-success border-opacity-40 bg-success bg-opacity-10'
                    : 'text-danger border border-danger border-opacity-40 bg-danger bg-opacity-10'
                }`}
                style={{ cursor: 'pointer' }}
              >
                <span className="font-mono" style={{ fontSize: '0.76rem' }}>
                  {analytics.settings.accepting_responses ? 'Accepting' : 'Closed'}
                </span>
                <div className="form-check form-switch m-0">
                  <input
                    id="header-accepting-toggle"
                    className="form-check-input gf-switch-input"
                    type="checkbox"
                    role="switch"
                    disabled={togglingResponses}
                    checked={analytics.settings.accepting_responses}
                    onChange={() => void handleQuickToggleAccepting()}
                  />
                </div>
              </label>

              <div className="d-flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-sm btn-cyber-outline"
                  title="Refresh live data now"
                  onClick={() => void fetchAll()}
                >
                  <i className="bi bi-arrow-clockwise" />
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-cyber-outline"
                  title="Copy Student Arena Link"
                  onClick={() => void handleCopyLink()}
                >
                  <i className="bi bi-share-fill me-1" />
                  <span className="d-none d-sm-inline">Share</span>
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-cyber px-3"
                  disabled={exporting}
                  onClick={() => void handleExportExcel()}
                >
                  {exporting ? (
                    <span className="spinner-border spinner-border-sm" role="status" />
                  ) : (
                    <>
                      <i className="bi bi-file-earmark-excel-fill me-1" />
                      <span>Excel</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger rounded-3"
                  onClick={() => void handleLogout()}
                >
                  <i className="bi bi-box-arrow-right" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Google Forms Horizontal Scrollable Primary Tabs */}
        <div className="gf-tabs-bar" role="tablist">
          <button
            type="button"
            role="tab"
            className={`gf-tab-btn ${topTab === 'responses' ? 'active' : ''}`}
            onClick={() => setTopTab('responses')}
          >
            <i className="bi bi-bar-chart-fill" />
            <span>Responses</span>
            <span className="badge rounded-pill bg-info bg-opacity-20 text-info font-mono">
              {data.total_submissions}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            className={`gf-tab-btn ${topTab === 'leaderboard' ? 'active' : ''}`}
            onClick={() => setTopTab('leaderboard')}
          >
            <i className="bi bi-trophy-fill" />
            <span>Leaderboard</span>
          </button>

          <button
            type="button"
            role="tab"
            className={`gf-tab-btn ${topTab === 'questions' ? 'active' : ''}`}
            onClick={() => setTopTab('questions')}
          >
            <i className="bi bi-journal-code" />
            <span>Questions</span>
            <span className="badge rounded-pill bg-secondary bg-opacity-25 text-light font-mono">
              {totalQuestions}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            className={`gf-tab-btn ${topTab === 'students' ? 'active' : ''}`}
            onClick={() => setTopTab('students')}
          >
            <i className="bi bi-people-fill" />
            <span>Students</span>
          </button>

          <button
            type="button"
            role="tab"
            className={`gf-tab-btn ${topTab === 'settings' ? 'active' : ''}`}
            onClick={() => setTopTab('settings')}
          >
            <i className="bi bi-gear-fill" />
            <span>Settings</span>
          </button>
        </div>
      </div>

      {/* Sync Error Banner (never fail silently) */}
      {syncError && (
        <div className="alert alert-danger cyber-card border-danger border-opacity-50 text-light mb-4 small" role="alert">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div>
              <i className="bi bi-exclamation-triangle-fill text-danger me-2" />
              <strong>Supabase Sync Issue:</strong> {syncError}. Make sure you ran the latest{' '}
              <code>supabase/schema.sql</code> in Supabase SQL Editor.
            </div>
            <button
              type="button"
              className="btn btn-sm btn-outline-light"
              onClick={() => void fetchAll()}
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 1: GOOGLE FORMS RESPONSES (Summary | Question | Individual)     */}
      {/* =================================================================== */}
      {topTab === 'responses' && (
        <div className="d-grid gap-4">
          {/* Top KPI Overview Strip */}
          <div className="row g-2 g-md-3">
            <div className="col-6 col-lg-3">
              <div className="gf-section-card h-100 py-3">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="text-secondary small">Registered</span>
                  <i className="bi bi-people-fill text-light opacity-75" />
                </div>
                <div className="font-display fs-3 fw-bold text-white">{data.total_registered}</div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="gf-section-card h-100 py-3">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="text-secondary small">Active Responses</span>
                  <i className="bi bi-send-check-fill text-info" />
                </div>
                <div className="font-display fs-3 fw-bold text-info">{data.total_submissions}</div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="gf-section-card h-100 py-3">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="text-secondary small">Completed</span>
                  <i className="bi bi-trophy-fill text-success" />
                </div>
                <div className="font-display fs-3 fw-bold text-success">{data.completed_count}</div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="gf-section-card h-100 py-3">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="text-secondary small">Disqualified</span>
                  <i className="bi bi-shield-exclamation text-danger" />
                </div>
                <div className="font-display fs-3 fw-bold text-danger">
                  {data.disqualified_count ?? 0}
                </div>
              </div>
            </div>
          </div>

          {/* Google Forms 3 Sub-Tabs: Summary | Question | Individual */}
          <div className="gf-subtabs" role="tablist">
            <button
              type="button"
              className={`gf-subtab-btn ${responseSubTab === 'summary' ? 'active' : ''}`}
              onClick={() => setResponseSubTab('summary')}
            >
              <i className="bi bi-pie-chart me-1" />
              Summary
            </button>
            <button
              type="button"
              className={`gf-subtab-btn ${responseSubTab === 'question' ? 'active' : ''}`}
              onClick={() => setResponseSubTab('question')}
            >
              <i className="bi bi-question-square me-1" />
              Question
            </button>
            <button
              type="button"
              className={`gf-subtab-btn ${responseSubTab === 'individual' ? 'active' : ''}`}
              onClick={() => setResponseSubTab('individual')}
            >
              <i className="bi bi-person-lines-fill me-1" />
              Individual
            </button>
          </div>

          {responseSubTab === 'summary' && <AnalyticsSummaryTab analytics={analytics} />}

          {responseSubTab === 'question' && (
            <AnalyticsQuestionTab analytics={analytics} onRefresh={() => void fetchAll()} />
          )}

          {responseSubTab === 'individual' && (
            <AnalyticsIndividualTab
              analytics={analytics}
              onRefresh={() => void fetchAll()}
              onInspectViolations={(id) => setViolationStudentId(id)}
            />
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: LIVE AUDITORIUM LEADERBOARD (Desktop Table + Mobile Cards)   */}
      {/* =================================================================== */}
      {topTab === 'leaderboard' && (
        <div className="d-grid gap-4">
          {podiumLeaders.length > 0 && (
            <div className="row g-3">
              {podiumLeaders.map((leader, idx) => {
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
                        Roll #{leader.roll_number} &bull;{' '}
                        {Number(leader.accuracy).toFixed(1).replace(/\.0$/, '')}% accuracy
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

          {/* Search & Batch Filter */}
          <div className="gf-section-card">
            <form onSubmit={handleFilterSubmit} className="row g-2 g-md-3 align-items-end">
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
              <div className="col-8 col-md-4">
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
              <div className="col-4 col-md-2">
                <button type="submit" className="btn btn-cyber-outline w-100">
                  <i className="bi bi-funnel me-1" />
                  Apply
                </button>
              </div>
            </form>
          </div>

          <div className="gf-section-card">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h5 className="font-display fw-bold text-white mb-0">
                <i className="bi bi-trophy-fill text-info me-2" />
                Live Leaderboard
              </h5>
              <span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 px-3 py-2 font-mono">
                {data.leaderboard.length} Ranked
              </span>
            </div>

            {/* MOBILE CARD VIEW (< 768px) */}
            <div className="d-md-none d-grid gap-3">
              {data.leaderboard.map((row) => (
                <div key={row.student_id} className="gf-mobile-card">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <div>
                      <span className="font-display fw-bold text-info me-2">
                        {row.is_disqualified ? (
                          <span className="text-danger">DQ</span>
                        ) : (
                          `#${row.rank}`
                        )}
                      </span>
                      <span className="fw-bold text-white">{row.name}</span>
                      <div className="font-mono small text-secondary">
                        Roll #{row.roll_number} &bull; {row.batch}
                      </div>
                    </div>
                    <div className="text-end">
                      <div className="font-display fw-bold text-white">
                        {row.is_disqualified ? 0 : row.score}/{row.total_marks}
                      </div>
                      <div className="font-mono text-secondary" style={{ fontSize: '0.72rem' }}>
                        {Number(row.accuracy).toFixed(1).replace(/\.0$/, '')}%
                      </div>
                    </div>
                  </div>

                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-2 border-top border-secondary border-opacity-25">
                    <div className="d-flex align-items-center gap-2">
                      {row.is_disqualified ? (
                        <span className="badge bg-danger">Disqualified</span>
                      ) : row.is_completed ? (
                        <span className="badge bg-success bg-opacity-20 text-success">Completed</span>
                      ) : (
                        <span className="badge bg-warning bg-opacity-20 text-warning">In Progress</span>
                      )}
                      <button
                        type="button"
                        className={`btn btn-sm py-0 px-2 font-mono ${
                          row.is_disqualified
                            ? 'btn-danger'
                            : (row.violation_count ?? 0) > 0
                              ? 'btn-outline-warning'
                              : 'btn-outline-success'
                        }`}
                        style={{ fontSize: '0.74rem' }}
                        onClick={() => setViolationStudentId(row.student_id)}
                      >
                        <i className="bi bi-shield-check me-1" />
                        {row.violation_count ?? 0}/3
                      </button>
                    </div>

                    {row.has_code && (
                      <button
                        type="button"
                        className={`btn btn-sm py-1 px-2 ${
                          row.code_status === 'Pending Review'
                            ? 'btn-warning'
                            : 'btn-cyber-outline'
                        }`}
                        onClick={() => setReviewStudentId(row.student_id)}
                      >
                        <i className="bi bi-code-square me-1" />
                        {row.code_status === 'Pending Review' ? 'Review' : 'Reviewed'}
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {data.leaderboard.length === 0 && (
                <div className="text-center text-secondary py-4 small">
                  No quiz submissions yet. Live results will appear here automatically.
                </div>
              )}
            </div>

            {/* DESKTOP TABLE VIEW (>= 768px) */}
            <div className="d-none d-md-block table-responsive">
              <table
                className="table table-dark table-hover align-middle mb-0"
                style={{ '--bs-table-bg': 'transparent' } as React.CSSProperties}
              >
                <thead>
                  <tr className="text-info border-secondary">
                    <th>Rank</th>
                    <th>Name</th>
                    <th>Roll No</th>
                    <th>Batch</th>
                    <th>Score</th>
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
                        <span className="badge bg-primary bg-opacity-25 text-info">{row.batch}</span>
                      </td>
                      <td className="font-display fw-bold text-white">
                        {row.is_disqualified ? (
                          <span className="text-danger">0 / {row.total_marks}</span>
                        ) : (
                          `${row.score} / ${row.total_marks}`
                        )}
                      </td>
                      <td>{Number(row.accuracy).toFixed(1).replace(/\.0$/, '')}%</td>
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
                      <td colSpan={9} className="text-center text-secondary py-4">
                        No quiz submissions yet. Live results will appear here automatically.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: QUESTIONS BUILDER */}
      {topTab === 'questions' && <QuestionsManager />}

      {/* TAB 4: ALL REGISTERED STUDENTS */}
      {topTab === 'students' && <StudentsManager onMutated={() => void fetchAll()} />}

      {/* TAB 5: GOOGLE FORMS SETTINGS */}
      {topTab === 'settings' && (
        <AdminSettingsTab
          settings={analytics.settings}
          totalQuestions={totalQuestions}
          totalMarks={totalMarks}
          onUpdated={(next) => setAnalytics((prev) => ({ ...prev, settings: next }))}
          onExportExcel={() => void handleExportExcel()}
        />
      )}

      <CodeReviewModal
        studentId={reviewStudentId}
        onClose={() => setReviewStudentId(null)}
        onGraded={() => void fetchAll()}
      />

      <ViolationLogModal
        studentId={violationStudentId}
        onClose={() => setViolationStudentId(null)}
        onUpdated={() => void fetchAll()}
      />
    </div>
  );
}
