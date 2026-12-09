import { useEffect, useRef, useState } from 'react';

interface CodingIntroSplashProps {
  visible: boolean;
  onComplete: () => void;
}

const BOOT_LINES = [
  { delay: 80, prefix: '$', text: ' gcc -O3 coderush_arena.c -o coderush', tone: 'text-info' },
  { delay: 360, prefix: '[OK]', text: ' Compiling 5 Progressive C Stages...', tone: 'text-success' },
  { delay: 680, prefix: '[OK]', text: ' Linking 30 Challenges • SOURCE x Santhigiri', tone: 'text-success' },
  { delay: 1000, prefix: '$', text: ' ./coderush --ignite-arena', tone: 'text-warning' },
];

const TARGET_TITLE = 'CODERUSH';
const SCRAMBLE_CHARS = '01<>/{}[]*&#$%C+';

export function CodingIntroSplash({ visible, onComplete }: CodingIntroSplashProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const completedRef = useRef(false);
  const [phase, setPhase] = useState<'boot' | 'reveal' | 'exit'>('boot');
  const [shownLines, setShownLines] = useState(0);
  const [progress, setProgress] = useState(8);
  const [decodedTitle, setDecodedTitle] = useState('01<>{}/*');

  const finishOnce = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  };

  // Lock body scroll while splash is active
  useEffect(() => {
    if (!visible) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [visible]);

  // Code rain background canvas
  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();

    const tokens = ['#', '0', '1', '{', '}', ';', '*', '&', 'C', '>', '<', '/', 'x', '%'];
    const fontSize = 15;
    let columns = Math.ceil(canvas.width / fontSize);
    let drops = Array.from({ length: columns }, () => Math.random() * -30);

    const handleResize = () => {
      resize();
      columns = Math.ceil(canvas.width / fontSize);
      drops = Array.from({ length: columns }, () => Math.random() * -20);
    };
    window.addEventListener('resize', handleResize);

    let animId = 0;
    let tick = 0;
    const draw = () => {
      tick++;
      if (tick % 2 === 0) {
        ctx.fillStyle = 'rgba(3, 5, 13, 0.16)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;

        for (let i = 0; i < drops.length; i++) {
          const text = tokens[Math.floor(Math.random() * tokens.length)];
          const x = i * fontSize;
          const y = drops[i] * fontSize;
          ctx.fillStyle =
            i % 5 === 0 ? '#a78bfa' : i % 3 === 0 ? '#10b981' : '#00f0ff';
          ctx.fillText(text, x, y);

          if (y > canvas.height && Math.random() > 0.965) {
            drops[i] = 0;
          }
          drops[i] += 0.9;
        }
      }
      animId = window.requestAnimationFrame(draw);
    };

    animId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [visible]);

  // Sequence timeline + title scramble decode
  useEffect(() => {
    if (!visible) return;

    completedRef.current = false;
    setPhase('boot');
    setShownLines(0);
    setProgress(10);

    const timers: number[] = [];

    BOOT_LINES.forEach((line, idx) => {
      timers.push(
        window.setTimeout(() => {
          setShownLines(idx + 1);
          setProgress(Math.min(100, 26 + (idx + 1) * 19));
        }, line.delay)
      );
    });

    // Switch to festival reveal
    timers.push(
      window.setTimeout(() => {
        setProgress(100);
        setPhase('reveal');
      }, 1480)
    );

    // Scramble decode into CODERUSH
    let scrambleInterval: number | undefined;
    timers.push(
      window.setTimeout(() => {
        let iter = 0;
        scrambleInterval = window.setInterval(() => {
          setDecodedTitle(
            TARGET_TITLE.split('')
              .map((char, idx) => {
                if (idx < iter) return char;
                return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
              })
              .join('')
          );
          iter += 0.45;
          if (iter >= TARGET_TITLE.length + 1) {
            setDecodedTitle(TARGET_TITLE);
            if (scrambleInterval !== undefined) window.clearInterval(scrambleInterval);
          }
        }, 38);
      }, 1520)
    );

    // Begin smooth exit dissolve
    timers.push(
      window.setTimeout(() => {
        setPhase('exit');
      }, 3150)
    );

    // Unmount and redirect to Home
    timers.push(
      window.setTimeout(() => {
        finishOnce();
      }, 3750)
    );

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      if (scrambleInterval !== undefined) window.clearInterval(scrambleInterval);
    };
  }, [visible, onComplete]);

  if (!visible) return null;

  return (
    <div className={`cr-intro-overlay ${phase === 'exit' ? 'exiting' : ''}`} role="dialog" aria-label="CodeRush intro animation">
      <canvas ref={canvasRef} className="cr-intro-canvas" />
      <div className="cr-intro-scanlines" />
      <div className="cr-intro-glow-orb" />

      {phase === 'boot' ? (
        <div className="cr-intro-terminal">
          <div className="code-window-header">
            <div className="code-dots">
              <span style={{ background: '#ef4444' }} />
              <span style={{ background: '#f59e0b' }} />
              <span style={{ background: '#10b981' }} />
            </div>
            <span className="font-mono text-info">source@santhigiri:~/coderush</span>
            <span className="badge bg-info bg-opacity-10 text-info border border-info border-opacity-25 font-mono">
              GCC 14
            </span>
          </div>

          <div className="cr-intro-terminal-body">
            {BOOT_LINES.slice(0, shownLines).map((line, i) => (
              <div key={i} className="cr-intro-line">
                <span className={`fw-bold ${line.tone}`}>{line.prefix}</span>
                <span>{line.text}</span>
                {i === shownLines - 1 && <span className="cr-cursor" />}
              </div>
            ))}

            <div className="cr-intro-progress-track">
              <div className="cr-intro-progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <div className="d-flex justify-content-between small text-secondary mt-2 font-mono">
              <span>INITIALIZING CODING ARENA</span>
              <span className="text-info">{progress}%</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="cr-intro-reveal">
          <div className="cr-intro-ring" />
          <div className="hero-badge mb-3">
            <i className="bi bi-terminal-fill" />
            <span>&lt; C PROGRAMMING FEST ARENA /&gt;</span>
          </div>
          <div className="cr-intro-brand-title">{decodedTitle}</div>
          <div className="font-mono text-info letter-spacing-1 mt-3 fw-semibold">
            SOURCE &bull; SANTHIGIRI COLLEGE
          </div>
          <div className="small text-secondary font-mono mt-2">
            5 LEVELS &bull; 30 CHALLENGES &bull; COMPILE YOUR VICTORY
          </div>
          <div className="small text-info font-mono mt-4 opacity-75">
            <span className="spinner-border spinner-border-sm me-2" role="status" />
            Entering CodeRush Home...
          </div>
        </div>
      )}
    </div>
  );
}
