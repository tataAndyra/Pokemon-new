import { readFileSync, writeFileSync } from 'fs';

const PATH = 'src/data/worldMaps.ts';
const ROWS: Record<string, string[]> = JSON.parse(readFileSync('scripts/cave_rows.json', 'utf8'));
let src = readFileSync(PATH, 'utf8');
function must(cond: boolean, msg: string) { if (!cond) throw new Error(msg); }
function zoneRange(id: string): [number, number] {
  const start = src.indexOf(`  ${id}: {`);
  must(start >= 0, `zone start ${id}`);
  const endMarker = src.indexOf('\n  } as WorldMapZone,', start);
  const endAlt = src.indexOf('\n  },\n', start);
  const end = endMarker > 0 ? endMarker : endAlt;
  must(end > start, `zone end ${id}`);
  return [start, end];
}
function tilesLiteral(rows: string[]): string {
  return `tiles: parseTiles([\n${rows.map((r) => `      '${r}',`).join('\n')}\n    ]),`;
}
function setParentTile(parentId: string, x: number, y: number) {
  const [zs, ze] = zoneRange(parentId);
  let block = src.slice(zs, ze);
  const tIdx = block.indexOf('tiles: parseTiles([');
  must(tIdx >= 0, `${parentId} tiles`);
  const tEnd = block.indexOf('])', tIdx);
  const seg = block.slice(tIdx, tEnd);
  const rowStrs = [...seg.matchAll(/'([^']*)'/g)].map((m) => m[1]);
  must(y < rowStrs.length, `${parentId} row ${y}`);
  const row = rowStrs[y].split('');
  must(x < row.length, `${parentId} col ${x}`);
  row[x] = 'P';
  rowStrs[y] = row.join('');
  block = block.slice(0, tIdx) + tilesLiteral(rowStrs) + block.slice(tEnd + 2);
  block = block.split(']),,').join(']),');
  src = src.slice(0, zs) + block + src.slice(ze);
  console.log(`parent tile ${parentId} (${x},${y}) -> P`);
}
function addParentPortal(parentId: string, portalLines: string) {
  const [zs, ze] = zoneRange(parentId);
  let block = src.slice(zs, ze);
  const pIdx = block.indexOf('portals: [');
  must(pIdx >= 0, `${parentId} portals`);
  const nlClose = block.indexOf('\n    ],', pIdx);
  const sameLineClose = block.indexOf('}],', pIdx);
  if (nlClose > 0 && (sameLineClose < 0 || nlClose < sameLineClose)) {
    block = block.slice(0, nlClose) + '\n' + portalLines + block.slice(nlClose);
  } else {
    must(sameLineClose > pIdx, `${parentId} portals close`);
    block = block.slice(0, sameLineClose + 1) + ', ' + portalLines.trim() + block.slice(sameLineClose + 1);
  }
  src = src.slice(0, zs) + block + src.slice(ze);
  console.log(`parent portal added in ${parentId}`);
}
function insertZone(parentId: string, zoneText: string) {
  const [zs] = zoneRange(parentId);
  src = src.slice(0, zs) + zoneText + '\n' + src.slice(zs);
  console.log(`inserted zone before ${parentId}`);
}
function addToZoneOrder(afterIds: string[], newId: string) {
  const zoIdx = src.indexOf('export const ZONE_ORDER');
  must(zoIdx >= 0, 'ZONE_ORDER');
  const seg = src.slice(zoIdx, zoIdx + 8000);
  for (const afterId of afterIds) {
    const needle = `'${afterId}',`;
    const i = seg.indexOf(needle);
    if (i >= 0) {
      const abs = zoIdx + i + needle.length;
      src = src.slice(0, abs) + ` '${newId}',` + src.slice(abs);
      console.log(`ZONE_ORDER += ${newId} after ${afterId}`);
      return;
    }
  }
  throw new Error(`ZONE_ORDER anchor missing: ${afterIds.join('/')}`);
}
function interiorZone(id: string, name: string, subtitle: string, region: string, badges: number, rowKey: string, paletteExpr: string, signs: string, portals: string, npcs: string, pool: string, parentId: string, interior = true): string {
  return `  ${id}: {
    id: '${id}', name: '${name}', subtitle: '${subtitle}',
    region: '${region}', width: 32, height: 20, requiredBadges: ${badges},
    palette: ${paletteExpr},
    ${tilesLiteral(ROWS[rowKey])}
    buildings: [],
    signs: ${signs},
    portals: [
${portals}
    ],
    npcs: [
${npcs}
    ],
    wildPool: [
${pool}
    ],
    isInterior: ${interior}, parentZoneId: '${parentId}',
  } as WorldMapZone,`;
}
const CAVE_PAL = '{ ...KANTO_CAVE_PALETTE }';

// ================= Sinnoh: interior da Mt. Coronet =================
insertZone('sinnoh_coronet', interiorZone('sinnoh_coronet_interior', 'Mt. Coronet · Interior', 'Sinnoh · Travessia sob a Mt. Coronet até o Pilar Lança', 'sinnoh', 10, 'coronetInt', CAVE_PAL,
  `[{ x: 14, y: 16, title: 'Mt. Coronet', text: 'A travessia interior da Mt. Coronet sobe até o Pilar Lança. Dialga e Palkia dormem nas lendas deste pico — só os dignos veem o altar.' }]`,
  `      { x: 15, y: 0, targetZoneId: 'sinnoh_coronet', targetX: 15, targetY: 1, label: 'Sair → Mt. Coronet (norte)' },
      { x: 16, y: 0, targetZoneId: 'sinnoh_coronet', targetX: 16, targetY: 1, label: 'Sair → Mt. Coronet (norte)' },`,
  `      { id: 'coronet_hiker', name: 'Montanhista Bruno', role: 'trainer', x: 17, y: 9, dir: 'left', sightRange: 3, jacketColor: '#b45309', hairColor: '#292524', dialogue: ['A travessia da Coronet é o caminho dos campeões de Sinnoh!'], team: [{ speciesId: 208, level: 38 }, { speciesId: 67, level: 39 }], rewardMoney: 3600 },
      { id: 'coronet_dialga_boss', name: 'Altar do Pilar Lança', role: 'trainer', x: 20, y: 2, dir: 'down', jacketColor: '#2563eb', hairColor: '#dbeafe', hairStyle: 'long', jacketStyle: 'kimono', dialogue: ['Um rugido temporal ecoa do altar...', 'Dialga Nv.100 aguarda quem tem TODAS as insígnias e um Pokémon Nv.100.', 'Dizem que, após 30 vitórias, o altar pode gerar um Ovo do Dialga...'], team: [{ speciesId: 483, level: 100 }], rewardMoney: 25000, rewardGems: 250 },
      { id: 'coronet_se_keeper', name: 'Guardião do Pilar', role: 'guide', x: 26, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['Suprimentos dos escaladores, guardados na sala sudeste. Toma esta Hiper Poção!'], giftItemId: 'hyperpotion' },`,
  `      { speciesId: 208, minLv: 36, maxLv: 42, weight: 20, terrain: 'grass' },
      { speciesId: 436, minLv: 35, maxLv: 41, weight: 20, terrain: 'grass' },
      { speciesId: 67, minLv: 36, maxLv: 41, weight: 15, terrain: 'grass' },
      { speciesId: 95, minLv: 35, maxLv: 40, weight: 15, terrain: 'grass' },
      { speciesId: 74, minLv: 34, maxLv: 40, weight: 20, terrain: 'grass' },
      { speciesId: 307, minLv: 35, maxLv: 41, weight: 10, terrain: 'grass' },`,
  'sinnoh_coronet'));
setParentTile('sinnoh_coronet', 0, 5);
addParentPortal('sinnoh_coronet', `      { x: 0, y: 5, targetZoneId: 'sinnoh_coronet_interior', targetX: 2, targetY: 9, label: 'Entrar → Mt. Coronet (interior)' },`);
addToZoneOrder(['sinnoh_wayward_cave', 'sinnoh_coronet'], 'sinnoh_coronet_interior');

// ================= Kalos: Victory Road =================
insertZone('kalos_league', interiorZone('kalos_victory_road', 'Victory Road de Kalos', 'Kalos · Estrada final da Câmara Radiante', 'kalos', 13, 'kalosVR', CAVE_PAL,
  `[{ x: 4, y: 8, title: 'Victory Road de Kalos', text: 'A estrada final antes da Câmara Radiante. Treinadores de elite guardam cada sala — e nas profundezas, cristais guardam tesouros.' }]`,
  `      { x: 0, y: 9, targetZoneId: 'kalos_league', targetX: 1, targetY: 9, label: 'Sair → Câmara Radiante' },`,
  `      { id: 'kalos_vr_ace', name: 'Ace Trainer Mireille', role: 'trainer', x: 17, y: 9, dir: 'left', sightRange: 3, jacketColor: '#7c2d12', hairColor: '#0f172a', dialogue: ['Só cheguei até aqui com um time de elite. E tu?'], team: [{ speciesId: 681, level: 47 }, { speciesId: 715, level: 48 }], rewardMoney: 4800 },
      { id: 'kalos_vr_keeper', name: 'Guardião da Victory Road', role: 'guide', x: 26, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#e7e5e4', dialogue: ['Suprimentos de liga, guardados na sala sudeste. Toma esta Hiper Poção e boa subida!'], giftItemId: 'hyperpotion' },
      { id: 'kalos_vr_north_keeper', name: 'Sentinela do Norte', role: 'guide', x: 20, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['A Câmara Radiante fica logo acima. Toma esta Hiper Poção, finalista.'], giftItemId: 'hyperpotion' },`,
  `      { speciesId: 532, minLv: 44, maxLv: 49, weight: 25, terrain: 'grass' },
      { speciesId: 621, minLv: 44, maxLv: 49, weight: 20, terrain: 'grass' },
      { speciesId: 660, minLv: 44, maxLv: 49, weight: 20, terrain: 'grass' },
      { speciesId: 42, minLv: 43, maxLv: 48, weight: 20, terrain: 'grass' },
      { speciesId: 303, minLv: 44, maxLv: 49, weight: 15, terrain: 'grass' },`,
  'kalos_league'));
setParentTile('kalos_league', 0, 9);
addParentPortal('kalos_league', `      { x: 0, y: 9, targetZoneId: 'kalos_victory_road', targetX: 2, targetY: 9, label: 'Entrar → Victory Road de Kalos' },`);
addToZoneOrder(['kalos_league', 'kalos_terminus_cave'], 'kalos_victory_road');

// ================= Unova: Victory Road =================
insertZone('unova_league', interiorZone('unova_victory_road', 'Victory Road de Unova', 'Unova · Estrada final do Palácio de N', 'unova', 12, 'unovaVR', CAVE_PAL,
  `[{ x: 4, y: 8, title: 'Victory Road de Unova', text: 'Sob o Palácio, a estrada final de Unova serpenteia por cavernas de cristal. Excadrill e Golurk guardam as profundezas.' }]`,
  `      { x: 0, y: 9, targetZoneId: 'unova_league', targetX: 1, targetY: 9, label: 'Sair → Palácio de Unova' },`,
  `      { id: 'unova_vr_ace', name: 'Ace Trainer Cherif', role: 'trainer', x: 17, y: 9, dir: 'left', sightRange: 3, jacketColor: '#7c2d12', hairColor: '#0f172a', dialogue: ['O Palácio do N fica logo acima. Passa por mim primeiro!'], team: [{ speciesId: 530, level: 48 }, { speciesId: 623, level: 49 }], rewardMoney: 5000 },
      { id: 'unova_vr_keeper', name: 'Guardião da Victory Road', role: 'guide', x: 26, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#e7e5e4', dialogue: ['Suprimentos da liga, guardados no sudeste. Toma esta Hiper Poção!'], giftItemId: 'hyperpotion' },
      { id: 'unova_vr_north_keeper', name: 'Sentinela do Palácio', role: 'guide', x: 20, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['O trono de N fica logo acima. Toma esta Hiper Poção, desafiante.'], giftItemId: 'hyperpotion' },`,
  `      { speciesId: 530, minLv: 46, maxLv: 51, weight: 25, terrain: 'grass' },
      { speciesId: 623, minLv: 46, maxLv: 51, weight: 20, terrain: 'grass' },
      { speciesId: 621, minLv: 45, maxLv: 50, weight: 20, terrain: 'grass' },
      { speciesId: 632, minLv: 45, maxLv: 50, weight: 15, terrain: 'grass' },
      { speciesId: 631, minLv: 45, maxLv: 50, weight: 15, terrain: 'grass' },
      { speciesId: 42, minLv: 44, maxLv: 49, weight: 5, terrain: 'grass' },`,
  'unova_league'));
setParentTile('unova_league', 0, 9);
addParentPortal('unova_league', `      { x: 0, y: 9, targetZoneId: 'unova_victory_road', targetX: 2, targetY: 9, label: 'Entrar → Victory Road de Unova' },`);
addToZoneOrder(['unova_league', 'unova_chargestone'], 'unova_victory_road');

// ================= Alola: Vast Poni Canyon =================
insertZone('alola_poni', interiorZone('alola_vast_poni_canyon', 'Vast Poni Canyon', 'Alola · Cânion sagrado de Poni', 'alola', 13, 'poniCanyon', CAVE_PAL,
  `[{ x: 4, y: 8, title: 'Vast Poni Canyon', text: 'O cânion sagrado de Poni sobe até o altar do guardião. Jangmo-o jovens cantam nas fendas — ouve-se o coro deles das profundezas.' }]`,
  `      { x: 0, y: 9, targetZoneId: 'alola_poni', targetX: 1, targetY: 12, label: 'Sair → Ilha Poni' },`,
  `      { id: 'poni_ace', name: 'Ace Trainer Kala', role: 'trainer', x: 17, y: 9, dir: 'left', sightRange: 3, jacketColor: '#7c2d12', hairColor: '#0f172a', dialogue: ['O cânion testa os herdeiros de Tapu Fini. Meu time não teme o escuro!'], team: [{ speciesId: 783, level: 46 }, { speciesId: 750, level: 47 }], rewardMoney: 4600 },
      { id: 'poni_keeper', name: 'Guardiã do Cânion', role: 'guide', x: 26, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#e7e5e4', dialogue: ['Suprimentos dos peregrinos, guardados no sudeste. Toma esta Hiper Poção!'], giftItemId: 'hyperpotion' },
      { id: 'poni_north_keeper', name: 'Sentinela do Altar', role: 'guide', x: 20, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['O altar de Tapu Fini fica logo acima. Toma esta Hiper Poção e sobe com respeito.'], giftItemId: 'hyperpotion' },`,
  `      { speciesId: 782, minLv: 42, maxLv: 47, weight: 20, terrain: 'grass' },
      { speciesId: 783, minLv: 44, maxLv: 49, weight: 8, terrain: 'grass' },
      { speciesId: 740, minLv: 42, maxLv: 47, weight: 15, terrain: 'grass' },
      { speciesId: 67, minLv: 42, maxLv: 47, weight: 15, terrain: 'grass' },
      { speciesId: 749, minLv: 42, maxLv: 47, weight: 15, terrain: 'grass' },
      { speciesId: 425, minLv: 42, maxLv: 46, weight: 10, terrain: 'grass' },
      { speciesId: 164, minLv: 42, maxLv: 47, weight: 10, terrain: 'grass' },
      { speciesId: 786, minLv: 44, maxLv: 49, weight: 5, terrain: 'grass' },`, 'alola_poni'));
setParentTile('alola_poni', 0, 12);
addParentPortal('alola_poni', `      { x: 0, y: 12, targetZoneId: 'alola_vast_poni_canyon', targetX: 2, targetY: 9, label: 'Entrar → Vast Poni Canyon' },`);
addToZoneOrder(['alola_poni', 'alola_lanakila'], 'alola_vast_poni_canyon');

// ================= Alola: interior do Monte Lanakila =================
insertZone('alola_lanakila', interiorZone('alola_lanakila_interior', 'Monte Lanakila · Interior', 'Alola · Subida gelada à Liga Mundial', 'alola', 13, 'lanakilaInt', CAVE_PAL,
  `[{ x: 4, y: 8, title: 'Monte Lanakila · Interior', text: 'A subida interior do Monte Lanakila testa os finalistas do Grand Trial final. Crabominable e Sneasel guardam as galerias de gelo.' }]`,
  `      { x: 0, y: 9, targetZoneId: 'alola_lanakila', targetX: 1, targetY: 8, label: 'Sair → Monte Lanakila' },`,
  `      { id: 'lanakila_ace', name: 'Elite Trainer Snow', role: 'trainer', x: 18, y: 9, dir: 'left', sightRange: 3, jacketColor: '#7c2d12', hairColor: '#e0f2fe', dialogue: ['A Liga Mundial fica no topo. Prova que sobrevives ao frio primeiro!'], team: [{ speciesId: 740, level: 48 }, { speciesId: 215, level: 47 }], rewardMoney: 4800 },
      { id: 'lanakila_keeper', name: 'Guardião do Gelo', role: 'guide', x: 26, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#e7e5e4', dialogue: ['Suprimentos dos finalistas, guardados no sudeste. Toma esta Hiper Poção!'], giftItemId: 'hyperpotion' },
      { id: 'lanakila_north_keeper', name: 'Sentinela do Pico', role: 'guide', x: 20, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['O pico fica logo acima. Toma esta Hiper Poção e não congeles no caminho!'], giftItemId: 'hyperpotion' },`,
  `      { speciesId: 740, minLv: 46, maxLv: 51, weight: 25, terrain: 'grass' },
      { speciesId: 215, minLv: 45, maxLv: 50, weight: 20, terrain: 'grass' },
      { speciesId: 37, minLv: 44, maxLv: 49, weight: 15, terrain: 'grass' },
      { speciesId: 27, minLv: 44, maxLv: 49, weight: 15, terrain: 'grass' },
      { speciesId: 361, minLv: 45, maxLv: 50, weight: 15, terrain: 'grass' },
      { speciesId: 225, minLv: 44, maxLv: 48, weight: 10, terrain: 'grass' },`,
  'alola_lanakila'));
setParentTile('alola_lanakila', 0, 8);
addParentPortal('alola_lanakila', `      { x: 0, y: 8, targetZoneId: 'alola_lanakila_interior', targetX: 2, targetY: 9, label: 'Entrar → Monte Lanakila (interior)' },`);
addToZoneOrder(['alola_lanakila', 'alola_poni'], 'alola_lanakila_interior');

// ================= Sevii: Ilha 6 (de Five Island, norte) =================
insertZone('sevii_five_island', interiorZone('sevii_six_island', 'Ilha 6 (Six Island)', 'Ilhas Sevii · Ruínas ao norte dos prados', 'kanto', 7, 'sevii6', 'PALETTES.kanto',
  `[{ x: 15, y: 10, title: 'Ilha 6', text: 'Six Island guarda ruínas antigas sob as colinas do norte. Seviper espreitam os destroços — e Zangoose, o rival eterno, caça por aqui em noites de lua cheia (5%).' }]`,
  `      { x: 15, y: 19, targetZoneId: 'sevii_five_island', targetX: 15, targetY: 1, label: 'Sul → Ilha 5 (Meadows)' },
      { x: 16, y: 19, targetZoneId: 'sevii_five_island', targetX: 16, targetY: 1, label: 'Sul → Ilha 5 (Meadows)' },
      { x: 31, y: 9, targetZoneId: 'sevii_seven_island', targetX: 2, targetY: 9, label: 'Leste → Ilha 7 (Seven Island)' },`,
  `      { id: 'six_dock_sailor', name: 'Marinheiro das Ruínas', role: 'guide', x: 17, y: 17, dir: 'down', jacketColor: '#1d4ed8', hairColor: '#78350f', dialogue: ['Bem-vindo à Six Island! As ruínas ao norte escondem Seviper famintos.'] },
      { id: 'six_ruin_trainer', name: 'Exploradora das Ruínas', role: 'trainer', x: 25, y: 7, dir: 'up', sightRange: 3, jacketColor: '#92400e', hairColor: '#451a03', dialogue: ['Escavo as ruínas há meses. Meu Seviper encontrou um tesouro aqui!'], team: [{ speciesId: 336, level: 36 }, { speciesId: 302, level: 35 }], rewardMoney: 3400 },`,
  `      { speciesId: 336, minLv: 34, maxLv: 39, weight: 20, terrain: 'grass' },
      { speciesId: 335, minLv: 35, maxLv: 40, weight: 5, terrain: 'grass' },
      { speciesId: 355, minLv: 33, maxLv: 38, weight: 20, terrain: 'grass' },
      { speciesId: 198, minLv: 33, maxLv: 38, weight: 15, terrain: 'grass' },
      { speciesId: 92, minLv: 33, maxLv: 37, weight: 15, terrain: 'grass' },
      { speciesId: 302, minLv: 34, maxLv: 39, weight: 10, terrain: 'grass' },`,
  'sevii_five_island', false));
setParentTile('sevii_five_island', 15, 0);
setParentTile('sevii_five_island', 16, 0);
addParentPortal('sevii_five_island', `      { x: 15, y: 0, targetZoneId: 'sevii_six_island', targetX: 15, targetY: 18, label: 'Norte → Ilha 6 (Ruínas)' },
      { x: 16, y: 0, targetZoneId: 'sevii_six_island', targetX: 16, targetY: 18, label: 'Norte → Ilha 6 (Ruínas)' },`);
addToZoneOrder(['sevii_five_island', 'sevii_four_island'], 'sevii_six_island');

// ================= Sevii: Ilha 7 (de Six Island, leste; ferry sul p/ Vermilion) =================
insertZone('sevii_six_island', interiorZone('sevii_seven_island', 'Ilha 7 (Seven Island)', 'Ilhas Sevii · Ruínas do Tanque & praia do ferry', 'kanto', 7, 'sevii7', 'PALETTES.kanto',
  `[{ x: 15, y: 10, title: 'Ilha 7', text: 'Seven Island é a jóia remota das Sevii: ruínas ao norte, lagoa ao sudeste e um ferry no sul para Vermilion. Seviper e Zangoose duelam nestas colinas desde tempos antigos.' }]`,
  `      { x: 0, y: 9, targetZoneId: 'sevii_six_island', targetX: 30, targetY: 9, label: 'Oeste → Ilha 6 (Ruínas)' },
      { x: 18, y: 18, targetZoneId: 'kanto_vermilion', targetX: 18, targetY: 16, label: 'Ferry → Vermilion (Seagallop)' },`,
  `      { id: 'seven_dock_sailor', name: 'Marinheiro da Ilha 7', role: 'guide', x: 17, y: 17, dir: 'down', jacketColor: '#1d4ed8', hairColor: '#78350f', dialogue: ['O ferry para Vermilion sai da praia sul. Cuidado: Seviper e Zangoose disputam estas ruínas!'] },
      { id: 'seven_ruin_trainer', name: 'Explorador Rival', role: 'trainer', x: 24, y: 7, dir: 'up', sightRange: 3, jacketColor: '#92400e', hairColor: '#451a03', dialogue: ['Procuro a relíquia das ruínas há anos. Meu Zangoose não vai sair da frente!'], team: [{ speciesId: 335, level: 40 }, { speciesId: 336, level: 41 }], rewardMoney: 3800 },`,
  `      { speciesId: 336, minLv: 36, maxLv: 41, weight: 25, terrain: 'grass' },
      { speciesId: 335, minLv: 36, maxLv: 41, weight: 20, terrain: 'grass' },
      { speciesId: 17, minLv: 35, maxLv: 40, weight: 20, terrain: 'grass' },
      { speciesId: 19, minLv: 35, maxLv: 40, weight: 15, terrain: 'grass' },
      { speciesId: 49, minLv: 36, maxLv: 41, weight: 10, terrain: 'grass' },
      { speciesId: 215, minLv: 36, maxLv: 41, weight: 10, terrain: 'grass' },`,
  'sevii_six_island', false));
addToZoneOrder(['sevii_six_island', 'sevii_five_island'], 'sevii_seven_island');

src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE');
