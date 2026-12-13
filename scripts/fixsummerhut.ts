import { readFileSync, writeFileSync } from 'fs';

// A porta da Barraca de Praia (event_summer_beach, prédio x3 y2 w5 h3 -> porta sul (5,5))
// estava plantada de árvores '#' pintadas pelo gerador. Libera o tile da porta e o entorno.
const PATH = 'src/data/worldMaps.ts';
let src = readFileSync(PATH, 'utf8');
const zStart = src.indexOf('  event_summer_beach: {');
if (zStart < 0) throw new Error('zona não encontrada');
const tilesStart = src.indexOf('tiles: parseTiles([', zStart);
const tilesEnd = src.indexOf('])', tilesStart);
if (tilesStart < 0 || tilesEnd < 0) throw new Error('tiles não encontrados');
const block = src.slice(tilesStart, tilesEnd);
const rows = [...block.matchAll(/"([^"]*)"/g)].map((m) => m[1].split(''));
if (rows.length !== 20) throw new Error(`esperava 20 linhas, veio ${rows.length}`);
// libera a fileira sul da barraca (y=5, x=3..7) e limpa árvores coladas na porta
for (let x = 3; x <= 7; x++) if (rows[5][x] === '#') rows[5][x] = 'S';
for (let x = 2; x <= 6; x++) if (rows[3][x] === '#' && x !== 3 && x !== 4) rows[3][x] = 'S';
const newBlock = `tiles: parseTiles([\n${rows.map((r) => `      "${r.join('')}",`).join('\n')}\n    `;
src = src.slice(0, tilesStart) + newBlock + src.slice(tilesEnd);
writeFileSync(PATH, src);
console.log('DONE summer hut door freed');
