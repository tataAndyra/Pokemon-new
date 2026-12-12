import { readFileSync, writeFileSync } from 'fs';
import { WORLD_ZONES } from '../src/data/worldMaps.ts';

const PATH = 'src/data/worldMaps.ts';
const ENUM_TO_CHAR: Record<string, string> = {
  grass: '.', tall_grass: ',', dark_grass: ';', path: '=', water: '~', tree: '#', rock: '^', ore: '*',
  portal: 'P', sand: 'S', snow: 'I', bridge: '_', flowers: 'f', berry_tree: 'B', heal_pad: '+',
  badge_gate: 'X', cut_tree: 'T', smash_rock: 'r', boulder: 'o', dark_floor: 'D', waterfall: 'W',
};
type Rect = [number, number, number, number, string];
interface ZoneSpec {
  paints: Rect[];
  addBuildings?: { id: string; kind: string; x: number; y: number; w: number; h: number; label: string }[];
  fixWaterPool?: boolean;
}

const SPECS: Record<string, ZoneSpec> = {
  sevii_one_island: {
    fixWaterPool: true,
    paints: [
      [3, 5, 25, 10, '.'], [15, 1, 2, 15, '='], [3, 9, 25, 2, '='],
      [3, 11, 5, 3, ','], [4, 12, 2, 1, ';'], [20, 15, 4, 1, 'S'],
    ],
  },
  sinnoh_jubilife: {
    addBuildings: [{ id: 'jub_tv', kind: 'lab', x: 6, y: 2, w: 3, h: 3, label: 'Estúdio TV Jubilife' }],
    paints: [
      [1, 1, 22, 16, '.'], [11, 1, 2, 16, '='], [1, 8, 22, 2, '='],
      [6, 10, 4, 3, ','], [14, 10, 4, 3, ','], [7, 11, 2, 1, ';'], [15, 11, 2, 1, ';'],
    ],
  },
  sinnoh_route207: {
    paints: [
      [9, 1, 2, 18, '='], [1, 1, 8, 18, '.'], [12, 1, 7, 18, '.'],
      [2, 2, 4, 3, ','], [3, 3, 2, 1, ';'], [14, 13, 4, 3, ','],
      [12, 4, 3, 2, 'S'], [5, 10, 3, 2, '^'],
    ],
  },
  hoenn_route124: {
    paints: [
      [1, 3, 4, 16, '~'], [15, 3, 4, 16, '~'], [1, 6, 1, 2, '~'],
      [7, 10, 6, 2, 'S'], [9, 11, 2, 1, 'f'],
    ],
  },
  hoenn_route125: {
    paints: [
      [1, 3, 4, 16, '~'], [15, 3, 4, 16, '~'], [1, 6, 1, 2, '~'],
      [7, 10, 6, 2, 'S'], [9, 11, 2, 1, 'f'],
    ],
  },
  unova_accumula: {
    addBuildings: [{ id: 'acc_mart', kind: 'pokemart', x: 17, y: 2, w: 4, h: 3, label: 'Mercado Accumula' }],
    paints: [
      [1, 1, 20, 14, '.'], [10, 1, 2, 14, '='], [1, 7, 20, 2, '='],
      [12, 1, 3, 3, ','], [12, 2, 2, 1, ';'], [14, 12, 5, 2, ','],
      [16, 9, 4, 1, 'S'], [16, 10, 4, 2, '~'],
    ],
  },
  kalos_aquacorde: {
    paints: [
      [1, 1, 20, 14, '.'], [10, 1, 2, 14, '='], [1, 7, 20, 2, '='],
      [13, 2, 3, 5, '~'], [12, 2, 1, 5, 'S'], [16, 2, 1, 5, 'S'],
      [2, 9, 4, 2, ','], [3, 9, 2, 1, ';'], [17, 4, 3, 2, ','],
    ],
  },
  hoenn_route102: {
    paints: [
      [9, 1, 2, 18, '='], [7, 6, 2, 6, '.'],
      [1, 1, 5, 3, ','], [12, 5, 5, 3, ','], [1, 10, 5, 3, ','], [13, 6, 2, 1, ';'],
      [14, 9, 4, 1, 'S'], [14, 10, 4, 4, '~'],
    ],
  },
  alola_route1: {
    paints: [
      [11, 6, 4, 4, '.'], [11, 11, 4, 7, '.'],
      [9, 1, 2, 18, '='], [11, 10, 8, 1, '='],
      [13, 1, 4, 3, ','], [1, 12, 4, 3, ','], [14, 14, 4, 3, ','], [14, 2, 2, 1, ';'],
    ],
  },
  sevii_seven_island: {
    addBuildings: [{ id: 'sev7_center', kind: 'pokecenter', x: 3, y: 5, w: 4, h: 3, label: 'Centro Pokémon' }],
    paints: [
      [2, 2, 5, 3, ','], [2, 13, 5, 3, ','], [3, 3, 2, 1, ';'], [3, 14, 2, 1, ';'],
      [20, 2, 4, 6, '.'], [25, 2, 4, 6, '.'], [20, 2, 4, 3, '^'], [25, 2, 4, 3, '^'],
      [23, 12, 1, 5, 'S'], [15, 16, 5, 3, '.'], [15, 16, 2, 3, '='], [17, 18, 1, 1, '='], [17, 16, 3, 1, 'S'],
    ],
  },
  sevii_four_island: {
    addBuildings: [{ id: 'sev4_center', kind: 'pokecenter', x: 16, y: 11, w: 4, h: 3, label: 'Centro Pokémon' }],
    paints: [
      [3, 3, 5, 3, ','], [23, 5, 5, 3, ','],
      [14, 1, 1, 8, '.'], [16, 1, 1, 8, '='],
      [12, 18, 4, 1, '='], [2, 2, 1, 7, '='],
      [28, 8, 3, 9, '.'], [19, 12, 1, 5, 'S'],
    ],
  },
  hoenn_petalburg: {
    paints: [
      [2, 7, 2, 2, 'f'], [8, 6, 8, 2, '='], [14, 10, 4, 3, 'f'],
      [6, 1, 5, 1, '#'], [13, 1, 5, 1, '#'],
      [8, 1, 3, 1, '.'], [13, 1, 3, 1, '.'],
    ],
  },
  kanto_saffron: {
    paints: [
      [11, 1, 10, 5, '.'], [15, 1, 2, 17, '='], [17, 1, 4, 1, '='],
      [1, 1, 9, 5, '.'], [1, 1, 5, 3, ','], [6, 1, 4, 3, 'f'],
      [22, 1, 9, 5, '.'], [26, 1, 5, 3, ','],
      [21, 15, 10, 3, '.'], [24, 15, 5, 2, ','],
    ],
  },
};

const WALK = new Set(['.', ',', ';', '=', 'S', '_', 'P', 'f', 'I']);
const SOLID = new Set(['#', '~', '^', '*', 'B', 'T', 'r', 'o', 'W', 'X']);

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

const allZones = Object.values(WORLD_ZONES) as any[];
for (const [zoneId, spec] of Object.entries(SPECS)) {
  const zone: any = (WORLD_ZONES as any)[zoneId];
  if (!zone) throw new Error(`missing zone ${zoneId}`);
  const H = zone.tiles.length;
  const Wd = zone.tiles[0].length;
  const grid: string[][] = zone.tiles.map((row: string[]) => row.map((t: string) => ENUM_TO_CHAR[t] ?? '.'));
  const rect = (x: number, y: number, w: number, h: number, ch: string) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (xx >= 0 && yy >= 0 && xx < Wd && yy < H) grid[yy][xx] = ch;
  };
  for (const [x, y, w, h, ch] of spec.paints) rect(x, y, w, h, ch);
  // Portais nunca são apagados pela pintura
  for (const p of zone.portals ?? []) grid[p.y][p.x] = 'P';
  // Prédios novos + portas: garante tile andável logo ao sul da porta
  const buildings = [...(zone.buildings ?? []), ...(spec.addBuildings ?? []).filter((nb) => !(zone.buildings ?? []).some((b: any) => b.id === nb.id))];
  for (let i = 0; i < buildings.length; i++) for (let j = i + 1; j < buildings.length; j++) {
    const a = buildings[i], b = buildings[j];
    if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) throw new Error(`${zoneId} building overlap ${a.id}/${b.id}`);
  }
  const inBuilding = (x: number, y: number) => buildings.some((b: any) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  for (const b of buildings) {
    const dMin = b.x + Math.floor((b.w - 1) / 2);
    const dMax = b.x + Math.floor(b.w / 2);
    for (let x = dMin; x <= dMax; x++) {
      const y = b.y + b.h;
      if (y < H && grid[y][x] !== 'P' && !WALK.has(grid[y][x])) grid[y][x] = '.';
    }
  }
  // NPCs que ficaram em tile sólido (ex.: ilha das rotas 124/125) vão para a área seca mais perto
  const npcMoves: [string, number, number][] = [];
  const usedSpots = new Set<string>();
  const islandSpots: [number, number][] = [[9, 10], [11, 10], [10, 11], [12, 11], [8, 10], [11, 11], [8, 11], [12, 10]];
  for (const npc of zone.npcs ?? []) {
    const t = grid[npc.y]?.[npc.x];
    if (t && !WALK.has(t) && !inBuilding(npc.x, npc.y)) {
      let best: [number, number] | null = null;
      let bestD = Infinity;
      for (const [sx, sy] of islandSpots) {
        if (usedSpots.has(`${sx},${sy}`) || !WALK.has(grid[sy][sx]) || inBuilding(sx, sy)) continue;
        const d = Math.abs(sx - npc.x) + Math.abs(sy - npc.y);
        if (d < bestD) { bestD = d; best = [sx, sy]; }
      }
      if (best) usedSpots.add(`${best[0]},${best[1]}`);
      if (!best) throw new Error(`${zoneId} npc ${npc.id} sem tile novo`);
      npcMoves.push([npc.id, best[0], best[1]]);
      console.log(`${zoneId} npc ${npc.id} -> (${best[0]},${best[1]})`);
    }
  }
  // Placas que ficaram em tile sólido/água vão para a terra seca mais perto (ilha/deck)
  const signMoves: [string, number, number][] = [];
  const signSpots: [number, number][] = [...islandSpots, [9, 2], [10, 2], [9, 19], [10, 19], [8, 2], [11, 2]];
  for (const s of zone.signs ?? []) {
    const t = grid[s.y]?.[s.x];
    if (t && !WALK.has(t)) {
      let best: [number, number] | null = null;
      let bestD = Infinity;
      for (const [sx, sy] of signSpots) {
        if (usedSpots.has(`${sx},${sy}`) || !WALK.has(grid[sy][sx]) || inBuilding(sx, sy)) continue;
        const d = Math.abs(sx - s.x) + Math.abs(sy - s.y);
        if (d < bestD) { bestD = d; best = [sx, sy]; }
      }
      if (!best) throw new Error(`${zoneId} sign ${s.title} sem tile novo`);
      usedSpots.add(`${best[0]},${best[1]}`);
      signMoves.push([s.title, best[0], best[1]]);
      console.log(`${zoneId} sign ${s.title} -> (${best[0]},${best[1]})`);
    }
  }
  // BFS dos spawns reais (portais de outras zonas que apontam para cá)
  const spawns: [number, number][] = [];
  for (const pz of allZones) for (const p of pz.portals ?? []) if (p.targetZoneId === zoneId) spawns.push([p.targetX, p.targetY]);
  if (!spawns.length) throw new Error(`${zoneId} sem spawns`);
  const seen = new Set<string>();
  const q: [number, number][] = [];
  for (const [sx, sy] of spawns) {
    if (!WALK.has(grid[sy]?.[sx]) || inBuilding(sx, sy)) throw new Error(`${zoneId} spawn invalido (${sx},${sy}) tile=${grid[sy]?.[sx]}`);
    seen.add(`${sx},${sy}`); q.push([sx, sy]);
  }
  while (q.length) {
    const [x, y] = q.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= Wd || ny >= H || seen.has(k) || inBuilding(nx, ny) || !WALK.has(grid[ny][nx])) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  for (const p of zone.portals ?? []) if (!seen.has(`${p.x},${p.y}`)) throw new Error(`${zoneId} portal (${p.x},${p.y}) unreachable`);
  // Segunda passada com Surf (água andável): ilhas no meio de rotas marítimas
  const surfSeen = new Set<string>(seen);
  const sq: [number, number][] = [...seen].map((k) => k.split(',').map(Number) as [number, number]);
  while (sq.length) {
    const [x, y] = sq.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= Wd || ny >= H || surfSeen.has(k) || inBuilding(nx, ny)) continue;
      if (!WALK.has(grid[ny][nx]) && grid[ny][nx] !== '~') continue;
      surfSeen.add(k); sq.push([nx, ny]);
    }
  }
  const movedIds = new Set(npcMoves.map(([id]) => id));
  for (const npc of zone.npcs ?? []) {
    const dest = npcMoves.find(([id]) => id === npc.id);
    const [tx, ty] = dest ? [dest[1], dest[2]] : [npc.x, npc.y];
    if (!seen.has(`${tx},${ty}`) && !surfSeen.has(`${tx},${ty}`)) throw new Error(`${zoneId} npc ${npc.id} unreachable`);
    if (!seen.has(`${tx},${ty}`)) console.log(`${zoneId} npc ${npc.id} surf-only (${tx},${ty})`);
  }
  for (const s of zone.signs ?? []) {
    const destS = signMoves.find(([title]) => title === s.title);
    const [sx2, sy2] = destS ? [destS[1], destS[2]] : [s.x, s.y];
    if (!seen.has(`${sx2},${sy2}`) && !surfSeen.has(`${sx2},${sy2}`)) throw new Error(`${zoneId} sign (${sx2},${sy2}) unreachable`);
  }
  for (const b of buildings) {
    const dMin = b.x + Math.floor((b.w - 1) / 2);
    const dMax = b.x + Math.floor(b.w / 2);
    for (let x = dMin; x <= dMax; x++) if (!seen.has(`${x},${b.y + b.h}`)) throw new Error(`${zoneId} door-south ${b.id} (${x},${b.y + b.h}) unreachable`);
  }
  const rows = grid.map((r) => r.join(''));
  for (const [i, r] of rows.entries()) if (r.length !== Wd) throw new Error(`${zoneId} row ${i} length ${r.length}`);

  const [zs, ze] = zoneRange(zoneId);
  let block = src.slice(zs, ze);
  const tilesLit = `tiles: parseTiles([\n${rows.map((r) => `      '${r}',`).join('\n')}\n    ]),`;
  block = block.replace(/tiles: parseTiles\(\[[\s\S]*?\]\s*\)/, tilesLit);
  const bLines = buildings.map((b: any) => `      { id: '${b.id}', kind: '${b.kind}', x: ${b.x}, y: ${b.y}, w: ${b.w}, h: ${b.h}, label: '${b.label ?? ''}'${b.accentColor ? `, accentColor: '${b.accentColor}'` : ''}${b.gymTheme ? `, gymTheme: '${b.gymTheme}'` : ''} },`).join('\n');
  {
    // Troca linha-a-linha (segura p/ zonas compactas de 1 linha e multilinha)
    const lines = block.split('\n');
    const bStart = lines.findIndex((l) => l.includes('buildings:'));
    if (bStart < 0) throw new Error(`${zoneId} buildings line`);
    let bEnd = bStart;
    if (!lines[bStart].trim().endsWith('],') && !lines[bStart].trim().endsWith(']')) {
      // multilinha: avança até a linha que fecha o array
      bEnd = bStart + 1;
      while (bEnd < lines.length && !lines[bEnd].trim().startsWith(']')) bEnd++;
      if (bEnd >= lines.length) throw new Error(`${zoneId} buildings close`);
    }
    lines.splice(bStart, bEnd - bStart + 1, `    buildings: [`, ...bLines.split('\n'), `    ],`);
    block = lines.join('\n');
  }
  for (const [npcId, nx, ny] of npcMoves) {
    const i = block.indexOf(`id: '${npcId}'`);
    if (i < 0) throw new Error(`${zoneId} npc ${npcId} contrato`);
    const seg = block.slice(i, i + 600);
    if (!/x: \d+, y: \d+/.test(seg)) throw new Error(`${zoneId} npc ${npcId} coords`);
    block = block.slice(0, i) + seg.replace(/x: \d+, y: \d+/, `x: ${nx}, y: ${ny}`) + block.slice(i + 600);
  }
  for (const [title, nx, ny] of signMoves) {
    const ti = block.indexOf(`title: '${title}'`);
    if (ti < 0) throw new Error(`${zoneId} sign ${title} contrato`);
    const before = block.slice(Math.max(0, ti - 120), ti);
    const m = before.match(/x: \d+, y: \d+(?=,)/);
    if (!m || m.index === undefined) throw new Error(`${zoneId} sign ${title} coords`);
    const absStart = Math.max(0, ti - 120) + m.index;
    block = block.slice(0, absStart) + `x: ${nx}, y: ${ny}` + block.slice(absStart + m[0].length);
  }
  if (spec.fixWaterPool) {
    block = block.replace(/(\{ speciesId: (?:129|60),[^}]*terrain: )'grass'/g, "$1'water'");
  }
  src = src.slice(0, zs) + block + src.slice(ze);
  console.log('applied', zoneId);
}
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE');
