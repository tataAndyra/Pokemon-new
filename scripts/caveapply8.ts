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
  // fecha no primeiro '],' em linha própria OU em '}]' na mesma linha (compacto)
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

// ================= Sinnoh: Oreburgh Gate (de sinnoh_oreburgh, borda norte) =================
insertZone('sinnoh_oreburgh', `  sinnoh_oreburgh_gate: {
    id: 'sinnoh_oreburgh_gate', name: 'Oreburgh Gate', subtitle: 'Sinnoh · Passagem da mina entre Oreburgh e a Rota 207',
    region: 'sinnoh', width: 32, height: 20, requiredBadges: 2,
    palette: { ...KANTO_CAVE_PALETTE },
    ${tilesLiteral(ROWS['oreburghGate'])}
    buildings: [],
    signs: [{ x: 15, y: 16, title: 'Oreburgh Gate', text: 'A mina abandona de Oreburgh perfura a colina rumo à Rota 207. Cranidos e Shieldon raros (5%) aparecem nas galerias profundas — os fósseis de Sinnoh dormem aqui.' }],
    portals: [
      { x: 15, y: 0, targetZoneId: 'sinnoh_oreburgh', targetX: 11, targetY: 1, label: 'Sair → Oreburgh City' },
      { x: 16, y: 0, targetZoneId: 'sinnoh_oreburgh', targetX: 12, targetY: 1, label: 'Sair → Oreburgh City' },
    ],
    npcs: [
      { id: 'oreburgh_miner', name: 'Minerador Tato', role: 'trainer', x: 8, y: 8, dir: 'down', sightRange: 3, jacketColor: '#78350f', hairColor: '#292524', dialogue: ['As galerias da mina guardam fósseis de verdade! Meus Geodude acharam um Cranidos ontem!'], team: [{ speciesId: 74, level: 12 }, { speciesId: 66, level: 13 }], rewardMoney: 1200 },
      { id: 'oreburgh_ne_keeper', name: 'Minerador Chefe', role: 'guide', x: 27, y: 5, dir: 'left', jacketColor: '#57534e', hairColor: '#78350f', dialogue: ['A sala profunda do nordeste guarda suprimentos da mina. Toma esta Hiper Poção!'], giftItemId: 'hyperpotion' },
      { id: 'oreburgh_nw_keeper', name: 'Garimpador Neto', role: 'guide', x: 5, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['Achei uma Super Poção no ramo noroeste escavando ontem. Toma para ti!'], giftItemId: 'superpotion' },
    ],
    wildPool: [
      { speciesId: 74, minLv: 11, maxLv: 15, weight: 30, terrain: 'grass' },
      { speciesId: 41, minLv: 11, maxLv: 15, weight: 25, terrain: 'grass' },
      { speciesId: 95, minLv: 12, maxLv: 16, weight: 15, terrain: 'grass' },
      { speciesId: 66, minLv: 11, maxLv: 15, weight: 10, terrain: 'grass' },
      { speciesId: 408, minLv: 12, maxLv: 16, weight: 5, terrain: 'grass' },
      { speciesId: 410, minLv: 12, maxLv: 16, weight: 5, terrain: 'grass' },
    ],
    isInterior: true, parentZoneId: 'sinnoh_oreburgh',
  } as WorldMapZone,`);
setParentTile('sinnoh_oreburgh', 11, 0);
setParentTile('sinnoh_oreburgh', 12, 0);
addParentPortal('sinnoh_oreburgh', `      { x: 11, y: 0, targetZoneId: 'sinnoh_oreburgh_gate', targetX: 15, targetY: 17, label: 'Entrar → Oreburgh Gate (mina)' },
      { x: 12, y: 0, targetZoneId: 'sinnoh_oreburgh_gate', targetX: 15, targetY: 17, label: 'Entrar → Oreburgh Gate (mina)' },`);
addToZoneOrder(['sinnoh_coronet', 'sinnoh_oreburgh'], 'sinnoh_oreburgh_gate');

// ================= Johto: Caverna União (de johto_route32, dois portais) =================
insertZone('johto_route32', `  johto_union_cave: {
    id: 'johto_union_cave', name: 'Caverna União', subtitle: 'Johto · Túnel entre a Rota 32 e Azalea',
    region: 'johto', width: 32, height: 20, requiredBadges: 8,
    palette: { ...KANTO_CAVE_PALETTE },
    ${tilesLiteral(ROWS['unionCave'])}
    buildings: [],
    signs: [{ x: 15, y: 3, title: 'Caverna União', text: 'A Caverna União liga a Rota 32 a Azalea sob Violet. Wooper brincam nas poças do meio — e dizem que um Lapras raro aparece lá embaixo em dias de chuva.' }],
    portals: [
      { x: 15, y: 0, targetZoneId: 'johto_route32', targetX: 3, targetY: 16, label: 'Sair → Rota 32 (Violet)' },
      { x: 16, y: 0, targetZoneId: 'johto_route32', targetX: 3, targetY: 16, label: 'Sair → Rota 32 (Violet)' },
      { x: 15, y: 19, targetZoneId: 'johto_route32', targetX: 16, targetY: 5, label: 'Sair → Rota 32 (Azalea)' },
      { x: 16, y: 19, targetZoneId: 'johto_route32', targetX: 16, targetY: 5, label: 'Sair → Rota 32 (Azalea)' },
    ],
    npcs: [
      { id: 'union_hiker', name: 'Montanhista Débora', role: 'trainer', x: 8, y: 11, dir: 'right', sightRange: 3, jacketColor: '#b45309', hairColor: '#292524', dialogue: ['Atravesso a União toda semana! Os Sandshrew daqui adoram o escuro.'], team: [{ speciesId: 74, level: 14 }, { speciesId: 27, level: 15 }], rewardMoney: 1900 },
      { id: 'union_ne_keeper', name: 'Guardiã da União', role: 'guide', x: 28, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#e7e5e4', hairStyle: 'long', dialogue: ['Suprimentos guardados no ramo nordeste para viajantes. Toma esta Hiper Poção!'], giftItemId: 'hyperpotion' },
      { id: 'union_nw_keeper', name: 'Espeleólogo Ruiz', role: 'guide', x: 3, y: 4, dir: 'down', jacketColor: '#57534e', hairColor: '#78350f', dialogue: ['Achei esta Super Poção na galeria noroeste. Leva-a, a travessia é longa!'], giftItemId: 'superpotion' },
    ],
    wildPool: [
      { speciesId: 41, minLv: 12, maxLv: 16, weight: 30, terrain: 'grass' },
      { speciesId: 74, minLv: 12, maxLv: 16, weight: 20, terrain: 'grass' },
      { speciesId: 27, minLv: 12, maxLv: 16, weight: 20, terrain: 'grass' },
      { speciesId: 194, minLv: 12, maxLv: 16, weight: 15, terrain: 'grass' },
      { speciesId: 92, minLv: 13, maxLv: 17, weight: 10, terrain: 'grass' },
      { speciesId: 95, minLv: 13, maxLv: 17, weight: 5, terrain: 'grass' },
    ],
    isInterior: true, parentZoneId: 'johto_route32',
  } as WorldMapZone,`);
setParentTile('johto_route32', 3, 15);
setParentTile('johto_route32', 16, 4);
addParentPortal('johto_route32', `      { x: 3, y: 15, targetZoneId: 'johto_union_cave', targetX: 15, targetY: 2, label: 'Entrar → Caverna União (Violet)' },
      { x: 16, y: 4, targetZoneId: 'johto_union_cave', targetX: 15, targetY: 17, label: 'Entrar → Caverna União (Azalea)' },`);
addToZoneOrder(['johto_route32', 'johto_violet'], 'johto_union_cave');

// ================= Kalos: Caverna Glittering (de kalos_ambrette, borda oeste) =================
insertZone('kalos_ambrette', `  kalos_glittering_cave: {
    id: 'kalos_glittering_cave', name: 'Caverna Glittering', subtitle: 'Kalos · Caverna de cristais a oeste de Ambrette',
    region: 'kalos', width: 32, height: 20, requiredBadges: 12,
    palette: { ...KANTO_CAVE_PALETTE },
    ${tilesLiteral(ROWS['glittering'])}
    buildings: [],
    signs: [{ x: 4, y: 8, title: 'Caverna Glittering', text: 'Cristais brilham nas paredes como um céu de estrelas. Axew jovens brincam nas profundezas — e os corredores do sul guardam minério raro.' }],
    portals: [
      { x: 0, y: 9, targetZoneId: 'kalos_ambrette', targetX: 1, targetY: 7, label: 'Sair → Ambrette Town' },
    ],
    npcs: [
      { id: 'glittering_backpacker', name: 'Mochileiro Tiago', role: 'trainer', x: 18, y: 9, dir: 'left', sightRange: 3, jacketColor: '#16a34a', hairColor: '#78350f', dialogue: ['Vim caçar Axew nos cristais! Meu Whismur detesta o eco daqui.'], team: [{ speciesId: 293, level: 25 }, { speciesId: 610, level: 26 }], rewardMoney: 2600 },
      { id: 'glittering_keeper', name: 'Pesquisadora de Cristais', role: 'guide', x: 22, y: 2, dir: 'down', jacketColor: '#fef3c7', hairColor: '#d6d3d1', hairStyle: 'long', jacketStyle: 'coat', dialogue: ['Os cristais profundos guardam uma Hiper Poção dos pesquisadores antigos. Toma-a!'], giftItemId: 'hyperpotion' },
    ],
    wildPool: [
      { speciesId: 41, minLv: 24, maxLv: 28, weight: 25, terrain: 'grass' },
      { speciesId: 293, minLv: 24, maxLv: 28, weight: 20, terrain: 'grass' },
      { speciesId: 557, minLv: 24, maxLv: 28, weight: 15, terrain: 'grass' },
      { speciesId: 524, minLv: 24, maxLv: 28, weight: 15, terrain: 'grass' },
      { speciesId: 610, minLv: 25, maxLv: 29, weight: 10, terrain: 'grass' },
      { speciesId: 535, minLv: 24, maxLv: 28, weight: 10, terrain: 'grass' },
    ],
    isInterior: true, parentZoneId: 'kalos_ambrette',
  } as WorldMapZone,`);
setParentTile('kalos_ambrette', 0, 7);
addParentPortal('kalos_ambrette', `      { x: 0, y: 7, targetZoneId: 'kalos_glittering_cave', targetX: 2, targetY: 9, label: 'Entrar → Caverna Glittering' },`);
addToZoneOrder(['kalos_ambrette', 'kalos_route5'], 'kalos_glittering_cave');

src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE');
