/**
 * Reescreve os wildPool das zonas de Hoenn com pools diversificados,
 * espÃ©cies canÃ´nicas da Gen 3 que faltavam e lendÃ¡rios (Latias/Latios/Jirachi).
 * Uso: npx tsx scripts/pools.ts
 */
import { readFileSync, writeFileSync } from 'fs';

const FILE = 'src/data/worldMaps.ts';

type E = [number, number, number, number, 'grass' | 'horde' | 'water'];

const POOLS: Record<string, E[]> = {
  // ---- InÃ­cio de Hoenn (Rota 101/102/104, Petalburg, Rustboro) ----
  hoenn_route101: [
    [261, 22, 24, 30, 'grass'], [263, 22, 24, 30, 'grass'], [276, 22, 24, 24, 'grass'],
    [265, 22, 25, 14, 'grass'], [298, 22, 25, 6, 'grass'],
    [263, 24, 26, 40, 'horde'], [276, 24, 26, 35, 'horde'], [261, 24, 26, 25, 'horde'],
    [270, 22, 25, 45, 'water'], [278, 22, 26, 35, 'water'], [129, 23, 26, 20, 'water'],
  ],
  hoenn_route102: [
    [263, 22, 25, 24, 'grass'], [276, 22, 25, 22, 'grass'], [261, 22, 25, 22, 'grass'],
    [273, 23, 26, 15, 'grass'], [270, 23, 26, 10, 'grass'], [280, 24, 27, 7, 'grass'],
    [263, 24, 27, 38, 'horde'], [276, 24, 27, 34, 'horde'], [261, 24, 27, 28, 'horde'],
    [278, 23, 27, 45, 'water'], [271, 24, 27, 35, 'water'], [129, 23, 27, 20, 'water'],
  ],
  hoenn_route104: [
    [261, 23, 26, 24, 'grass'], [265, 23, 26, 20, 'grass'], [263, 23, 26, 20, 'grass'],
    [276, 23, 26, 16, 'grass'], [285, 24, 27, 10, 'grass'], [280, 24, 27, 6, 'grass'],
    [266, 25, 28, 4, 'grass'],
    [265, 25, 27, 40, 'horde'], [261, 25, 27, 32, 'horde'], [276, 25, 27, 28, 'horde'],
    [270, 23, 26, 60, 'water'], [278, 23, 27, 40, 'water'],
  ],
  hoenn_petalburg: [
    [263, 22, 25, 34, 'grass'], [261, 22, 25, 33, 'grass'], [276, 22, 25, 20, 'grass'],
    [265, 23, 26, 13, 'grass'],
    [263, 24, 26, 40, 'horde'], [261, 24, 26, 35, 'horde'], [276, 24, 26, 25, 'horde'],
  ],
  hoenn_rustboro: [
    [261, 23, 26, 40, 'grass'], [263, 23, 26, 35, 'grass'], [276, 23, 26, 25, 'grass'],
    [261, 25, 27, 45, 'horde'], [263, 25, 27, 35, 'horde'], [276, 25, 27, 20, 'horde'],
  ],

  // ---- Oeste central ----
  hoenn_dewford: [
    [261, 24, 27, 30, 'grass'], [263, 24, 27, 25, 'grass'], [276, 24, 27, 25, 'grass'],
    [296, 25, 28, 20, 'grass'],
    [261, 26, 29, 40, 'horde'], [263, 26, 29, 35, 'horde'], [296, 26, 29, 25, 'horde'],
  ],
  hoenn_route117: [
    [263, 24, 27, 22, 'grass'], [276, 24, 27, 20, 'grass'], [261, 24, 27, 18, 'grass'],
    [273, 24, 27, 13, 'grass'], [287, 25, 28, 10, 'grass'], [300, 25, 28, 5, 'grass'],
    [274, 27, 30, 7, 'grass'], [288, 27, 30, 3, 'grass'], [289, 29, 31, 2, 'grass'],
    [263, 26, 29, 36, 'horde'], [276, 26, 29, 34, 'horde'], [261, 26, 29, 30, 'horde'],
  ],
  hoenn_verdanturf: [
    [293, 24, 27, 30, 'grass'], [261, 24, 27, 24, 'grass'], [263, 24, 27, 22, 'grass'],
    [276, 24, 27, 12, 'grass'], [294, 27, 30, 8, 'grass'], [295, 28, 31, 4, 'grass'],
    [293, 26, 29, 45, 'horde'], [261, 26, 29, 30, 'horde'], [263, 26, 29, 25, 'horde'],
  ],
  hoenn_route114: [
    [327, 25, 28, 24, 'grass'], [218, 25, 28, 20, 'grass'], [261, 25, 28, 18, 'grass'],
    [263, 25, 28, 13, 'grass'], [290, 25, 28, 9, 'grass'], [336, 27, 30, 6, 'grass'],
    [262, 27, 30, 5, 'grass'], [291, 28, 31, 3, 'grass'], [292, 28, 31, 2, 'grass'],
    [327, 27, 30, 40, 'horde'], [261, 27, 30, 35, 'horde'], [263, 27, 30, 25, 'horde'],
  ],
  hoenn_fallarbor: [
    [218, 25, 28, 28, 'grass'], [327, 25, 28, 24, 'grass'], [263, 25, 28, 22, 'grass'],
    [276, 25, 28, 18, 'grass'], [262, 27, 30, 8, 'grass'],
    [218, 27, 30, 40, 'horde'], [327, 27, 30, 35, 'horde'], [263, 27, 30, 25, 'horde'],
  ],

  // ---- Ilhas ----
  hoenn_mossdeep: [
    [261, 25, 28, 24, 'grass'], [263, 25, 28, 20, 'grass'], [276, 25, 28, 18, 'grass'],
    [316, 26, 29, 14, 'grass'], [287, 26, 29, 10, 'grass'], [300, 26, 29, 6, 'grass'],
    [264, 26, 29, 5, 'grass'], [301, 28, 31, 3, 'grass'],
    [261, 27, 30, 38, 'horde'], [263, 27, 30, 34, 'horde'], [316, 27, 30, 28, 'horde'],
  ],
  hoenn_pacifidlog: [
    [276, 26, 29, 28, 'grass'], [263, 26, 29, 24, 'grass'], [261, 26, 29, 20, 'grass'],
    [283, 26, 29, 14, 'grass'], [333, 27, 30, 8, 'grass'], [277, 27, 30, 6, 'grass'],
    [276, 28, 31, 40, 'horde'], [263, 28, 31, 35, 'horde'], [261, 28, 31, 25, 'horde'],
  ],

  // ---- Rota/surf ----
  hoenn_slateport: [
    [309, 23, 27, 30, 'grass'], [311, 23, 27, 20, 'grass'], [312, 23, 27, 20, 'grass'],
    [315, 24, 28, 16, 'grass'], [310, 26, 30, 6, 'grass'], [316, 24, 28, 5, 'grass'],
    [317, 27, 31, 3, 'grass'],
    [309, 25, 29, 55, 'horde'], [311, 25, 29, 25, 'horde'], [312, 25, 29, 20, 'horde'],
    [278, 24, 28, 35, 'water'], [318, 24, 28, 35, 'water'], [320, 24, 28, 30, 'water'],
  ],
  hoenn_route106: [
    [278, 23, 27, 35, 'water'], [129, 22, 26, 25, 'water'], [320, 24, 28, 22, 'water'],
    [318, 24, 28, 18, 'water'],
  ],
  hoenn_route124: [
    [278, 26, 30, 24, 'water'], [279, 27, 31, 20, 'water'], [318, 26, 30, 18, 'water'],
    [320, 26, 30, 12, 'water'], [342, 27, 30, 10, 'water'], [319, 28, 31, 8, 'water'],
    [380, 45, 45, 450, 'water'],
  ],
  hoenn_route125: [
    [279, 27, 31, 24, 'water'], [278, 26, 30, 20, 'water'], [318, 26, 30, 18, 'water'],
    [320, 26, 30, 10, 'water'], [370, 26, 29, 10, 'water'], [319, 28, 31, 8, 'water'],
    [381, 45, 45, 450, 'water'],
  ],

  // ---- Cidades grandes ----
  hoenn_mauville: [
    [328, 24, 28, 24, 'grass'], [304, 24, 28, 22, 'grass'], [331, 24, 28, 16, 'grass'],
    [335, 24, 28, 10, 'grass'], [330, 27, 30, 8, 'grass'], [299, 24, 28, 8, 'grass'],
    [307, 25, 28, 6, 'grass'], [360, 25, 28, 3, 'grass'], [332, 27, 30, 2, 'grass'],
    [308, 28, 31, 1, 'grass'],
    [329, 26, 30, 45, 'horde'], [305, 26, 30, 40, 'horde'], [335, 26, 30, 15, 'horde'],
    [339, 23, 27, 60, 'water'], [341, 24, 28, 40, 'water'],
  ],
  hoenn_chimney: [
    [322, 25, 29, 24, 'grass'], [324, 26, 30, 18, 'grass'], [325, 25, 29, 14, 'grass'],
    [338, 26, 30, 12, 'grass'], [323, 27, 31, 10, 'grass'], [218, 25, 29, 10, 'grass'],
    [326, 27, 30, 6, 'grass'], [337, 27, 30, 4, 'grass'], [351, 26, 30, 2, 'grass'],
    [323, 27, 31, 50, 'horde'], [306, 28, 32, 30, 'horde'], [325, 27, 31, 20, 'horde'],
    [339, 25, 29, 60, 'water'], [340, 26, 30, 40, 'water'],
  ],
  hoenn_fortree: [
    [357, 26, 30, 22, 'grass'], [359, 26, 30, 16, 'grass'], [333, 25, 29, 14, 'grass'],
    [286, 27, 30, 12, 'grass'], [352, 26, 30, 8, 'grass'], [313, 26, 30, 8, 'grass'],
    [314, 26, 30, 8, 'grass'], [281, 26, 30, 6, 'grass'], [267, 26, 30, 4, 'grass'],
    [269, 26, 30, 2, 'grass'],
    [359, 27, 31, 40, 'horde'], [334, 27, 31, 35, 'horde'], [284, 27, 30, 15, 'horde'],
    [275, 28, 31, 10, 'horde'],
    [349, 25, 29, 40, 'water'], [350, 28, 31, 30, 'water'], [272, 27, 31, 30, 'water'],
  ],
  hoenn_lilycove: [
    [353, 26, 30, 26, 'grass'], [355, 26, 30, 24, 'grass'], [371, 27, 31, 18, 'grass'],
    [282, 28, 31, 14, 'grass'], [373, 29, 32, 8, 'grass'], [356, 28, 32, 6, 'grass'],
    [358, 28, 32, 4, 'grass'],
    [371, 28, 32, 52, 'horde'], [354, 28, 32, 48, 'horde'],
    [321, 27, 31, 40, 'water'], [319, 27, 31, 35, 'water'], [363, 27, 31, 25, 'water'],
  ],
  hoenn_sootopolis: [
    [280, 27, 30, 26, 'grass'], [374, 27, 31, 24, 'grass'], [282, 28, 32, 22, 'grass'],
    [334, 28, 31, 18, 'grass'], [333, 26, 30, 10, 'grass'],
    [282, 29, 33, 52, 'horde'], [375, 29, 33, 48, 'horde'],
    [129, 24, 28, 26, 'water'], [278, 25, 29, 20, 'water'], [350, 27, 31, 16, 'water'],
    [365, 28, 32, 12, 'water'], [370, 26, 29, 10, 'water'], [366, 27, 31, 8, 'water'],
    [369, 28, 32, 6, 'water'], [364, 29, 32, 2, 'water'],
  ],
  hoenn_evergrande: [
    [282, 32, 36, 32, 'grass'], [374, 32, 36, 30, 'grass'], [254, 33, 37, 20, 'grass'],
    [372, 34, 38, 10, 'grass'], [375, 34, 38, 8, 'grass'],
    [376, 35, 39, 55, 'horde'], [282, 34, 38, 45, 'horde'],
    [129, 28, 32, 35, 'water'], [350, 33, 37, 40, 'water'], [130, 32, 36, 25, 'water'],
  ],

  // ---- Dungeons ----
  hoenn_granite_cave: [
    [74, 9, 13, 24, 'grass'], [41, 9, 12, 20, 'grass'], [66, 10, 13, 12, 'grass'],
    [303, 10, 13, 11, 'grass'], [302, 10, 13, 10, 'grass'], [63, 9, 12, 6, 'grass'],
    [299, 9, 13, 6, 'grass'], [296, 9, 13, 5, 'grass'],
    [345, 10, 14, 2, 'grass'], [346, 12, 15, 2, 'grass'],
    [347, 10, 14, 2, 'grass'], [348, 12, 15, 2, 'grass'],
    [41, 10, 13, 30, 'horde'], [74, 10, 13, 24, 'horde'], [299, 10, 13, 20, 'horde'],
    [66, 11, 14, 26, 'horde'],
  ],
  hoenn_fiery_path: [
    [227, 13, 17, 22, 'grass'], [218, 13, 16, 20, 'grass'], [88, 13, 17, 12, 'grass'],
    [41, 13, 16, 14, 'grass'], [66, 13, 17, 12, 'grass'], [244, 15, 18, 450, 'grass'],
    [322, 13, 17, 6, 'grass'], [324, 15, 18, 4, 'grass'],
    [218, 14, 17, 40, 'horde'], [41, 14, 17, 30, 'horde'], [322, 14, 17, 30, 'horde'],
  ],
  hoenn_meteor_falls: [
    [41, 14, 18, 20, 'grass'], [74, 14, 17, 18, 'grass'], [42, 16, 19, 10, 'grass'],
    [337, 16, 19, 8, 'grass'], [371, 16, 20, 10, 'grass'],
    [129, 14, 18, 8, 'grass'], [318, 15, 19, 6, 'grass'], [340, 16, 20, 6, 'grass'],
    [372, 18, 22, 4, 'grass'],
    [386, 50, 50, 420, 'grass'],
    [41, 15, 18, 30, 'horde'], [74, 15, 18, 22, 'horde'], [42, 17, 20, 24, 'horde'],
    [337, 17, 20, 24, 'horde'],
  ],
  hoenn_cave_of_origin: [
    [41, 36, 40, 24, 'grass'], [42, 38, 42, 20, 'grass'], [302, 37, 41, 14, 'grass'],
    [343, 38, 42, 12, 'grass'], [129, 36, 40, 10, 'grass'], [340, 38, 42, 8, 'grass'],
    [344, 38, 42, 8, 'grass'],
    [382, 50, 50, 250, 'grass'], [383, 50, 50, 250, 'grass'],
  ],
  hoenn_sky_pillar: [
    [41, 42, 46, 26, 'grass'], [42, 44, 48, 18, 'grass'], [333, 44, 48, 16, 'grass'],
    [334, 44, 48, 10, 'grass'], [358, 44, 48, 6, 'grass'],
    [384, 70, 70, 330, 'grass'], [385, 50, 50, 210, 'grass'],
  ],
  hoenn_sealed_chamber: [
    [74, 36, 40, 20, 'grass'], [41, 36, 40, 18, 'grass'], [343, 36, 40, 16, 'grass'],
    [338, 38, 42, 10, 'grass'], [337, 38, 42, 10, 'grass'], [344, 36, 40, 10, 'grass'],
    [360, 36, 40, 8, 'grass'], [361, 36, 40, 5, 'grass'], [362, 38, 42, 3, 'grass'],
    [377, 40, 40, 300, 'grass'], [378, 40, 40, 300, 'grass'], [379, 40, 40, 300, 'grass'],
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
    // wildPool inteiro numa linha sÃ³: preserva prefixo e sufixo (vÃ­rgula final)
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
    lines.splice(wi + 1, ei - wi - 1, ...body); // mantÃ©m a linha '],'
  }
  total += entries.length;
  console.log(`${zoneId}: ${entries.length} entradas`);
}

writeFileSync(FILE, lines.join('\n'), 'utf8');
console.log(`TOTAL: ${total} entradas em ${Object.keys(POOLS).length} zonas`);

