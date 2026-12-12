import { readFileSync, writeFileSync } from 'fs';

const PATH = 'src/data/worldMaps.ts';
const W = 32;
const H = 20;

type Pt = [number, number];
interface FloorSpec {
  id: string;
  portals: Pt[];
  npcs: Pt[];
  signs: Pt[];
  spawns: Pt[];
  paint: (set: (x: number, y: number, ch: string) => void, rect: (x: number, y: number, w: number, h: number, ch: string) => void) => void;
}

const FLOORS: FloorSpec[] = [
  {
    id: 'kanto_cinnabar_mansion_1f',
    portals: [[8, 19], [9, 19], [30, 1]],
    npcs: [[4, 3], [10, 9], [24, 15]],
    signs: [[8, 10]],
    spawns: [[8, 9], [30, 1]],
    paint: (set, rect) => {
      rect(1, 1, 30, 18, '.');
      // Paredes internas com portas (salão de entrada, estudo NW, arquivo N, escadaria NE, depósito SE)
      rect(1, 6, 30, 1, '#');
      for (const x of [4, 10, 15, 27]) set(x, 6, '.');
      rect(17, 10, 14, 1, '#'); set(25, 10, '.');
      rect(20, 11, 1, 8, '#'); set(20, 14, '.');
      rect(3, 11, 1, 8, '#'); set(3, 14, '.');
      // Mobiliário: mesas do estudo/arquivo e balcões do depósito
      rect(2, 2, 3, 1, 'T'); rect(5, 4, 2, 1, 'T');
      rect(11, 2, 6, 1, 'C'); rect(12, 4, 4, 1, 'T');
      // Salão norte de colunas (canônico FRLG)
      set(19, 2, 'T'); set(23, 2, 'T'); set(27, 2, 'T');
      set(19, 4, 'T'); set(23, 4, 'T'); set(27, 4, 'T');
      rect(22, 13, 5, 1, 'C'); rect(27, 16, 3, 1, 'T'); rect(22, 17, 4, 1, 'T');
      // Tapetes do corredor central e do hall
      rect(8, 9, 2, 1, 'R'); rect(8, 18, 2, 1, 'R');
      rect(8, 10, 2, 8, '=');
    },
  },
  {
    id: 'kanto_cinnabar_mansion_2f',
    portals: [[1, 1], [30, 1]],
    npcs: [[24, 11], [5, 14], [29, 3]],
    signs: [[4, 14]],
    spawns: [[2, 1], [30, 1]],
    paint: (set, rect) => {
      rect(1, 1, 30, 18, '.');
      // Biblioteca (oeste), sala de leitura (sudeste) e depósito NE
      rect(13, 6, 18, 1, '#'); set(15, 6, '.'); set(27, 6, '.');
      rect(17, 7, 1, 12, '#'); set(17, 11, '.');
      rect(24, 16, 7, 1, '#'); set(27, 16, '.');
      // Sala NW de escombros/1º diário (canônico FRLG)
      rect(3, 3, 4, 1, 'T'); set(6, 4, 'T'); set(2, 4, 'T');
      // Estantes/mesas da biblioteca em fileiras com corredores
      rect(2, 6, 6, 1, 'T'); rect(2, 8, 6, 1, 'T'); rect(2, 10, 6, 1, 'T'); rect(2, 12, 6, 1, 'T');
      rect(10, 8, 4, 1, 'C'); rect(10, 12, 4, 1, 'T');
      // Mesa central da sala de leitura + balcões do depósito
      rect(21, 10, 6, 1, 'T'); rect(21, 13, 6, 1, 'T');
      rect(25, 2, 4, 1, 'C');
      rect(15, 7, 2, 12, '=');
      set(2, 1, 'R'); set(29, 1, 'R');
    },
  },
  {
    id: 'kanto_cinnabar_mansion_b1f',
    portals: [[1, 1]],
    npcs: [[16, 14], [20, 13], [27, 2]],
    signs: [[16, 15]],
    spawns: [[2, 1]],
    paint: (set, rect) => {
      rect(1, 1, 30, 18, '.');
      // Laboratório: entrada NW, tanque NE, salão central e arquivo sul
      rect(9, 5, 22, 1, '#'); set(16, 5, '.'); set(25, 5, '.');
      rect(9, 6, 1, 10, '#'); set(9, 10, '.');
      rect(9, 16, 22, 1, '#'); set(20, 16, '.');
      // Tanques (balcões) e bancadas do laboratório
      rect(22, 2, 4, 1, 'C'); rect(22, 4, 6, 1, 'C');
      rect(11, 8, 5, 1, 'C'); rect(11, 12, 5, 1, 'T');
      rect(23, 17, 5, 1, 'C');
      rect(16, 6, 2, 9, '=');
      set(2, 1, 'R');
    },
  },
];

function buildRows(spec: FloorSpec): string[] {
  const grid: string[][] = Array.from({ length: H }, () => Array(W).fill('#'));
  const set = (x: number, y: number, ch: string) => { grid[y][x] = ch; };
  const rect = (x: number, y: number, w: number, h: number, ch: string) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) grid[yy][xx] = ch;
  };
  spec.paint(set, rect);
  for (const [x, y] of spec.portals) set(x, y, 'P');
  for (const [x, y] of [...spec.npcs, ...spec.signs]) if (grid[y][x] === '#' || grid[y][x] === 'T' || grid[y][x] === 'C') set(x, y, '.');
  const rows = grid.map((r) => r.join(''));
  const ALLOWED = new Set(['#', '.', '=', 'T', 'C', 'R', 'P']);
  for (const [i, r] of rows.entries()) {
    if (r.length !== W) throw new Error(`${spec.id} row ${i} length ${r.length}`);
    for (const ch of r) if (!ALLOWED.has(ch)) throw new Error(`${spec.id} row ${i} char ${ch}`);
  }
  const WALK = new Set(['.', '=', 'R', 'P']);
  const seen = new Set<string>();
  const q: Pt[] = [];
  for (const [sx, sy] of spec.spawns) {
    if (!WALK.has(grid[sy][sx])) throw new Error(`${spec.id} spawn (${sx},${sy}) tile ${grid[sy][sx]}`);
    seen.add(`${sx},${sy}`); q.push([sx, sy]);
  }
  while (q.length) {
    const [x, y] = q.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(k) || !WALK.has(grid[ny][nx])) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  for (const label of ['portals', 'npcs', 'signs'] as const) {
    for (const [x, y] of spec[label]) if (!seen.has(`${x},${y}`)) throw new Error(`${spec.id} ${label} unreachable (${x},${y})`);
  }
  console.log(spec.id, 'OK reachable=', seen.size);
  return rows;
}

let src = readFileSync(PATH, 'utf8');
if (!src.includes("  'P': 'portal',")) {
  const old = "  'R': 'rug_exit',\n  '+': 'heal_pad',";
  if (!src.includes(old)) throw new Error('INT_CHAR_MAP anchor');
  src = src.replace(old, "  'R': 'rug_exit',\n  'P': 'portal',\n  '+': 'heal_pad',");
  console.log('INT_CHAR_MAP += P:portal');
}
function zoneRange(id: string): [number, number] {
  const start = src.indexOf(`  ${id}: {`);
  if (start < 0) throw new Error(`zone start ${id}`);
  const endMarker = src.indexOf('\n  } as WorldMapZone,', start);
  const endAlt = src.indexOf('\n  },\n', start);
  const end = endMarker > 0 ? endMarker : endAlt;
  if (end <= start) throw new Error(`zone end ${id}`);
  return [start, end];
}
for (const spec of FLOORS) {
  const rows = buildRows(spec);
  const [zs, ze] = zoneRange(spec.id);
  let block = src.slice(zs, ze);
  const lit = `tiles: parseInteriorTiles([\n${rows.map((r) => `      '${r}',`).join('\n')}\n    ], 32),`;
  if (!/tiles: parse(?:Tiles|InteriorTiles)\(\[/.test(block)) throw new Error(`${spec.id} tiles`);
  block = block.replace(/tiles: parse(?:Tiles|InteriorTiles)\(\[[\s\S]*?\]\s*(?:, 32)?\),/, lit);
  src = src.slice(0, zs) + block + src.slice(ze);
  console.log('applied', spec.id);
}
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE');
