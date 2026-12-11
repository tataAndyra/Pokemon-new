/**
 * Simula o sorteio selvagem (mesma fórmula de rollWildSpecies em App.tsx)
 * pra calibrar peso x chance real de aparecer.
 *
 *   npx tsx scripts/simulate.ts kanto_power_plant grass
 */
import { WORLD_ZONES } from '../src/data/worldMaps';
import { POKEMON_SPECIES } from '../src/data/pokemonData';
import { POKEMON_RARITY_META } from '../src/utils/rarity';

const zoneId = process.argv[2];
const terrain = (process.argv[3] || 'grass') as 'grass' | 'horde' | 'water';
if (!zoneId) {
  console.error('Uso: npx tsx scripts/simulate.ts <zoneId> [grass|horde|water]');
  process.exit(1);
}

const zone = WORLD_ZONES[zoneId];
if (!zone) {
  console.error(`Zona "${zoneId}" não existe.`);
  process.exit(1);
}

let pool = zone.wildPool.filter((w) => w.terrain === terrain);
if (pool.length === 0 && terrain === 'horde') pool = zone.wildPool.filter((w) => w.terrain === 'grass');
if (pool.length === 0) {
  console.log(`${zoneId} [${terrain}]: pool vazia`);
  process.exit(0);
}

const rows = pool.map((e) => {
  const sp = POKEMON_SPECIES.find((s) => s.id === e.speciesId);
  const factor = sp ? POKEMON_RARITY_META[sp.rarity].weightFactor : 1;
  return { e, name: sp?.name ?? `#${e.speciesId}`, eff: Math.max(0.25, e.weight * factor) };
});
const total = rows.reduce((a, b) => a + b.eff, 0);

console.log(`${zoneId} [${terrain}] — totalEff=${total.toFixed(1)}`);
for (const r of rows.sort((a, b) => b.eff - a.eff)) {
  const pct = ((r.eff / total) * 100).toFixed(2);
  console.log(`  ${pct.padStart(6)}%  ${r.name} (w${r.e.weight}, ${r.e.minLv}-${r.e.maxLv})`);
}
