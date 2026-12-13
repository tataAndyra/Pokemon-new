import { readFileSync, writeFileSync } from 'fs';
import { WORLD_ZONES } from '../src/data/worldMaps.ts';

const W = 32;
const H = 20;
const WALK = new Set(['.', ',', ';', '=', 'S', '_', 'P', 'f', 'I']);

type Grid = string[][];
function blank(fill: string): Grid {
  return Array.from({ length: H }, () => Array(W).fill(fill));
}
function rect(g: Grid, x: number, y: number, w: number, h: number, ch: string) {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (g[yy] && g[yy][xx] !== undefined) g[yy][xx] = ch;
}
function border(g: Grid, ch: string) {
  for (let x = 0; x < W; x++) { g[0][x] = ch; g[H - 1][x] = ch; }
  for (let y = 0; y < H; y++) { g[y][0] = ch; g[y][W - 1] = ch; }
}
const q = (s: string) => JSON.stringify(s);

// ---------------- Vila Nevada (hub) ----------------
const v = blank('I');
border(v, '#');
rect(v, 15, 0, 2, 20, '='); // caminho vertical (portais N/S)
rect(v, 1, 10, 30, 2, '='); // caminho horizontal
rect(v, 12, 8, 8, 6, '='); // praça
rect(v, 24, 15, 6, 3, '~'); // lago congelado decorativo
// casas (tiles sob os prédios)
for (const b of [
  { x: 2, y: 2, w: 5, h: 3 }, { x: 25, y: 2, w: 5, h: 3 },
  { x: 2, y: 14, w: 5, h: 3 }, { x: 25, y: 12, w: 4, h: 3 },
]) rect(v, b.x, b.y, b.w, b.h, '#');
// árvores decorativas nos cantos
rect(v, 8, 2, 3, 2, '#'); rect(v, 20, 2, 4, 2, '#');
rect(v, 8, 16, 3, 2, '#'); rect(v, 20, 17, 3, 2, '#');
rect(v, 15, 0, 2, 1, 'P'); rect(v, 15, 19, 2, 1, 'P');

const villageBuildings = [
  { id: 'xmas_house1', kind: 'house', x: 2, y: 2, w: 5, h: 3, label: 'Casa da Vila' },
  { id: 'xmas_house2', kind: 'house', x: 25, y: 2, w: 5, h: 3, label: 'Casa da Vila' },
  { id: 'xmas_house3', kind: 'house', x: 2, y: 14, w: 5, h: 3, label: 'Casa da Vila' },
  { id: 'xmas_house4', kind: 'house', x: 25, y: 12, w: 4, h: 3, label: 'Casa da Vila' },
];
const villageNpcs = [
  { id: 'santa_event', name: 'Papai Noel', role: 'event', eventId: 'christmas', x: 17, y: 10, dir: 'down', jacketColor: '#dc2626', hairColor: '#f8fafc', jacketStyle: 'coat', dialogue: ['Ho ho ho! Bem-vindo à Vila Nevada!', 'Pegue seu presente de Natal comigo e boa caça na Floresta Natalina!'] },
  { id: 'xmas_guide', name: 'Anfitrião da Vila', role: 'guide', x: 14, y: 12, dir: 'down', jacketColor: '#0ea5e9', hairColor: '#78350f', dialogue: ['A Floresta fica ao norte da vila.', 'Capture 5 espécies diferentes na floresta para despertar o Regice no altar do nordeste!'] },
  { id: 'xmas_forester', name: 'Guardião da Floresta', role: 'guide', x: 17, y: 2, dir: 'up', jacketColor: '#166534', hairColor: '#1e293b', dialogue: ['Cuidado com o caminho, treinador. Delibird e Vanillite adoram essa neve!', 'O altar do Regice fica no nordeste da floresta.'] },
];
const villageSigns = [
  { x: 13, y: 8, title: 'Vila Nevada', text: 'Evento de Natal! Norte: Floresta Natalina (caça). Sul: saída para Snowpoint. Pegue seu presente com o Papai Noel na praça!' },
  { x: 17, y: 1, title: 'Floresta Natalina', text: 'Pokémon de gelo selvagens. Capture 5 espécies diferentes para despertar o Regice!' },
];

// ---------------- Floresta Natalina (caça) ----------------
const f = blank('I');
border(f, '#');
rect(f, 15, 4, 2, 16, '='); // trilha sul -> norte
rect(f, 15, 4, 16, 2, '='); // trilha leste
rect(f, 23, 2, 8, 5, '='); // clareira do altar
rect(f, 24, 2, 1, 1, '+'); // heal pad na clareira
// manchas de grama alta (gatilho de encontro) + grama escura
rect(f, 3, 3, 6, 3, ','); rect(f, 3, 3, 2, 1, ';');
rect(f, 3, 12, 7, 3, ','); rect(f, 8, 12, 2, 1, ';');
rect(f, 20, 13, 7, 3, ','); rect(f, 20, 13, 2, 1, ';');
rect(f, 8, 7, 4, 2, ',');
// maciços de árvores
rect(f, 2, 6, 4, 4, '#'); rect(f, 8, 13, 5, 4, '#'); rect(f, 22, 8, 6, 3, '#');
rect(f, 25, 13, 4, 5, '#'); rect(f, 4, 17, 8, 2, '#'); rect(f, 18, 17, 4, 2, '#');
rect(f, 2, 2, 10, 1, '#'); rect(f, 11, 9, 3, 3, '#'); rect(f, 19, 7, 3, 2, '#');
rect(f, 15, 19, 2, 1, 'P');

const forestNpcs = [
  { id: 'regice_altar', name: 'Altar do Regice', role: 'event', eventId: 'christmas', x: 28, y: 3, dir: 'down', jacketColor: '#0ea5e9', hairColor: '#e0f2fe', jacketStyle: 'kimono', dialogue: ['Uma estátua de gelo antigo aguarda...'] },
  { id: 'xmas_forest_guide', name: 'Guardião da Floresta', role: 'guide', x: 14, y: 6, dir: 'right', jacketColor: '#166534', hairColor: '#1e293b', dialogue: ['O altar fica no nordeste, seguindo a trilha!', 'Mostre 5 espécies da floresta na sua Pokédex para despertar o Regice.'] },
];
const forestSigns = [
  { x: 14, y: 17, title: 'Floresta Natalina', text: 'Caça de Pokémon de gelo! O altar do Regice fica no nordeste, seguindo a trilha iluminada.' },
  { x: 23, y: 6, title: 'Altar do Regice', text: 'Capture 5 espécies distintas desta floresta para quebrar o selo de gelo.' },
];
const forestPool = [
  { speciesId: 225, minLv: 38, maxLv: 48, weight: 18 },
  { speciesId: 361, minLv: 36, maxLv: 46, weight: 20 },
  { speciesId: 574, minLv: 38, maxLv: 48, weight: 16 },
  { speciesId: 613, minLv: 40, maxLv: 50, weight: 16 },
  { speciesId: 220, minLv: 36, maxLv: 46, weight: 14 },
  { speciesId: 215, minLv: 42, maxLv: 52, weight: 12 },
  { speciesId: 10103, minLv: 40, maxLv: 50, weight: 10 },
  { speciesId: 124, minLv: 44, maxLv: 52, weight: 8 },
  { speciesId: 575, minLv: 44, maxLv: 52, weight: 6 },
  { speciesId: 221, minLv: 46, maxLv: 54, weight: 5 },
  { speciesId: 362, minLv: 48, maxLv: 55, weight: 3 },
  { speciesId: 614, minLv: 48, maxLv: 55, weight: 3 },
];

// Destino do portal sul da vila: porta do Centro de Snowpoint (tile andável ao sul do prédio)
const snowpoint: any = (WORLD_ZONES as any)['sinnoh_snowpoint'];
const WALK_ENUM = new Set(['grass', 'path', 'portal', 'dark_floor', 'interior_floor', 'sand', 'flowers', 'tall_grass', 'dark_grass', 'snow', 'bridge', 'rug_exit']);
let snowDoor: [number, number] | null = null;
if (snowpoint) {
  const b = (snowpoint.buildings || []).find((x: any) => x.kind === 'pokecenter');
  if (b) {
    outer: for (let dy = b.y + b.h; dy < b.y + b.h + 4; dy++) {
      for (const dx of [b.x + Math.floor(b.w / 2), b.x + 1, b.x + 2, b.x + 3]) {
        const t = snowpoint.tiles?.[dy]?.[dx];
        if (t && WALK_ENUM.has(t)) { snowDoor = [dx, dy]; break outer; }
      }
    }
  }
}
if (!snowDoor) throw new Error('porta de Snowpoint não encontrada/andável');

// Validação BFS
function validate(name: string, g: Grid, buildings: any[], npcs: any[], signs: any[], portals: any[], sx: number, sy: number) {
  const inB = (x: number, y: number) => buildings.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  const seen = new Set<string>([`${sx},${sy}`]);
  const queue: [number, number][] = [[sx, sy]];
  while (queue.length) {
    const [x, y] = queue.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(k) || inB(nx, ny) || !WALK.has(g[ny][nx])) continue;
      seen.add(k); queue.push([nx, ny]);
    }
  }
  for (const p of portals) if (!seen.has(`${p.x},${p.y}`)) throw new Error(`${name}: portal (${p.x},${p.y}) inalcançável`);
  for (const n of npcs) if (!seen.has(`${n.x},${n.y}`)) throw new Error(`${name}: npc ${n.id} inalcançável`);
  for (const s of signs) if (!seen.has(`${s.x},${s.y}`)) throw new Error(`${name}: placa (${s.x},${s.y}) inalcançável`);
  console.log(`OK ${name} tiles=${seen.size}`);
}

const villagePortals = [
  { x: 15, y: 0, targetZoneId: 'event_christmas_forest', targetX: 15, targetY: 18, label: 'Norte → Floresta Natalina' },
  { x: 16, y: 0, targetZoneId: 'event_christmas_forest', targetX: 16, targetY: 18, label: 'Norte → Floresta Natalina' },
  { x: 15, y: 19, targetZoneId: 'sinnoh_snowpoint', targetX: snowDoor[0], targetY: snowDoor[1], label: 'Sul → Snowpoint City' },
  { x: 16, y: 19, targetZoneId: 'sinnoh_snowpoint', targetX: snowDoor[0], targetY: snowDoor[1], label: 'Sul → Snowpoint City' },
];
const forestPortals = [
  { x: 15, y: 19, targetZoneId: 'event_christmas_village', targetX: 15, targetY: 1, label: 'Sul → Vila Nevada' },
  { x: 16, y: 19, targetZoneId: 'event_christmas_village', targetX: 16, targetY: 1, label: 'Sul → Vila Nevada' },
];
validate('village', v, villageBuildings, villageNpcs, villageSigns, villagePortals, 15, 17);
validate('forest', f, [], forestNpcs, forestSigns, forestPortals, 15, 18);

const PALETTE = `{ grass: '#bfdbfe', grassAlt: '#93c5fd', tallGrass: '#3b82f6', darkGrass: '#1e40af', path: '#e2e8f0', pathBorder: '#94a3b8', water: '#0284c7', tree: '#334155', treeDark: '#1e293b', ambient: 'snow' }`;
const tilesLit = (g: Grid) => `parseTiles([\n${g.map((r) => `      ${q(r.join(''))},`).join('\n')}\n    ])`;
const npcLit = (n: any) => `{ id: ${q(n.id)}, name: ${q(n.name)}, role: ${q(n.role)}, x: ${n.x}, y: ${n.y}, dir: ${q(n.dir)}, jacketColor: ${q(n.jacketColor)}, hairColor: ${q(n.hairColor)}${n.jacketStyle ? `, jacketStyle: ${q(n.jacketStyle)}` : ''}${n.eventId ? `, eventId: ${q(n.eventId)}` : ''}, dialogue: [${n.dialogue.map(q).join(', ')}] }`;
const zonesText = `  event_christmas_village: {
    id: 'event_christmas_village', name: 'Vila Nevada', subtitle: 'Evento de Natal · Vila temporária de gelo',
    region: 'sinnoh', width: 32, height: 20, requiredBadges: 0,
    palette: ${PALETTE},
    tiles: ${tilesLit(v)},
    buildings: [
      ${villageBuildings.map((b) => `{ id: ${q(b.id)}, kind: ${q(b.kind)}, x: ${b.x}, y: ${b.y}, w: ${b.w}, h: ${b.h}, label: ${q(b.label)} }`).join(',\n      ')},
    ],
    signs: [
      ${villageSigns.map((s) => `{ x: ${s.x}, y: ${s.y}, title: ${q(s.title)}, text: ${q(s.text)} }`).join(',\n      ')},
    ],
    portals: [
      ${villagePortals.map((p) => `{ x: ${p.x}, y: ${p.y}, targetZoneId: ${q(p.targetZoneId)}, targetX: ${p.targetX}, targetY: ${p.targetY}, label: ${q(p.label)} }`).join(',\n      ')},
    ],
    npcs: [
      ${villageNpcs.map(npcLit).join(',\n      ')},
    ],
    wildPool: [],
  },
  event_christmas_forest: {
    id: 'event_christmas_forest', name: 'Floresta Natalina', subtitle: 'Evento de Natal · Caça de Pokémon de gelo',
    region: 'sinnoh', width: 32, height: 20, requiredBadges: 0,
    palette: ${PALETTE},
    tiles: ${tilesLit(f)},
    buildings: [],
    signs: [
      ${forestSigns.map((s) => `{ x: ${s.x}, y: ${s.y}, title: ${q(s.title)}, text: ${q(s.text)} }`).join(',\n      ')},
    ],
    portals: [
      ${forestPortals.map((p) => `{ x: ${p.x}, y: ${p.y}, targetZoneId: ${q(p.targetZoneId)}, targetX: ${p.targetX}, targetY: ${p.targetY}, label: ${q(p.label)} }`).join(',\n      ')},
    ],
    npcs: [
      ${forestNpcs.map(npcLit).join(',\n      ')},
    ],
    wildPool: [
      ${forestPool.map((e) => `{ speciesId: ${e.speciesId}, minLv: ${e.minLv}, maxLv: ${e.maxLv}, weight: ${e.weight}, terrain: 'grass' }`).join(',\n      ')},
    ],
  },`;

const PATH = 'src/data/worldMaps.ts';
let src = readFileSync(PATH, 'utf8');
if (src.includes('event_christmas_village:')) throw new Error('zonas de Natal já inseridas');
const caveIdx = src.indexOf('const CAVE_ZONE_IDS');
if (caveIdx < 0) throw new Error('âncora CAVE_ZONE_IDS não encontrada');
const closeIdx = src.lastIndexOf('\n};', caveIdx);
if (closeIdx < 0) throw new Error('fechamento de WORLD_ZONES não encontrado');
const before = src.slice(0, closeIdx);
if (!before.trimEnd().endsWith(',')) throw new Error(`âncora inesperada: ...${before.slice(-80)}`);
src = `${before}\n${zonesText}${src.slice(closeIdx)}`;
// ZONE_ORDER
const orderIdx = src.indexOf('export const ZONE_ORDER');
const orderClose = src.indexOf('\n];', orderIdx);
if (orderIdx < 0 || orderClose < 0) throw new Error('ZONE_ORDER não encontrado');
const orderBefore = src.slice(0, orderClose);
const needsComma = !orderBefore.trimEnd().endsWith(',');
const insertion = `${needsComma ? ',' : ''}\n  'event_christmas_village', 'event_christmas_forest',`;
src = `${orderBefore}${insertion}${src.slice(orderClose)}`;
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log(`DONE christmas zones inserted (snowpoint door ${snowDoor.join(',')})`);
