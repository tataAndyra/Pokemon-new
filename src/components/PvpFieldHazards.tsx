import React, { useEffect, useRef } from 'react';

interface Props {
  platformWidth: number;
  stealthRock?: boolean;
  spikes?: number;
  toxicSpikes?: number;
  stickyWeb?: boolean;
  layer: 'under' | 'over';
}

function drawRockFacet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const pts = [
    [-0.9, -0.2],
    [-0.4, -0.92],
    [0.55, -0.82],
    [0.95, -0.05],
    [0.65, 0.82],
    [-0.28, 0.92],
    [-0.86, 0.45],
  ];
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px * r, py * r);
    else ctx.lineTo(px * r, py * r);
  });
  ctx.closePath();
  ctx.fillStyle = '#a16207';
  ctx.fill();
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Warm sunlit facet
  ctx.beginPath();
  ctx.moveTo(-0.4 * r, -0.92 * r);
  ctx.lineTo(0.55 * r, -0.82 * r);
  ctx.lineTo(0.24 * r, -0.05 * r);
  ctx.lineTo(-0.55 * r, -0.14 * r);
  ctx.closePath();
  ctx.fillStyle = '#fbbf24';
  ctx.fill();
  ctx.restore();
}

function drawGroundSpike(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  tilt: number,
  toxic: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  // Subtle floor shadow under spike
  ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.45, s * 0.65, s * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sharp faceted caltrop cone
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.25);
  ctx.lineTo(s * 0.62, s * 0.42);
  ctx.lineTo(0, s * 0.56);
  ctx.lineTo(-s * 0.62, s * 0.42);
  ctx.closePath();
  ctx.fillStyle = toxic ? '#7e22ce' : '#94a3b8';
  ctx.fill();
  ctx.strokeStyle = toxic ? '#3b0764' : '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Highlighted left ridge
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.2);
  ctx.lineTo(-s * 0.54, s * 0.38);
  ctx.lineTo(0, s * 0.5);
  ctx.closePath();
  ctx.fillStyle = toxic ? '#c084fc' : '#e2e8f0';
  ctx.fill();

  // Tip accent (poison glow or metallic glint)
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.2);
  ctx.lineTo(s * 0.22, -s * 0.35);
  ctx.lineTo(-s * 0.22, -s * 0.35);
  ctx.closePath();
  ctx.fillStyle = toxic ? '#f0abfc' : '#ffffff';
  ctx.fill();
  ctx.restore();
}

export const PvpFieldHazards: React.FC<Props> = ({
  platformWidth,
  stealthRock = false,
  spikes = 0,
  toxicSpikes = 0,
  stickyWeb = false,
  layer,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hasAny = stealthRock || spikes > 0 || toxicSpikes > 0 || stickyWeb;
  const cw = Math.round(platformWidth * 1.48);
  const ch = Math.round(platformWidth * 0.92);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || cw <= 0 || ch <= 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!hasAny) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const cx = cw * 0.5;
    // Platform ellipse center inside the canvas (canvas sits flush with pedestal bottom)
    const platH = Math.round(platformWidth * 0.34);
    const floorY = ch - platH * 0.53;
    const rx = platformWidth * 0.48;
    const ry = platH * 0.39;

    let rafId = 0;

    const render = (now: number) => {
      const t = reducedMotion ? 0 : now / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      if (layer === 'under') {
        // 1. Sticky Web draped cleanly over the floor surface beneath the Pokémon's feet
        if (stickyWeb) {
          const sway = Math.sin(t * 2.1) * 1.6;
          const webRx = rx * 1.06;
          const webRy = ry * 1.04;
          const spokes = 10;

          ctx.save();
          ctx.lineCap = 'round';
          // Subtle shadow silk beneath
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
          ctx.lineWidth = 2.6;
          for (let i = 0; i < spokes; i++) {
            const a = (i * Math.PI * 2) / spokes;
            ctx.beginPath();
            ctx.moveTo(cx, floorY + 2);
            ctx.lineTo(cx + Math.cos(a) * webRx, floorY + 2 + Math.sin(a) * webRy);
            ctx.stroke();
          }

          // Crisp white silk spokes
          ctx.strokeStyle = 'rgba(248, 250, 252, 0.86)';
          ctx.lineWidth = 1.45;
          for (let i = 0; i < spokes; i++) {
            const a = (i * Math.PI * 2) / spokes;
            ctx.beginPath();
            ctx.moveTo(cx, floorY);
            ctx.quadraticCurveTo(
              cx + Math.cos(a) * webRx * 0.52,
              floorY + Math.sin(a) * webRy * 0.52 + sway * 0.4,
              cx + Math.cos(a) * webRx,
              floorY + Math.sin(a) * webRy
            );
            ctx.stroke();
          }

          // Concentric silk rings with scalloped tension curves
          [0.36, 0.64, 0.92].forEach((ring, rIdx) => {
            ctx.strokeStyle =
              rIdx === 2 ? 'rgba(226, 232, 240, 0.9)' : 'rgba(248, 250, 252, 0.78)';
            ctx.lineWidth = rIdx === 2 ? 1.55 : 1.25;
            ctx.beginPath();
            for (let i = 0; i <= spokes; i++) {
              const a0 = ((i % spokes) * Math.PI * 2) / spokes;
              const a1 = (((i + 1) % spokes) * Math.PI * 2) / spokes;
              const p0x = cx + Math.cos(a0) * webRx * ring;
              const p0y = floorY + Math.sin(a0) * webRy * ring;
              const p1x = cx + Math.cos(a1) * webRx * ring;
              const p1y = floorY + Math.sin(a1) * webRy * ring;
              const midX = (p0x + p1x) * 0.5;
              const midY = (p0y + p1y) * 0.5 + 1.8 + sway * 0.3;
              if (i === 0) ctx.moveTo(p0x, p0y);
              if (i < spokes) ctx.quadraticCurveTo(midX, midY, p1x, p1y);
            }
            ctx.stroke();
          });

          // Tiny dewdrop glints on outer silk junctions
          for (let i = 0; i < spokes; i += 2) {
            const a = (i * Math.PI * 2) / spokes;
            const dx = cx + Math.cos(a) * webRx * 0.64;
            const dy = floorY + Math.sin(a) * webRy * 0.64;
            const pulse = 0.55 + Math.sin(t * 3 + i) * 0.35;
            ctx.fillStyle = `rgba(186, 230, 253, ${pulse})`;
            ctx.beginPath();
            ctx.arc(dx, dy, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // 2. Back-arc Stealth Rocks (behind sprite)
        if (stealthRock) {
          for (let i = 0; i < 6; i++) {
            const ang = (i * Math.PI * 2) / 6 + t * 0.55;
            if (Math.sin(ang) >= 0) continue; // front arc renders on 'over' layer
            const sx = cx + Math.cos(ang) * (rx * 1.18);
            const sy = floorY - ch * 0.24 + Math.sin(ang) * (ry * 0.9) + Math.sin(t * 2.6 + i) * 3;
            drawRockFacet(ctx, sx, sy, Math.max(4.5, platformWidth * 0.042), ang * 0.6 + i);
          }
        }
      } else {
        // 'over' layer: Front-arc Stealth Rocks + Spikes + Toxic Spikes around pedestal edge
        if (stealthRock) {
          for (let i = 0; i < 6; i++) {
            const ang = (i * Math.PI * 2) / 6 + t * 0.55;
            if (Math.sin(ang) < 0) continue;
            const sx = cx + Math.cos(ang) * (rx * 1.18);
            const sy = floorY - ch * 0.16 + Math.sin(ang) * (ry * 0.9) + Math.sin(t * 2.6 + i) * 3;
            drawRockFacet(ctx, sx, sy, Math.max(5.2, platformWidth * 0.048), ang * 0.6 + i);
          }
        }

        if (spikes > 0) {
          const count = spikes >= 3 ? 11 : spikes === 2 ? 8 : 5;
          const sSize = Math.max(4.5, platformWidth * 0.044);
          for (let i = 0; i < count; i++) {
            const frac = i / Math.max(1, count - 1);
            const ang = 0.14 * Math.PI + frac * 0.72 * Math.PI;
            const ringScale = i % 2 === 0 ? 0.95 : 0.78;
            const sx = cx + Math.cos(ang) * rx * ringScale;
            const sy = floorY + Math.sin(ang) * ry * ringScale;
            const tilt = (frac - 0.5) * 0.35;
            drawGroundSpike(ctx, sx, sy, sSize, tilt, false);
          }
        }

        if (toxicSpikes > 0) {
          const count = toxicSpikes >= 2 ? 8 : 5;
          const sSize = Math.max(4.8, platformWidth * 0.046);
          for (let i = 0; i < count; i++) {
            const frac = i / Math.max(1, count - 1);
            const ang = 0.08 * Math.PI + frac * 0.84 * Math.PI;
            const ringScale = i % 2 === 0 ? 1.04 : 0.86;
            const sx = cx + Math.cos(ang) * rx * ringScale;
            const sy = floorY + Math.sin(ang) * ry * ringScale;
            drawGroundSpike(ctx, sx, sy, sSize, (frac - 0.5) * 0.3, true);

            // Subtle rising purple toxin bubble
            const bPhase = (t * 0.9 + i * 0.37) % 1;
            const bx = sx + Math.sin(bPhase * Math.PI * 2 + i) * 2.5;
            const by = sy - sSize * 1.1 - bPhase * 11;
            const ba = Math.sin(bPhase * Math.PI) * 0.8;
            ctx.save();
            ctx.globalAlpha = ba;
            ctx.fillStyle = '#e879f9';
            ctx.strokeStyle = '#581c87';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(bx, by, 2.3 * (1 - bPhase * 0.35), 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      if (!reducedMotion && hasAny) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [cw, ch, platformWidth, stealthRock, spikes, toxicSpikes, stickyWeb, layer, hasAny]);

  if (!hasAny) return null;

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: `${cw}px`,
        height: `${ch}px`,
        left: '50%',
        bottom: '0px',
        transform: 'translateX(-50%)',
        zIndex: layer === 'under' ? 1 : 3,
      }}
      className="absolute pointer-events-none select-none"
      aria-hidden="true"
    />
  );
};
