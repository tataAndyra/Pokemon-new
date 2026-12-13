import { readFileSync, writeFileSync } from 'fs';
import { WORLD_ZONES } from '../src/data/worldMaps.ts';

const PATH = 'src/data/worldMaps.ts';
const WALK_ENUM = new Set(['grass', 'path', 'portal', 'dark_floor', 'interior_floor', 'sand', 'flowers', 'tall_grass', 'dark_grass', 'snow', 'bridge', 'rug_exit']);
const MENU = [60, 54, 183, 278, 223, 120, 318, 339, 129, 366]; // Poliwag, Psyduck, Marill, Wingull, Remoraid, Staryu, Barboach, Whiscash, Magikarp, Clamperl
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

function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

function appendWaterEntries(zoneId: string, entries: { speciesId: number; minLv: number; maxLv: number; weight: number }[]) {
  const [zs, ze] = zoneRange(zoneId);
  let block = src.slice(zs, ze);
  const wpIdx = block.indexOf('wildPool:');
  if (wpIdx < 0) throw new Error(`${zoneId} sem wildPool`);
  const openIdx = block.indexOf('[', wpIdx);
  let depth = 0;
  let closeIdx = -1;
  for (let i = openIdx; i < block.length; i++) {
    if (block[i] === '[') depth++;
    else if (block[i] === ']') { depth--; if (depth === 0) { closeIdx = i; break; } }
  }
  if (closeIdx < 0) throw new Error(`${zoneId} wildPool sem fechamento`);
  const inner = block.slice(openIdx + 1, closeIdx);
  const entryText = entries.map((e) => `{ speciesId: ${e.speciesId}, minLv: ${e.minLv}, maxLv: ${e.maxLv}, weight: ${e.weight}, terrain: 'water' }`).join(', ');
  const needsComma = inner.trim().length > 0 && !inner.trimEnd().endsWith(',');
  const newInner = inner.trim().length === 0 ? ` ${entryText} ` : `${inner.trimEnd()}${needsComma ? ',' : ''} ${entryText} `;
  block = block.slice(0, openIdx + 1) + newInner + block.slice(closeIdx);
  src = src.slice(0, zs) + block + src.slice(ze);
}

const zones = Object.values(WORLD_ZONES) as any[];
const spawnsByZone = new Map<string, [number, number][]>();
for (const z of zones) {
  for (const p of z.portals || []) {
    const arr = spawnsByZone.get(p.targetZoneId) || [];
    arr.push([p.targetX, p.targetY]);
    spawnsByZone.set(p.targetZoneId, arr);
  }
}

function bfsOk(zone: any, sources: [number, number][], blocked: Set<string>): boolean {
  const H = zone.tiles.length;
  const Wd = zone.tiles[0]?.length || 0;
  const seen = new Set<string>();
  const queue: [number, number][] = [];
  for (const [sx, sy] of sources) {
    const k = `${sx},${sy}`;
    if (sx < 0 || sy < 0 || sx >= Wd || sy >= H || seen.has(k) || blocked.has(k)) continue;
    seen.add(k);
    queue.push([sx, sy]);
  }
  while (queue.length) {
    const [x, y] = queue.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= Wd || ny >= H || seen.has(k) || blocked.has(k)) continue;
      if (!WALK_ENUM.has(zone.tiles[ny][nx])) continue;
      seen.add(k);
      queue.push([nx, ny]);
    }
  }
  return (zone.portals || []).every((p: any) => seen.has(`${p.x},${p.y}`));
}

// Parte A: água sem pool de água -> adiciona 3 entradas aquáticas rotacionadas por zona
let addedA = 0;
for (const zone of zones) {
  const waterTiles = zone.tiles.flat().filter((t: string) => t === 'water').length;
  const waterEntries = (zone.wildPool || []).filter((e: any) => e.terrain === 'water').length;
  if (waterTiles < 4 || waterEntries > 0) continue;
  const pool: any[] = zone.wildPool || [];
  const poolMin = pool.length ? Math.min(...pool.map((e) => e.minLv ?? 12)) : 12;
  const poolMax = pool.length ? Math.max(...pool.map((e) => e.maxLv ?? 24)) : 24;
  const minLv = Math.max(5, poolMin - 2);
  const maxLv = Math.max(minLv + 4, poolMax + 2);
  const h = hashStr(zone.id);
  const picks: number[] = [];
  for (let i = 0; i < 3; i++) {
    const sid = MENU[(h + i * 3) % MENU.length];
    if (!picks.includes(sid)) picks.push(sid);
  }
  const weights = [40, 35, 20];
  appendWaterEntries(zone.id, picks.map((sid, i) => ({ speciesId: sid, minLv, maxLv, weight: weights[i] })));
  addedA++;
}
console.log(`Parte A: ${addedA} zonas ganharam pool de água`);

// Parte B: pool de água sem tiles de água -> pinta um laguinho 3x2 validado
let addedB = 0;
const failedB: string[] = [];
for (const zone of zones) {
  const waterTiles = zone.tiles.flat().filter((t: string) => t === 'water').length;
  const waterEntries = (zone.wildPool || []).filter((e: any) => e.terrain === 'water').length;
  if (waterEntries === 0 || waterTiles > 0) continue;
  const sources = spawnsByZone.get(zone.id) || [];
  if (sources.length === 0) { failedB.push(`${zone.id}: sem spawns`); continue; }
  const H = zone.tiles.length;
  const Wd = zone.tiles[0]?.length || 0;
  const occupied = new Set<string>([
    ...(zone.portals || []).map((p: any) => `${p.x},${p.y}`),
    ...(zone.npcs || []).map((n: any) => `${n.x},${n.y}`),
    ...(zone.signs || []).map((s: any) => `${s.x},${s.y}`),
    ...sources.map(([x, y]) => `${x},${y}`),
    ...(zone.buildings || []).flatMap((bb: any) => {
      const cells: string[] = [];
      for (let yy = bb.y; yy < bb.y + bb.h; yy++) for (let xx = bb.x; xx < bb.x + bb.w; xx++) cells.push(`${xx},${yy}`);
      return cells;
    }),
  ]);
  let placedAt: [number, number] | null = null;
  outer: for (let y = 1; y + 2 <= H - 1; y++) {
    for (let x = 1; x + 3 <= Wd - 1; x++) {
      const cells: [number, number][] = [];
      let ok = true;
      for (let dy = 0; dy < 2 && ok; dy++) for (let dx = 0; dx < 3 && ok; dx++) {
        const cx = x + dx, cy = y + dy;
        if (occupied.has(`${cx},${cy}`) || !WALK_ENUM.has(zone.tiles[cy][cx])) ok = false;
        else cells.push([cx, cy]);
      }
      if (!ok) continue;
      const blocked = new Set(cells.map(([cx, cy]) => `${cx},${cy}`));
      if (bfsOk(zone, sources, blocked)) { placedAt = [x, y]; break outer; }
    }
  }
  if (!placedAt) { failedB.push(`${zone.id}: sem espaço p/ laguinho`); continue; }
  const [px, py] = placedAt;
  const [zs, ze] = zoneRange(zone.id);
  let block = src.slice(zs, ze);
  const tStart = block.indexOf('tiles: parseTiles([');
  const tEnd = block.indexOf('])', tStart);
  if (tStart < 0 || tEnd < 0) { failedB.push(`${zone.id}: tiles não encontrados`); continue; }
  const slice = block.slice(tStart, tEnd);
  const quote = slice.includes('"') ? '"' : "'";
  const rows = [...slice.matchAll(new RegExp(`${quote}([^${quote}]*)${quote}`, 'g'))].map((m) => m[1].split(''));
  if (rows.length !== H) { failedB.push(`${zone.id}: linhas=${rows.length}`); continue; }
  // mapeia enum<->char pelos tiles atuais da zona em runtime
  const ENUM_TO_CHAR: Record<string, string> = { grass: '.', tall_grass: ',', dark_grass: ';', path: '=', water: '~', tree: '#', rock: '^', ore: '*', portal: 'P', sand: 'S', snow: 'I', bridge: '_', flowers: 'f', berry_tree: 'B', heal_pad: '+', badge_gate: 'X', cut_tree: 'T', smash_rock: 'r', boulder: 'o', dark_floor: 'D', waterfall: 'W' };
  for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 3; dx++) rows[py + dy][px + dx] = '~';
  void ENUM_TO_CHAR;
  const newTiles = `tiles: parseTiles([\n${rows.map((r) => `      ${quote}${r.join('')}${quote},`).join('\n')}\n    `;
  block = block.slice(0, tStart) + newTiles + block.slice(tEnd);
  src = src.slice(0, zs) + block + src.slice(ze);
  addedB++;
  console.log(`pond ${zone.id} @${px},${py}`);
}
console.log(`Parte B: ${addedB} laguinhos pintados; falhas: ${failedB.length}`);
for (const f of failedB) console.log('FAIL', f);
void WALK_ENUM;
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE waters');
