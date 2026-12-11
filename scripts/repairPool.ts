/**
 * Repara wildPool multilinha que ficou sem a linha de fechamento '],'.
 * Uso: npx tsx scripts/repairPool.ts
 */
import { readFileSync, writeFileSync } from 'fs';

const FILE = 'src/data/worldMaps.ts';
const lines = readFileSync(FILE, 'utf8').split('\n');
let fixed = 0;

let i = 0;
while (i < lines.length) {
  const m = /^  ([a-z0-9_]+): \{/.exec(lines[i]);
  if (!m) { i++; continue; }
  const zoneId = m[1];
  const zi = i;
  let ze = zi + 1;
  while (ze < lines.length && !/^  [a-z0-9_]+: \{/.test(lines[ze])) ze++;

  const wi = lines.findIndex((l, k) => k > zi && k < ze && l.includes('wildPool: ['));
  if (wi >= 0) {
    const inline = lines[wi].includes('],');
    let closed = inline;
    if (!inline) {
      for (let k = wi + 1; k < ze; k++) {
        if (lines[k].trimStart().startsWith('],')) { closed = true; break; }
      }
    }
    if (!closed) {
      // insere '    ],' antes da primeira propriedade/fechamento seguinte
      let fi = wi + 1;
      while (fi < ze && !/^    [a-zA-Z]/.test(lines[fi]) && !/^  \}/.test(lines[fi])) fi++;
      if (fi >= ze) throw new Error(`nao achou ponto de insercao: ${zoneId}`);
      lines.splice(fi, 0, '    ],');
      fixed++;
      console.log(`reparado: ${zoneId}`);
    }
  }
  i = ze;
}

if (fixed > 0) {
  writeFileSync(FILE, lines.join('\n'), 'utf8');
  console.log(`TOTAL: ${fixed} zonas reparadas`);
} else {
  console.log('nada a reparar');
}
