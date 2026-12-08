// Teste determinístico: renderiza prédios com ctx gravador e conta portas/marcas.
import { drawBuilding } from './src/utils/worldArt.ts';

function makeRecorder() {
  const calls = [];
  const universal = { width: 10, addColorStop() {} };
  const handler = {
    get(_t, prop) {
      if (prop === 'canvas') return { width: 1200, height: 800 };
      if (typeof prop === 'symbol') return undefined;
      return (...args) => {
        calls.push({ m: String(prop), args });
        return universal;
      };
    },
    set(_t, prop, value) {
      calls.push({ m: `set:${String(prop)}`, args: [value] });
      return true;
    },
  };
  return { ctx: new Proxy({}, handler), calls };
}

const cases = [
  { id: 't_center', kind: 'pokecenter', label: 'Centro Pokémon', x: 0, y: 0, w: 4, h: 3 },
  { id: 't_mart', kind: 'pokemart', label: 'PokéMart', x: 0, y: 0, w: 4, h: 3 },
  { id: 't_gym', kind: 'gym', label: 'Ginásio de Erika', x: 0, y: 0, w: 6, h: 4, accentColor: '#14532d' },
  { id: 't_casino', kind: 'casino', label: 'Cassino', x: 0, y: 0, w: 5, h: 3 },
  { id: 't_lab', kind: 'lab', label: 'Laboratório', x: 0, y: 0, w: 5, h: 3 },
  { id: 't_station', kind: 'station', label: 'Estação', x: 0, y: 0, w: 5, h: 3 },
  { id: 't_house', kind: 'house', label: 'Casa', x: 0, y: 0, w: 4, h: 3 },
];

let failures = 0;
const check = (label, ok, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ' :: ' + detail : ''}`);
  if (!ok) failures++;
};

for (const b of cases) {
  const { ctx, calls } = makeRecorder();
  drawBuilding(ctx, b, 44, 1.0);
  const bw = b.w * 44;
  const bh = b.h * 44;

  // Maçanetas = arcs pequenos (raio <= 2.7) na região da porta (centro, base)
  const handles = calls.filter(c =>
    c.m === 'arc' && typeof c.args[2] === 'number' && c.args[2] <= 2.7 &&
    Math.abs(c.args[0] - bw / 2) <= 34 && c.args[1] > bh - 75
  );

  console.log(`INFO  ${b.kind}: arcs pequenos na região da porta = ${handles.length} [${handles.map(h => `r=${h.args[2]}@x${Math.round(h.args[0])},y${Math.round(h.args[1])}`).join(' ')}]`);

  // Posições esperadas da maçaneta ÚNICA (código novo) e proibidas (antigo duplo)
  const expected = {
    gym: { x: bw / 2 + 15, r: 2.1, banned: [bw / 2 - 4, bw / 2 + 4] },
    casino: { x: bw / 2 + 9, r: 2.2, banned: [bw / 2 - 5, bw / 2 + 5] },
    station: { x: bw / 2 + 9, r: 2.2, banned: [bw / 2 - 3, bw / 2 + 3] },
    house: { x: bw / 2 - 13 + 26 - 5, r: 2.6, banned: [] },
  }[b.kind];
  if (expected) {
    const atExpected = handles.filter(h => Math.abs(h.args[0] - expected.x) <= 1.5 && Math.abs(h.args[2] - expected.r) <= 0.15);
    const banned = handles.filter(h => expected.banned.some(bx2 => Math.abs(h.args[0] - bx2) <= 1.5) && h.args[1] > bh - 60);
    check(`${b.kind}: maçaneta única na posição nova (${Math.round(expected.x)})`, atExpected.length === 1,
      `achadas=${atExpected.length}`);
    check(`${b.kind}: sem maçanetas duplas antigas`, banned.length === 0,
      banned.map(h => `x${Math.round(h.args[0])}`).join(' '));
  }

  if (b.kind === 'lab') {
    let cur = null;
    const glassRects = [];
    for (const c of calls) {
      if (c.m === 'set:fillStyle') cur = c.args[0];
      if (c.m === 'fillRect' && cur === '#7dd3fc') glassRects.push(c.args);
    }
    check(
      `lab: painéis de vidro = ${glassRects.length} larguras [${glassRects.map(r => r[2]).join(',')}] (esperado 1 de 24)`,
      glassRects.length === 1 && Math.abs(glassRects[0][2] - 24) <= 2,
      JSON.stringify(glassRects)
    );
  }

  if (b.kind === 'casino') {
    const splits = calls.filter(c => c.m === 'fillRect' && c.args[2] === 2 && c.args[3] === 28);
    check(`casino: sem linha divisória 2x28`, splits.length === 0, `achados=${splits.length}`);
  }

  if (b.kind === 'gym') {
    // Painel interno único: strokeRect na faixa da porta (impressão informativa)
    const inner = calls.filter(c => c.m === 'strokeRect' && c.args[2] > 20 && c.args[2] < 50);
    console.log(`INFO  gym: strokeRects largura 20-50 = ${inner.length} [${inner.map(i => `${i.args[2]}x${i.args[3]}@y${Math.round(i.args[1])}`).join(' ')}]`);
    check(`gym: exatamente 1 painel interno de porta (strokeRect 34px)`,
      inner.filter(i => i.args[2] === 34).length === 1,
      `34px=${inner.filter(i => i.args[2] === 34).length}`);
  }
}

console.log(failures === 0 ? '\nTOTAL: 0 falhas' : `\nTOTAL: ${failures} FALHAS`);
process.exit(failures === 0 ? 0 : 1);
