import React, { useEffect, useRef } from 'react';
import type { ElementType } from '../types/game';
import type { PvpTurnAnimationEvent } from '../types/pvp';

export interface ActiveVfxEffect {
  id: number;
  event: PvpTurnAnimationEvent;
  attackerSide: 'me' | 'opp';
  targetSide: 'me' | 'opp';
}

interface Props {
  activeVfx: ActiveVfxEffect | null;
  width: number;
  height: number;
  myAnchor: { x: number; y: number };
  oppAnchor: { x: number; y: number };
}

interface TypeVfxPalette {
  primary: string;
  secondary: string;
  core: string;
  outline: string;
  glow: string;
}

const TYPE_VFX_PALETTES: Record<ElementType, TypeVfxPalette> = {
  Fire: { primary: '#ef4444', secondary: '#fb923c', core: '#fef9c3', outline: '#7c2d12', glow: '#f97316' },
  Water: { primary: '#0284c7', secondary: '#38bdf8', core: '#f0f9ff', outline: '#0c4a6e', glow: '#38bdf8' },
  Grass: { primary: '#16a34a', secondary: '#4ade80', core: '#fef9c3', outline: '#14532d', glow: '#4ade80' },
  Electric: { primary: '#eab308', secondary: '#fde047', core: '#ffffff', outline: '#713f12', glow: '#facc15' },
  Ice: { primary: '#0891b2', secondary: '#67e8f9', core: '#ffffff', outline: '#164e63', glow: '#a5f3fc' },
  Fighting: { primary: '#dc2626', secondary: '#fb923c', core: '#fef3c7', outline: '#7f1d1d', glow: '#f97316' },
  Poison: { primary: '#9333ea', secondary: '#e879f9', core: '#fae8ff', outline: '#4c1d95', glow: '#d946ef' },
  Ground: { primary: '#b45309', secondary: '#f59e0b', core: '#fde68a', outline: '#451a03', glow: '#f59e0b' },
  Flying: { primary: '#0ea5e9', secondary: '#bae6fd', core: '#ffffff', outline: '#1e3a8a', glow: '#7dd3fc' },
  Psychic: { primary: '#db2777', secondary: '#f472b6', core: '#fdf2f8', outline: '#831843', glow: '#ec4899' },
  Bug: { primary: '#65a30d', secondary: '#bef264', core: '#f7fee7', outline: '#365314', glow: '#a3e635' },
  Rock: { primary: '#92400e', secondary: '#d97706', core: '#fde68a', outline: '#451a03', glow: '#f59e0b' },
  Ghost: { primary: '#5b21b6', secondary: '#a855f7', core: '#f5d0fe', outline: '#1e1b4b', glow: '#9333ea' },
  Dragon: { primary: '#4338ca', secondary: '#22d3ee', core: '#f472b6', outline: '#1e1b4b', glow: '#38bdf8' },
  Dark: { primary: '#1e293b', secondary: '#8b5cf6', core: '#ede9fe', outline: '#020617', glow: '#7c3aed' },
  Steel: { primary: '#64748b', secondary: '#cbd5e1', core: '#ffffff', outline: '#1e293b', glow: '#e2e8f0' },
  Fairy: { primary: '#ec4899', secondary: '#f9a8d4', core: '#fef9c3', outline: '#831843', glow: '#f472b6' },
  Normal: { primary: '#94a3b8', secondary: '#e2e8f0', core: '#ffffff', outline: '#334155', glow: '#f8fafc' },
};

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
const easeInOutSine = (x: number) => -(Math.cos(Math.PI * clamp01(x)) - 1) / 2;
const easeOutBack = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const t = clamp01(x) - 1;
  return 1 + c3 * t * t * t + c1 * t * t;
};

function quadPoint(
  p0x: number,
  p0y: number,
  cx: number,
  cy: number,
  p1x: number,
  p1y: number,
  t: number
): { x: number; y: number } {
  const mt = 1 - t;
  return {
    x: mt * mt * p0x + 2 * mt * t * cx + t * t * p1x,
    y: mt * mt * p0y + 2 * mt * t * cy + t * t * p1y,
  };
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fill: string,
  outline?: string,
  rot = 0,
  glowColor?: string
) {
  if (r <= 0.4) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  if (glowColor) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = Math.max(8, r * 0.9);
  }
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const bx = Math.cos(a) * r;
    const by = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(bx, by);
    else ctx.lineTo(bx, by);
    ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.28, Math.sin(a + Math.PI / 4) * r * 0.28);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.shadowBlur = 0;
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(1, r * 0.12);
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

function drawGlowingSlash(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  len: number,
  angle: number,
  progress: number,
  outerColor: string,
  coreColor: string,
  thickness = 10
) {
  if (progress <= 0 || progress >= 1) return;
  const grow = easeOutCubic(Math.min(1, progress * 2.1));
  const alpha = progress > 0.58 ? (1 - progress) / 0.42 : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  const startX = -len;
  const endX = -len + len * 2 * grow;
  const midX = (startX + endX) * 0.5;
  const w = thickness * (1 - progress * 0.45);

  ctx.shadowColor = outerColor;
  ctx.shadowBlur = 16;
  ctx.fillStyle = outerColor;
  ctx.beginPath();
  ctx.moveTo(startX, 0);
  ctx.quadraticCurveTo(midX, -w, endX, 0);
  ctx.quadraticCurveTo(midX, w, startX, 0);
  ctx.closePath();
  ctx.fill();

  ctx.shadowColor = coreColor;
  ctx.shadowBlur = 8;
  ctx.fillStyle = coreColor;
  ctx.beginPath();
  ctx.moveTo(startX * 0.9, 0);
  ctx.quadraticCurveTo(midX, -w * 0.42, endX * 0.95, 0);
  ctx.quadraticCurveTo(midX, w * 0.42, startX * 0.9, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSwirlingEnergySphere(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  opts: {
    voidCore: string;
    midGlow: string;
    rimBright: string;
    auraColor: string;
    armCount?: number;
    invertCore?: boolean;
  }
) {
  if (r <= 1) return;
  ctx.save();
  // Outer luminous halo
  const halo = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 2.15);
  halo.addColorStop(0, opts.auraColor);
  halo.addColorStop(0.55, `${opts.midGlow}66`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.15, 0, Math.PI * 2);
  ctx.fill();

  // Main energy sphere body
  ctx.shadowColor = opts.midGlow;
  ctx.shadowBlur = 22;
  const bodyGrad = ctx.createRadialGradient(x - r * 0.22, y - r * 0.22, r * 0.1, x, y, r);
  if (opts.invertCore) {
    // e.g. Shadow Ball: pitch-dark void inside, glowing violet-magenta plasma shell
    bodyGrad.addColorStop(0, opts.voidCore);
    bodyGrad.addColorStop(0.45, opts.voidCore);
    bodyGrad.addColorStop(0.78, opts.midGlow);
    bodyGrad.addColorStop(1, opts.rimBright);
  } else {
    // e.g. Focus Blast / Aura Sphere: blinding white-gold center, vivid energy shell
    bodyGrad.addColorStop(0, opts.rimBright);
    bodyGrad.addColorStop(0.5, opts.midGlow);
    bodyGrad.addColorStop(1, opts.voidCore);
  }
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Crisp bright perimeter ring
  ctx.strokeStyle = opts.rimBright;
  ctx.lineWidth = Math.max(2, r * 0.1);
  ctx.stroke();

  // Swirling spiral vortex ribbons around the sphere
  const arms = opts.armCount ?? 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < arms; i++) {
    const baseA = rot + (i * Math.PI * 2) / arms;
    ctx.strokeStyle = i % 2 === 0 ? opts.rimBright : opts.midGlow;
    ctx.lineWidth = Math.max(1.8, r * 0.11);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.78, baseA, baseA + Math.PI * 0.68);
    ctx.stroke();

    ctx.strokeStyle = opts.voidCore;
    ctx.lineWidth = Math.max(1.2, r * 0.08);
    ctx.beginPath();
    ctx.arc(x, y, r * 1.15, baseA + 0.5, baseA + 1.15);
    ctx.stroke();
  }
  ctx.restore();
}

function drawVitalityDrainOrbs(
  ctx: CanvasRenderingContext2D,
  dst: { x: number; y: number },
  src: { x: number; y: number },
  p: number,
  scaleMult: number,
  outerColor: string,
  coreColor: string,
  count = 6
) {
  if (p < 0.36) return;
  for (let i = 0; i < count; i++) {
    const op = clamp01((p - 0.36 - i * 0.05) / 0.44);
    if (op <= 0 || op >= 1) continue;
    const t = easeInOutSine(op);
    const side = i % 2 === 0 ? 1 : -1;
    const ctrlX = (dst.x + src.x) * 0.5 + side * (36 + (i % 3) * 16);
    const ctrlY = (dst.y + src.y) * 0.5 - 38 - (i % 2) * 20;
    const pt = quadPoint(dst.x, dst.y, ctrlX, ctrlY, src.x, src.y, t);
    ctx.save();
    ctx.globalAlpha = op > 0.8 ? (1 - op) / 0.2 : Math.min(1, op * 4);
    ctx.shadowColor = outerColor;
    ctx.shadowBlur = 14;
    ctx.fillStyle = outerColor;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 7.5 * scaleMult, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 3.6 * scaleMult, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBiteJaws(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  p: number,
  scaleMult: number,
  fillColor: string,
  rimColor: string,
  glowColor: string
) {
  const snapP = clamp01((p - 0.1) / 0.52);
  const jawGap = (1 - easeOutBack(Math.min(1, snapP * 1.45))) * 48 + 4;
  ctx.save();
  ctx.globalAlpha = p > 0.74 ? (1 - p) / 0.26 : 1;
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 18;
  [-1, 1].forEach((dir) => {
    ctx.save();
    ctx.translate(x, y + dir * jawGap);
    ctx.fillStyle = fillColor;
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let f = -2; f <= 2; f++) {
      const fx = f * 15 * scaleMult;
      ctx.moveTo(fx - 7, 0);
      ctx.lineTo(fx, -dir * 24 * scaleMult);
      ctx.lineTo(fx + 7, 0);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });
  ctx.restore();
}

function drawSonicCrescents(
  ctx: CanvasRenderingContext2D,
  src: { x: number; y: number },
  dst: { x: number; y: number },
  p: number,
  scaleMult: number,
  outerColor: string,
  midColor: string,
  coreColor: string,
  waveCount = 5
) {
  const dx = dst.x - src.x;
  const dy = dst.y - src.y;
  const ang = Math.atan2(dy, dx);
  for (let w = 0; w < waveCount; w++) {
    const wp = clamp01((p - w * 0.08) / 0.56);
    if (wp <= 0 || wp >= 1) continue;
    const t = easeOutCubic(wp);
    const wx = src.x + dx * t;
    const wy = src.y + dy * t;
    const rad = (18 + t * 34) * scaleMult;
    ctx.save();
    ctx.globalAlpha = wp > 0.65 ? (1 - wp) / 0.35 : Math.min(1, wp * 4);
    ctx.translate(wx, wy);
    ctx.rotate(ang);
    ctx.shadowColor = outerColor;
    ctx.shadowBlur = 16;
    ctx.lineCap = 'round';
    ctx.strokeStyle = w % 2 === 0 ? midColor : outerColor;
    ctx.lineWidth = 7 * scaleMult;
    ctx.beginPath();
    ctx.arc(-rad * 0.35, 0, rad, -Math.PI * 0.38, Math.PI * 0.38);
    ctx.stroke();
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 2.8 * scaleMult;
    ctx.stroke();
    ctx.restore();
  }
}

function drawPivotReturnSpark(
  ctx: CanvasRenderingContext2D,
  dst: { x: number; y: number },
  src: { x: number; y: number },
  p: number,
  scaleMult: number,
  glowColor: string,
  coreColor: string
) {
  if (p < 0.46) return;
  const rp = clamp01((p - 0.46) / 0.46);
  const t = easeInOutSine(rp);
  const ctrlX = (dst.x + src.x) * 0.5;
  const ctrlY = Math.min(dst.y, src.y) - 64;
  const head = quadPoint(dst.x, dst.y, ctrlX, ctrlY, src.x, src.y, t);
  const tailT = Math.max(0, t - 0.28);
  ctx.save();
  ctx.globalAlpha = rp > 0.78 ? (1 - rp) / 0.22 : 1;
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 18;
  ctx.lineCap = 'round';
  ctx.strokeStyle = glowColor;
  ctx.lineWidth = 7 * scaleMult;
  ctx.beginPath();
  for (let i = 0; i <= 12; i++) {
    const pt = quadPoint(dst.x, dst.y, ctrlX, ctrlY, src.x, src.y, tailT + (t - tailT) * (i / 12));
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = 3 * scaleMult;
  ctx.stroke();
  drawFourPointStar(ctx, head.x, head.y, 13 * scaleMult, coreColor, undefined, p * 12, glowColor);
  ctx.restore();
}

function drawImpactDetonation(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ip: number,
  maxR: number,
  outerColor: string,
  midColor: string,
  coreColor: string,
  rayCount = 10
) {
  if (ip <= 0 || ip >= 1) return;
  const eIp = easeOutCubic(ip);
  const alpha = ip > 0.64 ? (1 - ip) / 0.36 : 1;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Radial flash dome
  const domeR = (14 + eIp * maxR) * (1 - ip * 0.15);
  const grad = ctx.createRadialGradient(x, y, domeR * 0.08, x, y, domeR);
  grad.addColorStop(0, coreColor);
  grad.addColorStop(0.45, midColor);
  grad.addColorStop(0.82, `${outerColor}aa`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, domeR, 0, Math.PI * 2);
  ctx.fill();

  // Dual expanding shockwave rings
  ctx.shadowColor = midColor;
  ctx.shadowBlur = 16;
  for (let ring = 0; ring < 2; ring++) {
    const rp = clamp01(ip - ring * 0.1);
    const rr = 12 + easeOutCubic(rp) * (maxR * (1.05 + ring * 0.25));
    ctx.strokeStyle = ring === 0 ? coreColor : midColor;
    ctx.lineWidth = Math.max(1.5, (4.5 - ip * 3) - ring);
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Perspective floor shock ring
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(x, y + 18, 18 + eIp * maxR * 1.15, 6 + eIp * maxR * 0.36, 0, 0, Math.PI * 2);
  ctx.stroke();

  // High-speed radial energy shards/rays
  for (let i = 0; i < rayCount; i++) {
    const a = (i * Math.PI * 2) / rayCount + ip * 0.6;
    const r1 = eIp * maxR * 0.45;
    const r2 = eIp * maxR * 1.25;
    ctx.strokeStyle = i % 2 === 0 ? coreColor : midColor;
    ctx.lineWidth = 3.2 * (1 - ip * 0.5);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1 * 0.85);
    ctx.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2 * 0.85);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  rot: number,
  pal: TypeVfxPalette
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(-len * 0.68, 0);
  ctx.quadraticCurveTo(0, -len * 0.48, len * 0.68, 0);
  ctx.quadraticCurveTo(0, len * 0.48, -len * 0.68, 0);
  ctx.closePath();
  ctx.fillStyle = pal.secondary;
  ctx.fill();
  ctx.strokeStyle = pal.core;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function drawBoulíder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  pal: TypeVfxPalette
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 8;
  const pts = [
    [-0.95, -0.22],
    [-0.45, -0.88],
    [0.52, -0.82],
    [0.98, -0.1],
    [0.72, 0.78],
    [-0.25, 0.94],
    [-0.88, 0.52],
  ];
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px * r, py * r);
    else ctx.lineTo(px * r, py * r);
  });
  ctx.closePath();
  ctx.fillStyle = pal.primary;
  ctx.fill();
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-0.45 * r, -0.88 * r);
  ctx.lineTo(0.52 * r, -0.82 * r);
  ctx.lineTo(0.28 * r, -0.05 * r);
  ctx.lineTo(-0.55 * r, -0.14 * r);
  ctx.closePath();
  ctx.fillStyle = pal.secondary;
  ctx.fill();
  ctx.restore();
}

function drawIceCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rot: number,
  pal: TypeVfxPalette
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(0, -h);
  ctx.lineTo(w, 0);
  ctx.lineTo(0, h);
  ctx.lineTo(-w, 0);
  ctx.closePath();
  ctx.fillStyle = pal.secondary;
  ctx.fill();
  ctx.strokeStyle = pal.core;
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -h * 0.8);
  ctx.lineTo(w * 0.5, -h * 0.04);
  ctx.lineTo(0, h * 0.34);
  ctx.lineTo(-w * 0.25, -h * 0.08);
  ctx.closePath();
  ctx.fillStyle = pal.core;
  ctx.fill();
  ctx.restore();
}

function drawCaltropSpike(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  rot: number,
  bodyColor: string,
  tipColor: string,
  outline: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.15);
  ctx.lineTo(s * 0.72, s * 0.68);
  ctx.lineTo(0, s * 0.36);
  ctx.lineTo(-s * 0.72, s * 0.68);
  ctx.closePath();
  ctx.fillStyle = bodyColor;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -s * 1.12);
  ctx.lineTo(s * 0.28, -s * 0.22);
  ctx.lineTo(-s * 0.28, -s * 0.22);
  ctx.closePath();
  ctx.fillStyle = tipColor;
  ctx.fill();
  ctx.restore();
}

function drawFeather(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.shadowColor = '#7dd3fc';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(-len * 0.65, 0);
  ctx.quadraticCurveTo(0, -len * 0.36, len * 0.65, 0);
  ctx.quadraticCurveTo(0, len * 0.28, -len * 0.65, 0);
  ctx.closePath();
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

function drawLanceChevron(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  len: number,
  width: number,
  outerColor: string,
  midColor: string,
  coreColor: string,
  withMachRing = true
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.shadowColor = midColor;
  ctx.shadowBlur = 18;

  // Outer sleek aerodynamic arrowhead/lance cone
  const grad = ctx.createLinearGradient(-len * 0.85, 0, len * 0.65, 0);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.38, outerColor);
  grad.addColorStop(0.76, midColor);
  grad.addColorStop(1, coreColor);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.68, 0);
  ctx.quadraticCurveTo(-len * 0.1, -width * 0.72, -len * 0.92, -width);
  ctx.lineTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.92, width);
  ctx.quadraticCurveTo(-len * 0.1, width * 0.72, len * 0.68, 0);
  ctx.closePath();
  ctx.fill();

  // Sharp inner needle spine
  ctx.fillStyle = coreColor;
  ctx.beginPath();
  ctx.moveTo(len * 0.66, 0);
  ctx.lineTo(-len * 0.46, -width * 0.28);
  ctx.lineTo(-len * 0.24, 0);
  ctx.lineTo(-len * 0.46, width * 0.28);
  ctx.closePath();
  ctx.fill();

  if (withMachRing) {
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-len * 0.14, 0, width * 0.3, width * 0.98, 0, -Math.PI * 0.72, Math.PI * 0.72);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLayeredBeam(
  ctx: CanvasRenderingContext2D,
  src: { x: number; y: number },
  dst: { x: number; y: number },
  p: number,
  scaleMult: number,
  outerColor: string,
  midColor: string,
  coreColor: string,
  opts?: {
    startDelay?: number;
    endTime?: number;
    baseWidth?: number;
    flareRatio?: number;
    ringCount?: number;
    waveAmp?: number;
  }
) {
  const startDelay = opts?.startDelay ?? 0.08;
  const endTime = opts?.endTime ?? 0.78;
  const bp = clamp01((p - startDelay) / Math.max(0.01, endTime - startDelay));
  if (bp <= 0 || bp >= 1) return;

  const dx = dst.x - src.x;
  const dy = dst.y - src.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ang = Math.atan2(dy, dx);
  const reach = easeOutCubic(Math.min(1, bp * 2.35));
  const fade = bp > 0.7 ? (1 - bp) / 0.3 : Math.min(1, bp * 4);
  const pulse = 0.88 + Math.sin(bp * Math.PI * 6) * 0.12;
  const baseW = (opts?.baseWidth ?? 13) * scaleMult * pulse * fade;
  const endW = baseW * (opts?.flareRatio ?? 1.75);
  const curLen = len * reach;
  const waveAmp = (opts?.waveAmp ?? 3.5) * scaleMult;

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(src.x, src.y);
  ctx.rotate(ang);
  ctx.shadowColor = midColor;
  ctx.shadowBlur = 22;

  // Tapered translucent outer energy enívelope
  const outerGrad = ctx.createLinearGradient(0, 0, curLen, 0);
  outerGrad.addColorStop(0, midColor);
  outerGrad.addColorStop(0.55, outerColor);
  outerGrad.addColorStop(1, midColor);
  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  ctx.moveTo(0, -baseW * 0.75);
  ctx.lineTo(curLen, -endW);
  ctx.lineTo(curLen + endW * 0.45, 0);
  ctx.lineTo(curLen, endW);
  ctx.lineTo(0, baseW * 0.75);
  ctx.closePath();
  ctx.fill();

  // Mid glowing plasma stream with slight wave ripple
  ctx.fillStyle = midColor;
  ctx.beginPath();
  for (let s = 0; s <= 12; s++) {
    const f = s / 12;
    const x = curLen * f;
    const w = (baseW * 0.52 + (endW * 0.62 - baseW * 0.52) * f) + Math.sin(f * Math.PI * 4 - bp * 18) * waveAmp;
    if (s === 0) ctx.moveTo(x, -w);
    else ctx.lineTo(x, -w);
  }
  for (let s = 12; s >= 0; s--) {
    const f = s / 12;
    const x = curLen * f;
    const w = (baseW * 0.52 + (endW * 0.62 - baseW * 0.52) * f) + Math.sin(f * Math.PI * 4 - bp * 18 + 1.2) * waveAmp;
    ctx.lineTo(x, w);
  }
  ctx.closePath();
  ctx.fill();

  // Blinding inner laser core
  ctx.fillStyle = coreColor;
  ctx.beginPath();
  ctx.moveTo(0, -baseW * 0.24);
  ctx.lineTo(curLen, -endW * 0.28);
  ctx.lineTo(curLen + endW * 0.22, 0);
  ctx.lineTo(curLen, endW * 0.28);
  ctx.lineTo(0, baseW * 0.24);
  ctx.closePath();
  ctx.fill();

  // Traveling pressure rings along beam
  const rings = opts?.ringCount ?? 3;
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = 2.2 * scaleMult;
  for (let r = 0; r < rings; r++) {
    const rf = (bp * 2.2 + r / rings) % 1;
    if (rf > reach) continue;
    const rx = len * rf;
    const rw = (baseW * 0.7 + (endW - baseW * 0.7) * rf) * 1.12;
    ctx.beginPath();
    ctx.ellipse(rx, 0, rw * 0.34, rw, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export const PvpMoveVfx: React.FC<Props> = ({ activeVfx, width, height, myAnchor, oppAnchor }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const myAnchorRef = useRef(myAnchor);
  const oppAnchorRef = useRef(oppAnchor);
  const widthRef = useRef(width);
  const heightRef = useRef(height);
  const playedVfxIdRef = useRef<number | null>(null);
  myAnchorRef.current = myAnchor;
  oppAnchorRef.current = oppAnchor;
  widthRef.current = width;
  heightRef.current = height;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const initW = widthRef.current;
    const initH = heightRef.current;
    if (!activeVfx || initW <= 0 || initH <= 0) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    if (playedVfxIdRef.current === activeVfx.id) return;
    playedVfxIdRef.current = activeVfx.id;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(initW * dpr);
    canvas.height = Math.round(initH * dpr);

    const { event, attackerSide, targetSide } = activeVfx;
    const moveType: ElementType = event.moveType || 'Normal';
    const pal = TYPE_VFX_PALETTES[moveType] || TYPE_VFX_PALETTES.Normal;
    const moveKey = (event.moveId || event.moveName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const isZAttack = Boolean(
      event.moveId?.startsWith('z_') || /\(z\)/i.test(event.moveName || '') || event.kind === 'zmove'
    );

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const duration =
      event.kind === 'mega'
        ? 1280
        : event.kind === 'transform'
        ? 1020
        : event.kind === 'zmove'
        ? 1020
        : event.kind === 'switch'
        ? 480
        : event.kind === 'hazard'
        ? 760
        : event.kind === 'miss'
        ? event.moveName && attackerSide !== targetSide
          ? 860
          : 640
        : event.kind === 'attack'
        ? isZAttack
          ? 1280
          : 920
        : 740;

    const startTime = performance.now();
    let rafId = 0;

    const renderTypeAttack = (
      p: number,
      src: { x: number; y: number },
      dst: { x: number; y: number },
      isZ: boolean
    ) => {
      const dx = dst.x - src.x;
      const dy = dst.y - src.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / dist;
      const ny = dx / dist;
      const scaleMult = isZ ? 1.32 : 1;

      if (isZ) {
        const vig = Math.sin(p * Math.PI) * 0.48;
        ctx.save();
        ctx.fillStyle = `rgba(2, 6, 23, ${vig})`;
        ctx.fillRect(0, 0, widthRef.current, heightRef.current);
        const aura = ctx.createRadialGradient(dst.x, dst.y, 10, dst.x, dst.y, 175);
        aura.addColorStop(0, `${pal.glow}55`);
        aura.addColorStop(0.55, `${pal.secondary}22`);
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(dst.x, dst.y, 175, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      switch (moveType) {
        case 'Ghost': {
          if (isZ) {
            // Never-Ending Nightmare (Z): abyssal nightmare portal + grasping shadow claws + phantom souls -> implosion
            const alpha = p > 0.82 ? (1 - p) / 0.18 : 1;
            ctx.save();
            ctx.globalAlpha = alpha;
            const voidR = (32 + Math.sin(p * Math.PI) * 58) * scaleMult;
            const vGrad = ctx.createRadialGradient(dst.x, dst.y + 12, 4, dst.x, dst.y + 12, voidR);
            vGrad.addColorStop(0, '#020617');
            vGrad.addColorStop(0.55, 'rgba(109, 40, 217, 0.72)');
            vGrad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = vGrad;
            ctx.beginPath();
            ctx.ellipse(dst.x, dst.y + 14, voidR * 1.25, voidR * 0.6, 0, 0, Math.PI * 2);
            ctx.fill();
            for (let g = 0; g < 8; g++) {
              const gp = clamp01((p - g * 0.04) / 0.65);
              if (gp <= 0) continue;
              const ang = (g * Math.PI) / 4 + gp * 3.2;
              const rad = (76 - easeOutCubic(gp) * 62) * scaleMult;
              drawSwirlingEnergySphere(ctx, dst.x + Math.cos(ang) * rad, dst.y + Math.sin(ang) * rad * 0.6 - gp * 16, 13 * scaleMult, p * 16 + g, {
                voidCore: '#0f0720',
                midGlow: '#a855f7',
                rimBright: '#f5d0fe',
                auraColor: 'rgba(168, 85, 247, 0.78)',
                armCount: 3,
                invertCore: true,
              });
            }
            ctx.restore();
            [-0.45, 0, 0.45].forEach((off, idx) => {
              drawGlowingSlash(ctx, dst.x + off * 32, dst.y + off * 18, 62 * scaleMult, -0.68, clamp01((p - 0.18 - idx * 0.06) / 0.48), '#7e22ce', '#fdf4ff', 15 * scaleMult);
            });
            if (p >= 0.44) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.44) / 0.56, 98 * scaleMult, '#31105f', '#a855f7', '#fae8ff', 16);
            }
            break;
          }
          const isSlash = /claw|sneak|force|strike|lash/.test(moveKey);
          const isBeam = /moongeist/.test(moveKey);
          const isLick = /lick/.test(moveKey);

          if (isBeam) {
            // Moongeist Beam: Glowing spectral crescent opens at src, firing a continuous layered indigo-magenta spectral laser beam
            if (p < 0.34) {
              const cp = Math.sin((p / 0.34) * Math.PI);
              ctx.save();
              ctx.globalAlpha = cp;
              ctx.shadowColor = '#a855f7';
              ctx.shadowBlur = 22;
              ctx.strokeStyle = '#f5d0fe';
              ctx.lineWidth = 4;
              ctx.beginPath();
              ctx.arc(src.x, src.y - 10, 26 * scaleMult, 0.3, Math.PI * 1.45);
              ctx.stroke();
              drawFourPointStar(ctx, src.x, src.y - 8, 22 * cp * scaleMult, '#fdf4ff', '#4c1d95', p * 6, '#a855f7');
              ctx.restore();
            }
            drawLayeredBeam(ctx, src, dst, p, scaleMult, '#4c1d95', '#a855f7', '#fdf4ff', {
              startDelay: 0.1,
              endTime: 0.78,
              baseWidth: 14,
              flareRatio: 1.85,
              ringCount: 4,
              waveAmp: 4,
            });
            if (p >= 0.32) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.32) / 0.68, 76 * scaleMult, '#312e81', '#a855f7', '#fdf4ff', 14);
            }
            break;
          }

          if (isLick) {
            const lp = clamp01(p / 0.65);
            ctx.save();
            ctx.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1;
            ctx.shadowColor = '#c084fc';
            ctx.shadowBlur = 16;
            ctx.lineCap = 'round';
            const sweepX = dst.x - 32 + easeOutCubic(lp) * 64;
            const sweepY = dst.y - Math.sin(lp * Math.PI) * 30;
            ctx.strokeStyle = '#9333ea';
            ctx.lineWidth = 14 * scaleMult;
            ctx.beginPath();
            ctx.moveTo(dst.x - 32, dst.y + 14);
            ctx.quadraticCurveTo(dst.x, dst.y - 40 * Math.sin(lp * Math.PI), sweepX, sweepY);
            ctx.stroke();
            ctx.strokeStyle = '#f472b6';
            ctx.lineWidth = 7 * scaleMult;
            ctx.stroke();
            ctx.strokeStyle = '#fdf4ff';
            ctx.lineWidth = 2.5 * scaleMult;
            ctx.stroke();
            for (let d = 0; d < 5; d++) {
              const dxOff = dst.x + Math.sin(d * 2.1 + p * 6) * 24;
              const dyOff = dst.y - 10 + lp * 22 + (d % 2) * 8;
              ctx.fillStyle = d % 2 === 0 ? '#f472b6' : '#c084fc';
              ctx.beginPath();
              ctx.arc(dxOff, dyOff, 4 * scaleMult, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
            if (p >= 0.34) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.34) / 0.66, 48 * scaleMult, '#581c87', '#c084fc', '#fae8ff', 10);
            break;
          }

          if (isSlash) {
            if (/sneak/.test(moveKey) && p < 0.52) {
              const sp = easeOutCubic(p / 0.52);
              const sx = src.x + dx * sp;
              const sy = src.y + 18 + dy * sp;
              ctx.save();
              ctx.globalAlpha = 1 - sp * 0.3;
              ctx.shadowColor = '#a855f7';
              ctx.shadowBlur = 18;
              ctx.strokeStyle = '#1e1b4b';
              ctx.lineWidth = 14 * scaleMult;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(src.x, src.y + 18);
              ctx.quadraticCurveTo((src.x + dst.x) * 0.5, (src.y + dst.y) * 0.5 + 36, sx, sy);
              ctx.stroke();
              ctx.strokeStyle = '#c084fc';
              ctx.lineWidth = 4.5 * scaleMult;
              ctx.stroke();
              ctx.restore();
              drawLanceChevron(ctx, sx, sy, Math.atan2(dy, dx), 32 * scaleMult, 15 * scaleMult, '#3b0764', '#a855f7', '#f5d0fe', false);
            }
            const alpha = p > 0.74 ? (1 - p) / 0.26 : 1;
            ctx.save();
            ctx.globalAlpha = alpha;
            const voidR = (26 + easeOutCubic(p) * 34) * scaleMult;
            const vGrad = ctx.createRadialGradient(dst.x, dst.y, 4, dst.x, dst.y, voidR);
            vGrad.addColorStop(0, 'rgba(15, 10, 35, 0.82)');
            vGrad.addColorStop(0.65, 'rgba(124, 58, 237, 0.45)');
            vGrad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = vGrad;
            ctx.beginPath();
            ctx.arc(dst.x, dst.y, voidR, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            [-0.4, 0, 0.4].forEach((offset, idx) => {
              const sp = clamp01((p - idx * 0.08) / 0.56);
              drawGlowingSlash(
                ctx,
                dst.x + offset * 28,
                dst.y + offset * 18,
                44 * scaleMult,
                -0.65,
                sp,
                '#9333ea',
                '#f5d0fe',
                11 * scaleMult
              );
            });
            if (p >= 0.38) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.38) / 0.62, 52 * scaleMult, '#4c1d95', '#a855f7', '#fae8ff', 8);
            }
            break;
          }

          // SHADOW BALL: Swirling dark void sphere -> smoky plasma flight -> abyssal burst
          if (p < 0.26) {
            const cp = easeOutCubic(p / 0.22);
            const r = (10 + cp * 20) * scaleMult;
            for (let t = 0; t < 6; t++) {
              const ang = (t * Math.PI) / 3 + p * 8;
              const pull = (1 - cp) * 46;
              ctx.save();
              ctx.strokeStyle = t % 2 === 0 ? '#a855f7' : '#f5d0fe';
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.moveTo(src.x + Math.cos(ang) * pull, src.y + Math.sin(ang) * pull);
              ctx.lineTo(src.x, src.y);
              ctx.stroke();
              ctx.restore();
            }
            drawSwirlingEnergySphere(ctx, src.x, src.y, r, p * 14, {
              voidCore: '#0f0720',
              midGlow: '#9333ea',
              rimBright: '#f0abfc',
              auraColor: 'rgba(168, 85, 247, 0.65)',
              armCount: 4,
              invertCore: true,
            });
          }

          if (p >= 0.18 && p <= 0.6) {
            const tp = easeInOutSine((p - 0.18) / 0.4);
            const bx = src.x + dx * tp;
            const by = src.y + dy * tp - Math.sin(tp * Math.PI) * 18;
            for (let seg = 5; seg >= 1; seg--) {
              const st = clamp01(tp - seg * 0.055);
              const tx = src.x + dx * st;
              const ty = src.y + dy * st - Math.sin(st * Math.PI) * 18;
              ctx.save();
              ctx.globalAlpha = (1 - seg / 6) * 0.55;
              ctx.fillStyle = seg % 2 === 0 ? '#4c1d95' : '#a855f7';
              ctx.shadowColor = '#9333ea';
              ctx.shadowBlur = 14;
              ctx.beginPath();
              ctx.arc(tx, ty, (24 - seg * 3.1) * scaleMult, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            drawSwirlingEnergySphere(ctx, bx, by, 28 * scaleMult, p * 18, {
              voidCore: '#090414',
              midGlow: '#9333ea',
              rimBright: '#f5d0fe',
              auraColor: 'rgba(192, 132, 252, 0.78)',
              armCount: 5,
              invertCore: true,
            });
          }

          if (p >= 0.48) {
            const ip = (p - 0.48) / 0.52;
            const eIp = easeOutCubic(ip);
            const alpha = ip > 0.66 ? (1 - ip) / 0.34 : 1;
            drawImpactDetonation(ctx, dst.x, dst.y, ip, 68 * scaleMult, '#31105f', '#a855f7', '#fae8ff', 12);
            ctx.save();
            ctx.globalAlpha = alpha;
            for (let s = 0; s < 8; s++) {
              const ang = (s * Math.PI) / 4 + ip * 1.8;
              const rad = (14 + eIp * 54) * scaleMult;
              drawFourPointStar(
                ctx,
                dst.x + Math.cos(ang) * rad,
                dst.y + Math.sin(ang) * rad * 0.78,
                (10 - ip * 5) * scaleMult,
                s % 2 === 0 ? '#f5d0fe' : '#a855f7',
                '#1e1b4b',
                ang,
                '#c084fc'
              );
            }
            ctx.restore();
          }
          break;
        }

        case 'Fighting': {
          if (isZ) {
            // All-Out Pummeling (Z): golden-crimson aura blitz dash -> 9 rapid meteoric fist rings -> huge starburst detonation
            if (p < 0.36) {
              const tp = easeOutCubic(p / 0.36);
              drawSwirlingEnergySphere(ctx, src.x + dx * tp, src.y + dy * tp, 26 * scaleMult, p * 26, {
                voidCore: '#b91c1c',
                midGlow: '#f97316',
                rimBright: '#fef08a',
                auraColor: 'rgba(249, 115, 22, 0.85)',
                armCount: 6,
              });
            }
            const flurry = [
              { t: 0.14, ox: -34, oy: -20 },
              { t: 0.2, ox: 32, oy: -16 },
              { t: 0.26, ox: -24, oy: 18 },
              { t: 0.32, ox: 28, oy: 14 },
              { t: 0.38, ox: 0, oy: -28 },
              { t: 0.44, ox: -32, oy: 2 },
              { t: 0.5, ox: 34, oy: 2 },
              { t: 0.56, ox: -12, oy: -10 },
            ];
            flurry.forEach((f, idx) => {
              const fp = clamp01((p - f.t) / 0.28);
              if (fp <= 0 || fp >= 1) return;
              drawImpactDetonation(ctx, dst.x + f.ox, dst.y + f.oy, fp, 34 * scaleMult, '#dc2626', '#fb923c', '#fef9c3', 8);
              drawFourPointStar(ctx, dst.x + f.ox, dst.y + f.oy, 20 * (1 - fp * 0.4) * scaleMult, '#fef08a', '#7f1d1d', idx * 0.7, '#f97316');
            });
            if (p >= 0.48) {
              const ip = (p - 0.48) / 0.52;
              drawImpactDetonation(ctx, dst.x, dst.y, ip, 96 * scaleMult, '#b91c1c', '#f97316', '#ffffff', 16);
              drawFourPointStar(ctx, dst.x, dst.y, 50 * Math.sin(ip * Math.PI) * scaleMult, '#ffffff', '#7f1d1d', ip * 1.6, '#facc15');
            }
            break;
          }

          const isVacuum = /vacuumwave/.test(moveKey);
          const isEnergySphere = /focusblast|aurasphere/.test(moveKey) || (event.moveCategory === 'special' && !isVacuum);
          const isDrain = /drainpunch/.test(moveKey);
          const isHjk = /highjumpkick/.test(moveKey);

          if (isVacuum) {
            drawSonicCrescents(ctx, src, dst, p, scaleMult * 1.08, '#0284c7', '#38bdf8', '#ffffff', 5);
            if (p >= 0.38) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.38) / 0.62, 62 * scaleMult, '#0284c7', '#38bdf8', '#ffffff', 10);
          } else if (isEnergySphere) {
            const isAura = /aurasphere/.test(moveKey);
            if (p < 0.28) {
              const cp = easeOutCubic(p / 0.24);
              const r = (12 + cp * 24) * scaleMult;
              ctx.save();
              ctx.globalAlpha = 1 - cp * 0.5;
              ctx.strokeStyle = '#38bdf8';
              ctx.shadowColor = '#38bdf8';
              ctx.shadowBlur = 14;
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.arc(src.x, src.y, (56 - cp * 30) * scaleMult, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();

              drawSwirlingEnergySphere(ctx, src.x, src.y, r, p * 20, {
                voidCore: isAura ? '#0284c7' : '#dc2626',
                midGlow: isAura ? '#38bdf8' : '#fb923c',
                rimBright: '#ffffff',
                auraColor: isAura ? 'rgba(56, 189, 248, 0.75)' : 'rgba(251, 146, 60, 0.7)',
                armCount: 5,
                invertCore: false,
              });
            }

            if (p >= 0.2 && p <= 0.62) {
              const tp = easeInOutSine((p - 0.2) / 0.4);
              const bx = src.x + dx * tp;
              const by = src.y + dy * tp;
              const ang = Math.atan2(dy, dx);

              ctx.save();
              for (let strand = -1; strand <= 1; strand += 2) {
                ctx.strokeStyle = isAura || strand === -1 ? '#38bdf8' : '#fb923c';
                ctx.shadowColor = isAura || strand === -1 ? '#38bdf8' : '#ef4444';
                ctx.shadowBlur = 16;
                ctx.lineWidth = 5 * scaleMult;
                ctx.lineCap = 'round';
                ctx.beginPath();
                for (let i = 0; i <= 14; i++) {
                  const st = clamp01(tp - (1 - i / 14) * 0.34);
                  const w = Math.sin(st * Math.PI * 6) * 16 * strand;
                  const px = src.x + dx * st + nx * w;
                  const py = src.y + dy * st + ny * w;
                  if (i === 0) ctx.moveTo(px, py);
                  else ctx.lineTo(px, py);
                }
                ctx.stroke();
              }
              for (let c = 1; c <= 2; c++) {
                const st = clamp01(tp - c * 0.08);
                ctx.save();
                ctx.translate(src.x + dx * st, src.y + dy * st);
                ctx.rotate(ang);
                ctx.strokeStyle = '#fef3c7';
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                ctx.ellipse(0, 0, 8 * scaleMult, (24 - c * 4) * scaleMult, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
              }
              ctx.restore();

              drawSwirlingEnergySphere(ctx, bx, by, (isAura ? 24 : 30) * scaleMult, p * 24, {
                voidCore: isAura ? '#0369a1' : '#b91c1c',
                midGlow: isAura ? '#38bdf8' : '#fb923c',
                rimBright: '#ffffff',
                auraColor: 'rgba(56, 189, 248, 0.85)',
                armCount: 6,
                invertCore: false,
              });
            }

            if (p >= 0.48) {
              const ip = (p - 0.48) / 0.52;
              drawImpactDetonation(ctx, dst.x, dst.y, ip, 78 * scaleMult, isAura ? '#0284c7' : '#dc2626', isAura ? '#38bdf8' : '#fb923c', '#ffffff', 14);
            }
          } else if (isHjk) {
            // High Jump Kick: steep aerial sky arc + blazing crimson-gold knee lance diving violently onto dst
            if (p < 0.48) {
              const tp = easeInOutSine(p / 0.46);
              const ctrlX = (src.x + dst.x) * 0.5;
              const ctrlY = Math.min(src.y, dst.y) - 144;
              const headPt = quadPoint(src.x, src.y, ctrlX, ctrlY, dst.x, dst.y, tp);
              const prevPt = quadPoint(src.x, src.y, ctrlX, ctrlY, dst.x, dst.y, Math.max(0, tp - 0.04));
              const diveAng = Math.atan2(headPt.y - prevPt.y, headPt.x - prevPt.x);
              ctx.save();
              ctx.shadowColor = '#f97316';
              ctx.shadowBlur = 18;
              ctx.lineCap = 'round';
              ctx.strokeStyle = '#ef4444';
              ctx.lineWidth = 10 * scaleMult;
              ctx.beginPath();
              for (let i = 0; i <= 18; i++) {
                const st = Math.max(0, tp - (1 - i / 18) * 0.35);
                const pt = quadPoint(src.x, src.y, ctrlX, ctrlY, dst.x, dst.y, st);
                if (i === 0) ctx.moveTo(pt.x, pt.y);
                else ctx.lineTo(pt.x, pt.y);
              }
              ctx.stroke();
              ctx.strokeStyle = '#fef3c7';
              ctx.lineWidth = 4 * scaleMult;
              ctx.stroke();
              ctx.restore();
              drawLanceChevron(ctx, headPt.x, headPt.y, diveAng, 38 * scaleMult, 17 * scaleMult, '#b91c1c', '#fb923c', '#fef9c3', true);
            }
            if (p >= 0.38) {
              const ip = (p - 0.38) / 0.62;
              drawImpactDetonation(ctx, dst.x, dst.y, ip, 74 * scaleMult, '#b91c1c', '#fb923c', '#ffffff', 14);
              drawFourPointStar(ctx, dst.x, dst.y, (36 * Math.sin(ip * Math.PI)) * scaleMult, '#fef3c7', '#7f1d1d', ip * 1.1, '#f97316');
            }
          } else {
            // Close Combat / Superpower / Brick Break / Mach Punch / Drain Punch: sonic shock cone + blazing kinetic strikes
            if (p < 0.34) {
              const dp = easeOutCubic(p / 0.32);
              const px = src.x + dx * dp;
              const py = src.y + dy * dp;
              ctx.save();
              ctx.globalAlpha = 1 - dp * 0.4;
              ctx.strokeStyle = isDrain ? '#4ade80' : pal.secondary;
              ctx.shadowColor = isDrain ? '#22c55e' : pal.glow;
              ctx.shadowBlur = 14;
              ctx.lineWidth = 5 * scaleMult;
              ctx.lineCap = 'round';
              for (let k = -1; k <= 1; k++) {
                ctx.beginPath();
                ctx.moveTo(src.x + nx * k * 14, src.y + ny * k * 14);
                ctx.lineTo(px + nx * k * 8, py + ny * k * 8);
                ctx.stroke();
              }
              ctx.restore();
              drawLanceChevron(
                ctx,
                px,
                py,
                Math.atan2(dy, dx),
                36 * scaleMult,
                16 * scaleMult,
                isDrain ? '#15803d' : '#b91c1c',
                isDrain ? '#4ade80' : '#fb923c',
                '#ffffff',
                true
              );
            }

            const hits = /machpunch|brickbreak|karatechop/.test(moveKey) || isDrain
              ? [{ start: 0.22, ox: 0, oy: -4 }]
              : [
                  { start: 0.16, ox: -24, oy: -14 },
                  { start: 0.26, ox: 26, oy: -6 },
                  { start: 0.36, ox: -16, oy: 12 },
                  { start: 0.46, ox: 20, oy: 10 },
                  { start: 0.56, ox: 0, oy: -2 },
                ];
            hits.forEach((h, idx) => {
              const hp = clamp01((p - h.start) / 0.42);
              if (hp <= 0 || hp >= 1) return;
              const isFinal = idx === hits.length - 1;
              drawImpactDetonation(
                ctx,
                dst.x + h.ox,
                dst.y + h.oy,
                hp,
                (isFinal ? 68 : 38) * scaleMult,
                isDrain ? '#15803d' : pal.primary,
                isDrain ? '#4ade80' : pal.secondary,
                pal.core,
                isFinal ? 12 : 6
              );
              drawFourPointStar(
                ctx,
                dst.x + h.ox,
                dst.y + h.oy,
                ((isFinal ? 28 : 17) * (1 - hp * 0.5)) * scaleMult,
                pal.core,
                pal.outline,
                idx * 0.6,
                isDrain ? '#4ade80' : pal.glow
              );
            });
            if (isDrain) {
              drawVitalityDrainOrbs(ctx, dst, src, p, scaleMult, '#4ade80', '#fef08a', 6);
            }
          }
          break;
        }

        case 'Fairy': {
          if (isZ) {
            // Twinkle Tackle (Z): rainbow-pink starlight vortex ascending + radiant star-prism explosion
            const headP = easeInOutSine(Math.min(1, p / 0.56));
            if (p < 0.62) {
              const px = src.x + dx * headP;
              const py = src.y + dy * headP - Math.sin(headP * Math.PI) * 70;
              drawSwirlingEnergySphere(ctx, px, py, 28 * scaleMult, p * 24, {
                voidCore: '#ec4899',
                midGlow: '#f9a8d4',
                rimBright: '#fef9c3',
                auraColor: 'rgba(244, 114, 182, 0.85)',
                armCount: 6,
              });
              for (let s = 0; s < 8; s++) {
                const a = s * 0.8 + p * 9;
                drawFourPointStar(ctx, px + Math.cos(a) * 28, py + Math.sin(a) * 24, 10 * scaleMult, s % 2 === 0 ? '#fef08a' : '#f9a8d4', '#be185d', a);
              }
            }
            if (p >= 0.42) {
              const ip = (p - 0.42) / 0.58;
              drawImpactDetonation(ctx, dst.x, dst.y, ip, 96 * scaleMult, '#db2777', '#f9a8d4', '#fef9c3', 18);
              for (let s = 0; s < 12; s++) {
                const a = (s * Math.PI * 2) / 12 + ip * 1.4;
                const rad = (20 + easeOutCubic(ip) * 68) * scaleMult;
                drawFourPointStar(ctx, dst.x + Math.cos(a) * rad, dst.y + Math.sin(a) * rad * 0.78, (13 - ip * 5) * scaleMult, s % 3 === 0 ? '#fef08a' : s % 3 === 1 ? '#f9a8d4' : '#bae6fd', undefined, a, '#f472b6');
              }
            }
            break;
          }
          const isMoon = /moonblast|moonlight/.test(moveKey);
          const isPlay = /playrough|spiritbreak/.test(moveKey);

          if (isMoon) {
            // Radiant Pink-Gold Full Moon above dst + cascading lunar crescent waves + iridescent burst
            const moonY = dst.y - 84;
            const moonAlpha = p > 0.8 ? (1 - p) / 0.2 : Math.min(1, p * 4);
            const moonR = (24 + Math.sin(p * Math.PI) * 5) * scaleMult;
            ctx.save();
            ctx.globalAlpha = moonAlpha;
            const mHalo = ctx.createRadialGradient(dst.x, moonY, moonR * 0.3, dst.x, moonY, moonR * 2.2);
            mHalo.addColorStop(0, 'rgba(254, 249, 195, 0.85)');
            mHalo.addColorStop(0.55, 'rgba(244, 114, 182, 0.42)');
            mHalo.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = mHalo;
            ctx.beginPath();
            ctx.arc(dst.x, moonY, moonR * 2.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowColor = '#f9a8d4';
            ctx.shadowBlur = 18;
            const moonDisc = ctx.createRadialGradient(dst.x - moonR * 0.25, moonY - moonR * 0.25, 2, dst.x, moonY, moonR);
            moonDisc.addColorStop(0, '#ffffff');
            moonDisc.addColorStop(0.6, '#fef08a');
            moonDisc.addColorStop(1, '#f472b6');
            ctx.fillStyle = moonDisc;
            ctx.beginPath();
            ctx.arc(dst.x, moonY, moonR, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            if (p >= 0.18 && p <= 0.76) {
              drawSonicCrescents(ctx, { x: dst.x, y: moonY + 14 }, dst, (p - 0.18) / 0.58, scaleMult * 1.05, '#ec4899', '#f9a8d4', '#fef9c3', 5);
            }
            if (p >= 0.4) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.4) / 0.6, 68 * scaleMult, '#db2777', '#f9a8d4', '#fef9c3', 14);
            }
            break;
          }

          if (isPlay) {
            // Play Rough: Sparkling Rose-Gold Comet Ribbon + chaotic star-puff scuffle over dst
            const headP = easeInOutSine(Math.min(1, p * 1.48));
            const tailP = easeInOutSine(Math.max(0, p * 1.48 - 0.34));
            const fade = p > 0.74 ? (1 - p) / 0.26 : 1;
            const ctrlX = (src.x + dst.x) * 0.5 - nx * 36;
            const ctrlY = (src.y + dst.y) * 0.5 - 52;
            ctx.save();
            ctx.globalAlpha = fade;
            ctx.shadowColor = '#f472b6';
            ctx.shadowBlur = 18;
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#ec4899';
            ctx.lineWidth = 14 * scaleMult;
            ctx.beginPath();
            for (let i = 0; i <= 20; i++) {
              const t = tailP + (headP - tailP) * (i / 20);
              const pt = quadPoint(src.x, src.y, ctrlX, ctrlY, dst.x, dst.y, t);
              if (i === 0) ctx.moveTo(pt.x, pt.y);
              else ctx.lineTo(pt.x, pt.y);
            }
            ctx.stroke();
            ctx.strokeStyle = '#fef9c3';
            ctx.lineWidth = 5.5 * scaleMult;
            ctx.stroke();
            ctx.restore();
            if (p >= 0.32) {
              const ip = (p - 0.32) / 0.68;
              ctx.save();
              ctx.globalAlpha = ip > 0.7 ? (1 - ip) / 0.3 : 1;
              for (let c = 0; c < 6; c++) {
                const a = c * 1.05 + ip * 5;
                const rad = Math.sin(ip * Math.PI) * 32 * scaleMult;
                ctx.fillStyle = c % 2 === 0 ? 'rgba(253, 242, 248, 0.88)' : 'rgba(249, 168, 212, 0.85)';
                ctx.beginPath();
                ctx.arc(dst.x + Math.cos(a) * rad, dst.y + Math.sin(a) * rad * 0.7, 15 * scaleMult, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.restore();
              drawImpactDetonation(ctx, dst.x, dst.y, ip, 60 * scaleMult, '#ec4899', '#f9a8d4', '#ffffff', 10);
            }
            break;
          }

          // Dazzling Gleam / Fairy Wind: Prismatic light cones + lens-flare stars
          const gleamAlpha = p > 0.72 ? (1 - p) / 0.28 : 1;
          ctx.save();
          ctx.globalAlpha = gleamAlpha;
          ctx.globalCompositeOperation = 'lighter';

          if (p < 0.42) {
            const cp = Math.sin((p / 0.42) * Math.PI);
            drawFourPointStar(ctx, src.x, src.y, cp * 36 * scaleMult, '#ffffff', undefined, p * 4, '#f9a8d4');
          }

          const prismColors = ['#fef08a', '#f9a8d4', '#bae6fd', '#f472b6', '#ffffff', '#e9d5ff'];
          const rayBaseAng = Math.atan2(dy, dx);
          if (p >= 0.12 && p <= 0.86) {
            const gp = (p - 0.12) / 0.74;
            const reach = easeOutCubic(Math.min(1, gp * 2.1));
            const rayFade = gp > 0.6 ? (1 - gp) / 0.4 : 1;
            ctx.save();
            ctx.globalAlpha = rayFade * 0.85;
            for (let i = 0; i < 11; i++) {
              const fan = ((i - 5) / 5) * 0.36;
              const a = rayBaseAng + fan;
              const len = dist * 1.18 * reach;
              const ex = src.x + Math.cos(a) * len;
              const ey = src.y + Math.sin(a) * len;
              const spread = (12 + (i % 3) * 6) * scaleMult;
              const px = -Math.sin(a) * spread;
              const py = Math.cos(a) * spread;

              const rayGrad = ctx.createLinearGradient(src.x, src.y, ex, ey);
              rayGrad.addColorStop(0, '#ffffff');
              rayGrad.addColorStop(0.55, prismColors[i % prismColors.length]);
              rayGrad.addColorStop(1, 'rgba(255,255,255,0)');

              ctx.fillStyle = rayGrad;
              ctx.beginPath();
              ctx.moveTo(src.x, src.y);
              ctx.lineTo(ex + px, ey + py);
              ctx.lineTo(ex - px, ey - py);
              ctx.closePath();
              ctx.fill();
            }
            ctx.restore();
          }

          if (p >= 0.32) {
            const ip = (p - 0.32) / 0.68;
            const eIp = easeOutCubic(ip);
            drawImpactDetonation(ctx, dst.x, dst.y, ip, 72 * scaleMult, '#ec4899', '#f9a8d4', '#ffffff', 12);
            for (let s = 0; s < 10; s++) {
              const ang = (s * Math.PI * 2) / 10 + ip * 1.5;
              const rad = (16 + eIp * 54) * scaleMult;
              drawFourPointStar(
                ctx,
                dst.x + Math.cos(ang) * rad,
                dst.y + Math.sin(ang) * rad * 0.78,
                (11 - ip * 5) * scaleMult,
                prismColors[s % prismColors.length],
                undefined,
                ang,
                '#f9a8d4'
              );
            }
          }
          ctx.restore();
          break;
        }

        case 'Electric': {
          if (isZ) {
            // Gigavolt Havoc (Z): raging golden storm vortex -> 5 colossal sky-to-earth thunderbolts + blinding plasma nova
            const stormA = p > 0.82 ? (1 - p) / 0.18 : Math.min(1, p * 4);
            const cloudY = dst.y - 134;
            ctx.save();
            ctx.globalAlpha = stormA;
            ctx.shadowColor = '#facc15';
            ctx.shadowBlur = 24;
            [-42, -16, 14, 42, 0].forEach((ox, idx) => {
              ctx.fillStyle = idx % 2 === 0 ? '#0f172a' : '#1e293b';
              ctx.beginPath();
              ctx.arc(dst.x + ox * scaleMult, cloudY + (idx % 2) * 8, (28 + (idx % 3) * 6) * scaleMult, 0, Math.PI * 2);
              ctx.fill();
            });
            ctx.restore();
            if (p >= 0.14 && p <= 0.82) {
              const bp = (p - 0.14) / 0.68;
              const reach = easeOutCubic(Math.min(1, bp * 2.5));
              for (let b = 0; b < 5; b++) {
                const startX = b < 2 ? src.x : dst.x + (b - 3) * 26;
                const startY = b < 2 ? src.y : cloudY;
                ctx.save();
                ctx.globalAlpha = bp > 0.7 ? (1 - bp) / 0.3 : 1;
                ctx.shadowColor = '#facc15';
                ctx.shadowBlur = 26;
                ctx.lineCap = 'round';
                ctx.strokeStyle = b === 2 ? '#fde047' : '#f59e0b';
                ctx.lineWidth = (b === 2 ? 12 : 6) * scaleMult;
                ctx.beginPath();
                ctx.moveTo(startX, startY);
                for (let s = 1; s <= 7; s++) {
                  const f = (s / 7) * reach;
                  ctx.lineTo(startX + (dst.x - startX) * f + Math.sin(p * 38 + s * 3 + b) * 18 * Math.sin((s / 7) * Math.PI), startY + (dst.y - startY) * f);
                }
                ctx.stroke();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = (b === 2 ? 4.8 : 2.2) * scaleMult;
                ctx.stroke();
                ctx.restore();
              }
            }
            if (p >= 0.36) {
              const ip = (p - 0.36) / 0.64;
              drawImpactDetonation(ctx, dst.x, dst.y, ip, 98 * scaleMult, '#ca8a04', '#fde047', '#ffffff', 18);
            }
            break;
          }
          // Distinct move-specific Electric VFX: Thunder / Bolt Strike / Wild Charge & Spark / Volt Switch / Thunder Fang / Thunderbolt
          const isThunder = moveKey === 'thunder';
          const isBoltStrike = /boltstrike/.test(moveKey);
          const isWildCharge = /wildcharge|spark/.test(moveKey);
          const isVoltSwitch = /voltswitch/.test(moveKey);
          const isFang = /thunderfang/.test(moveKey);

          if (isThunder) {
            // Dark storm thunderhead forms directly over dst -> colossal sky-to-earth lightning pillar + crackling ground surge
            const cloudAlpha = p > 0.8 ? (1 - p) / 0.2 : Math.min(1, p * 4);
            const cloudY = dst.y - 122;
            ctx.save();
            ctx.globalAlpha = cloudAlpha;
            ctx.shadowColor = '#facc15';
            ctx.shadowBlur = 18;
            [-30, 0, 32, -16, 18].forEach((ox, idx) => {
              const oy = idx >= 3 ? -12 : 4;
              ctx.fillStyle = idx % 2 === 0 ? '#1e293b' : '#334155';
              ctx.beginPath();
              ctx.arc(dst.x + ox * scaleMult, cloudY + oy, (24 + (idx % 2) * 8) * scaleMult, 0, Math.PI * 2);
              ctx.fill();
            });
            ctx.restore();

            if (p >= 0.16 && p <= 0.78) {
              const bp = (p - 0.16) / 0.62;
              const reach = easeOutCubic(Math.min(1, bp * 2.6));
              const strikeY = cloudY + (dst.y + 18 - cloudY) * reach;
              for (let b = 0; b < 3; b++) {
                const spread = (b - 1) * 18;
                ctx.save();
                ctx.globalAlpha = bp > 0.68 ? (1 - bp) / 0.32 : 1;
                ctx.shadowColor = '#facc15';
                ctx.shadowBlur = 24;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.strokeStyle = b === 1 ? '#fde047' : '#fbbf24';
                ctx.lineWidth = (b === 1 ? 10 : 4) * scaleMult;
                ctx.beginPath();
                ctx.moveTo(dst.x + spread * 0.4, cloudY);
                for (let s = 1; s <= 7; s++) {
                  const f = s / 7;
                  const jx = Math.sin(p * 34 + s * 3.1 + b * 2) * 16 * Math.sin(f * Math.PI);
                  ctx.lineTo(dst.x + jx + spread * (1 - f * 0.5), cloudY + (strikeY - cloudY) * f);
                }
                ctx.stroke();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = (b === 1 ? 4.2 : 1.8) * scaleMult;
                ctx.stroke();
                ctx.restore();
              }
            }

            if (p >= 0.32) {
              const ip = (p - 0.32) / 0.68;
              drawImpactDetonation(ctx, dst.x, dst.y + 4, ip, 78 * scaleMult, '#ca8a04', '#fde047', '#ffffff', 14);
            }
            break;
          }

          if (isBoltStrike) {
            // Zekrom Bolt Strike: obsidian-cobalt & golden-cyan electrified spearhead dash + colossal lightning explosion
            if (p < 0.52) {
              const tp = easeInOutSine(p / 0.52);
              const px = src.x + dx * tp;
              const py = src.y + dy * tp;
              const ang = Math.atan2(dy, dx);
              ctx.save();
              ctx.shadowColor = '#38bdf8';
              ctx.shadowBlur = 22;
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.strokeStyle = '#1d4ed8';
              ctx.lineWidth = 10 * scaleMult;
              ctx.beginPath();
              ctx.moveTo(src.x, src.y);
              for (let s = 1; s <= 6; s++) {
                const f = s / 6;
                const jx = Math.sin(p * 36 + s * 3) * 14 * Math.sin(f * Math.PI);
                ctx.lineTo(src.x + (px - src.x) * f + nx * jx, src.y + (py - src.y) * f + ny * jx);
              }
              ctx.stroke();
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 3.8 * scaleMult;
              ctx.stroke();
              ctx.restore();
              drawLanceChevron(ctx, px, py, ang, 48 * scaleMult, 22 * scaleMult, '#1e3a8a', '#38bdf8', '#fef08a', true);
            }
            if (p >= 0.4) {
              const ip = (p - 0.4) / 0.6;
              drawImpactDetonation(ctx, dst.x, dst.y, ip, 82 * scaleMult, '#1e40af', '#38bdf8', '#fef08a', 14);
            }
            break;
          }

          if (isWildCharge) {
            // Wild Charge / Spark: high-speed electrified golden Mach shroud + static lightning bolts
            if (p < 0.54) {
              const headP = easeInOutSine(Math.min(1, p / 0.48));
              const tailP = easeInOutSine(Math.max(0, (p - 0.14) / 0.36));
              const ctrlX = (src.x + dst.x) * 0.5 - nx * 30;
              const ctrlY = (src.y + dst.y) * 0.5 - 34;
              const head = quadPoint(src.x, src.y, ctrlX, ctrlY, dst.x, dst.y, headP);
              const prev = quadPoint(src.x, src.y, ctrlX, ctrlY, dst.x, dst.y, Math.max(0, headP - 0.04));
              const dashAng = Math.atan2(head.y - prev.y, head.x - prev.x);
              ctx.save();
              ctx.shadowColor = '#facc15';
              ctx.shadowBlur = 18;
              ctx.lineCap = 'round';
              ctx.strokeStyle = '#eab308';
              ctx.lineWidth = 10 * scaleMult;
              ctx.beginPath();
              for (let i = 0; i <= 18; i++) {
                const t = tailP + (headP - tailP) * (i / 18);
                const pt = quadPoint(src.x, src.y, ctrlX, ctrlY, dst.x, dst.y, t);
                const jitter = Math.sin(i * 3.1 + p * 34) * 7;
                if (i === 0) ctx.moveTo(pt.x + nx * jitter, pt.y + ny * jitter);
                else ctx.lineTo(pt.x + nx * jitter, pt.y + ny * jitter);
              }
              ctx.stroke();
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 3.5 * scaleMult;
              ctx.stroke();
              ctx.restore();
              drawLanceChevron(ctx, head.x, head.y, dashAng, 40 * scaleMult, 19 * scaleMult, '#ca8a04', '#fde047', '#ffffff', true);
            }
            if (p >= 0.38) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.38) / 0.62, 66 * scaleMult, '#ca8a04', '#fde047', '#ffffff', 12);
            }
            break;
          }

          if (isFang) {
            drawBiteJaws(ctx, dst.x, dst.y, p, scaleMult, '#eab308', '#ffffff', '#facc15');
            if (p >= 0.4) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.4) / 0.6, 56 * scaleMult, '#ca8a04', '#fde047', '#ffffff', 10);
            }
            break;
          }

          // Thunderbolt / Volt Switch / Thunder Shock: high-voltage charge flare + multi-forked bolts (+ pivot return on Volt Switch)
          if (p < 0.24) {
            const cp = Math.sin((p / 0.24) * Math.PI);
            drawFourPointStar(ctx, src.x, src.y, cp * 28 * scaleMult, '#ffffff', '#ca8a04', p * 12, '#fde047');
          }

          if (p >= 0.1 && p <= 0.72) {
            const bp = (p - 0.1) / 0.62;
            const reach = easeOutCubic(Math.min(1, bp * 2.2));
            const alpha = bp > 0.62 ? (1 - bp) / 0.38 : 1;
            const endX = src.x + dx * reach;
            const endY = src.y + dy * reach;

            for (let bolt = 0; bolt < 3; bolt++) {
              const offsetSpread = (bolt - 1) * 16;
              const pts: { x: number; y: number }[] = [{ x: src.x, y: src.y }];
              const segs = 9;
              for (let s = 1; s < segs; s++) {
                const frac = s / segs;
                const env = Math.sin(frac * Math.PI);
                const jitter = Math.sin(bp * 24 + s * 2.7 + bolt * 2.1) * 18 * env + offsetSpread * env;
                pts.push({
                  x: src.x + (endX - src.x) * frac + nx * jitter,
                  y: src.y + (endY - src.y) * frac + ny * jitter,
                });
              }
              pts.push({ x: endX, y: endY });

              ctx.save();
              ctx.globalAlpha = alpha * (bolt === 1 ? 1 : 0.8);
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.shadowColor = '#facc15';
              ctx.shadowBlur = bolt === 1 ? 20 : 12;

              if (bolt === 1) {
                ctx.strokeStyle = pal.outline;
                ctx.lineWidth = 10 * scaleMult;
                ctx.beginPath();
                pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
                ctx.stroke();
              }
              ctx.strokeStyle = pal.secondary;
              ctx.lineWidth = (bolt === 1 ? 6 : 3.4) * scaleMult;
              ctx.beginPath();
              pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
              ctx.stroke();

              ctx.strokeStyle = pal.core;
              ctx.lineWidth = (bolt === 1 ? 2.6 : 1.5) * scaleMult;
              ctx.stroke();
              ctx.restore();
            }
          }

          if (p >= 0.34) {
            const ip = (p - 0.34) / 0.66;
            const eIp = easeOutCubic(ip);
            drawImpactDetonation(ctx, dst.x, dst.y, ip, 58 * scaleMult, '#ca8a04', '#fde047', '#ffffff', 10);
            ctx.save();
            ctx.globalAlpha = ip > 0.65 ? (1 - ip) / 0.35 : 1;
            for (let i = 0; i < 10; i++) {
              const ang = (i * Math.PI * 2) / 10 + ip * 3.2;
              const rad = (14 + eIp * 44) * scaleMult;
              drawFourPointStar(
                ctx,
                dst.x + Math.cos(ang) * rad,
                dst.y + Math.sin(ang) * rad * 0.72,
                (8 - ip * 3.5) * scaleMult,
                i % 2 === 0 ? pal.core : pal.secondary,
                pal.outline,
                ang,
                pal.glow
              );
            }
            ctx.restore();
          }

          if (isVoltSwitch) {
            drawPivotReturnSpark(ctx, dst, src, p, scaleMult, '#fde047', '#ffffff');
          }
          break;
        }

        case 'Fire': {
          if (isZ) {
            // Inferno Overdrive (Z): Titanic swirling sun-magma sphere plunging from the heavens into volcanic detonation
            const sunY = dst.y - 148 + easeInOutSine(Math.min(1, p / 0.54)) * 148;
            const sunX = src.x + dx * (0.45 + 0.55 * easeInOutSine(Math.min(1, p / 0.54)));
            if (p < 0.6) {
              drawSwirlingEnergySphere(ctx, sunX, sunY, (28 + Math.sin(p * Math.PI) * 16) * scaleMult, p * 22, {
                voidCore: '#b91c1c',
                midGlow: '#f97316',
                rimBright: '#fef08a',
                auraColor: 'rgba(251, 146, 60, 0.9)',
                armCount: 8,
              });
            }
            if (p >= 0.4) {
              const ip = (p - 0.4) / 0.6;
              drawImpactDetonation(ctx, dst.x, dst.y, ip, 98 * scaleMult, '#991b1b', '#f97316', '#fef9c3', 18);
            }
            break;
          }
          const isFireBlast = /fireblast/.test(moveKey);
          const isBlueFlare = /blueflare/.test(moveKey);
          const isFireFang = /firefang/.test(moveKey);
          const isHeatWave = /heatwave|overheat/.test(moveKey);
          const isCharge = /flareblitz|flamewheel/.test(moveKey);

          const cOuter = isBlueFlare ? '#1d4ed8' : '#dc2626';
          const cMid = isBlueFlare ? '#38bdf8' : '#fb923c';
          const cCore = isBlueFlare ? '#e0f2fe' : '#fef9c3';

          if (isFireFang) {
            drawBiteJaws(ctx, dst.x, dst.y, p, scaleMult, '#dc2626', '#fef08a', '#f97316');
            if (p >= 0.38) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.38) / 0.62, 58 * scaleMult, cOuter, cMid, cCore, 10);
            break;
          }

          if (isFireBlast) {
            // High-velocity fire stream igniting into the iconic blazing 5-point Daimonji fire star over dst!
            if (p < 0.42) {
              drawLayeredBeam(ctx, src, dst, p, scaleMult, '#dc2626', '#fb923c', '#fef9c3', {
                startDelay: 0,
                endTime: 0.42,
                baseWidth: 10,
                flareRatio: 1.55,
                ringCount: 2,
                waveAmp: 4,
              });
            }
            if (p >= 0.28) {
              const fp = (p - 0.28) / 0.72;
              const rad = (20 + easeOutBack(Math.min(1, fp * 1.4)) * 44) * scaleMult;
              ctx.save();
              ctx.globalAlpha = fp > 0.7 ? (1 - fp) / 0.3 : 1;
              ctx.shadowColor = '#f97316';
              ctx.shadowBlur = 22;
              ctx.lineCap = 'round';
              const arms = [-Math.PI / 2, -0.25, Math.PI + 0.25, Math.PI * 0.33, Math.PI * 0.67];
              ctx.strokeStyle = '#ef4444';
              ctx.lineWidth = 14 * scaleMult;
              arms.forEach((a) => {
                ctx.beginPath();
                ctx.moveTo(dst.x, dst.y);
                ctx.lineTo(dst.x + Math.cos(a) * rad, dst.y + Math.sin(a) * rad);
                ctx.stroke();
              });
              ctx.strokeStyle = '#fef08a';
              ctx.lineWidth = 5.5 * scaleMult;
              arms.forEach((a) => {
                ctx.beginPath();
                ctx.moveTo(dst.x, dst.y);
                ctx.lineTo(dst.x + Math.cos(a) * rad * 0.92, dst.y + Math.sin(a) * rad * 0.92);
                ctx.stroke();
              });
              ctx.restore();
              drawImpactDetonation(ctx, dst.x, dst.y, fp, 74 * scaleMult, cOuter, cMid, cCore, 12);
            }
            break;
          }

          if (isHeatWave) {
            drawSonicCrescents(ctx, src, dst, p, scaleMult * 1.15, '#dc2626', '#fb923c', '#fef9c3', 6);
            if (p >= 0.34) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.34) / 0.66, 76 * scaleMult, cOuter, cMid, cCore, 14);
            }
            break;
          }

          if (isCharge) {
            const headP = easeInOutSine(Math.min(1, p / 0.5));
            const px = src.x + dx * headP;
            const py = src.y + dy * headP - Math.sin(headP * Math.PI) * 18;
            if (p < 0.54) {
              if (/flamewheel/.test(moveKey)) {
                // Flame Wheel: serrated spinning blazing fire-ring slicing toward dst
                ctx.save();
                ctx.translate(px, py);
                ctx.rotate(p * 22);
                ctx.shadowColor = '#f97316';
                ctx.shadowBlur = 18;
                ctx.strokeStyle = '#ef4444';
                ctx.lineWidth = 7 * scaleMult;
                ctx.beginPath();
                ctx.arc(0, 0, 22 * scaleMult, 0, Math.PI * 2);
                ctx.stroke();
                ctx.strokeStyle = '#fef08a';
                ctx.lineWidth = 3 * scaleMult;
                ctx.stroke();
                for (let f = 0; f < 6; f++) {
                  const a = (f * Math.PI) / 3;
                  ctx.fillStyle = f % 2 === 0 ? '#fb923c' : '#fef08a';
                  ctx.beginPath();
                  ctx.moveTo(Math.cos(a - 0.25) * 20 * scaleMult, Math.sin(a - 0.25) * 20 * scaleMult);
                  ctx.lineTo(Math.cos(a + 0.18) * 34 * scaleMult, Math.sin(a + 0.18) * 34 * scaleMult);
                  ctx.lineTo(Math.cos(a + 0.35) * 20 * scaleMult, Math.sin(a + 0.35) * 20 * scaleMult);
                  ctx.closePath();
                  ctx.fill();
                }
                ctx.restore();
              } else {
                // Flare Blitz: roaring pointed flame cloak & fire ribbon trail
                const prev = Math.max(0, headP - 0.05);
                const prevX = src.x + dx * prev;
                const prevY = src.y + dy * prev - Math.sin(prev * Math.PI) * 18;
                const dashAng = Math.atan2(py - prevY, px - prevX);
                ctx.save();
                ctx.shadowColor = '#f97316';
                ctx.shadowBlur = 18;
                ctx.strokeStyle = '#ea580c';
                ctx.lineWidth = 10 * scaleMult;
                ctx.lineCap = 'round';
                ctx.beginPath();
                for (let s = 0; s <= 12; s++) {
                  const f = Math.max(0, headP - (1 - s / 12) * 0.34);
                  const rx = src.x + dx * f + nx * Math.sin(f * Math.PI * 6) * 8;
                  const ry = src.y + dy * f - Math.sin(f * Math.PI) * 18 + ny * Math.sin(f * Math.PI * 6) * 8;
                  if (s === 0) ctx.moveTo(rx, ry);
                  else ctx.lineTo(rx, ry);
                }
                ctx.stroke();
                ctx.restore();
                drawLanceChevron(ctx, px, py, dashAng, 48 * scaleMult, 23 * scaleMult, '#b91c1c', '#fb923c', '#fef9c3', true);
              }
            }
            if (p >= 0.36) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.36) / 0.64, 78 * scaleMult, cOuter, cMid, cCore, 14);
            }
            break;
          }

          // Flamethrower / Blue Flare / Ember: continuous roaring fire stream cone + flickering flame tongues
          drawLayeredBeam(ctx, src, dst, p, scaleMult, cOuter, cMid, cCore, {
            startDelay: 0.04,
            endTime: 0.72,
            baseWidth: /ember/.test(moveKey) ? 9 : 14,
            flareRatio: 1.9,
            ringCount: 3,
            waveAmp: 6,
          });

          if (p >= 0.38) {
            const ip = (p - 0.38) / 0.62;
            const eIp = easeOutCubic(ip);
            drawImpactDetonation(ctx, dst.x, dst.y, ip, 68 * scaleMult, cOuter, cMid, cCore, 10);
            ctx.save();
            ctx.globalAlpha = ip > 0.65 ? (1 - ip) / 0.35 : 1;
            for (let k = 0; k < 8; k++) {
              const ang = (k * Math.PI * 2) / 8 - Math.PI / 2 + ip * 0.8;
              const pr = (14 + eIp * 40) * scaleMult;
              const px = dst.x + Math.cos(ang) * pr * 0.88;
              const py = dst.y + Math.sin(ang) * pr * 0.68 - eIp * 18;
              ctx.save();
              ctx.translate(px, py);
              ctx.rotate(ang + Math.PI / 2);
              ctx.shadowColor = cMid;
              ctx.shadowBlur = 14;
              const fh = 24 * (1 - ip * 0.5) * scaleMult;
              ctx.beginPath();
              ctx.moveTo(0, -fh);
              ctx.quadraticCurveTo(fh * 0.58, 0, 0, fh * 0.55);
              ctx.quadraticCurveTo(-fh * 0.58, 0, 0, -fh);
              ctx.closePath();
              ctx.fillStyle = k % 2 === 0 ? cMid : cCore;
              ctx.fill();
              ctx.restore();
            }
            ctx.restore();
          }
          break;
        }

        case 'Water': {
          if (isZ) {
            // Hydro Vortex (Z): colossal spiraling aqua-cyan whirlpool vortex engulfing dst + erupting geyser burst
            const alpha = p > 0.82 ? (1 - p) / 0.18 : 1;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 22;
            for (let ring = 0; ring < 7; ring++) {
              const frac = ring / 6;
              const ry = dst.y + 24 - frac * 124 * scaleMult;
              const rx = (20 + frac * 54) * scaleMult;
              ctx.strokeStyle = ring % 2 === 0 ? '#38bdf8' : '#e0f2fe';
              ctx.lineWidth = (4.2 - frac * 1.4) * scaleMult;
              ctx.beginPath();
              ctx.ellipse(dst.x + Math.sin(p * 24 + ring) * 10, ry, rx, rx * 0.34, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.restore();
            if (p >= 0.42) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.42) / 0.58, 96 * scaleMult, '#0369a1', '#38bdf8', '#f0f9ff', 18);
            }
            break;
          }
          const isShuriken = /shuriken/.test(moveKey);
          const isSurf = /surf/.test(moveKey);
          const isWaterfall = /waterfall/.test(moveKey);
          const isScald = /scald/.test(moveKey);
          const isBubble = /bubble/.test(moveKey);
          const isDashWater = /aquajet|liquidation/.test(moveKey);

          if (isShuriken) {
            for (let i = 0; i < 3; i++) {
              const sp = clamp01((p - i * 0.09) / 0.5);
              if (sp <= 0 || sp >= 1) continue;
              const t = easeOutCubic(sp);
              const bx = src.x + dx * t + (i - 1) * 14 * Math.sin(t * Math.PI);
              const by = src.y + dy * t - Math.sin(t * Math.PI) * 14;
              drawFourPointStar(ctx, bx, by, 18 * scaleMult, '#38bdf8', '#0c4a6e', sp * 16 + i, '#38bdf8');
              drawFourPointStar(ctx, bx, by, 9 * scaleMult, '#ffffff', undefined, sp * 16 + i);
            }
            if (p >= 0.4) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.4) / 0.6, 56 * scaleMult, '#0284c7', '#38bdf8', '#f0f9ff', 10);
            break;
          }

          if (isSurf) {
            // Sweeping Ocean Tidal Wave across arena + crashing white foam crest over dst
            const tp = easeInOutSine(Math.min(1, p / 0.72));
            const wx = src.x + dx * tp;
            const wy = src.y + dy * tp;
            if (p < 0.82) {
              ctx.save();
              ctx.globalAlpha = p > 0.64 ? (0.82 - p) / 0.18 : 0.92;
              ctx.shadowColor = '#38bdf8';
              ctx.shadowBlur = 18;
              const waveH = (44 + Math.sin(tp * Math.PI) * 28) * scaleMult;
              ctx.fillStyle = 'rgba(2, 132, 199, 0.75)';
              ctx.beginPath();
              ctx.moveTo(wx - 68 * scaleMult, wy + 24);
              ctx.quadraticCurveTo(wx - 12, wy - waveH, wx + 46 * scaleMult, wy - waveH * 0.4);
              ctx.quadraticCurveTo(wx + 24, wy + 18, wx + 68 * scaleMult, wy + 24);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = '#f0f9ff';
              ctx.lineWidth = 4 * scaleMult;
              ctx.stroke();
              ctx.restore();
            }
            if (p >= 0.42) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.42) / 0.58, 72 * scaleMult, '#0284c7', '#38bdf8', '#f0f9ff', 12);
            break;
          }

          if (isWaterfall) {
            // Classic Pokémon Waterfall: towering vertical roaring torrent curtain crashing down onto dst + churning foam & splash ripples!
            const riseP = easeOutCubic(Math.min(1, p / 0.3));
            const fade = p > 0.78 ? (1 - p) / 0.22 : 1;
            const colW = 76 * scaleMult;
            const topY = dst.y - 148 * scaleMult;
            const baseY = dst.y + 24;
            const curTopY = baseY - (baseY - topY) * riseP;

            ctx.save();
            ctx.globalAlpha = fade;
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 20;

            // Deep translucent ocean torrent wall
            const wfGrad = ctx.createLinearGradient(dst.x, curTopY, dst.x, baseY);
            wfGrad.addColorStop(0, 'rgba(224, 242, 254, 0.92)');
            wfGrad.addColorStop(0.28, 'rgba(56, 189, 248, 0.85)');
            wfGrad.addColorStop(0.82, 'rgba(2, 132, 199, 0.88)');
            wfGrad.addColorStop(1, 'rgba(240, 249, 255, 0.95)');
            ctx.fillStyle = wfGrad;
            ctx.beginPath();
            ctx.moveTo(dst.x - colW * 0.45, curTopY);
            ctx.quadraticCurveTo(dst.x, curTopY - 14 * scaleMult, dst.x + colW * 0.45, curTopY);
            ctx.lineTo(dst.x + colW * 0.54, baseY);
            ctx.lineTo(dst.x - colW * 0.54, baseY);
            ctx.closePath();
            ctx.fill();

            // Vertical rushing waterfall foam curtains plunging downward
            ctx.lineCap = 'round';
            for (let s = 0; s < 9; s++) {
              const sx = dst.x + ((s - 4) / 4) * colW * 0.42;
              const flow = (p * 3.8 + s * 0.17) % 1;
              const sy1 = curTopY + flow * (baseY - curTopY) * 0.65;
              const sy2 = Math.min(baseY, sy1 + 42 * scaleMult);
              ctx.strokeStyle = s % 2 === 0 ? '#ffffff' : '#bae6fd';
              ctx.lineWidth = (s % 2 === 0 ? 4.2 : 2.6) * scaleMult;
              ctx.beginPath();
              ctx.moveTo(sx, sy1);
              ctx.lineTo(sx, sy2);
              ctx.stroke();
            }

            // Frothy crashing foam arch & splash crests at base
            for (let c = -3; c <= 3; c++) {
              const fx = dst.x + c * 15 * scaleMult;
              const fy = baseY - Math.abs(Math.sin(p * 16 + c)) * 12 * scaleMult;
              ctx.fillStyle = c % 2 === 0 ? 'rgba(240, 249, 255, 0.92)' : 'rgba(186, 230, 253, 0.85)';
              ctx.beginPath();
              ctx.ellipse(fx, fy, 15 * scaleMult, 9 * scaleMult, 0, 0, Math.PI * 2);
              ctx.fill();
            }

            // Concentric splashing ripples under dst
            for (let r = 0; r < 3; r++) {
              const rp = clamp01((p - 0.18 - r * 0.14) / 0.72);
              if (rp <= 0) continue;
              const er = easeOutCubic(rp);
              ctx.strokeStyle = r === 0 ? '#ffffff' : '#7dd3fc';
              ctx.lineWidth = (3.4 - rp * 2) * scaleMult;
              ctx.beginPath();
              ctx.ellipse(dst.x, baseY, (24 + er * 68) * scaleMult, (8 + er * 24) * scaleMult, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.restore();

            if (p >= 0.28) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.28) / 0.72, 68 * scaleMult, '#0284c7', '#38bdf8', '#f0f9ff', 12);
            }
            break;
          }

          if (isBubble) {
            // Iridescent pressurized bubble barrage popping at dst
            for (let b = 0; b < 9; b++) {
              const bp = clamp01((p - b * 0.05) / 0.48);
              if (bp <= 0 || bp >= 1) continue;
              const t = easeInOutSine(bp);
              const bx = src.x + dx * t + Math.sin(b * 2.1 + t * 6) * 18;
              const by = src.y + dy * t - Math.sin(t * Math.PI) * (16 + (b % 3) * 10);
              const r = (8 + (b % 3) * 4) * scaleMult;
              ctx.save();
              ctx.strokeStyle = '#bae6fd';
              ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(bx, by, r, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.arc(bx - r * 0.32, by - r * 0.32, r * 0.25, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            if (p >= 0.4) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.4) / 0.6, 56 * scaleMult, '#0284c7', '#7dd3fc', '#ffffff', 10);
            break;
          }

          if (isDashWater) {
            // Aqua Jet / Liquidation: sleek hydrodynamic V-wake + pointed water spearhead lance (no ball!)
            if (p < 0.54) {
              const headP = easeInOutSine(Math.min(1, p / 0.48));
              const tailP = easeInOutSine(Math.max(0, (p - 0.16) / 0.34));
              const px = src.x + dx * headP;
              const py = src.y + dy * headP;
              const ang = Math.atan2(dy, dx);
              ctx.save();
              ctx.shadowColor = '#38bdf8';
              ctx.shadowBlur = 18;
              ctx.lineCap = 'round';
              for (let w = -1; w <= 1; w += 2) {
                ctx.strokeStyle = w === -1 ? '#0284c7' : '#e0f2fe';
                ctx.lineWidth = (w === -1 ? 8 : 4) * scaleMult;
                ctx.beginPath();
                for (let s = 0; s <= 14; s++) {
                  const f = tailP + (headP - tailP) * (s / 14);
                  const hel = Math.sin(f * Math.PI * 5 + p * 18) * 14 * w;
                  const wx = src.x + dx * f + nx * hel;
                  const wy = src.y + dy * f + ny * hel;
                  if (s === 0) ctx.moveTo(wx, wy);
                  else ctx.lineTo(wx, wy);
                }
                ctx.stroke();
              }
              ctx.restore();
              drawLanceChevron(ctx, px, py, ang, 46 * scaleMult, 21 * scaleMult, '#0369a1', '#38bdf8', '#f0f9ff', true);
            }
            if (p >= 0.36) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.36) / 0.64, 64 * scaleMult, '#0284c7', '#38bdf8', '#f0f9ff', 12);
            break;
          }

          // Hydro Pump / Scald / Water Gun: Continuous pressurized water torrent beam (+ steam for Scald) + splash ripples
          drawLayeredBeam(ctx, src, dst, p, scaleMult, '#0284c7', isScald ? '#7dd3fc' : '#38bdf8', '#f0f9ff', {
            startDelay: 0.04,
            endTime: 0.72,
            baseWidth: /watergun/.test(moveKey) ? 9 : 15,
            flareRatio: 1.85,
            ringCount: 4,
            waveAmp: 5,
          });

          if (p >= 0.38) {
            const ip = (p - 0.38) / 0.62;
            const eIp = easeOutCubic(ip);
            const alpha = ip > 0.68 ? (1 - ip) / 0.32 : 1;
            drawImpactDetonation(ctx, dst.x, dst.y, ip, 64 * scaleMult, '#0284c7', isScald ? '#7dd3fc' : '#38bdf8', '#f0f9ff', 10);
            ctx.save();
            ctx.globalAlpha = alpha;
            for (let rIdx = 0; rIdx < 3; rIdx++) {
              const rp = clamp01(ip - rIdx * 0.13);
              if (rp <= 0) continue;
              const er = easeOutCubic(rp);
              ctx.strokeStyle = rIdx === 0 ? '#ffffff' : '#38bdf8';
              ctx.shadowColor = '#38bdf8';
              ctx.shadowBlur = 10;
              ctx.lineWidth = 2.8 - rIdx * 0.5;
              ctx.beginPath();
              ctx.ellipse(dst.x, dst.y + 18, (18 + er * 62) * scaleMult, (7 + er * 22) * scaleMult, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
            if (isScald) {
              for (let st = 0; st < 6; st++) {
                ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
                ctx.beginPath();
                ctx.arc(dst.x + Math.sin(st * 2.1) * 28, dst.y - eIp * (24 + st * 7), (10 - ip * 4) * scaleMult, 0, Math.PI * 2);
                ctx.fill();
              }
            }
            ctx.restore();
          }
          break;
        }

        case 'Grass': {
          if (isZ) {
            // Bloom Doom (Z): giant emerald-rose lotus petals blossoming around dst + solar floral nova
            const bloomR = easeOutCubic(Math.min(1, p / 0.5)) * 78 * scaleMult;
            ctx.save();
            ctx.globalAlpha = p > 0.82 ? (1 - p) / 0.18 : 1;
            ctx.shadowColor = '#4ade80';
            ctx.shadowBlur = 20;
            for (let k = 0; k < 8; k++) {
              const a = (k * Math.PI) / 4 + p * 2.2;
              ctx.save();
              ctx.translate(dst.x + Math.cos(a) * bloomR * 0.55, dst.y + Math.sin(a) * bloomR * 0.42);
              ctx.rotate(a);
              ctx.fillStyle = k % 2 === 0 ? 'rgba(74, 222, 128, 0.85)' : 'rgba(244, 114, 182, 0.85)';
              ctx.beginPath();
              ctx.ellipse(0, 0, 26 * scaleMult, 12 * scaleMult, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#fef9c3';
              ctx.lineWidth = 2;
              ctx.stroke();
              ctx.restore();
            }
            ctx.restore();
            if (p >= 0.4) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.4) / 0.6, 94 * scaleMult, '#15803d', '#4ade80', '#fef08a', 16);
            }
            break;
          }
          const isDrain = /gigadrain|absorb/.test(moveKey);
          const isSolar = /solarbeam/.test(moveKey);
          const isVine = /vinewhip/.test(moveKey);
          const isBlade = /leafblade/.test(moveKey);
          const isBall = /energyball/.test(moveKey);

          if (isVine) {
            for (let v = -1; v <= 1; v += 2) {
              const vp = clamp01((p - (v === 1 ? 0.1 : 0)) / 0.65);
              if (vp <= 0 || vp >= 1) continue;
              const reach = easeOutCubic(Math.min(1, vp * 1.9));
              ctx.save();
              ctx.globalAlpha = vp > 0.7 ? (1 - vp) / 0.3 : 1;
              ctx.shadowColor = '#22c55e';
              ctx.shadowBlur = 14;
              ctx.strokeStyle = '#15803d';
              ctx.lineWidth = 8 * scaleMult;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(src.x, src.y);
              for (let s = 1; s <= 12; s++) {
                const f = (s / 12) * reach;
                const snap = Math.sin(f * Math.PI * 2.5 - vp * 10) * 28 * v * (1 - f * 0.35);
                ctx.lineTo(src.x + dx * f + nx * snap, src.y + dy * f + ny * snap);
              }
              ctx.stroke();
              ctx.strokeStyle = '#86efac';
              ctx.lineWidth = 3 * scaleMult;
              ctx.stroke();
              ctx.restore();
            }
            if (p >= 0.36) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.36) / 0.64, 54 * scaleMult, '#16a34a', '#4ade80', '#fef9c3', 10);
            break;
          }

          if (isSolar) {
            // Solar Beam: Converging golden sunrays at src -> continuous blazing emerald-gold solar laser beam
            if (p < 0.32) {
              const cp = Math.sin((p / 0.32) * Math.PI);
              drawFourPointStar(ctx, src.x, src.y - 10, cp * 32 * scaleMult, '#ffffff', '#ca8a04', p * 6, '#facc15');
            }
            drawLayeredBeam(ctx, { x: src.x, y: src.y - 8 }, dst, p, scaleMult, '#16a34a', '#bef264', '#ffffff', {
              startDelay: 0.12,
              endTime: 0.8,
              baseWidth: 14,
              flareRatio: 1.9,
              ringCount: 4,
              waveAmp: 3,
            });
            if (p >= 0.34) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.34) / 0.66, 74 * scaleMult, '#16a34a', '#4ade80', '#fef08a', 14);
            break;
          }

          if (isBall) {
            if (p < 0.26) {
              drawSwirlingEnergySphere(ctx, src.x, src.y, (10 + easeOutCubic(p / 0.24) * 18) * scaleMult, p * 16, {
                voidCore: '#15803d',
                midGlow: '#4ade80',
                rimBright: '#fef9c3',
                auraColor: 'rgba(74, 222, 128, 0.72)',
              });
            }
            if (p >= 0.18 && p <= 0.6) {
              const tp = easeInOutSine((p - 0.18) / 0.4);
              drawSwirlingEnergySphere(ctx, src.x + dx * tp, src.y + dy * tp, 25 * scaleMult, p * 20, {
                voidCore: '#15803d',
                midGlow: '#4ade80',
                rimBright: '#fef9c3',
                auraColor: 'rgba(74, 222, 128, 0.8)',
              });
            }
            if (p >= 0.46) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.46) / 0.54, 62 * scaleMult, '#16a34a', '#4ade80', '#fef9c3', 10);
            }
            break;
          }

          if (isBlade) {
            drawGlowingSlash(ctx, dst.x, dst.y - 6, 52 * scaleMult, -0.68, clamp01(p / 0.64), '#16a34a', '#fef9c3', 13 * scaleMult);
            drawGlowingSlash(ctx, dst.x, dst.y + 8, 48 * scaleMult, 0.55, clamp01((p - 0.12) / 0.62), '#4ade80', '#ffffff', 10 * scaleMult);
            if (p >= 0.34) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.34) / 0.66, 58 * scaleMult, '#16a34a', '#4ade80', '#fef9c3', 10);
            break;
          }

          // Giga Drain / Leaf Storm / Razor Leaf
          const leafCount = isDrain ? 6 : isZ ? 12 : 9;
          for (let i = 0; i < leafCount; i++) {
            const lp = clamp01((p - i * 0.04) / 0.52);
            if (lp <= 0 || lp >= 1) continue;
            const eL = easeInOutSine(lp);
            const curveSide = i % 2 === 0 ? 1 : -1;
            const ctrlX = (src.x + dst.x) * 0.5 + nx * (44 + (i % 3) * 14) * curveSide;
            const ctrlY = (src.y + dst.y) * 0.5 + ny * (44 + (i % 3) * 14) * curveSide - 22;
            const pt = quadPoint(src.x, src.y, ctrlX, ctrlY, dst.x, dst.y, eL);
            ctx.save();
            ctx.globalAlpha = lp > 0.8 ? (1 - lp) / 0.2 : Math.min(1, lp * 4);
            drawLeaf(ctx, pt.x, pt.y, 19 * scaleMult, Math.atan2(dy, dx) + lp * 10 * curveSide, pal);
            ctx.restore();
          }
          if (p >= 0.34) {
            const ip = (p - 0.34) / 0.66;
            const eIp = easeOutCubic(ip);
            drawImpactDetonation(ctx, dst.x, dst.y, ip, 58 * scaleMult, '#16a34a', '#4ade80', '#fef9c3', 10);
            ctx.save();
            ctx.globalAlpha = ip > 0.65 ? (1 - ip) / 0.35 : 1;
            for (let i = 0; i < 10; i++) {
              const ang = (i * Math.PI * 2) / 10 + ip * 1.8;
              const rad = (14 + eIp * 48) * scaleMult;
              drawLeaf(ctx, dst.x + Math.cos(ang) * rad, dst.y + Math.sin(ang) * rad * 0.68, 13 * (1 - ip * 0.4) * scaleMult, ang + Math.PI / 2, pal);
            }
            ctx.restore();
          }
          if (isDrain) {
            drawVitalityDrainOrbs(ctx, dst, src, p, scaleMult, '#4ade80', '#fef9c3', 7);
          }
          break;
        }

        case 'Ice': {
          if (isZ) {
            // Subzero Slammer (Z): towering cryo glacier spires slam down onto dst -> blinding absolute-zero ice shatter
            for (let c = 0; c < 6; c++) {
              const cp = clamp01((p - c * 0.05) / 0.56);
              if (cp <= 0) continue;
              const t = easeOutCubic(Math.min(1, cp * 1.35));
              const ix = dst.x + (c - 2.5) * 24 * scaleMult;
              const iy = dst.y - 170 + t * 176;
              ctx.save();
              ctx.globalAlpha = cp > 0.8 ? (1 - cp) / 0.2 : 1;
              drawIceCrystal(ctx, ix, iy, 15 * scaleMult, 44 * scaleMult, Math.PI, pal);
              ctx.restore();
            }
            if (p >= 0.42) {
              drawImpactDetonation(ctx, dst.x, dst.y + 4, (p - 0.42) / 0.58, 96 * scaleMult, '#0e7490', '#67e8f9', '#ffffff', 16);
            }
            break;
          }
          const isBlizzard = /blizzard/.test(moveKey);
          const isIcicle = /iciclecrash/.test(moveKey);
          const isIceFang = /icefang/.test(moveKey);

          if (isIceFang) {
            drawBiteJaws(ctx, dst.x, dst.y, p, scaleMult, '#0891b2', '#ffffff', '#67e8f9');
            if (p >= 0.4) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.4) / 0.6, 56 * scaleMult, '#0891b2', '#67e8f9', '#ffffff', 8);
            break;
          }

          if (isIcicle) {
            // Massive icicle stalactites plunging down from above dst
            for (let c = 0; c < 4; c++) {
              const cp = clamp01((p - c * 0.08) / 0.52);
              if (cp <= 0) continue;
              const t = easeOutCubic(Math.min(1, cp * 1.35));
              const ix = dst.x + (c - 1.5) * 26 * scaleMult;
              const iy = dst.y - 140 + t * 146;
              ctx.save();
              ctx.globalAlpha = cp > 0.78 ? (1 - cp) / 0.22 : 1;
              drawIceCrystal(ctx, ix, iy, 12 * scaleMult, 34 * scaleMult, Math.PI, pal);
              ctx.restore();
            }
            if (p >= 0.38) drawImpactDetonation(ctx, dst.x, dst.y + 8, (p - 0.38) / 0.62, 68 * scaleMult, '#0891b2', '#67e8f9', '#ffffff', 12);
            break;
          }

          if (isBlizzard) {
            // Howling diagonal snowstorm + spinning frost crystals around dst
            ctx.save();
            ctx.globalAlpha = p > 0.75 ? (1 - p) / 0.25 : 0.9;
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 2.5;
            for (let w = 0; w < 14; w++) {
              const offset = ((p * 2.4 + w * 0.13) % 1);
              const sx = dst.x - 130 + offset * 240;
              const sy = dst.y - 90 + (w % 5) * 32 + offset * 48;
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              ctx.lineTo(sx + 38, sy + 16);
              ctx.stroke();
            }
            ctx.restore();
            for (let c = 0; c < 8; c++) {
              const ang = (c * Math.PI) / 4 + p * 8;
              const rad = (24 + Math.sin(p * Math.PI) * 38) * scaleMult;
              drawIceCrystal(ctx, dst.x + Math.cos(ang) * rad, dst.y + Math.sin(ang) * rad * 0.65, 8 * scaleMult, 16 * scaleMult, ang, pal);
            }
            if (p >= 0.42) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.42) / 0.58, 70 * scaleMult, '#0891b2', '#67e8f9', '#ffffff', 12);
            break;
          }

          // Ice Beam / Ice Shard / Powder Snow: refracting cryo crystal shards + 6-branch frost mandala (no flat beam!)
          for (let i = 0; i < 8; i++) {
            const lp = clamp01((p - i * 0.045) / 0.48);
            if (lp <= 0 || lp >= 1) continue;
            const eL = easeOutCubic(lp);
            const sideOff = ((i % 3) - 1) * 14 * (1 - eL * 0.5);
            drawIceCrystal(
              ctx,
              src.x + nx * sideOff + dx * eL,
              src.y + ny * sideOff + dy * eL,
              8 * scaleMult,
              20 * scaleMult,
              Math.atan2(dy, dx) + Math.PI / 2,
              pal
            );
          }
          if (p >= 0.36) {
            const ip = (p - 0.36) / 0.64;
            const eIp = easeOutCubic(ip);
            const alpha = ip > 0.68 ? (1 - ip) / 0.32 : 1;
            drawImpactDetonation(ctx, dst.x, dst.y, ip, 60 * scaleMult, '#0891b2', '#67e8f9', '#ffffff', 8);
            ctx.save();
            ctx.globalAlpha = alpha;
            const mandalaR = (16 + eIp * 44) * scaleMult;
            ctx.translate(dst.x, dst.y);
            ctx.rotate(ip * 1.5);
            ctx.strokeStyle = '#ffffff';
            ctx.shadowColor = '#67e8f9';
            ctx.shadowBlur = 14;
            ctx.lineWidth = 2.6;
            for (let b = 0; b < 6; b++) {
              const a = (b * Math.PI) / 3;
              const bx = Math.cos(a) * mandalaR;
              const by = Math.sin(a) * mandalaR;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(bx, by);
              ctx.stroke();
              drawIceCrystal(ctx, bx, by, 5 * scaleMult, 11 * scaleMult, a + Math.PI / 2, pal);
            }
            ctx.restore();
          }
          break;
        }

        case 'Poison': {
          if (isZ) {
            // Acid Downpour (Z): toxic violet vortex beneath dst + rain of corrosive magenta spheres + mega detonation
            const vortexR = (28 + Math.sin(p * Math.PI) * 58) * scaleMult;
            ctx.save();
            ctx.globalAlpha = p > 0.82 ? (1 - p) / 0.18 : 0.88;
            ctx.fillStyle = 'rgba(147, 51, 234, 0.45)';
            ctx.strokeStyle = '#e879f9';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(dst.x, dst.y + 18, vortexR, vortexR * 0.36, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
            for (let d = 0; d < 7; d++) {
              const dp = clamp01((p - d * 0.05) / 0.48);
              if (dp <= 0 || dp >= 1) continue;
              const px = dst.x + (d - 3) * 20;
              const py = dst.y - 160 + easeOutCubic(dp) * 168;
              drawSwirlingEnergySphere(ctx, px, py, 14 * scaleMult, p * 18 + d, {
                voidCore: '#581c87',
                midGlow: '#e879f9',
                rimBright: '#fae8ff',
                auraColor: 'rgba(217, 70, 239, 0.8)',
                armCount: 3,
                invertCore: true,
              });
            }
            if (p >= 0.42) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.42) / 0.58, 94 * scaleMult, '#6b21a8', '#e879f9', '#fae8ff', 16);
            }
            break;
          }
          const isJab = /jab/.test(moveKey);
          if (isJab) {
            // Barbed venomous stinger needle lances thrusting into dst + toxic burst
            if (p < 0.54) {
              const tp = easeOutCubic(p / 0.48);
              const px = src.x + dx * tp;
              const py = src.y + dy * tp;
              const ang = Math.atan2(dy, dx);
              for (let j = -1; j <= 1; j++) {
                const jx = px + nx * j * 14;
                const jy = py + ny * j * 14;
                drawLanceChevron(ctx, jx, jy, ang, (j === 0 ? 44 : 32) * scaleMult, (j === 0 ? 15 : 10) * scaleMult, '#581c87', '#e879f9', '#fae8ff', j === 0);
              }
            }
            if (p >= 0.34) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.34) / 0.66, 60 * scaleMult, '#7e22ce', '#e879f9', '#fae8ff', 12);
            break;
          }

          // Sludge Bomb / Gunk Shot: Neon-magenta toxic spheres arcing into splash + bubbling poison cloud
          const orbCount = /gunkshot/.test(moveKey) ? 1 : 3;
          for (let g = 0; g < orbCount; g++) {
            const gp = clamp01((p - g * 0.08) / 0.5);
            if (gp <= 0 || gp >= 1) continue;
            const t = easeInOutSine(gp);
            const px = src.x + dx * t + (orbCount > 1 ? (g - 1) * 16 * Math.sin(t * Math.PI) : 0);
            const py = src.y + dy * t - Math.sin(t * Math.PI) * (58 + g * 12);
            drawSwirlingEnergySphere(ctx, px, py, (orbCount === 1 ? 26 : 14 + (g === 1 ? 4 : 0)) * scaleMult, p * 12 + g, {
              voidCore: '#581c87',
              midGlow: '#d946ef',
              rimBright: '#fae8ff',
              auraColor: 'rgba(217, 70, 239, 0.72)',
              armCount: 3,
              invertCore: true,
            });
          }
          if (p >= 0.42) {
            const ip = (p - 0.42) / 0.58;
            const eIp = easeOutCubic(ip);
            drawImpactDetonation(ctx, dst.x, dst.y, ip, 62 * scaleMult, '#7e22ce', '#e879f9', '#fae8ff', 10);
            ctx.save();
            ctx.globalAlpha = ip > 0.68 ? (1 - ip) / 0.32 : 1;
            ctx.shadowColor = '#d946ef';
            ctx.shadowBlur = 14;
            for (let b = 0; b < 10; b++) {
              const bx = dst.x + Math.sin(b * 2.3) * 40 * scaleMult;
              const by = dst.y + 16 - eIp * (26 + (b % 4) * 12);
              const br = (7 - ip * 2.5 + (b % 3)) * scaleMult;
              ctx.fillStyle = b % 2 === 0 ? '#e879f9' : '#9333ea';
              ctx.beginPath();
              ctx.arc(bx, by, Math.max(2, br), 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.arc(bx - br * 0.28, by - br * 0.28, br * 0.3, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
          break;
        }

        case 'Ground': {
          if (isZ) {
            // Tectonic Rage (Z): subterranean magma crust shatters beneath dst -> colossal molten earth pillars + volcanic burst
            const ip = clamp01((p - 0.08) / 0.9);
            ctx.save();
            ctx.globalAlpha = p > 0.82 ? (1 - p) / 0.18 : 1;
            ctx.shadowColor = '#f97316';
            ctx.shadowBlur = 22;
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(src.x, src.y + 18);
            ctx.lineTo(dst.x, dst.y + 18);
            ctx.stroke();
            [-42, -20, 0, 20, 42].forEach((ox, idx) => {
              const h = (idx === 2 ? 105 : idx === 1 || idx === 3 ? 76 : 54) * Math.sin(ip * Math.PI) * scaleMult;
              ctx.fillStyle = idx % 2 === 0 ? '#dc2626' : '#b45309';
              ctx.beginPath();
              ctx.moveTo(dst.x + ox - 14, dst.y + 22);
              ctx.lineTo(dst.x + ox, dst.y + 22 - h);
              ctx.lineTo(dst.x + ox + 14, dst.y + 22);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = '#fef08a';
              ctx.lineWidth = 2.2;
              ctx.stroke();
            });
            ctx.restore();
            if (p >= 0.4) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.4) / 0.6, 98 * scaleMult, '#9a3412', '#f59e0b', '#fef08a', 16);
            }
            break;
          }
          const isEarthPower = /earthpower/.test(moveKey);
          const isMud = /mud/.test(moveKey);

          if (isMud) {
            for (let m = 0; m < 4; m++) {
              const mp = clamp01((p - m * 0.06) / 0.48);
              if (mp <= 0 || mp >= 1) continue;
              const t = easeInOutSine(mp);
              drawBoulíder(ctx, src.x + dx * t, src.y + dy * t - Math.sin(t * Math.PI) * 32, 9 * scaleMult, mp * 9, pal);
            }
            if (p >= 0.4) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.4) / 0.6, 52 * scaleMult, '#78350f', '#d97706', '#fde68a', 8);
            break;
          }

          if (isEarthPower) {
            // Volcanic glowing magma vents cracking open right underneath dst!
            const ip = clamp01((p - 0.14) / 0.82);
            if (ip > 0) {
              drawImpactDetonation(ctx, dst.x, dst.y + 14, ip, 72 * scaleMult, '#dc2626', '#f59e0b', '#fef08a', 12);
              ctx.save();
              ctx.globalAlpha = ip > 0.72 ? (1 - ip) / 0.28 : 1;
              ctx.shadowColor = '#f97316';
              ctx.shadowBlur = 18;
              [-28, 0, 28].forEach((ox, idx) => {
                const h = (idx === 1 ? 74 : 52) * Math.sin(ip * Math.PI) * scaleMult;
                const grad = ctx.createLinearGradient(dst.x + ox, dst.y + 22, dst.x + ox, dst.y + 22 - h);
                grad.addColorStop(0, '#dc2626');
                grad.addColorStop(0.6, '#fb923c');
                grad.addColorStop(1, '#fef08a');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.moveTo(dst.x + ox - 12, dst.y + 22);
                ctx.lineTo(dst.x + ox, dst.y + 22 - h);
                ctx.lineTo(dst.x + ox + 12, dst.y + 22);
                ctx.closePath();
                ctx.fill();
              });
              ctx.restore();
            }
            break;
          }

          const isEarthquake = /earthquake/.test(moveKey);
          if (isEarthquake) {
            // EPIC CATACLYSMIC EARTHQUAKE ANIMATION WITH SCREEN SHAKE & MOLTEN FISSURES
            const qShakeX = Math.sin(p * 64) * (1 - p * 0.7) * 16;
            const qShakeY = Math.cos(p * 52) * (1 - p * 0.7) * 12;
            ctx.save();
            ctx.translate(qShakeX, qShakeY);

            if (p < 0.85) {
              const flashA = Math.sin(p * Math.PI * 3.5) * 0.38;
              ctx.save();
              ctx.fillStyle = `rgba(220, 38, 38, ${Math.max(0, flashA)})`;
              ctx.fillRect(-20, -20, widthRef.current + 40, heightRef.current + 40);
              ctx.restore();
            }

            const faultP = easeOutCubic(Math.min(1, p * 1.8));
            ctx.save();
            ctx.shadowColor = '#f97316';
            ctx.shadowBlur = 24;
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 14 * scaleMult;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(src.x - 40, src.y + 24);
            for (let i = 1; i <= 9; i++) {
              const f = (i / 9) * faultP;
              const jx = Math.sin(i * 4.2 + p * 18) * 20 * Math.sin(f * Math.PI);
              ctx.lineTo(src.x + (dst.x - src.x + 60) * f + jx, src.y + 24 + (dst.y - src.y) * f + (i % 2 === 0 ? -16 : 16));
            }
            ctx.stroke();

            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 5.5 * scaleMult;
            ctx.stroke();
            ctx.restore();

            if (p >= 0.28) {
              const ip = (p - 0.28) / 0.72;
              const rise = ip < 0.35 ? easeOutBack(ip / 0.35) : Math.max(0, 1 - (ip - 0.35) / 0.65);
              drawImpactDetonation(ctx, dst.x, dst.y + 16, ip, 98 * scaleMult, '#9a3412', '#f97316', '#fef9c3', 16);

              ctx.save();
              ctx.shadowColor = '#f97316';
              ctx.shadowBlur = 22;
              [-58, -30, 0, 30, 58].forEach((ox, idx) => {
                const h = (idx === 2 ? 96 : idx === 1 || idx === 3 ? 70 : 48) * rise * scaleMult;
                const bx = dst.x + ox * scaleMult;
                const baseY = dst.y + 24;
                const mGrad = ctx.createLinearGradient(bx, baseY, bx, baseY - h);
                mGrad.addColorStop(0, '#78350f');
                mGrad.addColorStop(0.5, '#b45309');
                mGrad.addColorStop(1, '#fef08a');
                ctx.fillStyle = mGrad;
                ctx.beginPath();
                ctx.moveTo(bx - 20, baseY);
                ctx.lineTo(bx + (idx % 2 === 0 ? 8 : -8), baseY - h);
                ctx.lineTo(bx + 20, baseY);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = '#fef3c7';
                ctx.lineWidth = 2.6;
                ctx.stroke();
              });

              for (let b = 0; b < 12; b++) {
                const ba = (b * Math.PI * 2) / 12 + ip * 2.2;
                const br = (22 + ip * 80) * scaleMult;
                const bsz = (7 + (b % 3) * 3) * (1 - ip * 0.38);
                drawBoulíder(ctx, dst.x + Math.cos(ba) * br, dst.y + 14 + Math.sin(ba) * br * 0.6 - ip * 40, bsz, ba * 2, {
                  primary: '#78350f',
                  secondary: '#b45309',
                  core: '#fde68a',
                  outline: '#451a03',
                  glow: '#f97316',
                });
              }
              ctx.restore();
            }
            ctx.restore();
            break;
          }

          // Earthquake: golden seismic fissures + erupting amber-lit earth monoliths
          const crackReach = easeOutCubic(Math.min(1, p * 2.1));
          if (p < 0.74) {
            ctx.save();
            ctx.globalAlpha = p > 0.52 ? (0.74 - p) / 0.22 : 1;
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 16;
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            const startY = src.y + 18;
            const endY = dst.y + 18;
            ctx.moveTo(src.x, startY);
            for (let i = 1; i <= 7; i++) {
              const f = (i / 7) * crackReach;
              ctx.lineTo(src.x + dx * f, startY + (endY - startY) * f + (i % 2 === 0 ? -9 : 9));
            }
            ctx.stroke();
            ctx.strokeStyle = '#fde68a';
            ctx.lineWidth = 3.2;
            ctx.stroke();
            ctx.restore();
          }
          if (p >= 0.32) {
            const ip = (p - 0.32) / 0.68;
            const rise = ip < 0.35 ? easeOutBack(ip / 0.35) : Math.max(0, 1 - (ip - 0.35) / 0.65);
            drawImpactDetonation(ctx, dst.x, dst.y + 12, ip, 66 * scaleMult, '#b45309', '#f59e0b', '#fef3c7', 8);
            ctx.save();
            ctx.globalAlpha = ip > 0.72 ? (1 - ip) / 0.28 : 1;
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 12;
            [-38, -19, 0, 19, 38].forEach((ox, idx) => {
              const h = (idx === 2 ? 52 : idx === 1 || idx === 3 ? 38 : 28) * rise * scaleMult;
              const baseX = dst.x + ox * scaleMult;
              const baseY = dst.y + 20;
              ctx.beginPath();
              ctx.moveTo(baseX - 12, baseY);
              ctx.lineTo(baseX, baseY - h);
              ctx.lineTo(baseX + 12, baseY);
              ctx.closePath();
              ctx.fillStyle = '#b45309';
              ctx.fill();
              ctx.strokeStyle = '#fde68a';
              ctx.lineWidth = 1.8;
              ctx.stroke();
            });
            ctx.restore();
          }
          break;
        }

        case 'Flying': {
          if (isZ) {
            // Supersonic Skystrike (Z): high-altitude supersonic Mach delta dive + roaring golden-cyan shockwaves
            const skyX = dst.x - 160;
            const skyY = dst.y - 180;
            if (p < 0.56) {
              const tp = easeOutCubic(p / 0.56);
              const px = skyX + (dst.x - skyX) * tp;
              const py = skyY + (dst.y - skyY) * tp;
              const diveAng = Math.atan2(dst.y - skyY, dst.x - skyX);
              ctx.save();
              ctx.shadowColor = '#38bdf8';
              ctx.shadowBlur = 22;
              ctx.strokeStyle = '#0ea5e9';
              ctx.lineWidth = 10 * scaleMult;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(skyX, skyY);
              ctx.lineTo(px, py);
              ctx.stroke();
              ctx.strokeStyle = '#fef08a';
              ctx.lineWidth = 4 * scaleMult;
              ctx.stroke();
              ctx.restore();
              drawLanceChevron(ctx, px, py, diveAng, 54 * scaleMult, 26 * scaleMult, '#0369a1', '#38bdf8', '#ffffff', true);
            }
            if (p >= 0.42) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.42) / 0.58, 96 * scaleMult, '#0284c7', '#38bdf8', '#fef9c3', 16);
            }
            break;
          }
          const isOblivion = /oblivion/.test(moveKey);
          const isHurricane = /hurricane/.test(moveKey);
          const isAscent = /dragonascent/.test(moveKey);

          if (isOblivion) {
            // Crimson-obsidian shadow sky waves + draining vitality orbs dst -> src
            drawSonicCrescents(ctx, src, dst, p, scaleMult * 1.1, '#7f1d1d', '#e11d48', '#fecdd3', 5);
            if (p >= 0.34) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.34) / 0.66, 66 * scaleMult, '#4c0519', '#e11d48', '#fff1f2', 12);
            drawVitalityDrainOrbs(ctx, dst, src, p, scaleMult, '#fb7185', '#fef2f2', 7);
            break;
          }

          if (isHurricane) {
            // Towering swirling sky-cyan cyclone vortex engulfing dst + flying feathers
            const alpha = p > 0.78 ? (1 - p) / 0.22 : 1;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 18;
            for (let ring = 0; ring < 6; ring++) {
              const frac = ring / 5;
              const ry = dst.y + 22 - frac * 116 * scaleMult;
              const rx = (22 + frac * 42) * scaleMult;
              ctx.strokeStyle = ring % 2 === 0 ? '#7dd3fc' : '#ffffff';
              ctx.lineWidth = 3.2;
              ctx.beginPath();
              ctx.ellipse(dst.x + Math.sin(p * 20 + ring) * 10, ry, rx, rx * 0.32, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.restore();
            if (p >= 0.36) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.36) / 0.64, 68 * scaleMult, '#0284c7', '#7dd3fc', '#ffffff', 12);
            break;
          }

          // Brave Bird / Dragon Ascent / Air Slash / Gust / Acrobatics: helix wind ribbons + razor air slashes + feathers
          const headP = easeInOutSine(Math.min(1, p * 1.45));
          const tailP = easeInOutSine(Math.max(0, p * 1.45 - 0.35));
          ctx.save();
          ctx.globalAlpha = p > 0.72 ? (1 - p) / 0.28 : 1;
          ctx.shadowColor = isAscent ? '#4ade80' : '#38bdf8';
          ctx.shadowBlur = 18;
          for (let strand = 0; strand < 2; strand++) {
            const sign = strand === 0 ? 1 : -1;
            ctx.strokeStyle = isAscent ? (strand === 0 ? '#22c55e' : '#fef08a') : strand === 0 ? '#38bdf8' : '#ffffff';
            ctx.lineWidth = strand === 0 ? 7 * scaleMult : 3.8 * scaleMult;
            ctx.lineCap = 'round';
            ctx.beginPath();
            for (let i = 0; i <= 22; i++) {
              const t = tailP + (headP - tailP) * (i / 22);
              const helix = Math.sin(t * Math.PI * 3.5) * 24 * sign;
              const px = src.x + dx * t + nx * helix;
              const py = src.y + dy * t + ny * helix - Math.sin(t * Math.PI) * 20;
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();
          }
          ctx.restore();

          if (p >= 0.34) {
            const ip = (p - 0.34) / 0.66;
            const eIp = easeOutCubic(ip);
            drawGlowingSlash(ctx, dst.x, dst.y - 6, 48 * scaleMult, -0.5, ip, isAscent ? '#22c55e' : '#0ea5e9', '#ffffff', 11 * scaleMult);
            drawGlowingSlash(ctx, dst.x, dst.y + 8, 48 * scaleMult, 0.5, ip, isAscent ? '#4ade80' : '#38bdf8', '#ffffff', 11 * scaleMult);
            ctx.save();
            ctx.globalAlpha = ip > 0.68 ? (1 - ip) / 0.32 : 1;
            for (let f = 0; f < 7; f++) {
              const ang = (f * Math.PI * 2) / 7 + ip * 1.8;
              const rad = (18 + eIp * 44) * scaleMult;
              drawFeather(ctx, dst.x + Math.cos(ang) * rad, dst.y + Math.sin(ang) * rad * 0.65 - ip * 12, 15 * scaleMult, ang + 0.6);
            }
            ctx.restore();
          }
          break;
        }

        case 'Psychic': {
          if (isZ) {
            // Shattered Psyche (Z): rotating neon pink-violet prism matrix locking dst + reality shatter nova
            const alpha = p > 0.82 ? (1 - p) / 0.18 : 1;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(dst.x, dst.y);
            ctx.rotate(p * 3.8);
            ctx.shadowColor = '#ec4899';
            ctx.shadowBlur = 22;
            const r = (58 - Math.max(0, p - 0.45) * 44) * scaleMult;
            ctx.strokeStyle = '#f472b6';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
              const a = (i * Math.PI) / 3;
              if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
              else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            ctx.closePath();
            ctx.stroke();
            ctx.rotate(Math.PI / 6);
            ctx.strokeStyle = '#38bdf8';
            ctx.strokeRect(-r * 0.65, -r * 0.65, r * 1.3, r * 1.3);
            ctx.restore();
            drawSonicCrescents(ctx, src, dst, p, scaleMult * 1.15, '#db2777', '#f472b6', '#ffffff', 6);
            if (p >= 0.42) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.42) / 0.58, 96 * scaleMult, '#be185d', '#f472b6', '#fdf2f8', 16);
            }
            break;
          }
          const isZen = /zenheadbutt/.test(moveKey);
          if (isZen) {
            // Cyan-pink telekinetic aura lance rush + hex impact burst
            if (p < 0.48) {
              const tp = easeOutCubic(p / 0.48);
              drawLanceChevron(ctx, src.x + dx * tp, src.y + dy * tp, Math.atan2(dy, dx), 44 * scaleMult, 21 * scaleMult, '#db2777', '#38bdf8', '#ffffff', true);
            }
            if (p >= 0.34) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.34) / 0.66, 62 * scaleMult, '#db2777', '#38bdf8', '#fdf2f8', 10);
            break;
          }

          // Psychic / Psystrike / Psyshock / Confusion: telekinetic shock rings + crystal hexagram shatter
          for (let r = 0; r < 5; r++) {
            const rp = clamp01((p - r * 0.08) / 0.54);
            if (rp <= 0 || rp >= 1) continue;
            const t = easeInOutSine(rp);
            const rx = src.x + dx * t;
            const ry = src.y + dy * t;
            const rad = (14 + Math.sin(rp * Math.PI) * 18) * scaleMult;
            ctx.save();
            ctx.globalAlpha = Math.sin(rp * Math.PI);
            ctx.shadowColor = '#ec4899';
            ctx.shadowBlur = 16;
            ctx.strokeStyle = r % 2 === 0 ? '#f472b6' : '#ffffff';
            ctx.lineWidth = 3.8;
            ctx.beginPath();
            ctx.ellipse(rx, ry, rad * 0.55, rad, Math.atan2(dy, dx), 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
          if (p >= 0.4) {
            const ip = (p - 0.4) / 0.6;
            const eIp = easeOutCubic(ip);
            drawImpactDetonation(ctx, dst.x, dst.y, ip, 64 * scaleMult, '#db2777', '#f472b6', '#fdf2f8', 10);
            ctx.save();
            ctx.globalAlpha = ip > 0.66 ? (1 - ip) / 0.34 : 1;
            ctx.translate(dst.x, dst.y);
            ctx.rotate(ip * 2.6);
            ctx.shadowColor = '#ec4899';
            ctx.shadowBlur = 16;
            const r = (18 + eIp * 40) * scaleMult;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
              const a = (i * Math.PI) / 3;
              if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
              else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            ctx.closePath();
            ctx.stroke();
            ctx.restore();
          }
          break;
        }

        case 'Bug': {
          if (isZ) {
            // Savage Spin-Out (Z): high-speed iridescent emerald-gold silk threads weaving a tight cocoon around dst -> explosive silk detonation
            const alpha = p > 0.84 ? (1 - p) / 0.16 : 1;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.shadowColor = '#a3e635';
            ctx.shadowBlur = 18;
            // Incoming web strands from corners converging on dst
            if (p < 0.56) {
              const strandReach = easeOutCubic(Math.min(1, p / 0.34));
              for (let w = 0; w < 8; w++) {
                const ang = (w * Math.PI) / 4 + 0.2;
                const outerR = 145 * scaleMult;
                const sx = dst.x + Math.cos(ang) * outerR;
                const sy = dst.y + Math.sin(ang) * outerR * 0.72;
                const ex = sx + (dst.x - sx) * strandReach;
                const ey = sy + (dst.y - sy) * strandReach;
                ctx.strokeStyle = w % 2 === 0 ? '#ecfccb' : '#a3e635';
                ctx.lineWidth = 2.6 * scaleMult;
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(ex, ey);
                ctx.stroke();
              }
            }
            // Wrapping cocoon rings tightening over dst
            const tighten = p < 0.48 ? easeOutCubic(p / 0.48) : Math.max(0.45, 1 - (p - 0.48) * 1.1);
            for (let s = 0; s < 10; s++) {
              const sp = clamp01((p - s * 0.025) / 0.52);
              if (sp <= 0) continue;
              const a = (s * Math.PI) / 5 + p * 5.2;
              ctx.strokeStyle = s % 3 === 0 ? '#fef08a' : s % 2 === 0 ? '#bef264' : '#ffffff';
              ctx.lineWidth = 2.8 * scaleMult;
              ctx.beginPath();
              ctx.ellipse(
                dst.x,
                dst.y,
                (68 * tighten) * scaleMult,
                (26 * tighten) * scaleMult,
                a,
                0,
                Math.PI * 2 * Math.min(1, sp * 1.45)
              );
              ctx.stroke();
            }
            ctx.restore();
            if (p >= 0.46) {
              const ip = (p - 0.46) / 0.54;
              drawImpactDetonation(ctx, dst.x, dst.y, ip, 96 * scaleMult, '#4d7c0f', '#a3e635', '#fef9c3', 18);
              ctx.save();
              ctx.globalAlpha = ip > 0.7 ? (1 - ip) / 0.3 : 1;
              for (let k = 0; k < 10; k++) {
                const a = (k * Math.PI * 2) / 10 + ip * 1.4;
                const rad = (18 + easeOutCubic(ip) * 68) * scaleMult;
                drawLeaf(ctx, dst.x + Math.cos(a) * rad, dst.y + Math.sin(a) * rad * 0.72, 13 * scaleMult, a, pal);
              }
              ctx.restore();
            }
            break;
          }

          if (/buzz/.test(moveKey)) {
            // Bug Buzz: vibrating emerald-cyan sonic soundwave rings + harmonic resonance ripple at dst
            drawSonicCrescents(ctx, src, dst, p, scaleMult * 1.12, '#4d7c0f', '#a3e635', '#f7fee7', 6);
            ctx.save();
            ctx.globalAlpha = p > 0.76 ? (1 - p) / 0.24 : 0.9;
            ctx.shadowColor = '#bef264';
            ctx.shadowBlur = 16;
            for (let r = 0; r < 4; r++) {
              const rp = clamp01((p - 0.16 - r * 0.09) / 0.55);
              if (rp <= 0 || rp >= 1) continue;
              const er = easeOutCubic(rp);
              const rx = (14 + er * 54) * scaleMult;
              const ry = (10 + er * 38) * scaleMult;
              ctx.strokeStyle = r % 2 === 0 ? '#bef264' : '#ffffff';
              ctx.lineWidth = (3.6 - rp * 2) * scaleMult;
              ctx.beginPath();
              ctx.ellipse(
                dst.x + Math.sin(p * 42 + r) * 3,
                dst.y + Math.cos(p * 36 + r) * 2,
                rx,
                ry,
                0,
                0,
                Math.PI * 2
              );
              ctx.stroke();
            }
            ctx.restore();
            if (p >= 0.38) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.38) / 0.62, 60 * scaleMult, '#4d7c0f', '#a3e635', '#f7fee7', 10);
            }
            break;
          }

          if (/leech/.test(moveKey)) {
            // Leech Life: sharp emerald-crimson vampiric fangs clamping on dst + glowing ruby/lime vitality orbs draining to src
            drawBiteJaws(ctx, dst.x, dst.y, p, scaleMult, '#65a30d', '#fef08a', '#f43f5e');
            if (p >= 0.34) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.34) / 0.66, 56 * scaleMult, '#9f1239', '#a3e635', '#fef08a', 10);
            }
            drawVitalityDrainOrbs(ctx, dst, src, p, scaleMult, '#84cc16', '#fda4af', 7);
            break;
          }

          if (/uturn/.test(moveKey)) {
            // U-turn: razor-sharp aerodynamic lime-cyan Mach streaks -> crisp diagonal slash & sonic impact -> sleek tapered U-rebound back to src (NO balls/dots!)
            const baseAng = Math.atan2(dy, dx);
            const outCtrlX = (src.x + dst.x) * 0.5 - nx * 40;
            const outCtrlY = (src.y + dst.y) * 0.5 - ny * 40 - 16;
            const retCtrlX = (src.x + dst.x) * 0.5 + nx * 62;
            const retCtrlY = (src.y + dst.y) * 0.5 + ny * 62 + 18;

            // Phase 1: High-speed parallel lime/white Mach streaks + sharp spear chevron (0 -> 0.46)
            if (p < 0.48) {
              const outP = clamp01(p / 0.4);
              const headT = easeOutCubic(outP);
              const tailT = easeOutCubic(Math.max(0, outP - 0.44));
              const head = quadPoint(src.x, src.y, outCtrlX, outCtrlY, dst.x, dst.y, headT);
              const prev = quadPoint(src.x, src.y, outCtrlX, outCtrlY, dst.x, dst.y, Math.max(0, headT - 0.05));
              const hAng = Math.atan2(head.y - prev.y, head.x - prev.x);

              ctx.save();
              ctx.globalAlpha = p > 0.38 ? (0.48 - p) / 0.1 : 1;
              ctx.shadowColor = '#a3e635';
              ctx.shadowBlur = 14;
              ctx.lineCap = 'round';
              [-9, 0, 9].forEach((lane, lIdx) => {
                ctx.strokeStyle = lIdx === 1 ? '#ffffff' : '#84cc16';
                ctx.lineWidth = (lIdx === 1 ? 4.2 : 2.4) * scaleMult;
                ctx.beginPath();
                for (let i = 0; i <= 14; i++) {
                  const t = tailT + (headT - tailT) * (i / 14);
                  const pt = quadPoint(src.x, src.y, outCtrlX, outCtrlY, dst.x, dst.y, t);
                  if (i === 0) ctx.moveTo(pt.x + nx * lane, pt.y + ny * lane);
                  else ctx.lineTo(pt.x + nx * lane, pt.y + ny * lane);
                }
                ctx.stroke();
              });
              ctx.restore();
              drawLanceChevron(ctx, head.x, head.y, hAng, 38 * scaleMult, 15 * scaleMult, '#4d7c0f', '#a3e635', '#f7fee7', true);
            }

            // Phase 2: Crisp sonic cross-slash & shock ring on impact (0.32 -> 0.72)
            if (p >= 0.32 && p <= 0.74) {
              const ip = (p - 0.32) / 0.42;
              drawImpactDetonation(ctx, dst.x, dst.y, ip, 62 * scaleMult, '#4d7c0f', '#a3e635', '#ffffff', 10);
              drawGlowingSlash(ctx, dst.x, dst.y, 48 * scaleMult, baseAng - 0.45, ip, '#65a30d', '#f7fee7', 11 * scaleMult);
              drawGlowingSlash(ctx, dst.x, dst.y, 44 * scaleMult, baseAng + 0.45, clamp01(ip - 0.08), '#bef264', '#ffffff', 8 * scaleMult);
            }

            // Phase 3: Clean tapered boomerang wind-ribbon arcing cleanly back to src + upward recall light streak (0.42 -> 0.96)
            if (p >= 0.42) {
              const retP = clamp01((p - 0.42) / 0.46);
              const headT = easeInOutSine(retP);
              const tailT = easeInOutSine(Math.max(0, retP - 0.36));
              const head = quadPoint(dst.x, dst.y, retCtrlX, retCtrlY, src.x, src.y, headT);
              const prev = quadPoint(dst.x, dst.y, retCtrlX, retCtrlY, src.x, src.y, Math.max(0, headT - 0.05));
              const rAng = Math.atan2(head.y - prev.y, head.x - prev.x);
              ctx.save();
              ctx.globalAlpha = retP > 0.78 ? (1 - retP) / 0.22 : 1;
              ctx.shadowColor = '#bef264';
              ctx.shadowBlur = 14;
              ctx.lineCap = 'round';
              [-6, 6].forEach((off, oIdx) => {
                ctx.strokeStyle = oIdx === 0 ? '#a3e635' : '#ecfccb';
                ctx.lineWidth = (oIdx === 0 ? 4.4 : 2.6) * scaleMult;
                ctx.beginPath();
                for (let i = 0; i <= 16; i++) {
                  const t = tailT + (headT - tailT) * (i / 16);
                  const pt = quadPoint(dst.x, dst.y, retCtrlX, retCtrlY, src.x, src.y, t);
                  if (i === 0) ctx.moveTo(pt.x + nx * off, pt.y + ny * off);
                  else ctx.lineTo(pt.x + nx * off, pt.y + ny * off);
                }
                ctx.stroke();
              });
              ctx.restore();
              drawLanceChevron(ctx, head.x, head.y, rAng, 32 * scaleMult, 13 * scaleMult, '#65a30d', '#bef264', '#ffffff', false);

              // Recall star flash at src on return
              if (retP >= 0.74) {
                const rp = (retP - 0.74) / 0.26;
                drawFourPointStar(ctx, src.x, src.y, 28 * Math.sin(rp * Math.PI) * scaleMult, '#ffffff', '#365314', rp * 2, '#a3e635');
              }
            }
            break;
          }

          if (/xscissor|scissor|furycutter|lunge|megahorn/.test(moveKey)) {
            // X-Scissor / Fury Cutter: twin blazing emerald energy scythe blades crossing in a razor-sharp X over dst + blade sparks
            const slash1 = clamp01(p / 0.62);
            const slash2 = clamp01((p - 0.08) / 0.62);
            drawGlowingSlash(ctx, dst.x, dst.y, 56 * scaleMult, -0.76, slash1, '#65a30d', '#f7fee7', 14 * scaleMult);
            drawGlowingSlash(ctx, dst.x, dst.y, 56 * scaleMult, 0.76, slash2, '#84cc16', '#ffffff', 14 * scaleMult);
            if (p >= 0.22 && p <= 0.68) {
              const fp = Math.sin(((p - 0.22) / 0.46) * Math.PI);
              drawFourPointStar(ctx, dst.x, dst.y, 26 * fp * scaleMult, '#ffffff', '#365314', p * 3, '#bef264');
            }
            if (p >= 0.34) {
              const ip = (p - 0.34) / 0.66;
              drawImpactDetonation(ctx, dst.x, dst.y, ip, 64 * scaleMult, '#4d7c0f', '#a3e635', '#f7fee7', 12);
            }
            break;
          }

          // Bug Bite / default Bug: snappy twin lime-green insectoid pincers snapping shut + crisp crunch sparks
          drawBiteJaws(ctx, dst.x, dst.y, p, scaleMult, '#84cc16', '#f7fee7', '#a3e635');
          if (p >= 0.34) {
            const ip = (p - 0.34) / 0.66;
            drawImpactDetonation(ctx, dst.x, dst.y, ip, 54 * scaleMult, '#4d7c0f', '#bef264', '#ffffff', 10);
          }
          break;
        }

        case 'Rock': {
          if (isZ) {
            // Continental Crush (Z): gigantic molten-cracked meteor boulíder descending from high sky -> seismic shatter
            if (p < 0.58) {
              const t = easeOutCubic(p / 0.58);
              const bx = dst.x + 80 * (1 - t);
              const by = dst.y - 190 + t * 192;
              drawBoulíder(ctx, bx, by, 44 * scaleMult, p * 10, { ...pal, glow: '#f59e0b', secondary: '#fb923c' });
            }
            if (p >= 0.44) {
              drawImpactDetonation(ctx, dst.x, dst.y + 8, (p - 0.44) / 0.56, 98 * scaleMult, '#78350f', '#f59e0b', '#fef3c7', 18);
            }
            break;
          }
          if (/stoneedge|rockwrecker/.test(moveKey)) {
            // EPIC STONE EDGE ANIMATION: Blazing crystal stone spires erupting beneath target with screen tremor & crystal shards
            const seShakeX = Math.sin(p * 50) * (1 - p * 0.8) * 12;
            const seShakeY = Math.cos(p * 40) * (1 - p * 0.8) * 8;
            ctx.save();
            ctx.translate(seShakeX, seShakeY);

            const ip = clamp01(p / 0.88);
            drawImpactDetonation(ctx, dst.x, dst.y + 10, ip, 76 * scaleMult, '#92400e', '#f59e0b', '#fde68a', 14);

            ctx.save();
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 18;
            for (let i = 0; i < 7; i++) {
              const sp = clamp01((p - i * 0.04) / 0.65);
              if (sp <= 0) continue;
              const rise = sp < 0.32 ? easeOutBack(sp / 0.32) : Math.max(0, 1 - (sp - 0.32) / 0.68);
              const ox = (i - 3) * 18 * scaleMult;
              const h = (68 - Math.abs(i - 3) * 7) * rise * scaleMult;
              
              const px = dst.x + ox;
              const py = dst.y + 22;
              const cGrad = ctx.createLinearGradient(px, py, px, py - h);
              cGrad.addColorStop(0, '#78350f');
              cGrad.addColorStop(0.5, '#d97706');
              cGrad.addColorStop(1, '#fde68a');
              
              ctx.fillStyle = cGrad;
              ctx.beginPath();
              ctx.moveTo(px - 10, py);
              ctx.lineTo(px, py - h);
              ctx.lineTo(px + 10, py);
              ctx.closePath();
              ctx.fill();

              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.moveTo(px, py);
              ctx.lineTo(px, py - h);
              ctx.stroke();
            }

            if (p >= 0.35) {
              for (let s = 0; s < 8; s++) {
                const sa = (s * Math.PI * 2) / 8 + p * 3;
                const sr = (16 + easeOutCubic((p - 0.35) / 0.65) * 44) * scaleMult;
                drawBoulíder(ctx, dst.x + Math.cos(sa) * sr, dst.y + 12 + Math.sin(sa) * sr * 0.7, 7 * scaleMult, sa, {
                  primary: '#b45309',
                  secondary: '#f59e0b',
                  core: '#ffffff',
                  outline: '#451a03',
                  glow: '#fb923c',
                });
              }
            }
            ctx.restore();
            ctx.restore();
            break;
          }

          for (let b = 0; b < 4; b++) {
            const bp = clamp01((p - b * 0.08) / 0.56);
            if (bp <= 0 || bp >= 1) continue;
            const t = easeInOutSine(bp);
            const bx = src.x + dx * t + (b - 1.5) * 16 * (1 - t * 0.4);
            const by = src.y + dy * t - Math.sin(t * Math.PI) * (64 + b * 12);
            drawBoulíder(ctx, bx, by, (15 + (b === 1 ? 4 : 0)) * scaleMult, bp * 8 + b, pal);
          }
          if (p >= 0.44) {
            drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.44) / 0.56, 62 * scaleMult, '#92400e', '#f59e0b', '#fde68a', 10);
          }
          break;
        }

        case 'Dragon': {
          if (isZ) {
            // Devastating Drake (Z): colossal crimson-cyan draconic energy ribbons + pointed wyrm spearhead plunging into dst
            if (p < 0.62) {
              const t = easeInOutSine(Math.min(1, p / 0.55));
              const px = src.x + dx * t;
              const py = src.y + dy * t - Math.sin(t * Math.PI) * 58;
              const prevT = Math.max(0, t - 0.04);
              const prevX = src.x + dx * prevT;
              const prevY = src.y + dy * prevT - Math.sin(prevT * Math.PI) * 58;
              const drAng = Math.atan2(py - prevY, px - prevX);
              ctx.save();
              ctx.shadowColor = '#22d3ee';
              ctx.shadowBlur = 22;
              ctx.strokeStyle = '#6366f1';
              ctx.lineWidth = 12 * scaleMult;
              ctx.lineCap = 'round';
              ctx.beginPath();
              for (let i = 0; i <= 18; i++) {
                const st = Math.max(0, t - (1 - i / 18) * 0.4);
                const sx = src.x + dx * st;
                const sy = src.y + dy * st - Math.sin(st * Math.PI) * 58 + Math.sin(st * Math.PI * 4) * 14;
                if (i === 0) ctx.moveTo(sx, sy);
                else ctx.lineTo(sx, sy);
              }
              ctx.stroke();
              ctx.strokeStyle = '#22d3ee';
              ctx.lineWidth = 4.5 * scaleMult;
              ctx.stroke();
              ctx.restore();
              drawLanceChevron(ctx, px, py, drAng, 56 * scaleMult, 26 * scaleMult, '#312e81', '#ec4899', '#22d3ee', true);
            }
            if (p >= 0.42) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.42) / 0.58, 98 * scaleMult, '#312e81', '#ec4899', '#22d3ee', 18);
            }
            break;
          }
          if (/meteor/.test(moveKey)) {
            for (let m = 0; m < 3; m++) {
              const mp = clamp01((p - m * 0.12) / 0.52);
              if (mp <= 0) continue;
              const startMx = dst.x + 110 - m * 48;
              const startMy = dst.y - 165;
              const targetMx = dst.x + (m - 1) * 26;
              const targetMy = dst.y + (m === 1 ? 4 : -6);
              if (mp < 0.72) {
                const t = easeOutCubic(mp / 0.72);
                const mx = startMx + (targetMx - startMx) * t;
                const my = startMy + (targetMy - startMy) * t;
                const mAng = Math.atan2(targetMy - startMy, targetMx - startMx);
                ctx.save();
                ctx.strokeStyle = '#38bdf8';
                ctx.shadowColor = '#f472b6';
                ctx.shadowBlur = 18;
                ctx.lineWidth = 9 * scaleMult;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(startMx + (mx - startMx) * 0.35, startMy + (my - startMy) * 0.35);
                ctx.lineTo(mx, my);
                ctx.stroke();
                ctx.restore();
                drawBoulíder(ctx, mx, my, 17 * scaleMult, mp * 8 + m, {
                  primary: '#4338ca',
                  secondary: '#f472b6',
                  core: '#ffffff',
                  outline: '#1e1b4b',
                  glow: '#22d3ee',
                });
                drawLanceChevron(ctx, mx, my, mAng, 34 * scaleMult, 16 * scaleMult, '#4338ca', '#f472b6', '#ffffff', false);
              } else {
                drawImpactDetonation(ctx, targetMx, targetMy, (mp - 0.72) / 0.28, 58 * scaleMult, '#4338ca', '#22d3ee', '#f472b6', 10);
              }
            }
            break;
          }

          if (/spacialrend/.test(moveKey)) {
            // Palkia Spacial Rend: reality-tearing magenta-indigo blade cut opening space over dst
            drawGlowingSlash(ctx, dst.x, dst.y, 64 * scaleMult, -0.52, clamp01(p / 0.72), '#db2777', '#fdf4ff', 16 * scaleMult);
            drawGlowingSlash(ctx, dst.x, dst.y, 58 * scaleMult, 0.42, clamp01((p - 0.1) / 0.68), '#4f46e5', '#38bdf8', 12 * scaleMult);
            if (p >= 0.34) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.34) / 0.66, 74 * scaleMult, '#4338ca', '#ec4899', '#ffffff', 14);
            break;
          }

          if (/claw|outrage/.test(moveKey)) {
            // Dragon Claw / Outrage: triple emerald-crimson draconic claw tear + fury burst
            [-0.4, 0, 0.4].forEach((offset, idx) => {
              drawGlowingSlash(
                ctx,
                dst.x + offset * 24,
                dst.y + offset * 16,
                48 * scaleMult,
                -0.62,
                clamp01((p - idx * 0.07) / 0.56),
                /outrage/.test(moveKey) ? '#dc2626' : '#10b981',
                '#fef08a',
                11 * scaleMult
              );
            });
            if (p >= 0.36) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.36) / 0.64, 68 * scaleMult, '#4338ca', /outrage/.test(moveKey) ? '#ef4444' : '#22d3ee', '#ffffff', 12);
            }
            break;
          }

          // Roar of Time / Dragon Breath / Dragon Pulse: astral shock rings + swirling vortex pulse (no flat beam!)
          drawSonicCrescents(ctx, src, dst, p, scaleMult * 1.15, '#4338ca', '#22d3ee', '#f472b6', 6);
          if (p >= 0.38) {
            drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.38) / 0.62, 74 * scaleMult, '#4338ca', '#22d3ee', '#fdf2f8', 14);
          }
          break;
        }

        case 'Dark': {
          if (isZ) {
            // Black Hole Eclipse (Z): expanding gravitational singularity over dst + imploding void streaks -> eclipse nova
            const bhR = (16 + Math.sin(Math.min(0.65, p) * Math.PI * 1.4) * 42) * scaleMult;
            ctx.save();
            ctx.globalAlpha = p > 0.84 ? (1 - p) / 0.16 : 1;
            drawSwirlingEnergySphere(ctx, dst.x, dst.y - 10, bhR, p * 18, {
              voidCore: '#020617',
              midGlow: '#7c3aed',
              rimBright: '#e11d48',
              auraColor: 'rgba(139, 92, 246, 0.9)',
              armCount: 6,
              invertCore: true,
            });
            for (let s = 0; s < 10; s++) {
              const a = (s * Math.PI) / 5 + p * 6;
              const pull = (1 - Math.min(1, p * 1.6)) * 86 * scaleMult;
              if (pull > 4) {
                ctx.strokeStyle = s % 2 === 0 ? '#a855f7' : '#f43f5e';
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.moveTo(dst.x + Math.cos(a) * pull, dst.y - 10 + Math.sin(a) * pull * 0.7);
                ctx.lineTo(dst.x, dst.y - 10);
                ctx.stroke();
              }
            }
            ctx.restore();
            if (p >= 0.48) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.48) / 0.52, 98 * scaleMult, '#0f172a', '#7c3aed', '#f5d0fe', 16);
            }
            break;
          }
          if (/pulse/.test(moveKey)) {
            drawSonicCrescents(ctx, src, dst, p, scaleMult, '#0f172a', '#7c3aed', '#e2e8f0', 5);
            if (p >= 0.42) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.42) / 0.58, 66 * scaleMult, '#0f172a', '#8b5cf6', '#ddd6fe', 12);
            break;
          }

          if (/knock|sucker|night|slash|throat|foul/.test(moveKey)) {
            drawGlowingSlash(ctx, dst.x, dst.y - 6, 48 * scaleMult, -0.58, clamp01(p / 0.72), '#7c3aed', '#f5d0fe', 13 * scaleMult);
            drawGlowingSlash(ctx, dst.x, dst.y + 8, 48 * scaleMult, 0.58, clamp01((p - 0.14) / 0.68), '#e11d48', '#ffffff', 11 * scaleMult);
            if (p >= 0.36) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.36) / 0.64, 58 * scaleMult, '#0f172a', '#8b5cf6', '#ddd6fe', 10);
            break;
          }

          drawBiteJaws(ctx, dst.x, dst.y, p, scaleMult, '#0f172a', '#c4b5fd', '#8b5cf6');
          if (p >= 0.44) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.44) / 0.56, 56 * scaleMult, '#1e1b4b', '#8b5cf6', '#ddd6fe', 10);
          break;
        }

        case 'Steel': {
          if (isZ) {
            // Corkscrew Crash (Z): high-velocity spinning chrome-gold spiral drill lance into blinding metallic shockwave
            if (p < 0.56) {
              const t = easeOutCubic(p / 0.56);
              const px = src.x + dx * t;
              const py = src.y + dy * t;
              const ang = Math.atan2(dy, dx);
              ctx.save();
              ctx.shadowColor = '#e2e8f0';
              ctx.shadowBlur = 22;
              for (let c = 0; c < 4; c++) {
                const st = Math.max(0, t - c * 0.08);
                ctx.strokeStyle = c % 2 === 0 ? '#e2e8f0' : '#fbbf24';
                ctx.lineWidth = 3.5;
                ctx.beginPath();
                ctx.ellipse(src.x + dx * st, src.y + dy * st, (14 + c * 6) * scaleMult, (28 + c * 4) * scaleMult, ang, 0, Math.PI * 2);
                ctx.stroke();
              }
              ctx.restore();
              drawLanceChevron(ctx, px, py, ang, 54 * scaleMult, 25 * scaleMult, '#334155', '#cbd5e1', '#fef08a', true);
            }
            if (p >= 0.42) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.42) / 0.58, 96 * scaleMult, '#334155', '#e2e8f0', '#fef08a', 18);
            }
            break;
          }
          if (/flashcannon/.test(moveKey)) {
            // Flash Cannon: silver prism charge + continuous chrome-cyan metallic beam + star burst
            if (p < 0.28) {
              drawFourPointStar(ctx, src.x, src.y, Math.sin((p / 0.28) * Math.PI) * 28 * scaleMult, '#e0f2fe', '#334155', p * 8, '#38bdf8');
            }
            drawLayeredBeam(ctx, src, dst, p, scaleMult, '#475569', '#bae6fd', '#ffffff', {
              startDelay: 0.1,
              endTime: 0.76,
              baseWidth: 13,
              flareRatio: 1.8,
              ringCount: 4,
              waveAmp: 2,
            });
            if (p >= 0.34) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.34) / 0.66, 68 * scaleMult, '#475569', '#e2e8f0', '#ffffff', 12);
            break;
          }

          if (/sunsteel|meteormash|heavyslam/.test(moveKey)) {
            // Sunsteel Strike / Meteor Mash / Heavy Slam: radiant solar/chrome meteor lance dash + heavy shockwave
            if (p < 0.5) {
              const tp = easeInOutSine(p / 0.5);
              const isSun = /sunsteel/.test(moveKey);
              const px = src.x + dx * tp;
              const py = src.y + dy * tp - (/heavyslam/.test(moveKey) ? Math.sin(tp * Math.PI) * 58 : 0);
              const prevT = Math.max(0, tp - 0.04);
              const prevX = src.x + dx * prevT;
              const prevY = src.y + dy * prevT - (/heavyslam/.test(moveKey) ? Math.sin(prevT * Math.PI) * 58 : 0);
              drawLanceChevron(
                ctx,
                px,
                py,
                Math.atan2(py - prevY, px - prevX),
                48 * scaleMult,
                22 * scaleMult,
                '#334155',
                isSun ? '#fbbf24' : '#94a3b8',
                '#ffffff',
                true
              );
            }
            if (p >= 0.36) {
              drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.36) / 0.64, 72 * scaleMult, '#475569', '#e2e8f0', '#fef08a', 14);
            }
            break;
          }

          if (/metalclaw/.test(moveKey)) {
            [-0.35, 0, 0.35].forEach((offset, idx) => {
              drawGlowingSlash(ctx, dst.x + offset * 24, dst.y + offset * 14, 42 * scaleMult, -0.62, clamp01((p - idx * 0.08) / 0.56), '#64748b', '#ffffff', 10 * scaleMult);
            });
            if (p >= 0.36) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.36) / 0.64, 52 * scaleMult, '#475569', '#cbd5e1', '#ffffff', 10);
            break;
          }

          // Bullet Punch / Iron Head
          for (let i = 0; i < 3; i++) {
            const sp = clamp01((p - i * 0.08) / 0.48);
            if (sp <= 0 || sp >= 1) continue;
            const t = easeOutCubic(sp);
            const bx = src.x + dx * t + (i - 1) * 14 * Math.sin(t * Math.PI);
            const by = src.y + dy * t - Math.sin(t * Math.PI) * 14;
            drawFourPointStar(ctx, bx, by, 18 * scaleMult, '#cbd5e1', '#1e293b', sp * 14 + i, '#ffffff');
            drawFourPointStar(ctx, bx, by, 9 * scaleMult, '#ffffff', undefined, sp * 14 + i);
          }
          if (p >= 0.36) {
            const ip = (p - 0.36) / 0.64;
            drawImpactDetonation(ctx, dst.x, dst.y, ip, 60 * scaleMult, '#475569', '#cbd5e1', '#ffffff', 12);
            drawFourPointStar(ctx, dst.x, dst.y, (38 * Math.sin(ip * Math.PI)) * scaleMult, '#ffffff', '#334155', ip * 1.4, '#fde047');
          }
          break;
        }

        case 'Normal':
        default: {
          if (isZ) {
            // Breakneck Blitz (Z): hypersonic sonic-boom shock cones across arena + golden-white titan impact
            if (p < 0.54) {
              const dp = easeOutCubic(p / 0.54);
              const px = src.x + dx * dp;
              const py = src.y + dy * dp;
              drawSonicCrescents(ctx, src, dst, p / 0.65, scaleMult * 1.15, '#94a3b8', '#f8fafc', '#fef08a', 5);
              drawLanceChevron(ctx, px, py, Math.atan2(dy, dx), 56 * scaleMult, 25 * scaleMult, '#f59e0b', '#fef08a', '#ffffff', true);
            }
            if (p >= 0.4) {
              const ip = (p - 0.4) / 0.6;
              drawImpactDetonation(ctx, dst.x, dst.y, ip, 96 * scaleMult, '#94a3b8', '#fde047', '#ffffff', 18);
              drawFourPointStar(ctx, dst.x, dst.y, 46 * Math.sin(ip * Math.PI) * scaleMult, '#ffffff', '#334155', ip * 1.5, '#fde047');
            }
            break;
          }

          if (/voice|boom|roar|uproar/.test(moveKey)) {
            drawSonicCrescents(ctx, src, dst, p, scaleMult * 1.1, '#64748b', '#e2e8f0', '#ffffff', 5);
            if (p >= 0.4) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.4) / 0.6, 60 * scaleMult, '#64748b', '#e2e8f0', '#ffffff', 10);
            break;
          }

          if (/rapidspin/.test(moveKey)) {
            // Cyclone spin rings around src -> fast dash into dst
            const alpha = p > 0.72 ? (1 - p) / 0.28 : 1;
            ctx.save();
            ctx.globalAlpha = alpha;
            const tx = p < 0.35 ? src.x : src.x + dx * easeOutCubic((p - 0.35) / 0.35);
            const ty = p < 0.35 ? src.y : src.y + dy * easeOutCubic((p - 0.35) / 0.35);
            ctx.strokeStyle = '#e2e8f0';
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 14;
            ctx.lineWidth = 3.2;
            for (let ring = 0; ring < 3; ring++) {
              ctx.beginPath();
              ctx.ellipse(tx, ty + (ring - 1) * 12, (24 + ring * 8) * scaleMult, 10 * scaleMult, p * 6, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.restore();
            if (p >= 0.45) drawImpactDetonation(ctx, dst.x, dst.y, (p - 0.45) / 0.55, 56 * scaleMult, '#64748b', '#bae6fd', '#ffffff', 10);
            break;
          }

          // Tackle / Quick Attack / Extreme Speed / Body Slam / Return / Fake Out: afterimage Mach speed streaks + chevron dash + star impact
          if (p < 0.48) {
            const dp = easeOutCubic(p / 0.48);
            const isArc = /bodyslam|return/.test(moveKey);
            const px = src.x + dx * dp;
            const py = src.y + dy * dp - (isArc ? Math.sin(dp * Math.PI) * 34 : 0);
            const prevDp = Math.max(0, dp - 0.05);
            const prevX = src.x + dx * prevDp;
            const prevY = src.y + dy * prevDp - (isArc ? Math.sin(prevDp * Math.PI) * 34 : 0);
            ctx.save();
            ctx.globalAlpha = 1 - dp * 0.32;
            ctx.shadowColor = '#ffffff';
            ctx.shadowBlur = 16;
            ctx.lineCap = 'round';
            for (let s = -1; s <= 1; s++) {
              ctx.strokeStyle = s === 0 ? '#ffffff' : '#bae6fd';
              ctx.lineWidth = (s === 0 ? 5.5 : 2.6) * scaleMult;
              ctx.beginPath();
              ctx.moveTo(src.x + nx * s * 11, src.y + ny * s * 11);
              ctx.lineTo(px + nx * s * 5, py + ny * s * 5);
              ctx.stroke();
            }
            ctx.restore();
            drawLanceChevron(
              ctx,
              px,
              py,
              Math.atan2(py - prevY, px - prevX),
              (/extremespeed|return|bodyslam/.test(moveKey) ? 44 : 36) * scaleMult,
              (/extremespeed|return|bodyslam/.test(moveKey) ? 20 : 16) * scaleMult,
              '#64748b',
              '#bae6fd',
              '#ffffff',
              true
            );
          }
          if (p >= 0.28) {
            const ip = (p - 0.28) / 0.72;
            drawImpactDetonation(ctx, dst.x, dst.y, ip, 64 * scaleMult, '#64748b', '#e2e8f0', '#ffffff', 12);
            drawFourPointStar(ctx, dst.x, dst.y, (32 * Math.sin(ip * Math.PI)) * scaleMult, '#ffffff', '#334155', ip * 1.1, '#fef08a');
          }
          break;
        }
      }
    };

    const renderFrame = (now: number) => {
      const elapsed = now - startTime;
      const p = reducedMotion ? 0.55 : Math.min(1, elapsed / duration);
      const ep = easeOutCubic(p);

      const src = attackerSide === 'me' ? myAnchorRef.current : oppAnchorRef.current;
      const dst = targetSide === 'me' ? myAnchorRef.current : oppAnchorRef.current;

      const curW = widthRef.current;
      const curH = heightRef.current;
      if (curW <= 0 || curH <= 0) return;
      const targetCw = Math.round(curW * dpr);
      const targetCh = Math.round(curH * dpr);
      if (canvas.width !== targetCw || canvas.height !== targetCh) {
        canvas.width = targetCw;
        canvas.height = targetCh;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, curW, curH);

      if (event.kind === 'switch') {
        const r = 12 + Math.sin(p * Math.PI) * 38;
        const grad = ctx.createRadialGradient(src.x, src.y, 2, src.x, src.y, r * 1.4);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
        grad.addColorStop(0.5, 'rgba(248, 113, 113, 0.45)');
        grad.addColorStop(1, 'rgba(248, 113, 113, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(src.x, src.y, r * 1.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (event.kind === 'mega') {
        const flashCenter = 0.46;
        const flashIntensity =
          p < flashCenter
            ? Math.pow(p / flashCenter, 1.8)
            : Math.max(0, 1 - (p - flashCenter) / (1 - flashCenter));
        const outerR = 60 + ep * 84;
        const bgGrad = ctx.createRadialGradient(src.x, src.y - 8, 8, src.x, src.y - 8, outerR);
        bgGrad.addColorStop(0, `rgba(255, 255, 255, ${0.42 + flashIntensity * 0.52})`);
        bgGrad.addColorStop(0.38, `rgba(244, 114, 182, ${0.38 * (1 - p * 0.45)})`);
        bgGrad.addColorStop(0.7, `rgba(56, 189, 248, ${0.28 * (1 - p * 0.55)})`);
        bgGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = bgGrad;
        ctx.beginPath();
        ctx.arc(src.x, src.y - 8, outerR, 0, Math.PI * 2);
        ctx.fill();

        for (let strand = 0; strand < 2; strand++) {
          ctx.save();
          ctx.strokeStyle =
            strand === 0
              ? `rgba(251, 191, 36, ${Math.sin(p * Math.PI) * 0.88})`
              : `rgba(56, 189, 248, ${Math.sin(p * Math.PI) * 0.88})`;
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (let step = 0; step <= 24; step++) {
            const frac = step / 24;
            const sy = src.y + 42 - frac * 110;
            const rx = (34 - frac * 14) * (1 - p * 0.35);
            const sx = src.x + Math.sin(frac * Math.PI * 3 + p * 10 + strand * Math.PI) * rx;
            if (step === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
          ctx.restore();
        }
        if (p >= flashCenter) {
          const postP = easeOutCubic((p - flashCenter) / (1 - flashCenter));
          for (let ring = 0; ring < 2; ring++) {
            const rr = 22 + postP * (84 + ring * 26);
            ctx.strokeStyle =
              ring === 0
                ? `rgba(250, 204, 21, ${(1 - postP) * 0.85})`
                : `rgba(236, 72, 153, ${(1 - postP) * 0.7})`;
            ctx.lineWidth = 3 - ring;
            ctx.beginPath();
            ctx.ellipse(src.x, src.y + 12, rr, rr * 0.36, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      } else if (event.kind === 'transform') {
        const isBattleBond = /battle bond/i.test(event.moveName || '');
        const auraR = 54 + ep * 74;
        const auraGrad = ctx.createRadialGradient(src.x, src.y - 6, 4, src.x, src.y - 6, auraR);
        auraGrad.addColorStop(0, `rgba(255, 255, 255, ${Math.sin(p * Math.PI) * 0.65})`);
        auraGrad.addColorStop(0.45, isBattleBond ? 'rgba(56, 189, 248, 0.42)' : `${pal.secondary}66`);
        auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(src.x, src.y - 6, auraR, 0, Math.PI * 2);
        ctx.fill();
        for (let k = 0; k < 3; k++) {
          const ang = p * 7 + (k * Math.PI * 2) / 3;
          ctx.save();
          ctx.strokeStyle = isBattleBond && k === 2 ? '#fb7185' : pal.secondary;
          ctx.globalAlpha = Math.sin(p * Math.PI) * 0.85;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.ellipse(src.x, src.y + 4, 28 + Math.sin(p * Math.PI) * 32, 12 + Math.sin(p * Math.PI) * 14, ang * 0.35, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      } else if (event.kind === 'protect') {
        const alpha = Math.sin(p * Math.PI) * 0.92;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 14;
        ctx.strokeStyle = '#e0f2fe';
        ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 - Math.PI / 6;
          const r = 48 + (1 - ep) * 12;
          const hx = dst.x + Math.cos(a) * r;
          const hy = dst.y + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (event.kind === 'heal') {
        const alpha = easeInOutSine(Math.sin(p * Math.PI));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#86efac';
        ctx.shadowColor = '#4ade80';
        ctx.shadowBlur = 12;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(dst.x, dst.y + 18, 46 * (0.75 + ep * 0.35), 15, 0, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 10; i++) {
          const px = dst.x + Math.sin(i * 1.9 + p * 2.5) * 34;
          const py = dst.y + 26 - ep * 68 - (i % 4) * 8;
          drawFourPointStar(ctx, px, py, 7 - p * 2.2, i % 2 === 0 ? '#4ade80' : '#fef08a', '#14532d', 0, '#4ade80');
        }
        ctx.restore();
      } else if (event.kind === 'buff') {
        const isStatDrop =
          moveKey === 'intimidate' || /-\d+\s*(atk|def|spa|spd|spe)/i.test(event.label || '');
        const isBlocked = /bloqueou/i.test(event.label || '');
        const alpha = Math.sin(p * Math.PI) * 0.94;
        ctx.save();
        ctx.globalAlpha = alpha;
        if (isBlocked) {
          ctx.strokeStyle = '#93c5fd';
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 14;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(dst.x, dst.y, 42, 0, Math.PI * 2);
          ctx.stroke();
        } else if (isStatDrop) {
          // Red downward intimidation rings & chevrons
          ctx.strokeStyle = '#f43f5e';
          ctx.shadowColor = '#f43f5e';
          ctx.shadowBlur = 14;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(dst.x, dst.y + 16, 46 * (1 - ep * 0.25), 14, 0, 0, Math.PI * 2);
          ctx.stroke();
          for (let i = -1; i <= 1; i++) {
            const gx = dst.x + i * 22;
            const gy = dst.y - 34 + ep * 54;
            ctx.strokeStyle = '#881337';
            ctx.lineWidth = 5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(gx - 9, gy - 9);
            ctx.lineTo(gx, gy);
            ctx.lineTo(gx + 9, gy - 9);
            ctx.stroke();
            ctx.strokeStyle = '#fda4af';
            ctx.lineWidth = 2.6;
            ctx.stroke();
          }
        } else {
          for (let i = -1; i <= 1; i++) {
            const gx = dst.x + i * 22;
            const gy = dst.y + 24 - ep * 58;
            ctx.strokeStyle = pal.outline;
            ctx.shadowColor = pal.glow;
            ctx.shadowBlur = 12;
            ctx.lineWidth = 5;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(gx - 9, gy + 9);
            ctx.lineTo(gx, gy);
            ctx.lineTo(gx + 9, gy + 9);
            ctx.stroke();
            ctx.strokeStyle = i === 0 ? pal.core : pal.secondary;
            ctx.lineWidth = 2.6;
            ctx.stroke();
          }
        }
        ctx.restore();
      } else if (event.kind === 'hazard') {
        const isWeb = moveKey.includes('stickyweb') || event.stickyWebTarget;
        const isToxic = moveKey.includes('toxicspikes') || (event.toxicSpikesLayersTarget ?? 0) > 0;
        const isSpikes = !isToxic && (moveKey.includes('spikes') || (event.spikesLayersTarget ?? 0) > 0);
        const alpha = p > 0.78 ? (1 - p) / 0.22 : 1;
        ctx.save();
        ctx.globalAlpha = alpha;

        if (isWeb) {
          if (attackerSide !== targetSide && p < 0.45) {
            const t = easeInOutSine(p / 0.45);
            const ox = src.x + (dst.x - src.x) * t;
            const oy = src.y + (dst.y + 18 - src.y) * t - Math.sin(t * Math.PI) * 48;
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(ox, oy, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          if (p >= 0.3 || attackerSide === targetSide) {
            const wp = attackerSide === targetSide ? easeOutCubic(p) : easeOutCubic((p - 0.3) / 0.7);
            const rx = 58 * wp;
            const ry = 21 * wp;
            const cy = dst.y + 18;
            ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
            ctx.lineWidth = 1.6;
            for (let s = 0; s < 8; s++) {
              const a = (s * Math.PI) / 4;
              ctx.beginPath();
              ctx.moveTo(dst.x, cy);
              ctx.lineTo(dst.x + Math.cos(a) * rx, cy + Math.sin(a) * ry);
              ctx.stroke();
            }
            [0.42, 0.72, 1].forEach((ringFrac) => {
              ctx.beginPath();
              for (let s = 0; s <= 8; s++) {
                const a = (s * Math.PI) / 4;
                const px = dst.x + Math.cos(a) * rx * ringFrac;
                const py = cy + Math.sin(a) * ry * ringFrac;
                if (s === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
              }
              ctx.stroke();
            });
          }
        } else if (isSpikes || isToxic) {
          const count = 6;
          for (let i = 0; i < count; i++) {
            const sp = clamp01((p - i * 0.04) / 0.65);
            if (sp <= 0) continue;
            const t = easeOutCubic(sp);
            const targetAngle = -Math.PI * 0.1 + (i / (count - 1)) * Math.PI * 1.2;
            const tx = dst.x + Math.cos(targetAngle) * 44;
            const ty = dst.y + 18 + Math.sin(targetAngle) * 14;
            const startX = attackerSide === targetSide ? tx : src.x;
            const startY = attackerSide === targetSide ? ty - 52 : src.y;
            const cx = startX + (tx - startX) * t;
            const cy = startY + (ty - startY) * t - Math.sin(t * Math.PI) * (attackerSide === targetSide ? 18 : 42);
            drawCaltropSpike(
              ctx,
              cx,
              cy,
              8.5,
              0,
              isToxic ? '#9333ea' : '#cbd5e1',
              isToxic ? '#f0abfc' : '#f8fafc',
              isToxic ? '#3b0764' : '#334155'
            );
          }
        } else {
          for (let i = 0; i < 6; i++) {
            const sp = clamp01((p - i * 0.04) / 0.72);
            if (sp <= 0) continue;
            const t = easeOutCubic(sp);
            const orbitAng = (i * Math.PI) / 3 + p * 2.2;
            const tx = dst.x + Math.cos(orbitAng) * 46;
            const ty = dst.y + 6 + Math.sin(orbitAng) * 16;
            const startX = attackerSide === targetSide ? dst.x : src.x;
            const startY = attackerSide === targetSide ? dst.y - 30 : src.y;
            const rx = startX + (tx - startX) * t;
            const ry = startY + (ty - startY) * t - Math.sin(t * Math.PI) * 32;
            drawBoulíder(ctx, rx, ry, 7.5, orbitAng, TYPE_VFX_PALETTES.Rock);
          }
        }
        ctx.restore();
      } else if (event.kind === 'status') {
        const statusKind =
          event.statusAfter && event.statusAfter !== 'none'
            ? event.statusAfter
            : /willowisp|burn/.test(moveKey) || moveType === 'Fire'
            ? 'burn'
            : /toxic|poison/.test(moveKey) || moveType === 'Poison'
            ? 'poison'
            : /thunderwave|paralyz/.test(moveKey) || moveType === 'Electric'
            ? 'paralyze'
            : /hypnosis|sleep/.test(moveKey)
            ? 'sleep'
            : /freeze|ice/.test(moveKey) || moveType === 'Ice'
            ? 'freeze'
            : 'recoil';
        const alpha = Math.sin(p * Math.PI) * 0.96;
        ctx.save();
        ctx.globalAlpha = alpha;

        if (statusKind === 'burn') {
          ctx.shadowColor = '#f97316';
          ctx.shadowBlur = 16;
          for (let f = 0; f < 7; f++) {
            const a = (f * Math.PI * 2) / 7 + p * 3;
            const fx = dst.x + Math.cos(a) * 32;
            const fy = dst.y + 16 - ep * 52 - (f % 3) * 8;
            ctx.fillStyle = f % 2 === 0 ? '#fb923c' : '#fef08a';
            ctx.beginPath();
            ctx.moveTo(fx, fy - 14);
            ctx.quadraticCurveTo(fx + 9, fy, fx, fy + 8);
            ctx.quadraticCurveTo(fx - 9, fy, fx, fy - 14);
            ctx.fill();
          }
        } else if (statusKind === 'poison') {
          ctx.shadowColor = '#d946ef';
          ctx.shadowBlur = 14;
          for (let b = 0; b < 8; b++) {
            const bx = dst.x + Math.sin(b * 2.1 + p * 3) * 34;
            const by = dst.y + 20 - ep * (34 + (b % 3) * 14);
            const r = 6 + (b % 3) * 2.5;
            ctx.fillStyle = b % 2 === 0 ? '#a855f7' : '#e879f9';
            ctx.beginPath();
            ctx.arc(bx, by, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fae8ff';
            ctx.beginPath();
            ctx.arc(bx - r * 0.3, by - r * 0.3, r * 0.3, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (statusKind === 'paralyze') {
          ctx.shadowColor = '#facc15';
          ctx.shadowBlur = 16;
          ctx.lineCap = 'round';
          for (let s = 0; s < 5; s++) {
            const a = (s * Math.PI * 2) / 5 + p * 4;
            const x1 = dst.x + Math.cos(a) * 24;
            const y1 = dst.y + Math.sin(a) * 18;
            const x2 = dst.x + Math.cos(a + 0.5) * 44;
            const y2 = dst.y + Math.sin(a + 0.5) * 32;
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo((x1 + x2) * 0.5 + Math.sin(p * 30 + s) * 10, (y1 + y2) * 0.5 - 8);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }
        } else if (statusKind === 'sleep') {
          ctx.shadowColor = '#a78bfa';
          ctx.shadowBlur = 12;
          ctx.strokeStyle = '#c4b5fd';
          ctx.lineWidth = 2.6;
          for (let r = 0; r < 2; r++) {
            const rp = clamp01(p - r * 0.25);
            ctx.beginPath();
            ctx.ellipse(dst.x, dst.y - 6 - rp * 26, 26 + rp * 20, 9 + rp * 6, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.font = 'bold 18px sans-serif';
          ctx.fillStyle = '#e0e7ff';
          ctx.fillText('Z', dst.x + 14, dst.y - 16 - ep * 26);
          ctx.font = 'bold 13px sans-serif';
          ctx.fillText('z', dst.x + 28, dst.y - 30 - ep * 34);
        } else if (statusKind === 'freeze') {
          for (let c = 0; c < 6; c++) {
            const a = (c * Math.PI) / 3 + p * 2;
            drawIceCrystal(ctx, dst.x + Math.cos(a) * 28, dst.y + Math.sin(a) * 20, 7, 15, a + Math.PI / 2, TYPE_VFX_PALETTES.Ice);
          }
        } else {
          // Recoil / Rocky Helmet / Life Orb kinetic crimson sparks
          drawImpactDetonation(ctx, dst.x, dst.y, p, 48, '#dc2626', '#fb7185', '#fef2f2', 10);
        }
        ctx.restore();
      } else if (event.kind === 'zmove') {
        // Dedicated Z-Power Crystal Awakening Cinematic (Phase 1): Spotlight, golden Z-Ring runes, levitating faceted Z-Crystal, rising elemental energy pillar
        const fade = p > 0.84 ? (1 - p) / 0.16 : 1;
        ctx.save();
        ctx.fillStyle = `rgba(2, 6, 23, ${Math.sin(p * Math.PI) * 0.48})`;
        ctx.fillRect(0, 0, widthRef.current, heightRef.current);
        ctx.globalAlpha = fade;

        // Elemental rising energy column + spotlight over attacker
        const colGrad = ctx.createRadialGradient(src.x, src.y - 24, 6, src.x, src.y - 24, 96 * (0.6 + ep * 0.5));
        colGrad.addColorStop(0, '#ffffff');
        colGrad.addColorStop(0.35, `${pal.secondary}cc`);
        colGrad.addColorStop(0.7, `${pal.glow}55`);
        colGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = colGrad;
        ctx.beginPath();
        ctx.arc(src.x, src.y - 24, 110, 0, Math.PI * 2);
        ctx.fill();

        // Double spinning Z-Ring rune circles around attacker base
        for (let ring = 0; ring < 2; ring++) {
          const rr = (44 + ring * 22) * (0.7 + ep * 0.45);
          ctx.save();
          ctx.strokeStyle = ring === 0 ? '#fde047' : pal.secondary;
          ctx.shadowColor = '#facc15';
          ctx.shadowBlur = 16;
          ctx.lineWidth = 2.8 - ring * 0.8;
          ctx.beginPath();
          ctx.ellipse(src.x, src.y + 18, rr, rr * 0.34, 0, 0, Math.PI * 2);
          ctx.stroke();
          for (let tick = 0; tick < 8; tick++) {
            const a = (tick * Math.PI) / 4 + p * (ring === 0 ? 5 : -4);
            const tx = src.x + Math.cos(a) * rr;
            const ty = src.y + 18 + Math.sin(a) * rr * 0.34;
            drawFourPointStar(ctx, tx, ty, 6, '#fef08a', undefined, a);
          }
          ctx.restore();
        }

        // Spiraling elemental ribbons feeding into the Z-Crystal
        for (let strand = 0; strand < 2; strand++) {
          ctx.save();
          ctx.strokeStyle = strand === 0 ? '#fde047' : pal.secondary;
          ctx.shadowColor = pal.glow;
          ctx.shadowBlur = 14;
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (let s = 0; s <= 18; s++) {
            const f = s / 18;
            const sy = src.y + 24 - f * 96;
            const rad = (38 - f * 26) * (1 - p * 0.2);
            const sx = src.x + Math.sin(f * Math.PI * 3 + p * 14 + strand * Math.PI) * rad;
            if (s === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Floating faceted Z-Crystal diamond above attacker
        const cy = src.y - 54 - Math.sin(p * Math.PI) * 14;
        const cScale = easeOutBack(Math.min(1, p * 2.2)) * (1 + Math.sin(p * Math.PI * 4) * 0.06);
        ctx.save();
        ctx.translate(src.x, cy);
        ctx.scale(cScale, cScale);
        ctx.shadowColor = pal.glow;
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.moveTo(0, -28);
        ctx.lineTo(20, -6);
        ctx.lineTo(14, 22);
        ctx.lineTo(0, 30);
        ctx.lineTo(-14, 22);
        ctx.lineTo(-20, -6);
        ctx.closePath();
        const cGrad = ctx.createLinearGradient(-16, -24, 16, 28);
        cGrad.addColorStop(0, '#ffffff');
        cGrad.addColorStop(0.42, pal.secondary);
        cGrad.addColorStop(1, pal.primary);
        ctx.fillStyle = cGrad;
        ctx.fill();
        ctx.strokeStyle = '#fef9c3';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        drawFourPointStar(ctx, 0, -2, 14, '#ffffff', undefined, p * 6, '#fde047');
        ctx.restore();
        ctx.restore();
      } else if (event.kind === 'miss') {
        if (event.moveName && attackerSide !== targetSide) {
          const dx = dst.x - src.x;
          const dy = dst.y - src.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          const nx = -dy / dist;
          const ny = dx / dist;
          const sideSign = attackerSide === 'me' ? 1 : -1;
          const missDst = {
            x: dst.x + nx * 64 * sideSign + dx * 0.14,
            y: dst.y + ny * 64 * sideSign - 32,
          };
          ctx.save();
          ctx.globalAlpha = 0.85;
          renderTypeAttack(Math.min(1, p * 0.92), src, missDst, false);
          ctx.restore();

          if (p >= 0.22) {
            const mp = clamp01((p - 0.22) / 0.78);
            const fade = mp > 0.74 ? (1 - mp) / 0.26 : Math.min(1, mp * 3.8);
            const floatY = dst.y - 46 - easeOutCubic(mp) * 18;
            ctx.save();
            ctx.globalAlpha = fade;
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.88)';
            ctx.lineWidth = 2.5;
            ctx.lineCap = 'round';
            for (let w = -1; w <= 1; w++) {
              const wy = dst.y + w * 14;
              const wx = dst.x - sideSign * (22 + mp * 24);
              ctx.beginPath();
              ctx.moveTo(wx, wy);
              ctx.lineTo(wx - sideSign * 26, wy);
              ctx.stroke();
            }
            ctx.font = '800 15px "Outfit", system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineJoin = 'round';
            ctx.lineWidth = 4.5;
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
            ctx.strokeText('ERROU!', dst.x, floatY);
            ctx.fillStyle = '#fde047';
            ctx.fillText('ERROU!', dst.x, floatY);
            ctx.restore();
          }
        } else {
          const fp = Math.sin(p * Math.PI);
          ctx.save();
          ctx.globalAlpha = fp * 0.82;
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(dst.x, dst.y, 14 + ep * 24, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      } else {
        renderTypeAttack(p, src, dst, isZAttack);
      }

      if (!reducedMotion && p < 1) {
        rafId = requestAnimationFrame(renderFrame);
      } else if (p >= 1) {
        ctx.clearRect(0, 0, widthRef.current, heightRef.current);
      }
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, widthRef.current, heightRef.current);
    };
  }, [activeVfx]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: `${width}px`, height: `${height}px` }}
      className="absolute inset-0 z-20 pointer-events-none"
    />
  );
};
