import { useEffect } from 'react';
import { Link } from 'react-router-dom';

export function LandingPage() {
  useEffect(() => {
    document.title = 'CodeRush | C Programming Coding Challenge';
  }, []);

  return (
    <section className="py-4 py-lg-5 text-center animate-fade-up">
      <div className="row justify-content-center">
        <div className="col-lg-10 col-xl-9">
          <div className="hero-badge mb-4">
            <i className="bi bi-cpu-fill" />
            <span>C PROGRAMMING CODING CHALLENGE</span>
          </div>

          <h1 className="hero-title mb-3">CodeRush</h1>
          <p className="lead text-light-emphasis fs-5 mx-auto mb-4" style={{ maxWidth: 720 }}>
            Enter the ultimate 5-level C programming arena. Test your fundamentals, conquer output predictions,
            and craft C solutions under pressure.
          </p>

          <div className="d-flex justify-content-center gap-3 mb-5">
            <Link to="/register" className="btn btn-cyber btn-lg px-5 py-3">
              <i className="bi bi-lightning-charge-fill me-2" />
              START CHALLENGE
            </Link>
          </div>

          {/* Organizer Section */}
          <div className="source-banner mx-auto mb-5" style={{ maxWidth: 780 }}>
            <div className="text-uppercase small fw-bold text-info letter-spacing-1 mb-1">
              <i className="bi bi-stars me-1" />
              Organized by SOURCE
            </div>
            <div className="font-display fs-5 fw-bold text-white mb-1">SOURCE</div>
            <div className="text-light-emphasis small">
              Santhigiri Outreach for Upskilling, Research, Creativity and Exploration
            </div>
          </div>
        </div>
      </div>

      {/* Event Information Section */}
      <div className="row g-4 mt-1 justify-content-center text-start">
        <div className="col-md-4">
          <div className="cyber-card p-4 h-100">
            <div className="d-flex align-items-center gap-3 mb-3">
              <div className="cr-brand-icon">
                <i className="bi bi-layers-fill" />
              </div>
              <h5 className="font-display mb-0 text-white">5 Progressive Levels</h5>
            </div>
            <p className="text-secondary mb-0 small">
              Unlock each stage sequentially from C fundamentals and pointers to output prediction and C coding.
            </p>
          </div>
        </div>

        <div className="col-md-4">
          <div className="cyber-card p-4 h-100">
            <div className="d-flex align-items-center gap-3 mb-3">
              <div className="cr-brand-icon">
                <i className="bi bi-check2-circle" />
              </div>
              <h5 className="font-display mb-0 text-white">30 Questions &bull; 30 Marks</h5>
            </div>
            <p className="text-secondary mb-0 small">
              25 MCQs across Levels 1&ndash;3, 3 output-prediction challenges in Level 4, and 2 C programs in Level 5.
            </p>
          </div>
        </div>

        <div className="col-md-4">
          <div className="cyber-card p-4 h-100">
            <div className="d-flex align-items-center gap-3 mb-3">
              <div className="cr-brand-icon">
                <i className="bi bi-code-slash" />
              </div>
              <h5 className="font-display mb-0 text-white">C Coding Finale</h5>
            </div>
            <p className="text-secondary mb-0 small">
              Level 5 challenges you to write real C programs evaluated by the organizing team.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
