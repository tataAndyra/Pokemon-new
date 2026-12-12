/**
 * Reescreve os wildPool das zonas de Alola com pools diversificados,
 * espécies canônicas da Gen 7 que faltavam e lendários (25 da região).
 * Uso: npx tsx scripts/poolsAlola.ts
 */
import { readFileSync, writeFileSync } from 'fs';

const FILE = 'src/data/worldMaps.ts';

type E = [number, number, number, number, 'grass' | 'horde' | 'water'];

const POOLS: Record<string, E[]> = {
  // ---- Melemele ----
  alola_route1: [
    [731, 50, 54, 28, 'grass'], [734, 50, 54, 24, 'grass'], [733, 50, 54, 22, 'grass'],
    [744, 50, 54, 20, 'grass'], [732, 52, 56, 14, 'grass'], [735, 53, 57, 10, 'grass'],
    [742, 50, 54, 16, 'grass'], [777, 52, 56, 8, 'grass'],
    [731, 52, 56, 45, 'horde'], [734, 52, 56, 35, 'horde'], [744, 52, 56, 20, 'horde'],
    [789, 55, 55, 600, 'grass'],
  ],
  alola_ikitown: [
    [731, 50, 54, 26, 'grass'], [734, 50, 54, 24, 'grass'], [744, 50, 54, 22, 'grass'],
    [742, 50, 54, 18, 'grass'], [733, 51, 55, 16, 'grass'], [777, 52, 56, 10, 'grass'],
    [732, 52, 56, 12, 'grass'],
    [731, 52, 56, 40, 'horde'], [734, 52, 56, 35, 'horde'], [744, 52, 56, 25, 'horde'],
    [808, 50, 50, 600, 'grass'],
  ],
  alola_melemele: [
    [733, 50, 54, 26, 'grass'], [744, 50, 54, 24, 'grass'], [722, 51, 55, 18, 'grass'],
    [731, 50, 54, 20, 'grass'], [734, 50, 54, 18, 'grass'], [742, 51, 55, 14, 'grass'],
    [743, 53, 57, 8, 'grass'], [732, 52, 56, 12, 'grass'], [778, 52, 56, 10, 'grass'],
    [745, 53, 57, 52, 'horde'], [778, 53, 57, 48, 'horde'],
    [129, 46, 51, 30, 'water'], [746, 50, 55, 35, 'water'], [350, 51, 56, 15, 'water'],
    [748, 52, 57, 20, 'water'],
  ],
  alola_route4: [
    [736, 52, 56, 24, 'grass'], [737, 54, 58, 16, 'grass'], [749, 52, 56, 22, 'grass'],
    [744, 52, 56, 20, 'grass'], [742, 52, 56, 16, 'grass'], [743, 54, 58, 12, 'grass'],
    [738, 56, 60, 10, 'grass'], [750, 56, 60, 8, 'grass'],
    [736, 54, 58, 45, 'horde'], [749, 54, 58, 35, 'horde'], [744, 54, 58, 20, 'horde'],
    [793, 60, 60, 450, 'grass'],
  ],

  // ---- Akala ----
  alola_heahea: [
    [731, 52, 56, 24, 'grass'], [732, 54, 58, 16, 'grass'], [764, 53, 57, 18, 'grass'],
    [742, 52, 56, 16, 'grass'], [743, 54, 58, 12, 'grass'], [761, 53, 57, 14, 'grass'],
    [762, 55, 59, 12, 'grass'], [755, 53, 57, 10, 'grass'],
    [731, 54, 58, 40, 'horde'], [764, 54, 58, 35, 'horde'], [742, 54, 58, 25, 'horde'],
    [797, 60, 60, 450, 'grass'],
  ],
  alola_route5: [
    [753, 53, 57, 24, 'grass'], [754, 55, 59, 16, 'grass'], [761, 53, 57, 22, 'grass'],
    [762, 55, 59, 14, 'grass'], [763, 57, 61, 10, 'grass'], [755, 53, 57, 18, 'grass'],
    [756, 55, 59, 12, 'grass'], [764, 54, 58, 12, 'grass'],
    [753, 55, 59, 45, 'horde'], [761, 55, 59, 35, 'horde'], [755, 55, 59, 20, 'horde'],
    [794, 60, 60, 450, 'grass'],
  ],
  alola_brooklet: [
    [749, 52, 56, 24, 'grass'], [753, 52, 56, 20, 'grass'], [761, 52, 56, 20, 'grass'],
    [754, 55, 59, 12, 'grass'], [750, 54, 58, 14, 'grass'], [763, 55, 59, 12, 'grass'],
    [768, 56, 60, 10, 'grass'],
    [750, 55, 59, 52, 'horde'], [768, 55, 59, 46, 'horde'],
    [748, 53, 57, 50, 'water'], [751, 52, 56, 35, 'water'], [752, 54, 58, 25, 'water'],
    [771, 52, 56, 30, 'water'],
    [787, 60, 60, 330, 'grass'], [807, 60, 60, 330, 'grass'],
  ],
  alola_konikoni: [
    [757, 54, 58, 26, 'grass'], [758, 56, 60, 18, 'grass'], [776, 55, 59, 18, 'grass'],
    [745, 55, 59, 20, 'grass'], [739, 54, 58, 16, 'grass'], [740, 57, 61, 10, 'grass'],
    [758, 56, 60, 52, 'horde'], [776, 56, 60, 46, 'horde'], [757, 56, 60, 40, 'horde'],
    [748, 54, 58, 45, 'water'], [779, 55, 59, 35, 'water'], [771, 54, 58, 20, 'water'],
    [786, 60, 60, 340, 'grass'],
  ],
  alola_paniola: [
    [749, 53, 57, 26, 'grass'], [759, 53, 57, 20, 'grass'], [734, 53, 57, 18, 'grass'],
    [744, 53, 57, 16, 'grass'], [750, 56, 60, 12, 'grass'], [760, 56, 60, 10, 'grass'],
    [735, 55, 59, 12, 'grass'], [731, 53, 57, 14, 'grass'],
    [749, 55, 59, 45, 'horde'], [759, 55, 59, 35, 'horde'], [734, 55, 59, 20, 'horde'],
    [795, 60, 60, 450, 'grass'],
  ],
  alola_route6: [
    [739, 54, 58, 24, 'grass'], [740, 57, 61, 12, 'grass'], [751, 54, 58, 20, 'grass'],
    [752, 56, 60, 14, 'grass'], [771, 54, 58, 18, 'grass'], [749, 54, 58, 16, 'grass'],
    [769, 54, 58, 14, 'grass'], [770, 56, 60, 10, 'grass'],
    [739, 56, 60, 45, 'horde'], [751, 56, 60, 35, 'horde'], [749, 56, 60, 20, 'horde'],
    [803, 60, 60, 450, 'grass'], [804, 60, 60, 450, 'grass'],
  ],

  // ---- Aether Paradise ----
  alola_aether: [
    [772, 56, 60, 20, 'grass'], [778, 56, 60, 22, 'grass'], [748, 56, 60, 20, 'grass'],
    [773, 58, 62, 14, 'grass'], [774, 57, 61, 14, 'grass'], [780, 57, 61, 16, 'grass'],
    [798, 60, 64, 55, 'horde'], [778, 58, 62, 42, 'horde'], [772, 58, 62, 40, 'horde'],
    [788, 58, 62, 20, 'water'], [748, 56, 60, 50, 'water'], [779, 57, 61, 30, 'water'],
    [781, 57, 61, 25, 'water'],
    [798, 60, 60, 70, 'grass'], [801, 60, 60, 70, 'grass'],
  ],

  // ---- Ulaula ----
  alola_route7: [
    [747, 56, 60, 22, 'grass'], [759, 56, 60, 18, 'grass'], [760, 58, 62, 14, 'grass'],
    [765, 57, 61, 14, 'grass'], [769, 56, 60, 16, 'grass'], [770, 58, 62, 12, 'grass'],
    [748, 57, 61, 12, 'grass'],
    [747, 58, 62, 45, 'horde'], [759, 58, 62, 35, 'horde'], [769, 58, 62, 20, 'horde'],
    [748, 56, 60, 50, 'grass'], [779, 57, 61, 30, 'grass'], [781, 57, 61, 20, 'grass'],
    [805, 60, 60, 450, 'grass'],
  ],
  alola_malie: [
    [765, 56, 60, 22, 'grass'], [766, 56, 60, 20, 'grass'], [764, 56, 60, 18, 'grass'],
    [741, 56, 60, 16, 'grass'], [743, 57, 61, 14, 'grass'], [756, 57, 61, 12, 'grass'],
    [774, 57, 61, 10, 'grass'], [755, 56, 60, 12, 'grass'],
    [765, 58, 62, 40, 'horde'], [766, 58, 62, 35, 'horde'], [741, 58, 62, 25, 'horde'],
    [796, 60, 60, 270, 'grass'],
  ],
  alola_ulaula: [
    [736, 55, 59, 22, 'grass'], [738, 56, 60, 20, 'grass'], [767, 55, 59, 20, 'grass'],
    [768, 57, 61, 16, 'grass'], [778, 57, 61, 14, 'grass'], [755, 55, 59, 16, 'grass'],
    [756, 57, 61, 12, 'grass'], [769, 56, 60, 12, 'grass'],
    [738, 58, 62, 52, 'horde'], [768, 58, 62, 46, 'horde'], [767, 58, 62, 40, 'horde'],
    [748, 55, 59, 60, 'water'], [771, 55, 59, 40, 'water'],
    [785, 60, 60, 300, 'grass'], [806, 60, 60, 300, 'grass'],
  ],
  alola_tapu_village: [
    [775, 57, 61, 24, 'grass'], [774, 57, 61, 18, 'grass'], [778, 57, 61, 16, 'grass'],
    [773, 59, 63, 12, 'grass'], [731, 56, 60, 14, 'grass'], [732, 57, 61, 12, 'grass'],
    [733, 57, 61, 14, 'grass'],
    [775, 59, 63, 45, 'horde'], [774, 59, 63, 35, 'horde'], [778, 59, 63, 20, 'horde'],
    [790, 60, 60, 300, 'grass'], [809, 60, 60, 300, 'grass'],
  ],
  alola_po_town: [
    [757, 57, 61, 24, 'grass'], [758, 59, 63, 16, 'grass'], [735, 57, 61, 18, 'grass'],
    [734, 57, 61, 16, 'grass'], [778, 57, 61, 16, 'grass'], [775, 58, 62, 14, 'grass'],
    [774, 58, 62, 12, 'grass'],
    [757, 59, 63, 45, 'horde'], [735, 59, 63, 35, 'horde'], [778, 59, 63, 20, 'horde'],
    [802, 60, 60, 450, 'grass'],
  ],

  // ---- Poni / Lanakila ----
  alola_seafolk: [
    [751, 57, 61, 22, 'grass'], [752, 59, 63, 16, 'grass'], [741, 57, 61, 20, 'grass'],
    [764, 57, 61, 18, 'grass'], [743, 58, 62, 14, 'grass'], [780, 58, 62, 14, 'grass'],
    [742, 57, 61, 12, 'grass'],
    [751, 59, 63, 40, 'horde'], [741, 59, 63, 35, 'horde'], [764, 59, 63, 25, 'horde'],
    [799, 60, 60, 450, 'grass'],
  ],
  alola_poni: [
    [782, 57, 61, 26, 'grass'], [783, 59, 63, 18, 'grass'], [784, 61, 65, 14, 'grass'],
    [780, 57, 61, 22, 'grass'], [750, 58, 62, 20, 'grass'], [769, 57, 61, 16, 'grass'],
    [770, 59, 63, 12, 'grass'],
    [784, 60, 64, 52, 'horde'], [780, 59, 63, 45, 'horde'], [782, 59, 63, 40, 'horde'],
    [748, 57, 61, 55, 'water'], [350, 58, 62, 45, 'water'], [781, 58, 62, 30, 'water'],
    [771, 57, 61, 25, 'water'],
    [788, 62, 62, 300, 'grass'], [792, 65, 65, 300, 'grass'],
  ],
  alola_lanakila: [
    [724, 58, 62, 28, 'grass'], [745, 58, 62, 26, 'grass'], [733, 57, 61, 22, 'grass'],
    [784, 60, 64, 18, 'grass'], [740, 58, 62, 16, 'grass'], [774, 58, 62, 14, 'grass'],
    [737, 58, 62, 12, 'grass'],
    [778, 60, 64, 52, 'horde'], [784, 60, 64, 44, 'horde'], [745, 60, 64, 40, 'horde'],
    [129, 54, 59, 30, 'water'], [746, 57, 62, 35, 'water'], [350, 58, 63, 15, 'water'],
    [658, 59, 64, 20, 'water'],
    [791, 65, 65, 300, 'grass'], [800, 62, 62, 300, 'grass'],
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
