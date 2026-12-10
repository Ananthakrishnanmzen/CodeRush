import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiGetPublicExamSettings, apiRecordViolation } from '../../lib/api';
import { getStudentSessionToken } from '../../lib/studentSession';
import type { StudentProfile } from '../../types';

interface AntiCheatGuardProps {
  student: StudentProfile;
  levelNumber: number;
  initialViolations: number;
  submitting: boolean;
  children: ReactNode;
}

const MAX_STRIKES = 3;

const VIOLATION_LABELS: Record<string, string> = {
  TAB_OR_APP_SWITCH: 'Tab switch, minimize, or external app (ChatGPT / Gemini) detected.',
  AI_OVERLAY_OR_BLUR:
    'Window focus lost — AI overlay (Gemini, Google Lens, Circle to Search), Snipping Tool, or app switcher detected.',
  FULLSCREEN_EXIT: 'Exited mandatory proctored fullscreen mode.',
  SCREENSHOT_ATTEMPT: 'Screenshot, print, or screen-capture shortcut attempt detected.',
  PASTE_ATTEMPT: 'Pasting external text or AI-generated answers is strictly prohibited.',
  DEVTOOLS_DETECTED: 'Browser Developer Tools / Inspect element detected.',
  SPLIT_SCREEN_DETECTED: 'Split-screen / multi-window mode detected on device.',
};

function supportsFullscreen(): boolean {
  return Boolean(document.documentElement.requestFullscreen);
}

export function AntiCheatGuard({
  student,
  levelNumber,
  initialViolations,
  submitting,
  children,
}: AntiCheatGuardProps) {
  const navigate = useNavigate();

  const [proctoringArmed, setProctoringArmed] = useState<boolean>(() => {
    // Stay seamlessly armed across level transitions if already fullscreen
    return Boolean(document.fullscreenElement);
  });
  const [strikes, setStrikes] = useState<number>(initialViolations);
  const [maxStrikes, setMaxStrikes] = useState<number>(MAX_STRIKES);
  const [curtainOpen, setCurtainOpen] = useState<boolean>(false);
  const [lastViolation, setLastViolation] = useState<{
    type: string;
    message: string;
  } | null>(null);

  const lastStrikeTsRef = useRef<number>(0);
  const armedRef = useRef<boolean>(proctoringArmed);
  const submittingRef = useRef<boolean>(submitting);
  const baselineWidthRef = useRef<number>(window.innerWidth);
  const fullscreenRequestedRef = useRef<boolean>(Boolean(document.fullscreenElement));

  useEffect(() => {
    armedRef.current = proctoringArmed;
  }, [proctoringArmed]);

  useEffect(() => {
    submittingRef.current = submitting;
  }, [submitting]);

  useEffect(() => {
    setStrikes(initialViolations);
  }, [initialViolations]);

  useEffect(() => {
    let active = true;
    apiGetPublicExamSettings()
      .then((s) => {
        if (active && s.max_violations > 0) setMaxStrikes(s.max_violations);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const requestFullscreenSafe = useCallback(async () => {
    if (!supportsFullscreen()) return;
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
      fullscreenRequestedRef.current = true;
    } catch {
      // Mobile browsers like iOS Safari do not support Fullscreen API;
      // proctoring still runs with blur/visibility/copy/paste/watermark guards.
    }
  }, []);

  const triggerViolation = useCallback(
    async (violationType: string, details: string) => {
      if (!armedRef.current || submittingRef.current) return;

      // Immediately hide question content behind blackout shield
      setCurtainOpen(true);

      // Coalesce simultaneous blur + visibilitychange + fullscreenchange bursts
      const now = Date.now();
      if (now - lastStrikeTsRef.current < 1300) {
        return;
      }
      lastStrikeTsRef.current = now;

      const label = VIOLATION_LABELS[violationType] || details || 'Proctoring rule violation detected.';
      setLastViolation({ type: violationType, message: label });

      const token = getStudentSessionToken();
      if (!token) return;

      try {
        const res = await apiRecordViolation(token, levelNumber, violationType, details);
        if (res.status === 'ok') {
          setStrikes(res.violation_count);
          if (res.max_violations > 0) setMaxStrikes(res.max_violations);
          if (res.is_disqualified) {
            if (document.fullscreenElement) {
              document.exitFullscreen().catch(() => {});
            }
            navigate('/disqualified', {
              replace: true,
              state: {
                reason: res.disqualification_reason,
                violations: res.violation_count,
              },
            });
          }
        }
      } catch {
        // Keep curtain open even if network blips
      }
    },
    [levelNumber, navigate]
  );

  // Core proctoring listeners (active while armed)
  useEffect(() => {
    if (!proctoringArmed) return;

    baselineWidthRef.current = window.innerWidth;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        void triggerViolation(
          'TAB_OR_APP_SWITCH',
          `Document hidden during Level ${levelNumber} (tab switch, home button, or app switch).`
        );
      }
    };

    const handleWindowBlur = () => {
      // Fires immediately on Gemini overlay, Google Lens, Circle to Search,
      // Windows Snipping Tool (Win+Shift+S), macOS screenshot bar, Alt+Tab, or Chrome AI sidebar.
      setCurtainOpen(true);
      void triggerViolation(
        'AI_OVERLAY_OR_BLUR',
        `Window lost focus during Level ${levelNumber} (possible AI overlay, Google Lens, Snipping Tool, or app switch).`
      );
    };

    const handleFullscreenChange = () => {
      if (fullscreenRequestedRef.current && !document.fullscreenElement && !submittingRef.current) {
        void triggerViolation(
          'FULLSCREEN_EXIT',
          `Student exited mandatory fullscreen mode on Level ${levelNumber}.`
        );
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      // Blocks right-click "Search image with Google Lens" & mobile long-press menu
      e.preventDefault();
    };

    const handleCopyOrCut = (e: ClipboardEvent) => {
      e.preventDefault();
    };

    const handlePaste = (e: ClipboardEvent) => {
      e.preventDefault();
      void triggerViolation(
        'PASTE_ATTEMPT',
        `Blocked paste attempt on Level ${levelNumber}.`
      );
    };

    const handleDragStart = (e: DragEvent) => {
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      // Screenshot keys: PrintScreen, Win+Shift+S, Cmd+Shift+3/4/5
      const isPrintScreen = e.key === 'PrintScreen' || e.code === 'PrintScreen';
      const isSnipOrMacShot =
        e.metaKey && e.shiftKey && (key === 's' || key === '3' || key === '4' || key === '5');
      const isPrintPage = ctrlOrMeta && (key === 'p' || key === 's');

      if (isPrintScreen || isSnipOrMacShot || isPrintPage) {
        e.preventDefault();
        e.stopPropagation();
        setCurtainOpen(true);
        navigator.clipboard?.writeText('CodeRush Anti-Cheat: Screenshots are disabled.').catch(() => {});
        void triggerViolation(
          'SCREENSHOT_ATTEMPT',
          `Blocked screenshot/print shortcut (${e.key}) on Level ${levelNumber}.`
        );
        return;
      }

      // DevTools & View Source shortcuts
      const isDevToolsKey =
        e.key === 'F12' ||
        (ctrlOrMeta && e.shiftKey && (key === 'i' || key === 'j' || key === 'c')) ||
        (ctrlOrMeta && key === 'u');

      if (isDevToolsKey) {
        e.preventDefault();
        e.stopPropagation();
        void triggerViolation(
          'DEVTOOLS_DETECTED',
          `Blocked DevTools / View Source shortcut (${e.key}) on Level ${levelNumber}.`
        );
        return;
      }

      // Block Ctrl/Cmd + C, X, V, A (outside input for A)
      if (ctrlOrMeta && (key === 'c' || key === 'x')) {
        e.preventDefault();
      } else if (ctrlOrMeta && key === 'v') {
        e.preventDefault();
        void triggerViolation(
          'PASTE_ATTEMPT',
          `Blocked keyboard paste shortcut on Level ${levelNumber}.`
        );
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen' || e.code === 'PrintScreen') {
        setCurtainOpen(true);
        navigator.clipboard?.writeText('CodeRush Anti-Cheat: Screenshots are disabled.').catch(() => {});
        void triggerViolation(
          'SCREENSHOT_ATTEMPT',
          `PrintScreen key released on Level ${levelNumber}.`
        );
      }
    };

    const handleResize = () => {
      // Detect split-screen / multi-window shrinking width drastically
      const widthDrop = baselineWidthRef.current - window.innerWidth;
      if (baselineWidthRef.current > 420 && widthDrop > baselineWidthRef.current * 0.28) {
        void triggerViolation(
          'SPLIT_SCREEN_DETECTED',
          `Viewport width shrank suddenly from ${baselineWidthRef.current}px to ${window.innerWidth}px (possible split-screen or AI side panel).`
        );
      }
    };

    // Periodic docked DevTools check on desktop
    const devToolsInterval = window.setInterval(() => {
      if (window.innerWidth >= 768) {
        const widthDiff = window.outerWidth - window.innerWidth;
        const heightDiff = window.outerHeight - window.innerHeight;
        if (widthDiff > 220 || heightDiff > 240) {
          void triggerViolation(
            'DEVTOOLS_DETECTED',
            `Docked browser DevTools or AI side-panel detected (delta ${widthDiff}x${heightDiff}).`
          );
        }
      }
    }, 2200);

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('cut', handleCopyOrCut);
    document.addEventListener('paste', handlePaste);
    document.addEventListener('dragstart', handleDragStart);
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);
    window.addEventListener('resize', handleResize);

    return () => {
      window.clearInterval(devToolsInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopyOrCut);
      document.removeEventListener('cut', handleCopyOrCut);
      document.removeEventListener('paste', handlePaste);
      document.removeEventListener('dragstart', handleDragStart);
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [proctoringArmed, levelNumber, triggerViolation]);

  const handleEnterProctoredMode = async () => {
    await requestFullscreenSafe();
    baselineWidthRef.current = window.innerWidth;
    setProctoringArmed(true);
    setCurtainOpen(false);
  };

  const handleResumeAfterWarning = async () => {
    await requestFullscreenSafe();
    setCurtainOpen(false);
  };

  const watermarkText = `${student.name.toUpperCase()} • #${student.roll_number} • ${student.batch}`;
  const statusTone = strikes >= 2 ? 'danger' : strikes === 1 ? 'warn' : '';

  return (
    <div className="ac-protected-zone">
      {/* Forensic Dynamic Watermark Overlay */}
      {proctoringArmed && !curtainOpen && (
        <div className="ac-watermark-layer" aria-hidden="true">
          {Array.from({ length: 15 }, (_, i) => (
            <span key={i} className="ac-watermark-item">
              {watermarkText}
            </span>
          ))}
        </div>
      )}

      {/* Live Anti-Cheat Proctoring Bar */}
      {proctoringArmed && (
        <div className={`ac-status-bar ${statusTone}`}>
          <div className="d-flex align-items-center gap-2 text-light">
            <i
              className={`bi ${
                strikes === 0 ? 'bi-shield-lock-fill text-success' : 'bi-shield-exclamation text-warning'
              }`}
            />
            <span>
              PROCTORING ACTIVE &bull; SCREENSHOT, COPY/PASTE, AI OVERLAY &amp; TAB-SWITCH MONITORED
            </span>
          </div>
          <div className="d-flex align-items-center gap-2">
            <span
              className={`badge ${
                strikes === 0
                  ? 'bg-success bg-opacity-20 text-success'
                  : strikes === 1
                    ? 'bg-warning text-dark'
                    : 'bg-danger text-white'
              }`}
            >
              STRIKES: {strikes} / {maxStrikes}
            </span>
            {supportsFullscreen() && !document.fullscreenElement && (
              <button
                type="button"
                className="btn btn-sm btn-outline-info py-0 px-2"
                style={{ fontSize: '0.72rem' }}
                onClick={() => void requestFullscreenSafe()}
              >
                <i className="bi bi-arrows-fullscreen me-1" />
                Fullscreen
              </button>
            )}
          </div>
        </div>
      )}

      {/* Protected Quiz Content (instant blur/blackout whenever curtain or gate is open) */}
      <div className={!proctoringArmed || curtainOpen ? 'ac-blurred-content' : ''}>{children}</div>

      {/* Pre-Level Proctoring Lock Gate */}
      {!proctoringArmed && (
        <div className="ac-curtain-overlay">
          <div className="ac-gate-card animate-fade-up">
            <div className="text-center mb-4">
              <div className="hero-badge mb-3">
                <i className="bi bi-shield-lock-fill" />
                <span>ANTI-CHEAT PROCTORED ARENA</span>
              </div>
              <h3 className="font-display fw-bold text-white mb-2">
                Level {levelNumber} Integrity Check
              </h3>
              <p className="text-secondary small mb-0">
                CodeRush monitors focus, overlays, and screen actions across laptops &amp; mobile devices.
              </p>
            </div>

            <div
              className="p-3 rounded-4 mb-4 small"
              style={{
                background: 'rgba(2, 6, 20, 0.85)',
                border: '1px solid rgba(244, 63, 94, 0.35)',
              }}
            >
              <ul className="mb-0 ps-3 text-light-emphasis d-grid gap-2">
                <li>
                  <strong className="text-danger">No AI / App Switching:</strong> Opening{' '}
                  <strong>Gemini, Google Lens, Circle to Search, ChatGPT</strong>, split-screen, or
                  switching tabs immediately blacks out the screen and adds a strike.
                </li>
                <li>
                  <strong className="text-warning">No Screenshots / Copy-Paste:</strong> Screenshot
                  shortcuts, Print/PDF, right-click/long-press menus, DevTools, and copy/paste are
                  blocked and logged.
                </li>
                <li>
                  <strong className="text-info">Forensic Watermark:</strong> Your Name &amp; Roll
                  Number (<code>#{student.roll_number}</code>) are watermarked across the arena.
                </li>
                <li>
                  <strong className="text-danger">{maxStrikes} Strikes = Permanent Disqualification:</strong>{' '}
                  All violations are recorded live on the SOURCE Admin Dashboard.
                </li>
              </ul>
            </div>

            {strikes > 0 && (
              <div className="alert alert-warning border-warning border-opacity-50 bg-warning bg-opacity-10 text-warning small text-center mb-3 font-mono">
                Current Strikes Recorded: <strong>{strikes} / {maxStrikes}</strong>
              </div>
            )}

            <button
              type="button"
              className="btn btn-cyber w-100 py-3"
              onClick={() => void handleEnterProctoredMode()}
            >
              <i className="bi bi-shield-check me-2" />
              Activate Proctored Mode &amp; Start Level {levelNumber}
            </button>
          </div>
        </div>
      )}

      {/* Instant Blackout Violation Warning Overlay */}
      {proctoringArmed && curtainOpen && (
        <div className="ac-curtain-overlay" role="alertdialog" aria-modal="true">
          <div className="ac-alert-card animate-fade-up">
            <i
              className="bi bi-shield-fill-exclamation text-danger mb-3 d-inline-block"
              style={{ fontSize: '3.6rem', filter: 'drop-shadow(0 0 22px rgba(244,63,94,0.65))' }}
            />

            <div className="badge bg-danger px-3 py-2 font-mono mb-3">
              ANTI-CHEAT STRIKE {strikes} OF {maxStrikes}
            </div>

            <h3 className="font-display fw-bold text-white mb-2">
              {strikes >= maxStrikes - 1
                ? 'FINAL WARNING — SCREEN PROTECTED'
                : 'PROCTORING VIOLATION DETECTED'}
            </h3>

            <p className="text-light-emphasis small mb-3">
              {lastViolation?.message ||
                'Suspicious focus loss, overlay, or restricted action detected. Quiz content was automatically hidden.'}
            </p>

            <div
              className="p-3 rounded-3 mb-4 font-mono small text-warning"
              style={{
                background: 'rgba(245, 158, 11, 0.08)',
                border: '1px solid rgba(245, 158, 11, 0.35)',
              }}
            >
              {strikes >= maxStrikes - 1
                ? '1 MORE VIOLATION WILL IMMEDIATELY DISQUALIFY YOU FROM CODERUSH.'
                : `Remaining warnings before automatic disqualification: ${Math.max(
                    0,
                    maxStrikes - strikes
                  )}`}
            </div>

            <button
              type="button"
              className="btn btn-cyber w-100 py-3"
              onClick={() => void handleResumeAfterWarning()}
            >
              <i className="bi bi-arrow-return-left me-2" />
              Return to Proctored Arena
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
