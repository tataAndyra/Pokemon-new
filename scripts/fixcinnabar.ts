import { readFileSync, writeFileSync } from 'fs';

const PATH = 'src/data/worldMaps.ts';
const W = 32;
const H = 20;
const grid: string[][] = Array.from({ length: H }, () => Array(W).fill('~'));
const set = (x: number, y: number, ch: string) => { grid[y][x] = ch; };
const rect = (x: number, y: number, w: number, h: number, ch: string) => {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (xx >= 0 && yy >= 0 && xx < W && yy < H) grid[yy][xx] = ch;
};

// Posições canônicas FRLG: Center NW, Gym norte-central, Mansão NE, Lab sudoeste/sul.
const BUILDINGS = [
  { id: 'cin_center', kind: 'pokecenter', x: 2, y: 2, w: 5, h: 3, label: 'Centro Pokémon' },
  { id: 'cin_gym', kind: 'gym', x: 13, y: 1, w: 6, h: 4, label: 'Ginásio Cinnabar (Blaine)', accentColor: '#dc2626' },
  { id: 'cin_lab', kind: 'lab', x: 6, y: 12, w: 5, h: 3, label: 'Lab. de Fósseis' },
  { id: 'cin_mansion', kind: 'house', x: 23, y: 1, w: 8, h: 5, label: 'Mansão Pokémon', accentColor: '#4c1d95' },
];
const PORTALS: [number, number][] = [[20, 0], [21, 0], [31, 10], [31, 11]];
const NPCS: [number, number][] = [[18, 5], [12, 13], [15, 14]];
const SIGNS: [number, number][] = [[10, 9], [24, 6], [9, 15]];
const SPAWNS: [number, number][] = [[20, 1], [21, 1], [30, 10], [30, 11], [26, 6]];

// Ilha: massa de terra x1..30 / y1..15 cercada de mar, com bordas de árvores.
rect(1, 1, 30, 15, '.');
for (let y = 1; y <= 15; y++) { set(0, y, '#'); set(31, y, '#'); }
set(4, 16, 'S'); set(5, 16, 'S');
// Praias
rect(1, 3, 2, 10, 'S');
rect(30, 6, 1, 9, 'S');
rect(2, 15, 28, 1, 'S');
// Vulcão: encosta rochosa oeste/SW atrás do Center (cênica, não explorável)
rect(1, 1, 1, 6, '^');
rect(1, 8, 2, 6, '^');
set(2, 9, '*');
set(8, 4, '*');
// Campos de grama (encontros terrestres) e grama escura (horda)
rect(7, 2, 5, 3, ',');
rect(3, 13, 3, 2, ',');
rect(7, 8, 2, 2, ',');
rect(17, 12, 3, 1, ';');
rect(17, 14, 2, 1, ';');
// Cercas vivas / árvores ao redor da Mansão
rect(21, 6, 1, 4, '#');
// Estradas em "U" canônico: rua norte (portas do Center/Gym), doca N, entrada
// da Mansão, rua principal ao píer leste, conector ao Lab e rua sul/praia.
rect(20, 1, 2, 5, '=');
rect(3, 5, 20, 1, '=');
rect(15, 5, 2, 6, '=');
rect(4, 9, 13, 1, '=');
rect(7, 10, 23, 2, '=');
rect(26, 6, 2, 5, '=');
rect(11, 12, 4, 4, '=');
rect(4, 15, 24, 1, '=');
set(12, 13, '=');
set(8, 15, '=');
// Píer leste (ponte) e portais
set(30, 10, '_'); set(30, 11, '_');
for (const [x, y] of PORTALS) set(x, y, 'P');
// Substrato dos prédios + sinais/NPCs em tile andável
for (const b of BUILDINGS) rect(b.x, b.y, b.w, b.h, '=');
set(24, 6, '.');
for (const [x, y] of [...NPCS, ...SIGNS]) if (!['.', ',', ';', '=', 'S', '_', 'P'].includes(grid[y][x])) set(x, y, '.');
for (const [x, y] of PORTALS) set(x, y, 'P');

const rows = grid.map((r) => r.join(''));

// ---- Validação (falha antes de escrever qualquer coisa) ----
const ALLOWED = new Set(['#', '~', 'S', '.', ',', ';', '=', '^', '*', 'P', '_']);
for (const [i, r] of rows.entries()) {
  if (r.length !== W) throw new Error(`row ${i} length ${r.length}`);
  for (const ch of r) if (!ALLOWED.has(ch)) throw new Error(`row ${i} char invalido ${ch}`);
}
const inBuilding = (x: number, y: number) => BUILDINGS.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
for (let i = 0; i < BUILDINGS.length; i++) for (let j = i + 1; j < BUILDINGS.length; j++) {
  const a = BUILDINGS[i], b = BUILDINGS[j];
  if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) throw new Error(`buildings overlap ${a.id}/${b.id}`);
}
const WALK = new Set(['.', ',', ';', '=', 'S', '_', 'P']);
const seen = new Set<string>();
const q: [number, number][] = [];
for (const [sx, sy] of SPAWNS) { seen.add(`${sx},${sy}`); q.push([sx, sy]); }
while (q.length) {
  const [x, y] = q.shift()!;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
    if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(k) || inBuilding(nx, ny) || !WALK.has(grid[ny][nx])) continue;
    seen.add(k); q.push([nx, ny]);
  }
}
const mustReach = (label: string, x: number, y: number) => {
  if (!seen.has(`${x},${y}`)) throw new Error(`${label} unreachable (${x},${y}) tile=${grid[y][x]}`);
};
for (const [x, y] of PORTALS) mustReach('portal', x, y);
for (const [x, y] of NPCS) mustReach('npc', x, y);
for (const [x, y] of SIGNS) mustReach('sign', x, y);
// Tiles logo ao sul das portas (capacho/saída dos interiores)
for (const [x, y] of [[4, 5], [15, 5], [16, 5], [26, 6], [27, 6], [8, 15]]) mustReach('door-south', x, y);
if (!rows.some((r) => r.includes(','))) throw new Error('sem tall_grass');
if (!rows.some((r) => r.includes(';'))) throw new Error('sem dark_grass');
if (!rows.some((r) => r.includes('~'))) throw new Error('sem agua');

// ---- Aplicação cirúrgica em worldMaps.ts ----
let src = readFileSync(PATH, 'utf8');
function zoneRange(id: string): [number, number] {
  const start = src.indexOf(`  ${id}: {`);
  if (start < 0) throw new Error(`zone start ${id}`);
  const endMarker = src.indexOf('\n  } as WorldMapZone,', start);
  const endAlt = src.indexOf('\n  },\n', start);
  const end = endMarker > 0 ? endMarker : endAlt;
  if (end <= start) throw new Error(`zone end ${id}`);
  return [start, end];
}
{
  const [zs, ze] = zoneRange('kanto_cinnabar');
  let block = src.slice(zs, ze);
  const tilesLit = `tiles: parseTiles([\n${rows.map((r) => `      '${r}',`).join('\n')}\n    ]),`;
  if (!/tiles: parseTiles\(\[/.test(block)) throw new Error('cinnabar tiles');
  block = block.replace(/tiles: parseTiles\(\[[\s\S]*?\]\)/, tilesLit);
  const bLines = BUILDINGS.map((b) => `      { id: '${b.id}', kind: '${b.kind}', x: ${b.x}, y: ${b.y}, w: ${b.w}, h: ${b.h}, label: '${b.label}'${b.accentColor ? `, accentColor: '${b.accentColor}'` : ''} },`).join('\n');
  block = block.replace(/buildings: \[[\s\S]*?\n    \]/, `buildings: [\n${bLines}\n    ]`);
  block = block.replace("{ x: 23, y: 11, title: 'Lab. de Fósseis'", "{ x: 9, y: 15, title: 'Lab. de Fósseis'");
  if (!block.includes("title: 'Mansão Pokémon'")) {
    const sIdx = block.indexOf('signs: [');
    const pIdx = block.indexOf('portals: [', sIdx);
    const close = block.lastIndexOf('],', pIdx);
    if (sIdx < 0 || pIdx < 0 || close < sIdx) throw new Error('cinnabar signs anchor');
    const extra = `      { x: 24, y: 6, title: 'Mansão Pokémon', text: 'A mansão abandonada dos pesquisadores de Cinnabar. Lá dentro, diários falam de um experimento genético que fugiu do controle... Mewtwo.' },\n      { x: 9, y: 15, title: 'Lab. de Fósseis', text: 'O laboratório revive fósseis antigos. Cuidado com a subida ao vulcão a oeste — Magmar e Rhydon adoram emboscar nas pedras.' },\n    `;
    block = block.slice(0, close) + extra + block.slice(close);
  }
  src = src.slice(0, zs) + block + src.slice(ze);
}
{
  const [ms, me] = zoneRange('kanto_cinnabar_mansion_1f');
  let mb = src.slice(ms, me);
  const before = mb.split("targetZoneId: 'kanto_cinnabar', targetX: 23, targetY: 5").length - 1;
  mb = mb.split("targetZoneId: 'kanto_cinnabar', targetX: 23, targetY: 5").join("targetZoneId: 'kanto_cinnabar', targetX: 26, targetY: 6");
  console.log(`mansion exits retargeted: ${before}`);
  src = src.slice(0, ms) + mb + src.slice(me);
}
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE');
for (const r of rows) console.log(r);
