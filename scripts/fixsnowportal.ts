import { readFileSync, writeFileSync } from 'fs';
import { WORLD_ZONES } from '../src/data/worldMaps.ts';

const PATH = 'src/data/worldMaps.ts';
const ZONE_ID = 'sinnoh_snowpoint';
const WALK = new Set(['grass', 'path', 'portal', 'dark_floor', 'interior_floor', 'sand', 'flowers', 'tall_grass', 'dark_grass', 'snow', 'bridge', 'rug_exit']);
const zone: any = (WORLD_ZONES as any)[ZONE_ID];
if (!zone) throw new Error('snowpoint não encontrada');
if ((zone.portals || []).some((p: any) => p.targetZoneId === 'event_christmas_village')) {
  console.log('portal já existe'); process.exit(0);
}
const center = (zone.buildings || []).find((b: any) => b.kind === 'pokecenter');
if (!center) throw new Error('centro de Snowpoint não encontrado');
const doorX = center.x + Math.floor(center.w / 2);
const doorY = center.y + center.h;

// spawns reais (alvos de portais de outras zonas) p/ BFS
const zones = Object.values(WORLD_ZONES) as any[];
const sources: [number, number][] = [];
for (const z of zones) for (const p of z.portals || []) if (p.targetZoneId === ZONE_ID) sources.push([p.targetX, p.targetY]);
if (sources.length === 0) throw new Error('sem spawns em Snowpoint');

const H = zone.tiles.length;
const Wd = zone.tiles[0]?.length || 0;
const occupied = new Set<string>([
  ...(zone.portals || []).map((p: any) => `${p.x},${p.y}`),
  ...(zone.npcs || []).map((n: any) => `${n.x},${n.y}`),
  ...(zone.signs || []).map((s: any) => `${s.x},${s.y}`),
  ...(zone.buildings || []).flatMap((bb: any) => {
    const cells: string[] = [];
    for (let yy = bb.y; yy < bb.y + bb.h; yy++) for (let xx = bb.x; xx < bb.x + bb.w; xx++) cells.push(`${xx},${yy}`);
    return cells;
  }),
  ...sources.map(([x, y]) => `${x},${y}`),
]);

function bfs(blockedExtra: Set<string>): Set<string> {
  const seen = new Set<string>();
  const queue: [number, number][] = [];
  for (const [sx, sy] of sources) {
    const k = `${sx},${sy}`;
    if (seen.has(k) || blockedExtra.has(k)) continue;
    seen.add(k);
    queue.push([sx, sy]);
  }
  while (queue.length) {
    const [x, y] = queue.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= Wd || ny >= H || seen.has(k) || blockedExtra.has(k)) continue;
      if (!WALK.has(zone.tiles[ny][nx]) && zone.tiles[ny][nx] !== 'portal') continue;
      seen.add(k);
      queue.push([nx, ny]);
    }
  }
  return seen;
}

const open = bfs(new Set());
if ((zone.portals || []).some((p: any) => !open.has(`${p.x},${p.y}`))) console.log('aviso: portal existente inalcançável na base (ok se for via surf)');

// candidatos: espiral ao redor da porta do Centro, preferindo leste/oeste/sul
let portalTile: [number, number] | null = null;
let signTile: [number, number] | null = null;
for (let r = 3; r <= 8 && !portalTile; r++) {
  for (let dy = -1; dy <= r && !portalTile; dy++) {
    for (const dx of [r, -r, r - 1, -(r - 1)]) {
      const cx = doorX + dx, cy = doorY + dy;
      if (cx < 1 || cy < 1 || cx >= Wd - 1 || cy >= H - 1) continue;
      const k = `${cx},${cy}`;
      if (occupied.has(k) || !open.has(k)) continue;
      // placa irmã ao lado (andável, livre)
      const signCands: [number, number][] = [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]];
      const sTile = signCands.find(([sx, sy]) => {
        const sk = `${sx},${sy}`;
        return sx >= 0 && sy >= 0 && sx < Wd && sy < H && !occupied.has(sk) && open.has(sk) && !(sx === cx && sy === cy);
      });
      if (!sTile) continue;
      portalTile = [cx, cy];
      signTile = sTile;
    }
  }
}
if (!portalTile || !signTile) throw new Error('sem tile p/ portal perto do Centro de Snowpoint');
const [px, py] = portalTile;
const [sx, sy] = signTile;
console.log(`portal @(${px},${py}) placa @(${sx},${sy})`);

// Edição no texto: tiles (P no portal), portals (+1), signs (+1)
let src = readFileSync(PATH, 'utf8');
const zStart = src.indexOf(`  ${ZONE_ID}: {`);
if (zStart < 0) throw new Error('zona no texto não encontrada');
const zEnd = src.indexOf('\n  },\n', zStart);
if (zEnd < 0) throw new Error('fim da zona não encontrado');
let block = src.slice(zStart, zEnd);

// tiles
const tStart = block.indexOf('tiles: parseTiles([');
const tEnd = block.indexOf('])', tStart);
if (tStart < 0 || tEnd < 0) throw new Error('tiles não encontrados');
const tilesSlice = block.slice(tStart, tEnd);
const quote = tilesSlice.includes('"') ? '"' : "'";
const rows = [...tilesSlice.matchAll(new RegExp(`${quote}([^${quote}]*)${quote}`, 'g'))].map((m) => m[1].split(''));
if (rows.length !== H) throw new Error(`linhas=${rows.length} esperado ${H}`);
rows[py][px] = 'P';
const newTiles = `tiles: parseTiles([\n${rows.map((r) => `      ${quote}${r.join('')}${quote},`).join('\n')}\n    `;
block = block.slice(0, tStart) + newTiles + block.slice(tEnd);

// helper: insere entrada no fim de um array (portals/signs) com vírgula certa
function appendToArray(blk: string, field: string, entry: string): string {
  const fIdx = blk.indexOf(`${field}: [`);
  if (fIdx < 0) throw new Error(`${field} não encontrado`);
  const openIdx = blk.indexOf('[', fIdx);
  let depth = 0;
  let closeIdx = -1;
  for (let i = openIdx; i < blk.length; i++) {
    if (blk[i] === '[') depth++;
    else if (blk[i] === ']') { depth--; if (depth === 0) { closeIdx = i; break; } }
  }
  if (closeIdx < 0) throw new Error(`${field} sem fechamento`);
  const inner = blk.slice(openIdx + 1, closeIdx);
  const needsComma = inner.trim().length > 0 && !inner.trimEnd().endsWith(',');
  return blk.slice(0, closeIdx) + `${needsComma ? ',' : ''}\n      ${entry}\n    ` + blk.slice(closeIdx);
}
block = appendToArray(block, 'portals', `{ x: ${px}, y: ${py}, targetZoneId: "event_christmas_village", targetX: 15, targetY: 17, label: "Portal → Vila Nevada (Evento de Natal)" }`);
block = appendToArray(block, 'signs', `{ x: ${sx}, y: ${sy}, title: "Portal da Vila Nevada", text: "Evento de Natal! Atravesse o portal — Floresta (Regice) ao norte, Bosque (Xerneas) a leste e Aurora (Articuno) a oeste da vila." }`);

src = src.slice(0, zStart) + block + src.slice(zEnd);
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log(`DONE snowpoint portal @(${px},${py})`);
