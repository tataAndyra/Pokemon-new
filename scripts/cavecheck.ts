/**
 * Valida caves: a partir dos spawns vindos de portais-pai (+ spawns extras
 * hardcoded via args), tudo (portais/NPCs/placas) deve ser alcançável.
 * Uso: npx tsx scripts/cavecheck.ts zona1 zona2 ... (sem args = lote padrão)
 */
import { WORLD_ZONES } from '../src/data/worldMaps.ts';

const zones = Object.values(WORLD_ZONES) as any[];
const WALK = new Set(['grass', 'path', 'portal', 'dark_floor', 'interior_floor', 'sand', 'flowers', 'tall_grass', 'dark_grass', 'rug_exit', 'snow', 'bridge']);
function bfs(z: any, sx: number, sy: number, smashOk = false) {
  const seen = new Set<string>([`${sx},${sy}`]); const q = [[sx, sy]];
  while (q.length) {
    const [x, y] = q.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || ny >= z.tiles.length || nx >= z.tiles[0].length || seen.has(k)) continue;
      const t = z.tiles[ny][nx];
      if (WALK.has(t) || (smashOk && t === 'smash_rock')) { seen.add(k); q.push([nx, ny]); }
    }
  }
  return seen;
}
// Spawns hardcoded fora de portais (App.tsx): entrada de prédio direto em zona própria.
const EXTRA_SPAWNS: Record<string, [number, number][]> = {
  kanto_pokemon_tower_1f: [[6, 8]],
  kanto_power_plant: [[8, 9]],
  johto_sprout_tower_1f: [[6, 9]],
  kanto_silph_co_1f: [[6, 9]],
  kanto_cinnabar_mansion_1f: [[8, 9]],
  johto_rocket_hq: [[8, 11]],
  kanto_rocket_hideout: [[2, 6]],
  kanto_dept_1f: [[8, 9]],
  johto_lighthouse_1f: [[6, 9]],
  hoenn_route124_underwater: [[15, 3]],
  hoenn_route125_underwater: [[15, 3]],
  event_halloween_hollow: [[15, 17]],
  event_easter_island: [[15, 17]],
  event_valentines_garden: [[15, 17]],
  event_summer_beach: [[15, 17]],
};
const ids = process.argv.slice(2).length ? process.argv.slice(2) : [
  'kanto_rock_tunnel', 'johto_dark_cave', 'kanto_diglett_cave', 'johto_slowpoke_well',
  'kanto_mt_moon_b1f', 'kanto_mt_moon_b2f', 'kanto_victory_road', 'johto_mt_mortar',
  'johto_dragons_den', 'hoenn_granite_cave', 'hoenn_fiery_path', 'johto_ice_path',
  'kanto_cerulean_cave_1f', 'kanto_cerulean_cave_2f', 'kanto_cerulean_cave_b1f',
  'johto_whirl_1f', 'johto_whirl_b1f', 'johto_whirl_b2f', 'johto_ruins_of_alph',
  'kanto_seafoam_b1f', 'kanto_seafoam_b2f', 'kanto_seafoam_b3f', 'kanto_seafoam_b4f',
  'hoenn_meteor_falls', 'hoenn_cave_of_origin', 'hoenn_sky_pillar', 'hoenn_sealed_chamber',
  'kanto_pokemon_tower_1f', 'kanto_pokemon_tower_2f', 'kanto_pokemon_tower_3f', 'kanto_pokemon_tower_roof',
  'johto_tin_tower_1f', 'johto_tin_tower_2f', 'johto_tin_tower_3f', 'johto_tin_tower_roof',
  'johto_sprout_tower_1f', 'johto_sprout_tower_2f', 'johto_sprout_tower_3f', 'johto_burned_tower',
  'kanto_dept_1f', 'kanto_dept_2f', 'kanto_dept_3f', 'kanto_dept_4f',
  'johto_lighthouse_1f', 'johto_lighthouse_2f', 'johto_lighthouse_3f', 'johto_lighthouse_top',
  'sinnoh_wayward_cave', 'kalos_connecting_cave', 'alola_verdant_cavern',
  'sinnoh_oreburgh_gate', 'johto_union_cave', 'kalos_glittering_cave',
  'kanto_cinnabar_mansion_1f', 'kanto_cinnabar_mansion_2f', 'kanto_cinnabar_mansion_b1f',
  'kanto_power_plant', 'kanto_rocket_hideout', 'johto_rocket_hq',
  'kanto_silph_co_1f', 'kanto_silph_co_2f', 'kanto_silph_co_3f', 'unova_chargestone',
  'kanto_pokemon_tower_4f', 'kanto_pokemon_tower_5f', 'kanto_pokemon_tower_6f',
  'sinnoh_oreburgh_mine', 'kalos_terminus_cave', 'alola_diglett_tunnel',
  'sevii_four_island', 'sevii_five_island', 'sevii_six_island', 'sevii_seven_island', 'sevii_mt_ember',
  'sinnoh_coronet_interior', 'kalos_victory_road', 'unova_victory_road',
  'alola_vast_poni_canyon', 'alola_lanakila_interior',
  'sinnoh_old_chateau', 'sinnoh_iron_island_interior', 'kalos_frost_cavern', 'alola_resolution_cave',
  'event_christmas_village', 'event_christmas_forest', 'event_christmas_grove', 'event_christmas_aurora',
  'event_halloween_hollow', 'event_easter_island', 'event_valentines_garden', 'event_summer_beach',
];
let fails = 0;
for (const id of ids) {
  const z: any = (WORLD_ZONES as any)[id];
  if (!z) { console.log('FAIL', id, 'zona inexistente'); fails++; continue; }
  const spawns: [number, number][] = [...(EXTRA_SPAWNS[id] || [])];
  for (const pz of zones) for (const p of pz.portals) if (p.targetZoneId === id) spawns.push([p.targetX, p.targetY]);
  const reach = new Set<string>(), reachSmash = new Set<string>();
  for (const [sx, sy] of spawns) { for (const k of bfs(z, sx, sy)) reach.add(k); for (const k of bfs(z, sx, sy, true)) reachSmash.add(k); }
  const problems: string[] = [], soft: string[] = [];
  for (const p of z.portals) {
    if (!reachSmash.has(`${p.x},${p.y}`)) problems.push(`portal (${p.x},${p.y}) inalcançável`);
    else if (!reach.has(`${p.x},${p.y}`)) soft.push(`portal (${p.x},${p.y}) só smash`);
  }
  for (const n of z.npcs) {
    const k = `${n.x},${n.y}`;
    if (!reachSmash.has(k)) problems.push(`npc ${n.id} inalcançável`);
    else if (!reach.has(k)) soft.push(`npc ${n.id} só smash`);
    const t = z.tiles[n.y]?.[n.x];
    if (!WALK.has(t) && t !== 'smash_rock') problems.push(`npc ${n.id} tile ${t}`);
  }
  for (const s of z.signs) if (!reachSmash.has(`${s.x},${s.y}`)) problems.push(`sign ${s.title} inalcançável`);
  console.log(`${problems.length ? 'FAIL' : 'OK  '} ${id} spawns=${spawns.length} ${[...problems, ...soft].join(' | ')}`);
  if (problems.length) fails++;
}
console.log('zones com problema real:', fails);
process.exit(fails ? 1 : 0);
