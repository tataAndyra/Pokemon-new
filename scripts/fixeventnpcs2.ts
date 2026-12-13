import { readFileSync, writeFileSync } from 'fs';
import { WORLD_ZONES } from '../src/data/worldMaps.ts';

const PATH = 'src/data/worldMaps.ts';
const WALK = new Set(['grass', 'path', 'portal', 'dark_floor', 'interior_floor', 'sand', 'flowers', 'tall_grass', 'dark_grass', 'snow', 'bridge', 'rug_exit']);
const zones = Object.values(WORLD_ZONES) as any[];

const spawnsByZone = new Map<string, [number, number][]>();
for (const z of zones) {
  for (const p of z.portals || []) {
    const arr = spawnsByZone.get(p.targetZoneId) || [];
    arr.push([p.targetX, p.targetY]);
    spawnsByZone.set(p.targetZoneId, arr);
  }
}

function bfs(zone: any, sources: [number, number][], blocked: Set<string>): Set<string> {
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
      if (!WALK.has(zone.tiles[ny][nx])) continue;
      seen.add(k);
      queue.push([nx, ny]);
    }
  }
  return seen;
}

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

let moved = 0;
let kept = 0;
const failed: string[] = [];

for (const zone of zones) {
  const announcer = (zone.npcs || []).find((n: any) => n.id === 'event_announcer');
  if (!announcer) continue;
  const b = (zone.buildings || []).find((x: any) => x.kind === 'pokecenter');
  if (!b) continue;
  const doorX = b.x + Math.floor(b.w / 2);
  const doorY = b.y + b.h;
  const southRow = new Set<string>();
  for (let xx = b.x; xx < b.x + b.w; xx++) southRow.add(`${xx},${doorY}`);
  const occupied = new Set<string>([
    ...southRow,
    ...(zone.portals || []).map((p: any) => `${p.x},${p.y}`),
    ...(zone.npcs || []).filter((n: any) => n.id !== 'event_announcer').map((n: any) => `${n.x},${n.y}`),
    ...(zone.signs || []).map((s: any) => `${s.x},${s.y}`),
    ...(zone.buildings || []).flatMap((bb: any) => {
      const cells: string[] = [];
      for (let yy = bb.y; yy < bb.y + bb.h; yy++) for (let xx = bb.x; xx < bb.x + bb.w; xx++) cells.push(`${xx},${yy}`);
      return cells;
    }),
  ]);
  const sources: [number, number][] = spawnsByZone.get(zone.id) || [];
  const usable = (cx: number, cy: number): boolean => {
    const k = `${cx},${cy}`;
    if (occupied.has(k)) return false;
    if (sources.length === 0) return true;
    const open = bfs(zone, sources, new Set());
    if (!open.has(k)) return false;
    const base = bfs(zone, sources, new Set([k]));
    // Só portais já alcançáveis sem bloqueio precisam continuar alcançáveis (ex.: portal via Surf)
    for (const p of zone.portals || []) {
      const pk = `${p.x},${p.y}`;
      if (open.has(pk) && !base.has(pk)) return false;
    }
    return true;
  };
  if (usable(announcer.x, announcer.y)) { kept++; continue; }
  // procura novo tile ao redor da porta (sem a fileira sul do prédio)
  let chosen: [number, number] | null = null;
  const tryTile = (cx: number, cy: number) => {
    if (!chosen && usable(cx, cy)) chosen = [cx, cy];
  };
  // Prefere os lados da porta (não a fileira sul nem o caminho em frente)
  for (let r = 1; r <= 5 && !chosen; r++) {
    tryTile(doorX - r, doorY);
    tryTile(doorX + r, doorY);
    tryTile(doorX - r, doorY - 1);
    tryTile(doorX + r, doorY - 1);
    tryTile(doorX - r, doorY + 1);
    tryTile(doorX + r, doorY + 1);
    tryTile(doorX, doorY - 2);
    tryTile(doorX, doorY + 2);
  }
  if (!chosen) { failed.push(`${zone.id} announcer@(${announcer.x},${announcer.y}) sem tile`); continue; }
  const [nx, ny] = chosen as [number, number];
  const dir = nx < doorX ? 'right' : nx > doorX ? 'left' : 'down';
  const [zs, ze] = zoneRange(zone.id);
  let block = src.slice(zs, ze);
  const re = /(id:\s*'event_announcer',\s*name:\s*'Anunciante do Evento',\s*role:\s*'event',\s*x:\s*)\d+(,\s*y:\s*)\d+(,\s*dir:\s*')\w+(')/;
  if (!re.test(block)) { failed.push(`${zone.id} entrada não localizada p/ regex`); continue; }
  block = block.replace(re, `$1${nx}$2${ny}$3${dir}$4`);
  src = src.slice(0, zs) + block + src.slice(ze);
  moved++;
  console.log(`moved ${zone.id} (${announcer.x},${announcer.y}) -> (${nx},${ny}) ${dir}`);
}

src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log(`DONE kept=${kept} moved=${moved} failed=${failed.length}`);
for (const f of failed) console.log('FAIL', f);
