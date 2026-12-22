/**
 * Piloto Pallet (Fase 0/2): monta os tiles 32x20 por retângulos em grade
 * (nunca ASCII contado na mão) e grava em kanto_pallet via worldMaps.ts.
 * Legenda CHAR_MAP: # árvore . grama = caminho P portal ~ água _ ponte
 * S areia * ore f flores B berry_tree X badge_gate (só visual sob prédio)
 *
 * Uso: npx tsx scripts/genpallet.ts
 */
import { readFileSync, writeFileSync } from 'fs';

const PATH = 'src/data/worldMaps.ts';
const W = 32;
const H = 20;
const grid: string[][] = Array.from({ length: H }, () => Array.from({ length: W }, () => '.'));
const set = (x: number, y: number, c: string) => {
  if (x >= 0 && x < W && y >= 0 && y < H) grid[y][x] = c;
};
const rect = (x0: number, y0: number, x1: number, y1: number, c: string) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c);
};
const hline = (y: number, x0: number, x1: number, c: string) => rect(x0, y, x1, y, c);
const vline = (x: number, y0: number, y1: number, c: string) => rect(x, y0, x, y1, c);

// Borda: fileira 0 e 19 de árvores com portais N/S; laterais em #.
for (let x = 0; x < W; x++) {
  set(x, 0, '#');
  set(x, H - 1, '#');
}
for (let y = 0; y < H; y++) {
  set(0, y, '#');
  set(W - 1, y, '#');
}
set(15, 0, 'P'); set(16, 0, 'P');
set(15, H - 1, 'P'); set(16, H - 1, 'P');
// Segunda fileira irregular (recortes pra não parecer caixa perfeita)
for (const [x, y] of [[1, 1], [2, 1], [29, 1], [30, 1], [1, 2], [30, 2], [1, 18], [30, 18], [2, 18], [29, 18]]) set(x, y, '#');

// Prédios (visual): casa(4,3,4x3) casa rival(23,3,4x3) lab(19,11,5x3 via X)
rect(4, 3, 7, 5, 'X');
rect(23, 3, 26, 5, 'X');
rect(19, 11, 23, 13, 'X');

// Caminhos: vertical central (x15-16) do portal norte até a praça,
// horizontal y10 ligando as casas, e descida à praia sul.
vline(15, 1, 10, '=');
vline(16, 1, 10, '=');
set(15, 0, 'P'); set(16, 0, 'P'); // portal norte preservado
hline(10, 3, 13, '=');
hline(10, 18, 28, '=');
vline(15, 10, 18, '=');
vline(16, 10, 18, '=');
hline(14, 12, 19, '=');
hline(18, 15, 16, '_');

// Lagoas de pesca (oeste e leste, sul)
rect(3, 16, 8, 17, '~');
rect(24, 16, 29, 17, '~');
rect(3, 18, 8, 18, '~');
rect(24, 18, 28, 18, '~');
// Areia ao redor das lagoas e na praia sul
for (const [x, y] of [[3, 15], [4, 15], [5, 15], [6, 15], [7, 15], [8, 15], [24, 15], [25, 15], [26, 15], [27, 15], [28, 15], [29, 15], [2, 16], [2, 17], [30, 16], [30, 17], [9, 18], [29, 18], [14, 18], [17, 18]]) set(x, y, 'S');
hline(18, 9, 14, 'S');
hline(18, 17, 23, 'S');
// Junco/ore decorativo na margem (sólido visual, fora do caminho)
set(11, 17, '*');
set(20, 17, '*');

// Flores e berry trees decorativas (longe de portais/portas)
for (const [x, y] of [[2, 2], [3, 2], [28, 2], [29, 2], [2, 7], [3, 7], [28, 7], [29, 7], [12, 2], [13, 2], [18, 2], [19, 2], [12, 14], [19, 14], [12, 15], [19, 15]]) set(x, y, 'f');
for (const [x, y] of [[2, 9], [29, 9], [2, 12], [29, 12]]) set(x, y, 'B');

const ROWS = grid.map((r) => r.join(''));
for (const r of ROWS) if (r.length !== 32) throw new Error(`linha ${r.length}`);

// Porta sul dos prédios: tile logo abaixo deve ser caminho/grama andável.
for (const r of ROWS) console.log(r);

// --- Grava em worldMaps.ts ---
let src = readFileSync(PATH, 'utf8');
const zStart = src.indexOf('  kanto_pallet: {');
if (zStart < 0) throw new Error('kanto_pallet não encontrada');
const zEnd = src.indexOf('\n  },\n', zStart);
if (zEnd < 0) throw new Error('fim não encontrado');
let block = src.slice(zStart, zEnd);
const tStart = block.indexOf('tiles: parseTiles([');
const tEnd = block.indexOf('])', tStart);
if (tStart < 0 || tEnd < 0) throw new Error('tiles não encontrados');
const newTiles = `tiles: parseTiles([\n${ROWS.map((r) => `      '${r}',`).join('\n')}\n    `;
block = block.slice(0, tStart) + newTiles + block.slice(tEnd);

const sStart = block.indexOf('signs: [');
const sEnd = block.indexOf('],', sStart);
if (sStart < 0 || sEnd < 0) throw new Error('signs não encontrados');
const newSigns = `signs: [
      { x: 13, y: 9, title: 'Pallet Town', text: 'Sua grande jornada começa aqui! À esquerda, sua casa. À direita, o Lab. do Prof. Carvalho, onde você escolhe seu inicial. Ao norte, a Rota 1 leva a Viridian City.' },
      { x: 13, y: 15, title: 'Praia Sul de Pallet', text: 'Rota 21 Marítima rumo à Ilha Cinnabar (requer 2 Insígnias ou Surf). Use [F] na beira da água para pescar!' },
    `;
block = block.slice(0, sStart) + newSigns + block.slice(sEnd);

src = src.slice(0, zStart) + block + src.slice(zEnd);
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE pallet pilot generated');
