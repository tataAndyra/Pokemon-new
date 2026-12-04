import type { ActiveHordeOutbreak, PokemonRarity } from '../types/game';
import { POKEMON_SPECIES } from '../data/pokemonData';
import { WORLD_ZONES } from '../data/worldMaps';

export const HORDE_ROTATION_MS = 3 * 60 * 60 * 1000; // 3 hours

function seededRandom(seed: number): () => number {
  let state = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getZoneDarkGrassCoords(zoneId: string): { x: number; y: number }[] {
  const z = WORLD_ZONES[zoneId];
  if (!z) return [];
  const coords: { x: number; y: number }[] = [];
  for (let y = 0; y < z.height; y++) {
    for (let x = 0; x < z.width; x++) {
      if (z.tiles[y]?.[x] === 'dark_grass') {
        coords.push({ x, y });
      }
    }
  }
  return coords;
}

const RARE_OUTBREAK_BONUS_IDS: Record<string, { id: number; rarity: PokemonRarity; lvBoost: number }[]> = {
  kanto_route1: [
    { id: 25, rarity: 'uncommon', lvBoost: 2 },
    { id: 58, rarity: 'rare', lvBoost: 2 },
  ],
  kanto_viridian_forest: [
    { id: 25, rarity: 'uncommon', lvBoost: 2 },
    { id: 1, rarity: 'uncommon', lvBoost: 2 },
    { id: 123, rarity: 'rare', lvBoost: 3 },
  ],
  kanto_mt_moon: [
    { id: 35, rarity: 'uncommon', lvBoost: 2 },
    { id: 138, rarity: 'very_rare', lvBoost: 3 },
    { id: 140, rarity: 'very_rare', lvBoost: 3 },
  ],
  kanto_route4: [
    { id: 63, rarity: 'uncommon', lvBoost: 2 },
    { id: 58, rarity: 'rare', lvBoost: 2 },
  ],
  kanto_nugget_cape: [
    { id: 133, rarity: 'rare', lvBoost: 2 },
    { id: 147, rarity: 'very_rare', lvBoost: 3 },
  ],
  kanto_rock_tunnel: [
    { id: 125, rarity: 'rare', lvBoost: 2 },
    { id: 82, rarity: 'rare', lvBoost: 2 },
    { id: 95, rarity: 'uncommon', lvBoost: 2 },
  ],
  kanto_route5: [
    { id: 58, rarity: 'rare', lvBoost: 2 },
    { id: 133, rarity: 'rare', lvBoost: 2 },
  ],
  kanto_route6: [
    { id: 25, rarity: 'uncommon', lvBoost: 2 },
    { id: 81, rarity: 'uncommon', lvBoost: 2 },
  ],
  kanto_route7: [
    { id: 133, rarity: 'rare', lvBoost: 2 },
    { id: 137, rarity: 'very_rare', lvBoost: 3 },
  ],
  kanto_route8: [
    { id: 93, rarity: 'rare', lvBoost: 2 },
    { id: 64, rarity: 'rare', lvBoost: 2 },
  ],
  kanto_lavender: [
    { id: 94, rarity: 'rare', lvBoost: 2 },
    { id: 143, rarity: 'very_rare', lvBoost: 3 },
  ],
  kanto_route11: [
    { id: 64, rarity: 'rare', lvBoost: 2 },
    { id: 95, rarity: 'uncommon', lvBoost: 2 },
  ],
  kanto_cycling_road: [
    { id: 128, rarity: 'rare', lvBoost: 2 },
    { id: 143, rarity: 'very_rare', lvBoost: 3 },
  ],
  kanto_route12_15: [
    { id: 143, rarity: 'very_rare', lvBoost: 2 },
    { id: 123, rarity: 'rare', lvBoost: 2 },
  ],
  kanto_safari_zone: [
    { id: 123, rarity: 'rare', lvBoost: 2 },
    { id: 115, rarity: 'rare', lvBoost: 2 },
    { id: 147, rarity: 'very_rare', lvBoost: 3 },
  ],
  kanto_seafoam: [
    { id: 131, rarity: 'very_rare', lvBoost: 2 },
    { id: 121, rarity: 'rare', lvBoost: 2 },
  ],
  kanto_cinnabar: [
    { id: 59, rarity: 'rare', lvBoost: 2 },
    { id: 126, rarity: 'rare', lvBoost: 2 },
    { id: 112, rarity: 'rare', lvBoost: 2 },
  ],
  kanto_route21: [
    { id: 142, rarity: 'very_rare', lvBoost: 2 },
    { id: 38, rarity: 'rare', lvBoost: 2 },
  ],
  kanto_route22_victory: [
    { id: 148, rarity: 'very_rare', lvBoost: 2 },
    { id: 112, rarity: 'rare', lvBoost: 2 },
    { id: 149, rarity: 'extremely_rare', lvBoost: 3 },
  ],
  kanto_indigo: [
    { id: 94, rarity: 'rare', lvBoost: 2 },
    { id: 149, rarity: 'extremely_rare', lvBoost: 2 },
  ],
  johto_route29: [
    { id: 196, rarity: 'rare', lvBoost: 2 },
    { id: 247, rarity: 'very_rare', lvBoost: 3 },
  ],
  johto_ilex: [
    { id: 214, rarity: 'rare', lvBoost: 2 },
    { id: 212, rarity: 'very_rare', lvBoost: 2 },
  ],
  johto_goldenrod: [
    { id: 247, rarity: 'very_rare', lvBoost: 3 },
    { id: 208, rarity: 'rare', lvBoost: 2 },
  ],
  johto_mahogany: [
    { id: 221, rarity: 'rare', lvBoost: 2 },
    { id: 247, rarity: 'very_rare', lvBoost: 2 },
  ],
  johto_blackthorn: [
    { id: 230, rarity: 'very_rare', lvBoost: 2 },
    { id: 248, rarity: 'extremely_rare', lvBoost: 2 },
  ],
  johto_silver: [
    { id: 212, rarity: 'very_rare', lvBoost: 2 },
    { id: 248, rarity: 'extremely_rare', lvBoost: 2 },
  ],
  hoenn_route101: [
    { id: 280, rarity: 'uncommon', lvBoost: 2 },
    { id: 374, rarity: 'very_rare', lvBoost: 3 },
  ],
  hoenn_chimney: [
    { id: 324, rarity: 'rare', lvBoost: 2 },
    { id: 330, rarity: 'very_rare', lvBoost: 2 },
  ],
  hoenn_fortree: [
    { id: 334, rarity: 'rare', lvBoost: 2 },
    { id: 373, rarity: 'extremely_rare', lvBoost: 2 },
  ],
  hoenn_sootopolis: [
    { id: 282, rarity: 'rare', lvBoost: 2 },
    { id: 375, rarity: 'very_rare', lvBoost: 3 },
  ],
  hoenn_evergrande: [
    { id: 376, rarity: 'extremely_rare', lvBoost: 2 },
    { id: 350, rarity: 'very_rare', lvBoost: 2 },
  ],
  sinnoh_route209: [
    { id: 447, rarity: 'uncommon', lvBoost: 2 },
    { id: 443, rarity: 'very_rare', lvBoost: 3 },
  ],
  sinnoh_eterna_forest: [
    { id: 407, rarity: 'rare', lvBoost: 2 },
    { id: 470, rarity: 'very_rare', lvBoost: 2 },
  ],
  sinnoh_iron_island: [
    { id: 448, rarity: 'very_rare', lvBoost: 2 },
    { id: 462, rarity: 'very_rare', lvBoost: 2 },
  ],
  sinnoh_coronet: [
    { id: 443, rarity: 'very_rare', lvBoost: 3 },
    { id: 445, rarity: 'extremely_rare', lvBoost: 2 },
  ],
  sinnoh_snowpoint: [
    { id: 473, rarity: 'very_rare', lvBoost: 2 },
    { id: 478, rarity: 'rare', lvBoost: 2 },
  ],
  unova_route4: [
    { id: 570, rarity: 'uncommon', lvBoost: 2 },
    { id: 633, rarity: 'very_rare', lvBoost: 3 },
    { id: 636, rarity: 'very_rare', lvBoost: 3 },
  ],
  unova_chargestone: [
    { id: 530, rarity: 'rare', lvBoost: 2 },
    { id: 604, rarity: 'very_rare', lvBoost: 2 },
  ],
  unova_nimbasa: [
    { id: 636, rarity: 'very_rare', lvBoost: 2 },
    { id: 637, rarity: 'ultra_rare', lvBoost: 2 },
  ],
  unova_dragonspiral: [
    { id: 612, rarity: 'very_rare', lvBoost: 2 },
    { id: 635, rarity: 'extremely_rare', lvBoost: 2 },
  ],
  kalos_route5: [
    { id: 679, rarity: 'uncommon', lvBoost: 2 },
    { id: 658, rarity: 'ultra_rare', lvBoost: 3 },
  ],
  kalos_shalour: [
    { id: 701, rarity: 'rare', lvBoost: 2 },
    { id: 681, rarity: 'ultra_rare', lvBoost: 2 },
  ],
  kalos_lumiose: [
    { id: 681, rarity: 'ultra_rare', lvBoost: 2 },
    { id: 658, rarity: 'ultra_rare', lvBoost: 2 },
  ],
  kalos_snowbelle: [
    { id: 715, rarity: 'very_rare', lvBoost: 2 },
    { id: 706, rarity: 'very_rare', lvBoost: 2 },
  ],
  alola_melemele: [
    { id: 778, rarity: 'very_rare', lvBoost: 2 },
    { id: 745, rarity: 'rare', lvBoost: 2 },
  ],
  alola_konikoni: [
    { id: 758, rarity: 'rare', lvBoost: 2 },
    { id: 776, rarity: 'very_rare', lvBoost: 2 },
  ],
  alola_aether: [
    { id: 798, rarity: 'ultra_rare', lvBoost: 2 },
    { id: 778, rarity: 'very_rare', lvBoost: 2 },
  ],
  alola_poni: [
    { id: 784, rarity: 'extremely_rare', lvBoost: 2 },
    { id: 780, rarity: 'very_rare', lvBoost: 2 },
  ],
  alola_lanakila: [
    { id: 778, rarity: 'very_rare', lvBoost: 2 },
    { id: 658, rarity: 'ultra_rare', lvBoost: 2 },
  ],
};

export function getActiveHordeOutbreaks(now = Date.now()): ActiveHordeOutbreak[] {
  const windowIndex = Math.floor(now / HORDE_ROTATION_MS);
  const startsAt = windowIndex * HORDE_ROTATION_MS;
  const endsAt = startsAt + HORDE_ROTATION_MS;
  const rand = seededRandom(windowIndex + 4096);

  const candidateZoneIds = Object.keys(WORLD_ZONES).filter((zid) => {
    const z = WORLD_ZONES[zid];
    return !z.isInterior && getZoneDarkGrassCoords(zid).length > 0;
  });

  // Always include 2 early/mid Kanto zones (<=3 badges) and 4 later zones so every player has live outbreaks
  const earlyZones = candidateZoneIds.filter((zid) => WORLD_ZONES[zid].requiredBadges <= 3);
  const laterZones = candidateZoneIds.filter((zid) => WORLD_ZONES[zid].requiredBadges > 3);

  const pickShuffled = (arr: string[], count: number) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, count);
  };

  const chosenZones = [...pickShuffled(earlyZones, 2), ...pickShuffled(laterZones, 4)];

  return chosenZones.map((zoneId, idx) => {
    const zone = WORLD_ZONES[zoneId];
    const nonLegendaryPool = zone.wildPool.filter((w) => {
      if (w.terrain === 'water') return false;
      const sp = POKEMON_SPECIES.find((s) => s.id === w.speciesId);
      return sp && sp.rarity !== 'legendary';
    });

    const bonusPool = RARE_OUTBREAK_BONUS_IDS[zoneId] || [];
    const useRareBonus = rand() < 0.28 && bonusPool.length > 0;

    let chosenSpecies = POKEMON_SPECIES[0];
    let minLv = 6;
    let maxLv = 10;

    if (useRareBonus) {
      const pick = bonusPool[Math.floor(rand() * bonusPool.length)];
      chosenSpecies = POKEMON_SPECIES.find((s) => s.id === pick.id) || chosenSpecies;
      const baseEntry = nonLegendaryPool[0];
      minLv = (baseEntry?.minLv || 10) + pick.lvBoost;
      maxLv = (baseEntry?.maxLv || 14) + pick.lvBoost;
    } else if (nonLegendaryPool.length > 0) {
      const pick = nonLegendaryPool[Math.floor(rand() * nonLegendaryPool.length)];
      chosenSpecies = POKEMON_SPECIES.find((s) => s.id === pick.speciesId) || chosenSpecies;
      minLv = pick.minLv;
      maxLv = pick.maxLv;
    }

    const darkCoords = getZoneDarkGrassCoords(zoneId);
    const tileSpots: { x: number; y: number }[] = [];
    if (darkCoords.length > 0) {
      const step = Math.max(1, Math.floor(darkCoords.length / 3));
      for (let s = 0; s < Math.min(3, darkCoords.length); s++) {
        tileSpots.push(darkCoords[(s * step + Math.floor(rand() * step)) % darkCoords.length]);
      }
    }

    // Balanced encounter chance (neither guaranteed spam nor ultra impossible): 12%-24% on dark grass
    const rarityChancePenalty =
      chosenSpecies.rarity === 'ultra_rare'
        ? 0.12
        : chosenSpecies.rarity === 'extremely_rare'
        ? 0.15
        : chosenSpecies.rarity === 'very_rare'
        ? 0.18
        : 0.24;

    return {
      id: `horde-${windowIndex}-${idx}-${zoneId}`,
      zoneId,
      zoneName: zone.name,
      region: zone.region,
      speciesId: chosenSpecies.id,
      speciesName: chosenSpecies.name,
      rarity: chosenSpecies.rarity,
      minLv,
      maxLv,
      encounterChance: rarityChancePenalty,
      shinyBonus: chosenSpecies.rarity === 'common' || chosenSpecies.rarity === 'uncommon' ? 0.005 : 0.0035,
      startsAt,
      endsAt,
      tileSpots,
    };
  });
}

export function formatCountdownMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
