/**
 * Reescreve os wildPool das zonas de Unova com pools diversificados,
 * espécies canônicas da Gen 5 que faltavam e lendários (13 da região).
 * Uso: npx tsx scripts/poolsUnova.ts
 */
import { readFileSync, writeFileSync } from 'fs';

const FILE = 'src/data/worldMaps.ts';

type E = [number, number, number, number, 'grass' | 'horde' | 'water'];

const POOLS: Record<string, E[]> = {
  // ---- Início (Rota 4) ----
  unova_route4: [
    [504, 37, 41, 24, 'grass'], [509, 37, 41, 22, 'grass'], [506, 37, 41, 20, 'grass'],
    [519, 37, 41, 18, 'grass'], [522, 38, 42, 14, 'grass'], [517, 38, 42, 12, 'grass'],
    [551, 38, 42, 16, 'grass'], [554, 38, 42, 14, 'grass'], [505, 39, 43, 6, 'grass'],
    [552, 40, 44, 8, 'grass'], [556, 39, 43, 6, 'grass'], [636, 40, 44, 6, 'grass'],
    [504, 39, 43, 45, 'horde'], [519, 39, 43, 35, 'horde'], [506, 39, 43, 20, 'horde'],
    [550, 37, 41, 55, 'water'], [594, 38, 42, 45, 'water'],
    [494, 45, 45, 630, 'grass'],
  ],

  // ---- Cidades iniciais ----
  unova_accumula: [
    [511, 37, 41, 22, 'grass'], [513, 37, 41, 22, 'grass'], [515, 37, 41, 20, 'grass'],
    [527, 37, 41, 16, 'grass'], [543, 37, 41, 14, 'grass'], [546, 37, 41, 14, 'grass'],
    [548, 37, 41, 14, 'grass'], [557, 38, 42, 12, 'grass'], [512, 39, 43, 6, 'grass'],
    [514, 39, 43, 6, 'grass'], [516, 39, 43, 6, 'grass'], [518, 40, 44, 6, 'grass'],
    [511, 39, 43, 40, 'horde'], [513, 39, 43, 35, 'horde'], [515, 39, 43, 25, 'horde'],
    [580, 37, 41, 55, 'water'], [592, 38, 42, 45, 'water'],
  ],
  unova_striaton: [
    [524, 37, 41, 22, 'grass'], [532, 37, 41, 20, 'grass'], [540, 37, 41, 18, 'grass'],
    [509, 37, 41, 14, 'grass'], [568, 37, 41, 12, 'grass'], [562, 38, 42, 12, 'grass'],
    [525, 39, 43, 8, 'grass'], [533, 39, 43, 6, 'grass'], [504, 37, 41, 8, 'grass'],
    [526, 41, 45, 5, 'grass'], [534, 41, 45, 5, 'grass'],
    [524, 39, 43, 40, 'horde'], [532, 39, 43, 35, 'horde'], [540, 39, 43, 25, 'horde'],
    [535, 37, 41, 55, 'water'], [580, 38, 42, 45, 'water'],
  ],
  unova_nacrene: [
    [506, 37, 41, 22, 'grass'], [519, 37, 41, 20, 'grass'], [527, 37, 41, 16, 'grass'],
    [543, 37, 41, 14, 'grass'], [562, 38, 42, 14, 'grass'], [568, 38, 42, 12, 'grass'],
    [572, 38, 42, 12, 'grass'], [574, 38, 42, 12, 'grass'], [521, 41, 45, 6, 'grass'],
    [528, 40, 44, 6, 'grass'], [576, 42, 46, 4, 'grass'], [507, 39, 43, 6, 'grass'],
    [506, 39, 43, 40, 'horde'], [519, 39, 43, 35, 'horde'], [543, 39, 43, 25, 'horde'],
    [592, 37, 41, 55, 'water'], [550, 38, 42, 45, 'water'],
  ],
  unova_driftveil: [
    [554, 37, 41, 22, 'grass'], [559, 37, 41, 20, 'grass'], [613, 37, 41, 16, 'grass'],
    [588, 37, 41, 14, 'grass'], [616, 38, 42, 14, 'grass'], [597, 38, 42, 12, 'grass'],
    [605, 38, 42, 12, 'grass'], [624, 39, 43, 10, 'grass'], [544, 40, 44, 6, 'grass'],
    [589, 41, 45, 6, 'grass'], [555, 41, 45, 5, 'grass'],
    [554, 39, 43, 40, 'horde'], [559, 39, 43, 35, 'horde'], [613, 39, 43, 25, 'horde'],
    [580, 37, 41, 55, 'water'], [594, 38, 42, 45, 'water'],
  ],
  unova_mistralton: [
    [536, 37, 41, 22, 'grass'], [527, 37, 41, 18, 'grass'], [581, 38, 42, 16, 'grass'],
    [618, 38, 42, 14, 'grass'], [582, 38, 42, 14, 'grass'], [580, 37, 41, 12, 'grass'],
    [583, 40, 44, 6, 'grass'], [584, 42, 46, 4, 'grass'], [537, 41, 45, 6, 'grass'],
    [536, 39, 43, 40, 'horde'], [580, 39, 43, 35, 'horde'], [527, 39, 43, 25, 'horde'],
    [535, 37, 41, 55, 'water'], [592, 38, 42, 45, 'water'],
    [641, 45, 45, 450, 'grass'],
  ],
  unova_icirrus: [
    [543, 37, 41, 20, 'grass'], [590, 37, 41, 18, 'grass'], [562, 38, 42, 16, 'grass'],
    [605, 38, 42, 14, 'grass'], [607, 38, 42, 14, 'grass'], [613, 38, 42, 12, 'grass'],
    [616, 39, 43, 12, 'grass'], [615, 40, 44, 8, 'grass'], [591, 41, 45, 6, 'grass'],
    [606, 41, 45, 6, 'grass'], [608, 41, 45, 6, 'grass'], [609, 43, 47, 4, 'grass'],
    [543, 39, 43, 40, 'horde'], [590, 39, 43, 35, 'horde'], [613, 39, 43, 25, 'horde'],
    [535, 37, 41, 55, 'water'], [592, 38, 42, 45, 'water'],
    [640, 50, 50, 450, 'grass'],
  ],
  unova_opelucid: [
    [570, 37, 41, 22, 'grass'], [509, 37, 41, 18, 'grass'], [622, 38, 42, 16, 'grass'],
    [624, 38, 42, 14, 'grass'], [627, 38, 42, 12, 'grass'], [629, 38, 42, 12, 'grass'],
    [572, 39, 43, 12, 'grass'], [561, 39, 43, 10, 'grass'], [573, 41, 45, 6, 'grass'],
    [620, 41, 45, 6, 'grass'], [631, 40, 44, 6, 'grass'], [632, 40, 44, 6, 'grass'],
    [553, 43, 47, 5, 'grass'],
    [570, 39, 43, 40, 'horde'], [509, 39, 43, 35, 'horde'], [624, 39, 43, 25, 'horde'],
    [550, 37, 41, 55, 'water'], [594, 38, 42, 45, 'water'],
    [645, 45, 45, 450, 'grass'],
  ],
  unova_lacunosa: [
    [582, 37, 41, 20, 'grass'], [613, 37, 41, 18, 'grass'], [614, 39, 43, 14, 'grass'],
    [605, 38, 42, 14, 'grass'], [607, 38, 42, 12, 'grass'], [527, 37, 41, 12, 'grass'],
    [585, 38, 42, 12, 'grass'], [587, 38, 42, 12, 'grass'], [617, 41, 45, 6, 'grass'],
    [529, 40, 44, 6, 'grass'], [530, 42, 46, 4, 'grass'],
    [582, 39, 43, 40, 'horde'], [613, 39, 43, 35, 'horde'], [527, 39, 43, 25, 'horde'],
    [580, 37, 41, 55, 'water'], [592, 38, 42, 45, 'water'],
  ],
  unova_undella: [
    [587, 37, 41, 22, 'grass'], [585, 37, 41, 18, 'grass'], [586, 39, 43, 16, 'grass'],
    [618, 38, 42, 14, 'grass'], [580, 37, 41, 14, 'grass'], [581, 39, 43, 12, 'grass'],
    [592, 38, 42, 12, 'grass'], [593, 40, 44, 10, 'grass'],
    [580, 39, 43, 40, 'horde'], [592, 39, 43, 35, 'horde'], [585, 39, 43, 25, 'horde'],
    [594, 37, 41, 55, 'water'], [550, 38, 42, 45, 'water'],
  ],
  unova_blackcity: [
    [559, 37, 41, 22, 'grass'], [560, 39, 43, 18, 'grass'], [624, 38, 42, 16, 'grass'],
    [599, 37, 41, 14, 'grass'], [605, 38, 42, 12, 'grass'], [568, 37, 41, 12, 'grass'],
    [509, 37, 41, 12, 'grass'], [510, 39, 43, 10, 'grass'], [563, 41, 45, 6, 'grass'],
    [569, 41, 45, 6, 'grass'], [508, 43, 47, 5, 'grass'],
    [559, 39, 43, 40, 'horde'], [624, 39, 43, 35, 'horde'], [599, 39, 43, 25, 'horde'],
    [550, 37, 41, 55, 'water'], [594, 38, 42, 45, 'water'],
  ],
  unova_route13: [
    [585, 38, 42, 22, 'grass'], [586, 40, 44, 18, 'grass'], [587, 38, 42, 16, 'grass'],
    [519, 38, 42, 14, 'grass'], [520, 39, 43, 14, 'grass'], [531, 38, 42, 12, 'grass'],
    [626, 41, 45, 12, 'grass'], [618, 39, 43, 12, 'grass'], [538, 42, 46, 6, 'grass'],
    [539, 42, 46, 6, 'grass'],
    [585, 40, 44, 40, 'horde'], [519, 40, 44, 35, 'horde'], [531, 40, 44, 25, 'horde'],
    [550, 38, 42, 55, 'water'], [594, 39, 43, 45, 'water'],
    [639, 50, 50, 450, 'grass'],
  ],

  // ---- Cidades centrais ----
  unova_castelia: [
    [559, 38, 42, 22, 'grass'], [568, 38, 42, 18, 'grass'], [572, 38, 42, 16, 'grass'],
    [574, 38, 42, 14, 'grass'], [577, 39, 43, 14, 'grass'], [561, 40, 44, 12, 'grass'],
    [519, 38, 42, 10, 'grass'], [522, 39, 43, 10, 'grass'], [564, 42, 46, 6, 'grass'],
    [566, 42, 46, 6, 'grass'], [565, 44, 48, 4, 'grass'], [567, 44, 48, 4, 'grass'],
    [559, 40, 44, 40, 'horde'], [568, 40, 44, 35, 'horde'], [572, 40, 44, 25, 'horde'],
    [592, 38, 42, 55, 'water'], [594, 39, 43, 45, 'water'],
    [642, 45, 45, 450, 'grass'],
  ],
  unova_pinwheel: [
    [540, 39, 43, 20, 'grass'], [541, 39, 43, 18, 'grass'], [542, 41, 45, 14, 'grass'],
    [546, 39, 43, 16, 'grass'], [548, 39, 43, 16, 'grass'], [547, 41, 45, 12, 'grass'],
    [549, 41, 45, 12, 'grass'], [590, 40, 44, 12, 'grass'], [558, 42, 46, 6, 'grass'],
    [545, 42, 46, 6, 'grass'],
    [540, 41, 45, 40, 'horde'], [546, 41, 45, 35, 'horde'], [548, 41, 45, 25, 'horde'],
    [580, 40, 44, 55, 'water'], [581, 41, 45, 45, 'water'],
    [638, 50, 50, 450, 'grass'],
  ],
  unova_nimbasa: [
    [574, 40, 44, 20, 'grass'], [575, 41, 45, 16, 'grass'], [577, 40, 44, 16, 'grass'],
    [578, 41, 45, 14, 'grass'], [585, 40, 44, 14, 'grass'], [587, 40, 44, 12, 'grass'],
    [599, 40, 44, 12, 'grass'], [619, 41, 45, 12, 'grass'], [576, 43, 47, 6, 'grass'],
    [579, 43, 47, 6, 'grass'], [620, 44, 48, 4, 'grass'], [523, 42, 46, 6, 'grass'],
    [574, 42, 46, 40, 'horde'], [577, 42, 46, 35, 'horde'], [585, 42, 46, 25, 'horde'],
    [594, 40, 44, 55, 'water'], [550, 41, 45, 45, 'water'],
    [648, 50, 50, 450, 'grass'],
  ],

  // ---- Dungeon (Charge Stone) ----
  unova_chargestone: [
    [595, 40, 44, 24, 'grass'], [596, 42, 46, 18, 'grass'], [597, 40, 44, 18, 'grass'],
    [599, 41, 45, 16, 'grass'], [602, 41, 45, 14, 'grass'], [600, 43, 47, 12, 'grass'],
    [603, 43, 47, 10, 'grass'], [598, 44, 48, 10, 'grass'], [601, 45, 49, 6, 'grass'],
    [604, 45, 49, 6, 'grass'],
    [595, 42, 46, 45, 'horde'], [599, 42, 46, 35, 'horde'], [602, 42, 46, 20, 'horde'],
    [647, 50, 50, 450, 'grass'],
  ],

  // ---- Final ----
  unova_dragonspiral: [
    [610, 44, 48, 22, 'grass'], [611, 45, 49, 16, 'grass'], [621, 44, 48, 18, 'grass'],
    [622, 44, 48, 16, 'grass'], [633, 45, 49, 14, 'grass'], [623, 46, 50, 12, 'grass'],
    [612, 47, 51, 8, 'grass'], [634, 47, 51, 8, 'grass'], [635, 49, 53, 4, 'grass'],
    [610, 46, 50, 45, 'horde'], [633, 46, 50, 35, 'horde'], [622, 46, 50, 20, 'horde'],
    [592, 44, 48, 55, 'water'], [550, 45, 49, 45, 'water'],
    [643, 50, 50, 250, 'grass'], [644, 50, 50, 250, 'grass'],
  ],
  unova_league: [
    [571, 46, 50, 24, 'grass'], [633, 46, 50, 16, 'grass'], [625, 46, 50, 16, 'grass'],
    [626, 46, 50, 14, 'grass'], [628, 47, 51, 14, 'grass'], [630, 47, 51, 14, 'grass'],
    [637, 48, 52, 14, 'grass'], [635, 49, 53, 8, 'grass'], [573, 47, 51, 6, 'grass'],
    [576, 47, 51, 6, 'grass'], [579, 47, 51, 6, 'grass'], [584, 47, 51, 6, 'grass'],
    [589, 47, 51, 6, 'grass'], [591, 47, 51, 6, 'grass'], [609, 48, 52, 6, 'grass'],
    [617, 47, 51, 6, 'grass'],
    [633, 48, 52, 45, 'horde'], [635, 49, 53, 35, 'horde'], [571, 48, 52, 20, 'horde'],
    [594, 46, 50, 55, 'water'], [550, 47, 51, 45, 'water'],
    [646, 50, 50, 225, 'grass'], [649, 50, 50, 225, 'grass'],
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
