// Arnês: executa drawBuilding() real com um canvas falso que grava em SVG.
import fs from 'node:fs';
import { drawBuilding } from './src/utils/worldArt.ts';

const mode = process.argv[2] || 'after'; // 'before' | 'after'
const TS = 44;

function makeCtx() {
  const grads = [];
  const shapes = [];
  let path = [];
  let cur = null;
  const stack = [];
  const ctm = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  const pt = (x, y) => [ctm.a * x + ctm.c * y + ctm.e, ctm.b * x + ctm.d * y + ctm.f];
  const fmt = (n) => Math.round(n * 10) / 10;
  const pathStr = () => path.map((seg) => seg.join(' ')).join(' ');
  const gradUrl = (g) => {
    if (typeof g === 'string') return g;
    if (g && g.__grad) return `url(#g${g.id})`;
    return '#000';
  };
  const ctx = {
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, font: '', textAlign: 'start', globalAlpha: 1,
    save() { stack.push({ ...ctm, fillStyle: this.fillStyle, strokeStyle: this.strokeStyle, lineWidth: this.lineWidth, font: this.font, textAlign: this.textAlign, globalAlpha: this.globalAlpha }); },
    restore() { const s = stack.pop(); if (!s) return; Object.assign(ctm, s); this.fillStyle = s.fillStyle; this.strokeStyle = s.strokeStyle; this.lineWidth = s.lineWidth; this.font = s.font; this.textAlign = s.textAlign; this.globalAlpha = s.globalAlpha; },
    translate(x, y) { const e = ctm.a * x + ctm.c * y + ctm.e, f = ctm.b * x + ctm.d * y + ctm.f; ctm.e = e; ctm.f = f; },
    rotate(rad) { const cos = Math.cos(rad), sin = Math.sin(rad); const { a, b, c, d } = ctm; ctm.a = a * cos + c * sin; ctm.b = b * cos + d * sin; ctm.c = c * cos - a * sin; ctm.d = d * cos - b * sin; },
    scale(sx, sy) { ctm.a *= sx; ctm.b *= sx; ctm.c *= sy; ctm.d *= sy; },
    beginPath() { path = []; },
    closePath() { path.push(['Z']); },
    moveTo(x, y) { const [X, Y] = pt(x, y); path.push(['M', fmt(X), fmt(Y)]); cur = [X, Y]; },
    lineTo(x, y) { const [X, Y] = pt(x, y); path.push(['L', fmt(X), fmt(Y)]); cur = [X, Y]; },
    quadraticCurveTo(cx, cy, x, y) { const [CX, CY] = pt(cx, cy); const [X, Y] = pt(x, y); path.push(['Q', fmt(CX), fmt(CY), fmt(X), fmt(Y)]); cur = [X, Y]; },
    bezierCurveTo(c1x, c1y, c2x, c2y, x, y) { const [A, B] = pt(c1x, c1y); const [C, D] = pt(c2x, c2y); const [X, Y] = pt(x, y); path.push(['C', fmt(A), fmt(B), fmt(C), fmt(D), fmt(X), fmt(Y)]); cur = [X, Y]; },
    arc(x, y, r, a0 = 0, a1 = Math.PI * 2) {
      const steps = 20;
      for (let i = 0; i <= steps; i++) {
        const ang = a0 + ((a1 - a0) * i) / steps;
        const [X, Y] = pt(x + r * Math.cos(ang), y + r * Math.sin(ang));
        path.push([i === 0 && !cur ? 'M' : 'L', fmt(X), fmt(Y)]);
        cur = [X, Y];
      }
    },
    ellipse(x, y, rx, ry, rot = 0, a0 = 0, a1 = Math.PI * 2) {
      const steps = 20;
      for (let i = 0; i <= steps; i++) {
        const ang = a0 + ((a1 - a0) * i) / steps;
        const [X, Y] = pt(x + rx * Math.cos(ang) * Math.cos(rot) - ry * Math.sin(ang) * Math.sin(rot), y + rx * Math.cos(ang) * Math.sin(rot) + ry * Math.sin(ang) * Math.cos(rot));
        path.push([i === 0 && !cur ? 'M' : 'L', fmt(X), fmt(Y)]);
        cur = [X, Y];
      }
    },
    roundRect(x, y, w, h, radii = 0) {
      const r = Array.isArray(radii) ? radii : [radii, radii, radii, radii];
      const [tl, tr, br, bl] = [r[0] || 0, r[1] || 0, r[2] || 0, r[3] || 0];
      const P = (px, py) => pt(px, py);
      let [sx, sy] = P(x + tl, y); path.push(['M', fmt(sx), fmt(sy)]);
      let [ex, ey] = P(x + w - tr, y); path.push(['L', fmt(ex), fmt(ey)]);
      path.push(['Q', ...P(x + w, y).map(fmt), ...P(x + w, y + tr).map(fmt)]);
      [ex, ey] = P(x + w, y + h - br); path.push(['L', fmt(ex), fmt(ey)]);
      path.push(['Q', ...P(x + w, y + h).map(fmt), ...P(x + w - br, y + h).map(fmt)]);
      [ex, ey] = P(x + bl, y + h); path.push(['L', fmt(ex), fmt(ey)]);
      path.push(['Q', ...P(x, y + h).map(fmt), ...P(x, y + h - bl).map(fmt)]);
      [ex, ey] = P(x, y + tl); path.push(['L', fmt(ex), fmt(ey)]);
      path.push(['Q', ...P(x, y).map(fmt), ...P(x + tl, y).map(fmt)]);
      path.push(['Z']);
    },
    rect(x, y, w, h) { this.roundRect(x, y, w, h, 0); },
    clip() {},
    fill() { shapes.push(`<path d="${pathStr()}" fill="${gradUrl(this.fillStyle)}" fill-opacity="${this.globalAlpha}" stroke="none"/>`); },
    stroke() { shapes.push(`<path d="${pathStr()}" fill="none" stroke="${gradUrl(this.strokeStyle)}" stroke-width="${this.lineWidth}" stroke-opacity="${this.globalAlpha}"/>`); },
    fillRect(x, y, w, h) { const savePath = path; path = []; this.rect(x, y, w, h); this.fill(); path = savePath; },
    strokeRect(x, y, w, h) { const savePath = path; path = []; this.rect(x, y, w, h); this.stroke(); path = savePath; },
    fillText(txt, x, y) {
      const [X, Y] = pt(x, y);
      const m = /([\d.]+)px/.exec(this.font || '');
      const size = m ? parseFloat(m[1]) : 12;
      shapes.push(`<text x="${fmt(X)}" y="${fmt(Y)}" font-size="${size}" font-weight="bold" fill="${gradUrl(this.fillStyle)}" text-anchor="${this.textAlign === 'center' ? 'middle' : this.textAlign === 'end' ? 'end' : 'start'}">${String(txt).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`);
    },
    createLinearGradient(x0, y0, x1, y1) {
      const g = { __grad: true, id: grads.length, x0, y0, x1, y1, stops: [] };
      g.addColorStop = (off, col) => g.stops.push([off, col]);
      grads.push(g); return g;
    },
    createRadialGradient(x0, y0, r0, x1, y1, r1) { return this.createLinearGradient(x0, y0, x1, y1); },
    measureText(t) { return { width: ('' + t).length * 6 }; },
  };
  return { ctx, shapes, grads };
}

function renderPanel(b, ox, oy, ts) {
  const { ctx, shapes, grads } = makeCtx();
  ctx.translate(ox, oy);
  drawBuilding(ctx, b, ts, 2.5);
  const defs = grads.map(g => {
    const stops = g.stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');
    return `<linearGradient id="g${g.id}" gradientUnits="userSpaceOnUse" x1="${g.x0}" y1="${g.y0}" x2="${g.x1}" y2="${g.y1}">${stops}</linearGradient>`;
  }).join('');
  // gradientes foram criados em coords locais (pré-translate do painel): ajustar seria complexo; ids colidem entre painéis -> prefixar
  return { svg: shapes.join('\n'), defs, grads };
}

const buildings = [
  { id: 'h1', kind: 'house', x: 0, y: 0, w: 4, h: 3, label: 'Casa' },
  { id: 'pc', kind: 'pokecenter', x: 0, y: 0, w: 4, h: 3, label: 'Centro Pokémon' },
  { id: 'pm', kind: 'pokemart', x: 0, y: 0, w: 4, h: 3, label: 'PokéMart' },
  { id: 'gy', kind: 'gym', x: 0, y: 0, w: 6, h: 4, label: 'Ginásio Pewter (Brock)' },
  { id: 'lb', kind: 'lab', x: 0, y: 0, w: 4, h: 3, label: 'Laboratório do Prof. Carvalho' },
  { id: 'cs', kind: 'casino', x: 0, y: 0, w: 5, h: 3, label: 'Game Corner' },
  { id: 'h2', kind: 'house', x: 0, y: 0, w: 6, h: 4, label: 'Casa Grande' },
];

let panels;
if (mode === 'before') {
  panels = [{ b: buildings[0], title: 'ANTES · casinha atual' }];
} else {
  panels = buildings.map(b => ({ b, title: b.label }));
}
const COLS = mode === 'before' ? 1 : 3;
const cw = 6 * TS + 40, ch = 4 * TS + 64;
const rows = Math.ceil(panels.length / COLS);
const W = COLS * cw + 20, H = rows * ch + 20;
let body = '';
const allDefs = [];
panels.forEach((p, i) => {
  const ox = 10 + (i % COLS) * cw;
  const oy = 10 + Math.floor(i / COLS) * ch;
  const r = renderPanel(p.b, ox + 20, oy + 44, TS);
  const prefixed = r.grads.map((g, gi) => {
    const stops = g.stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');
    return `<linearGradient id="p${i}g${gi}" gradientUnits="userSpaceOnUse" x1="${g.x0 + ox + 20}" y1="${g.y0 + oy + 44}" x2="${g.x1 + ox + 20}" y2="${g.y1 + oy + 44}">${stops}</linearGradient>`;
  });
  allDefs.push(...prefixed);
  let s = r.svg;
  r.grads.forEach((g, gi) => { s = s.split(`url(#g${gi})`).join(`url(#p${i}g${gi})`); });
  body += `<text x="${ox + 20}" y="${oy + 26}" font-size="16" font-weight="bold" fill="#f3e9d2" font-family="Arial">${p.title}</text>\n`;
  body += `<rect x="${ox + 12}" y="${oy + 36}" width="${p.b.w * TS + 16}" height="${p.b.h * TS + 18}" fill="#7aa05a" rx="8"/>\n`;
  body += s + '\n';
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Arial, Helvetica, sans-serif"><rect width="100%" height="100%" fill="#22331d"/><defs>${allDefs.join('')}</defs>${body}</svg>`;
const out = mode === 'before' ? 'C:\\Users\\DRE\\AppData\\Local\\Temp\\opencode\\buildings-before.svg' : 'C:\\Users\\DRE\\AppData\\Local\\Temp\\opencode\\buildings-after.svg';
fs.writeFileSync(out, svg);
console.log('ok', out, W, H);
