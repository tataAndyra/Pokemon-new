import { POKEMON_SPECIES } from '../data/pokemonData';
import type { PokemonInstance, PokemonRarity } from '../types/game';

export const MAX_SKILL_LEVEL = 100;

// Gold Rush: a cada 6 horas, fica ativo por 20 minutos aumentando chance de Pedra Dourada/Diamante para 1/100 (1%)
export const GOLD_RUSH_COOLDOWN_MS = 6 * 60 * 60 * 1000;
export const GOLD_RUSH_DURATION_MS = 20 * 60 * 1000;

export const NORMAL_SPECIAL_ORE_CHANCE = 1 / 500;
export const GOLD_RUSH_SPECIAL_ORE_CHANCE = 1 / 100;

export type SpecialOreKind = 'golden' | 'diamond';

/**
 * Curva equilibrada de EXP para profissões (Pesca, Mineração, Caça) de Nv. 1 a 100.
 * Não é trivial demais (poucos cliques) nem impossível:
 * - Nv. 1 -> 2: 135 EXP
 * - Nv. 5 -> 6: 450 EXP
 * - Nv. 10 -> 11: 955 EXP
 * - Nv. 20 -> 21: 2.235 EXP
 * - Nv. 50 -> 51: 7.490 EXP
 * - Nv. 99 -> 100: 19.435 EXP
 */
export function expForNextSkillLevel(level: number): number {
  const lv = Math.max(1, Math.min(MAX_SKILL_LEVEL, Math.floor(level)));
  if (lv >= MAX_SKILL_LEVEL) return 0;
  return Math.round((80 + lv * 45 + Math.pow(lv, 1.55) * 12) / 5) * 5;
}

export function grantSkillExp(
  currentLevel: number,
  currentExp: number,
  gainedExp: number
): {
  nextLevel: number;
  nextExp: number;
  leveledUp: boolean;
  levelsGained: number;
} {
  let level = Math.max(1, Math.min(MAX_SKILL_LEVEL, Math.floor(currentLevel || 1)));
  let exp = Math.max(0, Math.floor(currentExp || 0)) + Math.max(0, Math.round(gainedExp || 0));
  let levelsGained = 0;

  if (level >= MAX_SKILL_LEVEL) {
    return { nextLevel: MAX_SKILL_LEVEL, nextExp: 0, leveledUp: false, levelsGained: 0 };
  }

  while (level < MAX_SKILL_LEVEL) {
    const req = expForNextSkillLevel(level);
    if (req <= 0 || exp < req) break;
    exp -= req;
    level += 1;
    levelsGained += 1;
  }

  if (level >= MAX_SKILL_LEVEL) {
    exp = 0;
  }

  return {
    nextLevel: level,
    nextExp: exp,
    leveledUp: levelsGained > 0,
    levelsGained,
  };
}

export function isGoldRushActive(lastGoldRushClaim: number, now = Date.now()): boolean {
  if (!lastGoldRushClaim || lastGoldRushClaim <= 0) return false;
  const elapsed = now - lastGoldRushClaim;
  return elapsed >= 0 && elapsed < GOLD_RUSH_DURATION_MS;
}

export function getGoldRushStatus(lastGoldRushClaim: number, now = Date.now()) {
  const elapsed = lastGoldRushClaim > 0 ? Math.max(0, now - lastGoldRushClaim) : GOLD_RUSH_COOLDOWN_MS;
  const active = isGoldRushActive(lastGoldRushClaim, now);
  const activeRemainingMs = active ? Math.max(0, GOLD_RUSH_DURATION_MS - elapsed) : 0;
  const canClaim = !lastGoldRushClaim || elapsed >= GOLD_RUSH_COOLDOWN_MS;
  const cooldownRemainingMs = canClaim ? 0 : Math.max(0, GOLD_RUSH_COOLDOWN_MS - elapsed);

  return {
    active,
    activeRemainingMs,
    canClaim,
    cooldownRemainingMs,
    oreChance: active ? GOLD_RUSH_SPECIAL_ORE_CHANCE : NORMAL_SPECIAL_ORE_CHANCE,
  };
}

export function rollSpecialOreKind(
  goldRushActive: boolean,
  pickaxeGoldMultiplier = 1
): SpecialOreKind | null {
  const baseChance = goldRushActive ? GOLD_RUSH_SPECIAL_ORE_CHANCE : NORMAL_SPECIAL_ORE_CHANCE;
  const effectiveChance = Math.min(0.25, baseChance * Math.max(1, pickaxeGoldMultiplier));
  if (Math.random() >= effectiveChance) return null;
  return Math.random() < 0.45 ? 'diamond' : 'golden';
}

const RARITY_HUNTING_ENCOUNTER_BASE: Record<PokemonRarity, number> = {
  common: 8,
  uncommon: 14,
  rare: 24,
  very_rare: 38,
  extremely_rare: 58,
  ultra_rare: 88,
  legendary: 155,
};

const RARITY_HUNTING_CATCH_BASE: Record<PokemonRarity, number> = {
  common: 22,
  uncommon: 36,
  rare: 62,
  very_rare: 98,
  extremely_rare: 145,
  ultra_rare: 215,
  legendary: 400,
};

const RARITY_FISHING_HOOK_BASE: Record<PokemonRarity, number> = {
  common: 12,
  uncommon: 20,
  rare: 34,
  very_rare: 52,
  extremely_rare: 78,
  ultra_rare: 115,
  legendary: 175,
};

const RARITY_FISHING_CATCH_BASE: Record<PokemonRarity, number> = {
  common: 26,
  uncommon: 44,
  rare: 72,
  very_rare: 112,
  extremely_rare: 165,
  ultra_rare: 240,
  legendary: 430,
};

function getSpeciesRarity(speciesId: number): PokemonRarity {
  return POKEMON_SPECIES.find((s) => s.id === speciesId)?.rarity ?? 'common';
}

export function getHuntingEncounterExp(
  enemies: PokemonInstance[],
  opts?: { isHorde?: boolean; isOutbreak?: boolean }
): number {
  if (!enemies || enemies.length === 0) return 0;
  const lead = enemies[0];
  const rarity = getSpeciesRarity(lead.speciesId);
  const base = RARITY_HUNTING_ENCOUNTER_BASE[rarity];
  const lvBonus = Math.round(lead.level * 0.3);
  const hordeMult = opts?.isHorde || enemies.length > 1 ? 1.65 : 1;
  const outbreakBonus = opts?.isOutbreak ? 14 : 0;
  const shinyBonus = enemies.some((e) => e.shiny) ? 45 : 0;
  return Math.max(8, Math.round(base * hordeMult) + lvBonus + outbreakBonus + shinyBonus);
}

export function getHuntingWinExp(
  defeatedEnemies: PokemonInstance[],
  mode: 'wild' | 'horde' | 'boss'
): number {
  if (!defeatedEnemies || defeatedEnemies.length === 0) return 0;
  let total = 0;
  for (const enemy of defeatedEnemies) {
    const rarity = getSpeciesRarity(enemy.speciesId);
    const base = Math.round(RARITY_HUNTING_ENCOUNTER_BASE[rarity] * 1.15);
    total += base + Math.round(enemy.level * 0.35) + (enemy.shiny ? 35 : 0);
  }
  if (mode === 'boss') total += 95;
  if (mode === 'horde') total = Math.round(total * 1.1);
  return Math.max(10, total);
}

export function getHuntingCatchExp(
  caughtMon: PokemonInstance,
  defeatedOthers: PokemonInstance[] = [],
  isNewPokedex = false
): number {
  const rarity = getSpeciesRarity(caughtMon.speciesId);
  const base = RARITY_HUNTING_CATCH_BASE[rarity];
  const lvBonus = Math.round(caughtMon.level * 0.55);
  const shinyBonus = caughtMon.shiny ? 120 : 0;
  const dexBonus = isNewPokedex ? 25 : 0;
  const extraDefeatedExp = defeatedOthers.reduce((acc, m) => {
    const r = getSpeciesRarity(m.speciesId);
    return acc + Math.round(RARITY_HUNTING_ENCOUNTER_BASE[r] * 0.8);
  }, 0);
  return Math.max(20, base + lvBonus + shinyBonus + dexBonus + extraDefeatedExp);
}

export function getFishingHookExp(enemies: PokemonInstance[], rodTier: number): number {
  if (!enemies || enemies.length === 0) return 0;
  const lead = enemies[0];
  const rarity = getSpeciesRarity(lead.speciesId);
  const base = RARITY_FISHING_HOOK_BASE[rarity];
  const lvBonus = Math.round(lead.level * 0.35);
  const rodBonus = Math.max(0, rodTier - 1) * 6;
  const shinyBonus = enemies.some((e) => e.shiny) ? 50 : 0;
  return Math.max(12, base + lvBonus + rodBonus + shinyBonus);
}

export function getFishingWinExp(defeatedEnemies: PokemonInstance[], rodTier: number): number {
  if (!defeatedEnemies || defeatedEnemies.length === 0) return 0;
  let total = 0;
  for (const enemy of defeatedEnemies) {
    const rarity = getSpeciesRarity(enemy.speciesId);
    total += Math.round(RARITY_FISHING_HOOK_BASE[rarity] * 1.15) + Math.round(enemy.level * 0.35);
  }
  return Math.max(14, total + Math.max(0, rodTier - 1) * 5);
}

export function getFishingCatchExp(
  caughtMon: PokemonInstance,
  defeatedOthers: PokemonInstance[] = [],
  rodTier: number,
  isNewPokedex = false
): number {
  const rarity = getSpeciesRarity(caughtMon.speciesId);
  const base = RARITY_FISHING_CATCH_BASE[rarity];
  const lvBonus = Math.round(caughtMon.level * 0.6);
  const rodBonus = Math.max(0, rodTier - 1) * 10;
  const shinyBonus = caughtMon.shiny ? 120 : 0;
  const dexBonus = isNewPokedex ? 25 : 0;
  const extraDefeated = defeatedOthers.length * 10;
  return Math.max(25, base + lvBonus + rodBonus + shinyBonus + dexBonus + extraDefeated);
}

export function getHuntingRareBonus(huntingLevel: number): number {
  // Até +45% de aparição de raridades no Nv. 100
  return Math.min(0.45, Math.max(0, huntingLevel - 1) * 0.0046);
}

export function getHuntingShinyBonus(huntingLevel: number): number {
  // Pequeno bônus progressivo de Shiny até +0.0025 no Nv. 100
  return Math.min(0.0025, Math.max(0, huntingLevel - 1) * 0.000025);
}

export function computeOverallTrainerLevel(
  fishingLevel: number,
  miningLevel: number,
  huntingLevel: number,
  badgesCount: number
): number {
  const skillAvg = (fishingLevel + miningLevel + huntingLevel) / 3;
  const raw = Math.round(skillAvg + badgesCount * 0.5);
  return Math.max(1, Math.min(MAX_SKILL_LEVEL, raw));
}
