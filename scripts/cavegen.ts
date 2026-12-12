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

// ---- Victory Road (Kanto): sul (Rota 22) -> meio (ace) -> altar Moltres NE -> Planalto ----
const victory = build(32, 20, [
  { x: 8, y: 16, w: 8, h: 3 },    // sala sul (entrada)
  { x: 8, y: 10, w: 2, h: 7 },    // poço oeste
  { x: 1, y: 8, w: 10, h: 4 },    // sala do meio-oeste (ace)
  { x: 11, y: 9, w: 9, h: 2 },    // corredor leste
  { x: 18, y: 5, w: 2, h: 6 },    // poço leste
  { x: 18, y: 2, w: 11, h: 4 },   // altar + saída norte
  { x: 20, y: 1, w: 8, h: 1 },    // faixa da saída (P)
  { x: 1, y: 12, w: 2, h: 3 },    // ramo da alcova (gate r em (2,15))
  { x: 1, y: 16, w: 6, h: 3 },    // alcova (item, atrás de Rock Smash)
], {
  '10,19': 'P', '11,19': 'P', '21,1': 'P', '22,1': 'P', '2,15': 'r', '3,15': 'r',
  '20,3': '^', '27,5': '^', '4,9': 'o', '24,16': '~', '25,16': '~',
});
report('Victory Road', victory, [[10, 18]], [
  ['P norte (21,1)', 21, 1], ['ace (5,9)', 5, 9], ['Moltres (24,2)', 24, 2], ['guia sul (13,17)', 13, 17], ['alcova s/ smash (3,17)', 3, 17],
]);

// ---- Mt. Mortar (Johto): norte (Mahogany) -> meio -> sul (Goldenrod), ramo leste ----
const mortar = build(32, 20, [
  { x: 7, y: 1, w: 8, h: 4 },     // sala norte (saída Mahogany)
  { x: 15, y: 3, w: 6, h: 2 },    // corredor leste
  { x: 20, y: 5, w: 2, h: 6 },    // poço leste
  { x: 14, y: 10, w: 11, h: 4 },  // sala do meio (guia)
  { x: 7, y: 11, w: 8, h: 2 },    // corredor oeste
  { x: 1, y: 13, w: 10, h: 6 },   // sala sudoeste (liga no corredor e na saída sul)
  { x: 25, y: 11, w: 2, h: 1 },   // passagem ramo leste
  { x: 26, y: 10, w: 5, h: 5 },   // sala leste (Bruce)
], {
  '9,1': 'P', '10,1': 'P', '5,19': 'P', '6,19': 'P',
  '8,2': '^', '13,4': '^', '16,12': '~', '17,12': '~', '16,13': '~',
});
report('Mt Mortar', mortar, [[9, 2]], [
  ['guia meio (19,11)', 19, 11], ['Bruce leste (28,12)', 28, 12], ['P sul (5,19)', 5, 19], ['item sudoeste (3,16)', 3, 16],
]);

// ---- Toca do Dragão (Johto): entrada sul -> meio (domador) -> lago norte (Anciã) ----
const den = build(32, 20, [
  { x: 12, y: 16, w: 8, h: 3 },   // sala sul (entrada Blackthorn)
  { x: 12, y: 10, w: 2, h: 7 },   // poço oeste
  { x: 6, y: 7, w: 11, h: 4 },    // sala do meio (domador)
  { x: 17, y: 8, w: 6, h: 2 },    // corredor leste
  { x: 20, y: 3, w: 10, h: 6 },   // sala do lago (Anciã)
  { x: 2, y: 8, w: 5, h: 2 },     // ramo oeste
  { x: 1, y: 5, w: 6, h: 4 },     // sala oeste (item)
], {
  '15,19': 'P', '16,19': 'P',
  '24,5': '~', '25,5': '~', '26,5': '~', '27,5': '~', '24,6': '~', '25,6': '~', '26,6': '~', '27,6': '~', '24,7': '~', '25,7': '~', '26,7': '~', '27,7': '~',
  '7,3': '^',
});
report("Dragon's Den", den, [[15, 18]], [
  ['domador (10,8)', 10, 8], ['Anciã lago (22,3)', 22, 3], ['item oeste (3,6)', 3, 6], ['P sul (15,19)', 15, 19],
]);

// ---- Caverna Granite (Hoenn): entrada sul -> meio -> seção escura -> sala profunda (Flash) ----
const granite = build(32, 20, [
  { x: 1, y: 16, w: 8, h: 3 },    // sala sul (entrada Dewford)
  { x: 9, y: 17, w: 6, h: 1 },    // corredor leste
  { x: 14, y: 11, w: 2, h: 7 },   // poço
  { x: 10, y: 8, w: 10, h: 4 },   // sala do meio (escavador)
  { x: 4, y: 9, w: 7, h: 2, ch: 'D' }, // corredor escuro
  { x: 4, y: 6, w: 2, h: 3, ch: 'D' }, // subida escura p/ sala profunda
  { x: 1, y: 1, w: 9, h: 6 },     // sala profunda
  { x: 2, y: 2, w: 7, h: 3, ch: 'D' }, // interior escuro
  { x: 20, y: 9, w: 5, h: 2 },    // ramo leste
  { x: 25, y: 8, w: 6, h: 4 },    // sala leste (minério)
], {
  '2,19': 'P', '3,19': 'P', '28,9': '*', '29,10': '*', '16,8': '^',
});
report('Granite Cave', granite, [[3, 18]], [
  ['escavador (14,9)', 14, 9], ['Nara profunda (4,2)', 4, 2], ['ramo leste (27,9)', 27, 9], ['P sul (2,19)', 2, 19],
]);

// ---- Túnel Fiery Path (Hoenn): entrada leste (Chimney) -> meio -> sala profunda NW ----
const fiery = build(32, 20, [
  { x: 23, y: 8, w: 8, h: 5 },    // sala leste (entrada)
  { x: 16, y: 9, w: 8, h: 2 },    // corredor oeste
  { x: 9, y: 7, w: 8, h: 5 },     // sala do meio (Zeca)
  { x: 9, y: 3, w: 2, h: 5 },     // poço norte
  { x: 2, y: 1, w: 10, h: 4 },    // sala profunda NW (item)
  { x: 11, y: 12, w: 2, h: 4 },   // ramo sul
  { x: 8, y: 16, w: 8, h: 3 },    // sala sul (cinzas/minério)
], {
  '31,9': 'P', '31,10': 'P',
  '3,2': 's', '4,2': 's', '3,3': 's', '10,17': '*', '9,16': '*', '13,8': '^',
});
report('Fiery Path', fiery, [[29, 9]], [
  ['Zeca (12,9)', 12, 9], ['item profunda (4,2)', 4, 2], ['sala sul (11,17)', 11, 17], ['P leste (31,9)', 31, 9],
]);

// ---- Caminho de Gelo (Johto): topo norte (Blackthorn) serpenteando até o sul (Mahogany) ----
const icepath = build(24, 26, [
  { x: 8, y: 1, w: 8, h: 4 },     // sala do topo (entrada Blackthorn)
  { x: 16, y: 2, w: 4, h: 2 },    // corredor leste
  { x: 19, y: 4, w: 2, h: 7 },    // poço leste
  { x: 11, y: 11, w: 11, h: 4 },  // sala do meio (guia)
  { x: 4, y: 13, w: 8, h: 2 },    // corredor oeste
  { x: 4, y: 15, w: 2, h: 6 },    // poço oeste
  { x: 4, y: 21, w: 10, h: 4 },   // sala do fundo (saída Mahogany)
  { x: 22, y: 12, w: 1, h: 7 },   // ramo leste (Greta)
  { x: 18, y: 19, w: 5, h: 4 },   // sala leste (dead-end)
], {
  '11,1': 'P', '12,1': 'P', '8,25': 'P', '9,25': 'P',
  '10,2': '^', '14,4': '^', '13,12': '~', '14,12': '~', '6,22': '*',
});
report('Ice Path', icepath, [[11, 2]], [
  ['guia meio (16,12)', 16, 12], ['Greta leste (20,20)', 20, 20], ['P sul (8,25)', 8, 25], ['P norte (11,1)', 11, 1],
]);
