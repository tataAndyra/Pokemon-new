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
  const seg = src.slice(zoIdx, zoIdx + 6000);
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

// ================= Sinnoh: Oreburgh Mine =================
insertZone('sinnoh_oreburgh', `  sinnoh_oreburgh_mine: {
    id: 'sinnoh_oreburgh_mine', name: 'Mina de Oreburgh', subtitle: 'Sinnoh · Mina subterrânea ao sul de Oreburgh City',
    region: 'sinnoh', width: 32, height: 20, requiredBadges: 2,
    palette: { ...KANTO_CAVE_PALETTE },
    ${tilesLiteral(ROWS['oreburghMine'])}
    buildings: [],
    signs: [{ x: 15, y: 16, title: 'Mina de Oreburgh', text: 'A mina ativa de Oreburgh! Cranidos e Shieldon fossilizados (10% cada) dormem nas galerias profundas — os fósseis de Sinnoh nasceram aqui.' }],
    portals: [
      { x: 15, y: 0, targetZoneId: 'sinnoh_oreburgh', targetX: 11, targetY: 1, label: 'Sair → Oreburgh City' },
      { x: 16, y: 0, targetZoneId: 'sinnoh_oreburgh', targetX: 12, targetY: 1, label: 'Sair → Oreburgh City' },
    ],
    npcs: [
      { id: 'mine_miner', name: 'Minerador Tato', role: 'trainer', x: 8, y: 8, dir: 'down', sightRange: 3, jacketColor: '#78350f', hairColor: '#292524', dialogue: ['Escavo esta mina desde menino! Meus Geodude acharam um Cranidos ontem!'], team: [{ speciesId: 74, level: 12 }, { speciesId: 66, level: 13 }], rewardMoney: 1300 },
      { id: 'mine_ne_keeper', name: 'Minerador Chefe', role: 'guide', x: 27, y: 5, dir: 'left', jacketColor: '#57534e', hairColor: '#78350f', dialogue: ['A sala profunda do nordeste guarda suprimentos da mina. Toma esta Hiper Poção!'], giftItemId: 'hyperpotion' },
      { id: 'mine_nw_keeper', name: 'Garimpeiro Neto', role: 'guide', x: 5, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['Achei esta Super Poção na galeria noroeste. Toma-a, garimpeiro!'], giftItemId: 'superpotion' },
    ],
    wildPool: [
      { speciesId: 74, minLv: 11, maxLv: 15, weight: 30, terrain: 'grass' },
      { speciesId: 41, minLv: 11, maxLv: 15, weight: 20, terrain: 'grass' },
      { speciesId: 95, minLv: 12, maxLv: 16, weight: 15, terrain: 'grass' },
      { speciesId: 66, minLv: 11, maxLv: 15, weight: 10, terrain: 'grass' },
      { speciesId: 408, minLv: 12, maxLv: 16, weight: 10, terrain: 'grass' },
      { speciesId: 410, minLv: 12, maxLv: 16, weight: 10, terrain: 'grass' },
      { speciesId: 436, minLv: 11, maxLv: 15, weight: 5, terrain: 'grass' },
    ],
    isInterior: true, parentZoneId: 'sinnoh_oreburgh',
  } as WorldMapZone,`);
setParentTile('sinnoh_oreburgh', 11, 17);
setParentTile('sinnoh_oreburgh', 12, 17);
addParentPortal('sinnoh_oreburgh', `      { x: 11, y: 17, targetZoneId: 'sinnoh_oreburgh_mine', targetX: 15, targetY: 17, label: 'Entrar → Mina de Oreburgh' },
      { x: 12, y: 17, targetZoneId: 'sinnoh_oreburgh_mine', targetX: 15, targetY: 17, label: 'Entrar → Mina de Oreburgh' },`);
addToZoneOrder(['sinnoh_oreburgh_gate', 'sinnoh_coronet'], 'sinnoh_oreburgh_mine');

// ================= Kalos: Caverna Terminus =================
insertZone('kalos_snowbelle', `  kalos_terminus_cave: {
    id: 'kalos_terminus_cave', name: 'Caverna Terminus', subtitle: 'Kalos · Labirinto sob Snowbelle (Rota 22)',
    region: 'kalos', width: 32, height: 20, requiredBadges: 13,
    palette: { ...KANTO_CAVE_PALETTE },
    ${tilesLiteral(ROWS['terminus'])}
    buildings: [],
    signs: [{ x: 4, y: 8, title: 'Caverna Terminus', text: 'O coração gelado de Kalos pulsa nestes túneis. Uma célula de Zygarde foi vista nas profundezas do norte — diz a lenda que o Guardião do Equilíbrio dorme aqui.' }],
    portals: [
      { x: 0, y: 9, targetZoneId: 'kalos_snowbelle', targetX: 1, targetY: 10, label: 'Sair → Snowbelle City' },
    ],
    npcs: [
      { id: 'terminus_ace', name: 'Ace Trainer Colette', role: 'trainer', x: 18, y: 9, dir: 'left', sightRange: 3, jacketColor: '#1d4ed8', hairColor: '#e7e5e4', dialogue: ['Os Avalugg desta caverna são fortalezas vivas! Prova se és digno da sala norte.'], team: [{ speciesId: 713, level: 48 }, { speciesId: 715, level: 47 }], rewardMoney: 4200 },
      { id: 'terminus_zygarde_keeper', name: 'Guardiã de Terminus', role: 'guide', x: 22, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#e2e8f0', hairStyle: 'long', dialogue: ['A célula de Zygarde brilha nesta sala... Toma esta Hiper Poção e respeita o Equilíbrio.'], giftItemId: 'hyperpotion' },
      { id: 'terminus_se_keeper', name: 'Alpinista do Fundo', role: 'guide', x: 27, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#78350f', dialogue: ['Guardo suprimentos na sala profunda do sudeste. Toma esta Super Poção!'], giftItemId: 'superpotion' },
    ],
    wildPool: [
      { speciesId: 712, minLv: 43, maxLv: 48, weight: 30, terrain: 'grass' },
      { speciesId: 713, minLv: 44, maxLv: 49, weight: 20, terrain: 'grass' },
      { speciesId: 715, minLv: 44, maxLv: 49, weight: 15, terrain: 'grass' },
      { speciesId: 680, minLv: 43, maxLv: 48, weight: 15, terrain: 'grass' },
      { speciesId: 707, minLv: 43, maxLv: 47, weight: 10, terrain: 'grass' },
      { speciesId: 718, minLv: 48, maxLv: 52, weight: 3, terrain: 'grass' },
    ],
    isInterior: true, parentZoneId: 'kalos_snowbelle',
  } as WorldMapZone,`);
setParentTile('kalos_snowbelle', 0, 10);
addParentPortal('kalos_snowbelle', `      { x: 0, y: 10, targetZoneId: 'kalos_terminus_cave', targetX: 2, targetY: 9, label: 'Entrar → Caverna Terminus' },`);
addToZoneOrder(['kalos_snowbelle', 'kalos_glittering_cave'], 'kalos_terminus_cave');

// ================= Alola: Túnel do Diglett =================
insertZone('alola_route1', `  alola_diglett_tunnel: {
    id: 'alola_diglett_tunnel', name: 'Túnel do Diglett', subtitle: 'Alola · Túnel sob a Ilha Melemele',
    region: 'alola', width: 32, height: 20, requiredBadges: 0,
    palette: { ...KANTO_CAVE_PALETTE },
    ${tilesLiteral(ROWS['diglettTunnel'])}
    buildings: [],
    signs: [{ x: 4, y: 8, title: 'Túnel do Diglett', text: 'Diglett e Dugtrio cavaram esta passagem sob Melemele com suas próprias patas. Ouça o chão vibrar nas salas profundas — os Dugtrio cantam em coro.' }],
    portals: [
      { x: 0, y: 9, targetZoneId: 'alola_route1', targetX: 18, targetY: 10, label: 'Sair → Rota 1' },
    ],
    npcs: [
      { id: 'diglett_tunnel_backpacker', name: 'Mochileiro Kaki', role: 'trainer', x: 18, y: 9, dir: 'left', sightRange: 3, jacketColor: '#16a34a', hairColor: '#78350f', dialogue: ['Meu Dugtrio cava mais rápido que qualquer escavadeira!'], team: [{ speciesId: 50, level: 16 }, { speciesId: 51, level: 17 }], rewardMoney: 1500 },
      { id: 'diglett_tunnel_keeper', name: 'Guardião do Túnel', role: 'guide', x: 22, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['Os Dugtrio guardam esta sala norte e o tesouro dela: toma esta Hiper Poção!'], giftItemId: 'hyperpotion' },
      { id: 'diglett_tunnel_se_keeper', name: 'Mochileira do Túnel', role: 'guide', x: 27, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#451a03', dialogue: ['Perdi-me nas galerias do sudeste... Toma esta Super Poção e sai daqui antes dos Dugtrio!'], giftItemId: 'superpotion' },
    ],
    wildPool: [
      { speciesId: 50, minLv: 14, maxLv: 18, weight: 40, terrain: 'grass' },
      { speciesId: 51, minLv: 16, maxLv: 20, weight: 15, terrain: 'grass' },
      { speciesId: 41, minLv: 14, maxLv: 18, weight: 20, terrain: 'grass' },
      { speciesId: 74, minLv: 14, maxLv: 18, weight: 15, terrain: 'grass' },
      { speciesId: 95, minLv: 15, maxLv: 19, weight: 10, terrain: 'grass' },
    ],
    isInterior: true, parentZoneId: 'alola_route1',
  } as WorldMapZone,`);
setParentTile('alola_route1', 19, 10);
addParentPortal('alola_route1', `      { x: 19, y: 10, targetZoneId: 'alola_diglett_tunnel', targetX: 2, targetY: 9, label: 'Entrar → Túnel do Diglett' },`);
addToZoneOrder(['alola_route1', 'alola_verdant_cavern'], 'alola_diglett_tunnel');

// ================= Sevii: Ilha 4 (de Three Island, leste + ferry sul) =================
insertZone('sevii_three_island', `  sevii_four_island: {
    id: 'sevii_four_island', name: 'Ilha 4 (Four Island)', subtitle: 'Ilhas Sevii · Praia do Tesouro & Lagoa',
    region: 'kanto', width: 32, height: 20, requiredBadges: 7,
    palette: PALETTES.kanto,
    ${tilesLiteral(ROWS['sevii4'])}
    buildings: [],
    signs: [{ x: 15, y: 10, title: 'Ilha 4', text: 'Four Island, a ilha do tesouro! Na lagoa leste, Heracross raros (5%) escondem-se entre as pedras. Ao norte, o caminho leva à Ilha 5.' }],
    portals: [
      { x: 0, y: 9, targetZoneId: 'sevii_three_island', targetX: 30, targetY: 7, label: 'Oeste → Ilha 3 (Ponte Bond)' },
      { x: 15, y: 0, targetZoneId: 'sevii_five_island', targetX: 15, targetY: 18, label: 'Norte → Ilha 5 (Meadows)' },
      { x: 16, y: 0, targetZoneId: 'sevii_five_island', targetX: 16, targetY: 18, label: 'Norte → Ilha 5 (Meadows)' },
      { x: 12, y: 19, targetZoneId: 'sevii_three_island', targetX: 15, targetY: 17, label: 'Ferry → Ilha 3' },
      { x: 13, y: 19, targetZoneId: 'sevii_three_island', targetX: 15, targetY: 17, label: 'Ferry → Ilha 3' },
    ],
    npcs: [
      { id: 'four_dock_sailor', name: 'Marinheiro da Ilha 4', role: 'guide', x: 17, y: 16, dir: 'down', jacketColor: '#1d4ed8', hairColor: '#78350f', dialogue: ['Bem-vindo à Four Island! A lagoa leste guarda tesouros... e Heracross. Cuidado com as garras!'] },
      { id: 'four_treasure_hunter', name: 'Caçador de Tesouros', role: 'trainer', x: 27, y: 10, dir: 'left', sightRange: 3, jacketColor: '#92400e', hairColor: '#451a03', dialogue: ['O tesouro perdido da lagoa alimenta meu Heracross!'], team: [{ speciesId: 214, level: 31 }, { speciesId: 119, level: 30 }], rewardMoney: 3200 },
    ],
    wildPool: [
      { speciesId: 16, minLv: 28, maxLv: 34, weight: 25, terrain: 'grass' },
      { speciesId: 19, minLv: 28, maxLv: 33, weight: 20, terrain: 'grass' },
      { speciesId: 21, minLv: 28, maxLv: 33, weight: 20, terrain: 'grass' },
      { speciesId: 43, minLv: 28, maxLv: 33, weight: 15, terrain: 'grass' },
      { speciesId: 119, minLv: 29, maxLv: 34, weight: 15, terrain: 'water' },
      { speciesId: 214, minLv: 30, maxLv: 35, weight: 5, terrain: 'grass' },
    ],
    isInterior: false, parentZoneId: 'sevii_three_island',
  } as WorldMapZone,`);
setParentTile('sevii_three_island', 31, 7);
setParentTile('sevii_three_island', 14, 18);
addParentPortal('sevii_three_island', `      { x: 31, y: 7, targetZoneId: 'sevii_four_island', targetX: 2, targetY: 9, label: 'Leste → Ilha 4 (Four Island)' },
      { x: 14, y: 18, targetZoneId: 'sevii_four_island', targetX: 15, targetY: 17, label: 'Ferry → Ilha 4' },`);
addToZoneOrder(['sevii_three_island', 'sevii_two_island'], 'sevii_four_island');

// ================= Sevii: Ilha 5 (de Four Island, norte) =================
insertZone('sevii_four_island', `  sevii_five_island: {
    id: 'sevii_five_island', name: 'Ilha 5 (Five Island)', subtitle: 'Ilhas Sevii · Prados floridos & lago sereno',
    region: 'kanto', width: 32, height: 20, requiredBadges: 7,
    palette: PALETTES.kanto,
    ${tilesLiteral(ROWS['sevii5'])}
    buildings: [],
    signs: [{ x: 15, y: 10, title: 'Ilha 5', text: 'Five Island Meadows: prados altos onde Venonat fazem serenata ao luar. O lago do oeste guarda Golduck raros.' }],
    portals: [
      { x: 15, y: 19, targetZoneId: 'sevii_four_island', targetX: 15, targetY: 1, label: 'Sul → Ilha 4' },
      { x: 16, y: 19, targetZoneId: 'sevii_four_island', targetX: 16, targetY: 1, label: 'Sul → Ilha 4' },
    ],
    npcs: [
      { id: 'five_dock_sailor', name: 'Marinheiro dos Prados', role: 'guide', x: 17, y: 17, dir: 'down', jacketColor: '#1d4ed8', hairColor: '#78350f', dialogue: ['Bem-vindo à Five Island! Os prados do nordeste escondem Tangela raros.'] },
      { id: 'five_meadow_girl', name: 'Garota dos Prados', role: 'trainer', x: 10, y: 5, dir: 'down', sightRange: 3, jacketColor: '#ec4899', hairColor: '#451a03', hairStyle: 'long', dialogue: ['Meus Venonat cantam para as flores todas as noites!'], team: [{ speciesId: 48, level: 30 }, { speciesId: 167, level: 31 }], rewardMoney: 3000 },
    ],
    wildPool: [
      { speciesId: 48, minLv: 30, maxLv: 35, weight: 20, terrain: 'grass' },
      { speciesId: 167, minLv: 30, maxLv: 35, weight: 20, terrain: 'grass' },
      { speciesId: 92, minLv: 30, maxLv: 34, weight: 15, terrain: 'grass' },
      { speciesId: 54, minLv: 30, maxLv: 34, weight: 15, terrain: 'grass' },
      { speciesId: 114, minLv: 31, maxLv: 36, weight: 12, terrain: 'grass' },
      { speciesId: 55, minLv: 31, maxLv: 36, weight: 8, terrain: 'water' },
    ],
    isInterior: false, parentZoneId: 'sevii_four_island',
  } as WorldMapZone,`);
addToZoneOrder(['sevii_four_island', 'sevii_three_island'], 'sevii_five_island');

src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE');
