/**
 * Relatório por zona de uma região: tiles de grama, gatilhos, pool.
 *   npx tsx scripts/zoneReport.ts johto
 */
import { WORLD_ZONES, usesFloorEncounters } from '../src/data/worldMaps';
import { POKEMON_SPECIES } from '../src/data/pokemonData';

const region = (process.argv[2] || 'kanto').toLowerCase();
const zones = Object.values(WORLD_ZONES).filter((z) => z.region === region);
const nm = (id: number) => POKEMON_SPECIES.find((p) => p.id === id)?.name ?? `#${id}`;

console.log(`zone | ext? | grama | agua | pool | floor | especies`);
for (const z of zones) {
  const c: Record<string, number> = {};
  for (const row of z.tiles) for (const t of row) c[t] = (c[t] || 0) + 1;
  const g = (c['tall_grass'] || 0) + (c['dark_grass'] || 0);
  const w = c['water'] || 0;
  const pool = z.wildPool ?? [];
  const sp = [...new Set(pool.map((e) => nm(e.speciesId)))].join(' ');
  console.log(
    `${z.id} | ${z.isInterior ? 'int' : 'ext'} | ${g} | ${w} | ${pool.length} | ${
      usesFloorEncounters(z) ? 'ON' : '-'
    } | ${sp}`
  );
}
