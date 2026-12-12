import { readFileSync, writeFileSync } from 'fs';

const PATH = 'src/data/worldMaps.ts';
const ROWS: Record<string, string[]> = JSON.parse(readFileSync('scripts/cave_rows.json', 'utf8'));
let src = readFileSync(PATH, 'utf8');
function must(cond: boolean, msg: string) { if (!cond) throw new Error(msg); }
function zoneBlock(id: string) {
  const start = src.indexOf(`  ${id}: {`);
  must(start >= 0, `zone start ${id}`);
  const endMarker = src.indexOf('\n  } as WorldMapZone,', start);
  const endAlt = src.indexOf('\n  },\n', start);
  const end = endMarker > 0 ? endMarker : endAlt;
  must(end > start, `zone end ${id}`);
  return { start, end, text: src.slice(start, end) };
}
interface Spec {
  id: string; rowKey: string; portals: string; signs?: string;
  npcMoves?: [string, number, number][]; extraNpcs?: string;
}
const SPECS: Spec[] = [
  {
    id: 'kanto_pokemon_tower_1f', rowKey: 'tower1',
    portals: `    portals: [
      { x: 5, y: 19, targetZoneId: 'kanto_lavender', targetX: 15, targetY: 5, label: 'Sair → Lavender Town' },
      { x: 6, y: 19, targetZoneId: 'kanto_lavender', targetX: 16, targetY: 5, label: 'Sair → Lavender Town' },
      { x: 30, y: 1, targetZoneId: 'kanto_pokemon_tower_2f', targetX: 1, targetY: 1, label: 'Subir → 2F' },
    ],`,
    npcMoves: [['tower_1f_acolyte', 6, 9]],
    extraNpcs: `      { id: 'tower_1f_channeler', name: 'Channeler Renan', role: 'trainer', x: 19, y: 2, dir: 'down', sightRange: 3, jacketColor: '#6d28d9', hairColor: '#0f172a', hairStyle: 'long', jacketStyle: 'kimono', dialogue: ['Os espíritos do topo observam quem sobe. Eu observo quem desce... vamos batalhar!'], team: [{ speciesId: 92, level: 20 }, { speciesId: 93, level: 22 }], rewardMoney: 2100 },
      { id: 'tower_1f_keeper', name: 'Guardiã da Torre', role: 'guide', x: 3, y: 14, dir: 'right', jacketColor: '#57534e', hairColor: '#e7e5e4', hairStyle: 'long', dialogue: ['Guardo oferendas neste canto sudoeste. Toma esta Super Poção e sobe com calma.'], giftItemId: 'superpotion' },`,
  },
  {
    id: 'kanto_pokemon_tower_2f', rowKey: 'tower2',
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'kanto_pokemon_tower_1f', targetX: 30, targetY: 1, label: 'Descer → 1F' },
      { x: 30, y: 1, targetZoneId: 'kanto_pokemon_tower_3f', targetX: 1, targetY: 1, label: 'Subir → 3F' },
    ],`,
    signs: `    signs: [{ x: 4, y: 3, title: 'Pokémon Tower · 2F', text: 'Vultos de Gastly deslizam pelas paredes. A escada para o 3F fica na sala nordeste.' }],`,
    npcMoves: [['tower_channeler', 10, 12]],
    extraNpcs: `      { id: 'tower_2f_keeper', name: 'Guardião do 2F', role: 'guide', x: 27, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['Os exorcistas escondem suprimentos no ramo sudeste. Toma esta Super Poção.'], giftItemId: 'superpotion' },`,
  },
  {
    id: 'kanto_pokemon_tower_3f', rowKey: 'tower3',
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'kanto_pokemon_tower_2f', targetX: 30, targetY: 1, label: 'Descer → 2F' },
      { x: 30, y: 1, targetZoneId: 'kanto_pokemon_tower_roof', targetX: 7, targetY: 17, label: 'Subir → Topo' },
    ],`,
    signs: `    signs: [{ x: 4, y: 3, title: 'Pokémon Tower · 3F', text: 'Quase no topo. Os espíritos ficam mais agitados aqui em cima — o Sr. Fuji reza no terraço.' }],`,
    npcMoves: [['tower_3f_channeler', 21, 11]],
    extraNpcs: `      { id: 'tower_3f_keeper', name: 'Guardiã do 3F', role: 'guide', x: 3, y: 14, dir: 'right', jacketColor: '#57534e', hairColor: '#e2e8f0', hairStyle: 'long', dialogue: ['Uma Hiper Poção para quem chega tão perto do topo. Sobe com respeito.'], giftItemId: 'hyperpotion' },`,
  },
  {
    id: 'kanto_pokemon_tower_roof', rowKey: 'towerRoof',
    portals: `    portals: [
      { x: 6, y: 18, targetZoneId: 'kanto_pokemon_tower_3f', targetX: 30, targetY: 1, label: 'Descer → 3F' },
      { x: 5, y: 18, targetZoneId: 'kanto_lavender', targetX: 15, targetY: 5, label: 'Sair → Lavender Town' },
    ],`,
    signs: `    signs: [{ x: 13, y: 4, title: 'Pokémon Tower · Topo', text: 'O topo é sereno. Um altar... espíritos que partiram encontram descanso aqui.' }],`,
    npcMoves: [['tower_roof_fuji', 17, 2]],
    extraNpcs: `      { id: 'tower_roof_keeper', name: 'Ajudante do Fuji', role: 'guide', x: 3, y: 8, dir: 'right', jacketColor: '#57534e', hairColor: '#e7e5e4', dialogue: ['O Sr. Fuji guarda oferendas no ramo oeste. Toma esta Super Poção em nome dos espíritos.'], giftItemId: 'superpotion' },`,
  },
];

for (const spec of SPECS) {
  const rows = ROWS[spec.rowKey];
  must(Array.isArray(rows), `rows missing ${spec.rowKey}`);
  must(rows.length === 20 && rows.every((r) => r.length === 32), `${spec.id} rows shape`);
  const { start, end, text } = zoneBlock(spec.id);
  let t = text;
  must(/width: \d+,\s*\n?\s*height: \d+,?/.test(t), `${spec.id} size`);
  t = t.replace(/width: \d+,\s*\n?\s*height: \d+,?/, 'width: 32, height: 20,');
  const tilesNew = `tiles: parseTiles([\n${rows.map((r) => `      '${r}',`).join('\n')}\n    ]),`;
  must(/tiles: parseTiles\(\[/.test(t), `${spec.id} tiles`);
  t = t.replace(/tiles: parseTiles\(\[[\s\S]*?\]\)/, tilesNew);
  const pIdx = t.indexOf('portals: [');
  const pEnd = t.indexOf('\n    ],', pIdx);
  must(pIdx >= 0 && pEnd > pIdx, `${spec.id} portals`);
  t = t.slice(0, pIdx) + spec.portals + t.slice(pEnd + '\n    ],'.length);
  if (spec.signs) {
    const sIdx = t.indexOf('signs: [');
    must(sIdx >= 0, `${spec.id} signs`);
    const nl = t.indexOf('\n', sIdx);
    const line = t.slice(sIdx, nl);
    if (line.trim().endsWith('],') || line.trim() === 'signs: [],') {
      t = t.slice(0, sIdx) + spec.signs + t.slice(nl);
    } else {
      const sEnd = t.indexOf('\n    ],', sIdx);
      must(sEnd > sIdx, `${spec.id} signs end`);
      t = t.slice(0, sIdx) + spec.signs + t.slice(sEnd + '\n    ],'.length);
    }
  }
  for (const [npcId, nx, ny] of spec.npcMoves || []) {
    const i = t.indexOf(`id: '${npcId}'`);
    must(i >= 0, `${spec.id} npc ${npcId}`);
    const seg = t.slice(i, i + 500);
    must(/x: \d+, y: \d+/.test(seg), `${spec.id} npc ${npcId} coords`);
    t = t.slice(0, i) + seg.replace(/x: \d+, y: \d+/, `x: ${nx}, y: ${ny}`) + t.slice(i + 500);
  }
  if (spec.extraNpcs) {
    const wp = t.indexOf('wildPool:');
    const closeIdx = t.lastIndexOf('\n    ],', wp);
    must(closeIdx > 0, `${spec.id} extra npcs`);
    t = t.slice(0, closeIdx) + '\n' + spec.extraNpcs + t.slice(closeIdx);
  }
  src = src.slice(0, start) + t + src.slice(end);
  console.log('applied', spec.id);
}
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE');
