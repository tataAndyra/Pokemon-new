import { readFileSync, writeFileSync } from 'fs';

const PATH = 'src/data/worldMaps.ts';
let src = readFileSync(PATH, 'utf8');

function zoneRange(id: string): [number, number] {
  const start = src.indexOf(`  ${id}: {`);
  if (start < 0) throw new Error(`zone start ${id}`);
  const endMarker = src.indexOf('\n  } as WorldMapZone,', start);
  const endAlt = src.indexOf('\n  },\n', start);
  const end = endMarker > 0 ? endMarker : endAlt;
  if (end <= start) throw new Error(`zone end ${id}`);
  return [start, end];
}

type PoolEntry = { speciesId: number; minLv: number; maxLv: number; weight: number; terrain?: string };
function poolEntryText(e: PoolEntry): string {
  return `{ speciesId: ${e.speciesId}, minLv: ${e.minLv}, maxLv: ${e.maxLv}, weight: ${e.weight}, terrain: '${e.terrain || 'grass'}' }`;
}
function replacePool(zoneId: string, entries: PoolEntry[]) {
  const [zs, ze] = zoneRange(zoneId);
  let block = src.slice(zs, ze);
  const wpIdx = block.indexOf('wildPool:');
  if (wpIdx < 0) throw new Error(`${zoneId} sem wildPool`);
  const openIdx = block.indexOf('[', wpIdx);
  let depth = 0;
  let closeIdx = -1;
  for (let i = openIdx; i < block.length; i++) {
    if (block[i] === '[') depth++;
    else if (block[i] === ']') {
      depth--;
      if (depth === 0) { closeIdx = i; break; }
    }
  }
  if (closeIdx < 0) throw new Error(`${zoneId} wildPool sem fechamento`);
  const inner = entries.length ? `\n      ${entries.map(poolEntryText).join(',\n      ')},\n    ` : '';
  block = block.slice(0, openIdx + 1) + inner + block.slice(closeIdx);
  src = src.slice(0, zs) + block + src.slice(ze);
  console.log(`pool ${zoneId}: ${entries.length} entries`);
}

// ---------- Bosque do Xerneas: neve + Grande Árvore menor com porta decente ----------
{
  const [zs, ze] = zoneRange('event_christmas_grove');
  let block = src.slice(zs, ze);
  // paleta nevada (mantém verdes das árvores)
  block = block.replace(`grass: '#4ade80', grassAlt: '#22c55e'`, `grass: '#bfdbfe', grassAlt: '#93c5fd'`);
  // prédio menor: 8x5 -> 6x3 em x13
  const bOld = `{ id: "xmas_great_tree", kind: "house", x: 12, y: 2, w: 8, h: 5,`;
  if (!block.includes(bOld)) throw new Error('prédio da Grande Árvore não encontrado');
  block = block.replace(bOld, `{ id: "xmas_great_tree", kind: "house", x: 13, y: 2, w: 6, h: 3,`);
  // tiles: neve no lugar da grama + nova pegada do prédio (13..18 x 2..4), porta sul (16,5) em caminho
  const tStart = block.indexOf('tiles: parseTiles([');
  const tEnd = block.indexOf('])', tStart);
  const rows = [...block.slice(tStart, tEnd).matchAll(/"([^"]*)"/g)].map((m) => m[1].split(''));
  if (rows.length !== 20) throw new Error(`bosque: ${rows.length} linhas`);
  for (let y = 0; y < 20; y++) for (let x = 0; x < 32; x++) if (rows[y][x] === '.') rows[y][x] = 'I';
  for (let y = 2; y <= 4; y++) for (let x = 13; x <= 18; x++) rows[y][x] = '#';
  rows[2][12] = 'I'; rows[3][12] = 'I'; rows[4][12] = 'I';
  rows[2][19] = 'I'; rows[3][19] = 'I'; rows[4][19] = 'I';
  for (let x = 12; x <= 19; x++) { rows[5][x] = 'I'; rows[6][x] = 'I'; }
  rows[5][16] = '='; // porta sul da árvore (caminho)
  const newTiles = `tiles: parseTiles([\n${rows.map((r) => `      "${r.join('')}",`).join('\n')}\n    `;
  block = block.slice(0, tStart) + newTiles + block.slice(tEnd);
  src = src.slice(0, zs) + block + src.slice(ze);
  console.log('grove: neve + árvore menor');
}

// ---------- Papai Noel: roupa completa (gorro beanie vermelho c/ pompom, casaco, calça vermelha, cabelo longo branco) ----------
{
  const [zs, ze] = zoneRange('event_christmas_village');
  let block = src.slice(zs, ze);
  const anchor = `jacketStyle: "coat", eventId: "christmas", dialogue:`;
  if (!block.includes(anchor)) throw new Error('âncora do Papai Noel não encontrada');
  block = block.replace(anchor, `jacketStyle: "coat", hatStyle: "beanie", hatColor: "#dc2626", hairStyle: "long", pantsColor: "#b91c1c", eventId: "christmas", dialogue:`);
  src = src.slice(0, zs) + block + src.slice(ze);
  console.log('santa outfit updated');
}

// ---------- Pools refeitas (diversidade por mapa + pesca onde tem água) ----------
replacePool('event_christmas_village', [
  { speciesId: 363, minLv: 30, maxLv: 42, weight: 20, terrain: 'water' },
  { speciesId: 87, minLv: 32, maxLv: 44, weight: 12, terrain: 'water' },
  { speciesId: 131, minLv: 36, maxLv: 46, weight: 3, terrain: 'water' },
]);
replacePool('event_halloween_hollow', [
  { speciesId: 92, minLv: 36, maxLv: 46, weight: 20 }, { speciesId: 353, minLv: 38, maxLv: 48, weight: 16 },
  { speciesId: 200, minLv: 40, maxLv: 50, weight: 14 }, { speciesId: 607, minLv: 38, maxLv: 48, weight: 14 },
  { speciesId: 425, minLv: 36, maxLv: 46, weight: 12 }, { speciesId: 438, minLv: 38, maxLv: 48, weight: 12 },
  { speciesId: 570, minLv: 42, maxLv: 52, weight: 8 }, { speciesId: 708, minLv: 42, maxLv: 52, weight: 8 },
  { speciesId: 710, minLv: 44, maxLv: 52, weight: 8 }, { speciesId: 262, minLv: 44, maxLv: 54, weight: 5 },
  { speciesId: 622, minLv: 44, maxLv: 54, weight: 5 }, { speciesId: 93, minLv: 48, maxLv: 55, weight: 4 },
]);
replacePool('event_easter_island', [
  { speciesId: 440, minLv: 28, maxLv: 38, weight: 18 }, { speciesId: 175, minLv: 30, maxLv: 42, weight: 16 },
  { speciesId: 406, minLv: 30, maxLv: 40, weight: 16 }, { speciesId: 133, minLv: 34, maxLv: 46, weight: 14 },
  { speciesId: 548, minLv: 32, maxLv: 44, weight: 14 }, { speciesId: 427, minLv: 34, maxLv: 44, weight: 12 },
  { speciesId: 298, minLv: 28, maxLv: 38, weight: 16 }, { speciesId: 315, minLv: 38, maxLv: 48, weight: 10 },
  { speciesId: 113, minLv: 40, maxLv: 50, weight: 6 }, { speciesId: 531, minLv: 40, maxLv: 50, weight: 6 },
  { speciesId: 196, minLv: 44, maxLv: 52, weight: 4 }, { speciesId: 700, minLv: 44, maxLv: 52, weight: 4 },
  { speciesId: 60, minLv: 30, maxLv: 42, weight: 20, terrain: 'water' },
  { speciesId: 54, minLv: 32, maxLv: 44, weight: 14, terrain: 'water' },
  { speciesId: 183, minLv: 34, maxLv: 46, weight: 12, terrain: 'water' },
]);
replacePool('event_valentines_garden', [
  { speciesId: 370, minLv: 36, maxLv: 48, weight: 20 }, { speciesId: 35, minLv: 36, maxLv: 48, weight: 16 },
  { speciesId: 39, minLv: 34, maxLv: 46, weight: 14 }, { speciesId: 183, minLv: 36, maxLv: 46, weight: 12 },
  { speciesId: 572, minLv: 34, maxLv: 44, weight: 12 }, { speciesId: 574, minLv: 36, maxLv: 46, weight: 10 },
  { speciesId: 669, minLv: 38, maxLv: 48, weight: 10 }, { speciesId: 577, minLv: 42, maxLv: 52, weight: 5 },
  { speciesId: 36, minLv: 46, maxLv: 54, weight: 4 }, { speciesId: 40, minLv: 46, maxLv: 54, weight: 4 },
  { speciesId: 370, minLv: 36, maxLv: 48, weight: 16, terrain: 'water' },
  { speciesId: 183, minLv: 34, maxLv: 46, weight: 10, terrain: 'water' },
]);
replacePool('event_christmas_grove', [
  { speciesId: 585, minLv: 36, maxLv: 48, weight: 18 }, { speciesId: 270, minLv: 32, maxLv: 44, weight: 16 },
  { speciesId: 273, minLv: 32, maxLv: 44, weight: 16 }, { speciesId: 755, minLv: 34, maxLv: 46, weight: 14 },
  { speciesId: 666, minLv: 36, maxLv: 48, weight: 12 }, { speciesId: 670, minLv: 40, maxLv: 50, weight: 8 },
  { speciesId: 764, minLv: 40, maxLv: 50, weight: 8 }, { speciesId: 271, minLv: 40, maxLv: 50, weight: 6 },
  { speciesId: 274, minLv: 42, maxLv: 52, weight: 6 }, { speciesId: 586, minLv: 46, maxLv: 54, weight: 5 },
  { speciesId: 756, minLv: 44, maxLv: 52, weight: 5 }, { speciesId: 470, minLv: 46, maxLv: 54, weight: 4 },
  { speciesId: 671, minLv: 46, maxLv: 54, weight: 4 },
  { speciesId: 60, minLv: 32, maxLv: 44, weight: 16, terrain: 'water' },
  { speciesId: 183, minLv: 36, maxLv: 48, weight: 12, terrain: 'water' },
  { speciesId: 271, minLv: 38, maxLv: 48, weight: 10, terrain: 'water' },
]);
replacePool('event_christmas_aurora', [
  { speciesId: 615, minLv: 42, maxLv: 52, weight: 14 }, { speciesId: 337, minLv: 40, maxLv: 50, weight: 12 },
  { speciesId: 338, minLv: 40, maxLv: 50, weight: 12 }, { speciesId: 527, minLv: 36, maxLv: 46, weight: 14 },
  { speciesId: 164, minLv: 38, maxLv: 48, weight: 10 }, { speciesId: 518, minLv: 42, maxLv: 52, weight: 8 },
  { speciesId: 561, minLv: 42, maxLv: 52, weight: 8 }, { speciesId: 528, minLv: 42, maxLv: 52, weight: 8 },
  { speciesId: 430, minLv: 44, maxLv: 54, weight: 6 }, { speciesId: 200, minLv: 44, maxLv: 54, weight: 6 },
  { speciesId: 225, minLv: 38, maxLv: 48, weight: 6 }, { speciesId: 478, minLv: 48, maxLv: 55, weight: 3 },
  { speciesId: 363, minLv: 38, maxLv: 48, weight: 16, terrain: 'water' },
  { speciesId: 87, minLv: 40, maxLv: 50, weight: 12, terrain: 'water' },
  { speciesId: 364, minLv: 46, maxLv: 54, weight: 8, terrain: 'water' },
  { speciesId: 131, minLv: 44, maxLv: 54, weight: 5, terrain: 'water' },
]);

src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE fixxmas3');
