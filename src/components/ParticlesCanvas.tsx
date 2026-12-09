import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  color: string;
}

interface FloatingToken {
  x: number;
  y: number;
  vy: number;
  text: string;
  opacity: number;
  size: number;
  color: string;
}

const CODE_GLYPHS = ['{ }', 'int*', '#include', 'printf()', '&&', '->', 'return 0;', '0xFF', '[]', 'for(;;)'];

export function ParticlesCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let particles: Particle[] = [];
    let glyphs: FloatingToken[] = [];
    let animId = 0;
    const mouse = { x: -9999, y: -9999 };

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    const createScene = () => {
      particles = [];
      const count = Math.min(58, Math.floor(window.innerWidth / 26));
      const colors = [
        'rgba(0, 240, 255, 0.58)',
        'rgba(139, 92, 246, 0.52)',
        'rgba(16, 185, 129, 0.45)',
        'rgba(236, 72, 153, 0.42)',
      ];
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          r: Math.random() * 2.2 + 0.9,
          vx: (Math.random() - 0.5) * 0.42,
          vy: (Math.random() - 0.5) * 0.42,
          color: colors[i % colors.length],
        });
      }

      glyphs = [];
      const glyphCount = Math.min(14, Math.max(6, Math.floor(window.innerWidth / 120)));
      for (let i = 0; i < glyphCount; i++) {
        glyphs.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vy: -(Math.random() * 0.25 + 0.12),
          text: CODE_GLYPHS[i % CODE_GLYPHS.length],
          opacity: Math.random() * 0.08 + 0.04,
          size: Math.random() * 4 + 11,
          color: i % 2 === 0 ? '#00f0ff' : '#a78bfa',
        });
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Subtle drifting C syntax glyphs
      for (const g of glyphs) {
        g.y += g.vy;
        if (g.y < -30) {
          g.y = canvas.height + 24;
          g.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.globalAlpha = g.opacity;
        ctx.font = `600 ${g.size}px "JetBrains Mono", monospace`;
        ctx.fillStyle = g.color;
        ctx.fillText(g.text, g.x, g.y);
        ctx.restore();
      }

      // Connected constellation nodes
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        // Gentle mouse halo repulsion
        const mdx = p.x - mouse.x;
        const mdy = p.y - mouse.y;
        const mdist = Math.sqrt(mdx * mdx + mdy * mdy);
        if (mdist > 0 && mdist < 110) {
          p.x += (mdx / mdist) * 0.55;
          p.y += (mdy / mdist) * 0.55;
        }

        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 130) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(0, 240, 255, ${0.13 * (1 - dist / 130)})`;
            ctx.lineWidth = 0.75;
            ctx.stroke();
          }
        }
      }

      animId = window.requestAnimationFrame(draw);
    };

    const handleResize = () => {
      resize();
      createScene();
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    const handleMouseLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };

    resize();
    createScene();
    draw();
    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  return <canvas id="particles-canvas" ref={canvasRef} />;
}
