import type { ElementType, PokemonInstance, PokemonSpecies } from '../types/game';
import { INITIAL_ITEMS, POKEMON_SPECIES } from '../data/pokemonData';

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
        // 50% canônico (main series) em encontros selvagens.
        synchronizeChance: 0.5,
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

export interface WildPveDrop {
  itemId: string;
  itemName: string;
  qty: number;
}

const ITEM_NAME_BY_ID = new Map(INITIAL_ITEMS.map((it) => [it.id, it.name]));

function pickWeightedId(entries: { id: string; weight: number }[]): string {
  const total = entries.reduce((sum, e) => sum + e.weight, 0);
  if (total <= 0) return 'oranberry';
  let r = Math.random() * total;
  for (const e of entries) {
    r -= e.weight;
    if (r <= 0) return e.id;
  }
  return entries[0].id;
}

export function rollWildPveDrops(
  defeatedEnemies: PokemonInstance[],
  opts?: {
    isWater?: boolean;
    isBoss?: boolean;
    huntingLevel?: number;
    leadAbility?: string;
  }
): WildPveDrop[] {
  const tally = new Map<string, number>();
  const addDrop = (itemId: string, qty = 1) => {
    if (!ITEM_NAME_BY_ID.has(itemId)) return;
    tally.set(itemId, (tally.get(itemId) || 0) + qty);
  };

  const leadKey = (opts?.leadAbility || '').trim().toLowerCase();
  const hasLootLead = leadKey === 'compound eyes' || leadKey === 'super luck' || leadKey === 'frisk';
  const huntBonus = Math.min(0.18, Math.max(0, (opts?.huntingLevel || 1) - 1) * 0.004);

  for (const enemy of defeatedEnemies) {
    if (enemy.stats.hp > 0) continue;

    // 1) Chance to drop the wild Pokémon's equipped held item when defeated
    if (enemy.heldItem) {
      const heldDropChance = hasLootLead ? 1.0 : 0.65;
      if (Math.random() < heldDropChance) {
        addDrop(enemy.heldItem, 1);
      }
    }

    // 2) PvE Wild Loot Table based on species rarity, level, and elemental types
    const sp = POKEMON_SPECIES.find((s) => s.id === enemy.speciesId);
    const rarity = sp?.rarity || 'common';
    const isHighTierRarity =
      rarity === 'very_rare' || rarity === 'extremely_rare' || rarity === 'ultra_rare';
    const baseDropChance =
      opts?.isBoss || rarity === 'legendary'
        ? 1.0
        : isHighTierRarity
        ? 0.72
        : rarity === 'rare'
        ? 0.56
        : rarity === 'uncommon'
        ? 0.46
        : 0.38;

    const finalChance = Math.min(1, baseDropChance + huntBonus + (enemy.shiny ? 0.5 : 0));
    if (Math.random() >= finalChance) continue;

    const lv = enemy.level;
    const types = sp?.types || enemy.types;
    const pool: { id: string; weight: number }[] = [
      { id: 'oranberry', weight: 16 },
      { id: 'potion', weight: 14 },
      { id: 'pokeball', weight: 14 },
      { id: 'cheriberry', weight: 7 },
      { id: 'chestoberry', weight: 7 },
      { id: 'pechaberry', weight: 7 },
      { id: 'rawstberry', weight: 7 },
      { id: 'aspearberry', weight: 6 },
      { id: 'copperore', weight: 8 },
    ];

    if (lv >= 12) {
      pool.push(
        { id: 'sitrusberry', weight: 11 },
        { id: 'superpotion', weight: 11 },
        { id: 'greatball', weight: 11 },
        { id: 'lumberry', weight: 6 },
        { id: 'leppaberry', weight: 6 },
        { id: 'pomegberry', weight: 4 },
        { id: 'kelpsyberry', weight: 4 },
        { id: 'qualotberry', weight: 4 },
        { id: 'hondewberry', weight: 4 },
        { id: 'grepaberry', weight: 4 },
        { id: 'tamatoberry', weight: 4 }
      );
    }

    if (lv >= 24) {
      pool.push(
        { id: 'hyperpotion', weight: 9 },
        { id: 'ultraball', weight: 9 },
        { id: 'ironore', weight: 8 },
        { id: 'protein', weight: 3 },
        { id: 'calcium', weight: 3 },
        { id: 'carbos', weight: 3 }
      );
    }

    if (lv >= 38 || isHighTierRarity || rarity === 'legendary' || opts?.isBoss) {
      pool.push(
        { id: 'fullrestore', weight: 6 },
        { id: 'crystalore', weight: 6 },
        { id: 'starpiece', weight: 5 },
        { id: 'rarecandy', weight: 4 },
        { id: 'starfberry', weight: 4 }
      );
    }

    if (types.includes('Fire')) {
      pool.push({ id: 'occaberry', weight: 9 });
      if (lv >= 18) pool.push({ id: 'firestone', weight: 5 });
    }
    if (types.includes('Water') || opts?.isWater) {
      pool.push({ id: 'passhoberry', weight: 9 });
      if (lv >= 18) pool.push({ id: 'waterstone', weight: 5 });
    }
    if (types.includes('Electric')) {
      pool.push({ id: 'wacanberry', weight: 9 });
      if (lv >= 18) pool.push({ id: 'thunderstone', weight: 5 });
    }
    if (types.includes('Grass')) {
      pool.push({ id: 'rindoberry', weight: 9 });
      if (lv >= 18) pool.push({ id: 'leafstone', weight: 5 });
    }
    if (types.includes('Ice')) {
      pool.push({ id: 'yacheberry', weight: 8 });
    }
    if (types.includes('Dragon')) {
      pool.push({ id: 'habanberry', weight: 9 });
      if (lv >= 30) pool.push({ id: 'rarecandy', weight: 5 });
    }
    if (types.includes('Rock') || types.includes('Steel') || types.includes('Ground')) {
      pool.push({ id: 'ironore', weight: 9 }, { id: 'starpiece', weight: 4 });
      if (lv >= 20) pool.push({ id: 'metalcoat', weight: 4 }, { id: 'platinumore', weight: 3 });
    }
    if (types.includes('Psychic') || types.includes('Fairy') || types.includes('Ghost') || types.includes('Dark')) {
      if (lv >= 18) pool.push({ id: 'moonstone', weight: 5 });
      if (lv >= 30) pool.push({ id: 'enigmaberry', weight: 2 }, { id: 'mythrilore', weight: 3 });
    }

    if (opts?.isBoss || rarity === 'legendary') {
      pool.push(
        { id: 'rarecandy', weight: 8 },
        { id: 'starpiece', weight: 8 },
        { id: 'enigmaberry', weight: 5 },
        { id: 'abilitypatch', weight: 2 },
        { id: 'bottlecap', weight: 2 }
      );
    }

    const chosenId = pickWeightedId(pool);
    const qty = chosenId === 'pokeball' || chosenId === 'oranberry' || chosenId === 'copperore'
      ? Math.random() < 0.35 ? 2 : 1
      : 1;
    addDrop(chosenId, qty);
  }

  return Array.from(tally.entries()).map(([itemId, qty]) => ({
    itemId,
    itemName: ITEM_NAME_BY_ID.get(itemId) || itemId,
    qty,
  }));
}

