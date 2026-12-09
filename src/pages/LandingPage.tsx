import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CCodeBlock } from '../components/CCodeBlock';

const HERO_SNIPPET = `#include <stdio.h>

int main(void) {
    const char *event = "CodeRush";
    int levels = 5, marks = 30;

    printf("Welcome to %s!\\n", event);
    printf("Clear %d levels -> %d marks\\n", levels, marks);
    return 0; // Compile your victory
}`;

const TAGLINES = [
  'Compile. Predict. Conquer.',
  '5 Levels. 30 Challenges. Pure C Logic.',
  'Where Logic Meets Festival Energy.',
];

const ARENA_STAGES = [
  {
    num: '01',
    title: 'C Fundamentals',
    format: '9 MCQs',
    desc: 'Flowchart symbols, linkers, errors, tokens, identifiers, operators & I/O basics.',
    icon: 'bi-cpu-fill',
    accent: '#00f0ff',
  },
  {
    num: '02',
    title: 'Code Tracing & Arrays',
    format: '8 MCQs',
    desc: 'Predict outputs of C snippets covering bitwise ops, switch fall-through, loops & 2D arrays.',
    icon: 'bi-code-square',
    accent: '#3b82f6',
  },
  {
    num: '03',
    title: 'Flowchart Tracing Arena',
    format: '8 Diagrams',
    desc: 'HackerRank-style visual flowchart challenges — trace loops, branching & Euclidean GCD.',
    icon: 'bi-diagram-3-fill',
    accent: '#8b5cf6',
  },
  {
    num: '04',
    title: 'Logic & Output Prediction',
    format: '3 Scenarios',
    desc: 'Real-world C debugging scenarios requiring exact single-word or storage-class answers.',
    icon: 'bi-terminal-dash',
    accent: '#ec4899',
  },
  {
    num: '05',
    title: 'C Coding Finale',
    format: '2 Programs',
    desc: 'HackerRank split-pane IDE — write recursive GCD & pointer palindrome C solutions.',
    icon: 'bi-trophy-fill',
    accent: '#f59e0b',
  },
];

const TICKER_ITEMS = [
  { icon: 'bi-lightning-charge-fill', label: 'CODERUSH C ARENA' },
  { icon: 'bi-layers-fill', label: '5 PROGRESSIVE LEVELS' },
  { icon: 'bi-code-slash', label: '30 CHALLENGES • 30 MARKS' },
  { icon: 'bi-stars', label: 'ORGANIZED BY SOURCE' },
  { icon: 'bi-mortarboard-fill', label: 'SANTHIGIRI COLLEGE' },
  { icon: 'bi-terminal-fill', label: 'GCC CODING FINALE' },
];

export function LandingPage() {
  const [taglineIdx, setTaglineIdx] = useState(0);

  useEffect(() => {
    document.title = 'CodeRush | C Programming Coding Challenge';
    const id = window.setInterval(() => {
      setTaglineIdx((prev) => (prev + 1) % TAGLINES.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="animate-fade-up">
      {/* HERO STAGE */}
      <section className="py-3 py-lg-5">
        <div className="row align-items-center g-4 g-lg-5">
          {/* Left Hero Copy */}
          <div className="col-lg-6 text-center text-lg-start">
            <div className="hero-badge mb-4">
              <span className="cr-live-dot" />
              <span>SOURCE &bull; C CODING CHAMPIONSHIP</span>
            </div>

            <h1 className="hero-title mb-2">CodeRush</h1>

            <div className="font-mono text-info fw-semibold mb-3" style={{ minHeight: 28 }}>
              <span className="text-secondary me-2">//</span>
              {TAGLINES[taglineIdx]}
              <span className="cr-cursor" />
            </div>

            <p className="lead text-light-emphasis mb-4" style={{ maxWidth: 560 }}>
              Step into Santhigiri&apos;s high-voltage 5-level C programming fest arena. Outsmart
              tricky pointer puzzles, nail exact stdout predictions, and ship clean C code under pressure.
            </p>

            {/* Quick Fest Stat Chips */}
            <div className="d-flex flex-wrap justify-content-center justify-content-lg-start gap-2 mb-4">
              <div className="cr-stat-chip">
                <span className="font-display fw-bold fs-4 text-info">05</span>
                <span className="small text-secondary lh-sm text-start">
                  Progressive<br />Levels
                </span>
              </div>
              <div className="cr-stat-chip">
                <span className="font-display fw-bold fs-4 text-white">30</span>
                <span className="small text-secondary lh-sm text-start">
                  Curated<br />Challenges
                </span>
              </div>
              <div className="cr-stat-chip">
                <span className="font-display fw-bold fs-4" style={{ color: '#f59e0b' }}>
                  30
                </span>
                <span className="small text-secondary lh-sm text-start">
                  Total<br />Marks
                </span>
              </div>
            </div>

            {/* CTAs */}
            <div className="d-flex flex-wrap justify-content-center justify-content-lg-start gap-3">
              <Link to="/register" className="btn btn-cyber btn-lg px-4 px-md-5 py-3">
                <i className="bi bi-lightning-charge-fill me-2" />
                START CHALLENGE
              </Link>
              <a href="#arena-roadmap" className="btn btn-cyber-outline btn-lg px-4 py-3">
                <i className="bi bi-map me-2" />
                5 Stages
              </a>
            </div>
          </div>

          {/* Right Live Terminal Preview */}
          <div className="col-lg-6">
            <div className="code-window" style={{ borderColor: 'rgba(0, 240, 255, 0.42)' }}>
              <div className="code-window-header">
                <div className="code-dots">
                  <span style={{ background: '#ef4444' }} />
                  <span style={{ background: '#f59e0b' }} />
                  <span style={{ background: '#10b981' }} />
                </div>
                <span className="font-mono text-info">coderush_main.c</span>
                <span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 font-mono">
                  <span className="cr-live-dot me-1" />
                  ARENA READY
                </span>
              </div>

              <CCodeBlock code={HERO_SNIPPET} />

              <div
                className="p-3 font-mono small border-top border-secondary border-opacity-25"
                style={{ background: 'rgba(6, 12, 28, 0.96)' }}
              >
                <div className="text-secondary">
                  <span className="text-info">$</span> gcc coderush_main.c -o coderush &amp;&amp; ./coderush
                </div>
                <div className="text-success mt-1">
                  &gt; Welcome to CodeRush!
                </div>
                <div className="text-light">
                  &gt; Clear 5 levels &rarr; 30 marks{' '}
                  <span className="text-warning">[UNLOCK SEQUENTIALLY]</span>
                  <span className="cr-cursor" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FESTIVAL MARQUEE TICKER */}
      <div className="cr-marquee-bar mt-4" aria-hidden="true">
        <div className="cr-marquee-track">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
            <span key={idx} className="cr-marquee-item">
              <i className={`bi ${item.icon}`} />
              <span>{item.label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* 5-STAGE ARENA ROADMAP */}
      <section id="arena-roadmap" className="mb-5">
        <div className="text-center mb-4">
          <div className="font-mono small text-info letter-spacing-1 text-uppercase mb-1">
            &lt; EVENT PROGRESSION /&gt;
          </div>
          <h2 className="font-display fw-bold text-white mb-2">5 Stages to the Trophy</h2>
          <p className="text-secondary small mx-auto mb-0" style={{ maxWidth: 620 }}>
            Every level unlocks only after you complete the previous one. No looking back, no shortcuts &mdash; pure C mastery.
          </p>
        </div>

        <div className="row g-3 g-md-4 justify-content-center">
          {ARENA_STAGES.map((stage) => (
            <div key={stage.num} className="col-sm-6 col-lg-4">
              <div
                className="cr-stage-card"
                style={{ '--stage-accent': stage.accent } as React.CSSProperties}
              >
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="cr-stage-num">L{stage.num}</span>
                  <span
                    className="badge font-mono px-2 py-1"
                    style={{
                      background: `${stage.accent}18`,
                      color: stage.accent,
                      border: `1px solid ${stage.accent}44`,
                    }}
                  >
                    <i className={`bi ${stage.icon} me-1`} />
                    {stage.format}
                  </span>
                </div>
                <h5 className="font-display fw-bold text-white mb-2">{stage.title}</h5>
                <p className="text-secondary small mb-0">{stage.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ORGANIZER SPOTLIGHT BANNER */}
      <section className="pb-2">
        <div className="source-banner mx-auto text-center" style={{ maxWidth: 860 }}>
          <div className="d-inline-flex align-items-center gap-2 text-uppercase small fw-bold text-info letter-spacing-1 mb-2 font-mono">
            <i className="bi bi-stars" />
            <span>OFFICIAL HOSTING BODY</span>
            <i className="bi bi-stars" />
          </div>
          <div className="font-display fs-3 fw-bold text-white mb-1">SOURCE</div>
          <div className="text-light-emphasis mb-3">
            Santhigiri Outreach for Upskilling, Research, Creativity and Exploration
          </div>
          <Link to="/register" className="btn btn-cyber-outline px-4">
            <i className="bi bi-rocket-takeoff-fill me-2" />
            Claim Your Competitor Pass
          </Link>
        </div>
      </section>
    </div>
  );
}
