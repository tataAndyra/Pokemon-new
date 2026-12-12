// Gerador/validador de layouts de cave por retângulos (salas + corredores).
// Uso: npx tsx scripts/cavegen.ts <spec>
type Rect = { x: number; y: number; w: number; h: number; ch?: string };
function build(w: number, h: number, rects: Rect[], deco: Record<string, string> = {}): string[] {
  const g: string[][] = Array.from({ length: h }, () => Array(w).fill('#'));
  for (const r of rects) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) g[y][x] = r.ch || '.';
  for (const [k, ch] of Object.entries(deco)) { const [x, y] = k.split(',').map(Number); g[y][x] = ch; }
  return g.map((r) => r.join(''));
}
const WALK = new Set(['.', '=', 'P', 'D', 's']);
function bfs(rows: string[], sx: number, sy: number, smashOk = false) {
  const seen = new Set<string>([`${sx},${sy}`]); const q = [[sx, sy]];
  while (q.length) {
    const [x, y] = q.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || ny >= rows.length || nx >= rows[0].length || seen.has(k)) continue;
      const ch = rows[ny][nx];
      if (WALK.has(ch) || (smashOk && ch === 'r')) { seen.add(k); q.push([nx, ny]); }
    }
  }
  return seen;
}
function report(name: string, rows: string[], spawns: [number, number][], goals: [string, number, number][]) {
  console.log(`\n=== ${name} ===`);
  rows.forEach((r, i) => console.log(String(i).padStart(2), r, r.length !== rows[0].length ? `LEN=${r.length}` : ''));
  const from = bfs(rows, spawns[0][0], spawns[0][1]);
  for (const [label, x, y] of goals) console.log(`${from.has(`${x},${y}`) ? 'OK  ' : 'FAIL'} ${label} (${x},${y}) char=${rows[y][x]}`);
  const withSmash = bfs(rows, spawns[0][0], spawns[0][1], true);
  return { from, withSmash };
}

// ---- Dark Cave (Johto): Violet (oeste) <-> Rota 31 (leste), escura no meio ----
const darkCave = build(32, 20, [
  { x: 1, y: 8, w: 6, h: 4 },          // sala oeste (entrada Violet)
  { x: 7, y: 9, w: 5, h: 2 },          // corredor
  { x: 11, y: 5, w: 2, h: 5 },         // subida
  { x: 10, y: 2, w: 10, h: 4, ch: 'D' }, // sala do meio ESCURA
  { x: 20, y: 3, w: 5, h: 2 },         // corredor leste
  { x: 24, y: 5, w: 2, h: 8 },         // descida
  { x: 26, y: 9, w: 5, h: 4 },         // sala leste (saída Rota 31)
  { x: 3, y: 12, w: 2, h: 4 },         // ramo sul
  { x: 1, y: 16, w: 7, h: 3 },         // sala sul (dead-end, item)
], {
  '0,9': 'P', '0,10': 'P', '31,9': 'P', '31,10': 'P',
  '17,3': '~', '18,3': '~', '17,4': '~', '18,4': '~',
  '3,8': '^', '5,11': 'o', '27,12': '^', '2,16': '*', '6,18': '*',
});
report('Dark Cave', darkCave, [[2, 9]], [
  ['spawn leste (29,9)', 29, 9], ['P leste (31,9)', 31, 9], ['P oeste (0,9)', 0, 9],
  ['sala escura guia (15,4)', 15, 4], ['ramo sul item (4,17)', 4, 17], ['hiker meio (13,2)', 13, 2],
]);

// ---- Diglett's Cave (Kanto): Rota 11 (sul) <-> Rota 2/Floresta Viridian (noroeste) ----
const diglett = build(32, 20, [
  { x: 1, y: 16, w: 10, h: 3 },   // sala sul (entrada Rota 11)
  { x: 5, y: 9, w: 3, h: 8 },    // subida (liga na sala do meio)
  { x: 8, y: 9, w: 9, h: 4 },     // sala do meio
  { x: 15, y: 4, w: 2, h: 6 },    // subida leste
  { x: 10, y: 2, w: 11, h: 3 },   // sala norte
  { x: 5, y: 3, w: 6, h: 2 },     // corredor oeste
  { x: 1, y: 1, w: 5, h: 4 },     // sala noroeste (saída Floresta)
  { x: 17, y: 10, w: 6, h: 2 },   // ramo leste
  { x: 23, y: 9, w: 7, h: 4 },    // sala leste (dead-end, item)
], {
  '5,19': 'P', '6,19': 'P', '0,2': 'P', '0,3': 'P',
  '2,17': '*', '9,16': '*', '24,10': '^', '28,12': '^', '12,11': 'o',
});
report('Diglett', diglett, [[5, 18]], [
  ['P sul (5,19)', 5, 19], ['P noroeste (0,2)', 0, 2], ['sala leste item (26,10)', 26, 10],
  ['sala norte (15,3)', 15, 3], ['excavator meio (12,10)', 12, 10],
]);

// ---- Poço Slowpoke (Johto): descida única com sala profunda dos Rockets ----
const well = build(32, 20, [
  { x: 1, y: 1, w: 7, h: 4 },     // topo (entrada Azalea)
  { x: 8, y: 2, w: 7, h: 2 },     // corredor
  { x: 15, y: 1, w: 8, h: 5 },    // sala do meio (Rocket 1)
  { x: 21, y: 6, w: 2, h: 5 },    // descida
  { x: 14, y: 11, w: 13, h: 5 },  // sala profunda (Rocket 2 + moradora)
  { x: 2, y: 5, w: 2, h: 5 },     // ramo oeste
  { x: 1, y: 10, w: 6, h: 3 },    // sala oeste (dead-end, item)
], {
  '0,1': 'P', '0,2': 'P',
  '10,13': '~', '11,13': '~', '12,13': '~', '10,14': '~', '11,14': '~', '12,14': '~',
  '16,2': '^', '24,12': 'o', '2,11': '*',
});
report('Slowpoke Well', well, [[2, 1]], [
  ['P topo (0,1)', 0, 1], ['rocket1 (18,3)', 18, 3], ['rocket2 (20,12)', 20, 12],
  ['moradora (16,14)', 16, 14], ['ramo oeste item (3,11)', 3, 11],
]);

// ---- Mt. Moon B1F: escadas 1F (NW/NE) -> salas do meio -> escadas B2F (SW/SE) ----
const mtB1 = build(32, 20, [
  { x: 1, y: 1, w: 7, h: 4 },      // NW (escada 1F oeste)
  { x: 24, y: 1, w: 7, h: 4 },     // NE (escada 1F leste)
  { x: 8, y: 2, w: 16, h: 2 },     // corredor norte
  { x: 3, y: 5, w: 2, h: 6 },      // poço oeste
  { x: 27, y: 5, w: 2, h: 6 },     // poço leste
  { x: 1, y: 11, w: 12, h: 4 },    // sala meio-oeste (Clara)
  { x: 20, y: 11, w: 11, h: 4 },   // sala meio-leste (Tiago)
  { x: 13, y: 12, w: 7, h: 2 },    // ligação do meio
  { x: 1, y: 15, w: 7, h: 4 },     // SW (escada B2F oeste)
  { x: 24, y: 15, w: 7, h: 4 },    // SE (escada B2F leste)
  { x: 8, y: 16, w: 16, h: 2 },    // corredor sul
], {
  '1,1': 'P', '30,1': 'P', '1,18': 'P', '30,18': 'P',
  '2,2': '*', '29,2': '*', '6,1': '*', '25,1': '*', '23,13': '~', '22,13': '~', '23,14': '~',
  '10,11': '^', '12,14': '^',
});
report('MtMoon B1F', mtB1, [[2, 1]], [
  ['escada 1F leste (30,1)', 30, 1], ['Clara (6,12)', 6, 12], ['Tiago (25,12)', 25, 12],
  ['escada B2F oeste (1,18)', 1, 18], ['escada B2F leste (30,18)', 30, 18],
]);

// ---- Mt. Moon B2F: topo (2 escadas) -> poço central -> Câmara dos Fósseis ----
const mtB2 = build(32, 20, [
  { x: 1, y: 1, w: 30, h: 2 },     // corredor do topo (spawns (1,1) e (14,1))
  { x: 1, y: 3, w: 7, h: 2 },      // sala oeste do topo
  { x: 24, y: 3, w: 7, h: 2 },     // sala leste do topo (escada (30,1) fica no corredor)
  { x: 14, y: 3, w: 2, h: 8 },     // poço central
  { x: 10, y: 11, w: 13, h: 6 },   // Câmara dos Fósseis
  { x: 4, y: 13, w: 6, h: 2 },     // ramo oeste
  { x: 1, y: 12, w: 4, h: 4 },     // sala oeste (Moon Stone)
  { x: 23, y: 13, w: 3, h: 2 },    // ramo leste
  { x: 26, y: 12, w: 5, h: 4 },    // sala leste (minério)
], {
  '1,1': 'P', '30,1': 'P',
  '12,12': '*', '20,15': '*', '28,13': '*', '28,14': '*', '17,11': '^',
});
report('MtMoon B2F', mtB2, [[1, 1]], [
  ['spawn leste (14,1)', 14, 1], ['escada leste (30,1)', 30, 1],
  ['Otto (13,12)', 13, 12], ['Dr Rocha (16,14)', 16, 14], ['Moon Stone (3,13)', 3, 13], ['ramo leste (28,13)', 28, 13],
]);
