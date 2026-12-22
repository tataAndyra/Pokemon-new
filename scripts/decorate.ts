/**
 * Decorador de props por zona (Fase 3): espalha cercas de berry_tree,
 * flores e pedras como decoração de borda, validando que portais, portas
 * de prédio, spawns e conectividade BFS continuam intactos.
 *
 * Conservador por desenho: só troca grama (.) por f/B/^ onde o tile vizinho
 * já é caminho/portal/água E o tile tem ≥2 vizinhos de grama (não fecha
 * passagens). Nunca toca prédios, portais, signs, NPCs ou interiores.
 *
 * Uso: npx tsx scripts/decorate.ts [--dry]   (dry = só relatório)
 */
import { readFileSync, writeFileSync } from 'fs';
import { WORLD_ZONES } from '../src/data/worldMaps.ts';

const DRY = process.argv.includes('--dry');
const PATH = 'src/data/worldMaps.ts';

const SOLID = new Set(['tree', 'berry_tree', 'rock', 'wall', 'roof_red', 'roof_blue', 'roof_gold', 'mart_counter', 'badge_gate', 'interior_wall', 'counter', 'table', 'slot_machine', 'pc_desk', 'cut_tree', 'smash_rock', 'boulder', 'ore']);
const CHAR_OF: Record<string, string> = { grass: '.', tall_grass: ',', dark_grass: ';', path: '=', water: '~', deep_water: 'W', waterfall: 'w', tree: '#', rock: '^', ore: '*', portal: 'P', sand: 'S', snow: 'I', bridge: '_', flowers: 'f', berry_tree: 'B', heal_pad: '+', badge_gate: 'X', cut_tree: 'T', smash_rock: 'r', boulder: 'o', dark_floor: 'D' };

let seed = 1234567;
const rnd = () => {
  seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
};
const hash2 = (x: number, y: number, z: string) => {
  let h = 2166136261;
  const s = `${z}:${x},${y}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
};

function inBuilding(z: (typeof WORLD_ZONES)[string], x: number, y: number) {
  return (z.buildings || []).some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
}
function doorTiles(z: (typeof WORLD_ZONES)[string]) {
  const s = new Set<string>();
  for (const b of z.buildings || []) {
    for (let dx = b.x + Math.floor((b.w - 1) / 2); dx <= b.x + Math.floor(b.w / 2); dx++) s.add(`${dx},${b.y + b.h}`);
  }
  return s;
}
function portalReach(z: (typeof WORLD_ZONES)[string], extraSolid: Set<string>, required?: Set<string>) {
  const portals = z.portals || [];
  if (!portals.length) return true;
  const walk = (x: number, y: number) => {
    const t = z.tiles[y]?.[x];
    if (!t || SOLID.has(t) || extraSolid.has(`${x},${y}`)) return false;
    if (inBuilding(z, x, y)) return false;
    return true;
  };
  const seen = new Set<string>([`${portals[0].x},${portals[0].y}`]);
  const q = [portals[0]];
  while (q.length) {
    const c = q.pop()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = c.x + dx;
      const ny = c.y + dy;
      const k = `${nx},${ny}`;
      if (seen.has(k) || !walk(nx, ny)) continue;
      seen.add(k);
      q.push({ x: nx, y: ny } as (typeof portals)[number]);
    }
  }
  const targets = required ?? new Set(portals.map((p) => `${p.x},${p.y}`));
  return [...targets].every((k) => seen.has(k));
}

const changes = new Map<string, { x: number; y: number; from: string; to: string }[]>();
let zonesTouched = 0;
let tilesChanged = 0;

for (const [zid, z] of Object.entries(WORLD_ZONES)) {
  if (z.isInterior) continue;
  const doors = doorTiles(z);
  const portalKeys = new Set((z.portals || []).map((p) => `${p.x},${p.y}`));
  const npcKeys = new Set((z.npcs || []).map((n) => `${n.x},${n.y}`));
  const signKeys = new Set((z.signs || []).map((s) => `${s.x},${s.y}`));
  const blocked = new Set<string>();
  const zoneChanges: { x: number; y: number; from: string; to: string }[] = [];

  for (let y = 1; y < z.height - 1; y++) {
    for (let x = 1; x < z.width - 1; x++) {
      if (z.tiles[y]?.[x] !== 'grass') continue;
      const k = `${x},${y}`;
      if (portalKeys.has(k) || doors.has(k) || npcKeys.has(k) || signKeys.has(k) || inBuilding(z, x, y)) continue;
      const nb = [z.tiles[y - 1]?.[x], z.tiles[y + 1]?.[x], z.tiles[y]?.[x - 1], z.tiles[y]?.[x + 1]];
      const grassNb = nb.filter((t) => t === 'grass').length;
      const edgeNb = nb.filter((t) => t === 'path' || t === 'portal' || t === 'water' || t === 'deep_water' || t === 'sand' || t === 'bridge').length;
      if (grassNb < 2 || edgeNb === 0) continue;
      const h = hash2(x, y, zid);
      let to: string | null = null;
      if (h > 0.94) to = 'berry_tree'; // cerca viva (sólida decorativa)
      else if (h > 0.82) to = 'flowers';
      else if (h > 0.78) to = 'rock';
      if (!to) continue;
      // berry_tree/rock são sólidos: só aceita se portais E portas seguem alcançáveis
      if (to === 'berry_tree' || to === 'rock') {
        const trial = new Set(blocked);
        trial.add(k);
        const required = new Set<string>([...portalKeys, ...doors]);
        if (!portalReach(z, trial, required)) continue;
      }
      blocked.add(k);
      zoneChanges.push({ x, y, from: 'grass', to });
    }
  }

  if (zoneChanges.length) {
    zonesTouched++;
    tilesChanged += zoneChanges.length;
    changes.set(zid, zoneChanges);
  }
}

console.log(`zonas decoradas: ${zonesTouched} | tiles: ${tilesChanged} | dry=${DRY}`);
if (DRY) process.exit(0);
if (!changes.size) process.exit(0);

// Aplica no FONTE: regex por zona (só linhas de tiles da zona alvo).
let src = readFileSync(PATH, 'utf8');
const TILE_RE = /'(#[^']*|[-~=#^.,;PSIXB_+Tr oDWf][^']*)'/g;
for (const [zid, list] of changes) {
  const zStart = src.indexOf(`  ${zid}: {`);
  if (zStart < 0) throw new Error(`zona ${zid} não encontrada no fonte`);
  const zEnd = src.indexOf('\n  },\n', zStart);
  const tStart = src.indexOf('tiles: parseTiles([', zStart);
  const tEnd = src.indexOf('])', tStart);
  if (tStart < 0 || tEnd < 0 || tEnd > zEnd) throw new Error(`tiles de ${zid} não encontrados`);
  const slice = src.slice(tStart, tEnd);
  const rows = [...slice.matchAll(/['"]([^'"]*)['"]/g)].map((m) => m[1].split(''));
  const z = WORLD_ZONES[zid];
  if (rows.length !== z.height) throw new Error(`${zid}: linhas=${rows.length} != ${z.height}`);
  let applied = 0;
  for (const c of list) {
    const ch = CHAR_OF[c.to];
    if (!ch || rows[c.y][c.x] === undefined) continue;
    const cur = rows[c.y][c.x];
    const curType = Object.keys(CHAR_OF).find((k) => CHAR_OF[k] === cur);
    if (curType !== c.from && cur !== '.') continue;
    rows[c.y][c.x] = ch;
    applied++;
  }
  const quote = slice.includes(`'`) && !slice.includes(`"`) ? `'` : `"`;
  const newTiles = `tiles: parseTiles([\n${rows.map((r) => `      ${quote}${r.join('')}${quote},`).join('\n')}\n    `;
  src = src.slice(0, tStart) + newTiles + src.slice(tEnd);
  console.log(`${zid}: ${applied}/${list.length} tiles`);
}
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log(`DONE decorations applied: ${zonesTouched} zones, ${tilesChanged} tiles`);
seed = 0;
void rnd;
