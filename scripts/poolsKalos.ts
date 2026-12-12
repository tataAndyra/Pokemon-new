/**
 * Reescreve os wildPool das zonas de Kalos com pools diversificados,
 * espécies canônicas da Gen 6 que faltavam e lendários (6 da região).
 * Uso: npx tsx scripts/poolsKalos.ts
 */
import { readFileSync, writeFileSync } from 'fs';

const FILE = 'src/data/worldMaps.ts';

type E = [number, number, number, number, 'grass' | 'horde' | 'water'];

const POOLS: Record<string, E[]> = {
  // ---- Início ----
  kalos_vaniville: [
    [661, 45, 49, 24, 'grass'], [659, 45, 49, 22, 'grass'], [669, 45, 49, 20, 'grass'],
    [664, 45, 49, 16, 'grass'], [667, 46, 50, 14, 'grass'], [674, 46, 50, 14, 'grass'],
    [676, 46, 50, 12, 'grass'], [679, 46, 50, 10, 'grass'],
    [661, 47, 51, 45, 'horde'], [659, 47, 51, 35, 'horde'], [664, 47, 51, 20, 'horde'],
    [656, 45, 49, 55, 'water'], [129, 45, 49, 45, 'water'],
  ],
  kalos_aquacorde: [
    [661, 45, 49, 24, 'grass'], [659, 45, 49, 22, 'grass'], [669, 45, 49, 20, 'grass'],
    [674, 46, 50, 16, 'grass'], [676, 46, 50, 14, 'grass'], [677, 46, 50, 14, 'grass'],
    [679, 46, 50, 12, 'grass'], [667, 46, 50, 10, 'grass'],
    [661, 47, 51, 45, 'horde'], [659, 47, 51, 35, 'horde'], [674, 47, 51, 20, 'horde'],
    [656, 45, 49, 55, 'water'], [692, 45, 49, 45, 'water'],
  ],
  kalos_route15: [
    [661, 45, 49, 24, 'grass'], [662, 47, 51, 20, 'grass'], [664, 45, 49, 20, 'grass'],
    [665, 47, 51, 16, 'grass'], [666, 48, 52, 14, 'grass'], [659, 45, 49, 16, 'grass'],
    [660, 47, 51, 12, 'grass'], [672, 46, 50, 12, 'grass'],
    [661, 47, 51, 45, 'horde'], [664, 47, 51, 35, 'horde'], [659, 47, 51, 20, 'horde'],
    [692, 45, 49, 55, 'water'], [129, 45, 49, 45, 'water'],
  ],

  // ---- Cidades centrais ----
  kalos_coumarine: [
    [667, 47, 51, 22, 'grass'], [670, 47, 51, 18, 'grass'], [672, 47, 51, 18, 'grass'],
    [674, 47, 51, 16, 'grass'], [676, 48, 52, 14, 'grass'], [668, 50, 54, 10, 'grass'],
    [671, 50, 54, 10, 'grass'], [673, 50, 54, 8, 'grass'], [675, 51, 55, 8, 'grass'],
    [667, 49, 53, 40, 'horde'], [670, 49, 53, 35, 'horde'], [672, 49, 53, 25, 'horde'],
    [656, 47, 51, 55, 'water'], [690, 47, 51, 45, 'water'],
  ],
  kalos_cyllage: [
    [676, 47, 51, 22, 'grass'], [677, 47, 51, 20, 'grass'], [686, 47, 51, 18, 'grass'],
    [682, 48, 52, 14, 'grass'], [684, 48, 52, 14, 'grass'], [678, 49, 53, 12, 'grass'],
    [683, 50, 54, 8, 'grass'], [685, 50, 54, 8, 'grass'],
    [676, 49, 53, 40, 'horde'], [677, 49, 53, 35, 'horde'], [686, 49, 53, 25, 'horde'],
    [692, 47, 51, 55, 'water'], [693, 49, 53, 45, 'water'],
  ],
  kalos_ambrette: [
    [688, 47, 51, 22, 'grass'], [690, 47, 51, 20, 'grass'], [692, 47, 51, 18, 'grass'],
    [694, 47, 51, 16, 'grass'], [689, 49, 53, 12, 'grass'], [691, 50, 54, 10, 'grass'],
    [693, 49, 53, 12, 'grass'], [695, 51, 55, 10, 'grass'],
    [688, 49, 53, 40, 'horde'], [690, 49, 53, 35, 'horde'], [692, 49, 53, 25, 'horde'],
    [693, 47, 51, 55, 'water'], [131, 49, 53, 45, 'water'],
    [721, 50, 50, 450, 'grass'],
  ],
  kalos_camphrier: [
    [674, 47, 51, 22, 'grass'], [708, 47, 51, 20, 'grass'], [710, 47, 51, 18, 'grass'],
    [686, 47, 51, 16, 'grass'], [675, 50, 54, 12, 'grass'], [709, 49, 53, 12, 'grass'],
    [711, 49, 53, 12, 'grass'], [687, 51, 55, 10, 'grass'],
    [674, 49, 53, 40, 'horde'], [708, 49, 53, 35, 'horde'], [710, 49, 53, 25, 'horde'],
    [656, 47, 51, 55, 'water'], [692, 47, 51, 45, 'water'],
  ],
  kalos_anistar: [
    [702, 47, 51, 22, 'grass'], [669, 47, 51, 20, 'grass'], [707, 48, 52, 18, 'grass'],
    [676, 47, 51, 16, 'grass'], [677, 47, 51, 14, 'grass'], [703, 49, 53, 14, 'grass'],
    [670, 49, 53, 10, 'grass'], [671, 51, 55, 8, 'grass'],
    [702, 49, 53, 40, 'horde'], [669, 49, 53, 35, 'horde'], [676, 49, 53, 25, 'horde'],
    [690, 47, 51, 55, 'water'], [692, 47, 51, 45, 'water'],
    [720, 50, 50, 450, 'grass'],
  ],
  kalos_shalour: [
    [701, 47, 51, 26, 'grass'], [679, 47, 51, 22, 'grass'], [663, 48, 52, 18, 'grass'],
    [680, 49, 53, 14, 'grass'], [696, 49, 53, 12, 'grass'], [698, 49, 53, 12, 'grass'],
    [703, 48, 52, 12, 'grass'], [681, 52, 56, 8, 'grass'],
    [701, 49, 53, 45, 'horde'], [679, 49, 53, 35, 'horde'], [696, 49, 53, 20, 'horde'],
    [692, 47, 51, 55, 'water'], [690, 47, 51, 45, 'water'],
  ],
  kalos_route5: [
    [661, 45, 49, 24, 'grass'], [662, 47, 51, 20, 'grass'], [679, 46, 50, 24, 'grass'],
    [669, 45, 49, 18, 'grass'], [700, 47, 51, 12, 'grass'], [663, 48, 52, 14, 'grass'],
    [659, 45, 49, 16, 'grass'], [660, 47, 51, 12, 'grass'],
    [679, 48, 52, 55, 'horde'], [663, 48, 52, 45, 'horde'], [661, 48, 52, 40, 'horde'],
    [692, 44, 48, 35, 'water'], [656, 45, 49, 30, 'water'], [129, 40, 45, 20, 'water'],
    [131, 46, 50, 15, 'water'],
  ],
  kalos_lumiose: [
    [663, 48, 52, 24, 'grass'], [679, 48, 52, 22, 'grass'], [700, 49, 53, 20, 'grass'],
    [676, 48, 52, 16, 'grass'], [677, 48, 52, 16, 'grass'], [678, 49, 53, 14, 'grass'],
    [658, 51, 55, 12, 'grass'], [681, 52, 56, 10, 'grass'],
    [681, 50, 54, 55, 'horde'], [700, 50, 54, 45, 'horde'], [663, 50, 54, 40, 'horde'],
    [129, 43, 48, 35, 'water'], [656, 48, 52, 35, 'water'], [692, 48, 52, 30, 'water'],
    [719, 50, 50, 450, 'grass'],
  ],
  kalos_santalune: [
    [669, 46, 50, 24, 'grass'], [677, 46, 50, 22, 'grass'], [702, 47, 51, 20, 'grass'],
    [704, 47, 51, 18, 'grass'], [700, 47, 51, 14, 'grass'], [664, 46, 50, 16, 'grass'],
    [665, 47, 51, 14, 'grass'], [666, 48, 52, 12, 'grass'],
    [704, 48, 52, 52, 'horde'], [700, 48, 52, 46, 'horde'], [664, 48, 52, 40, 'horde'],
    [656, 46, 50, 55, 'water'], [690, 46, 50, 45, 'water'],
    [716, 50, 50, 450, 'grass'],
  ],
  kalos_laverre: [
    [704, 49, 53, 24, 'grass'], [708, 49, 53, 22, 'grass'], [700, 50, 54, 20, 'grass'],
    [681, 50, 54, 16, 'grass'], [705, 51, 55, 14, 'grass'], [710, 49, 53, 14, 'grass'],
    [706, 53, 57, 8, 'grass'], [709, 50, 54, 12, 'grass'],
    [706, 52, 56, 52, 'horde'], [681, 52, 56, 46, 'horde'], [708, 52, 56, 40, 'horde'],
    [690, 49, 53, 55, 'water'], [657, 50, 54, 45, 'water'],
    [717, 50, 50, 300, 'grass'],
  ],
  kalos_snowbelle: [
    [712, 52, 56, 26, 'grass'], [714, 52, 56, 22, 'grass'], [713, 53, 57, 20, 'grass'],
    [715, 54, 58, 14, 'grass'], [706, 53, 57, 14, 'grass'], [681, 54, 58, 12, 'grass'],
    [697, 55, 59, 10, 'grass'], [699, 55, 59, 10, 'grass'],
    [715, 55, 59, 52, 'horde'], [681, 55, 59, 45, 'horde'], [712, 55, 59, 40, 'horde'],
    [131, 52, 56, 55, 'water'], [658, 53, 57, 45, 'water'],
    [718, 50, 50, 330, 'grass'],
  ],
  kalos_league: [
    [658, 54, 58, 35, 'grass'], [700, 54, 58, 32, 'grass'], [663, 53, 57, 30, 'grass'],
    [681, 56, 60, 20, 'grass'], [668, 55, 59, 18, 'grass'], [673, 55, 59, 16, 'grass'],
    [675, 55, 59, 16, 'grass'], [687, 55, 59, 14, 'grass'], [689, 55, 59, 14, 'grass'],
    [691, 56, 60, 12, 'grass'], [695, 55, 59, 12, 'grass'], [697, 57, 61, 10, 'grass'],
    [699, 57, 61, 10, 'grass'], [706, 57, 61, 10, 'grass'], [715, 57, 61, 10, 'grass'],
    [658, 56, 60, 55, 'horde'], [681, 56, 60, 42, 'horde'], [663, 56, 60, 35, 'horde'],
    [129, 48, 52, 35, 'water'], [692, 51, 55, 35, 'water'], [131, 54, 58, 30, 'water'],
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
    lines.splice(wi + 1, ei - wi - 1, ...body);
  }
  total += entries.length;
  console.log(`${zoneId}: ${entries.length} entradas`);
}

writeFileSync(FILE, lines.join('\n'), 'utf8');
console.log(`TOTAL: ${total} entradas em ${Object.keys(POOLS).length} zonas`);
