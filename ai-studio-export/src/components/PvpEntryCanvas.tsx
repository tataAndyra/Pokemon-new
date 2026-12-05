import React, { useEffect, useRef } from 'react';
import { drawPokeballCanvas } from './TrainerThrowCanvas';

export interface ActiveEntryThrow {
  id: number;
  side: 'me' | 'opp';
  mode: 'opening' | 'switch';
}

interface Props {
  activeThrow: ActiveEntryThrow | null;
  width: number;
  height: number;
  myAnchor: { x: number; y: number };
  oppAnchor: { x: number; y: number };
  ballId?: string;
}

interface ThrowInstance {
  id: number;
  side: 'me' | 'opp';
  mode: 'opening' | 'switch';
  startTime: number;
  totalMs: number;
  impactMs: number;
  trail: Array<{ x: number; y: number; alpha: number; r: number }>;
  burstSparks: Array<{ ang: number; spd: number; r: number; gold: boolean }>;
}

export const PvpEntryCanvas: React.FC<Props> = ({
  activeThrow,
  width,
  height,
  myAnchor,
  oppAnchor,
  ballId = 'pokeball',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const myAnchorRef = useRef(myAnchor);
  const oppAnchorRef = useRef(oppAnchor);
  const sizeRef = useRef({ width, height });
  const ballIdRef = useRef(ballId);
  const activeThrowsRef = useRef<ThrowInstance[]>([]);
  const seenIdsRef = useRef<Set<number>>(new Set());
  const rafIdRef = useRef<number>(0);

  myAnchorRef.current = myAnchor;
  oppAnchorRef.current = oppAnchor;
  sizeRef.current = { width, height };
  ballIdRef.current = ballId;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width <= 0 || height <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }, [width, height]);

  useEffect(() => {
    if (!activeThrow) return;
    if (seenIdsRef.current.has(activeThrow.id)) return;
    seenIdsRef.current.add(activeThrow.id);

    const isOpening = activeThrow.mode === 'opening';
    const totalMs = isOpening ? 660 : 650;
    const impactMs = isOpening ? 410 : 420;

    activeThrowsRef.current.push({
      id: activeThrow.id,
      side: activeThrow.side,
      mode: activeThrow.mode,
      startTime: performance.now(),
      totalMs,
      impactMs,
      trail: [],
      burstSparks: Array.from({ length: 18 }, (_, i) => {
        const ang = (Math.PI * 2 * i) / 18 + (i % 3) * 0.12;
        const spd = 28 + (i % 4) * 14;
        return { ang, spd, r: 2.5 + (i % 3) * 1.1, gold: i % 2 === 0 };
      }),
    });

    if (rafIdRef.current) return;

    const renderFrame = (now: number) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const { width: w, height: h } = sizeRef.current;
      if (!canvas || !ctx || w <= 0 || h <= 0) {
        rafIdRef.current = 0;
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const scale = Math.max(0.75, Math.min(1.18, h / 350));
      const remaining: ThrowInstance[] = [];

      for (const item of activeThrowsRef.current) {
        const elapsed = now - item.startTime;
        if (elapsed >= item.totalMs) continue;
        remaining.push(item);

        const isMe = item.side === 'me';
        const isOpen = item.mode === 'opening';
        const target = isMe ? myAnchorRef.current : oppAnchorRef.current;

        // Mid-battle switch: brief recall energy implosion at the platform before new Pokéball arrives
        const recallEnd = isOpen ? 0 : 165;
        if (!isOpen && elapsed < recallEnd) {
          const rp = elapsed / recallEnd;
          const beamAlpha = Math.sin(rp * Math.PI) * 0.78;
          const r = Math.max(6, 44 * (1 - rp * 0.6));
          ctx.save();
          ctx.globalAlpha = beamAlpha;
          const grad = ctx.createRadialGradient(target.x, target.y, 2, target.x, target.y, r);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.55, 'rgba(248, 113, 113, 0.75)');
          grad.addColorStop(1, 'rgba(248, 113, 113, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(target.x, target.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        const flightStart = isOpen ? 0 : 130;
        if (elapsed >= flightStart && elapsed <= item.impactMs) {
          const startX = isMe ? Math.max(24, w * 0.04) : Math.min(w - 24, w * 0.96);
          const startY = isMe ? h * 0.84 : h * 0.16;
          const t = (elapsed - flightStart) / Math.max(1, item.impactMs - flightStart);
          const ease = 1 - Math.pow(1 - t, 1.45);
          const arcPeak = Math.min(84, h * 0.23);
          const bx = startX + (target.x - startX) * ease;
          const by = startY + (target.y - startY) * ease - Math.sin(ease * Math.PI) * arcPeak;
          const radius = Math.max(8.5, (isMe ? 12.2 : 10.6) * scale * (1 - ease * 0.08));

          item.trail.push({ x: bx, y: by, alpha: 0.62, r: radius * 0.36 });
          for (let i = item.trail.length - 1; i >= 0; i--) {
            const p = item.trail[i];
            p.alpha -= 0.065;
            p.r *= 0.94;
            if (p.alpha <= 0.02) {
              item.trail.splice(i, 1);
              continue;
            }
            ctx.fillStyle = isMe ? `rgba(56, 189, 248, ${p.alpha})` : `rgba(251, 113, 133, ${p.alpha})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
          }

          drawPokeballCanvas(ctx, bx, by, radius, ease * Math.PI * 4.2, ballIdRef.current);
        }

        // Smooth release burst when the Pokéball lands and opens
        if (elapsed >= item.impactMs) {
          const bp = Math.min(1, (elapsed - item.impactMs) / Math.max(1, item.totalMs - item.impactMs));
          const fade = 1 - bp;
          const flashR = 16 + Math.sin(bp * Math.PI * 0.78) * 58;
          const grad = ctx.createRadialGradient(target.x, target.y, 2, target.x, target.y, flashR);
          grad.addColorStop(0, `rgba(255, 255, 255, ${0.88 * fade})`);
          grad.addColorStop(0.45, isMe ? `rgba(125, 211, 252, ${0.58 * fade})` : `rgba(253, 224, 71, ${0.58 * fade})`);
          grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(target.x, target.y, flashR, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = `rgba(255, 255, 255, ${0.72 * fade})`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(target.x, target.y, 12 + bp * 46, 0, Math.PI * 2);
          ctx.stroke();

          for (const sp of item.burstSparks) {
            const dist = sp.spd * (1 - Math.pow(1 - bp, 2));
            const sx = target.x + Math.cos(sp.ang) * dist;
            const sy = target.y + Math.sin(sp.ang) * dist;
            ctx.fillStyle = sp.gold ? `rgba(253, 224, 71, ${0.9 * fade})` : `rgba(255, 255, 255, ${0.9 * fade})`;
            ctx.beginPath();
            ctx.arc(sx, sy, sp.r * (1 - bp * 0.45), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      activeThrowsRef.current = remaining;
      if (remaining.length > 0) {
        rafIdRef.current = requestAnimationFrame(renderFrame);
      } else {
        rafIdRef.current = 0;
        ctx.clearRect(0, 0, w, h);
      }
    };

    rafIdRef.current = requestAnimationFrame(renderFrame);
  }, [activeThrow]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
      activeThrowsRef.current = [];
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: `${width}px`, height: `${height}px` }}
      className="absolute inset-0 z-25 pointer-events-none"
      aria-hidden="true"
    />
  );
};
