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
    id: 'kanto_dept_1f', rowKey: 'dept1',
    portals: `    portals: [
      { x: 5, y: 19, targetZoneId: 'kanto_celadon', targetX: 26, targetY: 12, label: 'Sair → Celadon City' },
      { x: 6, y: 19, targetZoneId: 'kanto_celadon', targetX: 26, targetY: 12, label: 'Sair → Celadon City' },
      { x: 30, y: 1, targetZoneId: 'kanto_dept_2f', targetX: 2, targetY: 1, label: 'Subir → 2F' },
    ],`,
    signs: `    signs: [{ x: 8, y: 10, title: 'Celadon Dept. Store · 1F', text: 'O maior shopping de Kanto, 4 andares de produtos Pokémon. O balcão de informações fica no lobby.' }],`,
    npcMoves: [['dept_clerk', 10, 9], ['dept_broker', 16, 8]],
    extraNpcs: `      { id: 'dept_1f_keeper', name: 'Cliente do Dept.', role: 'guide', x: 3, y: 14, dir: 'right', jacketColor: '#57534e', hairColor: '#78350f', dialogue: ['Comprei uma Super Poção extra e esqueci no canto sudoeste... Toma para ti!'], giftItemId: 'superpotion' },`,
  },
  {
    id: 'kanto_dept_2f', rowKey: 'dept2',
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'kanto_dept_1f', targetX: 30, targetY: 1, label: 'Descer → 1F' },
      { x: 30, y: 1, targetZoneId: 'kanto_dept_3f', targetX: 2, targetY: 1, label: 'Subir → 3F' },
    ],`,
    signs: `    signs: [{ x: 4, y: 3, title: 'Celadon Dept. Store · 2F', text: 'Itens de batalha e cura em prateleiras sem fim. Um especialista ajuda clientes no salão central.' }],`,
    npcMoves: [['dept_battle_expert', 10, 12]],
    extraNpcs: `      { id: 'dept_2f_keeper', name: 'Funcionário do 2F', role: 'guide', x: 27, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['Suprimentos devolvidos ficam no ramo sudeste... Toma esta Hiper Poção!'], giftItemId: 'hyperpotion' },`,
  },
  {
    id: 'kanto_dept_3f', rowKey: 'dept3',
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'kanto_dept_2f', targetX: 30, targetY: 1, label: 'Descer → 2F' },
      { x: 30, y: 1, targetZoneId: 'kanto_dept_4f', targetX: 2, targetY: 1, label: 'Subir → 4F' },
    ],`,
    signs: `    signs: [{ x: 4, y: 3, title: 'Celadon Dept. Store · 3F', text: 'Saúde e bem-estar Pokémon: enfermaria, vitaminas e remédios finos neste andar.' }],`,
    npcMoves: [['dept_nurse_clerk', 6, 12]],
    extraNpcs: `      { id: 'dept_3f_keeper', name: 'Enfermeira Silph', role: 'guide', x: 3, y: 14, dir: 'right', jacketColor: '#f8fafc', pantsColor: '#334155', hairColor: '#78350f', dialogue: ['Guardo remédios de emergência neste canto sudoeste. Toma esta Hiper Poção!'], giftItemId: 'hyperpotion' },`,
  },
  {
    id: 'kanto_dept_4f', rowKey: 'dept4',
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'kanto_dept_3f', targetX: 30, targetY: 1, label: 'Descer → 3F' },
    ],`,
    signs: `    signs: [{ x: 4, y: 3, title: 'Celadon Dept. Store · 4F', text: 'O topo da loja: coleções raras e itens de presente para treinadores exigentes.' }],`,
    npcMoves: [['dept_collector', 10, 12]],
    extraNpcs: `      { id: 'dept_4f_keeper', name: 'Colecionador do 4F', role: 'guide', x: 27, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#e7e5e4', dialogue: ['Um colecionador de verdade guarda tesouros no ramo sudeste. Toma este Full Restore!'], giftItemId: 'fullrestore' },`,
  },
  {
    id: 'johto_lighthouse_1f', rowKey: 'lh1',
    portals: `    portals: [
      { x: 5, y: 19, targetZoneId: 'johto_olivine', targetX: 25, targetY: 5, label: 'Sair → Olivine City' },
      { x: 6, y: 19, targetZoneId: 'johto_olivine', targetX: 25, targetY: 5, label: 'Sair → Olivine City' },
      { x: 30, y: 1, targetZoneId: 'johto_lighthouse_2f', targetX: 2, targetY: 1, label: 'Subir → 2F' },
    ],`,
    signs: `    signs: [{ x: 8, y: 10, title: 'Farol de Olivine · 1F', text: 'O farol mais alto de Johto guia os navios há gerações. A escada em espiral leva até a Amphy e a Líder Jasmine.' }],`,
    npcMoves: [['lh_keeper', 8, 9]],
    extraNpcs: `      { id: 'lh_1f_keeper', name: 'Guardião do Farol', role: 'guide', x: 3, y: 14, dir: 'right', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['Guardo óleo de reserva neste canto sudoeste... Toma esta Super Poção e sobe com cuidado na escada.'], giftItemId: 'superpotion' },`,
  },
  {
    id: 'johto_lighthouse_2f', rowKey: 'lh2',
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'johto_lighthouse_1f', targetX: 30, targetY: 1, label: 'Descer → 1F' },
      { x: 30, y: 1, targetZoneId: 'johto_lighthouse_3f', targetX: 2, targetY: 1, label: 'Subir → 3F' },
    ],`,
    signs: `    signs: [{ x: 4, y: 3, title: 'Farol de Olivine · 2F', text: 'Depósitos de remédios e peças do farol. Marinheiros descansam neste andar.' }],`,
    npcMoves: [['lh_farmer', 10, 12]],
    extraNpcs: `      { id: 'lh_2f_keeper', name: 'Marinheiro do 2F', role: 'guide', x: 27, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#78350f', dialogue: ['Deixei uma Hiper Poção no ramo sudeste para emergências. Toma-a!'], giftItemId: 'hyperpotion' },`,
  },
  {
    id: 'johto_lighthouse_3f', rowKey: 'lh3',
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'johto_lighthouse_2f', targetX: 30, targetY: 1, label: 'Descer → 2F' },
      { x: 30, y: 1, targetZoneId: 'johto_lighthouse_top', targetX: 2, targetY: 1, label: 'Subir → Topo' },
    ],`,
    signs: `    signs: [{ x: 4, y: 3, title: 'Farol de Olivine · 3F', text: 'Quase no topo. O vento do mar canta nas vigas — Amphy aguarda no terraço com a Líder Jasmine.' }],`,
    npcMoves: [['lh_sailor', 10, 12]],
    extraNpcs: `      { id: 'lh_3f_keeper', name: 'Guardiã do 3F', role: 'guide', x: 3, y: 14, dir: 'right', jacketColor: '#57534e', hairColor: '#e7e5e4', hairStyle: 'long', dialogue: ['Uma Hiper Poção das reservas do farol, guardada aqui no sudoeste. Sobe e ajuda a Amphy!'], giftItemId: 'hyperpotion' },`,
  },
  {
    id: 'johto_lighthouse_top', rowKey: 'lhTop',
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'johto_lighthouse_3f', targetX: 30, targetY: 1, label: 'Descer → 3F' },
      { x: 2, y: 19, targetZoneId: 'johto_olivine', targetX: 25, targetY: 5, label: 'Sair → Olivine City' },
      { x: 3, y: 19, targetZoneId: 'johto_olivine', targetX: 25, targetY: 5, label: 'Sair → Olivine City' },
    ],`,
    signs: `    signs: [{ x: 13, y: 4, title: 'Farol de Olivine · Topo', text: 'A luz da Amphy varre o mar de Olivine toda noite. A Líder Jasmine aguarda no terraço leste.' }],`,
    npcMoves: [['lh_jasmine', 24, 11], ['lh_amphy', 20, 11], ['lh_tutor', 28, 11]],
    extraNpcs: `      { id: 'lh_top_keeper', name: 'Guardião do Topo', role: 'guide', x: 3, y: 14, dir: 'right', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['Oferendas dos marinheiros ficam no ramo oeste. Toma esta Super Poção.'], giftItemId: 'superpotion' },`,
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
  must(/tiles: parse(?:Interior)?Tiles\(\[/.test(t), `${spec.id} tiles`);
  t = t.replace(/tiles: parse(?:Interior)?Tiles\(\[[\s\S]*?\], \d+\)/, tilesNew);
  t = t.replace(/tiles: parse(?:Interior)?Tiles\(\[[\s\S]*?\]\)/, tilesNew);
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
    const nIdx = t.indexOf('npcs:');
    const wpIdx = t.indexOf('wildPool:', nIdx);
    must(nIdx >= 0 && wpIdx > nIdx, `${spec.id} npcs/wildPool`);
    const closeBracket = t.lastIndexOf(']', wpIdx);
    must(closeBracket > nIdx, `${spec.id} npcs close`);
    const head = t.slice(nIdx, nIdx + 40);
    const compact = /^npcs: \[\s*\{/.test(head) && !head.includes('\n');
    if (compact) {
      const entries = spec.extraNpcs.split('\n').map((l) => l.trim().replace(/,$/, '')).join(', ');
      t = t.slice(0, closeBracket) + ', ' + entries + t.slice(closeBracket);
    } else {
      t = t.slice(0, closeBracket) + spec.extraNpcs + '\n    ' + t.slice(closeBracket);
    }
  }
  t = t.split("terrain: 'water'").join("terrain: 'grass'");
  src = src.slice(0, start) + t + src.slice(end);
  console.log('applied', spec.id);
}
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE');
