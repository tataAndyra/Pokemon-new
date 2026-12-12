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
  npcMoves?: [string, number, number][]; giftNpc?: string;
}
const SPECS: Spec[] = [
  {
    id: 'kanto_seafoam_b1f', rowKey: 'seafoam_b1', w: 32, h: 20,
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'kanto_seafoam', targetX: 14, targetY: 17, label: 'Subir → Ilhas Seafoam' },
      { x: 14, y: 1, targetZoneId: 'kanto_seafoam', targetX: 16, targetY: 17, label: 'Subir → Ilhas Seafoam' },
      { x: 1, y: 18, targetZoneId: 'kanto_seafoam_b2f', targetX: 1, targetY: 1, label: 'Descer → B2F' },
      { x: 30, y: 18, targetZoneId: 'kanto_seafoam_b2f', targetX: 14, targetY: 1, label: 'Descer → B2F' },
    ],`,
    signs: `    signs: [{ x: 2, y: 9, title: 'Ilhas Seafoam · B1F', text: 'Gelo por todos os lados... A gruta desce até o B4F. Se ouvir um canto distante lá embaixo, é Articuno.' }],`,
    npcMoves: [['seafoam_b1_lucia', 6, 10], ['seafoam_b1_guide', 4, 2]],
    giftNpc: `      { id: 'seafoam_b1_keeper', name: 'Vigia do Gelo', role: 'guide', x: 27, y: 9, dir: 'left', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['Este ramo leste guarda suprimentos dos pescadores de gelo. Toma esta Hiper Poção antes de descer mais.'], giftItemId: 'hyperpotion' },`,
  },
  {
    id: 'kanto_seafoam_b2f', rowKey: 'seafoam_b2', w: 32, h: 20,
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'kanto_seafoam_b1f', targetX: 1, targetY: 18, label: 'Subir → B1F' },
      { x: 14, y: 1, targetZoneId: 'kanto_seafoam_b1f', targetX: 30, targetY: 18, label: 'Subir → B1F' },
      { x: 1, y: 18, targetZoneId: 'kanto_seafoam_b3f', targetX: 1, targetY: 1, label: 'Descer → B3F' },
      { x: 30, y: 18, targetZoneId: 'kanto_seafoam_b3f', targetX: 14, targetY: 1, label: 'Descer → B3F' },
    ],`,
    npcMoves: [['seafoam_b2_ralf', 6, 10]],
    giftNpc: `      { id: 'seafoam_b2_keeper', name: 'Pescador do Gelo', role: 'guide', x: 21, y: 14, dir: 'left', jacketColor: '#57534e', hairColor: '#78350f', dialogue: ['Pesco Seel nestas galerias há anos. Toma esta Super Poção, companheiro de gelo.'], giftItemId: 'superpotion' },`,
  },
  {
    id: 'kanto_seafoam_b3f', rowKey: 'seafoam_b3', w: 32, h: 20,
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'kanto_seafoam_b2f', targetX: 1, targetY: 18, label: 'Subir → B2F' },
      { x: 14, y: 1, targetZoneId: 'kanto_seafoam_b2f', targetX: 30, targetY: 18, label: 'Subir → B2F' },
      { x: 1, y: 18, targetZoneId: 'kanto_seafoam_b4f', targetX: 1, targetY: 1, label: 'Descer → B4F · Altar de Articuno' },
      { x: 30, y: 18, targetZoneId: 'kanto_seafoam_b4f', targetX: 14, targetY: 1, label: 'Descer → B4F · Altar de Articuno' },
    ],`,
    npcMoves: [['seafoam_b3_ingrid', 6, 10]],
    giftNpc: `      { id: 'seafoam_b3_keeper', name: 'Guardiã do B3F', role: 'guide', x: 6, y: 14, dir: 'down', jacketColor: '#57534e', hairColor: '#e7e5e4', hairStyle: 'long', dialogue: ['O canto de Articuno vem logo abaixo... Toma esta Hiper Poção e desce com respeito.'], giftItemId: 'hyperpotion' },`,
  },
  {
    id: 'kanto_seafoam_b4f', rowKey: 'seafoam_b4', w: 32, h: 20,
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'kanto_seafoam_b3f', targetX: 1, targetY: 18, label: 'Subir → B3F' },
      { x: 14, y: 1, targetZoneId: 'kanto_seafoam_b3f', targetX: 30, targetY: 18, label: 'Subir → B3F' },
    ],`,
    npcMoves: [['articuno_boss', 4, 17], ['seafoam_b4_guardian', 4, 2]],
  },
  {
    id: 'hoenn_meteor_falls', rowKey: 'meteor', w: 32, h: 20,
    portals: `    portals: [
      { x: 28, y: 18, targetZoneId: 'hoenn_route114', targetX: 16, targetY: 14, label: 'Sair → Rota 114' },
      { x: 29, y: 18, targetZoneId: 'hoenn_route114', targetX: 17, targetY: 14, label: 'Sair → Rota 114' },
    ],`,
    signs: `    signs: [{ x: 26, y: 4, title: 'Cascata Meteor', text: 'Dizem que um fragmento de meteorito caiu aqui há milhões de anos. Bagon sonha em voar — e os Deoxys... também vieram do espaço.' }],`,
    npcMoves: [['meteor_dragonsage', 26, 3]],
    giftNpc: `      { id: 'meteor_nw_keeper', name: 'Escaladora Vega', role: 'guide', x: 7, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#451a03', dialogue: ['Os Bagon deste ramo noroeste sobem as paredes como ninguém. Toma esta Hiper Poção, pequena escaladora.'], giftItemId: 'hyperpotion' },`,
  },
  {
    id: 'hoenn_cave_of_origin', rowKey: 'origin', w: 32, h: 20,
    portals: `    portals: [
      { x: 28, y: 18, targetZoneId: 'hoenn_sootopolis', targetX: 23, targetY: 13, label: 'Sair → Sootopolis' },
      { x: 29, y: 18, targetZoneId: 'hoenn_sootopolis', targetX: 26, targetY: 13, label: 'Sair → Sootopolis' },
    ],`,
    signs: `    signs: [{ x: 8, y: 7, title: 'Caverna da Origem', text: 'No fundo deste abismo, as placas antigas falam do surgimento do continente. Algo enorme respira no escuro...' }],`,
    npcMoves: [['origin_sage', 6, 2]],
  },
  {
    id: 'hoenn_sky_pillar', rowKey: 'pillar', w: 24, h: 26,
    portals: `    portals: [
      { x: 11, y: 25, targetZoneId: 'hoenn_sootopolis', targetX: 3, targetY: 6, label: 'Sair → Sootopolis' },
      { x: 12, y: 25, targetZoneId: 'hoenn_sootopolis', targetX: 4, targetY: 6, label: 'Sair → Sootopolis' },
    ],`,
    npcMoves: [['pillar_guardian', 7, 2]],
    giftNpc: `      { id: 'pillar_west_keeper', name: 'Guardião Aprendiz', role: 'guide', x: 4, y: 10, dir: 'right', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['A torre inteira treme quando o vento muda... Toma esta Hiper Poção antes da subida final.'], giftItemId: 'hyperpotion' },`,
  },
  {
    id: 'hoenn_sealed_chamber', rowKey: 'sealed', w: 32, h: 20,
    portals: `    portals: [
      { x: 2, y: 18, targetZoneId: 'hoenn_mauville', targetX: 19, targetY: 4, label: 'Sair → Mauville' },
      { x: 3, y: 18, targetZoneId: 'hoenn_mauville', targetX: 20, targetY: 4, label: 'Sair → Mauville' },
    ],`,
    signs: `    signs: [{ x: 20, y: 7, title: 'Inscrição do Trovão', text: '"O trovão dorme nestas pedras. Apenas o digno o desperta."' }, { x: 24, y: 7, title: 'Inscrição do Frio', text: '"O frio dorme nestas pedras. Apenas o digno o desperta."' }, { x: 28, y: 7, title: 'Inscrição do Ferro', text: '"O ferro dorme nestas pedras. Apenas o digno os desperta."' }],`,
    npcMoves: [['chamber_arceologist', 24, 6]],
    giftNpc: `      { id: 'sealed_nw_keeper', name: 'Guardiã das Inscrições', role: 'guide', x: 5, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#e7e5e4', hairStyle: 'long', dialogue: ['As inscrições do noroeste falam de selos antigos... Toma esta Hiper Poção e lê com atenção.'], giftItemId: 'hyperpotion' },`,
  },
];

for (const spec of SPECS) {
  const rows = ROWS[spec.rowKey];
  must(Array.isArray(rows), `rows missing ${spec.rowKey}`);
  must(rows.length === spec.h && rows.every((r) => r.length === spec.w), `${spec.id} rows shape ${rows.length}x${rows[0]?.length}`);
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
    if (line.trim().endsWith('],')) {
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
  if (spec.giftNpc) {
    const wp = t.indexOf('wildPool:');
    const closeIdx = t.lastIndexOf('\n    ],', wp);
    must(closeIdx > 0, `${spec.id} gift insert`);
    t = t.slice(0, closeIdx) + '\n' + spec.giftNpc + t.slice(closeIdx);
  }
  // entries de água em caverna interior viram grass (gatilho é o piso)
  t = t.split("terrain: 'water'").join("terrain: 'grass'");
  src = src.slice(0, start) + t + src.slice(end);
  console.log('applied', spec.id);
}

const PARENTS: [string, string][] = [
  ["{ x: 16, y: 17, targetZoneId: 'hoenn_meteor_falls', targetX: 15, targetY: 10,", "{ x: 16, y: 17, targetZoneId: 'hoenn_meteor_falls', targetX: 26, targetY: 16,"],
  ["{ x: 17, y: 17, targetZoneId: 'hoenn_meteor_falls', targetX: 16, targetY: 10,", "{ x: 17, y: 17, targetZoneId: 'hoenn_meteor_falls', targetX: 27, targetY: 16,"],
  ["{ x: 24, y: 13, targetZoneId: 'hoenn_cave_of_origin', targetX: 17, targetY: 11,", "{ x: 24, y: 13, targetZoneId: 'hoenn_cave_of_origin', targetX: 25, targetY: 16,"],
  ["{ x: 25, y: 13, targetZoneId: 'hoenn_cave_of_origin', targetX: 18, targetY: 11,", "{ x: 25, y: 13, targetZoneId: 'hoenn_cave_of_origin', targetX: 26, targetY: 16,"],
  ["{ x: 1, y: 6, targetZoneId: 'hoenn_sky_pillar', targetX: 13, targetY: 11,", "{ x: 1, y: 6, targetZoneId: 'hoenn_sky_pillar', targetX: 11, targetY: 24,"],
  ["{ x: 2, y: 6, targetZoneId: 'hoenn_sky_pillar', targetX: 14, targetY: 11,", "{ x: 2, y: 6, targetZoneId: 'hoenn_sky_pillar', targetX: 12, targetY: 24,"],
  ["{ x: 19, y: 5, targetZoneId: 'hoenn_sealed_chamber', targetX: 3, targetY: 10,", "{ x: 19, y: 5, targetZoneId: 'hoenn_sealed_chamber', targetX: 3, targetY: 17,"],
  ["{ x: 20, y: 5, targetZoneId: 'hoenn_sealed_chamber', targetX: 4, targetY: 10,", "{ x: 20, y: 5, targetZoneId: 'hoenn_sealed_chamber', targetX: 4, targetY: 17,"],
];
for (const [oldS, newS] of PARENTS) {
  must(src.includes(oldS), `parent missing: ${oldS.slice(0, 60)}`);
  src = src.replace(oldS, newS);
  console.log('parent remapped', newS.slice(0, 46));
}

// fix cosméticos do script anterior (tiles com vírgula dupla não deve ocorrer aqui, mas confere)
src = src.split(']),,').join(']),');

writeFileSync(PATH, src);
console.log('DONE');
