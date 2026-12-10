import { useEffect, useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { apiUpdateExamSettings } from '../../lib/api';
import type { ExamSettings } from '../../types';

interface AdminSettingsTabProps {
  settings: ExamSettings;
  totalQuestions: number;
  totalMarks: number;
  onUpdated: (next: ExamSettings) => void;
  onExportExcel: () => void;
}

export function AdminSettingsTab({
  settings,
  totalQuestions,
  totalMarks,
  onUpdated,
  onExportExcel,
}: AdminSettingsTabProps) {
  const { addToast } = useToast();
  const [accepting, setAccepting] = useState(settings.accepting_responses);
  const [closedMessage, setClosedMessage] = useState(settings.closed_message);
  const [maxViolations, setMaxViolations] = useState(settings.max_violations);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setAccepting(settings.accepting_responses);
    setClosedMessage(settings.closed_message);
    setMaxViolations(settings.max_violations);
  }, [settings]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await apiUpdateExamSettings({
        accepting_responses: accepting,
        closed_message: closedMessage,
        max_violations: maxViolations,
      });
      onUpdated(updated);
      addToast('Exam settings saved live.', 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Unable to save settings.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyArenaUrl = async () => {
    const url = `${window.location.origin}/register`;
    try {
      await navigator.clipboard.writeText(url);
      addToast(`Copied student arena link: ${url}`, 'success');
    } catch {
      addToast(`Student link: ${url}`, 'info');
    }
  };

  return (
    <form onSubmit={handleSave} className="d-grid gap-4">
      {/* Response Control Card */}
      <div className="gf-section-card">
        <h5 className="font-display fw-bold text-white mb-1">
          <i className="bi bi-toggles text-info me-2" />
          Responses &amp; Access Control
        </h5>
        <p className="text-secondary small mb-4">
          Control whether students can register and submit new CodeRush attempts in real time.
        </p>

        <div className="d-flex justify-content-between align-items-center gap-3 p-3 rounded-3 mb-3" style={{ background: 'rgba(4, 9, 24, 0.85)', border: '1px solid rgba(148,163,184,0.2)' }}>
          <div>
            <div className="fw-semibold text-white">Accepting Responses</div>
            <div className="small text-secondary">
              Turn off when the contest timer ends to lock out new registrations and level submissions.
            </div>
          </div>
          <div className="form-check form-switch m-0">
            <input
              className="form-check-input gf-switch-input"
              type="checkbox"
              role="switch"
              id="settings-accepting-switch"
              checked={accepting}
              onChange={(e) => setAccepting(e.target.checked)}
            />
          </div>
        </div>

        <div>
          <label htmlFor="closed-msg-input" className="form-label small text-secondary">
            Message shown to students when closed
          </label>
          <textarea
            id="closed-msg-input"
            rows={2}
            className="form-control cyber-input"
            value={closedMessage}
            onChange={(e) => setClosedMessage(e.target.value)}
          />
        </div>
      </div>

      {/* Anti-Cheat Policy Card */}
      <div className="gf-section-card">
        <h5 className="font-display fw-bold text-white mb-1">
          <i className="bi bi-shield-lock-fill text-danger me-2" />
          Anti-Cheat &amp; Proctoring Policy
        </h5>
        <p className="text-secondary small mb-3">
          Configures automatic disqualification across laptops and mobile devices.
        </p>

        <div className="row g-3 align-items-center">
          <div className="col-md-7">
            <div className="fw-semibold text-white">Auto-Disqualification Strike Limit</div>
            <div className="small text-secondary">
              Violations include AI overlays (Gemini / Google Lens), tab switches, screenshots, paste
              attempts, split-screen, and exiting fullscreen.
            </div>
          </div>
          <div className="col-md-5">
            <select
              className="form-select cyber-input"
              value={maxViolations}
              onChange={(e) => setMaxViolations(Number(e.target.value))}
            >
              <option value={1}>Strict: 1 Strike (Instant Disqualify)</option>
              <option value={2}>Tight: 2 Strikes</option>
              <option value={3}>Standard: 3 Strikes (Recommended)</option>
              <option value={5}>Relaxed: 5 Strikes</option>
            </select>
          </div>
        </div>
      </div>

      {/* Share & Export Utilities */}
      <div className="gf-section-card">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <div className="fw-semibold text-white">Challenge Overview</div>
            <div className="small text-secondary font-mono">
              5 Levels &bull; {totalQuestions} Questions &bull; {totalMarks} Total Marks
            </div>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-sm btn-cyber-outline" onClick={() => void handleCopyArenaUrl()}>
              <i className="bi bi-link-45deg me-1" />
              Copy Student Link
            </button>
            <button type="button" className="btn btn-sm btn-cyber-outline" onClick={onExportExcel}>
              <i className="bi bi-file-earmark-excel me-1" />
              Export .xlsx
            </button>
          </div>
        </div>
      </div>

      <div className="text-end">
        <button type="submit" className="btn btn-cyber px-4" disabled={saving}>
          {saving ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" role="status" />
              Saving Settings...
            </>
          ) : (
            <>
              <i className="bi bi-check2-circle me-2" />
              Save Settings
            </>
          )}
        </button>
      </div>
    </form>
  );
}
