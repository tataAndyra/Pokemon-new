/**
 * Converte tiles '.' em ',' (tall_grass) em retângulos definidos,
 * excluindo automaticamente NPCs, sinais, portais e prédios (inclui portas).
 * Uso: npx tsx scripts/grass.ts
 */
import { readFileSync, writeFileSync } from 'fs';

const FILE = 'src/data/worldMaps.ts';

// [x1, y1, x2, y2] (inclusivo)
const RECTS: Record<string, [number, number, number, number][]> = {
  hoenn_dewford: [
    [1, 1, 8, 1],
    [12, 6, 18, 6],
    [12, 10, 18, 10],
    [12, 12, 18, 12],
    [17, 13, 20, 13],
    [17, 14, 20, 14],
  ],
  hoenn_route114: [
    [11, 1, 17, 5],
    [9, 6, 16, 7],
    [9, 10, 16, 10],
    [11, 13, 17, 13],
    [11, 14, 17, 14],
  ],
  hoenn_mossdeep: [
    [18, 9, 22, 9],
    [14, 10, 20, 12],
    [14, 14, 20, 14],
    [13, 15, 17, 15],
    [13, 16, 17, 16],
  ],
  hoenn_pacifidlog: [
    [11, 1, 16, 1],
    [5, 5, 8, 5],
    [16, 5, 18, 5],
    [15, 6, 18, 6],
    [13, 9, 15, 9],
    [11, 10, 15, 10],
    [11, 14, 18, 14],
  ],
  sinnoh_jubilife: [
    [1, 1, 10, 4], [14, 1, 22, 4], [1, 5, 10, 7], [14, 5, 22, 7],
    [1, 10, 10, 12], [14, 10, 22, 12], [1, 14, 10, 16], [14, 14, 22, 16],
  ],
  sinnoh_oreburgh: [
    [1, 1, 7, 4], [16, 1, 22, 4], [1, 5, 7, 7], [16, 5, 22, 7],
    [1, 10, 10, 12], [14, 10, 22, 12], [1, 14, 10, 16], [14, 14, 22, 16],
  ],
  sinnoh_route207: [
    [1, 1, 7, 9], [12, 1, 18, 9], [1, 10, 7, 11], [12, 10, 18, 11],
    [1, 12, 7, 18], [12, 12, 18, 18],
  ],
  sinnoh_hearthome: [
    [1, 1, 7, 4], [16, 1, 22, 4], [1, 5, 7, 7], [14, 5, 22, 7],
    [1, 10, 7, 12], [14, 10, 22, 12], [1, 14, 10, 16], [14, 14, 22, 16],
  ],
  sinnoh_solaceon: [
    [1, 1, 8, 4], [13, 1, 20, 4], [1, 5, 8, 6], [13, 5, 20, 6],
    [1, 9, 8, 10], [13, 9, 20, 10], [1, 12, 8, 14], [13, 12, 20, 14],
  ],
  sinnoh_celestic: [
    [1, 1, 8, 4], [13, 1, 19, 4], [1, 5, 8, 6], [13, 5, 19, 6],
    [1, 9, 8, 10], [13, 9, 19, 14], [1, 12, 8, 14],
  ],
  sinnoh_pastoria: [
    [1, 1, 7, 4], [16, 1, 22, 4], [1, 5, 9, 7], [14, 5, 22, 7],
    [1, 10, 9, 12], [14, 10, 22, 12], [1, 14, 10, 16], [14, 14, 22, 16],
  ],
  sinnoh_canalave: [
    [1, 1, 9, 4], [13, 1, 19, 4], [1, 5, 9, 10], [13, 5, 19, 10],
    [1, 12, 9, 14], [13, 12, 19, 14],
  ],
  sinnoh_floaroma: [
    [1, 1, 8, 4], [14, 1, 20, 4], [1, 5, 8, 9], [14, 5, 20, 9],
    [1, 11, 8, 14], [14, 11, 20, 14],
  ],
  sinnoh_route211: [
    [1, 1, 7, 9], [12, 1, 18, 9], [1, 10, 7, 18], [12, 10, 18, 16],
  ],
  // ---- Unova ----
  unova_striaton: [
    [1, 1, 8, 6], [15, 1, 22, 6], [1, 9, 8, 12], [15, 9, 22, 12],
    [1, 14, 8, 16], [15, 14, 22, 16],
  ],
  unova_nacrene: [
    [1, 1, 8, 6], [15, 1, 22, 6], [1, 9, 8, 12], [15, 9, 22, 12],
    [1, 14, 8, 16], [15, 14, 22, 16],
  ],
  unova_driftveil: [
    [1, 1, 8, 6], [15, 1, 22, 6], [1, 9, 8, 12], [15, 9, 22, 12],
    [1, 14, 8, 16], [15, 14, 22, 16],
  ],
  unova_mistralton: [
    [1, 1, 8, 6], [15, 1, 22, 6], [1, 9, 8, 12], [15, 9, 22, 12],
    [1, 14, 8, 16], [15, 14, 22, 16],
  ],
  unova_icirrus: [
    [1, 1, 8, 6], [15, 1, 22, 6], [1, 9, 8, 12], [15, 9, 22, 12],
    [1, 14, 8, 16], [15, 14, 22, 16],
  ],
  unova_opelucid: [
    [1, 1, 8, 6], [15, 1, 22, 6], [1, 9, 8, 12], [15, 9, 22, 12],
    [1, 14, 8, 16], [15, 14, 22, 16],
  ],
  unova_accumula: [
    [1, 1, 9, 6], [13, 1, 20, 6], [1, 9, 9, 10], [13, 9, 20, 10],
    [1, 12, 9, 14], [13, 12, 20, 14],
  ],
  unova_lacunosa: [
    [1, 1, 9, 6], [13, 1, 20, 6], [1, 9, 9, 10], [13, 9, 20, 10],
    [1, 12, 9, 14], [13, 12, 20, 14],
  ],
  unova_undella: [
    [1, 1, 9, 6], [13, 1, 20, 6], [1, 9, 9, 10], [13, 9, 20, 10],
    [1, 12, 9, 14], [13, 12, 20, 14],
  ],
  unova_blackcity: [
    [1, 1, 9, 6], [13, 1, 20, 6], [1, 9, 9, 10], [13, 9, 20, 10],
    [1, 12, 9, 14], [13, 12, 20, 14],
  ],
  // ---- Kalos ----
  kalos_vaniville: [
    [1, 1, 9, 6], [13, 1, 20, 6], [1, 9, 9, 10], [13, 9, 20, 10],
    [1, 12, 9, 14], [13, 12, 20, 14],
  ],
  kalos_aquacorde: [
    [1, 1, 9, 6], [13, 1, 20, 6], [1, 9, 9, 10], [13, 9, 20, 10],
    [1, 12, 9, 14], [13, 12, 20, 14],
  ],
  kalos_coumarine: [
    [1, 1, 9, 6], [13, 1, 20, 6], [1, 9, 9, 10], [13, 9, 20, 10],
    [1, 12, 9, 14], [13, 12, 20, 14],
  ],
  kalos_cyllage: [
    [1, 1, 9, 6], [13, 1, 20, 6], [1, 9, 9, 10], [13, 9, 20, 10],
    [1, 12, 9, 14], [13, 12, 20, 14],
  ],
  kalos_ambrette: [
    [1, 1, 9, 6], [13, 1, 20, 6], [1, 9, 9, 10], [13, 9, 20, 10],
    [1, 12, 9, 14], [13, 12, 20, 14],
  ],
  kalos_camphrier: [
    [1, 1, 9, 6], [13, 1, 20, 6], [1, 9, 9, 10], [13, 9, 20, 10],
    [1, 12, 9, 14], [13, 12, 20, 14],
  ],
  kalos_anistar: [
    [1, 1, 9, 6], [13, 1, 20, 6], [1, 9, 9, 10], [13, 9, 20, 10],
    [1, 12, 9, 14], [13, 12, 20, 14],
  ],
  // ---- Alola ----
  alola_ikitown: [
    [1, 1, 9, 6], [13, 1, 20, 6], [1, 9, 9, 10], [13, 9, 20, 10],
    [1, 12, 9, 14], [13, 12, 20, 14],
  ],
  alola_heahea: [
    [1, 1, 9, 6], [13, 1, 20, 6], [1, 9, 9, 10], [13, 9, 20, 10],
    [1, 12, 9, 14], [13, 12, 20, 14],
  ],
  alola_paniola: [
    [1, 1, 9, 6], [13, 1, 20, 6], [1, 9, 9, 10], [13, 9, 20, 10],
    [1, 12, 9, 14], [13, 12, 20, 14],
  ],
  alola_malie: [
    [1, 1, 9, 6], [13, 1, 20, 6], [1, 9, 9, 10], [13, 9, 20, 10],
    [1, 12, 9, 14], [13, 12, 20, 14],
  ],
  alola_po_town: [
    [1, 1, 9, 6], [13, 1, 20, 6], [1, 9, 9, 10], [13, 9, 20, 10],
    [1, 12, 9, 14], [13, 12, 20, 14],
  ],
  alola_tapu_village: [
    [1, 1, 8, 6], [11, 1, 18, 6], [1, 9, 8, 10], [11, 9, 18, 10],
    [1, 12, 8, 14], [11, 12, 18, 14],
  ],
  alola_seafolk: [
    [1, 1, 8, 6], [11, 1, 18, 6], [1, 9, 8, 10], [11, 9, 18, 10],
    [1, 12, 8, 14], [11, 12, 18, 14],
  ],
  // ---- Kanto (cidades com pool morta) ----
  kanto_pewter: [
    [1, 1, 9, 5], [21, 1, 30, 5], [11, 6, 16, 8],
    [1, 15, 9, 17], [21, 15, 30, 17],
  ],
  kanto_saffron: [
    [1, 1, 9, 5], [21, 1, 30, 5], [11, 6, 16, 8],
    [1, 15, 9, 17], [21, 15, 30, 17],
  ],
};

const lines = readFileSync(FILE, 'utf8').split('\n');
let total = 0;

for (const [zoneId, rects] of Object.entries(RECTS)) {
  const zi = lines.findIndex((l) => l.startsWith(`  ${zoneId}: {`));
  if (zi < 0) throw new Error(`zona nao encontrada: ${zoneId}`);
  let ze = zi + 1;
  while (ze < lines.length && !/^  [a-z0-9_]+: \{/.test(lines[ze])) ze++;

  // Exclusões: NPCs, sinais, portais, prédios + portas
  const excl = new Set<string>();
  for (let i = zi; i < ze; i++) {
    const l = lines[i];
    if (l.includes('npcs:') || l.includes('signs:') || l.includes('portals:')) {
      const re = /x:\s*(\d+),\s*y:\s*(\d+)/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(l))) excl.add(`${m[1]},${m[2]}`);
    }
    if (l.includes('buildings:')) {
      const re = /x:\s*(\d+),\s*y:\s*(\d+),\s*w:\s*(\d+),\s*h:\s*(\d+)/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(l))) {
        const [bx, by, bw, bh] = [+m[1], +m[2], +m[3], +m[4]];
        const d1 = bx + Math.floor((bw - 1) / 2);
        const d2 = bx + Math.floor(bw / 2);
        for (let x = bx; x < bx + bw; x++) {
          for (let y = by; y <= by + bh; y++) {
            if (y === by + bh && (x < d1 || x > d2)) continue; // fora da porta
            excl.add(`${x},${y}`);
          }
        }
      }
    }
  }

  let ti = -1;
  for (let i = zi; i < ze; i++) if (lines[i].includes('tiles: parseTiles([')) { ti = i; break; }
  if (ti < 0) throw new Error(`tiles nao encontrados: ${zoneId}`);
  let ei = ti + 1;
  while (ei < ze && !lines[ei].includes(']),')) ei++;

  let before = 0;
  let after = 0;
  let changed = 0;

  for (let li = ti + 1; li < ei; li++) {
    const y = li - (ti + 1);
    const line = lines[li];
    const q1 = line.indexOf("'");
    const q2 = line.lastIndexOf("'");
    if (q1 < 0 || q2 <= q1) continue;
    const row = line.slice(q1 + 1, q2);
    const arr = row.split('');
    before += arr.filter((c) => c === ',' || c === ';').length;
    for (const [x1, y1, x2, y2] of rects) {
      if (y < y1 || y > y2) continue;
      for (let x = x1; x <= x2 && x < arr.length; x++) {
        if (arr[x] !== '.') continue;
        if (excl.has(`${x},${y}`)) continue;
        arr[x] = ',';
        changed++;
      }
    }
    const newRow = arr.join('');
    after += arr.filter((c) => c === ',' || c === ';').length;
    if (newRow !== row) lines[li] = line.slice(0, q1 + 1) + newRow + line.slice(q2);
  }

  total += changed;
  console.log(`${zoneId}: ${changed} tiles convertidos (grama ${before} → ${after})`);
}

if (total > 0) {
  writeFileSync(FILE, lines.join('\n'), 'utf8');
  console.log(`TOTAL: ${total} tiles`);
} else {
  console.log('nada a fazer');
}
