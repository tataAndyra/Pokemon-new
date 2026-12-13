import { readFileSync, writeFileSync } from 'fs';

const PATH = 'src/data/pokemonData.ts';
let src = readFileSync(PATH, 'utf8');
let changed = 0;
src = src.split('\n').map((line) => {
  const isMemory = /id: '[a-z]+memory'/.test(line);
  const isGracidea = line.includes("id: 'gracidea'");
  const isUltra = line.includes("id: 'ultranecroziumz'");
  if (!isMemory && !isGracidea && !isUltra) return line;
  if (line.includes("source: 'gems'")) return line;
  const gemPrice = isMemory ? 40 : isGracidea ? 150 : 200;
  const next = line.replace("source: 'reward'", "source: 'gems'").replace('price: 0,', `price: 0, gemPrice: ${gemPrice},`);
  if (next !== line) changed++;
  return next;
}).join('\n');
if (!changed) throw new Error('nenhum item atualizado');
writeFileSync(PATH, src);
console.log(`DONE obtainable=${changed}`);
