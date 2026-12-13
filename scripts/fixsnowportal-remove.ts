import { readFileSync, writeFileSync } from 'fs';

const PATH = 'src/data/worldMaps.ts';
let src = readFileSync(PATH, 'utf8');
const zStart = src.indexOf('  sinnoh_snowpoint: {');
if (zStart < 0) throw new Error('snowpoint não encontrada');
const zEnd = src.indexOf('\n  },\n', zStart);
if (zEnd < 0) throw new Error('fim da zona não encontrado');
let block = src.slice(zStart, zEnd);

// remove entrada do portal (linha inteira)
const portalLine = / *\{ x: 7, y: 6, targetZoneId: "event_christmas_village"[^\n]*\n/;
if (!portalLine.test(block)) throw new Error('portal não encontrado p/ remover');
block = block.replace(portalLine, '');
// remove placa irmã
const signLine = / *\{ x: 8, y: 6, title: "Portal da Vila Nevada"[^\n]*\n/;
if (!signLine.test(block)) throw new Error('placa não encontrada p/ remover');
block = block.replace(signLine, '');
// tile (7,6) volta a ser neve
const tStart = block.indexOf('tiles: parseTiles([');
const tEnd = block.indexOf('])', tStart);
const slice = block.slice(tStart, tEnd);
const quote = slice.includes('"') ? '"' : "'";
const rows = [...slice.matchAll(new RegExp(`${quote}([^${quote}]*)${quote}`, 'g'))].map((m) => m[1].split(''));
if (rows.length !== 20) throw new Error(`linhas=${rows.length}`);
if (rows[6][7] !== 'P') throw new Error(`tile (7,6)=${rows[6][7]} esperado P`);
rows[6][7] = 'I';
const newTiles = `tiles: parseTiles([\n${rows.map((r) => `      ${quote}${r.join('')}${quote},`).join('\n')}\n    `;
block = block.slice(0, tStart) + newTiles + block.slice(tEnd);

src = src.slice(0, zStart) + block + src.slice(zEnd);
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE snowpoint portal removed');
