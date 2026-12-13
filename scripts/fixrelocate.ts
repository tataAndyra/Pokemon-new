import { readFileSync, writeFileSync } from 'fs';
import { WORLD_ZONES } from '../src/data/worldMaps.ts';

const PATH = 'src/data/worldMaps.ts';
const REMOVE_IDS = new Set([785, 786, 787, 788, 808, 809]);
const TAPU_TARGETS: Record<number, string> = {
  785: 'alola_melemele', // Ruins of Conflict
  786: 'alola_brooklet', // Ruins of Life
  787: 'alola_ulaula', // Ruins of Abundance
  788: 'alola_poni', // Ruins of Hope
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

const allZones = Object.values(WORLD_ZONES) as any[];
for (const zone of allZones) {
  const zoneId = zone.id as string;
  const pool: any[] = zone.wildPool ?? [];
  const hasRemove = pool.some((e) => REMOVE_IDS.has(e.speciesId));
  const isTarget = Object.values(TAPU_TARGETS).includes(zoneId);
  if (!hasRemove && !isTarget) continue;
  const [zs, ze] = zoneRange(zoneId);
  let block = src.slice(zs, ze);
  const lines = block.split('\n');
  const wi = lines.findIndex((l) => l.includes('wildPool:'));
  if (wi < 0) continue;
  const poolMin = pool.length ? Math.min(...pool.map((e) => e.minLv)) : 30;
  const poolMax = pool.length ? Math.max(...pool.map((e) => e.maxLv)) : poolMin + 5;
  if (lines[wi].includes('speciesId') && lines[wi].trim().endsWith('],')) {
    // Pool compacta numa linha: remove entradas dos ids e anexa o Tapu da zona (se for alvo)
    let line = lines[wi];
    for (const rid of REMOVE_IDS) {
      line = line.replace(new RegExp(`\\{ speciesId: ${rid},[^}]*\\},? ?`, 'g'), '');
    }
    line = line.replace(/,\s*([}\]])/, '$1');
    if (isTarget) {
      const tapuId = Number(Object.entries(TAPU_TARGETS).find(([, z]) => z === zoneId)?.[0]);
      const closeIdx = line.lastIndexOf(']');
      line = line.slice(0, closeIdx) + ` { speciesId: ${tapuId}, minLv: ${poolMax - 5}, maxLv: ${poolMax}, weight: 3, terrain: 'grass' },` + line.slice(closeIdx);
    }
    lines[wi] = line;
  } else {
    let ci = wi + 1;
    while (ci < lines.length && !lines[ci].trim().startsWith(']')) ci++;
    if (ci >= lines.length) continue;
    const kept: string[] = [];
    for (let i = wi + 1; i < ci; i++) {
      const m = lines[i].match(/speciesId: (\d+)/);
      if (m && REMOVE_IDS.has(Number(m[1]))) continue;
      kept.push(lines[i]);
    }
    if (isTarget) {
      const tapuId = Number(Object.entries(TAPU_TARGETS).find(([, z]) => z === zoneId)?.[0]);
      const indent = (kept[kept.length - 1]?.match(/^\s*/) ?? [''])[0] || '      ';
      kept.push(`${indent}{ speciesId: ${tapuId}, minLv: ${poolMax - 5}, maxLv: ${poolMax}, weight: 3, terrain: 'grass' },`);
    }
    lines.splice(wi + 1, ci - wi - 1, ...kept);
  }
  block = lines.join('\n');
  src = src.slice(0, zs) + block + src.slice(ze);
  console.log('relocate', zoneId, hasRemove ? 'removed 785-809' : '', isTarget ? 'added tapu' : '');
}
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log('DONE');
