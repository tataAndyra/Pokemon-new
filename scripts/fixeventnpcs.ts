import { readFileSync, writeFileSync } from 'fs';
import { WORLD_ZONES } from '../src/data/worldMaps.ts';

const PATH = 'src/data/worldMaps.ts';
const WALK = new Set(['grass', 'path', 'portal', 'dark_floor', 'interior_floor', 'sand', 'flowers', 'tall_grass', 'dark_grass', 'snow', 'bridge', 'rug_exit']);
const zones = Object.values(WORLD_ZONES) as any[];
const NPC_ENTRY = (x: number, y: number, dir: string) =>
  `{ id: 'event_announcer', name: 'Anunciante do Evento', role: 'event', x: ${x}, y: ${y}, dir: '${dir}', jacketColor: '#dc2626', hairColor: '#f8fafc', jacketStyle: 'coat', dialogue: ['🎉 Eventos sazonais acontecem aqui no Centro Pokémon! Fale comigo para ver o evento ativo, resgatar seu presente e viajar para a caçada!', 'Natal, Halloween, Páscoa, Namorados e Verão — cada estação tem presente e uma região de caça especial.'] }`;

// Spawns reais de cada zona (alvos dos portais de todas as zonas)
const spawnsByZone = new Map<string, [number, number][]>();
for (const z of zones) {
  for (const p of z.portals || []) {
    const arr = spawnsByZone.get(p.targetZoneId) || [];
    arr.push([p.targetX, p.targetY]);
    spawnsByZone.set(p.targetZoneId, arr);
  }
}

function bfs(zone: any, sources: [number, number][], blockedExtra: Set<string>): Set<string> {
  const H = zone.tiles.length;
  const Wd = zone.tiles[0]?.length || 0;
  const seen = new Set<string>();
  const queue: [number, number][] = [];
  for (const [sx, sy] of sources) {
    const k = `${sx},${sy}`;
    if (sx < 0 || sy < 0 || sx >= Wd || sy >= H || seen.has(k) || blockedExtra.has(k)) continue;
    seen.add(k);
    queue.push([sx, sy]);
  }
  while (queue.length) {
    const [x, y] = queue.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= Wd || ny >= H || seen.has(k) || blockedExtra.has(k)) continue;
      if (!WALK.has(zone.tiles[ny][nx])) continue;
      seen.add(k);
      queue.push([nx, ny]);
    }
  }
  return seen;
}

let src = readFileSync(PATH, 'utf8');
const skipped: string[] = [];
const placed: string[] = [];

function zoneRange(id: string): [number, number] {
  const start = src.indexOf(`  ${id}: {`);
  if (start < 0) throw new Error(`zone start ${id}`);
  const endMarker = src.indexOf('\n  } as WorldMapZone,', start);
  const endAlt = src.indexOf('\n  },\n', start);
  const end = endMarker > 0 ? endMarker : endAlt;
  if (end <= start) throw new Error(`zone end ${id}`);
  return [start, end];
}

const centerZones = zones.filter((z) => (z.buildings || []).some((b: any) => b.kind === 'pokecenter'));
console.log(`zonas com Centro: ${centerZones.length}`);

for (const zone of centerZones) {
  const b = (zone.buildings || []).find((x: any) => x.kind === 'pokecenter');
  if (!b) continue;
  if ((zone.npcs || []).some((n: any) => n.id === 'event_announcer')) { placed.push(`${zone.id} já tinha`); continue; }
  const doorX = b.x + Math.floor(b.w / 2);
  const doorY = b.y + b.h;
  const occupied = new Set<string>([
    ...(zone.portals || []).map((p: any) => `${p.x},${p.y}`),
    ...(zone.npcs || []).map((n: any) => `${n.x},${n.y}`),
    ...(zone.signs || []).map((s: any) => `${s.x},${s.y}`),
    ...(zone.buildings || []).flatMap((bb: any) => {
      const cells: string[] = [];
      for (let yy = bb.y; yy < bb.y + bb.h; yy++) for (let xx = bb.x; xx < bb.x + bb.w; xx++) cells.push(`${xx},${yy}`);
      return cells;
    }),
  ]);
  const sources: [number, number][] = [...(spawnsByZone.get(zone.id) || []), ...(zone.portals || []).map((p: any) => [p.x, p.y] as [number, number])];
  if (sources.length === 0) { skipped.push(`${zone.id}: sem spawns`); continue; }
  const reachable = bfs(zone, sources, new Set());
  // Candidatos ao redor da porta (lados e frente), do mais perto ao mais longe
  const candidates: [number, number][] = [];
  for (let r = 1; r <= 4; r++) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -r; dx <= r; dx++) candidates.push([doorX + dx, doorY + dy]);
    for (let dx = -1; dx <= 1; dx++) candidates.push([doorX + dx, doorY + r]);
  }
  let chosen: [number, number] | null = null;
  for (const [cx, cy] of candidates) {
    const k = `${cx},${cy}`;
    if (occupied.has(k) || !reachable.has(k)) continue;
    // Não pode bloquear o acesso da porta nem isolar portais: BFS sem o tile escolhido deve alcançar todos os portais
    const without = bfs(zone, sources, new Set([k]));
    const portalsOk = (zone.portals || []).every((p: any) => without.has(`${p.x},${p.y}`));
    const doorOk = without.has(`${doorX},${doorY}`) || doorY >= zone.tiles.length;
    if (portalsOk && doorOk) { chosen = [cx, cy]; break; }
  }
  if (!chosen) { skipped.push(`${zone.id}: sem tile seguro perto da porta (${doorX},${doorY})`); continue; }
  const [nx, ny] = chosen;
  const dir = nx < doorX ? 'right' : nx > doorX ? 'left' : 'down';
  const entry = NPC_ENTRY(nx, ny, dir);
  const [zs, ze] = zoneRange(zone.id);
  let block = src.slice(zs, ze);
  const lines = block.split('\n');
  const npcsIdx = lines.findIndex((l) => /^\s*npcs:\s*\[/.test(l));
  if (npcsIdx >= 0) {
    if (lines[npcsIdx].includes('event_announcer')) { placed.push(`${zone.id} já tinha (texto)`); continue; }
    if (lines[npcsIdx].trim().endsWith('[')) {
      const indent = (lines[npcsIdx].match(/^\s*/) ?? [''])[0] + '  ';
      lines.splice(npcsIdx + 1, 0, `${indent}${entry},`);
    } else if (lines[npcsIdx].includes('],') && /npcs:\s*\[[^\]]*\],/.test(lines[npcsIdx])) {
      const closeIdx = lines[npcsIdx].lastIndexOf(']');
      const needsComma = !lines[npcsIdx].slice(0, closeIdx).trimEnd().endsWith('[');
      lines[npcsIdx] = lines[npcsIdx].slice(0, closeIdx) + `${needsComma ? ' ' : ''}${entry}, ` + lines[npcsIdx].slice(closeIdx);
    } else {
      // array compacto multilinha começando na mesma linha: insere após o '['
      const openIdx = lines[npcsIdx].indexOf('[');
      lines[npcsIdx] = `${lines[npcsIdx].slice(0, openIdx + 1)} ${entry}, ${lines[npcsIdx].slice(openIdx + 1)}`;
    }
  } else {
    const wpIdx = lines.findIndex((l) => /^\s*wildPool:/.test(l));
    const insertAt = wpIdx >= 0 ? wpIdx : lines.findIndex((l) => /^\s*signs:/.test(l));
    if (insertAt < 0) { skipped.push(`${zone.id}: sem npcs/wildPool/signs`); continue; }
    const indent = (lines[insertAt].match(/^\s*/) ?? ['    '])[0];
    lines.splice(insertAt, 0, `${indent}npcs: [${entry}],`);
  }
  block = lines.join('\n');
  src = src.slice(0, zs) + block + src.slice(ze);
  placed.push(zone.id);
}

src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log(`DONE placed=${placed.length} skipped=${skipped.length}`);
for (const s of skipped) console.log('SKIP', s);
