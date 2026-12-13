import { readFileSync, writeFileSync } from 'fs';
import { WORLD_ZONES } from '../src/data/worldMaps.ts';

const W = 32;
const H = 20;
const WALK = new Set(['.', ',', ';', '=', 'S', '_', 'P', 'f', 'I']);
type Grid = string[][];
const blank = (fill: string): Grid => Array.from({ length: H }, () => Array(W).fill(fill));
function rect(g: Grid, x: number, y: number, w: number, h: number, ch: string) {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (g[yy]) g[yy][xx] = ch;
}
function border(g: Grid, ch: string) {
  for (let x = 0; x < W; x++) { g[0][x] = ch; g[H - 1][x] = ch; }
  for (let y = 0; y < H; y++) { g[y][0] = ch; g[y][W - 1] = ch; }
}
const q = (s: string) => JSON.stringify(s);

function validate(name: string, g: Grid, buildings: any[], npcs: any[], signs: any[], portals: any[], sx: number, sy: number) {
  const inB = (x: number, y: number) => buildings.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  const seen = new Set<string>([`${sx},${sy}`]);
  const queue: [number, number][] = [[sx, sy]];
  while (queue.length) {
    const [x, y] = queue.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(k) || inB(nx, ny) || !WALK.has(g[ny][nx])) continue;
      seen.add(k);
      queue.push([nx, ny]);
    }
  }
  for (const p of portals) if (!seen.has(`${p.x},${p.y}`)) throw new Error(`${name}: portal (${p.x},${p.y}) inalcançável`);
  for (const n of npcs) if (!seen.has(`${n.x},${n.y}`)) throw new Error(`${name}: npc ${n.id} inalcançável`);
  for (const s of signs) if (!seen.has(`${s.x},${s.y}`)) throw new Error(`${name}: placa (${s.x},${s.y}) inalcançável`);
  console.log(`OK ${name} tiles=${seen.size}`);
}

const npcLit = (n: any) => `{ id: ${q(n.id)}, name: ${q(n.name)}, role: ${q(n.role)}, x: ${n.x}, y: ${n.y}, dir: ${q(n.dir)}, jacketColor: ${q(n.jacketColor)}, hairColor: ${q(n.hairColor)}${n.jacketStyle ? `, jacketStyle: ${q(n.jacketStyle)}` : ''}${n.eventId ? `, eventId: ${q(n.eventId)}` : ''}, dialogue: [${n.dialogue.map(q).join(', ')}] }`;
const tilesLit = (g: Grid) => `parseTiles([\n${g.map((r) => `      ${q(r.join(''))},`).join('\n')}\n    ])`;
function zoneText(spec: any): string {
  return `  ${spec.zoneId}: {
    id: ${q(spec.zoneId)}, name: ${q(spec.name)}, subtitle: ${q(spec.subtitle)},
    region: ${q(spec.region)}, width: 32, height: 20, requiredBadges: 0,
    palette: ${spec.palette},
    tiles: ${tilesLit(spec.grid)},
    buildings: [
      ${spec.buildings.map((b: any) => `{ id: ${q(b.id)}, kind: ${q(b.kind)}, x: ${b.x}, y: ${b.y}, w: ${b.w}, h: ${b.h}, label: ${q(b.label)} }`).join(',\n      ')},
    ],
    signs: [
      ${spec.signs.map((s: any) => `{ x: ${s.x}, y: ${s.y}, title: ${q(s.title)}, text: ${q(s.text)} }`).join(',\n      ')},
    ],
    portals: [
      ${spec.portals.map((p: any) => `{ x: ${p.x}, y: ${p.y}, targetZoneId: ${q(p.targetZoneId)}, targetX: ${p.targetX}, targetY: ${p.targetY}, label: ${q(p.label)} }`).join(',\n      ')},
    ],
    npcs: [
      ${spec.npcs.map(npcLit).join(',\n      ')},
    ],
    wildPool: [
      ${spec.pool.map((e: any) => `{ speciesId: ${e.speciesId}, minLv: ${e.minLv}, maxLv: ${e.maxLv}, weight: ${e.weight}, terrain: '${e.terrain || 'grass'}' }`).join(',\n      ')},
    ],
  },
`;
}

// ---------------- Bosque da Árvore da Vida (Xerneas) ----------------
const grove = blank('.');
border(grove, '#');
rect(grove, 15, 0, 2, 20, '='); // trilha principal
rect(grove, 13, 16, 6, 4, '='); // praça sul
rect(grove, 10, 7, 12, 3, '='); // clareira sob a árvore
rect(grove, 12, 2, 8, 5, '#'); // copa da Grande Árvore (prédio)
rect(grove, 16, 7, 1, 1, '+'); // heal pad na clareira
rect(grove, 3, 8, 6, 3, ','); rect(grove, 23, 8, 6, 3, ',');
rect(grove, 3, 13, 7, 3, ','); rect(grove, 22, 13, 7, 3, ',');
rect(grove, 3, 8, 2, 1, ';'); rect(grove, 26, 8, 2, 1, ';');
rect(grove, 2, 2, 4, 3, '#'); rect(grove, 26, 2, 4, 3, '#');
rect(grove, 2, 17, 4, 2, '#'); rect(grove, 26, 17, 4, 2, '#');
rect(grove, 24, 16, 5, 3, '~'); // lagoa
rect(grove, 15, 19, 2, 1, 'P');
const groveSpec = {
  zoneId: 'event_christmas_grove',
  name: 'Bosque da Árvore da Vida',
  subtitle: 'Evento de Natal · Santuário do Xerneas',
  region: 'kanto',
  palette: `{ grass: '#4ade80', grassAlt: '#22c55e', tallGrass: '#15803d', darkGrass: '#14532d', path: '#fef3c7', pathBorder: '#fcd34d', water: '#38bdf8', tree: '#166534', treeDark: '#14532d', ambient: 'sunlight' }`,
  grid: grove,
  buildings: [{ id: 'xmas_great_tree', kind: 'house', x: 12, y: 2, w: 8, h: 5, label: 'Grande Árvore da Vida' }],
  signs: [
    { x: 14, y: 17, title: 'Bosque da Árvore da Vida', text: 'Evento de Natal! Cace no bosque. Capture 8 espécies daqui (e o Regice da Floresta) para despertar o Xerneas sob a Grande Árvore!' },
    { x: 11, y: 7, title: 'Altar da Vida', text: 'Capture 8 espécies distintas deste bosque — e tenha o Regice na Pokédex — para quebrar o selo da vida.' },
  ],
  portals: [
    { x: 15, y: 19, targetZoneId: 'event_christmas_village', targetX: 30, targetY: 10, label: 'Sul → Vila Nevada' },
    { x: 16, y: 19, targetZoneId: 'event_christmas_village', targetX: 30, targetY: 11, label: 'Sul → Vila Nevada' },
  ],
  npcs: [
    { id: 'xmas_grove_guide', name: 'Guardião da Árvore', role: 'guide', x: 14, y: 16, dir: 'down', jacketColor: '#166534', hairColor: '#78350f', dialogue: ['A Grande Árvore floresce só no Natal...', 'O Xerneas repousa sob ela. Capture 8 espécies do bosque — e traga o Regice da Floresta na Pokédex!'] },
    { id: 'xerneas_altar', name: 'Altar da Vida', role: 'event', eventId: 'christmas', x: 16, y: 8, dir: 'down', jacketColor: '#16a34a', hairColor: '#fef3c7', jacketStyle: 'kimono', dialogue: ['Uma aura de vida antiga paira sobre a clareira...'] },
  ],
  pool: [
    { speciesId: 585, minLv: 36, maxLv: 48, weight: 18 }, { speciesId: 270, minLv: 32, maxLv: 44, weight: 16 },
    { speciesId: 273, minLv: 32, maxLv: 44, weight: 16 }, { speciesId: 755, minLv: 34, maxLv: 46, weight: 14 },
    { speciesId: 666, minLv: 36, maxLv: 48, weight: 12 }, { speciesId: 670, minLv: 40, maxLv: 50, weight: 8 },
    { speciesId: 764, minLv: 40, maxLv: 50, weight: 8 }, { speciesId: 271, minLv: 40, maxLv: 50, weight: 6 },
    { speciesId: 274, minLv: 42, maxLv: 52, weight: 6 }, { speciesId: 586, minLv: 46, maxLv: 54, weight: 5 },
    { speciesId: 756, minLv: 44, maxLv: 52, weight: 5 }, { speciesId: 470, minLv: 46, maxLv: 54, weight: 4 },
    { speciesId: 671, minLv: 46, maxLv: 54, weight: 4 },
  ],
};

// ---------------- Aurora Boreal (Articuno) ----------------
const aurora = blank('I');
border(aurora, '#');
rect(aurora, 15, 0, 2, 20, '=');
rect(aurora, 13, 16, 6, 4, '=');
rect(aurora, 2, 2, 7, 4, '='); // clareira do altar a noroeste
rect(aurora, 3, 2, 1, 1, '+');
rect(aurora, 2, 8, 6, 3, ','); rect(aurora, 22, 8, 6, 3, ',');
rect(aurora, 3, 13, 7, 3, ','); rect(aurora, 21, 13, 7, 3, ',');
rect(aurora, 2, 8, 2, 1, ';'); rect(aurora, 25, 8, 2, 1, ';');
rect(aurora, 23, 2, 6, 3, '#'); // Arco de Gelo (prédio)
rect(aurora, 20, 16, 6, 3, '~'); // lago congelado
rect(aurora, 2, 17, 4, 2, '#'); rect(aurora, 26, 17, 4, 2, '#');
rect(aurora, 15, 19, 2, 1, 'P');
const auroraSpec = {
  zoneId: 'event_christmas_aurora',
  name: 'Aurora Boreal',
  subtitle: 'Evento de Natal · Santuário do Articuno',
  region: 'sinnoh',
  palette: `{ grass: '#bfdbfe', grassAlt: '#93c5fd', tallGrass: '#60a5fa', darkGrass: '#1d4ed8', path: '#e2e8f0', pathBorder: '#94a3b8', water: '#0ea5e9', tree: '#1e3a8a', treeDark: '#172554', ambient: 'snow' }`,
  grid: aurora,
  buildings: [{ id: 'xmas_ice_arch', kind: 'house', x: 23, y: 2, w: 6, h: 3, label: 'Arco de Gelo' }],
  signs: [
    { x: 14, y: 17, title: 'Aurora Boreal', text: 'Evento de Natal! Cace sob a aurora. Capture 8 espécies daqui (e o Xerneas do Bosque) para despertar o Articuno no altar a noroeste!' },
    { x: 8, y: 6, title: 'Altar da Aurora', text: 'Capture 8 espécies distintas desta clareira — e tenha o Xerneas na Pokédex — para quebrar o selo gelado.' },
  ],
  portals: [
    { x: 15, y: 19, targetZoneId: 'event_christmas_village', targetX: 1, targetY: 10, label: 'Sul → Vila Nevada' },
    { x: 16, y: 19, targetZoneId: 'event_christmas_village', targetX: 1, targetY: 11, label: 'Sul → Vila Nevada' },
  ],
  npcs: [
    { id: 'xmas_aurora_guide', name: 'Observadora da Aurora', role: 'guide', x: 14, y: 16, dir: 'down', jacketColor: '#1d4ed8', hairColor: '#e0f2fe', dialogue: ['A aurora só dança sobre esta clareira no Natal...', 'O Articuno repousa a noroeste. Capture 8 espécies daqui — e traga o Xerneas do Bosque na Pokédex!'] },
    { id: 'articuno_altar', name: 'Altar da Aurora', role: 'event', eventId: 'christmas', x: 4, y: 3, dir: 'down', jacketColor: '#0ea5e9', hairColor: '#e0f2fe', jacketStyle: 'kimono', dialogue: ['Um frio sagrado envolve o altar...'] },
  ],
  pool: [
    { speciesId: 361, minLv: 38, maxLv: 48, weight: 18 }, { speciesId: 613, minLv: 38, maxLv: 48, weight: 16 },
    { speciesId: 574, minLv: 38, maxLv: 48, weight: 12 }, { speciesId: 363, minLv: 40, maxLv: 50, weight: 12 },
    { speciesId: 10103, minLv: 40, maxLv: 50, weight: 10 }, { speciesId: 615, minLv: 42, maxLv: 52, weight: 8 },
    { speciesId: 87, minLv: 42, maxLv: 52, weight: 8 }, { speciesId: 131, minLv: 44, maxLv: 54, weight: 6 },
    { speciesId: 576, minLv: 46, maxLv: 54, weight: 5 }, { speciesId: 614, minLv: 46, maxLv: 54, weight: 5 },
    { speciesId: 478, minLv: 48, maxLv: 55, weight: 3 }, { speciesId: 362, minLv: 48, maxLv: 55, weight: 3 },
    { speciesId: 364, minLv: 48, maxLv: 55, weight: 4 }, { speciesId: 10104, minLv: 48, maxLv: 55, weight: 3 },
  ],
};

validate('grove', grove, groveSpec.buildings, groveSpec.npcs, groveSpec.signs, groveSpec.portals, 15, 17);
validate('aurora', aurora, auroraSpec.buildings, auroraSpec.npcs, auroraSpec.signs, auroraSpec.portals, 15, 17);

const PATH = 'src/data/worldMaps.ts';
let src = readFileSync(PATH, 'utf8');
if (src.includes('event_christmas_grove:')) throw new Error('zonas extras de Natal já inseridas');

// 1) Vila: portais leste (Bosque) e oeste (Aurora) + tiles P nas bordas
const vIdx = src.indexOf('  event_christmas_village: {');
if (vIdx < 0) throw new Error('vila não encontrada');
const vEnd = src.indexOf('\n  event_christmas_forest: {', vIdx);
if (vEnd < 0) throw new Error('fim da vila não encontrado');
let vBlock = src.slice(vIdx, vEnd);
const tilesStartRel = vBlock.indexOf('tiles: parseTiles([');
const tilesEndRel = vBlock.indexOf('])', tilesStartRel);
if (tilesStartRel < 0 || tilesEndRel < 0) throw new Error('tiles da vila não encontrados');
const tileRows = [...vBlock.slice(tilesStartRel, tilesEndRel).matchAll(/"([^"]*)"/g)].map((m) => m[1].split(''));
if (tileRows.length !== 20) throw new Error(`vila: ${tileRows.length} linhas de tiles`);
tileRows[10][31] = 'P';
tileRows[11][31] = 'P';
tileRows[10][0] = 'P';
tileRows[11][0] = 'P';
const newTiles = `tiles: parseTiles([\n${tileRows.map((r) => `      "${r.join('')}",`).join('\n')}\n    `;
vBlock = vBlock.slice(0, tilesStartRel) + newTiles + vBlock.slice(tilesEndRel);
// insere os 4 portais novos no array portals da vila (antes do fechamento dele)
const portalsStartRel = vBlock.indexOf('portals: [');
const portalsCloseRel = vBlock.indexOf('\n    ],', portalsStartRel);
if (portalsStartRel < 0 || portalsCloseRel < 0) throw new Error('portals da vila não encontrados');
const newPortals = [
  `      { x: 31, y: 10, targetZoneId: "event_christmas_grove", targetX: 15, targetY: 17, label: "Leste → Bosque da Árvore da Vida" }`,
  `      { x: 31, y: 11, targetZoneId: "event_christmas_grove", targetX: 16, targetY: 17, label: "Leste → Bosque da Árvore da Vida" }`,
  `      { x: 0, y: 10, targetZoneId: "event_christmas_aurora", targetX: 15, targetY: 17, label: "Oeste → Aurora Boreal" }`,
  `      { x: 0, y: 11, targetZoneId: "event_christmas_aurora", targetX: 16, targetY: 17, label: "Oeste → Aurora Boreal" }`,
].join(',\n');
vBlock = vBlock.slice(0, portalsCloseRel) + `,\n${newPortals}` + vBlock.slice(portalsCloseRel);
src = src.slice(0, vIdx) + vBlock + src.slice(vEnd);

// 2) Insere as duas zonas novas antes do fechamento de WORLD_ZONES
const caveIdx = src.indexOf('const CAVE_ZONE_IDS');
const closeIdx = src.lastIndexOf('\n};', caveIdx);
if (caveIdx < 0 || closeIdx < 0) throw new Error('âncora de inserção não encontrada');
const before = src.slice(0, closeIdx);
if (!before.trimEnd().endsWith(',')) throw new Error(`âncora inesperada: ...${before.slice(-80)}`);
src = `${before}\n${zoneText(groveSpec)}${zoneText(auroraSpec)}${src.slice(closeIdx)}`;

// 3) ZONE_ORDER
const orderIdx = src.indexOf('export const ZONE_ORDER');
const orderClose = src.indexOf('\n];', orderIdx);
if (orderIdx < 0 || orderClose < 0) throw new Error('ZONE_ORDER não encontrado');
const orderBefore = src.slice(0, orderClose);
const needsComma = !orderBefore.trimEnd().endsWith(',');
src = `${orderBefore}${needsComma ? ',' : ''}\n  'event_christmas_grove', 'event_christmas_aurora',${src.slice(orderClose)}`;
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE christmas expansion: grove + aurora + village portals');
