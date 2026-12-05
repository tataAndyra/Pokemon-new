import type { Move, PokemonInstance, PokemonSpecies, StatBlock } from '../types/game.ts';
import { POKEMON_SPECIES } from '../data/pokemonData.ts';
import { calculateStats, expForNextLevel } from '../data/typeChart.ts';
import { getSpeciesLearnset } from './learnsets.ts';
import { POKEMON_RARITY_META } from './rarity.ts';

function teachMoveList(
  existingMoves: Move[],
  candidateMove: Move
): { nextMoves: Move[]; learned: boolean } {
  if (existingMoves.some((m) => m.id === candidateMove.id)) {
    return { nextMoves: existingMoves, learned: false };
  }
  const copy = [...existingMoves.map((m) => ({ ...m }))];
  if (copy.length < 4) {
    copy.push({ ...candidateMove });
    return { nextMoves: copy, learned: true };
  }
  // Prefer replacing status/weakest move when learning a stronger move
  let replaceIdx = -1;
  let lowestScore = Infinity;
  for (let i = 0; i < copy.length; i++) {
    const score = copy[i].power === 0 ? 25 : copy[i].power;
    if (score < lowestScore) {
      lowestScore = score;
      replaceIdx = i;
    }
  }
  const newScore = candidateMove.power === 0 ? 42 : candidateMove.power;
  if (replaceIdx !== -1 && newScore > lowestScore) {
    copy[replaceIdx] = { ...candidateMove };
    return { nextMoves: copy, learned: true };
  }
  return { nextMoves: copy, learned: false };
}

function learnMovesUpToLevel(
  currentMoves: Move[],
  species: PokemonSpecies,
  level: number,
  pokemonName: string,
  notifications: string[],
  minLevelInclusive = level
): Move[] {
  let moves = [...currentMoves.map((m) => ({ ...m }))];
  const learnset = getSpeciesLearnset(species);
  for (const entry of learnset) {
    if (entry.level >= minLevelInclusive && entry.level <= level) {
      const res = teachMoveList(moves, entry.move);
      moves = res.nextMoves;
      if (res.learned) {
        notifications.push(`📖 ${pokemonName} aprendeu ${entry.move.name} no Nv.${level}!`);
      }
    }
  }
  return moves.slice(0, 4);
}

export function evolvePokemonInstance(
  pk: PokemonInstance,
  targetSpecies: PokemonSpecies
): PokemonInstance {
  const nextLv = pk.level;
  const nextStats = calculateStats(targetSpecies, nextLv, pk.ivs, pk.evs, pk.nature);
  const prevMissingHp = Math.max(0, pk.stats.maxHp - pk.stats.hp);
  const nextHp = pk.stats.hp > 0 ? Math.max(1, Math.min(nextStats.maxHp, nextStats.maxHp - prevMissingHp)) : 0;

  let mergedMoves = [...pk.moves.map((m) => ({ ...m }))];
  const learnset = getSpeciesLearnset(targetSpecies);
  for (const entry of learnset) {
    if (entry.level <= nextLv) {
      mergedMoves = teachMoveList(mergedMoves, entry.move).nextMoves;
    }
  }

  return {
    ...pk,
    speciesId: targetSpecies.id,
    name: targetSpecies.name,
    sprite: targetSpecies.sprite,
    types: [...targetSpecies.types],
    ability: pk.isHiddenAbility ? targetSpecies.hiddenAbility : targetSpecies.ability,
    moves: mergedMoves.slice(0, 4),
    expToNext: expForNextLevel(nextLv),
    stats: { ...nextStats, hp: nextHp },
  };
}

export function calculateBattleExp(
  defeatedEnemies: PokemonInstance[],
  opts?: { isTrainerOrGym?: boolean; isHorde?: boolean; hasLuckyEgg?: boolean }
): number {
  let totalExp = 0;
  for (const enemy of defeatedEnemies) {
    const sp = POKEMON_SPECIES.find((s) => s.id === enemy.speciesId);
    const rarityMult = sp ? POKEMON_RARITY_META[sp.rarity].expMultiplier : 1;
    totalExp += Math.round((enemy.level * 36 + 24) * rarityMult);
  }
  if (opts?.isTrainerOrGym) {
    totalExp = Math.round(totalExp * 1.45);
  }
  if (opts?.isHorde) {
    totalExp = Math.round(totalExp * 1.15);
  }
  if (opts?.hasLuckyEgg) {
    totalExp = Math.round(totalExp * 1.25);
  }
  return Math.max(30, totalExp);
}

export function applyExpAndEvsToParty(
  party: PokemonInstance[],
  defeatedEnemies: PokemonInstance[],
  opts?: { isTrainerOrGym?: boolean; isHorde?: boolean; hasLuckyEgg?: boolean }
): {
  nextParty: PokemonInstance[];
  notifications: string[];
  evolvedIds: number[];
  leveledCount: number;
  totalExp: number;
} {
  const totalExp = calculateBattleExp(defeatedEnemies, opts);
  const gainedEvs: Partial<StatBlock> = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

  for (const enemy of defeatedEnemies) {
    const sp = POKEMON_SPECIES.find((s) => s.id === enemy.speciesId);
    if (sp?.evYield) {
      (Object.keys(sp.evYield) as (keyof StatBlock)[]).forEach((k) => {
        gainedEvs[k] = (gainedEvs[k] || 0) + (sp.evYield[k] || 0);
      });
    }
  }

  const notifications: string[] = [];
  const evolvedIds: number[] = [];
  let leveledCount = 0;

  const nextParty = party.map((pk, idx) => {
    if (idx > 0 && pk.stats.hp <= 0) return pk;

    const shareExp = idx === 0 ? totalExp : Math.max(12, Math.floor(totalExp * 0.5));
    let nextExp = pk.exp + shareExp;
    let nextLv = pk.level;
    let nextExpCap = pk.expToNext > 0 ? pk.expToNext : expForNextLevel(pk.level);
    let current = { ...pk };
    let sp = POKEMON_SPECIES.find((s) => s.id === pk.speciesId) || POKEMON_SPECIES[0];

    while (nextExp >= nextExpCap && nextLv < 100) {
      nextExp -= nextExpCap;
      nextLv += 1;
      nextExpCap = expForNextLevel(nextLv);
      leveledCount += 1;

      current = {
        ...current,
        moves: learnMovesUpToLevel(current.moves, sp, nextLv, current.name, notifications, nextLv),
      };

      while (sp.evolvesTo && nextLv >= sp.evolvesTo.level) {
        const evo = POKEMON_SPECIES.find((s) => s.id === sp.evolvesTo!.speciesId);
        if (!evo) break;
        notifications.push(`✨ ${current.name} evoluiu para ${evo.name} no Nv.${nextLv}!`);
        evolvedIds.push(evo.id);
        current = evolvePokemonInstance({ ...current, level: nextLv }, evo);
        sp = evo;
      }
    }

    if (nextLv >= 100) {
      nextLv = 100;
      nextExp = 0;
      nextExpCap = expForNextLevel(100);
    }

    if (nextLv > pk.level && !evolvedIds.includes(sp.id)) {
      notifications.push(`⬆️ ${current.name} subiu para o Nv.${nextLv}!`);
    }

    const nextEvs = { ...current.evs };
    if (idx === 0) {
      let totalEv = Object.values(nextEvs).reduce((a, b) => a + b, 0);
      (Object.keys(gainedEvs) as (keyof StatBlock)[]).forEach((k) => {
        const add = gainedEvs[k] || 0;
        if (add > 0 && totalEv < 510 && nextEvs[k] < 252) {
          const inc = Math.min(add, 252 - nextEvs[k], 510 - totalEv);
          nextEvs[k] += inc;
          totalEv += inc;
        }
      });
    }

    const nextStats = calculateStats(sp, nextLv, current.ivs, nextEvs, current.nature);
    const levelHpDelta = nextLv > pk.level ? Math.max(2, nextStats.maxHp - current.stats.maxHp) : 0;
    const nextHp = current.stats.hp > 0 ? Math.min(nextStats.maxHp, current.stats.hp + levelHpDelta) : 0;

    return {
      ...current,
      level: nextLv,
      exp: nextExp,
      expToNext: nextExpCap,
      evs: nextEvs,
      stats: { ...nextStats, hp: nextHp },
    };
  });

  return { nextParty, notifications, evolvedIds, leveledCount, totalExp };
}

export function levelUpWithCandy(pk: PokemonInstance): {
  pokemon: PokemonInstance;
  notifications: string[];
  evolvedIds: number[];
} {
  const notifications: string[] = [];
  const evolvedIds: number[] = [];
  let sp = POKEMON_SPECIES.find((s) => s.id === pk.speciesId) || POKEMON_SPECIES[0];
  const nextLv = Math.min(100, pk.level + 1);
  let current: PokemonInstance = {
    ...pk,
    level: nextLv,
    exp: 0,
    expToNext: expForNextLevel(nextLv),
    moves: learnMovesUpToLevel(pk.moves, sp, nextLv, pk.name, notifications, nextLv),
  };

  while (sp.evolvesTo && nextLv >= sp.evolvesTo.level) {
    const evo = POKEMON_SPECIES.find((s) => s.id === sp.evolvesTo!.speciesId);
    if (!evo) break;
    notifications.push(`✨ Incrível! ${current.name} evoluiu para ${evo.name}!`);
    evolvedIds.push(evo.id);
    current = evolvePokemonInstance(current, evo);
    sp = evo;
  }

  const nextStats = calculateStats(sp, nextLv, current.ivs, current.evs, current.nature);
  const nextHp = current.stats.hp > 0 ? Math.min(nextStats.maxHp, nextStats.maxHp) : 0;

  if (evolvedIds.length === 0) {
    notifications.push(`🍬 ${current.name} subiu para o Nv.${nextLv}!`);
  }

  return {
    pokemon: {
      ...current,
      level: nextLv,
      exp: 0,
      expToNext: expForNextLevel(nextLv),
      stats: { ...nextStats, hp: nextHp },
    },
    notifications,
    evolvedIds,
  };
}
