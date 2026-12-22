import { readFileSync, writeFileSync } from 'fs';
const PATH = 'src/data/worldMaps.ts';
let src = readFileSync(PATH, 'utf8');
const zStart = src.indexOf('  hoenn_petalburg: {');
if (zStart < 0) throw new Error('zona não encontrada');
const zEnd = src.indexOf('\n  },\n', zStart);
const tStart = src.indexOf('tiles: parseTiles([', zStart);
const tEnd = src.indexOf('])', tStart);
const slice = src.slice(tStart, tEnd);
const quote = slice.includes(`'`) && !slice.includes(`"`) ? `'` : `"`;
const rows = [...slice.matchAll(/['"]([^'"]*)['"]/g)].map((m) => m[1].split(''));
if (rows.length !== 18) throw new Error(`linhas=${rows.length}`);
// Abre a frente da pet_house1 (porta em 3,16 / 4,16) ligando ao caminho central x11-12.
for (let x = 3; x <= 12; x++) rows[16][x] = '=';
const newTiles = `tiles: parseTiles([\n${rows.map((r) => `      ${quote}${r.join('')}${quote},`).join('\n')}\n    `;
src = src.slice(0, tStart) + newTiles + src.slice(tEnd);
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE pet door path opened');
