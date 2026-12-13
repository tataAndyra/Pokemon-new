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
const WALK_ENUM = new Set(['grass', 'path', 'portal', 'dark_floor', 'interior_floor', 'sand', 'flowers', 'tall_grass', 'dark_grass', 'snow', 'bridge', 'rug_exit']);

function centerDoor(zoneId: string): [number, number] {
  const zone: any = (WORLD_ZONES as any)[zoneId];
  if (!zone) throw new Error(`zona ${zoneId} não encontrada`);
  const b = (zone.buildings || []).find((x: any) => x.kind === 'pokecenter');
  if (!b) throw new Error(`${zoneId} sem prédio pokecenter`);
  for (let dy = b.y + b.h; dy < b.y + b.h + 4; dy++) {
    for (const dx of [b.x + Math.floor(b.w / 2), b.x + 1, b.x + 2, b.x + 3, b.x]) {
      const t = zone.tiles?.[dy]?.[dx];
      if (t && WALK_ENUM.has(t)) return [dx, dy];
    }
  }
  throw new Error(`porta andável não encontrada em ${zoneId}`);
}

interface EvSpec {
  zoneId: string;
  name: string;
  subtitle: string;
  region: string;
  palette: string;
  exitCityZone: string;
  exitLabel: string;
  build: (g: Grid) => void;
  buildings: any[];
  host: any;
  guide: any;
  altar: any;
  signs: any[];
  pool: { speciesId: number; minLv: number; maxLv: number; weight: number; terrain?: string }[];
}

function skeleton(g: Grid, altarRect: [number, number, number, number]) {
  border(g, '#');
  rect(g, 15, 0, 2, 20, '='); // trilha principal (portais no sul)
  rect(g, 13, 16, 6, 4, '='); // praça de chegada
  const [ax, ay, aw, ah] = altarRect;
  rect(g, ax, ay, aw, ah, '=');
  // liga a clareira à trilha: corredor horizontal na altura do meio da clareira
  const midY = ay + Math.floor(ah / 2);
  const fromX = Math.min(ax, 15);
  const toX = Math.max(ax + aw, 17);
  rect(g, fromX, midY, toX - fromX, 1, '=');
  rect(g, ax + 1, ay, 1, 1, '+'); // heal pad na clareira
  rect(g, 15, 19, 2, 1, 'P');
}

function validate(name: string, g: Grid, buildings: any[], npcs: any[], signs: any[], portals: any[]) {
  const inB = (x: number, y: number) => buildings.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  const seen = new Set<string>(['15,17']);
  const queue: [number, number][] = [[15, 17]];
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

const SPECS: EvSpec[] = [
  {
    zoneId: 'event_halloween_hollow',
    name: 'Clareira Sombria',
    subtitle: 'Evento de Halloween · Caça fantasma',
    region: 'kanto',
    palette: `{ grass: '#3b2d4d', grassAlt: '#2e2140', tallGrass: '#4c1d95', darkGrass: '#2e1065', path: '#6b5b7a', pathBorder: '#4c3a5e', water: '#312e81', tree: '#1e1b2e', treeDark: '#15101f', ambient: 'mist' }`,
    exitCityZone: 'kanto_lavender',
    exitLabel: 'Sul → Lavender Town',
    build: (g) => {
      skeleton(g, [24, 2, 7, 4]);
      rect(g, 3, 2, 8, 4, '#'); // mansão (prédio)
      rect(g, 2, 8, 5, 3, ','); rect(g, 20, 8, 6, 3, ',');
      rect(g, 3, 13, 7, 3, ','); rect(g, 21, 13, 6, 3, ',');
      rect(g, 2, 8, 2, 1, ';'); rect(g, 24, 8, 2, 1, ';');
      rect(g, 11, 3, 3, 3, '#'); rect(g, 19, 12, 3, 2, '#'); rect(g, 5, 17, 4, 2, '#');
    },
    buildings: [{ id: 'hallow_mansion', kind: 'house', x: 3, y: 2, w: 8, h: 4, label: 'Mansão Sombria' }],
    host: { id: 'halloween_host', name: 'Conde Bram', role: 'event', eventId: 'halloween', x: 17, y: 16, dir: 'down', jacketColor: '#4c1d95', hairColor: '#e9d5ff', jacketStyle: 'coat', dialogue: ['🎃 Bem-vindo à Clareira Sombria!', 'Sta... digo, esta clareira só aparece no Halloween. Cace fantasmas e desperte o Darkrai no altar do nordeste!'] },
    guide: { id: 'hallow_guide', name: 'Vigia Noturno', role: 'guide', x: 14, y: 10, dir: 'right', jacketColor: '#334155', hairColor: '#0f172a', dialogue: ['Gastly e Shuppet adoram esta névoa...', 'Capture 5 espécies daqui para quebrar o selo do altar a nordeste.'] },
    altar: { id: 'darkrai_altar', name: 'Altar Sombrio', role: 'event', eventId: 'halloween', x: 28, y: 3, dir: 'down', jacketColor: '#312e81', hairColor: '#c7d2fe', jacketStyle: 'kimono', dialogue: ['Uma escuridão densa paira sobre o altar...'] },
    signs: [
      { x: 14, y: 17, title: 'Clareira Sombria', text: 'Evento de Halloween! Cace Pokémon fantasmas na clareira. Capture 5 espécies para despertar o Darkrai no altar do nordeste!' },
      { x: 24, y: 6, title: 'Altar Sombrio', text: 'Capture 5 espécies distintas desta clareira para quebrar o selo sombrio.' },
    ],
    pool: [
      { speciesId: 92, minLv: 36, maxLv: 46, weight: 20 }, { speciesId: 353, minLv: 38, maxLv: 48, weight: 16 },
      { speciesId: 200, minLv: 40, maxLv: 50, weight: 14 }, { speciesId: 607, minLv: 38, maxLv: 48, weight: 14 },
      { speciesId: 425, minLv: 36, maxLv: 46, weight: 12 }, { speciesId: 438, minLv: 38, maxLv: 48, weight: 12 },
      { speciesId: 570, minLv: 42, maxLv: 52, weight: 8 }, { speciesId: 771, minLv: 42, maxLv: 52, weight: 8 },
      { speciesId: 710, minLv: 44, maxLv: 52, weight: 8 }, { speciesId: 262, minLv: 44, maxLv: 54, weight: 5 },
      { speciesId: 622, minLv: 44, maxLv: 54, weight: 5 }, { speciesId: 93, minLv: 48, maxLv: 55, weight: 4 },
    ],
  },
  {
    zoneId: 'event_easter_island',
    name: 'Ilha dos Ovos',
    subtitle: 'Evento de Páscoa · Prado florido',
    region: 'sinnoh',
    palette: `{ grass: '#86efac', grassAlt: '#4ade80', tallGrass: '#16a34a', darkGrass: '#14532d', path: '#fef9c3', pathBorder: '#fde68a', water: '#38bdf8', tree: '#15803d', treeDark: '#14532d', ambient: 'sunlight' }`,
    exitCityZone: 'sinnoh_floaroma',
    exitLabel: 'Sul → Floaroma Town',
    build: (g) => {
      skeleton(g, [2, 2, 7, 4]);
      rect(g, 3, 8, 6, 3, ','); rect(g, 22, 8, 6, 3, ',');
      rect(g, 3, 13, 7, 3, ','); rect(g, 21, 13, 6, 3, ',');
      rect(g, 11, 3, 3, 2, 'f'); rect(g, 19, 3, 3, 2, 'f');
      rect(g, 11, 12, 3, 2, 'f'); rect(g, 19, 12, 3, 2, 'f');
      rect(g, 24, 16, 6, 3, '~'); // lagoa
      rect(g, 2, 17, 4, 2, '#'); rect(g, 27, 17, 4, 2, '#');
    },
    buildings: [{ id: 'easter_cottage', kind: 'house', x: 24, y: 2, w: 6, h: 3, label: 'Casa do Coelho' }],
    host: { id: 'easter_host', name: 'Coelho da Páscoa', role: 'event', eventId: 'easter', x: 17, y: 16, dir: 'down', jacketColor: '#f8fafc', hairColor: '#f8fafc', jacketStyle: 'coat', dialogue: ['🐰 Feliz Páscoa! Bem-vindo à Ilha dos Ovos!', 'Escondi ovos por todo o prado... capture 5 espécies daqui e desperte o Shaymin no altar das flores a noroeste!'] },
    guide: { id: 'easter_guide', name: 'Guardiã do Prado', role: 'guide', x: 14, y: 10, dir: 'right', jacketColor: '#16a34a', hairColor: '#78350f', dialogue: ['Togepi e Happiny adoram estas flores!', 'O altar do Shaymin fica a noroeste, seguindo a trilha florida.'] },
    altar: { id: 'shaymin_altar', name: 'Altar das Flores', role: 'event', eventId: 'easter', x: 4, y: 3, dir: 'down', jacketColor: '#f59e0b', hairColor: '#fef3c7', jacketStyle: 'kimono', dialogue: ['Um perfume de flores raras envolve o altar...'] },
    signs: [
      { x: 14, y: 17, title: 'Ilha dos Ovos', text: 'Evento de Páscoa! Cace no prado florido. Capture 5 espécies para despertar o Shaymin no altar a noroeste!' },
      { x: 8, y: 6, title: 'Altar das Flores', text: 'Capture 5 espécies distintas desta ilha para quebrar o selo floral.' },
    ],
    pool: [
      { speciesId: 440, minLv: 28, maxLv: 38, weight: 18 }, { speciesId: 175, minLv: 30, maxLv: 42, weight: 16 },
      { speciesId: 406, minLv: 30, maxLv: 40, weight: 16 }, { speciesId: 133, minLv: 34, maxLv: 46, weight: 14 },
      { speciesId: 548, minLv: 32, maxLv: 44, weight: 14 }, { speciesId: 572, minLv: 34, maxLv: 44, weight: 12 },
      { speciesId: 183, minLv: 36, maxLv: 46, weight: 10 }, { speciesId: 315, minLv: 38, maxLv: 48, weight: 10 },
      { speciesId: 113, minLv: 40, maxLv: 50, weight: 6 }, { speciesId: 531, minLv: 40, maxLv: 50, weight: 6 },
      { speciesId: 196, minLv: 44, maxLv: 52, weight: 4 }, { speciesId: 700, minLv: 44, maxLv: 52, weight: 4 },
    ],
  },
  {
    zoneId: 'event_valentines_garden',
    name: 'Jardim dos Corações',
    subtitle: 'Evento de Namorados · Jardim de rosas',
    region: 'unova',
    palette: `{ grass: '#fda4af', grassAlt: '#fb7185', tallGrass: '#e11d48', darkGrass: '#881337', path: '#ffe4e6', pathBorder: '#fda4af', water: '#f9a8d4', tree: '#be123c', treeDark: '#881337', ambient: 'leaves' }`,
    exitCityZone: 'unova_castelia',
    exitLabel: 'Sul → Castelia City',
    build: (g) => {
      skeleton(g, [13, 2, 7, 4]);
      rect(g, 3, 8, 6, 3, ','); rect(g, 22, 8, 6, 3, ',');
      rect(g, 3, 13, 7, 3, ','); rect(g, 21, 13, 6, 3, ',');
      rect(g, 11, 9, 3, 2, 'f'); rect(g, 18, 9, 3, 2, 'f');
      rect(g, 11, 13, 3, 2, 'f'); rect(g, 18, 13, 3, 2, 'f');
      rect(g, 2, 17, 4, 2, '#'); rect(g, 26, 17, 4, 2, '#');
      rect(g, 24, 2, 6, 3, '~'); // fonte dos desejos (decorativa)
    },
    buildings: [{ id: 'val_gazebo', kind: 'house', x: 24, y: 11, w: 5, h: 3, label: 'Coreto dos Namorados' }],
    host: { id: 'val_host', name: 'Cupido', role: 'event', eventId: 'valentines', x: 17, y: 16, dir: 'down', jacketColor: '#e11d48', hairColor: '#fecdd3', jacketStyle: 'coat', dialogue: ['💝 Bem-vindo ao Jardim dos Corações!', 'Luvdisc e Clefairy estão por todo o jardim. Capture 5 espécies e desperte a Cresselia no altar ao norte!'] },
    guide: { id: 'val_guide', name: 'Jardineira', role: 'guide', x: 14, y: 10, dir: 'right', jacketColor: '#e11d48', hairColor: '#881337', dialogue: ['As rosas daqui atraem Pokémon apaixonados!', 'O altar da Cresselia fica ao norte, no fim da trilha.'] },
    altar: { id: 'cresselia_altar', name: 'Altar dos Corações', role: 'event', eventId: 'valentines', x: 16, y: 3, dir: 'down', jacketColor: '#f9a8d4', hairColor: '#fce7f3', jacketStyle: 'kimono', dialogue: ['Um luar suave envolve o altar...'] },
    signs: [
      { x: 14, y: 17, title: 'Jardim dos Corações', text: 'Evento de Namorados! Cace no jardim de rosas. Capture 5 espécies para despertar a Cresselia no altar ao norte!' },
      { x: 13, y: 6, title: 'Altar dos Corações', text: 'Capture 5 espécies distintas deste jardim para quebrar o selo lunar.' },
    ],
    pool: [
      { speciesId: 370, minLv: 36, maxLv: 48, weight: 20 }, { speciesId: 35, minLv: 36, maxLv: 48, weight: 16 },
      { speciesId: 39, minLv: 34, maxLv: 46, weight: 14 }, { speciesId: 183, minLv: 36, maxLv: 46, weight: 12 },
      { speciesId: 572, minLv: 34, maxLv: 44, weight: 12 }, { speciesId: 574, minLv: 36, maxLv: 46, weight: 10 },
      { speciesId: 670, minLv: 40, maxLv: 50, weight: 8 }, { speciesId: 577, minLv: 42, maxLv: 52, weight: 5 },
      { speciesId: 36, minLv: 46, maxLv: 54, weight: 4 }, { speciesId: 40, minLv: 46, maxLv: 54, weight: 4 },
    ],
  },
  {
    zoneId: 'event_summer_beach',
    name: 'Praia de Verão',
    subtitle: 'Evento de Verão · Caça litorânea',
    region: 'hoenn',
    palette: `{ grass: '#fde68a', grassAlt: '#fcd34d', tallGrass: '#f59e0b', darkGrass: '#b45309', path: '#fef3c7', pathBorder: '#fcd34d', water: '#0284c7', tree: '#0ea5e9', treeDark: '#0369a1', ambient: 'sunlight' }`,
    exitCityZone: 'hoenn_lilycove',
    exitLabel: 'Sul → Lilycove City',
    build: (g) => {
      skeleton(g, [24, 2, 7, 4]);
      rect(g, 3, 8, 6, 3, ','); rect(g, 21, 8, 6, 3, ',');
      rect(g, 3, 13, 7, 3, ','); // dunas
      rect(g, 2, 12, 5, 3, '~'); rect(g, 24, 12, 6, 3, '~'); // mar (pesca/surf)
      rect(g, 2, 3, 5, 3, '#'); rect(g, 11, 3, 3, 2, '#');
      rect(g, 2, 17, 4, 2, '#'); rect(g, 26, 17, 4, 2, '#');
    },
    buildings: [{ id: 'summer_hut', kind: 'house', x: 3, y: 2, w: 5, h: 3, label: 'Barraca de Praia' }],
    host: { id: 'summer_host', name: 'Guardião da Praia', role: 'event', eventId: 'summer', x: 17, y: 16, dir: 'down', jacketColor: '#f59e0b', hairColor: '#78350f', jacketStyle: 'coat', dialogue: ['☀️ Bem-vindo à Praia de Verão!', 'Wingull e Corsola tomaram as dunas. Capture 5 espécies daqui e desperte o Kyogre no altar do píer a nordeste!'] },
    guide: { id: 'summer_guide', name: 'Salva-vidas', role: 'guide', x: 14, y: 10, dir: 'right', jacketColor: '#dc2626', hairColor: '#1e293b', dialogue: ['Cuidado com o mar agitado a leste e oeste!', 'O altar do Kyogre fica no píer a nordeste.'] },
    altar: { id: 'kyogre_altar', name: 'Altar do Mar', role: 'event', eventId: 'summer', x: 28, y: 3, dir: 'down', jacketColor: '#0284c7', hairColor: '#e0f2fe', jacketStyle: 'kimono', dialogue: ['As ondas batem contra o píer em respeito...'] },
    signs: [
      { x: 14, y: 17, title: 'Praia de Verão', text: 'Evento de Verão! Cace nas dunas e no mar. Capture 5 espécies para despertar o Kyogre no píer a nordeste!' },
      { x: 24, y: 6, title: 'Altar do Mar', text: 'Capture 5 espécies distintas desta praia para quebrar o selo das marés.' },
    ],
    pool: [
      { speciesId: 278, minLv: 32, maxLv: 44, weight: 18 }, { speciesId: 619, minLv: 36, maxLv: 46, weight: 12 },
      { speciesId: 222, minLv: 38, maxLv: 48, weight: 12 }, { speciesId: 771, minLv: 40, maxLv: 50, weight: 8 },
      { speciesId: 279, minLv: 44, maxLv: 52, weight: 5 },
      { speciesId: 120, minLv: 34, maxLv: 46, weight: 16, terrain: 'water' }, { speciesId: 54, minLv: 32, maxLv: 44, weight: 14, terrain: 'water' },
      { speciesId: 223, minLv: 36, maxLv: 46, weight: 14, terrain: 'water' }, { speciesId: 366, minLv: 38, maxLv: 48, weight: 10, terrain: 'water' },
      { speciesId: 618, minLv: 36, maxLv: 46, weight: 8, terrain: 'water' }, { speciesId: 224, minLv: 44, maxLv: 52, weight: 4, terrain: 'water' },
      { speciesId: 367, minLv: 44, maxLv: 52, weight: 3, terrain: 'water' }, { speciesId: 368, minLv: 44, maxLv: 52, weight: 3, terrain: 'water' },
      { speciesId: 130, minLv: 48, maxLv: 55, weight: 2, terrain: 'water' },
    ],
  },
];

let zonesText = '';
let orderIds = '';
for (const spec of SPECS) {
  const g = blank(spec.zoneId === 'event_summer_beach' ? 'S' : spec.zoneId === 'event_halloween_hollow' ? '.' : '.');
  spec.build(g);
  // prédios pintados como árvore no grid (visual sob o sprite do prédio)
  for (const b of spec.buildings) rect(g, b.x, b.y, b.w, b.h, '#');
  const door = centerDoor(spec.exitCityZone);
  const portals = [
    { x: 15, y: 19, targetZoneId: spec.exitCityZone, targetX: door[0], targetY: door[1], label: spec.exitLabel },
    { x: 16, y: 19, targetZoneId: spec.exitCityZone, targetX: door[0], targetY: door[1], label: spec.exitLabel },
  ];
  const npcs = [spec.host, spec.guide, spec.altar];
  validate(spec.zoneId, g, spec.buildings, npcs, spec.signs, portals);
  zonesText += `  ${spec.zoneId}: {
    id: ${q(spec.zoneId)}, name: ${q(spec.name)}, subtitle: ${q(spec.subtitle)},
    region: ${q(spec.region)}, width: 32, height: 20, requiredBadges: 0,
    palette: ${spec.palette},
    tiles: ${tilesLit(g)},
    buildings: [
      ${spec.buildings.map((b: any) => `{ id: ${q(b.id)}, kind: ${q(b.kind)}, x: ${b.x}, y: ${b.y}, w: ${b.w}, h: ${b.h}, label: ${q(b.label)} }`).join(',\n      ')},
    ],
    signs: [
      ${spec.signs.map((s: any) => `{ x: ${s.x}, y: ${s.y}, title: ${q(s.title)}, text: ${q(s.text)} }`).join(',\n      ')},
    ],
    portals: [
      ${portals.map((p) => `{ x: ${p.x}, y: ${p.y}, targetZoneId: ${q(p.targetZoneId)}, targetX: ${p.targetX}, targetY: ${p.targetY}, label: ${q(p.label)} }`).join(',\n      ')},
    ],
    npcs: [
      ${npcs.map(npcLit).join(',\n      ')},
    ],
    wildPool: [
      ${spec.pool.map((e) => `{ speciesId: ${e.speciesId}, minLv: ${e.minLv}, maxLv: ${e.maxLv}, weight: ${e.weight}, terrain: '${e.terrain || 'grass'}' }`).join(',\n      ')},
    ],
  },
`;
  orderIds += `'${spec.zoneId}', `;
}

const PATH = 'src/data/worldMaps.ts';
let src = readFileSync(PATH, 'utf8');
if (src.includes('event_halloween_hollow:')) throw new Error('zonas de evento já inseridas');
const caveIdx = src.indexOf('const CAVE_ZONE_IDS');
if (caveIdx < 0) throw new Error('âncora CAVE_ZONE_IDS não encontrada');
const closeIdx = src.lastIndexOf('\n};', caveIdx);
if (closeIdx < 0) throw new Error('fechamento de WORLD_ZONES não encontrado');
const before = src.slice(0, closeIdx);
if (!before.trimEnd().endsWith(',')) throw new Error(`âncora inesperada: ...${before.slice(-80)}`);
src = `${before}\n${zonesText}${src.slice(closeIdx)}`;
const orderIdx = src.indexOf('export const ZONE_ORDER');
const orderClose = src.indexOf('\n];', orderIdx);
if (orderIdx < 0 || orderClose < 0) throw new Error('ZONE_ORDER não encontrado');
const orderBefore = src.slice(0, orderClose);
const needsComma = !orderBefore.trimEnd().endsWith(',');
src = `${orderBefore}${needsComma ? ',' : ''}\n  ${orderIds.trim()}${src.slice(orderClose)}`;
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE events2 zones inserted');
