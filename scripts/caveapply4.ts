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
  id: string; rowKey: string; w: number; h: number; portals: string; signs?: string;
  npcMoves?: [string, number, number][]; extraNpcs?: string;
}
const SPECS: Spec[] = [
  {
    id: 'johto_tin_tower_1f', rowKey: 'tin1', w: 32, h: 20,
    portals: `    portals: [
      { x: 5, y: 19, targetZoneId: 'johto_goldenrod', targetX: 22, targetY: 12, label: 'Sair → Goldenrod City' },
      { x: 6, y: 19, targetZoneId: 'johto_goldenrod', targetX: 22, targetY: 12, label: 'Sair → Goldenrod City' },
      { x: 30, y: 1, targetZoneId: 'johto_tin_tower_2f', targetX: 1, targetY: 1, label: 'Subir → 2F' },
    ],`,
    signs: `    signs: [{ x: 6, y: 10, title: 'Tin Tower · 1F', text: 'Torre Fantasma de Ecruteak. Os sábios sobem em espiral até o topo, onde Ho-Oh desce do céu em lendas antigas.' }],`,
    npcMoves: [['tin_sage_1f', 10, 12]],
    extraNpcs: `      { id: 'tin_1f_channeler', name: 'Channeler Yoriko', role: 'trainer', x: 19, y: 2, dir: 'down', sightRange: 3, jacketColor: '#6d28d9', hairColor: '#0f172a', hairStyle: 'long', jacketStyle: 'kimono', dialogue: ['Ho-Oh observa do topo... mas primeiro você passa por mim!'], team: [{ speciesId: 92, level: 25 }, { speciesId: 93, level: 26 }], rewardMoney: 2600 },
      { id: 'tin_1f_keeper', name: 'Guardião da Torre', role: 'guide', x: 3, y: 14, dir: 'right', jacketColor: '#57534e', hairColor: '#e7e5e4', dialogue: ['Os sábios guardam oferendas no ramo sudoeste. Toma esta Super Poção e sobe com respeito.'], giftItemId: 'superpotion' },`,
  },
  {
    id: 'johto_tin_tower_2f', rowKey: 'tin2', w: 32, h: 20,
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'johto_tin_tower_1f', targetX: 30, targetY: 1, label: 'Descer → 1F' },
      { x: 30, y: 1, targetZoneId: 'johto_tin_tower_3f', targetX: 1, targetY: 1, label: 'Subir → 3F' },
    ],`,
    signs: `    signs: [{ x: 4, y: 3, title: 'Tin Tower · 2F', text: 'Gastly espiam pelas vigas. A escada para o 3F fica na sala nordeste.' }],`,
    npcMoves: [['tin_channeler', 10, 12]],
    extraNpcs: `      { id: 'tin_2f_keeper', name: 'Guardião do 2F', role: 'guide', x: 27, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['Suprimentos dos sábios, guardados no ramo sudeste. Toma esta Hiper Poção.'], giftItemId: 'hyperpotion' },`,
  },
  {
    id: 'johto_tin_tower_3f', rowKey: 'tin3', w: 32, h: 20,
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'johto_tin_tower_2f', targetX: 30, targetY: 1, label: 'Descer → 2F' },
      { x: 30, y: 1, targetZoneId: 'johto_tin_tower_roof', targetX: 7, targetY: 17, label: 'Subir → Topo' },
    ],`,
    npcMoves: [['suicune_boss', 21, 11]],
    extraNpcs: `      { id: 'tin_3f_keeper', name: 'Guardiã do 3F', role: 'guide', x: 3, y: 14, dir: 'right', jacketColor: '#57534e', hairColor: '#e2e8f0', hairStyle: 'long', dialogue: ['Suicune corre nestes andares quando o sino toca... Toma este Full Restore antes do topo.'], giftItemId: 'fullrestore' },`,
  },
  {
    id: 'johto_tin_tower_roof', rowKey: 'tinRoof', w: 32, h: 20,
    portals: `    portals: [
      { x: 6, y: 18, targetZoneId: 'johto_tin_tower_3f', targetX: 30, targetY: 1, label: 'Descer → 3F' },
      { x: 5, y: 18, targetZoneId: 'johto_goldenrod', targetX: 22, targetY: 12, label: 'Sair → Goldenrod City' },
    ],`,
    signs: `    signs: [{ x: 13, y: 4, title: 'Tin Tower · Topo', text: 'O sino da torre toca para o céu. Dizem que Ho-Oh desce aqui quando o mundo precisa de esperança.' }],`,
    npcMoves: [['hooh_boss', 17, 2]],
    extraNpcs: `      { id: 'tin_roof_keeper', name: 'Guardião do Topo', role: 'guide', x: 3, y: 8, dir: 'right', jacketColor: '#57534e', hairColor: '#e7e5e4', dialogue: ['Oferendas do topo, guardadas a oeste. Toma esta Hiper Poção antes do altar.'], giftItemId: 'hyperpotion' },`,
  },
  {
    id: 'johto_sprout_tower_1f', rowKey: 'sprout1', w: 32, h: 20,
    portals: `    portals: [
      { x: 5, y: 19, targetZoneId: 'johto_violet', targetX: 15, targetY: 8, label: 'Sair → Violet City' },
      { x: 6, y: 19, targetZoneId: 'johto_violet', targetX: 15, targetY: 8, label: 'Sair → Violet City' },
      { x: 30, y: 1, targetZoneId: 'johto_sprout_tower_2f', targetX: 2, targetY: 1, label: 'Subir → 2F' },
    ],`,
    signs: `    signs: [{ x: 6, y: 10, title: 'Torre Sprout · 1F', text: 'Os monges de Violet meditam em espiral até o topo. O Ancião Li guarda o último andar — e o HM05 Flash.' }],`,
    npcMoves: [['sprout_monk_1', 10, 12]],
    extraNpcs: `      { id: 'sprout_1f_keeper', name: 'Monge Jardineiro', role: 'guide', x: 3, y: 14, dir: 'right', jacketColor: '#57534e', hairColor: '#078855', dialogue: ['Cultivo brotos neste canto sudoeste e guardo uma Super Poção para visitantes. Toma!'], giftItemId: 'superpotion' },`,
  },
  {
    id: 'johto_sprout_tower_2f', rowKey: 'sprout2', w: 32, h: 20,
    portals: `    portals: [
      { x: 2, y: 1, targetZoneId: 'johto_sprout_tower_1f', targetX: 30, targetY: 1, label: 'Descer → 1F' },
      { x: 30, y: 1, targetZoneId: 'johto_sprout_tower_3f', targetX: 2, targetY: 1, label: 'Subir → 3F' },
    ],`,
    signs: `    signs: [{ x: 5, y: 3, title: 'Torre Sprout · 2F', text: 'Bellsprout inclinam-se como monges em oração. Siga ao nordeste.' }],`,
    npcMoves: [['sprout_monk_2', 10, 12]],
    extraNpcs: `      { id: 'sprout_2f_keeper', name: 'Monge Cozinheiro', role: 'guide', x: 27, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#78350f', dialogue: ['Preparo chás no ramo sudeste... Toma esta Super Poção com os meus cumprimentos.'], giftItemId: 'superpotion' },`,
  },
  {
    id: 'johto_sprout_tower_3f', rowKey: 'sprout3', w: 32, h: 20,
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'johto_sprout_tower_2f', targetX: 30, targetY: 1, label: 'Descer → 2F' },
      { x: 15, y: 19, targetZoneId: 'johto_violet', targetX: 15, targetY: 8, label: 'Sair → Violet City' },
      { x: 16, y: 19, targetZoneId: 'johto_violet', targetX: 15, targetY: 8, label: 'Sair → Violet City' },
    ],`,
    signs: `    signs: [{ x: 4, y: 3, title: 'Torre Sprout · 3F', text: 'O Ancião Li medita no altar leste. Derrote-o para receber o HM05 Flash — e a saída sul volta a Violet.' }],`,
    npcMoves: [['sprout_elder', 26, 12]],
    extraNpcs: `      { id: 'sprout_3f_keeper', name: 'Guardião do Altar', role: 'guide', x: 3, y: 14, dir: 'right', jacketColor: '#57534e', hairColor: '#e7e5e4', dialogue: ['Oferendas ao Ancião, guardadas aqui no meio-oeste. Toma esta Hiper Poção.'], giftItemId: 'hyperpotion' },`,
  },
  {
    id: 'johto_burned_tower', rowKey: 'burned', w: 32, h: 20,
    portals: `    portals: [
      { x: 5, y: 19, targetZoneId: 'johto_goldenrod', targetX: 28, targetY: 3, label: 'Sair → Goldenrod City' },
      { x: 6, y: 19, targetZoneId: 'johto_goldenrod', targetX: 28, targetY: 3, label: 'Sair → Goldenrod City' },
    ],`,
    signs: `    signs: [{ x: 6, y: 12, title: 'Torre Queimada', text: 'As chamas de séculos atrás ainda cheiram nestas pedras. Três altares ao norte guardam os lendários que fugiram do incêndio.' }],`,
    npcMoves: [['burned_sage', 10, 10], ['raikou_boss', 16, 2], ['entei_boss', 28, 2]],
    extraNpcs: `      { id: 'suicune_boss', name: 'Altar do Norte', role: 'trainer', x: 22, y: 2, dir: 'down', jacketColor: '#0ea5e9', hairColor: '#e0f2fe', hairStyle: 'long', jacketStyle: 'kimono', dialogue: ['Um rugido suave vem do altar central...', 'Suicune Nv.100 aguarda quem tem TODAS as insígnias e um Pokémon Nv.100.'], team: [{ speciesId: 245, level: 100 }], rewardMoney: 25000, rewardGems: 250 },
      { id: 'burned_keeper', name: 'Guardião das Cinzas', role: 'guide', x: 3, y: 13, dir: 'right', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['Guardo oferendas no ramo oeste, longe das chamas antigas. Toma esta Super Poção.'], giftItemId: 'superpotion' },`,
  },
];

for (const spec of SPECS) {
  const rows = ROWS[spec.rowKey];
  must(Array.isArray(rows), `rows missing ${spec.rowKey}`);
  must(rows.length === spec.h && rows.every((r) => r.length === spec.w), `${spec.id} rows shape`);
  const { start, end, text } = zoneBlock(spec.id);
  let t = text;
  must(/width: \d+,\s*\n?\s*height: \d+,?/.test(t), `${spec.id} size`);
  t = t.replace(/width: \d+,\s*\n?\s*height: \d+,?/, `width: ${spec.w}, height: ${spec.h},`);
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
  t = t.split("terrain: 'water'").join("terrain: 'grass'");
  src = src.slice(0, start) + t + src.slice(end);
  console.log('applied', spec.id);
}

const PARENTS: [string, string][] = [
  ["{ x: 28, y: 2, targetZoneId: 'johto_burned_tower', targetX: 5, targetY: 8,", "{ x: 28, y: 2, targetZoneId: 'johto_burned_tower', targetX: 6, targetY: 17,"],
];
for (const [oldS, newS] of PARENTS) {
  must(src.includes(oldS), `parent missing: ${oldS.slice(0, 60)}`);
  src = src.replace(oldS, newS);
  console.log('parent remapped', newS.slice(0, 46));
}
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE');
