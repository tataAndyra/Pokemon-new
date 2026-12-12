import { readFileSync, writeFileSync } from 'fs';

const PATH = 'src/data/worldMaps.ts';
const W = 32;
const H = 20;

interface UwSpec {
  id: string;
  name: string;
  subtitle: string;
  parentId: string;
  spotX: number;
  spotY: number;
  giftItemId: string;
  giftText: string;
  rocks: [number, number, number, number][];
  weeds: [number, number, number, number][];
  coral: [number, number, number, number][];
  ores: [number, number][];
  pool: [number, number, number, number][];
  npcX: number;
  npcY: number;
}

const SPECS: UwSpec[] = [
  {
    id: 'hoenn_route124_underwater',
    name: 'Rota 124 · Subaquática',
    subtitle: 'Hoenn · Fundo do mar da Rota 124 (HM08 Dive)',
    parentId: 'hoenn_route124',
    spotX: 9,
    spotY: 9,
    giftItemId: 'bigpearl',
    giftText: 'Mergulhei até aqui procurando pérolas gigantes... Toma esta Big Pearl, ela é tua!',
    rocks: [[4, 4, 4, 2], [24, 6, 5, 3], [10, 14, 6, 2]],
    weeds: [[6, 8, 5, 3], [20, 12, 5, 3], [24, 3, 3, 2]],
    coral: [[14, 7, 4, 2], [5, 15, 5, 2]],
    ores: [[26, 5], [8, 16]],
    pool: [[278, 26, 30, 24], [279, 27, 31, 20], [320, 26, 30, 18], [366, 27, 31, 12], [370, 28, 32, 10], [222, 26, 30, 8]],
    npcX: 18,
    npcY: 10,
  },
  {
    id: 'hoenn_route125_underwater',
    name: 'Rota 125 · Subaquática',
    subtitle: 'Hoenn · Fundo do mar da Rota 125 (HM08 Dive)',
    parentId: 'hoenn_route125',
    spotX: 9,
    spotY: 9,
    giftItemId: 'cometshard',
    giftText: 'Um fragmento de cometa caiu nestas profundezas há eras... Leva-o, mergulhador.',
    rocks: [[22, 3, 5, 2], [5, 10, 4, 3], [16, 15, 6, 2]],
    weeds: [[8, 5, 4, 3], [22, 13, 5, 3], [4, 15, 3, 2]],
    coral: [[18, 8, 4, 2], [10, 16, 6, 2]],
    ores: [[24, 5], [18, 17]],
    pool: [[170, 28, 32, 24], [366, 29, 33, 16], [370, 29, 33, 14], [222, 28, 32, 12], [278, 28, 32, 18], [223, 28, 32, 10]],
    npcX: 12,
    npcY: 10,
  },
];

function buildRows(spec: UwSpec): string[] {
  const grid: string[][] = Array.from({ length: H }, () => Array(W).fill('~'));
  const rect = (x: number, y: number, w: number, h: number, ch: string) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) grid[yy][xx] = ch;
  };
  rect(2, 2, 28, 16, 'S');
  for (const [x, y, w, h] of spec.weeds) rect(x, y, w, h, ',');
  for (const [x, y, w, h] of spec.coral) rect(x, y, w, h, 'f');
  for (const [x, y, w, h] of spec.rocks) rect(x, y, w, h, '^');
  for (const [x, y] of spec.ores) grid[y][x] = '*';
  grid[2][15] = 'P';
  grid[2][16] = 'P';
  grid[3][14] = '.';
  const rows = grid.map((r) => r.join(''));
  const WALK = new Set(['S', ',', 'f', 'P', '.']);
  const seen = new Set<string>(['15,3']);
  const q: [number, number][] = [[15, 3]];
  while (q.length) {
    const [x, y] = q.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(k) || !WALK.has(grid[ny][nx])) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  if (!seen.has('15,2') || !seen.has('16,2')) throw new Error(`${spec.id} exit unreachable`);
  if (!seen.has(`${spec.npcX},${spec.npcY}`)) throw new Error(`${spec.id} npc unreachable`);
  if (!seen.has('14,3')) throw new Error(`${spec.id} sign unreachable`);
  for (const [ox, oy] of spec.ores) {
    const okAdj = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has(`${ox + dx},${oy + dy}`));
    if (!okAdj) throw new Error(`${spec.id} ore (${ox},${oy}) sem acesso`);
  }
  return rows;
}

let src = readFileSync(PATH, 'utf8');
if (src.includes('hoenn_route124_underwater')) throw new Error('zonas subaquaticas ja existem');
const zoneTexts: string[] = [];
for (const spec of SPECS) {
  const rows = buildRows(spec);
  const poolLines = spec.pool.map(([sid, mn, mx, w]) => `      { speciesId: ${sid}, minLv: ${mn}, maxLv: ${mx}, weight: ${w}, terrain: 'grass' },`).join('\n');
  zoneTexts.push(`  ${spec.id}: {
    id: '${spec.id}', name: '${spec.name}', subtitle: '${spec.subtitle}',
    region: 'hoenn', width: 32, height: 20, requiredBadges: 0,
    palette: { ...PALETTES.hoenn, grass: '#0e7490', grassAlt: '#155e75', tallGrass: '#166534', darkGrass: '#14532d', tree: '#0f766e', treeDark: '#134e4a' },
    tiles: parseTiles([
${rows.map((r) => `      '${r}',`).join('\n')}
    ]),
    buildings: [],
    signs: [{ x: 14, y: 3, title: '${spec.name}', text: 'O fundo do mar guarda ervas, corais e minérios. A saída para a superfície fica ao norte — mergulhe de volta com HM08 Dive na superfície.' }],
    portals: [
      { x: 15, y: 2, targetZoneId: '${spec.parentId}', targetX: ${spec.spotX}, targetY: ${spec.spotY}, label: 'Emergir → Superfície' },
      { x: 16, y: 2, targetZoneId: '${spec.parentId}', targetX: ${spec.spotX}, targetY: ${spec.spotY}, label: 'Emergir → Superfície' },
    ],
    npcs: [
      { id: '${spec.id}_diver', name: 'Mergulhador Profundo', role: 'guide', x: ${spec.npcX}, y: ${spec.npcY}, dir: 'down', jacketColor: '#0369a1', hairColor: '#292524', dialogue: ['${spec.giftText}'], giftItemId: '${spec.giftItemId}' },
    ],
    wildPool: [
${poolLines}
    ],
    parentZoneId: '${spec.parentId}',
  } as WorldMapZone,`);
}
const wzStart = src.indexOf('export const WORLD_ZONES');
const closeIdx = wzStart >= 0 ? src.indexOf('\n};', wzStart) : -1;
if (wzStart < 0 || closeIdx < 0) throw new Error('WORLD_ZONES close anchor');
src = src.slice(0, closeIdx) + '\n' + zoneTexts.join('\n') + src.slice(closeIdx);
// ZONE_ORDER: insere os ids logo após os pais
const zoStart = src.indexOf('export const ZONE_ORDER');
const zoEnd = src.indexOf('];', zoStart);
let zo = src.slice(zoStart, zoEnd);
for (const spec of SPECS) {
  if (zo.includes(`'${spec.id}'`)) continue;
  const needle = `'${spec.parentId}',`;
  if (zo.includes(needle)) {
    zo = zo.replace(needle, `${needle} '${spec.id}',`);
  } else {
    if (!zo.trimEnd().endsWith(',')) zo += ',';
    zo += ` '${spec.id}',\n`;
  }
}
src = src.slice(0, zoStart) + zo + src.slice(zoEnd);
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE');
for (const spec of SPECS) console.log('dive zone', spec.id);
