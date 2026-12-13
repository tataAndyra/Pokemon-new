import type { ElementType, PokemonInstance, StatBlock } from '../types/game.ts';
import { POKEMON_SPECIES } from '../data/pokemonData.ts';
import { calculateStats, expForNextLevel } from '../data/typeChart.ts';
import { evolvePokemonInstance } from './progression.ts';

export interface BerryEffectMeta {
  id: string;
  name: string;
  color: string;
  healHp?: number;
  healPct?: number;
  cureStatus?: PokemonInstance['status'] | 'all' | 'confusion';
  restorePp?: number;
  evStat?: keyof StatBlock;
  evReduce?: number;
  expGain?: number;
  boostAtkStages?: number;
  resistType?: ElementType;
  rarityWeight: number;
}

export const ALL_BERRIES: BerryEffectMeta[] = [
  { id: 'oranberry', name: 'Oran Berry', color: '#38bdf8', healHp: 25, healPct: 0.25, rarityWeight: 22 },
  { id: 'sitrusberry', name: 'Sitrus Berry', color: '#facc15', healPct: 0.5, rarityWeight: 12 },
  { id: 'cheriberry', name: 'Cheri Berry', color: '#ef4444', cureStatus: 'paralyze', rarityWeight: 14 },
  { id: 'chestoberry', name: 'Chesto Berry', color: '#6366f1', cureStatus: 'sleep', rarityWeight: 14 },
  { id: 'pechaberry', name: 'Pecha Berry', color: '#f472b6', cureStatus: 'poison', rarityWeight: 14 },
  { id: 'rawstberry', name: 'Rawst Berry', color: '#22c55e', cureStatus: 'burn', rarityWeight: 14 },
  { id: 'aspearberry', name: 'Aspear Berry', color: '#67e8f9', cureStatus: 'freeze', rarityWeight: 12 },
  { id: 'lumberry', name: 'Lum Berry', color: '#4ade80', cureStatus: 'all', rarityWeight: 8 },
  { id: 'persimberry', name: 'Persim Berry', color: '#f9a8d4', cureStatus: 'confusion', rarityWeight: 12 },
  { id: 'leppaberry', name: 'Leppa Berry', color: '#f87171', restorePp: 10, rarityWeight: 9 },
  { id: 'pomegberry', name: 'Pomeg Berry', color: '#fb7185', evStat: 'hp', evReduce: 10, rarityWeight: 7 },
  { id: 'kelpsyberry', name: 'Kelpsy Berry', color: '#60a5fa', evStat: 'atk', evReduce: 10, rarityWeight: 7 },
  { id: 'qualotberry', name: 'Qualot Berry', color: '#fbbf24', evStat: 'def', evReduce: 10, rarityWeight: 7 },
  { id: 'hondewberry', name: 'Hondew Berry', color: '#34d399', evStat: 'spa', evReduce: 10, rarityWeight: 7 },
  { id: 'grepaberry', name: 'Grepa Berry', color: '#fde047', evStat: 'spd', evReduce: 10, rarityWeight: 7 },
  { id: 'tamatoberry', name: 'Tamato Berry', color: '#f97316', evStat: 'spe', evReduce: 10, rarityWeight: 7 },
  { id: 'occaberry', name: 'Occa Berry', color: '#ea580c', resistType: 'Fire', rarityWeight: 5 },
  { id: 'passhoberry', name: 'Passho Berry', color: '#0ea5e9', resistType: 'Water', rarityWeight: 5 },
  { id: 'rindoberry', name: 'Rindo Berry', color: '#16a34a', resistType: 'Grass', rarityWeight: 5 },
  { id: 'wacanberry', name: 'Wacan Berry', color: '#eab308', resistType: 'Electric', rarityWeight: 5 },
  { id: 'yacheberry', name: 'Yache Berry', color: '#22d3ee', resistType: 'Ice', rarityWeight: 5 },
  { id: 'habanberry', name: 'Haban Berry', color: '#8b5cf6', resistType: 'Dragon', rarityWeight: 5 },
  { id: 'chopleberry', name: 'Chople Berry', color: '#b91c1c', resistType: 'Fighting', rarityWeight: 5 },
  { id: 'kebiaberry', name: 'Kebia Berry', color: '#65a30d', resistType: 'Poison', rarityWeight: 5 },
  { id: 'shucaberry', name: 'Shuca Berry', color: '#a16207', resistType: 'Ground', rarityWeight: 5 },
  { id: 'cobaberry', name: 'Coba Berry', color: '#38bdf8', resistType: 'Flying', rarityWeight: 5 },
  { id: 'payapaberry', name: 'Payapa Berry', color: '#7c3aed', resistType: 'Psychic', rarityWeight: 5 },
  { id: 'tangaberry', name: 'Tanga Berry', color: '#84cc16', resistType: 'Bug', rarityWeight: 5 },
  { id: 'chartiberry', name: 'Charti Berry', color: '#f59e0b', resistType: 'Rock', rarityWeight: 5 },
  { id: 'kasibberry', name: 'Kasib Berry', color: '#312e81', resistType: 'Ghost', rarityWeight: 5 },
  { id: 'colburberry', name: 'Colbur Berry', color: '#334155', resistType: 'Dark', rarityWeight: 5 },
  { id: 'babiriberry', name: 'Babiri Berry', color: '#94a3b8', resistType: 'Steel', rarityWeight: 5 },
  { id: 'roseliberry', name: 'Roseli Berry', color: '#f472b6', resistType: 'Fairy', rarityWeight: 5 },
  { id: 'chilanberry', name: 'Chilan Berry', color: '#e2e8f0', resistType: 'Normal', rarityWeight: 5 },
  { id: 'starfberry', name: 'Starf Berry', color: '#f59e0b', boostAtkStages: 2, expGain: 320, rarityWeight: 2.5 },
  { id: 'enigmaberry', name: 'Enigma Berry', color: '#c084fc', healPct: 1.0, cureStatus: 'all', expGain: 550, rarityWeight: 1.5 },
  { id: 'figyberry', name: 'Figy Berry', color: '#059669', healPct: 0.25, rarityWeight: 8 },
  { id: 'iappaberry', name: 'Iappa Berry', color: '#eab308', healPct: 0.25, rarityWeight: 8 },
  { id: 'aguavberry', name: 'Aguav Berry', color: '#22d3ee', healPct: 0.25, rarityWeight: 8 },
  { id: 'wikiberry', name: 'Wiki Berry', color: '#3b82f6', healPct: 0.25, rarityWeight: 8 },
  { id: 'magoberry', name: 'Mago Berry', color: '#f472b6', healPct: 0.25, rarityWeight: 8 },
  { id: 'liechiberry', name: 'Liechi Berry', color: '#ef4444', boostAtkStages: 1, rarityWeight: 5 },
  { id: 'ganlonberry', name: 'Ganlon Berry', color: '#a16207', rarityWeight: 5 },
  { id: 'salacberry', name: 'Salac Berry', color: '#84cc16', rarityWeight: 5 },
  { id: 'petayaberry', name: 'Petaya Berry', color: '#7c3aed', rarityWeight: 5 },
  { id: 'apicotberry', name: 'Apicot Berry', color: '#10b981', rarityWeight: 5 },
  { id: 'keeberry', name: 'Kee Berry', color: '#dc2626', rarityWeight: 6 },
  { id: 'marangaberry', name: 'Maranga Berry', color: '#f97316', rarityWeight: 6 },
  { id: 'rowapberry', name: 'Rowap Berry', color: '#9333ea', rarityWeight: 6 },
  { id: 'custapberry', name: 'Custap Berry', color: '#7c2d12', rarityWeight: 6 },
];

export const BERRY_MAP: Record<string, BerryEffectMeta> = Object.fromEntries(
  ALL_BERRIES.map((b) => [b.id, b])
);

export function rollHarvestBerries(count = 2): BerryEffectMeta[] {
  const total = ALL_BERRIES.reduce((s, b) => s + b.rarityWeight, 0);
  const picked: BerryEffectMeta[] = [];
  for (let i = 0; i < count; i++) {
    let r = Math.random() * total;
    for (const b of ALL_BERRIES) {
      r -= b.rarityWeight;
      if (r <= 0) {
        picked.push(b);
        break;
      }
    }
  }
  return picked;
}

export function applyBerryOutOfBattle(
  pk: PokemonInstance,
  berryId: string
): {
  changed: boolean;
  pokemon: PokemonInstance;
  message: string;
  evolvedIds: number[];
} {
  const meta = BERRY_MAP[berryId];
  if (!meta) {
    return { changed: false, pokemon: pk, message: 'Berry desconhecida.', evolvedIds: [] };
  }

  let sp = POKEMON_SPECIES.find((s) => s.id === pk.speciesId) || POKEMON_SPECIES[0];
  let current = { ...pk, stats: { ...pk.stats }, evs: { ...pk.evs }, moves: pk.moves.map((m) => ({ ...m })) };
  let didChange = false;
  const parts: string[] = [];
  const evolvedIds: number[] = [];

  if ((meta.healHp || meta.healPct) && current.stats.hp < current.stats.maxHp && current.stats.hp > 0) {
    const healAmt = Math.max(meta.healHp || 0, Math.floor(current.stats.maxHp * (meta.healPct || 0)));
    const nextHp = Math.min(current.stats.maxHp, current.stats.hp + healAmt);
    if (nextHp > current.stats.hp) {
      parts.push(`+${nextHp - current.stats.hp} HP`);
      current.stats.hp = nextHp;
      didChange = true;
    }
  }

  if (meta.cureStatus && current.status !== 'none') {
    if (meta.cureStatus === 'all' || meta.cureStatus === current.status || (meta.cureStatus === 'poison' && current.status === 'toxic')) {
      current.status = 'none';
      parts.push('status curado');
      didChange = true;
    }
  }

  if (meta.restorePp) {
    let restoredAny = false;
    current.moves = current.moves.map((m) => {
      if (m.pp < m.maxPp) {
        restoredAny = true;
        return { ...m, pp: Math.min(m.maxPp, m.pp + meta.restorePp!) };
      }
      return m;
    });
    if (restoredAny) {
      parts.push(`+${meta.restorePp} PP`);
      didChange = true;
    }
  }

  if (meta.evStat && meta.evReduce) {
    // Canon (Gen 5+): berries Pomeg/Kelpsy/Qualot/Hondew/Grepa/Tamato REDUZEM
    // 10 EVs do atributo (mínimo 0) — não concedem EVs.
    const stat = meta.evStat;
    if (current.evs[stat] > 0) {
      const dec = Math.min(meta.evReduce, current.evs[stat]);
      current.evs[stat] -= dec;
      const recalculated = calculateStats(sp, current.level, current.ivs, current.evs, current.nature);
      current.stats = { ...recalculated, hp: Math.min(recalculated.maxHp, current.stats.hp) };
      parts.push(`-${dec} EV ${stat.toUpperCase()}`);
      didChange = true;
    }
  }

  if (meta.expGain && current.level < 100) {
    let nextExp = current.exp + meta.expGain;
    let nextLv = current.level;
    let nextCap = current.expToNext > 0 ? current.expToNext : expForNextLevel(nextLv);
    while (nextExp >= nextCap && nextLv < 100) {
      nextExp -= nextCap;
      nextLv += 1;
      nextCap = expForNextLevel(nextLv);
      while (sp.evolvesTo && (sp.evolvesTo.method ?? 'level') === 'level' && nextLv >= sp.evolvesTo.level && current.heldItem !== 'everstone') {
        const evo = POKEMON_SPECIES.find((s) => s.id === sp.evolvesTo!.speciesId);
        if (!evo) break;
        evolvedIds.push(evo.id);
        current = evolvePokemonInstance({ ...current, level: nextLv }, evo);
        sp = evo;
      }
    }
    const nextStats = calculateStats(sp, nextLv, current.ivs, current.evs, current.nature);
    current = {
      ...current,
      level: nextLv,
      exp: nextLv >= 100 ? 0 : nextExp,
      expToNext: nextCap,
      stats: { ...nextStats, hp: current.stats.hp > 0 ? Math.min(nextStats.maxHp, current.stats.hp + 6) : 0 },
    };
    parts.push(`+${meta.expGain} EXP`);
    didChange = true;
  }

  if (!didChange) {
    return {
      changed: false,
      pokemon: pk,
      message: `${pk.name} não precisa dos efeitos de ${meta.name} agora.`,
      evolvedIds: [],
    };
  }

  return {
    changed: true,
    pokemon: current,
    message: `🍓 ${pk.name} comeu ${meta.name} (${parts.join(', ')})!`,
    evolvedIds,
  };
}
