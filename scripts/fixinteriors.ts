import { readFileSync, writeFileSync } from 'fs';
import { WORLD_ZONES } from '../src/data/worldMaps.ts';

const PATH = 'src/data/worldMaps.ts';
const ZONES = [
  'kanto_silph_co_1f', 'kanto_silph_co_2f', 'kanto_silph_co_3f',
  'kanto_dept_1f', 'kanto_dept_2f', 'kanto_dept_3f', 'kanto_dept_4f',
  'johto_lighthouse_1f', 'johto_lighthouse_2f', 'johto_lighthouse_3f', 'johto_lighthouse_top',
  'johto_sprout_tower_1f', 'johto_sprout_tower_2f', 'johto_sprout_tower_3f',
  'kanto_pokemon_tower_1f', 'kanto_pokemon_tower_2f', 'kanto_pokemon_tower_3f',
  'kanto_pokemon_tower_4f', 'kanto_pokemon_tower_5f', 'kanto_pokemon_tower_6f', 'kanto_pokemon_tower_roof',
  'johto_tin_tower_1f', 'johto_tin_tower_2f', 'johto_tin_tower_3f', 'johto_tin_tower_roof',
  'johto_burned_tower',
  'kanto_power_plant', 'kanto_rocket_hideout', 'johto_rocket_hq',
  'sinnoh_old_chateau',
];
const EXTRA_SPAWNS: Record<string, [number, number][]> = {
  kanto_silph_co_1f: [[6, 9]],
  kanto_dept_1f: [[8, 9]],
  johto_sprout_tower_1f: [[6, 9]],
  kanto_pokemon_tower_1f: [[6, 8]],
  johto_lighthouse_1f: [[6, 9]],
  kanto_power_plant: [[8, 9]],
  johto_rocket_hq: [[8, 11]],
  kanto_rocket_hideout: [[2, 6]],
};
// Exterior -> interior: sólidos continuam sólidos (parede/mesa/balcão), andáveis viram piso/caminho
const CHAR_MAP: Record<string, string> = {
  '.': '.', '#': '#', '=': '=', P: 'P', R: 'R', C: 'C', T: 'T', '+': '+',
  '^': 'T', '*': 'C', '~': 'T', o: 'T', B: 'T', r: '.', W: '.', X: '#',
  S: '.', ',': '=', ';': '=', _: '=', f: '.', I: '.',
};
const ENUM_TO_CHAR: Record<string, string> = {
  grass: '.', tall_grass: ',', dark_grass: ';', path: '=', water: '~', tree: '#', rock: '^', ore: '*',
  portal: 'P', sand: 'S', snow: 'I', bridge: '_', flowers: 'f', berry_tree: 'B', heal_pad: '+',
  badge_gate: 'X', cut_tree: 'T', smash_rock: 'r', boulder: 'o', dark_floor: 'D', waterfall: 'W',
  interior_wall: '#', interior_floor: '.', counter: 'C', table: 'T', rug_exit: 'R',
};
const WALK = new Set(['.', '=', 'P', 'R']);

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
let converted = 0;
let skipped = 0;
for (const zoneId of ZONES) {
  const zone: any = (WORLD_ZONES as any)[zoneId];
  if (!zone) { console.log('missing', zoneId); skipped++; continue; }
  const [zs, ze] = zoneRange(zoneId);
  const block = src.slice(zs, ze);
  if (block.includes('parseInteriorTiles')) { console.log('skip-ja-interior', zoneId); skipped++; continue; }
  if (!block.includes('parseTiles([')) { console.log('skip-sem-parseTiles', zoneId); skipped++; continue; }
  const Wd = zone.tiles[0].length;
  const H = zone.tiles.length;
  const grid: string[][] = zone.tiles.map((row: string[]) =>
    row.map((t: string) => CHAR_MAP[ENUM_TO_CHAR[t] ?? '.'] ?? '.')
  );
  // Validação BFS nos tiles convertidos
  const spawns: [number, number][] = [...(EXTRA_SPAWNS[zoneId] ?? [])];
  for (const pz of allZones) for (const p of pz.portals ?? []) if (p.targetZoneId === zoneId) spawns.push([p.targetX, p.targetY]);
  const seen = new Set<string>();
  const q: [number, number][] = [];
  let spawnOk = spawns.length > 0;
  for (const [sx, sy] of spawns) {
    if (!WALK.has(grid[sy]?.[sx])) { spawnOk = false; break; }
    seen.add(`${sx},${sy}`); q.push([sx, sy]);
  }
  while (q.length) {
    const [x, y] = q.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= Wd || ny >= H || seen.has(k) || !WALK.has(grid[ny][nx])) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  const unreachable: string[] = [];
  if (spawnOk) {
    for (const p of zone.portals ?? []) if (!seen.has(`${p.x},${p.y}`)) unreachable.push(`portal(${p.x},${p.y})`);
    for (const n of zone.npcs ?? []) if (!seen.has(`${n.x},${n.y}`)) unreachable.push(`npc ${n.id}`);
    for (const s of zone.signs ?? []) if (!seen.has(`${s.x},${s.y}`)) unreachable.push(`sign ${s.title}`);
  }
  if (!spawnOk || unreachable.length) {
    console.log('SKIP-bfs', zoneId, spawnOk ? unreachable.join(' | ') : 'spawn invalido');
    skipped++;
    continue;
  }
  const rows = grid.map((r) => r.join(''));
  const lit = `tiles: parseInteriorTiles([\n${rows.map((r) => `      '${r}',`).join('\n')}\n    ], ${Wd}),`;
  const newBlock = block.replace(/tiles: parseTiles\(\[[\s\S]*?\]\s*\),?/, lit);
  if (newBlock === block) { console.log('SKIP-replace-fail', zoneId); skipped++; continue; }
  src = src.slice(0, zs) + newBlock + src.slice(ze);
  converted++;
  console.log('converted', zoneId);
}
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log(`DONE converted=${converted} skipped=${skipped}`);
