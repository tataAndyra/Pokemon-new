import React, { useEffect, useRef } from 'react';

interface Props {
  weather?: 'none' | 'sun' | 'rain' | 'sand' | 'hail';
  terrain?: 'none' | 'electric' | 'psychic' | 'grassy' | 'misty';
  width: number;
  height: number;
}

interface SandGrain {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

interface FloatingMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
}

export const PvpWeatherOverlay: React.FC<Props> = ({
  weather = 'none',
  terrain = 'none',
  width,
  height,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width <= 0 || height <= 0) return;
    if (weather === 'none' && terrain === 'none') {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const grains: SandGrain[] = Array.from({ length: 58 }, (_, i) => ({
      x: ((i * 97) % 1000) / 1000 * width,
      y: ((i * 53) % 1000) / 1000 * height,
      vx: 115 + (i % 6) * 28,
      vy: 14 + (i % 4) * 7,
      r: 1.1 + (i % 4) * 0.65,
      alpha: 0.16 + (i % 5) * 0.06,
      phase: i * 0.7,
    }));

    const drops: RainDrop[] = Array.from({ length: 64 }, (_, i) => ({
      x: ((i * 83) % 1000) / 1000 * width,
      y: ((i * 61) % 1000) / 1000 * height,
      len: 14 + (i % 4) * 6,
      speed: 440 + (i % 5) * 65,
      alpha: 0.18 + (i % 4) * 0.06,
    }));

    const motes: FloatingMote[] = Array.from({ length: 28 }, (_, i) => ({
      x: ((i * 113) % 1000) / 1000 * width,
      y: ((i * 79) % 1000) / 1000 * height,
      r: 1.8 + (i % 4) * 0.9,
      vx: 10 + (i % 3) * 6,
      vy: -12 - (i % 4) * 5,
      phase: i * 0.9,
    }));

    let last = performance.now();
    let rafId = 0;

    const render = (now: number) => {
      const dt = reducedMotion ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (weather === 'sand') {
        // Warm atmospheric desert mist
        const mist = ctx.createLinearGradient(0, 0, width, height);
        mist.addColorStop(0, 'rgba(217, 155, 67, 0.14)');
        mist.addColorStop(0.55, 'rgba(180, 120, 48, 0.09)');
        mist.addColorStop(1, 'rgba(120, 76, 28, 0.16)');
        ctx.fillStyle = mist;
        ctx.fillRect(0, 0, width, height);

        // Soft drifting wind streaks
        for (let b = 0; b < 4; b++) {
          const offset = ((t * (70 + b * 18) + b * 240) % (width + 260)) - 260;
          const by = height * (0.24 + b * 0.18) + Math.sin(t * 1.4 + b) * 12;
          const streakGrad = ctx.createLinearGradient(offset, by, offset + 240, by + 26);
          streakGrad.addColorStop(0, 'rgba(253, 224, 155, 0)');
          streakGrad.addColorStop(0.5, 'rgba(253, 215, 140, 0.14)');
          streakGrad.addColorStop(1, 'rgba(253, 224, 155, 0)');
          ctx.strokeStyle = streakGrad;
          ctx.lineWidth = 10 + b * 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(offset, by);
          ctx.quadraticCurveTo(offset + 120, by + 18, offset + 240, by + 26);
          ctx.stroke();
        }

        // Smooth softly-feathered sand particles
        for (const g of grains) {
          g.x = (g.x + g.vx * dt) % (width + 20);
          g.y = (g.y + (g.vy + Math.sin(t * 2.2 + g.phase) * 12) * dt) % (height + 20);
          if (g.y < 0) g.y += height;
          const glow = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.r * 2.4);
          glow.addColorStop(0, `rgba(254, 240, 199, ${g.alpha})`);
          glow.addColorStop(0.6, `rgba(217, 160, 74, ${g.alpha * 0.55})`);
          glow.addColorStop(1, 'rgba(217, 160, 74, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(g.x, g.y, g.r * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (weather === 'hail') {
        const tint = ctx.createLinearGradient(0, 0, 0, height);
        tint.addColorStop(0, 'rgba(170, 205, 240, 0.16)');
        tint.addColorStop(1, 'rgba(120, 160, 210, 0.08)');
        ctx.fillStyle = tint;
        ctx.fillRect(0, 0, width, height);
        ctx.strokeStyle = 'rgba(240, 250, 255, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let i = 0; i < 110; i++) {
          const rx = ((i * 37.7) % 997) / 997;
          const ry = ((i * 91.3) % 997) / 997;
          const y = ((ry * height + t * (520 + rx * 260)) % (height + 40)) - 20;
          const x = ((rx * width - t * 55) % (width + 40) + width + 40) % (width + 40) - 20;
          ctx.moveTo(x, y);
          ctx.lineTo(x - 3, y + 11);
        }
        ctx.stroke();
      } else if (weather === 'rain') {
        const tint = ctx.createLinearGradient(0, 0, 0, height);
        tint.addColorStop(0, 'rgba(15, 45, 92, 0.20)');
        tint.addColorStop(1, 'rgba(14, 30, 66, 0.12)');
        ctx.fillStyle = tint;
        ctx.fillRect(0, 0, width, height);

        ctx.lineCap = 'round';
        for (const d of drops) {
          d.x = (d.x - d.speed * 0.24 * dt + width + 40) % (width + 40);
          d.y = (d.y + d.speed * dt) % (height + 40);
          ctx.strokeStyle = `rgba(186, 230, 253, ${d.alpha})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - d.len * 0.24, d.y + d.len);
          ctx.stroke();
        }
      } else if (weather === 'sun') {
        const sunGlow = ctx.createRadialGradient(width * 0.86, height * 0.08, 12, width * 0.86, height * 0.08, width * 0.72);
        const pulse = 0.22 + Math.sin(t * 1.5) * 0.04;
        sunGlow.addColorStop(0, `rgba(254, 240, 138, ${pulse})`);
        sunGlow.addColorStop(0.45, 'rgba(251, 146, 60, 0.11)');
        sunGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = sunGlow;
        ctx.fillRect(0, 0, width, height);

        for (const m of motes) {
          m.x = (m.x - m.vx * dt + width) % width;
          m.y = (m.y + m.vy * dt + height) % height;
          const a = 0.2 + Math.sin(t * 2 + m.phase) * 0.12;
          const mg = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 2.8);
          mg.addColorStop(0, `rgba(254, 249, 195, ${a})`);
          mg.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r * 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (terrain === 'electric') {
        const floorGrad = ctx.createLinearGradient(0, height * 0.62, 0, height);
        floorGrad.addColorStop(0, 'rgba(250, 204, 21, 0)');
        floorGrad.addColorStop(0.7, `rgba(250, 204, 21, ${0.08 + Math.sin(t * 3) * 0.03})`);
        floorGrad.addColorStop(1, 'rgba(56, 189, 248, 0.14)');
        ctx.fillStyle = floorGrad;
        ctx.fillRect(0, height * 0.62, width, height * 0.38);

        for (let i = 0; i < 12; i++) {
          const sx = ((i * 137 + t * 28) % (width - 60)) + 30;
          const sy = height * (0.7 + ((i * 29) % 24) / 100);
          const sa = 0.25 + Math.max(0, Math.sin(t * 5 + i * 1.3)) * 0.4;
          const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 6);
          sg.addColorStop(0, `rgba(254, 240, 138, ${sa})`);
          sg.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sx, sy, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (terrain === 'psychic') {
        const floorGrad = ctx.createLinearGradient(0, height * 0.56, 0, height);
        floorGrad.addColorStop(0, 'rgba(217, 70, 239, 0)');
        floorGrad.addColorStop(0.65, `rgba(192, 38, 211, ${0.10 + Math.sin(t * 2.1) * 0.03})`);
        floorGrad.addColorStop(1, 'rgba(126, 34, 206, 0.18)');
        ctx.fillStyle = floorGrad;
        ctx.fillRect(0, height * 0.56, width, height * 0.44);

        for (let i = 0; i < 14; i++) {
          const px = ((i * 149 + Math.sin(t * 0.9 + i) * 24) % (width - 50)) + 25;
          const py = height * (0.64 + ((i * 31) % 28) / 100) - ((t * 16 + i * 19) % 34);
          const pa = 0.22 + Math.max(0, Math.sin(t * 2.8 + i * 1.1)) * 0.35;
          ctx.strokeStyle = `rgba(244, 114, 182, ${pa})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(px, py, 4 + (i % 3) * 2.5, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (terrain === 'grassy') {
        const floorGrad = ctx.createLinearGradient(0, height * 0.60, 0, height);
        floorGrad.addColorStop(0, 'rgba(34, 197, 94, 0)');
        floorGrad.addColorStop(0.65, `rgba(34, 197, 94, ${0.09 + Math.sin(t * 1.8) * 0.025})`);
        floorGrad.addColorStop(1, 'rgba(16, 185, 129, 0.17)');
        ctx.fillStyle = floorGrad;
        ctx.fillRect(0, height * 0.60, width, height * 0.40);

        for (let i = 0; i < 16; i++) {
          const gx = ((i * 119 + t * 20) % (width - 40)) + 20;
          const gy = height * (0.68 + ((i * 23) % 24) / 100) - ((t * 18 + i * 15) % 38);
          const ga = 0.25 + Math.max(0, Math.sin(t * 2.6 + i * 0.9)) * 0.35;
          const gg = ctx.createRadialGradient(gx, gy, 0, gx, gy, 7);
          gg.addColorStop(0, `rgba(134, 239, 172, ${ga})`);
          gg.addColorStop(1, 'rgba(34, 197, 94, 0)');
          ctx.fillStyle = gg;
          ctx.beginPath();
          ctx.arc(gx, gy, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (terrain === 'misty') {
        const floorGrad = ctx.createLinearGradient(0, height * 0.58, 0, height);
        floorGrad.addColorStop(0, 'rgba(244, 114, 182, 0)');
        floorGrad.addColorStop(0.6, `rgba(249, 168, 212, ${0.12 + Math.sin(t * 1.5) * 0.03})`);
        floorGrad.addColorStop(1, 'rgba(216, 180, 254, 0.20)');
        ctx.fillStyle = floorGrad;
        ctx.fillRect(0, height * 0.58, width, height * 0.42);

        for (let b = 0; b < 4; b++) {
          const offset = ((t * (26 + b * 7) + b * 220) % (width + 260)) - 260;
          const by = height * (0.70 + b * 0.06) + Math.sin(t * 1.2 + b) * 6;
          const mistGrad = ctx.createLinearGradient(offset, by, offset + 220, by);
          mistGrad.addColorStop(0, 'rgba(251, 207, 232, 0)');
          mistGrad.addColorStop(0.5, 'rgba(251, 207, 232, 0.16)');
          mistGrad.addColorStop(1, 'rgba(251, 207, 232, 0)');
          ctx.strokeStyle = mistGrad;
          ctx.lineWidth = 14 + b * 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(offset, by);
          ctx.lineTo(offset + 220, by);
          ctx.stroke();
        }
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [weather, terrain, width, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: `${width}px`, height: `${height}px` }}
      className="absolute inset-0 z-[15] pointer-events-none"
    />
  );
};
