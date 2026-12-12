import { readFileSync, writeFileSync } from 'fs';

const PATH = 'src/data/worldMaps.ts';
const ROWS: Record<string, string[]> = JSON.parse(readFileSync('scripts/cave_rows.json', 'utf8'));
let src = readFileSync(PATH, 'utf8');
function must(cond: boolean, msg: string) { if (!cond) throw new Error(msg); }
function tilesLiteral(rows: string[]): string {
  return `tiles: parseTiles([\n${rows.map((r) => `      '${r}',`).join('\n')}\n    ]),`;
}
function insertBefore(anchorZone: string, zoneText: string) {
  const i = src.indexOf(`  ${anchorZone}: {`);
  must(i >= 0, `anchor ${anchorZone}`);
  src = src.slice(0, i) + zoneText + '\n' + src.slice(i);
  console.log('inserted before', anchorZone);
}

const FLOORS = [
  {
    id: 'kanto_pokemon_tower_4f', key: 'tower4f', name: 'Torre Fantasma · Pokémon Tower 4F', sub: 'Andar 4',
    sign: `{ x: 4, y: 3, title: 'Pokémon Tower · 4F', text: 'Placas antigas dizem: sem a Silph Scope, os fantasmas desta torre não se deixam ver direito. Os espíritos sobem com raiva...' }`,
    down: `{ x: 1, y: 1, targetZoneId: 'kanto_pokemon_tower_3f', targetX: 30, targetY: 1, label: 'Descer → 3F' }`,
    up: `{ x: 30, y: 1, targetZoneId: 'kanto_pokemon_tower_5f', targetX: 2, targetY: 1, label: 'Subir → 5F' }`,
    channeler: `      { id: 'tower_4f_channeler', name: 'Channeler Yuki', role: 'trainer', x: 10, y: 12, dir: 'down', sightRange: 3, jacketColor: '#6d28d9', hairColor: '#e2e8f0', hairStyle: 'long', jacketStyle: 'kimono', dialogue: ['Os espíritos deste andar guardam as escadas. Mostra devoção e força!'], team: [{ speciesId: 93, level: 25 }, { speciesId: 92, level: 24 }], rewardMoney: 2400 },`,
    keeper: `      { id: 'tower_4f_keeper', name: 'Guardião do 4F', role: 'guide', x: 27, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['Oferendas do 4º andar, guardadas no ramo sudeste. Toma esta Hiper Poção.'], giftItemId: 'hyperpotion' },`,
    pool: [
      { speciesId: 92, minLv: 22, maxLv: 26, weight: 45, terrain: 'grass' },
      { speciesId: 93, minLv: 23, maxLv: 27, weight: 35, terrain: 'grass' },
      { speciesId: 94, minLv: 25, maxLv: 28, weight: 10, terrain: 'grass' },
    ],
  },
  {
    id: 'kanto_pokemon_tower_5f', key: 'tower5f', name: 'Torre Fantasma · Pokémon Tower 5F', sub: 'Andar 5',
    sign: `{ x: 4, y: 3, title: 'Pokémon Tower · 5F', text: 'Cubone choram pelos Marowak que se foram. Os espíritos deste andar protegem as escadas do topo com fúria.' }`,
    down: `{ x: 1, y: 1, targetZoneId: 'kanto_pokemon_tower_4f', targetX: 30, targetY: 1, label: 'Descer → 4F' }`,
    up: `{ x: 30, y: 1, targetZoneId: 'kanto_pokemon_tower_6f', targetX: 2, targetY: 1, label: 'Subir → 6F' }`,
    channeler: `      { id: 'tower_5f_channeler', name: 'Channeler Akiko', role: 'trainer', x: 21, y: 11, dir: 'left', sightRange: 3, jacketColor: '#6d28d9', hairColor: '#cbd5e1', hairStyle: 'long', jacketStyle: 'kimono', dialogue: ['Meu Haunter guarda este andar há anos. Ele não dorme...'], team: [{ speciesId: 93, level: 26 }, { speciesId: 104, level: 27 }], rewardMoney: 2600 },`,
    keeper: `      { id: 'tower_5f_keeper', name: 'Guardiã do 5F', role: 'guide', x: 3, y: 14, dir: 'right', jacketColor: '#57534e', hairColor: '#e7e5e4', hairStyle: 'long', dialogue: ['Oferendas do 5º andar, no canto sudoeste. Toma este Full Restore e que os espíritos te poupem.'], giftItemId: 'fullrestore' },`,
    pool: [
      { speciesId: 93, minLv: 24, maxLv: 27, weight: 40, terrain: 'grass' },
      { speciesId: 92, minLv: 23, maxLv: 26, weight: 35, terrain: 'grass' },
      { speciesId: 104, minLv: 25, maxLv: 28, weight: 15, terrain: 'grass' },
    ],
  },
  {
    id: 'kanto_pokemon_tower_6f', key: 'tower6f', name: 'Torre Fantasma · Pokémon Tower 6F', sub: 'Andar 6',
    sign: `{ x: 4, y: 3, title: 'Pokémon Tower · 6F', text: 'O penúltimo andar. O silêncio aqui é absoluto — o Sr. Fuji reza logo acima, no terraço.' }`,
    down: `{ x: 1, y: 1, targetZoneId: 'kanto_pokemon_tower_5f', targetX: 30, targetY: 1, label: 'Descer → 5F' }`,
    up: `{ x: 30, y: 1, targetZoneId: 'kanto_pokemon_tower_roof', targetX: 7, targetY: 17, label: 'Subir → Topo' }`,
    channeler: `      { id: 'tower_6f_channeler', name: 'Channeler Sora', role: 'trainer', x: 10, y: 12, dir: 'down', sightRange: 3, jacketColor: '#6d28d9', hairColor: '#0f172a', hairStyle: 'long', jacketStyle: 'kimono', dialogue: ['Sou a última guardiã antes do topo. Mostra-me que és digno!'], team: [{ speciesId: 94, level: 27 }, { speciesId: 104, level: 28 }], rewardMoney: 2800 },`,
    keeper: `      { id: 'tower_6f_keeper', name: 'Guarda do 6F', role: 'guide', x: 27, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['As últimas oferendas antes do terraço ficam no ramo sudeste. Toma esta Hiper Poção.'], giftItemId: 'hyperpotion' },`,
    pool: [
      { speciesId: 93, minLv: 25, maxLv: 28, weight: 40, terrain: 'grass' },
      { speciesId: 94, minLv: 26, maxLv: 29, weight: 20, terrain: 'grass' },
      { speciesId: 104, minLv: 26, maxLv: 29, weight: 20, terrain: 'grass' },
    ],
  },
];

for (const f of FLOORS) {
  const rows = ROWS[f.key];
  must(Array.isArray(rows) && rows.length === 20 && rows.every((r) => r.length === 32), `${f.id} rows`);
  const zoneText = `  ${f.id}: {
    id: '${f.id}',
    name: '${f.name}',
    subtitle: 'Torre Pokémon de Lavender · ${f.sub}',
    region: 'kanto',
    width: 32,
    height: 20,
    requiredBadges: 2,
    palette: { ...KANTO_CAVE_PALETTE, ambient: 'mist' },
    ${tilesLiteral(rows)}
    buildings: [],
    signs: [${f.sign}],
    portals: [
      ${f.down},
      ${f.up},
    ],
    npcs: [
${f.channeler}
${f.keeper}
    ],
    wildPool: [
${f.pool.map((w) => `      { speciesId: ${w.speciesId}, minLv: ${w.minLv}, maxLv: ${w.maxLv}, weight: ${w.weight}, terrain: 'grass' },`).join('\n')}
    ],
    isInterior: true,
    parentZoneId: 'kanto_lavender',
  } as WorldMapZone,
`;
  insertBefore('kanto_pokemon_tower_1f', zoneText);
}

// Recabeia a cadeia: 3F (sobe) -> 4F ... 6F (sobe) -> Topo; Topo (desce) -> 6F
must(src.includes("{ x: 30, y: 1, targetZoneId: 'kanto_pokemon_tower_roof', targetX: 7, targetY: 17, label: 'Subir → Topo' }"), '3F up portal');
src = src.replace("{ x: 30, y: 1, targetZoneId: 'kanto_pokemon_tower_roof', targetX: 7, targetY: 17, label: 'Subir → Topo' }", "{ x: 30, y: 1, targetZoneId: 'kanto_pokemon_tower_4f', targetX: 2, targetY: 1, label: 'Subir → 4F' }");
must(src.includes("{ x: 6, y: 18, targetZoneId: 'kanto_pokemon_tower_3f', targetX: 30, targetY: 1, label: 'Descer → 3F' }"), 'roof down portal');
src = src.replace("{ x: 6, y: 18, targetZoneId: 'kanto_pokemon_tower_3f', targetX: 30, targetY: 1, label: 'Descer → 3F' }", "{ x: 6, y: 18, targetZoneId: 'kanto_pokemon_tower_6f', targetX: 30, targetY: 1, label: 'Descer → 6F' }");
console.log('chain rewired 3F->4F->5F->6F->Roof');

src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE');
