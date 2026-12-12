import { readFileSync, writeFileSync } from 'fs';
let s = readFileSync('src/data/worldMaps.ts', 'utf8');
function must(cond: boolean, msg: string) { if (!cond) throw new Error(msg); }
function gate(oldS: string, label: string) {
  must(s.split(oldS).length === 2, `${label} anchor (${s.split(oldS).length - 1} ocorrências)`);
  s = s.replace(oldS, oldS.replace(/ }$/, ", requiresItemId: 'rainbow_pass' }"));
  console.log('gated', label);
}
gate("{ x: 31, y: 7, targetZoneId: 'sevii_four_island', targetX: 2, targetY: 9, label: 'Leste → Ilha 4 (Four Island)' }", 'three->four leste');
gate("{ x: 14, y: 18, targetZoneId: 'sevii_four_island', targetX: 15, targetY: 17, label: 'Ferry → Ilha 4' }", 'three->four ferry');
for (const x of [15, 16]) gate(`{ x: ${x}, y: 0, targetZoneId: 'sevii_five_island', targetX: ${x}, targetY: 18, label: 'Norte → Ilha 5 (Meadows)' }`, `four->five x${x}`);
for (const x of [15, 16]) gate(`{ x: ${x}, y: 0, targetZoneId: 'sevii_six_island', targetX: ${x}, targetY: 18, label: 'Norte → Ilha 6 (Ruínas)' }`, `five->six x${x}`);
gate("{ x: 31, y: 9, targetZoneId: 'sevii_seven_island', targetX: 2, targetY: 9, label: 'Leste → Ilha 7 (Seven Island)' }", 'six->seven');
writeFileSync('src/data/worldMaps.ts', s);

// Paradas de viagem 4-7 passam a exigir Rainbow Pass (não Tri-Pass)
let tr = readFileSync('src/data/travelRoutes.ts', 'utf8');
for (const zid of ['sevii_four_island', 'sevii_five_island', 'sevii_six_island', 'sevii_seven_island']) {
  const i = tr.indexOf(`zoneId: '${zid}'`);
  must(i >= 0, `travel stop ${zid}`);
  const seg = tr.slice(i, i + 900);
  must(seg.includes("requiresItemId: 'tri_pass'"), `travel stop ${zid} tri_pass`);
  tr = tr.slice(0, i) + seg.replace("requiresItemId: 'tri_pass'", "requiresItemId: 'rainbow_pass'") + tr.slice(i + 900);
  console.log('travel stop rainbow:', zid);
}
writeFileSync('src/data/travelRoutes.ts', tr);
console.log('DONE');
