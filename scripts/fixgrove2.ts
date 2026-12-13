import { readFileSync, writeFileSync } from 'fs';

// Bosque do Xerneas: troca a "casa" da Grande Árvore por uma árvore gigante de tiles,
// conecta a entrada (caminho) até a clareira e deixa a grama alta nevada.
const PATH = 'src/data/worldMaps.ts';
let src = readFileSync(PATH, 'utf8');
const zStart = src.indexOf('  event_christmas_grove: {');
if (zStart < 0) throw new Error('bosque não encontrado');
const zEnd = src.indexOf('\n  },\n', zStart);
if (zEnd < 0) throw new Error('fim do bosque não encontrado');
let block = src.slice(zStart, zEnd);

// paleta: grama alta nevada
block = block.replace(`tallGrass: '#15803d'`, `tallGrass: '#7dd3fc'`);
block = block.replace(`darkGrass: '#14532d'`, `darkGrass: '#0284c7'`);

// remove o prédio-casa da Grande Árvore
const bLine = / *\{ id: "xmas_great_tree"[^\n]*\n/;
if (!bLine.test(block)) throw new Error('prédio da árvore não encontrado');
block = block.replace(bLine, '');

// tiles: copa grande (11..20 x 1..5, cantos arredondados) + entrada em caminho (15..16, 5..6)
const tStart = block.indexOf('tiles: parseTiles([');
const tEnd = block.indexOf('])', tStart);
const slice = block.slice(tStart, tEnd);
const rows = [...slice.matchAll(/"([^"]*)"/g)].map((m) => m[1].split(''));
if (rows.length !== 20) throw new Error(`linhas=${rows.length}`);
for (let y = 1; y <= 5; y++) for (let x = 11; x <= 20; x++) rows[y][x] = '#';
rows[1][11] = 'I'; rows[1][20] = 'I';
rows[5][15] = '='; rows[5][16] = '=';
rows[6][15] = '='; rows[6][16] = '=';
const newTiles = `tiles: parseTiles([\n${rows.map((r) => `      "${r.join('')}",`).join('\n')}\n    `;
block = block.slice(0, tStart) + newTiles + block.slice(tEnd);

src = src.slice(0, zStart) + block + src.slice(zEnd);
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE grove tree rebuilt');
