import { readFileSync, writeFileSync } from 'fs';
import { WORLD_ZONES } from '../src/data/worldMaps.ts';

const PATH = 'src/data/worldMaps.ts';
// Espécie -> [peso, terreno, deslocamento de nível vs. pool da zona]
const ADDS: Record<string, [number, number, string, number][]> = {
  alola_melemele: [[10091, 30, 'grass', 0], [10100, 4, 'grass', 2]],
  alola_route1: [[10091, 25, 'grass', 0]],
  alola_ikitown: [[10091, 20, 'grass', 0], [10107, 15, 'grass', 0]],
  alola_heahea: [[10107, 15, 'grass', 0]],
  alola_diglett_tunnel: [[10105, 35, 'grass', 0], [10106, 10, 'grass', 2]],
  alola_lanakila_interior: [[10101, 25, 'grass', 0], [10103, 25, 'grass', 0], [10102, 6, 'grass', 2], [10104, 6, 'grass', 2]],
  alola_lanakila: [[10101, 15, 'grass', 0], [10103, 15, 'grass', 0]],
  alola_vast_poni_canyon: [[10114, 15, 'grass', 0], [10115, 6, 'grass', 2]],
  alola_poni: [[10114, 8, 'grass', 0], [10115, 6, 'grass', 2]],
  alola_konikoni: [[10109, 20, 'grass', 0], [10115, 5, 'grass', 2]],
  alola_route4: [[10109, 25, 'grass', 0], [10110, 8, 'grass', 2]],
  alola_route5: [[10112, 25, 'grass', 0], [10113, 6, 'grass', 2]],
  alola_malie: [[10107, 20, 'grass', 0], [10108, 6, 'grass', 2], [10112, 15, 'grass', 0]],
  alola_ulaula: [[10107, 20, 'grass', 0], [10111, 5, 'grass', 2]],
  alola_brooklet: [[10112, 10, 'grass', 0]],
};

let src = readFileSync(PATH, 'utf8');
function zoneRange(id: string): [number, number] {
  const start = src.indexOf(`  ${id}: {`);
  if (start < 0) throw new Error(`zone start ${id}`);
  const endMarker = src.indexOf('\n  } as WorldMapZone,', start);
  const endAlt = src.indexOf('\n  },\n', start);
  const end = endMarker > 0 ? endMarker : endAlt;
  if (end <= start) throw new Error(`zone end ${id}`);
  return [start, end];
}

for (const [zoneId, adds] of Object.entries(ADDS)) {
  const zone: any = (WORLD_ZONES as any)[zoneId];
  if (!zone) { console.log('missing', zoneId); continue; }
  const pool: any[] = zone.wildPool ?? [];
  const mins = pool.map((e) => e.minLv).filter(Boolean);
  const maxs = pool.map((e) => e.maxLv).filter(Boolean);
  const baseMin = mins.length ? Math.min(...mins) : 5;
  const baseMax = maxs.length ? Math.max(...maxs) : baseMin + 4;
  const [zs, ze] = zoneRange(zoneId);
  let block = src.slice(zs, ze);
  const lines = block.split('\n');
  const wi = lines.findIndex((l) => l.includes('wildPool:'));
  if (wi < 0) throw new Error(`${zoneId} wildPool`);
  const entryTexts = adds
    .filter(([sid]) => !pool.some((e) => e.speciesId === sid))
    .map(([sid, w, terr, off]) => `{ speciesId: ${sid}, minLv: ${baseMin + off}, maxLv: ${baseMax + off}, weight: ${w}, terrain: '${terr}' }`);
  if (!entryTexts.length) { console.log('skip-ja-tem', zoneId); continue; }
  const firstLine = lines[wi];
  if (firstLine.includes('speciesId') && firstLine.trim().endsWith('],')) {
    // Pool compacta numa linha só: anexa antes do ']' final
    const closeIdx = firstLine.lastIndexOf(']');
    lines[wi] = firstLine.slice(0, closeIdx) + entryTexts.map((t) => ` ${t},`).join('') + firstLine.slice(closeIdx);
  } else {
    let ci = wi + 1;
    while (ci < lines.length && !lines[ci].trim().startsWith(']')) ci++;
    if (ci >= lines.length) throw new Error(`${zoneId} wildPool close`);
    const indent = (lines[ci - 1].match(/^\s*/) ?? [''])[0];
    lines.splice(ci, 0, ...entryTexts.map((t) => `${indent}${t},`));
  }
  block = lines.join('\n');
  src = src.slice(0, zs) + block + src.slice(ze);
  console.log('alola-pool', zoneId, entryTexts.length, 'entries');
}
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE');
