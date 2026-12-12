import { readFileSync, writeFileSync } from 'fs';
import { WORLD_ZONES } from '../src/data/worldMaps.ts';

const PATH = 'src/data/worldMaps.ts';
const ENUM_TO_CHAR: Record<string, string> = {
  grass: '.', tall_grass: ',', dark_grass: ';', path: '=', water: '~', tree: '#', rock: '^', ore: '*',
  portal: 'P', sand: 'S', snow: 'I', bridge: '_', flowers: 'f', berry_tree: 'B', heal_pad: '+',
  badge_gate: 'X', cut_tree: 'T', smash_rock: 'r', boulder: 'o', dark_floor: 'D', waterfall: 'W',
  interior_wall: '#', interior_floor: '.', counter: 'C', table: 'T', rug_exit: 'R',
};
const WALK = new Set(['.', ',', ';', '=', 'S', '_', 'P', 'f', 'I']);
const MANUAL = new Set([
  'sevii_one_island', 'sinnoh_jubilife', 'sinnoh_route207', 'hoenn_route124', 'hoenn_route125',
  'unova_accumula', 'kalos_aquacorde', 'hoenn_route102', 'alola_route1', 'sevii_seven_island',
  'sevii_four_island', 'hoenn_petalburg', 'kanto_saffron', 'kanto_cinnabar',
]);
const FORCE_IDS = new Set(['sevii_two_island', 'sevii_three_island', 'sevii_five_island', 'sevii_six_island']);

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
const median = (xs: number[]) => xs.slice().sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;

let fixed = 0;
let skipped = 0;
for (const zone of allZones) {
  const zoneId = zone.id as string;
  if (zone.isInterior || zone.requiresSurf || MANUAL.has(zoneId)) continue;
  const H: number = zone.height;
  const Wd: number = zone.width;
  const tall = zone.tiles.flat().filter((t: string) => t === 'tall_grass').length;
  const grass = zone.tiles.flat().filter((t: string) => t === 'grass').length;
  const hasWaterPool = (zone.wildPool ?? []).some((w: any) => w.terrain === 'water');
  const isCity = tall >= 70 && (zone.buildings ?? []).length >= 2;
  const isRoute = (zone.buildings ?? []).length === 0 && grass >= 180 && tall >= 8 && tall <= 40;
  if (!isCity && !isRoute && !FORCE_IDS.has(zoneId)) continue;

  const grid: string[][] = zone.tiles.map((row: string[]) => row.map((t: string) => ENUM_TO_CHAR[t] ?? '.'));
  const rect = (x: number, y: number, w: number, h: number, ch: string) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (xx >= 0 && yy >= 0 && xx < Wd && yy < H) grid[yy][xx] = ch;
  };
  const buildings = zone.buildings ?? [];
  const inBuilding = (x: number, y: number) => buildings.some((b: any) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  const portals: { x: number; y: number }[] = zone.portals ?? [];
  const portalSet = new Set(portals.map((p) => `${p.x},${p.y}`));
  const npcSet = new Set([...(zone.npcs ?? []).map((n: any) => `${n.x},${n.y}`), ...(zone.signs ?? []).map((s: any) => `${s.x},${s.y}`)]);
  const spawns: [number, number][] = [];
  for (const pz of allZones) for (const p of pz.portals ?? []) if (p.targetZoneId === zoneId) spawns.push([p.targetX, p.targetY]);
  const spawnSet = new Set(spawns.map(([x, y]) => `${x},${y}`));
  const rectFree = (x: number, y: number, w: number, h: number) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
      if (xx < 0 || yy < 0 || xx >= Wd || yy >= H || inBuilding(xx, yy) || portalSet.has(`${xx},${yy}`) || npcSet.has(`${xx},${yy}`) || spawnSet.has(`${xx},${yy}`)) return false;
    }
    return true;
  };

  const nsPortals = portals.filter((p) => p.y === 0 || p.y === H - 1);
  const ewPortals = portals.filter((p) => p.x === 0 || p.x === Wd - 1);
  const spineCol = nsPortals.length ? median(nsPortals.map((p) => p.x)) : median(portals.map((p) => p.x));
  const doorRows = buildings.map((b: any) => b.y + b.h).filter((y: number) => y >= 0 && y < H);
  const spineRow = doorRows.length ? median(doorRows) : median(portals.map((p) => p.y));

  if (isCity || FORCE_IDS.has(zoneId)) {
    rect(1, 1, Wd - 2, H - 2, '.');
    rect(spineCol, 1, 2, H - 2, '=');
    rect(1, spineRow, Wd - 2, 2, '=');
    const parkCandidates: [number, number][] = [[2, spineRow + 3], [Wd - 7, 2], [2, 2], [spineCol + 3, 2], [2, H - 6], [Wd - 7, H - 6]];
    let parks = 0;
    for (const [px, py] of parkCandidates) {
      if (parks >= 2) break;
      if (!rectFree(px, py, 4, 3)) continue;
      rect(px, py, 4, 3, ',');
      if (parks === 0) rect(px + 1, py + 1, 2, 1, ';');
      parks++;
    }
    if (hasWaterPool && !grid.flat().includes('~')) {
      const lakeSpots: [number, number][] = [[Wd - 6, H - 5], [2, H - 5], [Wd - 6, 2]];
      for (const [lx, ly] of lakeSpots) {
        if (!rectFree(lx, ly, 4, 3)) continue;
        rect(lx, ly, 4, 1, 'S');
        rect(lx, ly + 1, 4, 2, '~');
        break;
      }
    }
  } else {
    // Rota: apaga segmentos de estrada fora da espinha, pinta a espinha contínua e ramais aos portais laterais
    const vertical = nsPortals.length >= ewPortals.length;
    for (let y = 0; y < H; y++) for (let x = 0; x < Wd; x++) {
      if (grid[y][x] !== '=') continue;
      const onSpine = vertical ? x === spineCol || x === spineCol + 1 : y === spineRow || y === spineRow + 1;
      if (!onSpine) grid[y][x] = '.';
    }
    if (vertical) rect(spineCol, 0, 2, H, '=');
    else rect(0, spineRow, Wd, 2, '=');
    for (const p of portals) {
      if (vertical && p.y > 0 && p.y < H - 1 && (p.x < spineCol || p.x >= spineCol + 2)) {
        rect(Math.min(spineCol, p.x), p.y, Math.abs(p.x - spineCol) + 1, 1, '=');
      }
      if (!vertical && p.x > 0 && p.x < Wd - 1 && (p.y < spineRow || p.y >= spineRow + 2)) {
        rect(p.x, Math.min(spineRow, p.y), 1, Math.abs(p.y - spineRow) + 1, '=');
      }
    }
    // Amplia os patches de grama existentes para 5x3 ao redor do centroide de cada componente
    const seenTall = new Set<string>();
    const patches: [number, number][] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < Wd; x++) {
      if (grid[y][x] !== ',' || seenTall.has(`${x},${y}`)) continue;
      let cx = 0, cy = 0, n = 0;
      const qq: [number, number][] = [[x, y]];
      seenTall.add(`${x},${y}`);
      while (qq.length) {
        const [qx, qy] = qq.shift()!;
        cx += qx; cy += qy; n++;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = qx + dx, ny = qy + dy, k = `${nx},${ny}`;
          if (nx < 0 || ny < 0 || nx >= Wd || ny >= H || seenTall.has(k) || grid[ny][nx] !== ',') continue;
          seenTall.add(k); qq.push([nx, ny]);
        }
      }
      patches.push([Math.round(cx / n), Math.round(cy / n)]);
    }
    patches.forEach(([cx, cy], i) => {
      rect(cx - 2, cy - 1, 5, 3, ',');
      if (i === 0) rect(cx - 1, cy, 2, 1, ';');
    });
    // Espinha por cima dos patches (estrada continua legível)
    if (vertical) rect(spineCol, 0, 2, H, '=');
    else rect(0, spineRow, Wd, 2, '=');
    if (hasWaterPool && !grid.flat().includes('~')) {
      const lakeSpots: [number, number][] = [[Wd - 6, H - 5], [2, H - 5], [Wd - 6, 2], [2, 2]];
      for (const [lx, ly] of lakeSpots) {
        if (!rectFree(lx, ly, 4, 3)) continue;
        rect(lx, ly, 4, 1, 'S');
        rect(lx, ly + 1, 4, 2, '~');
        break;
      }
    }
  }
  for (const p of portals) grid[p.y][p.x] = 'P';
  // Portas: garante saída andável ao sul de cada prédio
  for (const b of buildings) {
    const dMin = b.x + Math.floor((b.w - 1) / 2);
    const dMax = b.x + Math.floor(b.w / 2);
    for (let x = dMin; x <= dMax; x++) {
      const y = b.y + b.h;
      if (y < H && grid[y][x] !== 'P' && !WALK.has(grid[y][x])) grid[y][x] = '.';
    }
  }
  // Spawns reais nunca ficam em tile sólido (ex.: saída de cave caindo em árvore)
  for (const [sx, sy] of spawns) if (!inBuilding(sx, sy) && !WALK.has(grid[sy][sx])) grid[sy][sx] = '.';
  // Validação BFS (andando; depois com surf para NPCs/placas)
  if (!spawns.length) { console.log('skip-no-spawns', zoneId); skipped++; continue; }
  const bfs = (allowWater: boolean) => {
    const seen = new Set<string>();
    const q: [number, number][] = [];
    for (const [sx, sy] of spawns) { seen.add(`${sx},${sy}`); q.push([sx, sy]); }
    while (q.length) {
      const [x, y] = q.shift()!;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
        if (nx < 0 || ny < 0 || nx >= Wd || ny >= H || seen.has(k) || inBuilding(nx, ny)) continue;
        if (!WALK.has(grid[ny][nx]) && !(allowWater && grid[ny][nx] === '~')) continue;
        seen.add(k); q.push([nx, ny]);
      }
    }
    return seen;
  };
  let spawnBad = false;
  for (const [sx, sy] of spawns) if (!WALK.has(grid[sy]?.[sx]) || inBuilding(sx, sy)) spawnBad = true;
  const seen = bfs(false);
  const surfSeen = bfs(true);
  const problems: string[] = [];
  if (spawnBad) problems.push('spawn-invalido');
  for (const p of portals) if (!seen.has(`${p.x},${p.y}`) && !surfSeen.has(`${p.x},${p.y}`)) problems.push(`portal(${p.x},${p.y})`);
  for (const n of zone.npcs ?? []) if (!seen.has(`${n.x},${n.y}`) && !surfSeen.has(`${n.x},${n.y}`)) problems.push(`npc ${n.id}`);
  for (const s of zone.signs ?? []) if (!seen.has(`${s.x},${s.y}`) && !surfSeen.has(`${s.x},${s.y}`)) problems.push(`sign ${s.title}`);
  for (const b of buildings) {
    const dMin = b.x + Math.floor((b.w - 1) / 2);
    const dMax = b.x + Math.floor(b.w / 2);
    for (let x = dMin; x <= dMax; x++) if (!seen.has(`${x},${b.y + b.h}`)) problems.push(`door ${b.id}`);
  }
  if (problems.length) { console.log('skip-bfs', zoneId, problems.join(' | ')); skipped++; continue; }
  const rows = grid.map((r) => r.join(''));
  const [zs, ze] = zoneRange(zoneId);
  let block = src.slice(zs, ze);
  const lit = `tiles: parseTiles([\n${rows.map((r) => `      '${r}',`).join('\n')}\n    ]),`;
  const newBlock = block.replace(/tiles: parseTiles\(\[[\s\S]*?\]\s*\),?/, lit);
  if (newBlock === block) { console.log('skip-replace', zoneId); skipped++; continue; }
  src = src.slice(0, zs) + newBlock + src.slice(ze);
  fixed++;
  console.log('fixed', zoneId, isCity || FORCE_IDS.has(zoneId) ? 'city' : 'route');
}
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log(`DONE fixed=${fixed} skipped=${skipped}`);
