import React, { useEffect, useRef } from 'react';
import { TrainerCustomization } from '../types/game';

interface Props {
  active: boolean;
  ballId: string;
  stageWidth: number;
  stageHeight: number;
  targetRightFrac: number;
  targetBottomFrac: number;
  customization?: TrainerCustomization;
}

export function drawPokeballCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  angle: number,
  ballId: string
) {
  const topCol =
    ballId === 'masterball'
      ? '#8b5cf6'
      : ballId === 'ultraball'
      ? '#eab308'
      : ballId === 'greatball'
      ? '#3b82f6'
      : '#ef4444';

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Subtle glow aura
  ctx.shadowColor = ballId === 'masterball' ? 'rgba(167, 139, 250, 0.7)' : 'rgba(255, 255, 255, 0.55)';
  ctx.shadowBlur = 10;

  // Lower white shell
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI, false);
  ctx.closePath();
  ctx.fill();

  // Upper colored dome
  ctx.fillStyle = topCol;
  ctx.beginPath();
  ctx.arc(0, 0, radius, Math.PI, Math.PI * 2, false);
  ctx.closePath();
  ctx.fill();

  ctx.shadowBlur = 0;

  // Center band & outline
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(2, radius * 0.16);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-radius, -radius * 0.14, radius * 2, radius * 0.28);

  // Special ball markings
  if (ballId === 'greatball') {
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-radius * 0.58, -radius * 0.62, radius * 0.34, radius * 0.24);
    ctx.fillRect(radius * 0.24, -radius * 0.62, radius * 0.34, radius * 0.24);
  } else if (ballId === 'ultraball') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-radius * 0.56, -radius * 0.72, radius * 0.24, radius * 0.58);
    ctx.fillRect(radius * 0.32, -radius * 0.72, radius * 0.24, radius * 0.58);
  } else if (ballId === 'masterball') {
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.arc(-radius * 0.45, -radius * 0.45, radius * 0.2, 0, Math.PI * 2);
    ctx.arc(radius * 0.45, -radius * 0.45, radius * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center button
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Specular highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.beginPath();
  ctx.ellipse(-radius * 0.35, -radius * 0.42, radius * 0.24, radius * 0.12, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawBattleTrainerWindup(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  scale: number,
  armAngle: number,
  lean: number,
  c: TrainerCustomization
): { handX: number; handY: number } {
  const skin = c.skinColor || '#f5d0a9';
  const hair = c.hairColor || '#1e293b';
  const jacket = c.jacketColor || '#dc2626';
  const pants = c.pantsColor || '#1e3a8a';
  const shoes = c.shoeColor || '#1e293b';
  const hairStyle = c.hairStyle || 'spiky';
  const jacketStyle = c.jacketStyle || 'sport';
  const faceAccessory = c.faceAccessory || 'none';
  const hatStyle = c.hatStyle || 'classic';
  const hatColor =
    c.hatColor ||
    (hatStyle === 'alola' ? '#0284c7' : hatStyle === 'visor' ? '#f8fafc' : hatStyle === 'crown' ? '#facc15' : hatStyle === 'straw_hat' ? '#fde047' : jacket);
  const backpack = c.backpackColor || '#b45309';

  ctx.save();
  ctx.translate(anchorX, anchorY);
  ctx.scale(scale, scale);

  // Ground contact shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 30, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(lean);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.6;

  // Striding legs & custom sneakers
  ctx.fillStyle = pants;
  ctx.beginPath();
  ctx.roundRect(-20, -40, 12, 34, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = shoes;
  ctx.beginPath();
  ctx.roundRect(-23, -10, 17, 10, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = pants;
  ctx.beginPath();
  ctx.roundRect(2, -40, 13, 35, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = shoes;
  ctx.beginPath();
  ctx.roundRect(2, -9, 19, 10, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillRect(5, -2, 13, 2);

  // Backpack on back
  ctx.fillStyle = backpack;
  ctx.beginPath();
  ctx.roundRect(-26, -78, 16, 28, 6);
  ctx.fill();
  ctx.stroke();

  // Torso / Jacket / Outfit style
  ctx.fillStyle = jacket;
  ctx.beginPath();
  if (jacketStyle === 'coat') {
    ctx.roundRect(-18, -82, 34, 54, 9);
  } else if (jacketStyle === 'kimono') {
    ctx.roundRect(-17, -82, 32, 50, 7);
  } else {
    ctx.roundRect(-16, -82, 30, 46, 9);
  }
  ctx.fill();
  ctx.stroke();

  // Outfit trim details
  if (jacketStyle === 'kimono') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-16, -54, 30, 7);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(2, -81, 8, 18);
  } else if (jacketStyle === 'vest') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-4, -81, 14, 44);
  } else {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(4, -81);
    ctx.lineTo(13, -72);
    ctx.lineTo(4, -60);
    ctx.closePath();
    ctx.fill();
  }

  // Head (profile / 3/4 facing target)
  const headY = -98;
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, headY, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair silhouette
  ctx.fillStyle = hair;
  if (hairStyle === 'mohawk') {
    ctx.beginPath();
    ctx.arc(-2, headY - 2, 17, Math.PI * 1.0, Math.PI * 1.9);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, headY - 12);
    ctx.lineTo(-2, headY - 27);
    ctx.lineTo(4, headY - 22);
    ctx.lineTo(9, headY - 27);
    ctx.lineTo(11, headY - 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(-2, headY - 2, 17.5, Math.PI * 0.72, Math.PI * 2.05);
    ctx.lineTo(15, headY - 3);
    ctx.lineTo(7, headY - 7);
    ctx.lineTo(0, headY - 3);
    ctx.lineTo(-9, headY - 5);
    ctx.lineTo(-17, headY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (hairStyle === 'long' || hairStyle === 'bob') {
    ctx.beginPath();
    ctx.roundRect(-20, headY - 2, 12, hairStyle === 'bob' ? 16 : 24, 5);
    ctx.fill();
    ctx.stroke();
  } else if (hairStyle === 'ponytail' || hairStyle === 'twin_tails') {
    ctx.beginPath();
    ctx.ellipse(-20, headY + 2, 6, 13, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hairStyle === 'braids') {
    ctx.beginPath();
    ctx.roundRect(-19, headY + 2, 7, 25, 3);
    ctx.fill();
    ctx.stroke();
  }

  // Determined anime eye looking toward wild Pokémon
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(9, headY + 1, 3.4, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.eyeColor || '#0f172a';
  ctx.beginPath();
  ctx.ellipse(10, headY + 1.2, 2.1, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(8.8, headY - 1, 1.5, 1.5);

  // Face & neck accessories
  if (faceAccessory === 'glasses' || faceAccessory === 'sunglasses') {
    ctx.strokeStyle = faceAccessory === 'sunglasses' ? '#0f172a' : '#e2e8f0';
    ctx.fillStyle = faceAccessory === 'sunglasses' ? 'rgba(15, 23, 42, 0.85)' : 'rgba(186, 230, 253, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(4, headY - 3, 11, 8, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
  } else if (faceAccessory === 'goggles') {
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(2, headY - 11, 13, 7, 3);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
  } else if (faceAccessory === 'bandaid') {
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(5, headY + 5, 7, 3.5);
  } else if (faceAccessory === 'scarf') {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(-16, -85, 32, 9, 4);
    ctx.fill();
    ctx.stroke();
  }

  // Hat / Cap facing right toward target
  if (hatStyle === 'classic' || hatStyle === 'alola' || hatStyle === 'beanie') {
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.arc(-1, headY - 5, 17.8, Math.PI * 0.96, Math.PI * 2.02);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (hatStyle !== 'beanie') {
      ctx.fillStyle = hatStyle === 'alola' ? '#facc15' : '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(10, headY - 10, 4.5, 3, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hatColor;
      ctx.beginPath();
      ctx.ellipse(14, headY - 5, 11, 3.4, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(-2, headY - 24, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (hatStyle === 'visor') {
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.roundRect(-16, headY - 10, 32, 6, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(15, headY - 6, 10, 3, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hatStyle === 'bandana') {
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.roundRect(-17, headY - 11, 34, 7, 3);
    ctx.fill();
    ctx.stroke();
  } else if (hatStyle === 'fedora') {
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.roundRect(-12, headY - 22, 24, 13, 5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, headY - 9, 22, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hatStyle === 'crown') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-12, headY - 13);
    ctx.lineTo(-14, headY - 25);
    ctx.lineTo(-5, headY - 18);
    ctx.lineTo(0, headY - 28);
    ctx.lineTo(5, headY - 18);
    ctx.lineTo(14, headY - 25);
    ctx.lineTo(12, headY - 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hatStyle === 'beret') {
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.ellipse(-2, headY - 15, 19, 8, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hatStyle === 'headphones') {
    ctx.strokeStyle = hatColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, headY - 2, 18.5, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#0f172a';
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.roundRect(-6, headY - 6, 8, 13, 4);
    ctx.fill();
    ctx.stroke();
  } else if (hatStyle === 'straw_hat') {
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(0, headY - 9, 24, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, headY - 10, 14, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hatColor;
    ctx.fillRect(-14, headY - 13, 28, 3.5);
  } else if (hatStyle === 'helmet') {
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.arc(-1, headY - 4, 18.5, Math.PI * 0.9, Math.PI * 2.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.78)';
    ctx.beginPath();
    ctx.roundRect(4, headY - 7, 13, 6, 2.5);
    ctx.fill();
  }

  // Throwing arm (rotates around shoulíder)
  const shoulíderX = 5;
  const shoulíderY = -74;
  const armLen = 34;

  ctx.save();
  ctx.translate(shoulíderX, shoulíderY);
  ctx.rotate(armAngle);

  ctx.fillStyle = jacket;
  ctx.beginPath();
  ctx.roundRect(-5, -5, armLen * 0.72, 11, 5);
  ctx.fill();
  ctx.stroke();

  // Forearm & gloved/bare hand
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.roundRect(armLen * 0.56, -4.2, armLen * 0.38, 9, 4);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(armLen, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Compute world coordinates of the hand tip
  const cosL = Math.cos(lean);
  const sinL = Math.sin(lean);
  const totalArm = lean + armAngle;
  const localHandX = shoulíderX * cosL - shoulíderY * sinL + Math.cos(totalArm) * armLen;
  const localHandY = shoulíderX * sinL + shoulíderY * cosL + Math.sin(totalArm) * armLen;

  ctx.restore();

  return {
    handX: anchorX + localHandX * scale,
    handY: anchorY + localHandY * scale,
  };
}

export const TrainerThrowCanvas: React.FC<Props> = ({
  active,
  ballId,
  stageWidth,
  stageHeight,
  targetRightFrac,
  targetBottomFrac,
  customization,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const safeCustomization: TrainerCustomization = customization || {
      name: 'Red',
      skinColor: '#f5d0a9',
      hairColor: '#1e293b',
      jacketColor: '#dc2626',
      hatStyle: 'classic',
      pantsColor: '#1e3a8a',
      shoeColor: '#1e293b',
      hairStyle: 'spiky',
    };

    const startTime = performance.now();
    const WINDUP_MS = 230;
    const RELEASE_MS = 330;
    const FLIGHT_END_MS = 780;
    const EXIT_END_MS = 860;
    let rafId = 0;

    // Target position over the enemy platform
    const targetX = stageWidth * (1 - targetRightFrac) - stageWidth * 0.04;
    const targetY = stageHeight * (1 - targetBottomFrac) - stageHeight * 0.14;
    const scale = Math.max(0.75, Math.min(1.22, stageHeight / 340));

    let releasedOrigin: { x: number; y: number } | null = null;
    const particles: Array<{ x: number; y: number; alpha: number; r: number }> = [];

    const render = (now: number) => {
      const elapsed = now - startTime;
      const dpr = window.devicePixelRatio || 1;
      const w = Math.max(1, Math.floor(stageWidth));
      const h = Math.max(1, Math.floor(stageHeight));
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Compute Trainer slide-in / follow-through / slide-out
      const baseAnchorX = Math.max(66, w * 0.16);
      const baseAnchorY = h * 0.94;
      let slideOffsetX = 0;
      let trainerAlpha = 1;

      if (elapsed < 160) {
        const t = elapsed / 160;
        const ease = 1 - Math.pow(1 - t, 3);
        slideOffsetX = -110 * (1 - ease);
        trainerAlpha = ease;
      } else if (elapsed > 460) {
        const t = Math.min(1, (elapsed - 460) / (EXIT_END_MS - 460));
        const ease = t * t;
        slideOffsetX = -140 * ease;
        trainerAlpha = Math.max(0, 1 - ease);
      }

      // Compute arm wind-up -> whip throw -> follow-through
      let armAngle = -2.35; // pulled back high behind head
      let lean = -0.14;
      if (elapsed < WINDUP_MS) {
        const t = elapsed / WINDUP_MS;
        armAngle = -2.05 - Math.sin(t * Math.PI * 0.5) * 0.45;
        lean = -0.08 - t * 0.1;
      } else if (elapsed < RELEASE_MS) {
        const t = (elapsed - WINDUP_MS) / (RELEASE_MS - WINDUP_MS);
        const ease = 1 - Math.pow(1 - t, 2);
        armAngle = -2.5 + ease * 2.15; // swings rapidly forward to -0.35 rad
        lean = -0.18 + ease * 0.34; // leans dynamically forward
      } else {
        const t = Math.min(1, (elapsed - RELEASE_MS) / 220);
        armAngle = -0.35 + t * 0.48;
        lean = 0.16 - t * 0.08;
      }

      let handPos = { x: baseAnchorX + 30, y: baseAnchorY - 70 };
      if (trainerAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = trainerAlpha;
        const hp = drawBattleTrainerWindup(
          ctx,
          baseAnchorX + slideOffsetX,
          baseAnchorY,
          scale,
          armAngle,
          lean,
          safeCustomization
        );
        handPos = { x: hp.handX, y: hp.handY };

        // Swing speed-arc effect during fast throw
        if (elapsed >= WINDUP_MS && elapsed <= RELEASE_MS + 90) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(
            baseAnchorX + slideOffsetX + 4 * scale,
            baseAnchorY - 74 * scale,
            36 * scale,
            -2.4,
            armAngle
          );
          ctx.stroke();
        }
        ctx.restore();
      }

      // Pokéball rendering: in hand during windup, then smooth parabolic flight!
      if (elapsed < RELEASE_MS) {
        drawPokeballCanvas(ctx, handPos.x, handPos.y, Math.max(9, 11 * scale), armAngle * 0.4, ballId);
      } else if (elapsed <= FLIGHT_END_MS) {
        if (!releasedOrigin) {
          releasedOrigin = { x: handPos.x, y: handPos.y };
        }
        const t = Math.min(1, (elapsed - RELEASE_MS) / (FLIGHT_END_MS - RELEASE_MS));
        // Ease-out slightly so the ball feels fast off the hand and lands cleanly on the Pokémon
        const u = 1 - Math.pow(1 - t, 1.35);
        const arcPeak = Math.min(125, h * 0.32);
        const bx = releasedOrigin.x + (targetX - releasedOrigin.x) * u;
        const by =
          releasedOrigin.y +
          (targetY - releasedOrigin.y) * u -
          Math.sin(u * Math.PI) * arcPeak;
        const ballRadius = Math.max(10, (14 - u * 2.5) * scale);

        particles.push({ x: bx, y: by, alpha: 0.75, r: ballRadius * 0.42 });
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.alpha -= 0.055;
          p.r *= 0.96;
          if (p.alpha <= 0.02) {
            particles.splice(i, 1);
            continue;
          }
          ctx.fillStyle =
            ballId === 'masterball'
              ? `rgba(192, 132, 252, ${p.alpha})`
              : `rgba(253, 224, 71, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }

        drawPokeballCanvas(ctx, bx, by, ballRadius, u * Math.PI * 4.5, ballId);
      }

      ctx.restore();

      if (elapsed < EXIT_END_MS) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [active, ballId, stageWidth, stageHeight, targetRightFrac, targetBottomFrac, customization]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-20"
      aria-hidden="true"
    />
  );
};
