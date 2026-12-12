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
function interiorZone(id: string, name: string, subtitle: string, region: string, badges: number, rowKey: string, signs: string, portals: string, npcs: string, pool: string, parentId: string): string {
  return `  ${id}: {
    id: '${id}', name: '${name}', subtitle: '${subtitle}',
    region: '${region}', width: 32, height: 20, requiredBadges: ${badges},
    palette: { ...KANTO_CAVE_PALETTE },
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
    isInterior: true, parentZoneId: '${parentId}',
  } as WorldMapZone,`;
}

// ================= Unova: Mistralton Cave =================
insertZone('unova_mistralton', interiorZone('unova_mistralton_cave', 'Caverna Mistralton', 'Unova · Caverna sob a Rota 6', 'unova', 11, 'mistraltonCave',
  `[{ x: 15, y: 16, title: 'Caverna Mistralton', text: 'Boldore e Woobat roçam os cristais desta caverna sob Mistralton. Na sala norte, um brilho azul sinaliza a presença do lendário Cobalion.' }]`,
  `      { x: 15, y: 19, targetZoneId: 'unova_mistralton', targetX: 7, targetY: 11, label: 'Sair → Mistralton City' },
      { x: 16, y: 19, targetZoneId: 'unova_mistralton', targetX: 7, targetY: 11, label: 'Sair → Mistralton City' },`,
  `      { id: 'mistralton_hiker', name: 'Montanhista Otto', role: 'trainer', x: 9, y: 8, dir: 'down', sightRange: 3, jacketColor: '#b45309', hairColor: '#292524', dialogue: ['Os Aron desta caverna escavam como máquinas!'], team: [{ speciesId: 304, level: 31 }, { speciesId: 525, level: 32 }], rewardMoney: 2800 },
      { id: 'mistralton_cobalion_keeper', name: 'Guardiã dos Espadachins', role: 'guide', x: 15, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#e7e5e4', dialogue: ['Cobalion, o Espadachim da Justiça, foi visto nesta sala norte em noites de lua cheia. Toma esta Hiper Poção e respeita o mestre.'], giftItemId: 'hyperpotion' },
      { id: 'mistralton_ne_keeper', name: 'Pesquisador da Caverna', role: 'guide', x: 26, y: 5, dir: 'left', jacketColor: '#fef3c7', hairColor: '#292524', dialogue: ['Suprimentos de pesquisa no canto nordeste. Toma esta Super Poção!'], giftItemId: 'superpotion' },`,
  `      { speciesId: 525, minLv: 28, maxLv: 32, weight: 30, terrain: 'grass' },
      { speciesId: 527, minLv: 28, maxLv: 31, weight: 25, terrain: 'grass' },
      { speciesId: 304, minLv: 28, maxLv: 32, weight: 20, terrain: 'grass' },
      { speciesId: 610, minLv: 30, maxLv: 34, weight: 10, terrain: 'grass' },
      { speciesId: 529, minLv: 28, maxLv: 32, weight: 10, terrain: 'grass' },`,
  'unova_mistralton'));
setParentTile('unova_mistralton', 7, 10);
addParentPortal('unova_mistralton', `      { x: 7, y: 10, targetZoneId: 'unova_mistralton_cave', targetX: 15, targetY: 17, label: 'Entrar → Caverna Mistralton' },`);
addToZoneOrder(['unova_mistralton', 'unova_chargestone'], 'unova_mistralton_cave');

// ================= Unova: Twist Mountain =================
insertZone('unova_icirrus', interiorZone('unova_twist_mountain', 'Twist Mountain', 'Unova · Montanha em espiral de Icirrus', 'unova', 12, 'twistMountain',
  `[{ x: 15, y: 16, title: 'Twist Mountain', text: 'A montanha torcida de Icirrus sobe em espiral por galerias invertidas. Cryogonal raros (8%) flutuam nas câmaras frias do nordeste.' }]`,
  `      { x: 15, y: 19, targetZoneId: 'unova_icirrus', targetX: 15, targetY: 17, label: 'Sair → Icirrus City' },
      { x: 16, y: 19, targetZoneId: 'unova_icirrus', targetX: 15, targetY: 17, label: 'Sair → Icirrus City' },`,
  `      { id: 'twist_worker', name: 'Trabalhadora Helga', role: 'trainer', x: 9, y: 8, dir: 'down', sightRange: 3, jacketColor: '#78350f', hairColor: '#292524', dialogue: ['Os Boldore desta montanha retorcida adoram escalar de cabeça para baixo!'], team: [{ speciesId: 525, level: 33 }, { speciesId: 532, level: 34 }], rewardMoney: 3100 },
      { id: 'twist_north_keeper', name: 'Guardião da Espiral', role: 'guide', x: 15, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#e7e5e4', dialogue: ['O topo da espiral guarda suprimentos dos trabalhadores. Toma esta Hiper Poção!'], giftItemId: 'hyperpotion' },
      { id: 'twist_ne_keeper', name: 'Trabalhador do Nordeste', role: 'guide', x: 26, y: 5, dir: 'left', jacketColor: '#57534e', hairColor: '#78350f', dialogue: ['Achei esta Super Poção cavando no nordeste. Leva-a!'], giftItemId: 'superpotion' },`,
  `      { speciesId: 525, minLv: 32, maxLv: 37, weight: 25, terrain: 'grass' },
      { speciesId: 532, minLv: 32, maxLv: 37, weight: 20, terrain: 'grass' },
      { speciesId: 613, minLv: 32, maxLv: 36, weight: 15, terrain: 'grass' },
      { speciesId: 614, minLv: 33, maxLv: 38, weight: 10, terrain: 'grass' },
      { speciesId: 615, minLv: 34, maxLv: 38, weight: 8, terrain: 'grass' },
      { speciesId: 74, minLv: 31, maxLv: 36, weight: 15, terrain: 'grass' },`,
  'unova_icirrus'));
setParentTile('unova_icirrus', 15, 16);
addParentPortal('unova_icirrus', `      { x: 15, y: 16, targetZoneId: 'unova_twist_mountain', targetX: 15, targetY: 17, label: 'Entrar → Twist Mountain' },`);
addToZoneOrder(['unova_icirrus', 'unova_nimbasa'], 'unova_twist_mountain');

// ================= Sevii: Icefall Cave 1F (de Four Island, canto NW) =================
insertZone('sevii_four_island', interiorZone('sevii_icefall_cave_1f', 'Caverna Icefall · 1F', 'Ilhas Sevii · Caverna gelada da Ilha 4', 'kanto', 7, 'icefall1',
  `[{ x: 15, y: 16, title: 'Caverna Icefall · 1F', text: 'Um labirinto de gelo sob a Four Island. As escadas do nordeste descem ao B1F, onde a Elite Four Lorelei foi vista conversando com os Rockets...' }]`,
  `      { x: 15, y: 19, targetZoneId: 'sevii_four_island', targetX: 2, targetY: 2, label: 'Sair → Ilha 4' },
      { x: 16, y: 19, targetZoneId: 'sevii_four_island', targetX: 2, targetY: 2, label: 'Sair → Ilha 4' },
      { x: 28, y: 4, targetZoneId: 'sevii_icefall_cave_b1f', targetX: 2, targetY: 9, label: 'Descer → B1F' },`,
  `      { id: 'icefall_hiker', name: 'Montanhista Freya', role: 'trainer', x: 12, y: 8, dir: 'down', sightRange: 3, jacketColor: '#b45309', hairColor: '#292524', dialogue: ['O gelo desta caverna canta quando o vento passa! Meus Seel adoram.'], team: [{ speciesId: 86, level: 32 }, { speciesId: 220, level: 33 }], rewardMoney: 3000 },
      { id: 'icefall_north_keeper', name: 'Guardiã do Gelo', role: 'guide', x: 15, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#e0f2fe', dialogue: ['Suprimentos dos escaladores, guardados ao norte. Toma esta Hiper Poção!'], giftItemId: 'hyperpotion' },`,
  `      { speciesId: 86, minLv: 30, maxLv: 34, weight: 30, terrain: 'grass' },
      { speciesId: 220, minLv: 30, maxLv: 34, weight: 25, terrain: 'grass' },
      { speciesId: 41, minLv: 28, maxLv: 32, weight: 20, terrain: 'grass' },
      { speciesId: 42, minLv: 32, maxLv: 36, weight: 10, terrain: 'grass' },`,
  'sevii_four_island'));
setParentTile('sevii_four_island', 2, 1);
addParentPortal('sevii_four_island', `      { x: 2, y: 1, targetZoneId: 'sevii_icefall_cave_1f', targetX: 15, targetY: 17, label: 'Entrar → Caverna Icefall' },`);
addToZoneOrder(['sevii_four_island', 'sevii_three_island'], 'sevii_icefall_cave_1f');

// ================= Sevii: Icefall Cave B1F (Lorelei) =================
insertZone('sevii_icefall_cave_1f', interiorZone('sevii_icefall_cave_b1f', 'Caverna Icefall · B1F', 'Ilhas Sevii · Profundidade gelada & Lorelei', 'kanto', 7, 'icefallB1',
  `[{ x: 5, y: 10, title: 'Caverna Icefall · B1F', text: 'A profundidade gelada da Icefall. Um lago escuro reflete a luz das lanternas — e uma voz feminina canta ao norte, entre os Dewgong.' }]`,
  `      { x: 0, y: 9, targetZoneId: 'sevii_icefall_cave_1f', targetX: 28, targetY: 5, label: 'Subir → 1F' },
      { x: 26, y: 1, targetZoneId: 'sevii_icefall_cave_1f', targetX: 27, targetY: 4, label: 'Subir → 1F (escada leste)' },`,
  `      { id: 'icefall_lorelei', name: 'Lorelei', role: 'trainer', x: 23, y: 2, dir: 'down', sightRange: 3, jacketColor: '#2563eb', hairColor: '#e7e5e4', hairStyle: 'long', jacketStyle: 'kimono', dialogue: ['Bem-vindo à Icefall, viajante. Os Rockets que me procuram fugiram quando meu Dewgong cantou. Queres batalhar contra a Elite Four?'], team: [{ speciesId: 364, level: 41 }, { speciesId: 87, level: 42 }], rewardMoney: 9000 },
      { id: 'icefall_b1_keeper', name: 'Guardião do B1F', role: 'guide', x: 26, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['Oferendas da Elite Four, guardadas no sudeste. Toma esta Hiper Poção!'], giftItemId: 'hyperpotion' },`,
  `      { speciesId: 215, minLv: 34, maxLv: 38, weight: 20, terrain: 'grass' },
      { speciesId: 225, minLv: 34, maxLv: 38, weight: 20, terrain: 'grass' },
      { speciesId: 124, minLv: 36, maxLv: 40, weight: 10, terrain: 'grass' },
      { speciesId: 86, minLv: 33, maxLv: 37, weight: 25, terrain: 'grass' },
      { speciesId: 131, minLv: 38, maxLv: 42, weight: 5, terrain: 'grass' },`,
  'sevii_icefall_cave_1f'));
addToZoneOrder(['sevii_icefall_cave_1f', 'sevii_four_island'], 'sevii_icefall_cave_b1f');

src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE');
