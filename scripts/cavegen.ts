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

// ---- Caverna Cerulean 1F: entrada SE -> meio (ace) -> escadas 2F NW; ramo NE com item ----
const cer1 = build(32, 20, [
  { x: 22, y: 16, w: 9, h: 3 },   // sala SE (entrada)
  { x: 12, y: 17, w: 11, h: 2 },  // corredor oeste
  { x: 12, y: 10, w: 2, h: 8 },   // poço
  { x: 6, y: 7, w: 11, h: 4 },    // sala do meio (Kenji)
  { x: 1, y: 8, w: 6, h: 2 },     // corredor oeste
  { x: 2, y: 3, w: 2, h: 6 },     // poço oeste
  { x: 1, y: 1, w: 8, h: 3 },     // sala NW (escadas 2F)
  { x: 17, y: 8, w: 6, h: 2 },    // ramo leste
  { x: 23, y: 5, w: 8, h: 5 },    // sala NE (item)
], {
  '27,19': 'P', '28,19': 'P', '2,1': 'P', '3,1': 'P',
  '8,10': '^', '15,7': '^', '24,6': '~', '25,6': '~', '14,17': '*',
});
report('Cerulean 1F', cer1, [[27, 18]], [
  ['Kenji (11,8)', 11, 8], ['escadas 2F (2,1)', 2, 1], ['item NE (27,6)', 27, 6], ['P entrada (27,19)', 27, 19],
]);

// ---- Caverna Cerulean 2F: entrada NW -> NE (escadas B1F) -> meio -> ramo SW item ----
const cer2 = build(32, 20, [
  { x: 1, y: 1, w: 8, h: 4 },     // NW (entrada/descida 1F)
  { x: 9, y: 2, w: 12, h: 2 },    // corredor norte
  { x: 21, y: 1, w: 10, h: 4 },   // NE (escadas B1F)
  { x: 24, y: 5, w: 2, h: 6 },    // poço leste
  { x: 16, y: 10, w: 11, h: 4 },  // sala meio-leste (Eve)
  { x: 6, y: 12, w: 11, h: 2 },   // corredor oeste
  { x: 1, y: 13, w: 10, h: 4 },   // sala SW (item)
], {
  '3,2': 'P', '29,2': 'P',
  '13,15': '~', '14,15': '~', '15,15': '~', '13,16': '~', '14,16': '~', '15,16': '~', '22,11': '^',
});
report('Cerulean 2F', cer2, [[2, 2]], [
  ['escadas B1F (29,2)', 29, 2], ['Eve (20,11)', 20, 11], ['item SW (4,14)', 4, 14],
]);

// ---- Caverna Cerulean B1F: entrada NE -> altar do Mewtwo (oeste) -> veterano (sul); ramo leste item ----
const cerB = build(32, 20, [
  { x: 24, y: 1, w: 7, h: 4 },    // NE (entrada)
  { x: 14, y: 3, w: 11, h: 2 },   // corredor oeste
  { x: 14, y: 5, w: 2, h: 6 },    // poço central
  { x: 2, y: 10, w: 12, h: 5 },   // altar do Mewtwo
  { x: 6, y: 15, w: 8, h: 2 },    // corredor sul
  { x: 2, y: 16, w: 11, h: 3 },   // sala do veterano
  { x: 27, y: 5, w: 2, h: 6 },    // poço leste
  { x: 23, y: 10, w: 8, h: 4 },   // sala leste (item)
], {
  '30,2': 'P', '4,11': '*', '3,12': '*', '11,14': '~', '12,14': '~',
});
report('Cerulean B1F', cerB, [[28, 2]], [
  ['Mewtwo (7,11)', 7, 11], ['veterano (6,17)', 6, 17], ['item leste (27,11)', 27, 11], ['P subida (30,2)', 30, 2],
]);

// ---- Ilhas Whirlpool 1F: Cianwood (oeste) -> NE escadas -> SE saída Olivine; ramo SW item ----
const whirl1 = build(32, 20, [
  { x: 1, y: 8, w: 7, h: 5 },     // sala oeste (entrada Cianwood)
  { x: 6, y: 3, w: 2, h: 6 },     // poço oeste
  { x: 1, y: 1, w: 10, h: 3 },    // sala noroeste
  { x: 11, y: 2, w: 14, h: 2 },   // corredor do topo
  { x: 25, y: 1, w: 6, h: 4 },    // sala NE (escadas)
  { x: 27, y: 5, w: 2, h: 9 },    // poço leste
  { x: 22, y: 13, w: 9, h: 6 },   // sala SE (saída Olivine)
  { x: 2, y: 13, w: 2, h: 2 },    // ramo SW
  { x: 1, y: 15, w: 6, h: 3 },    // sala SW (item)
], {
  '0,9': 'P', '0,10': 'P', '31,17': 'P', '31,18': 'P', '30,1': 'P',
  '8,2': '~', '9,2': '~', '24,14': '~', '25,14': '~', '3,9': '^',
});
report('Whirl 1F', whirl1, [[1, 9]], [
  ['escadas NE (30,1)', 30, 1], ['nadadora (27,3)', 27, 3], ['guia (4,10)', 4, 10], ['item SW (3,15)', 3, 15], ['saída SE (31,17)', 31, 17],
]);

// ---- Ilhas Whirlpool B1F: NW entrada -> meio (Ken) -> NE escadas B2F; ramo sul item ----
const whirlB1 = build(32, 20, [
  { x: 1, y: 1, w: 8, h: 4 },     // NW (entrada)
  { x: 9, y: 2, w: 16, h: 2 },    // corredor do topo (alcança a sala NE)
  { x: 16, y: 5, w: 10, h: 5 },   // sala do meio (Ken)
  { x: 24, y: 1, w: 7, h: 3 },    // sala NE (escadas B2F)
  { x: 24, y: 4, w: 2, h: 3 },
  { x: 17, y: 10, w: 2, h: 4 },   // ramo sul
  { x: 13, y: 14, w: 8, h: 4 },   // sala sul (item)
], {
  '1,1': 'P', '30,1': 'P', '18,6': '~', '19,6': '~', '18,7': '~',
});
report('Whirl B1F', whirlB1, [[2, 1]], [
  ['escadas B2F (30,1)', 30, 1], ['Ken (20,7)', 20, 7], ['item sul (16,15)', 16, 15],
]);

// ---- Ilhas Whirlpool B2F: NW entrada -> altar do Lugia (SE); ramo SW item ----
const whirlB2 = build(32, 20, [
  { x: 1, y: 1, w: 8, h: 4 },     // NW (entrada)
  { x: 9, y: 2, w: 12, h: 2 },    // corredor do topo
  { x: 20, y: 3, w: 2, h: 6 },    // poço leste
  { x: 16, y: 9, w: 14, h: 5 },   // altar das marés (Lugia)
  { x: 18, y: 14, w: 2, h: 2 },   // ramo sul
  { x: 14, y: 16, w: 9, h: 3 },   // sala sul (item)
], {
  '1,1': 'P', '24,10': '^', '25,10': '^', '17,11': '~', '18,11': '~',
});
report('Whirl B2F', whirlB2, [[2, 1]], [
  ['Lugia (24,12)', 24, 12], ['guardião (21,10)', 21, 10], ['item sul (17,17)', 17, 17],
]);

// ---- Ruínas de Alph: entrada sul -> câmara central Unown; ramos W/E e câmara norte ----
const alph = build(32, 20, [
  { x: 12, y: 16, w: 8, h: 3 },   // sala sul (entrada)
  { x: 15, y: 10, w: 2, h: 7 },   // poço
  { x: 10, y: 6, w: 12, h: 5 },   // câmara central (Unown)
  { x: 4, y: 8, w: 7, h: 2 },     // ramo oeste
  { x: 1, y: 5, w: 5, h: 6 },     // sala oeste (Fred)
  { x: 22, y: 8, w: 5, h: 2 },    // ramo leste
  { x: 26, y: 5, w: 5, h: 6 },    // sala leste (Hugo)
  { x: 15, y: 2, w: 2, h: 5 },    // poço norte
  { x: 12, y: 1, w: 8, h: 2 },    // câmara norte (item)
], {
  '15,19': 'P', '16,19': 'P', '2,6': '^', '29,6': '^',
});
report('Ruins of Alph', alph, [[15, 18]], [
  ['Fred oeste (3,7)', 3, 7], ['Hugo leste (28,7)', 28, 7], ['item norte (15,1)', 15, 1], ['câmara central (16,8)', 16, 8],
]);

// ---- Seafoam (template por andar): topo (2 salas c/ escadas) -> meio -> fundo (2 descidas) ----
function seafoamFloor(branch: 'NE' | 'SE' | 'SW' | 'altar') {
  const rects: Rect[] = [
    { x: 1, y: 1, w: 7, h: 4 },      // sala topo-oeste (escada (1,1))
    { x: 11, y: 1, w: 7, h: 4 },     // sala topo-meio (escada (14,1))
    { x: 8, y: 2, w: 4, h: 2 },      // ligação topo
    { x: 18, y: 2, w: 13, h: 2 },    // corredor leste do topo
    { x: 24, y: 1, w: 7, h: 4 },     // sala topo-leste
    { x: 3, y: 5, w: 2, h: 4 },      // poço oeste
    { x: 1, y: 9, w: 12, h: 4 },     // sala do meio
    { x: 13, y: 10, w: 14, h: 2 },   // corredor leste do meio
    { x: 27, y: 11, w: 2, h: 6 },    // poço leste (sobrepõe o corredor)
    { x: 3, y: 13, w: 2, h: 3 },     // ligação meio -> fundo-oeste
    { x: 1, y: 16, w: 8, h: 3 },     // sala fundo-oeste (descida (1,18))
    { x: 23, y: 16, w: 8, h: 3 },    // sala fundo-leste (descida (30,18) ou altar)
  ];
  if (branch === 'NE') rects.push({ x: 24, y: 5, w: 2, h: 3 }, { x: 24, y: 8, w: 7, h: 3 });
  if (branch === 'SE') rects.push({ x: 20, y: 12, w: 2, h: 4 }, { x: 20, y: 13, w: 4, h: 4 });
  if (branch === 'SW') rects.push({ x: 6, y: 13, w: 2, h: 3 });
  const deco: Record<string, string> = { '1,1': 'P', '14,1': 'P', '25,2': '~', '26,2': '~', '8,10': '^', '28,17': '*' };
  if (branch !== 'altar') { deco['1,18'] = 'P'; deco['30,18'] = 'P'; }
  return build(32, 20, rects, deco);
}
const sf1 = seafoamFloor('NE');
report('Seafoam B1F', sf1, [[2, 1]], [
  ['escada leste (14,1)', 14, 1], ['Lucia meio (6,10)', 6, 10], ['guia topo (4,2)', 4, 2], ['sala leste (27,2)', 27, 2], ['descida oeste (1,18)', 1, 18], ['descida leste fundo (27,17)', 27, 17],
]);
const sf4 = seafoamFloor('altar');
report('Seafoam B4F (altar)', sf4, [[2, 1]], [
  ['guardião (4,2)', 4, 2], ['sala fundo-oeste (4,17)', 4, 17],
]);
report('Seafoam B2F (SE)', seafoamFloor('SE'), [[2, 1]], [['Ralf meio (8,10)', 8, 10], ['descida leste (30,18)', 30, 18]]);
report('Seafoam B3F (SW)', seafoamFloor('SW'), [[2, 1]], [['Ingrid meio (8,10)', 8, 10], ['descida oeste (1,18)', 1, 18]]);

// ---- Meteor Falls (Hoenn): entrada SE -> meio -> sala profunda NE; ramo NW item ----
const meteor = build(32, 20, [
  { x: 20, y: 13, w: 10, h: 5 },   // sala SE (entrada)
  { x: 12, y: 15, w: 9, h: 2 },    // corredor oeste
  { x: 12, y: 8, w: 2, h: 8 },     // poço oeste
  { x: 6, y: 5, w: 10, h: 4 },     // sala do meio
  { x: 16, y: 6, w: 7, h: 2 },     // corredor leste (alcança a sala profunda)
  { x: 22, y: 1, w: 9, h: 5 },     // sala profunda NE (sábio)
  { x: 8, y: 2, w: 2, h: 3 },      // ramo NW
  { x: 4, y: 1, w: 8, h: 3 },      // sala NW (item)
], {
  '28,18': 'P', '29,18': 'P', '24,2': '~', '25,2': '~', '24,3': '~', '7,6': '^', '28,16': '*',
});
report('Meteor Falls', meteor, [[26, 16]], [
  ['sábio (26,3)', 26, 3], ['item NW (7,2)', 7, 2], ['P entrada (28,18)', 28, 18], ['meio (10,6)', 10, 6],
]);

// ---- Caverna da Origem (Hoenn): entrada SE -> meio -> altar primal NW; ramo leste ----
const origin = build(32, 20, [
  { x: 22, y: 15, w: 8, h: 3 },   // sala SE (entrada)
  { x: 14, y: 16, w: 9, h: 2 },   // corredor oeste
  { x: 14, y: 10, w: 2, h: 7 },   // poço
  { x: 8, y: 7, w: 10, h: 4 },    // sala do meio
  { x: 9, y: 3, w: 2, h: 5 },     // poço norte
  { x: 2, y: 1, w: 10, h: 4 },    // altar primal NW (sábio)
  { x: 18, y: 8, w: 6, h: 2 },    // ramo leste
  { x: 24, y: 7, w: 7, h: 5 },    // sala leste (minério)
], {
  '28,18': 'P', '29,18': 'P', '27,8': '*', '28,9': '*', '17,7': '^', '3,2': '~', '4,2': '~',
});
report('Cave of Origin', origin, [[25, 16]], [
  ['sábio altar (6,2)', 6, 2], ['sala leste (27,9)', 27, 9], ['P entrada (28,18)', 28, 18], ['meio (12,8)', 12, 8],
]);

// ---- Sky Pillar (Hoenn): subida em zigue-zague até o altar do topo ----
const pillar = build(24, 26, [
  { x: 8, y: 21, w: 8, h: 4 },    // base (entrada)
  { x: 8, y: 15, w: 2, h: 7 },    // poço oeste
  { x: 2, y: 12, w: 9, h: 4 },    // sala meio-oeste
  { x: 11, y: 13, w: 7, h: 2 },   // corredor leste
  { x: 17, y: 7, w: 2, h: 7 },    // poço leste
  { x: 13, y: 4, w: 9, h: 4 },    // sala meio-leste
  { x: 6, y: 5, w: 8, h: 2 },     // corredor oeste do topo
  { x: 3, y: 1, w: 10, h: 4 },    // altar do topo (guardião)
  { x: 3, y: 5, w: 2, h: 4 },     // ramo oeste
  { x: 1, y: 9, w: 7, h: 3 },     // sala oeste (item)
], {
  '11,25': 'P', '12,25': 'P', '9,22': '^', '19,5': '^', '3,10': '*',
});
report('Sky Pillar', pillar, [[11, 24]], [
  ['guardião topo (7,2)', 7, 2], ['item oeste (4,10)', 4, 10], ['meio-leste (17,5)', 17, 5], ['P base (11,25)', 11, 25],
]);

// ---- Câmara Selada (Hoenn): entrada SW -> meio -> sala dos Regis NE; ramo NW item ----
const sealed = build(32, 20, [
  { x: 1, y: 15, w: 8, h: 3 },    // sala SW (entrada)
  { x: 3, y: 10, w: 2, h: 6 },    // poço oeste
  { x: 1, y: 7, w: 10, h: 4 },    // sala do meio
  { x: 11, y: 8, w: 8, h: 2 },    // corredor leste
  { x: 19, y: 4, w: 11, h: 5 },   // sala dos Regis NE
  { x: 5, y: 3, w: 2, h: 5 },     // ramo NW
  { x: 2, y: 1, w: 8, h: 3 },     // sala NW (item)
], {
  '2,18': 'P', '3,18': 'P',
  '21,5': '^', '24,5': '^', '27,5': '^', '21,6': '^', '27,6': '^',
});
report('Sealed Chamber', sealed, [[3, 17]], [
  ['arqueólogo (24,6)', 24, 6], ['item NW (5,2)', 5, 2], ['P entrada (2,18)', 2, 18], ['meio (5,8)', 5, 8],
]);

// ---- Pokémon Tower (Lavender): subida em espiral por andar, escadas nos cantos ----
const tower1 = build(32, 20, [
  { x: 2, y: 6, w: 9, h: 5 },     // sala de entrada (spawn (6,8) do App)
  { x: 5, y: 11, w: 2, h: 7 },    // corredor sul p/ saída
  { x: 3, y: 17, w: 7, h: 3 },    // sala de saída (P (5,19)(6,19))
  { x: 11, y: 8, w: 7, h: 2 },    // corredor leste
  { x: 17, y: 3, w: 2, h: 6 },    // poço norte
  { x: 14, y: 1, w: 11, h: 3 },   // sala do topo
  { x: 25, y: 2, w: 6, h: 2 },    // corredor NE (escada (30,1))
  { x: 1, y: 13, w: 5, h: 4 },    // ramo SW (item)
  { x: 1, y: 14, w: 5, h: 1 },
], {
  '5,19': 'P', '6,19': 'P', '30,1': 'P', '20,2': '^', '4,7': 'o',
});
report('Tower 1F', tower1, [[6, 8]], [
  ['saída (5,19)', 5, 19], ['escada 2F (30,1)', 30, 1], ['treinador topo (20,2)', 20, 2], ['acolyte (6,9)', 6, 9], ['item SW (3,14)', 3, 14],
]);

const tower2 = build(32, 20, [
  { x: 1, y: 1, w: 8, h: 4 },     // NW (escada desce (1,1))
  { x: 3, y: 5, w: 2, h: 6 },     // poço oeste
  { x: 1, y: 11, w: 12, h: 4 },   // sala do meio (channeler)
  { x: 13, y: 12, w: 8, h: 2 },   // corredor leste
  { x: 20, y: 6, w: 2, h: 7 },    // poço leste
  { x: 20, y: 1, w: 11, h: 5 },   // sala NE (escada sobe (30,1))
  { x: 24, y: 14, w: 7, h: 4 },   // ramo SE (item)
  { x: 21, y: 13, w: 4, h: 2 },
], {
  '1,1': 'P', '30,1': 'P', '22,3': '^',
});
report('Tower 2F', tower2, [[1, 1]], [
  ['escada sobe (30,1)', 30, 1], ['channeler (10,12)', 10, 12], ['item SE (27,15)', 27, 15],
]);

const tower3 = build(32, 20, [
  { x: 1, y: 1, w: 8, h: 4 },     // NW (escada desce (1,1))
  { x: 9, y: 2, w: 10, h: 2 },    // corredor do topo
  { x: 19, y: 1, w: 12, h: 4 },   // sala NE (escada sobe (30,1))
  { x: 27, y: 5, w: 2, h: 6 },    // poço leste
  { x: 16, y: 10, w: 14, h: 4 },  // sala do meio (Alma)
  { x: 4, y: 12, w: 12, h: 2 },   // corredor oeste
  { x: 1, y: 13, w: 6, h: 4 },    // sala SW (item)
], {
  '1,1': 'P', '30,1': 'P', '22,11': '^', '5,14': '~',
});
report('Tower 3F', tower3, [[1, 1]], [
  ['escada sobe (30,1)', 30, 1], ['Alma (22,11)', 22, 11], ['item SW (3,14)', 3, 14],
]);

const towerRoof = build(32, 20, [
  { x: 3, y: 16, w: 8, h: 3 },    // sala sul (spawn (6,18), saída (5,18))
  { x: 10, y: 12, w: 2, h: 5 },   // poço
  { x: 6, y: 8, w: 10, h: 5 },    // sala do meio
  { x: 15, y: 4, w: 2, h: 5 },    // poço norte
  { x: 12, y: 1, w: 11, h: 4 },   // altar do topo (Fuji)
  { x: 4, y: 9, w: 4, h: 2 },     // ramo oeste
  { x: 1, y: 7, w: 5, h: 5 },     // sala oeste (item)
], {
  '6,18': 'P', '5,18': 'P', '18,2': '*', '19,2': '*',
});
report('Tower Roof', towerRoof, [[7, 17]], [
  ['Fuji (17,2)', 17, 2], ['item oeste (3,8)', 3, 8], ['desce (6,18)', 6, 18],
]);

// ---- Torres de Johto: mesmas plantas da Pokémon Tower, deco própria ----
function redeco(rows: string[], deco: Record<string, string>): string[] {
  const g = rows.map((r) => r.split(''));
  for (const [k, ch] of Object.entries(deco)) { const [x, y] = k.split(',').map(Number); if (g[y][x] === '.') g[y][x] = ch; }
  return g.map((r) => r.join(''));
}
const tin1 = redeco(tower1, { '3,8': '^', '8,9': '^', '16,7': '~', '22,2': '*', '15,11': '^' });
const tin2 = redeco(tower2, { '5,2': '^', '25,4': '~', '14,11': '^' });
const tin3 = redeco(tower3, { '6,3': '*', '24,2': '^', '18,10': '~' });
const sprout1 = redeco(tower1, { '3,7': 's', '8,8': 's', '21,2': '^', '15,12': '*' });
const sprout2 = redeco(tower2, { '6,2': 's', '26,3': '^', '12,13': '*' });
report('Tin 1F seed', tin1, [[6, 8]], [['topo (19,2)', 19, 2], ['SW (3,14)', 3, 14]]);
report('Tin 3F seed', tin3, [[1, 1]], [['Suicune meio (21,11)', 21, 11]]);

// Sprout 3F: desce NW (1,1), altar do Ancião no meio-leste, saída-sulco p/ Violet no fundo
const sprout3 = build(32, 20, [
  { x: 1, y: 1, w: 8, h: 4 },     // NW (escada desce (1,1))
  { x: 9, y: 2, w: 12, h: 2 },    // corredor do topo
  { x: 3, y: 5, w: 2, h: 6 },     // poço oeste
  { x: 1, y: 11, w: 12, h: 4 },   // sala do meio
  { x: 13, y: 12, w: 9, h: 2 },   // corredor leste (altar)
  { x: 22, y: 10, w: 9, h: 5 },   // altar do Ancião (leste)
  { x: 16, y: 14, w: 2, h: 5 },   // descida p/ saída (sobrepõe o corredor)
  { x: 12, y: 17, w: 10, h: 3 },  // sala sul (saída Violet (15,19)(16,19))
], {
  '1,1': 'P', '15,19': 'P', '16,19': 'P', '24,11': '^', '5,12': '*',
});
report('Sprout 3F', sprout3, [[1, 1]], [
  ['Ancião (26,12)', 26, 12], ['saída (15,19)', 15, 19], ['meio (6,12)', 6, 12],
]);

// Torre Queimada: entrada sul -> meio (sábio) -> salão dos 3 altares ao norte
const burned = build(32, 20, [
  { x: 3, y: 16, w: 8, h: 3 },    // sala sul (entrada (5,8) -> novo (6,17))
  { x: 5, y: 11, w: 2, h: 6 },    // poço
  { x: 1, y: 8, w: 14, h: 4 },    // sala do meio (sábio)
  { x: 15, y: 9, w: 8, h: 2 },    // corredor leste
  { x: 20, y: 4, w: 2, h: 6 },    // poço dos altares
  { x: 14, y: 1, w: 16, h: 5 },   // salão dos altares (Raikou/Entei/Suicune)
  { x: 1, y: 12, w: 5, h: 4 },    // ramo oeste (item)
], {
  '5,19': 'P', '6,19': 'P', '16,4': '^', '29,4': '^', '5,13': '*',
});
report('Burned Tower', burned, [[6, 17]], [
  ['sábio (10,10)', 10, 10], ['Raikou (16,2)', 16, 2], ['Suicune (22,2)', 22, 2], ['Entei (28,2)', 28, 2], ['item oeste (3,13)', 3, 13],
]);

// ---- Mansão Pokémon 1F: entrada sul (8,9) -> NW (cientista) e NE (escada 2F); ramo SE item ----
const mansion1 = build(32, 20, [
  { x: 4, y: 7, w: 9, h: 5 },     // sala de entrada (spawn (8,9))
  { x: 8, y: 12, w: 2, h: 7 },    // corredor sul p/ saída
  { x: 5, y: 17, w: 8, h: 3 },    // sala de saída (P (8,19)(9,19))
  { x: 1, y: 8, w: 4, h: 2 },     // corredor oeste
  { x: 2, y: 5, w: 2, h: 3 },     // poço p/ sala NW
  { x: 1, y: 1, w: 8, h: 5 },     // sala NW (cientista)
  { x: 13, y: 8, w: 8, h: 2 },    // corredor leste
  { x: 21, y: 5, w: 10, h: 5 },   // sala NE-mid
  { x: 28, y: 2, w: 2, h: 4 },    // poço p/ escada
  { x: 24, y: 1, w: 7, h: 2 },    // sala da escada (P (30,1))
  { x: 24, y: 10, w: 2, h: 4 },   // ramo SE
  { x: 21, y: 14, w: 8, h: 4 },   // sala SE (item)
], { '8,19': 'P', '9,19': 'P', '30,1': 'P', '3,2': '^', '26,6': '*' });
report('Mansion 1F', mansion1, [[8, 9]], [
  ['caretaker (10,9)', 10, 9], ['cientista (4,3)', 4, 3], ['escada (30,1)', 30, 1], ['item SE (24,15)', 24, 15], ['saída (8,19)', 8, 19],
]);

// ---- Mansão Pokémon 2F: NW (desce) -> SW (bibliotecária) -> ME (pesquisador) -> NE (desce B1F) ----
const mansion2 = build(32, 20, [
  { x: 1, y: 1, w: 8, h: 4 },     // NW (escada desce (1,1), spawn (2,1))
  { x: 3, y: 5, w: 2, h: 8 },     // poço oeste
  { x: 2, y: 13, w: 10, h: 4 },   // sala SW (bibliotecária)
  { x: 12, y: 14, w: 7, h: 2 },   // corredor leste
  { x: 18, y: 10, w: 12, h: 4 },  // sala do meio-leste (pesquisador)
  { x: 27, y: 5, w: 2, h: 6 },    // poço leste
  { x: 21, y: 1, w: 10, h: 4 },   // sala NE (escada B1F (30,1), item)
], { '1,1': 'P', '30,1': 'P', '25,11': '^' });
report('Mansion 2F', mansion2, [[2, 1]], [
  ['bibliotecária (5,14)', 5, 14], ['pesquisador (24,11)', 24, 11], ['escada B1F (30,1)', 30, 1], ['item NE (29,3)', 29, 3],
]);

// ---- Mansão Pokémon B1F: NW entrada -> sala profunda (chefe); ramo NE item ----
const mansionB = build(32, 20, [
  { x: 1, y: 1, w: 8, h: 4 },     // NW (escada sobe (1,1), spawn (2,1))
  { x: 9, y: 2, w: 11, h: 2 },    // corredor do topo
  { x: 20, y: 1, w: 9, h: 4 },    // sala NE (item)
  { x: 14, y: 4, w: 2, h: 6 },    // poço central
  { x: 8, y: 10, w: 15, h: 6 },   // sala profunda (chefe + assistente)
], { '1,1': 'P', '21,4': '*', '10,12': '^' });
report('Mansion B1F', mansionB, [[2, 1]], [
  ['chefe (16,14)', 16, 14], ['assistente (20,13)', 20, 13], ['item NE (27,2)', 27, 2],
]);

// ---- Usina Elétrica: entrada sul (8,9) -> NW item / altar Zapdos NE / sala SE engenheiro ----
const plant = build(32, 20, [
  { x: 4, y: 7, w: 9, h: 5 },     // sala de entrada (spawn (8,9))
  { x: 8, y: 12, w: 2, h: 7 },    // corredor sul p/ saída
  { x: 5, y: 17, w: 8, h: 3 },    // sala de saída (P (8,19)(9,19))
  { x: 1, y: 8, w: 4, h: 2 },     // corredor oeste
  { x: 2, y: 5, w: 2, h: 3 },     // poço p/ sala NW
  { x: 1, y: 1, w: 8, h: 5 },     // sala NW (item)
  { x: 13, y: 8, w: 6, h: 2 },    // corredor leste
  { x: 18, y: 4, w: 2, h: 5 },    // poço norte
  { x: 16, y: 1, w: 10, h: 4 },   // altar do Zapdos (NE)
  { x: 24, y: 5, w: 2, h: 9 },    // poço leste
  { x: 20, y: 14, w: 10, h: 4 },  // sala SE (engenheiro)
], { '8,19': 'P', '9,19': 'P', '17,1': '*', '18,1': '*', '26,15': '^' });
report('Power Plant', plant, [[8, 9]], [
  ['guia (11,9)', 11, 9], ['item NW (3,2)', 3, 2], ['Zapdos (20,2)', 20, 2], ['engenheiro (25,15)', 25, 15], ['saída (8,19)', 8, 19],
]);

// ---- Esconderijo Rocket: entrada oeste (2,6) -> meio -> escritório do Giovanni (NE) ----
const hideout = build(32, 20, [
  { x: 1, y: 4, w: 7, h: 6 },     // sala de entrada (spawn (2,6))
  { x: 2, y: 10, w: 2, h: 8 },    // corredor sul p/ saída
  { x: 1, y: 16, w: 7, h: 4 },    // sala de saída (P (1,19)(2,19)) + ramo SW
  { x: 8, y: 6, w: 9, h: 2 },     // corredor leste
  { x: 14, y: 1, w: 9, h: 5 },    // sala do meio-norte (cientista)
  { x: 23, y: 3, w: 2, h: 2 },    // corredor do escritório
  { x: 25, y: 1, w: 6, h: 4 },    // escritório do Giovanni (NE)
  { x: 20, y: 6, w: 2, h: 5 },    // poço leste
  { x: 17, y: 11, w: 9, h: 4 },   // sala SE (rocket2)
  { x: 8, y: 12, w: 9, h: 2 },    // corredor sul-oeste
  { x: 1, y: 12, w: 7, h: 4 },    // sala SW (rocket1 + item)
], { '1,19': 'P', '2,19': 'P', '18,2': '^', '27,15': '*' });
report('Rocket Hideout', hideout, [[2, 6]], [
  ['rocket1 SW (5,13)', 5, 13], ['item SW (3,14)', 3, 14], ['cientista (16,3)', 16, 3], ['Giovanni (27,3)', 27, 3], ['rocket2 SE (24,14)', 24, 14], ['saída (1,19)', 1, 19],
]);

// ---- QG Rocket (Mahogany): entrada sul (8,11) -> oeste -> escritório da Protona (NW); ramo NE ----
const rocketHQ = build(32, 20, [
  { x: 4, y: 9, w: 9, h: 5 },     // sala de entrada (spawn (8,11))
  { x: 8, y: 14, w: 2, h: 5 },    // corredor sul p/ saída
  { x: 5, y: 17, w: 8, h: 3 },    // sala de saída (P (8,19)(9,19))
  { x: 4, y: 5, w: 2, h: 5 },     // poço oeste
  { x: 1, y: 6, w: 9, h: 4 },     // sala do meio-oeste (rocket1)
  { x: 4, y: 1, w: 10, h: 3 },    // escritório da Protona (NW)
  { x: 4, y: 3, w: 2, h: 3 },     // ligação poço -> escritório
  { x: 13, y: 11, w: 7, h: 2 },   // corredor leste
  { x: 20, y: 12, w: 8, h: 4 },   // sala SE (rocket2)
  { x: 24, y: 5, w: 2, h: 8 },    // poço nordeste
  { x: 20, y: 1, w: 10, h: 4 },   // sala NE (dead-end, minério)
], { '8,19': 'P', '9,19': 'P', '28,2': '*', '6,3': '^' });
report('Rocket HQ', rocketHQ, [[8, 11]], [
  ['rocket1 (4,8)', 4, 8], ['Protona (6,2)', 6, 2], ['estoque (9,2)', 9, 2], ['rocket2 (24,13)', 24, 13], ['shopkeeper entrada (11,11)', 11, 11], ['saída (8,19)', 8, 19],
]);

// ---- Silph Co 1F: lobby sul (spawn (6,9)) -> NE escadas; ramo NW item ----
const silph1 = build(32, 20, [
  { x: 2, y: 6, w: 10, h: 5 },    // lobby (spawn (6,9))
  { x: 6, y: 11, w: 2, h: 8 },    // corredor sul p/ saída
  { x: 4, y: 17, w: 7, h: 3 },    // sala de saída (P (6,19)(7,19))
  { x: 2, y: 3, w: 2, h: 4 },     // poço oeste
  { x: 1, y: 1, w: 8, h: 3 },     // sala NW (item)
  { x: 12, y: 8, w: 8, h: 2 },    // corredor leste
  { x: 18, y: 3, w: 2, h: 6 },    // poço norte
  { x: 17, y: 1, w: 14, h: 3 },   // sala NE (rocket + escada (30,1))
], { '6,19': 'P', '7,19': 'P', '30,1': 'P', '24,2': '^' });
report('Silph 1F', silph1, [[6, 9]], [
  ['recepção (9,9)', 9, 9], ['item NW (3,2)', 3, 2], ['rocket NE (21,2)', 21, 2], ['escada (30,1)', 30, 1], ['saída (6,19)', 6, 19],
]);

// ---- Silph Co 2F: NW desce -> meio (rocket) -> NE escada; ramo SE item ----
const silph2 = build(32, 20, [
  { x: 1, y: 1, w: 8, h: 4 },     // NW (desce (1,1), spawn (2,1))
  { x: 3, y: 5, w: 2, h: 6 },     // poço oeste
  { x: 1, y: 11, w: 12, h: 4 },   // sala do meio (rocket)
  { x: 13, y: 12, w: 8, h: 2 },   // corredor leste
  { x: 20, y: 6, w: 2, h: 7 },    // poço leste
  { x: 17, y: 1, w: 14, h: 5 },   // sala NE (escada (30,1))
  { x: 27, y: 6, w: 2, h: 4 },    // ramo SE
  { x: 22, y: 10, w: 9, h: 4 },   // sala SE (item)
], { '1,1': 'P', '30,1': 'P', '24,2': '^' });
report('Silph 2F', silph2, [[2, 1]], [
  ['rocket meio (6,11)', 6, 11], ['escada (30,1)', 30, 1], ['item SE (27,11)', 27, 11],
]);

// ---- Silph Co 3F: NW desce -> meio-oeste item -> executivo SE -> saída sul ----
const silph3 = build(32, 20, [
  { x: 1, y: 1, w: 8, h: 4 },     // NW (desce (1,1), spawn (2,1))
  { x: 3, y: 5, w: 2, h: 6 },     // poço oeste
  { x: 2, y: 11, w: 11, h: 4 },   // sala meio-oeste (item)
  { x: 13, y: 12, w: 7, h: 2 },   // corredor leste
  { x: 20, y: 10, w: 10, h: 5 },  // sala do executivo (SE)
  { x: 20, y: 15, w: 2, h: 3 },   // corredor p/ saída
  { x: 16, y: 17, w: 8, h: 3 },   // sala de saída (P (19,19)(20,19))
], { '1,1': 'P', '19,19': 'P', '20,19': 'P', '25,11': '^' });
report('Silph 3F', silph3, [[2, 1]], [
  ['item meio-oeste (4,13)', 4, 13], ['executivo (24,11)', 24, 11], ['saída (19,19)', 19, 19],
]);

// ---- Chargestone Cave (Unova): entrada leste (Nimbasa) -> meio -> altar NW do Thundurus; ramos NE/S ----
const charge = build(32, 20, [
  { x: 24, y: 8, w: 8, h: 5 },    // sala leste (entrada (30,10), saída P (31,10)(31,11))
  { x: 15, y: 10, w: 10, h: 2 },  // corredor oeste
  { x: 9, y: 8, w: 7, h: 5 },     // sala do meio (Skyla + cientista)
  { x: 9, y: 3, w: 2, h: 6 },     // poço norte
  { x: 2, y: 1, w: 12, h: 4 },    // altar NW (Thundurus)
  { x: 11, y: 13, w: 2, h: 4 },   // poço sul
  { x: 7, y: 17, w: 10, h: 3 },   // sala sul (ace)
  { x: 27, y: 4, w: 2, h: 5 },    // ramo NE
  { x: 23, y: 1, w: 8, h: 3 },    // sala NE (item)
], {
  '31,10': 'P', '31,11': 'P', '12,9': '~', '13,9': '~', '4,2': '*', '20,13': '^',
});
report('Chargestone', charge, [[30, 10]], [
  ['Skyla meio (15,9)', 15, 9], ['cientista meio (12,10)', 12, 10], ['Thundurus (6,2)', 6, 2], ['ace sul (11,18)', 11, 18], ['item NE (27,2)', 27, 2], ['saída (31,10)', 31, 10],
]);

// ---- NOVAS CAVES: Sinnoh Wayward, Kalos Connecting, Alola Verdant ----
const wayward = build(32, 20, [
  { x: 1, y: 7, w: 7, h: 5 },     // sala oeste (entrada Coronet)
  { x: 3, y: 12, w: 2, h: 4 },    // ramo sul
  { x: 1, y: 16, w: 7, h: 3 },    // sala sul (item)
  { x: 8, y: 9, w: 7, h: 2 },     // corredor leste
  { x: 15, y: 7, w: 7, h: 5 },    // sala do meio (montanhista)
  { x: 20, y: 2, w: 2, h: 6 },    // poço norte
  { x: 12, y: 1, w: 11, h: 4 },   // sala profunda (Gible)
], {
  '0,9': 'P', '0,10': 'P', '16,11': '~', '17,11': '~', '21,2': '*',
});
report('Wayward Cave', wayward, [[2, 9]], [
  ['montanhista (18,9)', 18, 9], ['item sul (3,17)', 3, 17], ['profunda (21,2)', 21, 2], ['saída (0,9)', 0, 9],
]);

const connecting = build(32, 20, [
  { x: 11, y: 1, w: 10, h: 4 },   // sala norte (entrada Rota 5, P (15,0))
  { x: 4, y: 2, w: 8, h: 2 },     // corredor oeste
  { x: 21, y: 2, w: 6, h: 2 },    // corredor NE
  { x: 26, y: 1, w: 5, h: 3 },    // sala NE (item)
  { x: 4, y: 3, w: 2, h: 7 },     // poço oeste (liga corredor à sala do meio)
  { x: 1, y: 10, w: 10, h: 4 },   // sala do meio-oeste (mochileira)
  { x: 11, y: 12, w: 8, h: 2 },   // corredor leste
  { x: 19, y: 13, w: 11, h: 5 },  // sala profunda SE (Axew)
], {
  '15,0': 'P', '16,0': 'P', '28,2': '*', '21,14': '~', '22,14': '~',
});
report('Connecting Cave', connecting, [[15, 1]], [
  ['mochileira (5,11)', 5, 11], ['item NE (28,2)', 28, 2], ['profunda SE (27,15)', 27, 15], ['saída (15,0)', 15, 0],
]);

const verdant = build(32, 20, [
  { x: 1, y: 7, w: 7, h: 5 },     // sala oeste (entrada Melemele)
  { x: 8, y: 9, w: 8, h: 2 },     // corredor leste
  { x: 16, y: 7, w: 7, h: 5 },    // sala do meio (campista)
  { x: 21, y: 3, w: 2, h: 5 },    // poço norte
  { x: 16, y: 1, w: 12, h: 4 },   // sala profunda NE (Ilima, trial)
  { x: 17, y: 12, w: 2, h: 4 },   // ramo sul
  { x: 13, y: 16, w: 8, h: 3 },   // sala sul (item)
], {
  '0,9': 'P', '24,2': '^', '18,10': '~', '19,10': '~',
});
report('Verdant Cavern', verdant, [[2, 9]], [
  ['campista (19,9)', 19, 9], ['Ilima (24,2)', 24, 2], ['item sul (16,17)', 16, 17], ['saída (0,9)', 0, 9],
]);

// ---- Dept. Store + Farol: mesmas plantas de torre, deco própria ----
const dept1 = redeco(tower1, { '3,8': '*', '9,6': '^', '16,7': '~' });
const dept2 = redeco(tower2, { '5,2': '*', '25,4': '~', '14,11': '^' });
const dept3 = redeco(tower3, { '6,3': '*', '24,2': '^', '18,10': '~' });
const dept4 = redeco(tower2, { '7,3': '*', '26,4': '^', '12,13': '~' });
const lh1 = redeco(tower1, { '3,8': '^', '9,6': '~', '16,7': '*' });
const lh2 = redeco(tower2, { '5,2': '^', '25,4': '*', '14,11': '~' });
const lh3 = redeco(tower3, { '6,3': '^', '24,2': '*', '18,10': '~' });
// Topo do Farol: NW entrada, altar NE (Jasmine/Amphy/tutor), saída sul p/ Olivine
const lhTop = build(32, 20, [
  { x: 1, y: 1, w: 8, h: 4 },     // NW (desce (1,1), spawn (2,1))
  { x: 9, y: 2, w: 12, h: 2 },    // corredor do topo
  { x: 20, y: 10, w: 10, h: 5 },  // altar NE (Jasmine/Amphy/tutor)
  { x: 27, y: 5, w: 2, h: 6 },    // poço leste
  { x: 3, y: 5, w: 2, h: 6 },     // poço oeste
  { x: 1, y: 11, w: 12, h: 4 },   // sala do meio
  { x: 13, y: 12, w: 7, h: 2 },   // corredor leste
  { x: 1, y: 13, w: 6, h: 4 },    // ramo SW (item) — sobrepõe sala do meio
  { x: 2, y: 17, w: 2, h: 2 },    // corredor p/ saída
  { x: 1, y: 18, w: 6, h: 2 },    // sala de saída (P (2,19)(3,19))
], { '1,1': 'P', '2,19': 'P', '3,19': 'P', '25,11': '^', '5,14': '~' });
report('LH Topo', lhTop, [[2, 1]], [
  ['Jasmine (24,11)', 24, 11], ['Amphy (20,11)', 20, 11], ['tutor (28,11)', 28, 11], ['saída (2,19)', 2, 19], ['item SW (3,14)', 3, 14],
]);

// ---- NOVAS CAVES 2: Oreburgh Gate, Union Cave, Glittering Cave ----
const oreburghGate = build(32, 20, [
  { x: 11, y: 15, w: 10, h: 4 },   // sala sul (entrada Oreburgh)
  { x: 15, y: 10, w: 2, h: 6 },   // poço central
  { x: 4, y: 7, w: 12, h: 4 },    // sala do meio (minerador)
  { x: 16, y: 8, w: 6, h: 2 },    // corredor leste
  { x: 21, y: 4, w: 9, h: 4 },    // sala profunda NE (item)
  { x: 5, y: 3, w: 2, h: 5 },     // ramo NW
  { x: 2, y: 1, w: 9, h: 3 },     // sala NW (item)
  { x: 13, y: 1, w: 6, h: 3 },    // sala norte (saída)
  { x: 10, y: 2, w: 4, h: 2 },    // ligação NW -> sala norte
], {
  '15,0': 'P', '16,0': 'P', '28,4': '*', '9,7': '^',
});
report('Oreburgh Gate', oreburghGate, [[15, 17]], [
  ['minerador (8,8)', 8, 8], ['item NE (27,5)', 27, 5], ['item NW (5,2)', 5, 2], ['saída (15,0)', 15, 0],
]);

const unionCave = build(32, 20, [
  { x: 11, y: 1, w: 10, h: 4 },   // sala norte (entrada)
  { x: 11, y: 5, w: 2, h: 5 },    // poço oeste
  { x: 4, y: 10, w: 10, h: 4 },   // sala do meio-oeste (montanhista)
  { x: 14, y: 12, w: 7, h: 2 },   // corredor leste
  { x: 20, y: 13, w: 2, h: 4 },   // poço leste
  { x: 12, y: 17, w: 10, h: 3 },  // sala sul (saída)
  { x: 21, y: 2, w: 6, h: 2 },    // ramo NE
  { x: 27, y: 1, w: 4, h: 4 },    // sala NE (item)
  { x: 3, y: 6, w: 2, h: 5 },     // ramo NW (sobrepõe a sala do meio)
  { x: 1, y: 3, w: 6, h: 3 },     // sala NW (item)
], {
  '15,0': 'P', '16,0': 'P', '15,19': 'P', '16,19': 'P', '29,1': '*', '9,10': '^',
});
report('Union Cave', unionCave, [[15, 2]], [
  ['montanhista (8,11)', 8, 11], ['item NE (28,2)', 28, 2], ['item NW (3,4)', 3, 4], ['saída sul (15,19)', 15, 19], ['spawn sul (15,17)', 15, 17],
]);

const glittering = build(32, 20, [
  { x: 1, y: 7, w: 7, h: 5 },     // sala oeste (entrada Ambrette)
  { x: 8, y: 9, w: 7, h: 2 },     // corredor leste
  { x: 15, y: 7, w: 7, h: 5 },    // sala do meio (mochileiro)
  { x: 20, y: 3, w: 2, h: 5 },    // poço norte
  { x: 14, y: 1, w: 11, h: 4 },   // sala profunda (cristais)
  { x: 16, y: 12, w: 2, h: 4 },   // ramo sul
  { x: 12, y: 16, w: 9, h: 3 },   // sala sul (minério)
], {
  '0,9': 'P', '20,1': '*', '21,1': '*', '17,8': '^', '14,17': '~',
});
report('Glittering Cave', glittering, [[2, 9]], [
  ['mochileiro (18,9)', 18, 9], ['profunda (22,2)', 22, 2], ['sala sul (16,17)', 16, 17], ['saída (0,9)', 0, 9],
]);

// ---- Pokémon Tower 4F/5F/6F (andares que faltavam entre o 3F e o topo) ----
const tower4f = redeco(tower2, { '6,2': '*', '24,3': '~', '13,12': '^' });
const tower5f = redeco(tower3, { '5,2': '*', '25,3': '~', '12,13': '^' });
const tower6f = redeco(tower2, { '7,2': '*', '26,3': '~', '14,11': '^' });
report('Tower 4F seed', tower4f, [[2, 1]], [['item SE (27,15)', 27, 15]]);
report('Tower 5F seed', tower5f, [[2, 1]], [['item SW (3,14)', 3, 14]]);
report('Tower 6F seed', tower6f, [[2, 1]], [['item SE (27,15)', 27, 15]]);

// ---- NOVAS CAVES 3: Oreburgh Mine, Terminus Cave, Diglett's Tunnel + Sevii 4/5 ----
const oreburghMine = build(32, 20, [
  { x: 11, y: 15, w: 10, h: 4 },   // sala sul (entrada Oreburgh)
  { x: 11, y: 10, w: 2, h: 6 },    // poço central
  { x: 4, y: 7, w: 12, h: 4 },     // sala do meio (minerador)
  { x: 16, y: 8, w: 6, h: 2 },     // corredor leste
  { x: 21, y: 4, w: 9, h: 4 },     // sala profunda NE (item)
  { x: 5, y: 3, w: 2, h: 5 },      // ramo NW
  { x: 2, y: 1, w: 9, h: 3 },      // sala NW (item)
  { x: 13, y: 1, w: 6, h: 3 },     // sala norte (saída)
  { x: 10, y: 2, w: 4, h: 2 },     // ligação NW -> norte
], {
  '15,0': 'P', '16,0': 'P', '28,4': '*', '9,7': '^',
});
report('Oreburgh Mine', oreburghMine, [[15, 17]], [
  ['minerador (8,8)', 8, 8], ['item NE (27,5)', 27, 5], ['item NW (5,2)', 5, 2], ['saída (15,0)', 15, 0],
]);

const terminus = build(32, 20, [
  { x: 1, y: 7, w: 7, h: 5 },     // sala oeste (entrada Snowbelle)
  { x: 8, y: 9, w: 8, h: 2 },     // corredor leste
  { x: 16, y: 7, w: 7, h: 5 },    // sala do meio (ace)
  { x: 23, y: 9, w: 8, h: 2 },    // corredor leste
  { x: 27, y: 10, w: 2, h: 3 },   // poço p/ sala profunda
  { x: 24, y: 13, w: 7, h: 5 },   // sala profunda SE (item)
  { x: 20, y: 3, w: 2, h: 5 },    // ramo norte
  { x: 16, y: 1, w: 11, h: 3 },   // sala norte (Zygarde lore, item)
], {
  '0,9': 'P', '17,8': '^', '20,1': '*',
});
report('Terminus Cave', terminus, [[2, 9]], [
  ['ace meio (18,9)', 18, 9], ['profunda SE (27,15)', 27, 15], ['norte (22,2)', 22, 2], ['saída (0,9)', 0, 9],
]);

const diglettTunnel = build(32, 20, [
  { x: 1, y: 7, w: 7, h: 5 },     // sala oeste (entrada Rota 1)
  { x: 8, y: 9, w: 8, h: 2 },     // corredor leste
  { x: 16, y: 7, w: 7, h: 5 },    // sala do meio (mochileiro)
  { x: 23, y: 9, w: 8, h: 2 },    // corredor leste
  { x: 27, y: 10, w: 2, h: 3 },   // poço p/ sala profunda
  { x: 24, y: 13, w: 7, h: 5 },   // sala profunda SE (item)
  { x: 20, y: 3, w: 2, h: 5 },    // ramo norte
  { x: 16, y: 1, w: 11, h: 3 },   // sala norte (Dugtrio)
], {
  '0,9': 'P', '17,8': '^', '24,16': '*',
});
report("Diglett's Tunnel", diglettTunnel, [[2, 9]], [
  ['mochileiro (18,9)', 18, 9], ['item SE (27,15)', 27, 15], ['norte (22,2)', 22, 2], ['saída (0,9)', 0, 9],
]);

// Sevii 4/5: ilhas externas (base grama + caminhos + lagoa)
const sevii4 = build(32, 20, [
  { x: 0, y: 0, w: 32, h: 20, ch: '.' },
  { x: 0, y: 0, w: 32, h: 1, ch: '#' },
  { x: 0, y: 19, w: 32, h: 1, ch: '#' },
  { x: 0, y: 0, w: 1, h: 20, ch: '#' },
  { x: 31, y: 0, w: 1, h: 20, ch: '#' },
  { x: 20, y: 12, w: 8, h: 5, ch: '~' },   // lagoa Treasure Beach
  { x: 1, y: 9, w: 30, h: 2, ch: '=' },    // caminho leste-oeste
  { x: 14, y: 1, w: 2, h: 18, ch: '=' },   // caminho norte-sul
  { x: 28, y: 8, w: 3, h: 6, ch: 'S' },    // praia
], {
  '0,9': 'P', '15,0': 'P', '16,0': 'P', '12,19': 'P', '13,19': 'P',
  '5,5': ',', '6,4': ',', '26,6': ',', '25,7': ',',
});
report('Sevii 4', sevii4, [[15, 17]], [['oeste (0,9)', 0, 9], ['norte (15,0)', 15, 0], ['ferry sul (12,19)', 12, 19], ['praia (27,10)', 27, 10]]);

const sevii5 = build(32, 20, [
  { x: 0, y: 0, w: 32, h: 20, ch: '.' },
  { x: 0, y: 0, w: 32, h: 1, ch: '#' },
  { x: 0, y: 19, w: 32, h: 1, ch: '#' },
  { x: 0, y: 0, w: 1, h: 20, ch: '#' },
  { x: 31, y: 0, w: 1, h: 20, ch: '#' },
  { x: 3, y: 12, w: 7, h: 5, ch: '~' },    // lago dos Meadows
  { x: 1, y: 9, w: 30, h: 2, ch: '=' },
  { x: 15, y: 1, w: 2, h: 18, ch: '=' },
  { x: 22, y: 3, w: 8, h: 6, ch: ',' },    // prado alto
], {
  '15,19': 'P', '16,19': 'P', '10,5': ',', '11,5': ',',
});
report('Sevii 5', sevii5, [[15, 18]], [['saída sul (15,19)', 15, 19], ['prado (25,5)', 25, 5]]);

// ---- NOVAS CAVES 4: Coronet interior, Victory Roads, Poni Canyon, Lanakila, Sevii 6/7 ----
function serpentineWest(entryRoom: Rect, midRoom: Rect, deepRoom: Rect, branchRoom?: Rect): string[] {
  const rects: Rect[] = [
    entryRoom,
    { x: entryRoom.x + entryRoom.w, y: entryRoom.y + 2, w: 8, h: 2 },
    midRoom,
    { x: midRoom.x + midRoom.w, y: midRoom.y + 2, w: 6, h: 2 },
    deepRoom,
  ];
  if (branchRoom) rects.push(branchRoom);
  return build(32, 20, rects, {});
}
const coronetInt = build(32, 20, [
  { x: 1, y: 7, w: 7, h: 5 },     // sala oeste (entrada)
  { x: 8, y: 9, w: 8, h: 2 },     // corredor leste
  { x: 16, y: 7, w: 7, h: 5 },    // sala do meio (montanhista)
  { x: 23, y: 9, w: 6, h: 2 },    // corredor leste
  { x: 24, y: 13, w: 7, h: 5 },   // sala profunda SE (item) via poço abaixo
  { x: 27, y: 11, w: 2, h: 3 },
  { x: 20, y: 3, w: 2, h: 5 },    // poço norte
  { x: 14, y: 1, w: 12, h: 4 },   // Pilar Lança (altar Dialga/Palkia)
], {
  '0,5': 'P', '15,0': 'P', '16,0': 'P', '18,9': '^', '27,15': '*',
});
report('Mt Coronet Interior', coronetInt, [[2, 9]], [
  ['montanhista meio (18,9)', 18, 9], ['altar (20,2)', 20, 2], ['sala SE (27,15)', 27, 15], ['saída norte (15,0)', 15, 0],
]);

const kalosVR = build(32, 20, [
  { x: 1, y: 7, w: 7, h: 5 },
  { x: 8, y: 9, w: 8, h: 2 },
  { x: 16, y: 7, w: 7, h: 5 },
  { x: 23, y: 9, w: 6, h: 2 },
  { x: 24, y: 13, w: 7, h: 5 },
  { x: 27, y: 11, w: 2, h: 3 },
  { x: 20, y: 3, w: 2, h: 5 },
  { x: 14, y: 1, w: 12, h: 4 },
], { '0,9': 'P', '18,9': '^', '27,15': '*' });
report('Kalos Victory Road', kalosVR, [[2, 9]], [['ace meio (18,9)', 18, 9], ['profunda (27,15)', 27, 15], ['norte (20,2)', 20, 2]]);

const unovaVR = build(32, 20, [
  { x: 1, y: 7, w: 7, h: 5 },
  { x: 8, y: 9, w: 8, h: 2 },
  { x: 16, y: 7, w: 7, h: 5 },
  { x: 23, y: 9, w: 6, h: 2 },
  { x: 24, y: 13, w: 7, h: 5 },
  { x: 27, y: 11, w: 2, h: 3 },
  { x: 20, y: 3, w: 2, h: 5 },
  { x: 14, y: 1, w: 12, h: 4 },
], { '0,9': 'P', '18,9': '^', '27,15': '*' });
report('Unova Victory Road', unovaVR, [[2, 9]], [['ace meio (18,9)', 18, 9], ['profunda (27,15)', 27, 15]]);

const poniCanyon = build(32, 20, [
  { x: 1, y: 7, w: 7, h: 5 },
  { x: 8, y: 9, w: 8, h: 2 },
  { x: 16, y: 7, w: 7, h: 5 },
  { x: 23, y: 9, w: 6, h: 2 },
  { x: 24, y: 13, w: 7, h: 5 },
  { x: 27, y: 11, w: 2, h: 3 },
  { x: 20, y: 3, w: 2, h: 5 },
  { x: 14, y: 1, w: 12, h: 4 },
], { '0,9': 'P', '18,9': '^', '27,15': '*' });
report('Vast Poni Canyon', poniCanyon, [[2, 9]], [['ace meio (18,9)', 18, 9], ['profunda (27,15)', 27, 15]]);

const lanakilaInt = build(32, 20, [
  { x: 1, y: 7, w: 7, h: 5 },
  { x: 8, y: 9, w: 8, h: 2 },
  { x: 16, y: 7, w: 7, h: 5 },
  { x: 23, y: 9, w: 6, h: 2 },
  { x: 24, y: 13, w: 7, h: 5 },
  { x: 27, y: 11, w: 2, h: 3 },
  { x: 20, y: 3, w: 2, h: 5 },
  { x: 14, y: 1, w: 12, h: 4 },
], { '0,9': 'P', '17,8': '^', '27,15': '*' });
report('Mt Lanakila Interior', lanakilaInt, [[2, 9]], [['ace meio (18,9)', 18, 9], ['profunda (27,15)', 27, 15]]);

const sevii6 = build(32, 20, [
  { x: 0, y: 0, w: 32, h: 20, ch: '.' },
  { x: 0, y: 0, w: 32, h: 1, ch: '#' },
  { x: 0, y: 19, w: 32, h: 1, ch: '#' },
  { x: 0, y: 0, w: 1, h: 20, ch: '#' },
  { x: 31, y: 0, w: 1, h: 20, ch: '#' },
  { x: 3, y: 12, w: 7, h: 5, ch: '~' },    // lagoa oeste
  { x: 1, y: 9, w: 30, h: 2, ch: '=' },
  { x: 15, y: 1, w: 2, h: 18, ch: '=' },
  { x: 22, y: 2, w: 8, h: 5, ch: '^' },    // ruínas ao norte
], {
  '15,19': 'P', '16,19': 'P', '31,9': 'P', '18,17': '*',
});
report('Sevii 6', sevii6, [[15, 18]], [['ruínas (26,4)', 26, 4], ['saída sul (15,19)', 15, 19], ['leste (31,9)', 31, 9]]);

const sevii7 = build(32, 20, [
  { x: 0, y: 0, w: 32, h: 20, ch: '.' },
  { x: 0, y: 0, w: 32, h: 1, ch: '#' },
  { x: 0, y: 19, w: 32, h: 1, ch: '#' },
  { x: 0, y: 0, w: 1, h: 20, ch: '#' },
  { x: 31, y: 0, w: 1, h: 20, ch: '#' },
  { x: 24, y: 12, w: 7, h: 5, ch: '~' },   // lagoa SE
  { x: 1, y: 9, w: 30, h: 2, ch: '=' },
  { x: 15, y: 1, w: 2, h: 18, ch: '=' },
  { x: 20, y: 2, w: 9, h: 5, ch: '^' },    // ruínas ao norte
  { x: 16, y: 16, w: 5, h: 3, ch: 'S' },   // praia do ferry
], {
  '0,9': 'P', '18,18': 'P', '24,4': '*',
});
report('Sevii 7', sevii7, [[2, 9]], [['ruínas (24,4)', 24, 4], ['oeste (0,9)', 0, 9], ['ferry (18,18)', 18, 18]]);

// ---- Mt. Ember (Sevii): subida vulcânica até o altar do Moltres ----
const mtEmber = build(32, 20, [
  { x: 11, y: 15, w: 10, h: 4 },   // sala sul (entrada Kindle Road)
  { x: 15, y: 10, w: 2, h: 6 },    // poço central
  { x: 8, y: 7, w: 12, h: 4 },     // sala do meio (montanhista)
  { x: 8, y: 3, w: 2, h: 5 },      // poço norte
  { x: 4, y: 1, w: 12, h: 4 },     // câmara do cume (Moltres)
  { x: 20, y: 8, w: 2, h: 4 },     // ramo leste
  { x: 21, y: 12, w: 9, h: 4 },    // sala leste (item, sobrepõe o poço)
], {
  '15,19': 'P', '16,19': 'P', '6,2': '*', '7,2': '*', '18,8': '^',
});
report('Mt Ember', mtEmber, [[15, 18]], [
  ['montanhista (12,8)', 12, 8], ['Moltres (10,2)', 10, 2], ['item leste (26,14)', 26, 14], ['saída (15,19)', 15, 19],
]);

// ---- NOVAS CAVES 5: Old Chateau, Iron Island interior, Frost Cavern, Resolution Cave ----
function hauntedTemplate(deco: Record<string, string>): [Rect[], Record<string, string>] {
  return [
    [
      { x: 1, y: 7, w: 7, h: 5 },
      { x: 8, y: 9, w: 8, h: 2 },
      { x: 16, y: 7, w: 7, h: 5 },
      { x: 21, y: 3, w: 2, h: 5 },
      { x: 16, y: 1, w: 11, h: 4 },
      { x: 21, y: 12, w: 2, h: 3 },
      { x: 20, y: 15, w: 9, h: 4 },
    ],
    deco,
  ];
}
const [ocRects, ocDeco] = hauntedTemplate({ '0,9': 'P', '24,2': '~', '17,8': '^' });
const oldChateau = build(32, 20, ocRects, ocDeco);
report('Old Chateau', oldChateau, [[2, 9]], [
  ['mordomo (16,9)', 16, 9], ['fantasma (20,10)', 20, 10], ['Rotom (24,2)', 24, 2], ['item SE (26,15)', 26, 15], ['saída (0,9)', 0, 9],
]);

const [iiRects, iiDeco] = hauntedTemplate({ '0,9': 'P', '24,2': '*', '17,8': '^' });
const ironInt = build(32, 20, iiRects, iiDeco);
report('Iron Island Interior', ironInt, [[2, 9]], [
  ['minerador (19,9)', 19, 9], ['item norte (24,2)', 24, 2], ['sala SE (26,15)', 26, 15],
]);

const [frRects, frDeco] = hauntedTemplate({ '0,9': 'P', '24,2': '*', '17,8': '^' });
const frostCavern = build(32, 20, frRects, frDeco);
report('Frost Cavern', frostCavern, [[2, 9]], [
  ['ace meio (19,9)', 19, 9], ['item norte (24,2)', 24, 2], ['sala SE (26,15)', 26, 15],
]);

const [rcRects, rcDeco] = hauntedTemplate({ '0,9': 'P', '24,2': '~', '17,8': '^' });
const resolutionCave = build(32, 20, rcRects, rcDeco);
report('Resolution Cave', resolutionCave, [[2, 9]], [
  ['treinador meio (19,9)', 19, 9], ['Tapu Fini (24,2)', 24, 2], ['item SE (26,15)', 26, 15],
]);

// ---- NOVAS CAVES 6: Mistralton Cave, Twist Mountain, Icefall Cave 1F/B1F ----
function southEntryCave(deco: Record<string, string>): string[] {
  return build(32, 20, [
    { x: 11, y: 15, w: 10, h: 4 },   // sala sul (entrada)
    { x: 11, y: 10, w: 2, h: 6 },    // poço central
    { x: 4, y: 7, w: 12, h: 4 },     // sala do meio
    { x: 16, y: 8, w: 6, h: 2 },     // corredor leste
    { x: 21, y: 4, w: 9, h: 4 },     // sala profunda NE
    { x: 5, y: 3, w: 2, h: 5 },      // ramo NW
    { x: 2, y: 1, w: 9, h: 3 },      // sala NW
    { x: 10, y: 2, w: 4, h: 2 },     // ligação NW -> norte
    { x: 13, y: 1, w: 6, h: 3 },     // sala norte
  ], deco);
}
const mistraltonCave = southEntryCave({ '15,19': 'P', '16,19': 'P', '27,5': '*', '9,7': '^' });
report('Mistralton Cave', mistraltonCave, [[15, 17]], [
  ['sala norte (15,2)', 15, 2], ['sala profunda NE (27,5)', 27, 5], ['sala NW (5,2)', 5, 2], ['saída (15,19)', 15, 19],
]);
const twistMountain = southEntryCave({ '15,19': 'P', '16,19': 'P', '27,5': '*', '9,7': '^' });
report('Twist Mountain', twistMountain, [[15, 17]], [
  ['sala norte (15,2)', 15, 2], ['sala profunda NE (27,5)', 27, 5], ['saída (15,19)', 15, 19],
]);
const icefall1 = southEntryCave({ '15,19': 'P', '16,19': 'P', '28,4': 'P', '9,7': '~' });
report('Icefall 1F', icefall1, [[15, 17]], [
  ['escada B1F (28,4)', 28, 4], ['sala norte (15,2)', 15, 2], ['saída (15,19)', 15, 19],
]);
const [iceRects, iceDeco] = hauntedTemplate({ '0,9': 'P', '26,1': 'P', '24,2': '~', '18,9': '^' });
const icefallB1 = build(32, 20, iceRects, iceDeco);
report('Icefall B1F', icefallB1, [[2, 9]], [
  ['Lorelei sala norte (23,2)', 23, 2], ['sala SE (26,15)', 26, 15], ['saída oeste (0,9)', 0, 9], ['escada 1F (30,1)', 30, 1],
]);

// Exporta as linhas para o aplicador (evita transcrição manual)
import { writeFileSync } from 'fs';
writeFileSync('scripts/cave_rows.json', JSON.stringify({
  seafoam_b1: sf1, seafoam_b2: seafoamFloor('SE'), seafoam_b3: seafoamFloor('SW'), seafoam_b4: sf4,
  meteor, origin, pillar, sealed,
  tower1, tower2, tower3, towerRoof,
  tin1, tin2, tin3, tinRoof: towerRoof, sprout1, sprout2, sprout3, burned,
  mansion1, mansion2, mansionB, plant, hideout, rocketHQ, silph1, silph2, silph3, charge,
  wayward, connecting, verdant,
  dept1, dept2, dept3, dept4, lh1, lh2, lh3, lhTop,
  oreburghGate, unionCave, glittering,
  tower4f, tower5f, tower6f,
  oreburghMine, terminus, diglettTunnel, sevii4, sevii5,
  coronetInt, kalosVR, unovaVR, poniCanyon, lanakilaInt, sevii6, sevii7,
  mtEmber, oldChateau, ironInt, frostCavern, resolutionCave,
  mistraltonCave, twistMountain, icefall1, icefallB1,
}, null, 2));
console.log('wrote scripts/cave_rows.json');
