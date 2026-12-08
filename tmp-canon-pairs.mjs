import { WORLD_ZONES } from './src/data/worldMaps.ts';

const edges = new Map();
for (const [zid, z] of Object.entries(WORLD_ZONES)) {
  if (!edges.has(zid)) edges.set(zid, new Set());
  for (const p of z.portals || []) edges.get(zid).add(p.targetZoneId);
}
const has = (a, b) => edges.get(a)?.has(b);

const kanPairs = [
  ['kanto_pallet','kanto_route1'],['kanto_route1','kanto_viridian'],['kanto_viridian','kanto_viridian_forest'],
  ['kanto_viridian_forest','kanto_pewter'],['kanto_pewter','kanto_route3'],['kanto_route3','kanto_mt_moon'],
  ['kanto_mt_moon','kanto_route4'],['kanto_route4','kanto_cerulean'],['kanto_cerulean','kanto_nugget_cape'],
  ['kanto_cerulean','kanto_route5'],['kanto_cerulean','kanto_rock_tunnel'],['kanto_rock_tunnel','kanto_lavender'],
  ['kanto_route5','kanto_saffron'],['kanto_saffron','kanto_route6'],['kanto_route6','kanto_vermilion'],
  ['kanto_vermilion','kanto_route11'],['kanto_saffron','kanto_route7'],['kanto_route7','kanto_celadon'],
  ['kanto_celadon','kanto_cycling_road'],['kanto_cycling_road','kanto_fuchsia'],['kanto_fuchsia','kanto_seafoam'],
  ['kanto_seafoam','kanto_cinnabar'],['kanto_cinnabar','kanto_route21'],['kanto_route21','kanto_pallet'],
  ['kanto_celadon','kanto_route8'],['kanto_route8','kanto_lavender'],['kanto_lavender','kanto_route12_15'],
  ['kanto_route12_15','kanto_fuchsia'],['kanto_viridian','kanto_route22_victory'],['kanto_route22_victory','kanto_indigo'],
  ['kanto_route11','kanto_diglett_cave'],['kanto_diglett_cave','kanto_pewter'],['kanto_fuchsia','kanto_safari_zone'],
  ['kanto_lavender','kanto_pokemon_tower_1f'],['kanto_saffron','kanto_silph_co_1f'],['kanto_cerulean','kanto_cerulean_cave_1f'],
  ['kanto_vermilion','kanto_saffron'],
];
const johPairs = [
  ['johto_route29','johto_violet'],['johto_violet','johto_ilex'],['johto_ilex','johto_goldenrod'],
  ['johto_goldenrod','johto_olivine'],['johto_olivine','johto_silver'],['johto_goldenrod','johto_mahogany'],
  ['johto_mahogany','johto_blackthorn'],['johto_blackthorn','johto_silver'],['johto_goldenrod','johto_tin_tower_1f'],
  ['johto_violet','johto_sprout_tower_1f'],['johto_goldenrod','johto_burned_tower'],
];

function check(pairs, label) {
  console.log('==', label);
  for (const [a, b] of pairs) {
    const ab = has(a, b), ba = has(b, a);
    if (!ab || !ba) console.log(`  FALTA ${a} <-> ${b}  (ida=${ab?'ok':'X'} volta=${ba?'ok':'X'})`);
  }
}
check(kanPairs, 'KANTO pares cânone');
check(johPairs, 'JOHTO pares cânone (zonas fundidas atuais)');

for (const reg of ['johto_','kanto_']) {
  console.log('\n== portais', reg);
  for (const [zid, z] of Object.entries(WORLD_ZONES)) {
    if (!zid.startsWith(reg) || z.isInterior) continue;
    const outs = [...new Set((z.portals||[]).map(p=>p.targetZoneId))];
    console.log(' ', zid, '->', outs.join(', '));
  }
}
