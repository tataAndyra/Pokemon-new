import { readFileSync, writeFileSync } from 'fs';
import { WORLD_ZONES } from '../src/data/worldMaps.ts';

const PATH = 'src/data/worldMaps.ts';
const ENUM_TO_CHAR: Record<string, string> = {
  grass: '.', tall_grass: ',', dark_grass: ';', path: '=', water: '~', tree: '#', rock: '^', ore: '*',
  portal: 'P', sand: 'S', snow: 'I', bridge: '_', flowers: 'f', berry_tree: 'B', heal_pad: '+',
  badge_gate: 'X', cut_tree: 'T', smash_rock: 'r', boulder: 'o', dark_floor: 'D', waterfall: 'W',
};
const WALK = new Set(['.', ',', ';', '=', 'S', '_', 'P', 'f', 'I']);
const ZONES = ['hoenn_petalburg', 'sinnoh_oreburgh', 'unova_mistralton', 'kalos_coumarine', 'kalos_cyllage', 'alola_heahea', 'alola_malie'];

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

for (const zoneId of ZONES) {
  const zone: any = (WORLD_ZONES as any)[zoneId];
  if (!zone) throw new Error(`missing ${zoneId}`);
  const H: number = zone.height;
  const Wd: number = zone.width;
  const grid: string[][] = zone.tiles.map((row: string[]) => row.map((t: string) => ENUM_TO_CHAR[t] ?? '.'));
  const buildings = zone.buildings ?? [];
  const inBuilding = (x: number, y: number) => buildings.some((b: any) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  const portalSet = new Set((zone.portals ?? []).map((p: any) => `${p.x},${p.y}`));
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
  // Acha um retângulo livre 3x2 para o parque de grama (perto das bordas primeiro)
  const candidates: [number, number][] = [];
  for (let y = 1; y + 2 <= H - 1; y++) for (let x = 1; x + 3 <= Wd - 1; x++) candidates.push([x, y]);
  candidates.sort((a, b) => (Math.abs(a[0] - 2) + Math.abs(a[1] - (H - 4))) - (Math.abs(b[0] - 2) + Math.abs(b[1] - (H - 4))));
  let placed: [number, number] | null = null;
  for (const [px, py] of candidates) {
    if (rectFree(px, py, 3, 2)) { placed = [px, py]; break; }
  }
  if (!placed) throw new Error(`${zoneId} sem espaco para grama`);
  const [gx, gy] = placed;
  for (let yy = gy; yy < gy + 2; yy++) for (let xx = gx; xx < gx + 3; xx++) grid[yy][xx] = ',';
  grid[gy][gx + 1] = ';';
  grid[gy][gx + 2] = ';';
  // Validação BFS andando a partir dos spawns reais
  const seen = new Set<string>();
  const q: [number, number][] = [];
  for (const [sx, sy] of spawns) { seen.add(`${sx},${sy}`); q.push([sx, sy]); }
  while (q.length) {
    const [x, y] = q.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= Wd || ny >= H || seen.has(k) || inBuilding(nx, ny) || !WALK.has(grid[ny][nx])) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  for (const p of zone.portals ?? []) if (!seen.has(`${p.x},${p.y}`)) throw new Error(`${zoneId} portal (${p.x},${p.y}) unreachable pos-patch`);
  for (const n of zone.npcs ?? []) if (!seen.has(`${n.x},${n.y}`)) throw new Error(`${zoneId} npc ${n.id} unreachable pos-patch`);
  const rows = grid.map((r) => r.join(''));
  const [zs, ze] = zoneRange(zoneId);
  let block = src.slice(zs, ze);
  const lit = `tiles: parseTiles([\n${rows.map((r) => `      '${r}',`).join('\n')}\n    ]),`;
  block = block.replace(/tiles: parseTiles\(\[[\s\S]*?\]\s*\),?/, lit);
  src = src.slice(0, zs) + block + src.slice(ze);
  console.log('patched', zoneId, `grass@${gx},${gy}`);
}
// Shellos-East: pool em Veilstone (onde o Gastrodon-East já spawna)
{
  const zoneId = 'sinnoh_veilstone';
  const zone: any = (WORLD_ZONES as any)[zoneId];
  const pool: any[] = zone.wildPool ?? [];
  if (!pool.some((e) => e.speciesId === 422)) {
    const [zs, ze] = zoneRange(zoneId);
    let block = src.slice(zs, ze);
    const lines = block.split('\n');
    const wi = lines.findIndex((l) => l.includes('wildPool:'));
    if (wi < 0) throw new Error('veilstone wildPool');
    const mins = pool.map((e) => e.minLv).filter(Boolean);
    const maxs = pool.map((e) => e.maxLv).filter(Boolean);
    const entry = `{ speciesId: 422, minLv: ${Math.min(...mins)}, maxLv: ${Math.max(...maxs)}, weight: 20, terrain: 'water' }`;
    if (lines[wi].includes('speciesId') && lines[wi].trim().endsWith('],')) {
      const closeIdx = lines[wi].lastIndexOf(']');
      lines[wi] = lines[wi].slice(0, closeIdx) + ` ${entry},` + lines[wi].slice(closeIdx);
    } else {
      let ci = wi + 1;
      while (ci < lines.length && !lines[ci].trim().startsWith(']')) ci++;
      const indent = (lines[ci - 1].match(/^\s*/) ?? [''])[0];
      lines.splice(ci, 0, `${indent}${entry},`);
    }
    block = lines.join('\n');
    src = src.slice(0, zs) + block + src.slice(ze);
    console.log('veilstone +Shellos-East pool');
  }
}
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE');
