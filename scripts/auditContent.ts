/**
 * Auditor de conteúdo por região.
 *
 *   npx tsx scripts/auditContent.ts kanto
 *   npx tsx scripts/auditContent.ts johto
 *
 * Mostra: zonas sem gatilho de encontro (pool morta), zonas com encontro no
 * piso, cobertura da dex da região e espécies base que não aparecem em
 * nenhuma pool.
 */
import { WORLD_ZONES, usesFloorEncounters } from '../src/data/worldMaps';
import { POKEMON_SPECIES } from '../src/data/pokemonData';

const region = (process.argv[2] || 'kanto').toLowerCase();
const TRIGGER = new Set(['tall_grass', 'dark_grass', 'water', 'deep_water']);

const zones = Object.values(WORLD_ZONES).filter((z) => z.region === region);
if (zones.length === 0) {
  console.error(`Região "${region}" não encontrada.`);
  process.exit(1);
}

const counts = (z: (typeof zones)[number]) => {
  const c: Record<string, number> = {};
  for (const row of z.tiles) for (const t of row) c[t] = (c[t] || 0) + 1;
  return c;
};

console.log(`=== ${region.toUpperCase()} — ${zones.length} zonas ===\n`);

const dead: string[] = [];
const floorOn: string[] = [];
const grassless: string[] = [];

for (const z of zones) {
  const c = counts(z);
  const trigger = [...TRIGGER].reduce((s, t) => s + (c[t] || 0), 0);
  const grass = (c['tall_grass'] || 0) + (c['dark_grass'] || 0);
  const pool = z.wildPool?.length ?? 0;

  if (usesFloorEncounters(z)) floorOn.push(z.id);
  if (pool > 0 && trigger === 0 && !usesFloorEncounters(z)) {
    dead.push(`${z.id} (pool ${pool}, 0 gatilho)`);
  }
  if (!z.isInterior && grass === 0 && pool > 0) grassless.push(z.id);
}

console.log(`--- Pool MORTA (pool>0 mas nunca dispara): ${dead.length}`);
dead.forEach((s) => console.log(`  ${s}`));

console.log(`\n--- Encontro no piso (dungeon): ${floorOn.length}`);
console.log(`  ${floorOn.join(', ') || '-'}`);

console.log(`\n--- Externas sem grama (só pesca/sem caça): ${grassless.length}`);
console.log(`  ${grassless.join(', ') || '-'}`);

// Cobertura da dex da região (ids canônicos por região)
const DEX_RANGE: Record<string, [number, number]> = {
  kanto: [1, 151],
  johto: [152, 251],
  hoenn: [252, 386],
  sinnoh: [387, 493],
  unova: [494, 649],
  kalos: [650, 721],
  alola: [722, 809],
};
const [from, to] = DEX_RANGE[region] ?? [1, 809];

const covered = new Set<number>();
for (const z of zones) for (const e of z.wildPool ?? []) covered.add(e.speciesId);

const missing: string[] = [];
for (const p of POKEMON_SPECIES) {
  if (p.id < from || p.id > to) continue;
  if (!covered.has(p.id)) missing.push(`${p.id}:${p.name}`);
}

console.log(`\n--- Dex da região em pools: ${to - from + 1 - missing.length}/${to - from + 1}`);
console.log(`  Faltando (${missing.length}): ${missing.join(', ') || '-'}`);
