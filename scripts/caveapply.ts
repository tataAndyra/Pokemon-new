import { readFileSync, writeFileSync } from 'fs';

const PATH = 'src/data/worldMaps.ts';
let src = readFileSync(PATH, 'utf8');

function zoneBlock(id: string): { start: number; end: number; text: string } {
  const start = src.indexOf(`  ${id}: {`);
  if (start < 0) throw new Error(`zone start not found: ${id}`);
  const endMarker = src.indexOf('\n  } as WorldMapZone,', start);
  const endAlt = src.indexOf('\n  },\n', start);
  const end = endMarker > 0 ? endMarker : endAlt;
  if (end < 0) throw new Error(`zone end not found: ${id}`);
  return { start, end, text: src.slice(start, end) };
}
function commitBlock(id: string, start: number, end: number, text: string) {
  src = src.slice(0, start) + text + src.slice(end);
}
function must(cond: boolean, msg: string) { if (!cond) throw new Error(msg); }

interface Spec {
  id: string; w: number; h: number; rows: string[];
  portals: string; signs?: string;
  npcMoves?: [string, number, number][];
  giftNpc?: string; // linha de NPC para inserir antes do fim de npcs
}
const SPECS: Spec[] = [
  {
    id: 'kanto_cerulean_cave_1f', w: 32, h: 20,
    rows: [
      '################################', '#.PP.....#######################', '#........#######################', '#........#######################',
      '##..############################', '##..###################........#', '##..###################.~~.....#', '##..##.........^.######........#',
      '#..............................#', '#..............................#', '######..^........###############', '############..##################',
      '############..##################', '############..##################', '############..##################', '############..##################',
      '############..########.........#', '############..*................#', '############...................#', '###########################PP###',
    ],
    portals: `    portals: [
      { x: 27, y: 19, targetZoneId: 'kanto_cerulean', targetX: 4, targetY: 2, label: 'Sair → Cerulean City' },
      { x: 28, y: 19, targetZoneId: 'kanto_cerulean', targetX: 4, targetY: 2, label: 'Sair → Cerulean City' },
      { x: 2, y: 1, targetZoneId: 'kanto_cerulean_cave_2f', targetX: 2, targetY: 2, label: 'Subir → 2F' },
      { x: 3, y: 1, targetZoneId: 'kanto_cerulean_cave_2f', targetX: 2, targetY: 2, label: 'Subir → 2F' },
    ],`,
    npcMoves: [['cerulean_cave_ace', 11, 8]],
    giftNpc: `      { id: 'cerulean_1f_keeper', name: 'Vigia das Profundezas', role: 'guide', x: 27, y: 6, dir: 'left', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['Os veteranos escondem suprimentos nesta sala leste. Toma este Full Restore — vais precisar lá embaixo.'], giftItemId: 'fullrestore' },`,
  },
  {
    id: 'kanto_cerulean_cave_2f', w: 32, h: 20,
    rows: [
      '################################', '#........############..........#', '#..P.........................P.#', '#..............................#',
      '#........############..........#', '########################..######', '########################..######', '########################..######',
      '########################..######', '########################..######', '################...........#####', '################......^....#####',
      '######.....................#####', '#..........................#####', '#..........#####################', '#..........##~~~################',
      '#..........##~~~################', '################################', '################################', '################################',
    ],
    portals: `    portals: [
      { x: 3, y: 2, targetZoneId: 'kanto_cerulean_cave_1f', targetX: 2, targetY: 1, label: 'Descer → 1F' },
      { x: 29, y: 2, targetZoneId: 'kanto_cerulean_cave_b1f', targetX: 28, targetY: 2, label: 'Descer → B1F · Altar Lendário' },
    ],`,
    npcMoves: [['cerulean_cave_channeler', 20, 11]],
    giftNpc: `      { id: 'cerulean_2f_keeper', name: 'Guardiã dos Cristais', role: 'guide', x: 4, y: 14, dir: 'right', jacketColor: '#57534e', hairColor: '#e9d5ff', hairStyle: 'long', dialogue: ['Os cristais deste canto sudoeste guardam uma Hiper Poção. Leva-a para o altar lá embaixo.'], giftItemId: 'hyperpotion' },`,
  },
  {
    id: 'kanto_cerulean_cave_b1f', w: 32, h: 20,
    rows: [
      '################################', '########################.......#', '########################......P#', '##############.................#',
      '##############.................#', '##############..###########..###', '##############..###########..###', '##############..###########..###',
      '##############..###########..###', '##############..###########..###', '##..............#######........#', '##..*.........#########........#',
      '##.*..........#########........#', '##............#########........#', '##.........~~.##################', '######........##################',
      '##............##################', '##...........###################', '##...........###################', '################################',
    ],
    portals: `    portals: [
      { x: 30, y: 2, targetZoneId: 'kanto_cerulean_cave_2f', targetX: 29, targetY: 2, label: 'Subir → 2F' },
    ],`,
    npcMoves: [['mewtwo_boss', 7, 11], ['cerulean_cave_veteran', 6, 17]],
    giftNpc: `      { id: 'cerulean_b1_keeper', name: 'Guardião do Abismo', role: 'guide', x: 27, y: 11, dir: 'left', jacketColor: '#4c1d95', hairColor: '#292524', dialogue: ['Nem todos chegam à sala leste... Toma este Full Restore antes de encarares o altar lendário.'], giftItemId: 'fullrestore' },`,
  },
  {
    id: 'johto_whirl_1f', w: 32, h: 20,
    rows: [
      '################################', '#..........##############.....P#', '#.......~~.....................#', '#..............................#',
      '######..#################......#', '######..###################..###', '######..###################..###', '######..###################..###',
      '#.......###################..###', 'P..^....###################..###', 'P.......###################..###', '#.......###################..###',
      '#.......###################..###', '##..##################.........#', '##..##################..~~.....#', '#......###############.........#',
      '#......###############.........#', '#......###############.........P', '######################.........P', '################################',
    ],
    portals: `    portals: [
      { x: 0, y: 9, targetZoneId: 'johto_cianwood', targetX: 29, targetY: 10, label: 'Sair → Cianwood City' },
      { x: 0, y: 10, targetZoneId: 'johto_cianwood', targetX: 29, targetY: 11, label: 'Sair → Cianwood City' },
      { x: 31, y: 17, targetZoneId: 'johto_olivine', targetX: 15, targetY: 17, label: 'Sair → Olivine (Rota 41)' },
      { x: 31, y: 18, targetZoneId: 'johto_olivine', targetX: 15, targetY: 18, label: 'Sair → Olivine (Rota 41)' },
      { x: 30, y: 1, targetZoneId: 'johto_whirl_b1f', targetX: 2, targetY: 1, label: 'Descer → B1F' },
    ],`,
    npcMoves: [['whirl_swimmer', 27, 3], ['whirl_guide', 4, 10]],
    giftNpc: `      { id: 'whirl_1f_keeper', name: 'Colecionador de Correntes', role: 'guide', x: 3, y: 15, dir: 'right', jacketColor: '#57534e', hairColor: '#78350f', dialogue: ['As correntes escondem tesouros no ramo sudoeste... Toma esta Hiper Poção, pescador de mar profundo!'], giftItemId: 'hyperpotion' },`,
  },
  {
    id: 'johto_whirl_b1f', w: 32, h: 20,
    rows: [
      '################################', '#P.......###############......P#', '#..............................#', '#..............................#',
      '#........###############..######', '################..........######', '################..~~......######', '################..~.......######',
      '################..........######', '################..........######', '#################..#############', '#################..#############',
      '#################..#############', '#################..#############', '#############........###########', '#############........###########',
      '#############........###########', '#############........###########', '################################', '################################',
    ],
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'johto_whirl_1f', targetX: 30, targetY: 1, label: 'Subir → 1F' },
      { x: 30, y: 1, targetZoneId: 'johto_whirl_b2f', targetX: 2, targetY: 1, label: 'Descer → B2F · Santuário das Marés' },
    ],`,
    signs: `    signs: [{ x: 18, y: 5, title: 'Ilhas Whirlpool · B1F', text: 'As correntes empurram para o fundo. Um ramo ao sul guarda suprimentos de mergulhadores antigos.' }],`,
    npcMoves: [['whirl_b1_trainer', 20, 7]],
    giftNpc: `      { id: 'whirl_b1_keeper', name: 'Mergulhador Saulo', role: 'guide', x: 16, y: 15, dir: 'up', jacketColor: '#57534e', hairColor: '#0f172a', dialogue: ['Perdi o rumo nas correntes e achei isto no fundo. Toma a Super Poção, corajoso.'], giftItemId: 'superpotion' },`,
  },
  {
    id: 'johto_whirl_b2f', w: 32, h: 20,
    rows: [
      '################################', '#P.......#######################', '#....................###########', '#.....................##########',
      '#........###########..##########', '####################..##########', '####################..##########', '####################..##########',
      '####################..##########', '################..............##', '################........^^....##', '################.~~...........##',
      '################..............##', '################..............##', '##################..############', '##################..############',
      '##############.........#########', '##############.........#########', '##############.........#########', '################################',
    ],
    portals: `    portals: [
      { x: 1, y: 1, targetZoneId: 'johto_whirl_b1f', targetX: 30, targetY: 1, label: 'Subir → B1F' },
    ],`,
    signs: `    signs: [{ x: 22, y: 9, title: 'Santuário das Marés', text: 'Um santuário esquecido no fundo do mar. Esculturas de pedra guardam o altar onde, segundo os marinheiros, o Guardião dos Mares descansa por séculos.' }],`,
    npcMoves: [['lugia_boss', 24, 12], ['whirl_b2_guide', 21, 10]],
    giftNpc: `      { id: 'whirl_b2_keeper', name: 'Guardiã das Marés Profundas', role: 'guide', x: 17, y: 17, dir: 'up', jacketColor: '#155e75', hairColor: '#e7e5e4', hairStyle: 'long', dialogue: ['O mar guarda os seus... Toma este Full Restore antes do altar. Que o Guardião te poupe.'], giftItemId: 'fullrestore' },`,
  },
  {
    id: 'johto_ruins_of_alph', w: 32, h: 20,
    rows: [
      '################################', '############........############', '############........############', '###############..###############',
      '###############..###############', '#.....#########..#########.....#', '#.^...####............####...^.#', '#.....####............####.....#',
      '#..............................#', '#..............................#', '#.....####............####.....#', '###############..###############',
      '###############..###############', '###############..###############', '###############..###############', '###############..###############',
      '############........############', '############........############', '############........############', '###############PP###############',
    ],
    portals: `    portals: [
      { x: 15, y: 19, targetZoneId: 'johto_violet', targetX: 21, targetY: 15, label: 'Sair → Violet City' },
      { x: 16, y: 19, targetZoneId: 'johto_violet', targetX: 21, targetY: 15, label: 'Sair → Violet City' },
    ],`,
    npcMoves: [['alph_archaeologist', 28, 7], ['alph_explorer', 3, 7]],
    giftNpc: `      { id: 'alph_north_keeper', name: 'Exploradora dos Símbolos', role: 'guide', x: 15, y: 1, dir: 'down', jacketColor: '#57534e', hairColor: '#e7e5e4', hairStyle: 'long', dialogue: ['A câmara norte guarda um símbolo secreto... e esta Super Poção. Os Unown adoram enigmas.'], giftItemId: 'superpotion' },`,
  },
];

for (const spec of SPECS) {
  for (const r of spec.rows) must(r.length === spec.w, `${spec.id} row len ${r.length}: ${r}`);
  must(spec.rows.length === spec.h, `${spec.id} rows ${spec.rows.length} != ${spec.h}`);
  const { start, end, text } = zoneBlock(spec.id);
  let t = text;
  // tamanho
  must(/width: \d+,\s*\n?\s*height: \d+,?/.test(t), `${spec.id} size pattern`);
  t = t.replace(/width: \d+,\s*\n?\s*height: \d+,?/, `width: ${spec.w}, height: ${spec.h},`);
  // tiles
  must(/tiles: parseTiles\(\[/.test(t), `${spec.id} tiles pattern`);
  const tilesNew = `tiles: parseTiles([\n${spec.rows.map((r) => `      '${r}',`).join('\n')}\n    ]),`;
  t = t.replace(/tiles: parseTiles\(\[[\s\S]*?\]\)/, tilesNew);
  // portals (bloco até "\n    ],")
  const pIdx = t.indexOf('portals: [');
  must(pIdx >= 0, `${spec.id} portals`);
  const pEnd = t.indexOf('\n    ],', pIdx);
  must(pEnd > pIdx, `${spec.id} portals end`);
  t = t.slice(0, pIdx) + spec.portals + t.slice(pEnd + '\n    ],'.length);
  // signs (opcional): linha única ou bloco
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
  // NPC moves
  for (const [npcId, nx, ny] of spec.npcMoves || []) {
    const i = t.indexOf(`id: '${npcId}'`);
    must(i >= 0, `${spec.id} npc ${npcId}`);
    const seg = t.slice(i, i + 500);
    must(/x: \d+, y: \d+/.test(seg), `${spec.id} npc ${npcId} coords`);
    const replaced = seg.replace(/x: \d+, y: \d+/, `x: ${nx}, y: ${ny}`);
    t = t.slice(0, i) + replaced + t.slice(i + 500);
  }
  // gift NPC antes do fechamento de npcs (antes de wildPool)
  if (spec.giftNpc) {
    const wp = t.indexOf('wildPool:');
    const closeIdx = t.lastIndexOf('\n    ],', wp);
    must(closeIdx > 0, `${spec.id} npcs close`);
    t = t.slice(0, closeIdx) + '\n' + spec.giftNpc + t.slice(closeIdx);
  }
  commitBlock(spec.id, start, end, t);
  console.log('applied', spec.id);
}

// pais: remapeia spawns que mudaram
const PARENTS: [string, string][] = [
  ["{ x: 2, y: 2, targetZoneId: 'kanto_cerulean_cave_1f', targetX: 28, targetY: 17,", "{ x: 2, y: 2, targetZoneId: 'kanto_cerulean_cave_1f', targetX: 27, targetY: 18,"],
  ["{ x: 21, y: 14, targetZoneId: 'johto_ruins_of_alph', targetX: 7, targetY: 8,", "{ x: 21, y: 14, targetZoneId: 'johto_ruins_of_alph', targetX: 15, targetY: 18,"],
  ["{ x: 15, y: 18, targetZoneId: 'johto_whirl_1f', targetX: 16, targetY: 10,", "{ x: 15, y: 18, targetZoneId: 'johto_whirl_1f', targetX: 30, targetY: 17,"],
  ["{ x: 16, y: 18, targetZoneId: 'johto_whirl_1f', targetX: 16, targetY: 11,", "{ x: 16, y: 18, targetZoneId: 'johto_whirl_1f', targetX: 30, targetY: 18,"],
  ["{ x: 30, y: 10, targetZoneId: 'johto_whirl_1f', targetX: 1, targetY: 6,", "{ x: 30, y: 10, targetZoneId: 'johto_whirl_1f', targetX: 1, targetY: 9,"],
  ["{ x: 31, y: 10, targetZoneId: 'johto_whirl_1f', targetX: 1, targetY: 6,", "{ x: 31, y: 10, targetZoneId: 'johto_whirl_1f', targetX: 1, targetY: 9,"],
  ["{ x: 30, y: 11, targetZoneId: 'johto_whirl_1f', targetX: 1, targetY: 7,", "{ x: 30, y: 11, targetZoneId: 'johto_whirl_1f', targetX: 1, targetY: 10,"],
  ["{ x: 31, y: 11, targetZoneId: 'johto_whirl_1f', targetX: 1, targetY: 7,", "{ x: 31, y: 11, targetZoneId: 'johto_whirl_1f', targetX: 1, targetY: 10,"],
];
for (const [oldS, newS] of PARENTS) {
  must(src.includes(oldS), `parent pattern missing: ${oldS.slice(0, 60)}`);
  src = src.replace(oldS, newS);
  console.log('parent remapped:', newS.slice(0, 50));
}

writeFileSync(PATH, src);
console.log('DONE');
