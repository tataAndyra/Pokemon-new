import { readFileSync, writeFileSync } from 'fs';
let s = readFileSync('src/data/worldMaps.ts', 'utf8');
function rep(oldS: string, newS: string, label: string) {
  const parts = s.split(oldS);
  if (parts.length !== 2) throw new Error(`${label}: expected exactly 1 occurrence, got ${parts.length - 1}`);
  s = parts.join(newS);
  console.log('ok', label);
}
// Indigo -> Route 29: 8 -> 3 (alinhado ao transporte canônico)
for (const y of [10, 11]) rep(
  `{ x: 31, y: ${y}, targetZoneId: 'johto_route29', targetX: 1, targetY: ${y}, label: 'Leste → Rota 29 (Johto)', requiredBadges: 8 }`,
  `{ x: 31, y: ${y}, targetZoneId: 'johto_route29', targetX: 1, targetY: ${y}, label: 'Leste → Rota 29 (Johto)', requiredBadges: 3 }`,
  `indigo->route29 y${y}`);
// Sootopolis -> Route 209: 10 -> 8 (alinhado ao ferry)
for (const y of [10, 11]) rep(
  `{ x: 31, y: ${y}, targetZoneId: 'sinnoh_route209', targetX: 1, targetY: ${y}, label: 'Leste → Rota 209 (Sinnoh)', requiredBadges: 10 }`,
  `{ x: 31, y: ${y}, targetZoneId: 'sinnoh_route209', targetX: 1, targetY: ${y}, label: 'Leste → Rota 209 (Sinnoh)', requiredBadges: 8 }`,
  `sootopolis->209 y${y}`);
// Coronet -> Route 4: 11 -> 16
for (const y of [10, 11]) rep(
  `{ x: 31, y: ${y}, targetZoneId: 'unova_route4', targetX: 1, targetY: ${y}, label: 'Leste → Rota 4 (Unova)', requiredBadges: 11 }`,
  `{ x: 31, y: ${y}, targetZoneId: 'unova_route4', targetX: 1, targetY: ${y}, label: 'Leste → Rota 4 (Unova)', requiredBadges: 16 }`,
  `coronet->route4 y${y}`);
// Nimbasa -> Route 5: 12 -> 24
for (const y of [10, 11]) rep(
  `{ x: 31, y: ${y}, targetZoneId: 'kalos_route5', targetX: 1, targetY: ${y}, label: 'Leste → Rota 5 (Kalos)', requiredBadges: 12 }`,
  `{ x: 31, y: ${y}, targetZoneId: 'kalos_route5', targetX: 1, targetY: ${y}, label: 'Leste → Rota 5 (Kalos)', requiredBadges: 24 }`,
  `nimbasa->route5 y${y}`);
// Lumiose -> Melemele: 13 -> 32
for (const y of [10, 11]) rep(
  `{ x: 31, y: ${y}, targetZoneId: 'alola_melemele', targetX: 1, targetY: ${y}, label: 'Leste → Ilha Melemele (Alola)', requiredBadges: 13 }`,
  `{ x: 31, y: ${y}, targetZoneId: 'alola_melemele', targetX: 1, targetY: ${y}, label: 'Leste → Ilha Melemele (Alola)', requiredBadges: 32 }`,
  `lumiose->melemele y${y}`);
// Route 26 -> Indigo: adiciona gate 8 (entrada da Liga)
for (const x of [9, 10]) {
  const oldEntry = `{ x: ${x}, y: 0, targetZoneId: 'kanto_indigo'`;
  const i = s.indexOf(oldEntry);
  if (i < 0) throw new Error(`route26 entry ${x} not found`);
  const seg = s.slice(i, i + 220);
  const close = seg.indexOf(' }');
  if (seg.slice(0, close).includes('requiredBadges')) { console.log(`route26 x${x} já gateado, pulando`); continue; }
  s = s.slice(0, i + close) + ', requiredBadges: 8' + s.slice(i + close);
  console.log(`route26 x${x} gate 8 added`);
}
// Route 27 -> Hoenn 101: adiciona gate 16 (forward; volta fica livre)
for (const y of [7, 8]) {
  const oldEntry = `{ x: 25, y: ${y}, targetZoneId: 'hoenn_route101'`;
  const i = s.indexOf(oldEntry);
  if (i < 0) throw new Error(`route27 entry y${y} not found`);
  const seg = s.slice(i, i + 220);
  const close = seg.indexOf(' }');
  if (seg.slice(0, close).includes('requiredBadges')) { console.log(`route27 y${y} já gateado, pulando`); continue; }
  s = s.slice(0, i + close) + ', requiredBadges: 16' + s.slice(i + close);
  console.log(`route27 y${y} gate 16 added`);
}
writeFileSync('src/data/worldMaps.ts', s);
console.log('DONE');
