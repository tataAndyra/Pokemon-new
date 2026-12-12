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

// ================= Sinnoh: Old Chateau =================
insertZone('sinnoh_eterna_forest', interiorZone('sinnoh_old_chateau', 'Antigo Chateau', 'Sinnoh · Mansão assombrada da Floresta Eterna', 'sinnoh', 10, 'oldChateau',
  `[{ x: 5, y: 10, title: 'Antigo Chateau', text: 'A mansão abandonada da Floresta Eterna. Uma TV antiga na sala do norte ainda chia... dizem que um Pokémon elétrico mora dentro dela: Rotom.' }]`,
  `      { x: 0, y: 9, targetZoneId: 'sinnoh_eterna_forest', targetX: 30, targetY: 5, label: 'Sair → Floresta Eterna' },`,
  `      { id: 'chateau_butler', name: 'Mordomo Fantasma', role: 'guide', x: 16, y: 9, dir: 'down', jacketColor: '#44403c', hairColor: '#d6d3d1', dialogue: ['Bem-vindo ao chateau... A sala da TV fica ao norte. Tua companhia é... inesperada.'] },
      { id: 'chateau_ghost_girl', name: 'Garota Fantasma', role: 'trainer', x: 20, y: 10, dir: 'left', sightRange: 3, jacketColor: '#7e22ce', hairColor: '#0f172a', hairStyle: 'long', dialogue: ['Brincas comigo? Meus Gastly adoram companhia nova!'], team: [{ speciesId: 92, level: 22 }, { speciesId: 93, level: 23 }], rewardMoney: 2000 },
      { id: 'chateau_rotom_boss', name: 'Altar da TV Antiga', role: 'trainer', x: 23, y: 2, dir: 'down', jacketColor: '#ca8a04', hairColor: '#fef3c7', hairStyle: 'long', jacketStyle: 'kimono', dialogue: ['A TV chia e faísca sozinha...', 'Rotom Nv.35 guarda a sala norte do chateau.'], team: [{ speciesId: 479, level: 35 }], rewardMoney: 6000 },
      { id: 'chateau_se_keeper', name: 'Guardiã do Chateau', role: 'guide', x: 26, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#e7e5e4', hairStyle: 'long', dialogue: ['Escondo suprimentos na sala do sudeste, longe dos fantasmas. Toma esta Super Poção!'], giftItemId: 'superpotion' },`,
  `      { speciesId: 92, minLv: 20, maxLv: 25, weight: 35, terrain: 'grass' },
      { speciesId: 93, minLv: 22, maxLv: 26, weight: 20, terrain: 'grass' },
      { speciesId: 41, minLv: 20, maxLv: 24, weight: 25, terrain: 'grass' },
      { speciesId: 479, minLv: 25, maxLv: 28, weight: 5, terrain: 'grass' },
      { speciesId: 94, minLv: 24, maxLv: 27, weight: 5, terrain: 'grass' },`,
  'sinnoh_eterna_forest'));
setParentTile('sinnoh_eterna_forest', 31, 5);
addParentPortal('sinnoh_eterna_forest', `      { x: 31, y: 5, targetZoneId: 'sinnoh_old_chateau', targetX: 2, targetY: 9, label: 'Entrar → Antigo Chateau' },`);
addToZoneOrder(['sinnoh_eterna_forest', 'sinnoh_route209'], 'sinnoh_old_chateau');

// ================= Sinnoh: interior da Iron Island =================
insertZone('sinnoh_iron_island', interiorZone('sinnoh_iron_island_interior', 'Ilha de Ferro · Interior', 'Sinnoh · Mina subterrânea de Canalave', 'sinnoh', 10, 'ironInt',
  `[{ x: 5, y: 10, title: 'Ilha de Ferro · Mina', text: 'A mina de ferro de Canalave perfura a ilha inteira. Aron raros (5%) riscam as paredes de metal nestas galerias.' }]`,
  `      { x: 0, y: 9, targetZoneId: 'sinnoh_iron_island', targetX: 1, targetY: 9, label: 'Sair → Ilha de Ferro' },`,
  `      { id: 'iron_miner', name: 'Mineiro de Ferro', role: 'trainer', x: 19, y: 9, dir: 'left', sightRange: 3, jacketColor: '#78350f', hairColor: '#292524', dialogue: ['Os Aron desta mina são máquinas de escavação perfeitas!'], team: [{ speciesId: 74, level: 36 }, { speciesId: 67, level: 37 }], rewardMoney: 3400 },
      { id: 'iron_north_keeper', name: 'Vigia da Mina', role: 'guide', x: 23, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#292524', dialogue: ['Suprimentos da mina, guardados na sala norte. Toma esta Hiper Poção!'], giftItemId: 'hyperpotion' },
      { id: 'iron_se_keeper', name: 'Garimpeiro de Ferro', role: 'guide', x: 26, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#78350f', dialogue: ['Achei esta Super Poção cavando no sudeste. Leva-a, parceiro!'], giftItemId: 'superpotion' },`,
  `      { speciesId: 74, minLv: 34, maxLv: 39, weight: 25, terrain: 'grass' },
      { speciesId: 95, minLv: 35, maxLv: 40, weight: 15, terrain: 'grass' },
      { speciesId: 67, minLv: 34, maxLv: 39, weight: 15, terrain: 'grass' },
      { speciesId: 304, minLv: 34, maxLv: 39, weight: 10, terrain: 'grass' },
      { speciesId: 305, minLv: 36, maxLv: 41, weight: 5, terrain: 'grass' },
      { speciesId: 42, minLv: 34, maxLv: 39, weight: 20, terrain: 'grass' },`,
  'sinnoh_iron_island'));
setParentTile('sinnoh_iron_island', 0, 9);
addParentPortal('sinnoh_iron_island', `      { x: 0, y: 9, targetZoneId: 'sinnoh_iron_island_interior', targetX: 2, targetY: 9, label: 'Entrar → Ilha de Ferro (mina)' },`);
addToZoneOrder(['sinnoh_iron_island', 'sinnoh_eterna_forest'], 'sinnoh_iron_island_interior');

// ================= Kalos: Caverna Frost =================
insertZone('kalos_snowbelle', interiorZone('kalos_frost_cavern', 'Caverna Frost', 'Kalos · Labirinto de gelo sob Snowbelle', 'kalos', 13, 'frostCavern',
  `[{ x: 5, y: 10, title: 'Caverna Frost', text: 'O labirinto de gelo sob Snowbelle. Sneasel e Bergmite espreitam entre os pilares — e um Glalie raro (5%) dorme na sala do sudeste.' }]`,
  `      { x: 0, y: 9, targetZoneId: 'kalos_snowbelle', targetX: 1, targetY: 12, label: 'Sair → Snowbelle City' },`,
  `      { id: 'frost_ace', name: 'Ace Trainer Blanche', role: 'trainer', x: 19, y: 9, dir: 'left', sightRange: 3, jacketColor: '#1d4ed8', hairColor: '#e0f2fe', dialogue: ['O frio testa todo mundo aqui embaixo. O meu time já passou!'], team: [{ speciesId: 713, level: 48 }, { speciesId: 215, level: 47 }], rewardMoney: 4600 },
      { id: 'frost_north_keeper', name: 'Guardiã do Gelo', role: 'guide', x: 23, y: 2, dir: 'down', jacketColor: '#57534e', hairColor: '#e7e5e4', dialogue: ['Suprimentos dos alpinistas, guardados ao norte. Toma esta Hiper Poção!'], giftItemId: 'hyperpotion' },
      { id: 'frost_se_keeper', name: 'Alpinista do Fundo', role: 'guide', x: 26, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#78350f', dialogue: ['Deixei uma Super Poção na sala sudeste, perto do bando de Bergmite. Leva-a!'], giftItemId: 'superpotion' },`,
  `      { speciesId: 712, minLv: 44, maxLv: 49, weight: 30, terrain: 'grass' },
      { speciesId: 215, minLv: 44, maxLv: 49, weight: 20, terrain: 'grass' },
      { speciesId: 225, minLv: 43, maxLv: 48, weight: 15, terrain: 'grass' },
      { speciesId: 361, minLv: 44, maxLv: 49, weight: 15, terrain: 'grass' },
      { speciesId: 362, minLv: 46, maxLv: 51, weight: 5, terrain: 'grass' },
      { speciesId: 87, minLv: 43, maxLv: 48, weight: 10, terrain: 'grass' },`,
  'kalos_snowbelle'));
setParentTile('kalos_snowbelle', 0, 12);
addParentPortal('kalos_snowbelle', `      { x: 0, y: 12, targetZoneId: 'kalos_frost_cavern', targetX: 2, targetY: 9, label: 'Entrar → Caverna Frost' },`);
addToZoneOrder(['kalos_snowbelle', 'kalos_terminus_cave'], 'kalos_frost_cavern');

// ================= Alola: Caverna Resolution =================
insertZone('alola_poni', interiorZone('alola_resolution_cave', 'Caverna Resolution', 'Alola · Santuário de Tapu Fini em Poni', 'alola', 13, 'resolutionCave',
  `[{ x: 5, y: 10, title: 'Caverna Resolution', text: 'O santuário subterrâneo de Tapu Fini sob o cânion de Poni. Bruxish raros cintilam nas poças — e o guardião aguarda no altar do norte.' }]`,
  `      { x: 0, y: 9, targetZoneId: 'alola_poni', targetX: 1, targetY: 13, label: 'Sair → Ilha Poni' },`,
  `      { id: 'resolution_trainer', name: 'Guardião Aprendiz', role: 'trainer', x: 19, y: 9, dir: 'left', sightRange: 3, jacketColor: '#0ea5e9', hairColor: '#78350f', dialogue: ['Tapu Fini testa os peregrinos nesta caverna. O meu time já passou pela purificação!'], team: [{ speciesId: 778, level: 47 }, { speciesId: 740, level: 48 }], rewardMoney: 4600 },
      { id: 'resolution_fini_boss', name: 'Altar de Tapu Fini', role: 'trainer', x: 23, y: 2, dir: 'down', jacketColor: '#0ea5e9', hairColor: '#bae6fd', hairStyle: 'long', jacketStyle: 'kimono', dialogue: ['A névoa sagrada envolve o altar...', 'Tapu Fini Nv.100 aguarda quem tem TODAS as insígnias e um Pokémon Nv.100.', 'Dizem que, após 30 vitórias, o altar pode gerar um Ovo do Tapu Fini...'], team: [{ speciesId: 788, level: 100 }], rewardMoney: 25000, rewardGems: 250 },
      { id: 'resolution_se_keeper', name: 'Guardiã da Névoa', role: 'guide', x: 26, y: 15, dir: 'left', jacketColor: '#57534e', hairColor: '#e7e5e4', dialogue: ['Oferendas dos peregrinos, guardadas no sudeste. Toma esta Hiper Poção!'], giftItemId: 'hyperpotion' },`,
  `      { speciesId: 778, minLv: 44, maxLv: 49, weight: 15, terrain: 'grass' },
      { speciesId: 740, minLv: 44, maxLv: 49, weight: 20, terrain: 'grass' },
      { speciesId: 746, minLv: 43, maxLv: 48, weight: 25, terrain: 'grass' },
      { speciesId: 771, minLv: 43, maxLv: 48, weight: 15, terrain: 'grass' },
      { speciesId: 364, minLv: 44, maxLv: 49, weight: 10, terrain: 'grass' },
      { speciesId: 788, minLv: 50, maxLv: 50, weight: 300, terrain: 'grass' },`,
  'alola_poni'));
setParentTile('alola_poni', 0, 13);
addParentPortal('alola_poni', `      { x: 0, y: 13, targetZoneId: 'alola_resolution_cave', targetX: 2, targetY: 9, label: 'Entrar → Caverna Resolution' },`);
addToZoneOrder(['alola_poni', 'alola_vast_poni_canyon'], 'alola_resolution_cave');

src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE');
