/**
 * Reescreve os wildPool das zonas de Sinnoh com pools diversificados,
 * espécies canônicas da Gen 4 que faltavam e lendários (14 da região).
 * Uso: npx tsx scripts/poolsSinnoh.ts
 */
import { readFileSync, writeFileSync } from 'fs';

const FILE = 'src/data/worldMaps.ts';

type E = [number, number, number, number, 'grass' | 'horde' | 'water'];

const POOLS: Record<string, E[]> = {
  // ---- Início (Jubilife, Rotas 203/207, Oreburgh) ----
  sinnoh_jubilife: [
    [396, 29, 32, 28, 'grass'], [403, 29, 32, 24, 'grass'], [399, 29, 32, 20, 'grass'],
    [427, 30, 33, 14, 'grass'], [417, 30, 33, 8, 'grass'], [474, 34, 37, 6, 'grass'],
    [396, 31, 34, 45, 'horde'], [399, 31, 34, 30, 'horde'], [403, 31, 34, 25, 'horde'],
    [481, 45, 45, 450, 'grass'],
  ],
  sinnoh_route203: [
    [396, 29, 32, 24, 'grass'], [403, 29, 32, 24, 'grass'], [399, 29, 32, 20, 'grass'],
    [401, 29, 32, 14, 'grass'], [417, 30, 33, 10, 'grass'], [427, 30, 33, 8, 'grass'],
    [396, 31, 34, 40, 'horde'], [399, 31, 34, 35, 'horde'], [401, 31, 34, 25, 'horde'],
  ],
  sinnoh_oreburgh: [
    [399, 30, 33, 26, 'grass'], [401, 30, 33, 22, 'grass'], [396, 30, 33, 20, 'grass'],
    [403, 30, 33, 16, 'grass'], [408, 32, 35, 6, 'grass'], [411, 33, 36, 5, 'grass'],
    [476, 34, 37, 5, 'grass'],
    [399, 32, 35, 40, 'horde'], [401, 32, 35, 35, 'horde'], [396, 32, 35, 25, 'horde'],
    [485, 50, 50, 450, 'grass'],
  ],
  sinnoh_route207: [
    [403, 30, 33, 26, 'grass'], [396, 30, 33, 24, 'grass'], [399, 30, 33, 20, 'grass'],
    [401, 30, 33, 12, 'grass'], [404, 33, 36, 8, 'grass'], [408, 33, 36, 6, 'grass'],
    [409, 36, 39, 4, 'grass'],
    [403, 32, 35, 40, 'horde'], [396, 32, 35, 35, 'horde'], [399, 32, 35, 25, 'horde'],
  ],

  // ---- Rotas centrais ----
  sinnoh_route208: [
    [396, 31, 34, 24, 'grass'], [403, 31, 34, 22, 'grass'], [399, 31, 34, 20, 'grass'],
    [417, 31, 34, 14, 'grass'], [427, 31, 34, 12, 'grass'], [438, 32, 35, 8, 'grass'],
    [396, 33, 36, 40, 'horde'], [399, 33, 36, 35, 'horde'], [403, 33, 36, 25, 'horde'],
  ],
  sinnoh_route210: [
    [396, 32, 35, 20, 'grass'], [401, 32, 35, 18, 'grass'], [427, 32, 35, 14, 'grass'],
    [403, 32, 35, 14, 'grass'], [420, 32, 35, 12, 'grass'], [441, 33, 36, 12, 'grass'],
    [465, 37, 40, 6, 'grass'], [398, 38, 41, 4, 'grass'],
    [401, 34, 37, 40, 'horde'], [396, 34, 37, 35, 'horde'], [420, 34, 37, 25, 'horde'],
    [488, 45, 45, 450, 'grass'],
  ],
  sinnoh_route214: [
    [431, 33, 36, 26, 'grass'], [396, 32, 35, 22, 'grass'], [403, 32, 35, 20, 'grass'],
    [427, 32, 35, 16, 'grass'], [401, 32, 35, 10, 'grass'], [432, 36, 39, 6, 'grass'],
    [431, 34, 37, 40, 'horde'], [396, 34, 37, 35, 'horde'], [403, 34, 37, 25, 'horde'],
  ],
  sinnoh_route211: [
    [403, 32, 35, 22, 'grass'], [396, 32, 35, 20, 'grass'], [443, 33, 36, 14, 'grass'],
    [447, 33, 36, 12, 'grass'], [427, 32, 35, 12, 'grass'], [433, 34, 37, 6, 'grass'],
    [449, 34, 37, 6, 'grass'], [400, 35, 38, 4, 'grass'], [450, 37, 40, 4, 'grass'],
    [403, 34, 37, 40, 'horde'], [396, 34, 37, 35, 'horde'], [427, 34, 37, 25, 'horde'],
  ],
  sinnoh_route212: [
    [431, 33, 36, 22, 'grass'], [427, 32, 35, 18, 'grass'], [396, 32, 35, 16, 'grass'],
    [401, 32, 35, 14, 'grass'], [441, 33, 36, 12, 'grass'], [446, 34, 37, 6, 'grass'],
    [424, 35, 38, 6, 'grass'], [463, 36, 39, 6, 'grass'],
    [431, 34, 37, 40, 'horde'], [396, 34, 37, 35, 'horde'], [427, 34, 37, 25, 'horde'],
  ],

  // ---- Cidades ----
  sinnoh_hearthome: [
    [425, 30, 33, 24, 'grass'], [431, 30, 33, 20, 'grass'], [396, 30, 33, 18, 'grass'],
    [427, 30, 33, 14, 'grass'], [403, 30, 33, 12, 'grass'], [439, 30, 33, 6, 'grass'],
    [426, 36, 39, 6, 'grass'],
    [425, 32, 35, 40, 'horde'], [396, 32, 35, 35, 'horde'], [431, 32, 35, 25, 'horde'],
  ],
  sinnoh_solaceon: [
    [399, 30, 33, 24, 'grass'], [396, 30, 33, 22, 'grass'], [417, 30, 33, 20, 'grass'],
    [427, 30, 33, 16, 'grass'], [401, 30, 33, 12, 'grass'], [440, 30, 33, 6, 'grass'],
    [399, 32, 35, 40, 'horde'], [396, 32, 35, 35, 'horde'], [417, 32, 35, 25, 'horde'],
  ],
  sinnoh_celestic: [
    [433, 31, 34, 22, 'grass'], [441, 31, 34, 20, 'grass'], [396, 30, 33, 18, 'grass'],
    [403, 30, 33, 16, 'grass'], [427, 30, 33, 14, 'grass'], [442, 36, 39, 10, 'grass'],
    [487, 50, 50, 450, 'grass'],
  ],
  sinnoh_pastoria: [
    [418, 31, 34, 26, 'grass'], [396, 30, 33, 22, 'grass'], [403, 30, 33, 20, 'grass'],
    [427, 30, 33, 16, 'grass'], [441, 31, 34, 16, 'grass'],
    [418, 33, 36, 40, 'horde'], [396, 33, 36, 35, 'horde'], [403, 33, 36, 25, 'horde'],
    [482, 45, 45, 450, 'grass'],
  ],
  sinnoh_canalave: [
    [431, 32, 35, 24, 'grass'], [425, 32, 35, 20, 'grass'], [396, 31, 34, 18, 'grass'],
    [403, 31, 34, 16, 'grass'], [441, 32, 35, 14, 'grass'], [430, 36, 39, 5, 'grass'],
    [477, 37, 40, 3, 'grass'],
    [431, 33, 36, 40, 'horde'], [396, 33, 36, 35, 'horde'], [425, 33, 36, 25, 'horde'],
    [491, 50, 50, 450, 'grass'],
  ],
  sinnoh_floaroma: [
    [420, 30, 33, 26, 'grass'], [415, 30, 33, 22, 'grass'], [396, 30, 33, 16, 'grass'],
    [427, 30, 33, 14, 'grass'], [401, 30, 33, 10, 'grass'], [416, 34, 37, 6, 'grass'],
    [468, 36, 39, 6, 'grass'],
    [420, 32, 35, 40, 'horde'], [415, 32, 35, 35, 'horde'], [396, 32, 35, 25, 'horde'],
    [492, 50, 50, 450, 'grass'],
  ],
  sinnoh_eterna: [
    [406, 30, 33, 26, 'grass'], [415, 30, 33, 22, 'grass'], [396, 30, 33, 18, 'grass'],
    [401, 30, 33, 16, 'grass'], [427, 30, 33, 18, 'grass'],
    [406, 32, 35, 40, 'horde'], [415, 32, 35, 35, 'horde'], [396, 32, 35, 25, 'horde'],
  ],

  // ---- Água (Rota 218) ----
  sinnoh_route218: [
    [419, 33, 36, 30, 'water'], [423, 33, 36, 25, 'water'], [456, 33, 36, 20, 'water'],
    [458, 33, 36, 15, 'water'], [457, 36, 39, 6, 'water'],
    [489, 40, 40, 300, 'water'], [490, 50, 50, 200, 'water'],
  ],

  // ---- Únicas (já diversificadas → augment) ----
  sinnoh_route209: [
    [396, 29, 33, 20, 'grass'], [403, 29, 33, 22, 'grass'], [447, 30, 34, 16, 'grass'],
    [443, 31, 35, 14, 'grass'], [427, 30, 34, 12, 'grass'], [399, 29, 32, 10, 'grass'],
    [428, 34, 37, 6, 'grass'], [397, 31, 35, 6, 'grass'],
    [405, 32, 36, 50, 'horde'], [443, 32, 36, 50, 'horde'],
    [418, 29, 33, 40, 'water'], [422, 29, 33, 35, 'water'], [130, 31, 35, 25, 'water'],
  ],
  sinnoh_eterna_forest: [
    [406, 30, 34, 20, 'grass'], [415, 30, 34, 16, 'grass'], [429, 32, 36, 16, 'grass'],
    [479, 33, 37, 14, 'grass'], [407, 33, 37, 12, 'grass'], [402, 34, 37, 8, 'grass'],
    [421, 34, 37, 6, 'grass'], [475, 36, 39, 4, 'grass'], [470, 36, 39, 4, 'grass'],
    [479, 33, 37, 54, 'horde'], [429, 33, 37, 46, 'horde'],
    [418, 30, 34, 50, 'water'], [423, 32, 36, 50, 'water'],
  ],
  sinnoh_iron_island: [
    [447, 32, 36, 24, 'grass'], [436, 32, 36, 20, 'grass'], [410, 32, 36, 16, 'grass'],
    [448, 34, 38, 14, 'grass'], [462, 35, 38, 12, 'grass'], [437, 36, 39, 8, 'grass'],
    [444, 36, 39, 6, 'grass'],
    [448, 35, 39, 55, 'horde'], [462, 35, 39, 45, 'horde'],
    [456, 31, 35, 50, 'water'], [458, 33, 37, 50, 'water'],
  ],
  sinnoh_veilstone: [
    [453, 32, 36, 22, 'grass'], [451, 32, 36, 20, 'grass'], [455, 33, 37, 16, 'grass'],
    [469, 34, 38, 14, 'grass'], [472, 35, 38, 12, 'grass'], [434, 33, 36, 8, 'grass'],
    [435, 36, 39, 4, 'grass'], [467, 37, 40, 4, 'grass'],
    [454, 34, 38, 52, 'horde'], [452, 35, 39, 48, 'horde'],
    [423, 33, 37, 55, 'water'], [419, 34, 38, 45, 'water'],
  ],
  sinnoh_coronet: [
    [403, 33, 37, 18, 'grass'], [447, 34, 38, 18, 'grass'], [443, 34, 38, 16, 'grass'],
    [466, 36, 40, 14, 'grass'], [464, 36, 40, 12, 'grass'], [433, 35, 38, 6, 'grass'],
    [412, 36, 39, 5, 'grass'], [413, 37, 40, 6, 'grass'], [414, 37, 40, 5, 'grass'],
    [448, 36, 40, 52, 'horde'], [445, 37, 41, 48, 'horde'],
    [129, 30, 34, 40, 'water'], [422, 33, 37, 35, 'water'], [130, 34, 38, 25, 'water'],
    [483, 50, 50, 300, 'grass'], [484, 50, 50, 300, 'grass'],
  ],
  sinnoh_snowpoint: [
    [459, 35, 39, 26, 'grass'], [461, 36, 40, 22, 'grass'], [471, 37, 41, 18, 'grass'],
    [473, 37, 41, 16, 'grass'], [478, 37, 41, 14, 'grass'], [460, 38, 41, 6, 'grass'],
    [460, 37, 41, 54, 'horde'], [461, 38, 42, 46, 'horde'],
    [458, 35, 39, 50, 'water'], [365, 37, 41, 50, 'water'],
    [486, 50, 50, 270, 'grass'], [480, 45, 45, 270, 'grass'],
  ],
  sinnoh_league: [
    [405, 38, 42, 32, 'grass'], [448, 39, 43, 30, 'grass'], [392, 39, 43, 26, 'grass'],
    [445, 41, 45, 8, 'grass'], [398, 40, 44, 4, 'grass'],
    [445, 41, 45, 55, 'horde'], [448, 40, 44, 45, 'horde'],
    [129, 35, 39, 35, 'water'], [458, 38, 42, 35, 'water'], [130, 39, 43, 30, 'water'],
    [493, 50, 50, 165, 'grass'],
  ],
};

const lines = readFileSync(FILE, 'utf8').split('\n');
let total = 0;

for (const [zoneId, entries] of Object.entries(POOLS)) {
  const zi = lines.findIndex((l) => l.startsWith(`  ${zoneId}: {`));
  if (zi < 0) throw new Error(`zona nao encontrada: ${zoneId}`);
  let ze = zi + 1;
  while (ze < lines.length && !/^  [a-z0-9_]+: \{/.test(lines[ze])) ze++;

  const wi = lines.findIndex((l, i) => i > zi && i < ze && l.includes('wildPool: ['));
  if (wi < 0) throw new Error(`wildPool nao encontrado: ${zoneId}`);

  const body = entries.map(
    ([id, mn, mx, w, t]) =>
      `      { speciesId: ${id}, minLv: ${mn}, maxLv: ${mx}, weight: ${w}, terrain: '${t}' },`
  );

  const inline = lines[wi].includes('],');
  if (inline) {
    // wildPool inteiro numa linha só: preserva prefixo e sufixo (vírgula final)
    const marker = 'wildPool: [';
    const mi = lines[wi].indexOf(marker);
    const ci = lines[wi].lastIndexOf(']');
    const prefix = lines[wi].slice(0, mi + marker.length);
    const suffix = lines[wi].slice(ci + 1);
    const indent = lines[wi].slice(0, mi);
    lines[wi] = prefix + '\n' + body.join('\n') + '\n' + indent + ']' + suffix;
  } else {
    let ei = wi + 1;
    while (ei < ze && !lines[ei].trimStart().startsWith('],')) ei++;
    if (ei >= ze) throw new Error(`fechamento do wildPool nao encontrado: ${zoneId}`);
    lines.splice(wi + 1, ei - wi - 1, ...body); // mantém a linha '],'
  }
  total += entries.length;
  console.log(`${zoneId}: ${entries.length} entradas`);
}

writeFileSync(FILE, lines.join('\n'), 'utf8');
console.log(`TOTAL: ${total} entradas em ${Object.keys(POOLS).length} zonas`);
