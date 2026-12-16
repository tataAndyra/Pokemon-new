import type { Move, PokemonInstance, PokemonSpecies, StatBlock } from '../types/game.ts';
import { POKEMON_SPECIES, getEvHeldItemEffect, normalizeHeldItemId } from '../data/pokemonData.ts';
import { ALTERNATE_FORM_META, calculateStats, expForNextLevel, type AlternateFormMeta } from '../data/typeChart.ts';
import { getSpeciesLearnset } from './learnsets.ts';
import { POKEMON_RARITY_META } from './rarity.ts';
import { getGameSettings } from './settings.ts';

export type PendingEvolution = {
  uid: string;
  fromSpeciesId: number;
  toSpeciesId: number;
  toName: string;
  level: number;
};

export type PendingMoveLearn = {
  uid: string;
  pokemonName: string;
  move: Move;
  level: number;
};

function teachMoveList(
  existingMoves: Move[],
  candidateMove: Move
): { nextMoves: Move[]; learned: boolean; needsPrompt: boolean } {
  if (existingMoves.some((m) => m.id === candidateMove.id)) {
    return { nextMoves: existingMoves, learned: false, needsPrompt: false };
  }
  const copy = [...existingMoves.map((m) => ({ ...m }))];
  if (copy.length < 4) {
    copy.push({ ...candidateMove });
    return { nextMoves: copy, learned: true, needsPrompt: false };
  }
  // Slot cheio: em canon o jogador escolhe esquecer (ou não aprender). Não substituímos silenciosamente.
  return { nextMoves: copy, learned: false, needsPrompt: true };
}

function learnMovesUpToLevel(
  currentMoves: Move[],
  species: PokemonSpecies,
  level: number,
  pokemonName: string,
  notifications: string[],
  minLevelInclusive = level,
  pendingMoveLearns: PendingMoveLearn[],
  uid: string
): Move[] {
  const en = getGameSettings().uiLanguage === 'en';
  let moves = [...currentMoves.map((m) => ({ ...m }))];
  const learnset = getSpeciesLearnset(species);
  for (const entry of learnset) {
    if (entry.level >= minLevelInclusive && entry.level <= level) {
      const res = teachMoveList(moves, entry.move);
      moves = res.nextMoves;
      if (res.learned) {
        notifications.push(en ? `${pokemonName} learned ${entry.move.name}!` : `${pokemonName} aprendeu ${entry.move.name}!`);
      } else if (res.needsPrompt) {
        // Evita enfileirar o mesmo golpe repetido
        if (!pendingMoveLearns.some((p) => p.uid === uid && p.move.id === entry.move.id)) {
          pendingMoveLearns.push({ uid, pokemonName, move: { ...entry.move }, level });
          notifications.push(en ? `${pokemonName} wants to learn ${entry.move.name}! (open the summary to choose)` : `${pokemonName} quer aprender ${entry.move.name}! (abra o resumo para escolher)`);
        }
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
    // Greninja que evolui na história ganha Battle Bond (Ash-Greninja ao derrubar, como no PvP)
    ability: pk.isHiddenAbility ? targetSpecies.hiddenAbility : targetSpecies.id === 658 ? 'Battle Bond' : targetSpecies.ability,
    moves: mergedMoves.slice(0, 4),
    expToNext: expForNextLevel(nextLv),
    stats: { ...nextStats, hp: nextHp },
  };
}

/**
 * Aplica (ou remove, com meta=null) uma forma alternate registrada em
 * ALTERNATE_FORM_META: tipos/abilidade nome/sprite/stats da forma,
 * preservando HP absoluto (limitado ao novo máximo) e o resto do mon.
 */
export function applyAlternateForm(pk: PokemonInstance, meta: AlternateFormMeta | null): PokemonInstance {
  const sp = POKEMON_SPECIES.find((s) => s.id === pk.speciesId);
  if (!sp) return pk;
  if (!meta) {
    const nextStats = calculateStats(sp, pk.level, pk.ivs, pk.evs, pk.nature);
    return {
      ...pk,
      formId: undefined,
      name: sp.name,
      types: [...sp.types],
      ability: pk.isHiddenAbility ? sp.hiddenAbility : sp.ability,
      sprite: sp.sprite,
      stats: { ...nextStats, hp: pk.stats.hp > 0 ? Math.min(nextStats.maxHp, pk.stats.hp) : 0 },
    };
  }
  const nextStats = calculateStats(sp, pk.level, pk.ivs, pk.evs, pk.nature, undefined, meta.formId);
  return {
    ...pk,
    formId: meta.formId,
    name: meta.name,
    types: [...meta.types],
    ability: pk.isHiddenAbility ? meta.hiddenAbility : meta.ability,
    sprite: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${meta.formId}.png`,
    stats: { ...nextStats, hp: pk.stats.hp > 0 ? Math.min(nextStats.maxHp, pk.stats.hp) : 0 },
  };
}

export function formMetaById(formId: number): AlternateFormMeta | undefined {
  return ALTERNATE_FORM_META[formId];
}

/**
 * Migração retrocompatível de save: instâncias criadas quando os literais de
 * espécie estavam errados podem ter habilidade gravada que a espécie nem tem
 * (ex.: "Chlorophyll" num não-Grass, caso relatado). Se a habilidade atual
 * não está no conjunto legal (slot1/HA da espécie + par da forma, quando
 * houver), volta pro slot1. HA legítima e formas especiais (Battle Bond do
 * Greninja, Zen Mode) são preservadas.
 */
const FORM_ABILITY_EXTRAS: Record<number, string[]> = {
  658: ['Battle Bond'],
  555: ['Zen Mode'],
};

export function normalizeInstanceAbility<T extends PokemonInstance>(pk: T): T {
  const sp = POKEMON_SPECIES.find((s) => s.id === pk.speciesId);
  if (!sp) return pk;
  const formMeta = pk.formId ? ALTERNATE_FORM_META[pk.formId] : undefined;
  const legal = new Set<string>();
  const add = (a?: string) => {
    if (a) legal.add(a.trim().toLowerCase());
  };
  add(sp.ability);
  add(sp.hiddenAbility);
  if (formMeta) {
    add(formMeta.ability);
    add(formMeta.hiddenAbility);
  }
  for (const extra of FORM_ABILITY_EXTRAS[pk.speciesId] || []) add(extra);
  const cur = (pk.ability || '').trim();
  if (!cur || legal.has(cur.toLowerCase())) return pk;
  const fallback = formMeta?.ability || sp.ability;
  return { ...pk, ability: fallback, isHiddenAbility: false };
}

function evoTarget(speciesId: number): PokemonSpecies | undefined {
  return POKEMON_SPECIES.find((s) => s.id === speciesId);
}

/**
 * Evolução canônica por TROCA (trade). 
 * 'trade' = só por troca; 'trade_item' = por troca segurando `item`.
 * Retorna o Pokémon evoluído ou null se não puder.
 */
export function applyTradeEvolution(pk: PokemonInstance): PokemonInstance | null {
  const sp = POKEMON_SPECIES.find((s) => s.id === pk.speciesId);
  const evo = sp?.evolvesTo;
  if (!evo) return null;
  const method = evo.method ?? 'level';
  if (method !== 'trade' && method !== 'trade_item') return null;
  if (method === 'trade_item') {
    const held = (pk.heldItem || '').toLowerCase();
    const need = (evo.item || '').toLowerCase();
    // item canônico segurado (ex.: Metal Coat, Dragon Scale, Protector, Reaper Cloth)
    if (!need || !held.includes(need.split(' ')[0].toLowerCase())) return null;
  }
  const target = evoTarget(evo.speciesId);
  if (!target) return null;
  return evolvePokemonInstance(pk, target);
}

/**
 * Evolução canônica por AMIZADE/felicidade (friendship, Gen 7; padrão 220+).
 */
export function applyFriendshipEvolution(pk: PokemonInstance): PokemonInstance | null {
  const sp = POKEMON_SPECIES.find((s) => s.id === pk.speciesId);
  const evo = sp?.evolvesTo;
  if (!evo || (evo.method ?? 'level') !== 'friendship') return null;
  if ((pk.friendship ?? 0) < 220) return null;
  const target = evoTarget(evo.speciesId);
  if (!target) return null;
  return evolvePokemonInstance(pk, target);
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
  opts?: { isTrainerOrGym?: boolean; isHorde?: boolean; hasLuckyEgg?: boolean; participantUids?: string[] }
): {
  nextParty: PokemonInstance[];
  notifications: string[];
  evolvedIds: number[];
  leveledCount: number;
  totalExp: number;
  pendingEvolutions: PendingEvolution[];
  pendingMoveLearns: PendingMoveLearn[];
} {
  const en = getGameSettings().uiLanguage === 'en';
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
  const pendingEvolutions: PendingEvolution[] = [];
  const pendingMoveLearns: PendingMoveLearn[] = [];
  let leveledCount = 0;

  const nextParty = party.map((pk, idx) => {
    if (idx > 0 && pk.stats.hp <= 0) return pk;

    const shareExp = idx === 0 ? totalExp : Math.max(12, Math.floor(totalExp * 0.5));
    let nextExp = pk.exp + shareExp;
    let nextLv = pk.level;
    let nextExpCap = pk.expToNext > 0 ? pk.expToNext : expForNextLevel(pk.level);
    let current = { ...pk };
    const sp = POKEMON_SPECIES.find((s) => s.id === pk.speciesId) || POKEMON_SPECIES[0];

    while (nextExp >= nextExpCap && nextLv < 100) {
      nextExp -= nextExpCap;
      nextLv += 1;
      nextExpCap = expForNextLevel(nextLv);
      leveledCount += 1;

      current = {
        ...current,
        level: nextLv,
        moves: learnMovesUpToLevel(current.moves, sp, nextLv, current.name, notifications, nextLv, pendingMoveLearns, current.uid),
      };
    }

    if (nextLv >= 100) {
      nextLv = 100;
      nextExp = 0;
      nextExpCap = expForNextLevel(100);
    }

    // Evolução canônica: não auto-evolui; enfileira para o jogador confirmar/cancelar.
    // Só por NÍVEL evolui automaticamente; trade/friendship/stone/item/known_move/party/time têm método próprio.
    const evoMethod = sp.evolvesTo?.method ?? 'level';
    if (sp.evolvesTo && evoMethod === 'level' && nextLv >= sp.evolvesTo.level && normalizeHeldItemId(current.heldItem) !== 'everstone') {
      const evo = POKEMON_SPECIES.find((s) => s.id === sp.evolvesTo!.speciesId);
      if (evo && !pendingEvolutions.some((p) => p.uid === current.uid)) {
        pendingEvolutions.push({
          uid: current.uid,
          fromSpeciesId: sp.id,
          toSpeciesId: evo.id,
          toName: evo.name,
          level: nextLv,
        });
        notifications.push(en ? `What? ${current.name} is evolving!` : `O que? ${current.name} está evoluindo!`);
      }
    }

    if (nextLv > pk.level) {
      notifications.push(en ? `${current.name} grew to Lv.${nextLv}!` : `${current.name} subiu para o Nv.${nextLv}!`);
    }

    const nextEvs = { ...current.evs };
    // EVs só para quem participou da batalha (ou o líder, quando não há rastreio).
    const earnsEvs = opts?.participantUids?.length
      ? opts.participantUids.includes(current.uid)
      : idx === 0;
    if (earnsEvs) {
      // Itens de EV segurados (Gen 7): Macho Brace dobra o rendimento do alvo;
      // Power Item concede +8 EVs fixos do seu atributo por vencido.
      const heldFx = getEvHeldItemEffect(current.heldItem);
      let totalEv = Object.values(nextEvs).reduce((a, b) => a + b, 0);
      const applyEvs = (k: keyof StatBlock, amount: number) => {
        if (amount <= 0 || totalEv >= 510 || nextEvs[k] >= 252) return;
        const inc = Math.min(amount, 252 - nextEvs[k], 510 - totalEv);
        nextEvs[k] += inc;
        totalEv += inc;
      };
      (Object.keys(gainedEvs) as (keyof StatBlock)[]).forEach((k) => {
        applyEvs(k, (gainedEvs[k] || 0) * (heldFx.macho ? 2 : 1));
      });
      if (heldFx.powerStat) applyEvs(heldFx.powerStat, 8);
    }

    const nextStats = calculateStats(sp, nextLv, current.ivs, nextEvs, current.nature);
    const levelHpDelta = nextLv > pk.level ? Math.max(2, nextStats.maxHp - (current.stats.maxHp || pk.stats.maxHp)) : 0;
    const nextHp = current.stats.hp > 0 ? Math.min(nextStats.maxHp, current.stats.hp + levelHpDelta) : 0;

    // Amizade/felicidade canônica acumula em batalha (Gen 7); base 70, cap 255.
    const nextFriendship = Math.max(0, Math.min(255, (current.friendship ?? 70) + (nextLv > pk.level ? 1 : 0)));
    // Evolução por AMIZADE canônica: enfileira quando atinge o limiar (não auto-evolui; jogador confirma).
    const friendEvoMethod = sp.evolvesTo?.method ?? 'level';
    if (sp.evolvesTo && friendEvoMethod === 'friendship' && nextFriendship >= 220 && normalizeHeldItemId(current.heldItem) !== 'everstone') {
      const evo = POKEMON_SPECIES.find((s) => s.id === sp.evolvesTo!.speciesId);
      if (evo && !pendingEvolutions.some((p) => p.uid === current.uid)) {
        pendingEvolutions.push({ uid: current.uid, fromSpeciesId: sp.id, toSpeciesId: evo.id, toName: evo.name, level: nextLv });
        notifications.push(en ? `What? ${current.name} is evolving!` : `O que? ${current.name} está evoluindo!`);
      }
    }
    return {
      ...current,
      level: nextLv,
      exp: nextExp,
      expToNext: nextExpCap,
      evs: nextEvs,
      stats: { ...nextStats, hp: nextHp },
      friendship: nextFriendship,
    };
  });

  return { nextParty, notifications, evolvedIds, leveledCount, totalExp, pendingEvolutions, pendingMoveLearns };
}

export function levelUpWithCandy(pk: PokemonInstance): {
  pokemon: PokemonInstance;
  notifications: string[];
  evolvedIds: number[];
  pendingEvolutions: PendingEvolution[];
  pendingMoveLearns: PendingMoveLearn[];
} {
  const en = getGameSettings().uiLanguage === 'en';
  const notifications: string[] = [];
  const evolvedIds: number[] = [];
  const pendingEvolutions: PendingEvolution[] = [];
  const pendingMoveLearns: PendingMoveLearn[] = [];
  const sp = POKEMON_SPECIES.find((s) => s.id === pk.speciesId) || POKEMON_SPECIES[0];
  const nextLv = Math.min(100, pk.level + 1);
  const current: PokemonInstance = {
    ...pk,
    level: nextLv,
    exp: 0,
    expToNext: expForNextLevel(nextLv),
    moves: learnMovesUpToLevel(pk.moves, sp, nextLv, pk.name, notifications, nextLv, pendingMoveLearns, pk.uid),
  };

  if (sp.evolvesTo && (sp.evolvesTo.method ?? 'level') === 'level' && nextLv >= sp.evolvesTo.level && normalizeHeldItemId(current.heldItem) !== 'everstone') {
    const evo = POKEMON_SPECIES.find((s) => s.id === sp.evolvesTo!.speciesId);
    if (evo) {
      pendingEvolutions.push({ uid: current.uid, fromSpeciesId: sp.id, toSpeciesId: evo.id, toName: evo.name, level: nextLv });
      notifications.push(en ? `What? ${current.name} is evolving!` : `O que? ${current.name} está evoluindo!`);
    }
  } else {
    notifications.push(en ? `${current.name} grew to Lv.${nextLv}!` : `${current.name} subiu para o Nv.${nextLv}!`);
  }

  const nextStats = calculateStats(sp, nextLv, current.ivs, current.evs, current.nature);
  const nextHp = current.stats.hp > 0 ? Math.min(nextStats.maxHp, nextStats.maxHp) : 0;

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
    pendingEvolutions,
    pendingMoveLearns,
  };
}

export function resolvePendingEvolution(pk: PokemonInstance, toSpeciesId: number): PokemonInstance {
  if (normalizeHeldItemId(pk.heldItem) === 'everstone') return pk;
  const evo = POKEMON_SPECIES.find((s) => s.id === toSpeciesId);
  if (!evo) return pk;
  return evolvePokemonInstance(pk, evo);
}