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
    id: 'kanto_cinnabar_mansion_1f', rowKey: 'mansion1',
    portals: `    portals: [
      { x: 8, y: 19, targetZoneId: 'kanto_cinnabar', targetX: 23, targetY: 5, label: 'Sair → Ilha Cinnabar' },
      { x: 9, y: 19, targetZoneId: 'kanto_cinnabar', targetX: 23, targetY: 5, label: 'Sair → Ilha Cinnabar' },
      { x: 30, y: 1, targetZoneId: 'kanto_cinnabar_mansion_2f', targetX: 2, targetY: 1, label: 'Subir → 2F' },
    ],`,
    signs: `    signs: [{ x: 8, y: 10, title: 'Mansão Pokémon · 1F', text: 'A mansão abandonada dos pesquisadores de Cinnabar. Cientistas e invasores dividem os corredores — e no fundo, diários falam de um Pokémon criado em laboratório...' }],`,
    npcMoves: [['cin_mansion_scientist', 4, 3], ['cin_mansion_caretaker', 10, 9]],
    extraNpcs: `      { id: 'mansion_1f_keeper', name: 'Pesquisadora Visitante', role: 'guide', x: 24, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#451a03', dialogue: ['Guardo suprimentos de pesquisa nesta sala sudeste. Toma esta Super Poção e cuidado com os corredores.'], giftItemId: 'superpotion' },`,
  },
  {
    id: 'kanto_cinnabar_mansion_2f', rowKey: 'mansion2',
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'kanto_cinnabar_mansion_1f', targetX: 30, targetY: 1, label: 'Descer → 1F' },
      { x: 30, y: 1, targetZoneId: 'kanto_cinnabar_mansion_b1f', targetX: 2, targetY: 1, label: 'Descer → B1F' },
    ],`,
    signs: `    signs: [{ x: 4, y: 14, title: 'Mansão Pokémon · 2F', text: 'A biblioteca guarda o diário do pesquisador: "Dia 14... Mewtwo evoluiu e se tornou vicioso." As escadas do fundo levam ao B1F.' }],`,
    npcMoves: [['cin_mansion_researcher', 24, 11], ['cin_mansion_librarian', 5, 14]],
    extraNpcs: `      { id: 'mansion_2f_keeper', name: 'Assistente do Laboratório', role: 'guide', x: 29, y: 3, dir: 'left', jacketColor: '#fef3c7', hairColor: '#292524', dialogue: ['Suprimentos do laboratório, guardados aqui no nordeste. Toma esta Hiper Poção.'], giftItemId: 'hyperpotion' },`,
  },
  {
    id: 'kanto_cinnabar_mansion_b1f', rowKey: 'mansionB',
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'kanto_cinnabar_mansion_2f', targetX: 30, targetY: 1, label: 'Subir → 2F' },
    ],`,
    signs: `    signs: [{ x: 16, y: 15, title: 'Mansão Pokémon · B1F', text: 'O último andar. Tanques e arquivos cobertos de poeira contam a história do experimento que fugiu... Mewtwo.' }],`,
    npcMoves: [['cin_mansion_chief', 16, 14], ['cin_mansion_assistant', 20, 13]],
    extraNpcs: `      { id: 'mansion_b1_keeper', name: 'Guardião do Aquário', role: 'guide', x: 27, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#0f172a', dialogue: ['Os tanques vazios do nordeste escondem um Full Restore. Pega-o — vais precisar lá embaixo.'], giftItemId: 'fullrestore' },`,
  },
  {
    id: 'kanto_power_plant', rowKey: 'plant',
    portals: `    portals: [
      { x: 8, y: 19, targetZoneId: 'kanto_route9_10', targetX: 25, targetY: 6, label: 'Sair → Rota 10' },
      { x: 9, y: 19, targetZoneId: 'kanto_route9_10', targetX: 25, targetY: 6, label: 'Sair → Rota 10' },
    ],`,
    signs: `    signs: [{ x: 11, y: 10, title: 'Usina Elétrica', text: 'O coração elétrico de Kanto. Voltorb e Magnemite tomaram as turbinas — e no altar nordeste, um pássaro dourado carrega tempestades.' }],`,
    npcMoves: [['zapdos_boss', 20, 2], ['plant_engineer', 25, 15], ['plant_guide', 11, 9]],
    extraNpcs: `      { id: 'plant_nw_keeper', name: 'Engenheira Aprendiz', role: 'guide', x: 3, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#451a03', dialogue: ['Guardo peças de reposição na sala noroeste. Toma esta Hiper Poção e cuidado com os Voltorb!'], giftItemId: 'hyperpotion' },`,
  },
  {
    id: 'kanto_rocket_hideout', rowKey: 'hideout',
    portals: `    portals: [
      { x: 1, y: 19, targetZoneId: 'kanto_celadon', targetX: 5, targetY: 7, label: 'Subir → Cassino (Game Corner)' },
      { x: 2, y: 19, targetZoneId: 'kanto_celadon', targetX: 6, targetY: 7, label: 'Subir → Cassino (Game Corner)' },
    ],`,
    signs: `    signs: [{ x: 3, y: 8, title: 'Esconderijo Rocket', text: 'Atrás do pôster do cassino, a base subterrânea da Equipe Rocket. O escritório do chefe fica no nordeste.' }],`,
    npcMoves: [['hideout_giovanni', 27, 3], ['hideout_scientist', 16, 3], ['hideout_rocket_1', 5, 13], ['hideout_rocket_2', 24, 14]],
    extraNpcs: `      { id: 'hideout_keeper', name: 'Cientista Capturada', role: 'guide', x: 3, y: 14, dir: 'right', jacketColor: '#f8fafc', pantsColor: '#334155', hairColor: '#78350f', dialogue: ['Estou presa aqui há semanas... Toma esta Super Poção, foge daqui antes que te vejam!'], giftItemId: 'superpotion' },`,
  },
  {
    id: 'johto_rocket_hq', rowKey: 'rocketHQ',
    portals: `    portals: [
      { x: 8, y: 19, targetZoneId: 'johto_mahogany', targetX: 20, targetY: 14, label: 'Sair → Mahogany (loja de souvenirs)' },
      { x: 9, y: 19, targetZoneId: 'johto_mahogany', targetX: 20, targetY: 14, label: 'Sair → Mahogany (loja de souvenirs)' },
    ],`,
    signs: `    signs: [{ x: 10, y: 12, title: 'Loja de Souvenirs · QG Rocket', text: 'A fachada é só fachada. Atrás do balcão, o QG Rocket de Mahogany. A Executiva Protona comanda do escritório noroeste.' }],`,
    npcMoves: [['hq_exec_protona', 6, 2], ['hq_rocket_1', 4, 8], ['hq_rocket_2', 24, 13], ['hq_shopkeeper', 11, 11]],
    extraNpcs: `      { id: 'hq_keeper', name: 'Estoquista Rocket', role: 'guide', x: 9, y: 2, dir: 'down', jacketColor: '#0f172a', pantsColor: '#0f172a', hairColor: '#991b1b', dialogue: ['O estoque da Executiva fica neste canto... Toma esta Super Poção e some antes que ela volte!'], giftItemId: 'superpotion' },`,
  },
  {
    id: 'kanto_silph_co_1f', rowKey: 'silph1',
    portals: `    portals: [
      { x: 6, y: 19, targetZoneId: 'kanto_saffron', targetX: 21, targetY: 9, label: 'Sair → Saffron City' },
      { x: 7, y: 19, targetZoneId: 'kanto_saffron', targetX: 21, targetY: 9, label: 'Sair → Saffron City' },
      { x: 30, y: 1, targetZoneId: 'kanto_silph_co_2f', targetX: 2, targetY: 1, label: 'Subir → 2F' },
    ],`,
    signs: `    signs: [{ x: 8, y: 10, title: 'Silph Co. · 1F', text: 'O lobby da maior corporação de Kanto. Rockets dominaram o prédio — suba com cuidado e ajude os funcionários.' }],`,
    npcMoves: [['silph_receptionist', 9, 9]],
    extraNpcs: `      { id: 'silph_1f_rocket', name: 'Rocket da Silph', role: 'trainer', x: 21, y: 2, dir: 'down', sightRange: 3, jacketColor: '#0f172a', pantsColor: '#0f172a', hairColor: '#991b1b', jacketStyle: 'coat', dialogue: ['Este prédio é nosso agora! A Silph Co. trabalha para a Equipe Rocket!'], team: [{ speciesId: 19, level: 28 }, { speciesId: 109, level: 29 }], rewardMoney: 2900 },
      { id: 'silph_1f_keeper', name: 'Funcionária Silph', role: 'guide', x: 3, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#451a03', dialogue: ['Escondi suprimentos na sala noroeste antes dos Rockets chegarem. Toma esta Super Poção!'], giftItemId: 'superpotion' },`,
  },
  {
    id: 'kanto_silph_co_2f', rowKey: 'silph2',
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'kanto_silph_co_1f', targetX: 30, targetY: 1, label: 'Descer → 1F' },
      { x: 30, y: 1, targetZoneId: 'kanto_silph_co_3f', targetX: 2, targetY: 1, label: 'Subir → 3F' },
    ],`,
    signs: `    signs: [{ x: 3, y: 3, title: 'Silph Co. · 2F', text: 'Escritórios evacuados às pressas. A sala sudeste guarda documentos... e suprimentos esquecidos.' }],`,
    npcMoves: [['silph_2f_rocket', 6, 11]],
    extraNpcs: `      { id: 'silph_2f_keeper', name: 'Pesquisador Silph', role: 'guide', x: 27, y: 11, dir: 'left', jacketColor: '#fef3c7', hairColor: '#292524', dialogue: ['Escondi-me nesta sala com uma Hiper Poção da empresa. Toma-a e salva o prédio!'], giftItemId: 'hyperpotion' },`,
  },
  {
    id: 'kanto_silph_co_3f', rowKey: 'silph3',
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'kanto_silph_co_2f', targetX: 30, targetY: 1, label: 'Descer → 2F' },
      { x: 19, y: 19, targetZoneId: 'kanto_saffron', targetX: 21, targetY: 9, label: 'Sair → Saffron City' },
      { x: 20, y: 19, targetZoneId: 'kanto_saffron', targetX: 21, targetY: 9, label: 'Sair → Saffron City' },
    ],`,
    signs: `    signs: [{ x: 3, y: 3, title: 'Silph Co. · 3F', text: 'O andar executivo. Um Rocket de chapéu preto comanda as equipes daqui — derrote-o para libertar o prédio.' }],`,
    npcMoves: [['silph_3f_executive', 24, 11]],
    extraNpcs: `      { id: 'silph_3f_keeper', name: 'Zeladora Silph', role: 'guide', x: 4, y: 13, dir: 'right', jacketColor: '#57534e', hairColor: '#e7e5e4', dialogue: ['Escondi um Full Restore nesta sala antes de fugir. Toma-o, libertador!'], giftItemId: 'fullrestore' },`,
  },
  {
    id: 'unova_chargestone', rowKey: 'charge',
    portals: `    portals: [
      { x: 31, y: 10, targetZoneId: 'unova_nimbasa', targetX: 1, targetY: 10, label: 'Sair → Nimbasa City' },
      { x: 31, y: 11, targetZoneId: 'unova_nimbasa', targetX: 1, targetY: 11, label: 'Sair → Nimbasa City' },
    ],`,
    signs: `    signs: [{ x: 26, y: 9, title: 'Caverna Chargestone', text: 'Pedras magnéticas flutuam no ar carregado. Um rugido de trovão vem do altar noroeste... Thundurus se esconde lá.' }],`,
    npcMoves: [['cha_skyla', 15, 9], ['cha_sci', 12, 10], ['cha_ace', 11, 18], ['thundurus_boss', 6, 2]],
    extraNpcs: `      { id: 'charge_keeper', name: 'Guardiã Magnética', role: 'guide', x: 27, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#e7e5e4', hairStyle: 'long', dialogue: ['As pedras do nordeste atraem relâmpagos... e uma Hiper Poção esquecida. Toma-a!'], giftItemId: 'hyperpotion' },`,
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
    // npcs pode ser compacto (1 linha) ou multilinha: insere antes do ']' que fecha o array (antes de wildPool)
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
