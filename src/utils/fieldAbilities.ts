import type { ElementType, PokemonInstance, PokemonSpecies } from '../types/game';

export interface OverworldFieldEffects {
  leadAbility: string;
  synchronizeNature?: string;
  synchronizeChance: number;
  attractType?: ElementType;
  attractWeightMult: number;
  encounterRateMult: number;
  fishingSpeedMult: number;
  rareFishBonus: number;
  wildHeldItemChance: number;
  levelBias: 'none' | 'high' | 'max';
  rareEncounterBonus: number;
  shinyFlatBonus: number;
  miningBonusMult: number;
}

export function getOverworldFieldEffects(lead?: PokemonInstance): OverworldFieldEffects {
  const rawAbility = (lead?.ability || '').trim();
  const key = rawAbility.toLowerCase();

  const base: OverworldFieldEffects = {
    leadAbility: rawAbility,
    synchronizeChance: 0,
    attractWeightMult: 1,
    encounterRateMult: 1,
    fishingSpeedMult: 1,
    rareFishBonus: 0,
    wildHeldItemChance: 0.06,
    levelBias: 'none',
    rareEncounterBonus: 1,
    shinyFlatBonus: 0,
    miningBonusMult: 1,
  };

  if (!lead || lead.stats.hp <= 0 || !key) {
    return base;
  }

  switch (key) {
    case 'synchronize':
      return {
        ...base,
        synchronizeNature: lead.nature,
        synchronizeChance: 0.65,
      };
    case 'static':
    case 'lightning rod':
      return {
        ...base,
        attractType: 'Electric',
        attractWeightMult: 3.5,
      };
    case 'magnet pull':
      return {
        ...base,
        attractType: 'Steel',
        attractWeightMult: 3.5,
      };
    case 'flash fire':
      return {
        ...base,
        attractType: 'Fire',
        attractWeightMult: 3.5,
      };
    case 'storm drain':
    case 'swift swim':
      return {
        ...base,
        attractType: 'Water',
        attractWeightMult: 3.0,
      };
    case 'harvest':
    case 'overgrow':
      return {
        ...base,
        attractType: 'Grass',
        attractWeightMult: 2.8,
      };
    case 'compound eyes':
    case 'super luck':
      return {
        ...base,
        wildHeldItemChance: 0.36,
      };
    case 'suction cups':
    case 'sticky hold':
      return {
        ...base,
        fishingSpeedMult: 0.62,
        rareFishBonus: 0.18,
      };
    case 'illuminate':
    case 'arena trap':
    case 'no guard':
    case 'swarm':
      return {
        ...base,
        encounterRateMult: 1.38,
      };
    case 'cute charm':
      return {
        ...base,
        encounterRateMult: 1.15,
        rareEncounterBonus: 1.18,
        shinyFlatBonus: 0.001,
      };
    case 'pressure':
    case 'hustle':
    case 'vital spirit':
      return {
        ...base,
        levelBias: 'max',
      };
    case 'intimidate':
    case 'keen eye':
      return {
        ...base,
        encounterRateMult: 0.85,
        levelBias: 'high',
      };
    case 'flame body':
    case 'magma armor':
    case 'sand force':
      return {
        ...base,
        miningBonusMult: 1.2,
      };
    default:
      return base;
  }
}

export function rollWildLevelWithAbility(
  minLv: number,
  maxLv: number,
  levelBias: OverworldFieldEffects['levelBias']
): number {
  const lo = Math.max(2, minLv);
  const hi = Math.max(lo, maxLv);
  if (lo === hi) return lo;

  if (levelBias === 'max') {
    if (Math.random() < 0.55) return hi;
    const upperMid = Math.floor((lo + hi) / 2);
    return upperMid + Math.floor(Math.random() * (hi - upperMid + 1));
  }
  if (levelBias === 'high') {
    const upperFloor = Math.ceil((lo + hi) / 2);
    return upperFloor + Math.floor(Math.random() * (hi - upperFloor + 1));
  }
  return lo + Math.floor(Math.random() * (hi - lo + 1));
}

export function rollWildHeldItem(
  species: PokemonSpecies,
  chance: number
): string | undefined {
  if (Math.random() >= chance) return undefined;
  const r = Math.random();
  if (species.types.includes('Rock') || species.types.includes('Steel')) {
    if (r < 0.18) return 'starpiece';
    if (r < 0.45) return 'sitrusberry';
    return 'oranberry';
  }
  if (species.types.includes('Fire')) {
    return r < 0.35 ? 'occaberry' : r < 0.7 ? 'rawstberry' : 'sitrusberry';
  }
  if (species.types.includes('Water')) {
    return r < 0.35 ? 'passhoberry' : r < 0.7 ? 'sitrusberry' : 'oranberry';
  }
  if (species.types.includes('Electric')) {
    return r < 0.35 ? 'wacanberry' : r < 0.7 ? 'cheriberry' : 'sitrusberry';
  }
  if (species.types.includes('Grass')) {
    return r < 0.35 ? 'rindoberry' : r < 0.7 ? 'pechaberry' : 'oranberry';
  }
  if (species.types.includes('Dragon')) {
    return r < 0.4 ? 'habanberry' : 'lumberry';
  }
  if (r < 0.25) return 'lumberry';
  if (r < 0.6) return 'sitrusberry';
  return 'oranberry';
}

export interface PickupDrop {
  itemId: string;
  itemName: string;
  pokemonName: string;
}

export function rollPartyPickupDrops(party: PokemonInstance[]): PickupDrop[] {
  const drops: PickupDrop[] = [];
  for (const pk of party) {
    if (pk.stats.hp <= 0) continue;
    if ((pk.ability || '').trim().toLowerCase() !== 'pickup') continue;
    if (Math.random() > 0.22) continue;

    const lv = pk.level;
    const r = Math.random();
    let pick: { itemId: string; itemName: string };

    if (lv >= 35 && r < 0.12) {
      pick = { itemId: 'rarecandy', itemName: 'Rare Candy' };
    } else if (lv >= 25 && r < 0.22) {
      pick = { itemId: 'starpiece', itemName: 'Star Piece' };
    } else if (lv >= 20 && r < 0.42) {
      pick = { itemId: 'ultraball', itemName: 'Ultra Ball' };
    } else if (lv >= 15 && r < 0.6) {
      pick = { itemId: 'hyperpotion', itemName: 'Hyper Potion' };
    } else if (r < 0.72) {
      pick = { itemId: 'superpotion', itemName: 'Super Potion' };
    } else if (r < 0.84) {
      pick = { itemId: 'greatball', itemName: 'Great Ball' };
    } else if (r < 0.92) {
      pick = { itemId: 'sitrusberry', itemName: 'Sitrus Berry' };
    } else {
      pick = { itemId: 'potion', itemName: 'Potion' };
    }

    drops.push({ ...pick, pokemonName: pk.name });
  }
  return drops;
}
