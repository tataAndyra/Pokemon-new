import { readFileSync, writeFileSync } from 'fs';
const PATH = 'src/data/worldMaps.ts';
const ROWS: Record<string, string[]> = JSON.parse(readFileSync('scripts/cave_rows.json', 'utf8'));
let src = readFileSync(PATH, 'utf8');
const MAP: [string, string][] = [
  ['sinnoh_old_chateau', 'oldChateau'],
  ['sinnoh_iron_island_interior', 'ironInt'],
  ['kalos_frost_cavern', 'frostCavern'],
  ['alola_resolution_cave', 'resolutionCave'],
];
for (const [zoneId, key] of MAP) {
  const start = src.indexOf(`  ${zoneId}: {`);
  if (start < 0) throw new Error(`zone ${zoneId} not found`);
  const end = src.indexOf('\n  } as WorldMapZone,', start);
  let block = src.slice(start, end);
  const rows = ROWS[key];
  const tilesNew = `tiles: parseTiles([\n${rows.map((r) => `      '${r}',`).join('\n')}\n    ]),`;
  const replaced = block.replace(/tiles: parse(?:Interior)?Tiles\(\[[\s\S]*?\]\)/, tilesNew);
  if (replaced === block) throw new Error(`tiles replace failed ${zoneId}`);
  block = replaced.split(']),,').join(']),');
  src = src.slice(0, start) + block + src.slice(end);
  console.log('rows updated', zoneId);
}
writeFileSync(PATH, src);
console.log('DONE');
