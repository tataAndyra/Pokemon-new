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
  src = src.slice(0, zs) + block + src.slice(ze);
  console.log(`parent tile ${parentId} (${x},${y}) -> P`);
}
function addParentPortal(parentId: string, portalLine: string) {
  const [zs, ze] = zoneRange(parentId);
  let block = src.slice(zs, ze);
  const pIdx = block.indexOf('portals: [');
  const pEnd = block.indexOf('\n    ],', pIdx);
  must(pIdx >= 0 && pEnd > pIdx, `${parentId} portals`);
  block = block.slice(0, pEnd) + '\n' + portalLine + block.slice(pEnd);
  src = src.slice(0, zs) + block + src.slice(ze);
  console.log(`parent portal added in ${parentId}`);
}
function insertZone(parentId: string, zoneText: string) {
  const [zs] = zoneRange(parentId);
  src = src.slice(0, zs) + zoneText + '\n' + src.slice(zs);
  console.log(`inserted zone before ${parentId}`);
}
function addToZoneOrder(afterId: string, newId: string) {
  const zoIdx = src.indexOf('export const ZONE_ORDER');
  must(zoIdx >= 0, 'ZONE_ORDER');
  const seg = src.slice(zoIdx, zoIdx + 4000);
  const needle = `'${afterId}',`;
  const i = seg.indexOf(needle);
  must(i >= 0, `ZONE_ORDER entry ${afterId}`);
  const abs = zoIdx + i + needle.length;
  src = src.slice(0, abs) + ` '${newId}',` + src.slice(abs);
  console.log(`ZONE_ORDER += ${newId} after ${afterId}`);
}

// ================= Sinnoh: Caverna Wayward (de sinnoh_coronet, borda oeste) =================
insertZone('sinnoh_coronet', `  sinnoh_wayward_cave: {
    id: 'sinnoh_wayward_cave', name: 'Caverna Wayward', subtitle: 'Sinnoh · Túnel sob a Mt. Coronet (Rota 206)',
    region: 'sinnoh', width: 32, height: 20, requiredBadges: 8,
    palette: { ...KANTO_CAVE_PALETTE },
    ${tilesLiteral(ROWS['wayward'])}
    buildings: [],
    signs: [{ x: 5, y: 10, title: 'Caverna Wayward', text: 'Um túnel esquecido sob a Mt. Coronet. Na sala profunda ao norte, um brilho azul raro aparece entre as Pedras... Gible!' }],
    portals: [
      { x: 0, y: 9, targetZoneId: 'sinnoh_coronet', targetX: 1, targetY: 10, label: 'Sair → Mt. Coronet' },
      { x: 0, y: 10, targetZoneId: 'sinnoh_coronet', targetX: 1, targetY: 10, label: 'Sair → Mt. Coronet' },
    ],
    npcs: [
      { id: 'wayward_hiker', name: 'Montanhista Rocha', role: 'trainer', x: 18, y: 9, dir: 'left', sightRange: 3, jacketColor: '#b45309', hairColor: '#292524', dialogue: ['Os Bronzor daqui brilham como espelhos no escuro!'], team: [{ speciesId: 74, level: 22 }, { speciesId: 95, level: 23 }], rewardMoney: 2400 },
      { id: 'wayward_keeper', name: 'Guardião Wayward', role: 'guide', x: 20, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['A sala profunda guarda o brilho dos Gible... Toma esta Hiper Poção e procura com paciência.'], giftItemId: 'hyperpotion' },
      { id: 'wayward_south_keeper', name: 'Espeleólogo Perdido', role: 'guide', x: 3, y: 17, dir: 'right', jacketColor: '#57534e', hairColor: '#78350f', dialogue: ['Desci pelo ramo sul e perdi a saída! Toma esta Super Poção... e me empresta tua lamparina na volta.'], giftItemId: 'superpotion' },
    ],
    wildPool: [
      { speciesId: 41, minLv: 20, maxLv: 24, weight: 30, terrain: 'grass' },
      { speciesId: 74, minLv: 20, maxLv: 24, weight: 25, terrain: 'grass' },
      { speciesId: 95, minLv: 21, maxLv: 25, weight: 15, terrain: 'grass' },
      { speciesId: 436, minLv: 20, maxLv: 24, weight: 20, terrain: 'grass' },
      { speciesId: 443, minLv: 22, maxLv: 26, weight: 5, terrain: 'grass' },
      { speciesId: 35, minLv: 20, maxLv: 24, weight: 5, terrain: 'grass' },
    ],
    isInterior: true, parentZoneId: 'sinnoh_coronet',
  } as WorldMapZone,`);
setParentTile('sinnoh_coronet', 0, 10);
addParentPortal('sinnoh_coronet', `      { x: 0, y: 10, targetZoneId: 'sinnoh_wayward_cave', targetX: 2, targetY: 9, label: 'Entrar → Caverna Wayward (Rota 206)' },`);
addToZoneOrder('sinnoh_coronet', 'sinnoh_wayward_cave');

// ================= Kalos: Caverna Connecting (de kalos_route5, borda sul) =================
insertZone('kalos_route5', `  kalos_connecting_cave: {
    id: 'kalos_connecting_cave', name: 'Caverna Connecting', subtitle: 'Kalos · Túnel entre a Rota 5 e Lumiose',
    region: 'kalos', width: 32, height: 20, requiredBadges: 12,
    palette: { ...KANTO_CAVE_PALETTE },
    ${tilesLiteral(ROWS['connecting'])}
    buildings: [],
    signs: [{ x: 13, y: 3, title: 'Caverna Connecting', text: 'Um túnel natural sob a Rota 5. Axew jovens roçam as paredes de cristal — e um brilho raro aparece nas profundezas do sudeste.' }],
    portals: [
      { x: 15, y: 0, targetZoneId: 'kalos_route5', targetX: 15, targetY: 18, label: 'Sair → Rota 5' },
      { x: 16, y: 0, targetZoneId: 'kalos_route5', targetX: 16, targetY: 18, label: 'Sair → Rota 5' },
    ],
    npcs: [
      { id: 'connecting_backpacker', name: 'Mochileira Lina', role: 'trainer', x: 5, y: 11, dir: 'right', sightRange: 3, jacketColor: '#16a34a', hairColor: '#78350f', hairStyle: 'long', dialogue: ['Meu Axew está quase evoluindo! As paredes daqui são o lar perfeito dele.'], team: [{ speciesId: 293, level: 25 }, { speciesId: 610, level: 26 }], rewardMoney: 2600 },
      { id: 'connecting_axial_researcher', name: 'Pesquisador de Fósseis', role: 'guide', x: 27, y: 15, dir: 'left', jacketColor: '#fef3c7', hairColor: '#d6d3d1', hairStyle: 'long', jacketStyle: 'coat', dialogue: ['Os Axew desta sala profunda guardam os cristais antigos. Sem pressa, pequeno explorador.'] },
      { id: 'connecting_ne_keeper', name: 'Guardiã da Caverna', role: 'guide', x: 28, y: 1, dir: 'down', jacketColor: '#57534e', hairColor: '#451a03', dialogue: ['Guardo suprimentos no ramo nordeste. Toma esta Super Poção!'], giftItemId: 'superpotion' },
    ],
    wildPool: [
      { speciesId: 610, minLv: 24, maxLv: 28, weight: 20, terrain: 'grass' },
      { speciesId: 293, minLv: 24, maxLv: 28, weight: 25, terrain: 'grass' },
      { speciesId: 41, minLv: 23, maxLv: 27, weight: 25, terrain: 'grass' },
      { speciesId: 74, minLv: 23, maxLv: 27, weight: 15, terrain: 'grass' },
      { speciesId: 95, minLv: 25, maxLv: 29, weight: 10, terrain: 'grass' },
      { speciesId: 307, minLv: 25, maxLv: 29, weight: 5, terrain: 'grass' },
    ],
    isInterior: true, parentZoneId: 'kalos_route5',
  } as WorldMapZone,`);
setParentTile('kalos_route5', 15, 19);
setParentTile('kalos_route5', 16, 19);
addParentPortal('kalos_route5', `      { x: 15, y: 19, targetZoneId: 'kalos_connecting_cave', targetX: 15, targetY: 1, label: 'Entrar → Caverna Connecting' },
      { x: 16, y: 19, targetZoneId: 'kalos_connecting_cave', targetX: 16, targetY: 1, label: 'Entrar → Caverna Connecting' },`);
addToZoneOrder('kalos_route5', 'kalos_connecting_cave');

// ================= Alola: Caverna Verdant (de alola_melemele, borda leste) =================
insertZone('alola_melemele', `  alola_verdant_cavern: {
    id: 'alola_verdant_cavern', name: 'Caverna Verdant', subtitle: 'Alola · Caverna do Trial de Ilima (Melemele)',
    region: 'alola', width: 32, height: 20, requiredBadges: 13,
    palette: { ...KANTO_CAVE_PALETTE },
    ${tilesLiteral(ROWS['verdant'])}
    buildings: [],
    signs: [{ x: 4, y: 8, title: 'Caverna Verdant', text: 'A caverna do Trial da Ilha Melemele. Capitao Ilima aguarda na sala profunda — traga suprimentos, os Yungoos famintos rondam as galerias.' }],
    portals: [
      { x: 0, y: 9, targetZoneId: 'alola_melemele', targetX: 30, targetY: 7, label: 'Sair → Ilha Melemele' },
    ],
    npcs: [
      { id: 'verdant_camper', name: 'Campista Poke', role: 'trainer', x: 19, y: 9, dir: 'left', sightRange: 3, jacketColor: '#16a34a', hairColor: '#78350f', dialogue: ['Estou fazendo o Trial do Ilima! Meus Yungoos são famintos como eu!'], team: [{ speciesId: 735, level: 11 }, { speciesId: 19, level: 12 }], rewardMoney: 900 },
      { id: 'verdant_ilima', name: 'Capitão Ilima', role: 'guide', x: 23, y: 2, dir: 'down', jacketColor: '#ec4899', hairColor: '#78350f', hairStyle: 'long', dialogue: ['Bem-vindo à Caverna Verdant! No Trial normal, voce deve fotografar o Totem Gumshoos... Toma esta Super Poção e segue com coração valente.'], giftItemId: 'superpotion' },
      { id: 'verdant_south_keeper', name: 'Mochileira do Trial', role: 'guide', x: 16, y: 17, dir: 'up', jacketColor: '#57534e', hairColor: '#451a03', dialogue: ['Perdi-me no ramo sul durante o trial... Toma esta Great Ball, ela me salvou dos Yungoos!'], giftItemId: 'greatball' },
    ],
    wildPool: [
      { speciesId: 735, minLv: 10, maxLv: 13, weight: 30, terrain: 'grass' },
      { speciesId: 19, minLv: 10, maxLv: 13, weight: 25, terrain: 'grass' },
      { speciesId: 21, minLv: 10, maxLv: 13, weight: 15, terrain: 'grass' },
      { speciesId: 14, minLv: 10, maxLv: 12, weight: 12, terrain: 'grass' },
      { speciesId: 13, minLv: 11, maxLv: 13, weight: 8, terrain: 'grass' },
      { speciesId: 731, minLv: 10, maxLv: 13, weight: 10, terrain: 'grass' },
    ],
    isInterior: true, parentZoneId: 'alola_melemele',
  } as WorldMapZone,`);
setParentTile('alola_melemele', 31, 7);
addParentPortal('alola_melemele', `      { x: 31, y: 7, targetZoneId: 'alola_verdant_cavern', targetX: 2, targetY: 9, label: 'Entrar → Caverna Verdant (Trial)' },`);
addToZoneOrder('alola_melemele', 'alola_verdant_cavern');

src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE');
