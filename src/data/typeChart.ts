import type { ElementType, PokemonSpecies, PokemonInstance, StatBlock } from '../types/game.ts';
import { getMovesForLevel } from '../utils/learnsets.ts';
import { MEGA_STONE_IDS, MEGA_STONES_FOR_SPECIES } from './megaStones.ts';

export const TYPE_COLORS: Record<ElementType, string> = {
  Normal: '#94a3b8',
  Fire: '#ef4444',
  Water: '#3b82f6',
  Grass: '#22c55e',
  Electric: '#eab308',
  Ice: '#38bdf8',
  Fighting: '#b91c1c',
  Poison: '#a855f7',
  Ground: '#ca8a04',
  Flying: '#818cf8',
  Psychic: '#ec4899',
  Bug: '#84cc16',
  Rock: '#a16207',
  Ghost: '#6366f1',
  Dragon: '#4f46e5',
  Dark: '#475569',
  Steel: '#64748b',
  Fairy: '#f472b6',
};

const CHART: Partial<Record<ElementType, Partial<Record<ElementType, number>>>> = {
  Normal: { Rock: 0.5, Ghost: 0, Steel: 0.5 },
  Fire: { Fire: 0.5, Water: 0.5, Grass: 2, Ice: 2, Bug: 2, Rock: 0.5, Dragon: 0.5, Steel: 2 },
  Water: { Fire: 2, Water: 0.5, Grass: 0.5, Ground: 2, Rock: 2, Dragon: 0.5 },
  Grass: { Fire: 0.5, Water: 2, Grass: 0.5, Poison: 0.5, Ground: 2, Flying: 0.5, Bug: 0.5, Rock: 2, Dragon: 0.5, Steel: 0.5 },
  Electric: { Water: 2, Grass: 0.5, Electric: 0.5, Ground: 0, Flying: 2, Dragon: 0.5 },
  Ice: { Fire: 0.5, Water: 0.5, Grass: 2, Ice: 0.5, Ground: 2, Flying: 2, Dragon: 2, Steel: 0.5 },
  Fighting: { Normal: 2, Ice: 2, Poison: 0.5, Flying: 0.5, Psychic: 0.5, Bug: 0.5, Rock: 2, Ghost: 0, Dark: 2, Steel: 2, Fairy: 0.5 },
  Poison: { Grass: 2, Poison: 0.5, Ground: 0.5, Rock: 0.5, Ghost: 0.5, Steel: 0, Fairy: 2 },
  Ground: { Fire: 2, Grass: 0.5, Electric: 2, Poison: 2, Flying: 0, Bug: 0.5, Rock: 2, Steel: 2 },
  Flying: { Grass: 2, Electric: 0.5, Fighting: 2, Bug: 2, Rock: 0.5, Steel: 0.5 },
  Psychic: { Fighting: 2, Poison: 2, Psychic: 0.5, Dark: 0, Steel: 0.5 },
  Bug: { Fire: 0.5, Grass: 2, Fighting: 0.5, Poison: 0.5, Flying: 0.5, Psychic: 2, Ghost: 0.5, Dark: 2, Steel: 0.5, Fairy: 0.5 },
  Rock: { Fire: 2, Ice: 2, Fighting: 0.5, Ground: 0.5, Flying: 2, Bug: 2, Steel: 0.5 },
  Ghost: { Normal: 0, Psychic: 2, Ghost: 2, Dark: 0.5 },
  Dragon: { Dragon: 2, Steel: 0.5, Fairy: 0 },
  Dark: { Fighting: 0.5, Psychic: 2, Ghost: 2, Dark: 0.5, Fairy: 0.5 },
  Steel: { Fire: 0.5, Water: 0.5, Electric: 0.5, Ice: 2, Rock: 2, Steel: 0.5, Fairy: 2 },
  Fairy: { Fire: 0.5, Fighting: 2, Poison: 0.5, Dragon: 2, Dark: 2, Steel: 0.5 },
};

export function getTypeEffectiveness(moveType: ElementType, defenderTypes: [ElementType, ElementType?]): number {
  let mult = 1;
  const row = CHART[moveType];
  if (!row) return 1;
  for (const defType of defenderTypes) {
    if (defType && row[defType] !== undefined) {
      mult *= row[defType]!;
    }
  }
  return mult;
}

export const NATURES: Record<string, { up?: keyof StatBlock; down?: keyof StatBlock; label: string }> = {
  Hardy: { label: 'Hardy (Neutro)' },
  Docile: { label: 'Docile (Neutro)' },
  Serious: { label: 'Serious (Neutro)' },
  Bashful: { label: 'Bashful (Neutro)' },
  Quirky: { label: 'Quirky (Neutro)' },
  Lonely: { up: 'atk', down: 'def', label: 'Lonely (+Atk -Def)' },
  Brave: { up: 'atk', down: 'spe', label: 'Brave (+Atk -Spe)' },
  Adamant: { up: 'atk', down: 'spa', label: 'Adamant (+Atk -SpA)' },
  Naughty: { up: 'atk', down: 'spd', label: 'Naughty (+Atk -SpD)' },
  Bold: { up: 'def', down: 'atk', label: 'Bold (+Def -Atk)' },
  Relaxed: { up: 'def', down: 'spe', label: 'Relaxed (+Def -Spe)' },
  Impish: { up: 'def', down: 'spa', label: 'Impish (+Def -SpA)' },
  Lax: { up: 'def', down: 'spd', label: 'Lax (+Def -SpD)' },
  Timid: { up: 'spe', down: 'atk', label: 'Timid (+Spe -Atk)' },
  Hasty: { up: 'spe', down: 'def', label: 'Hasty (+Spe -Def)' },
  Jolly: { up: 'spe', down: 'spa', label: 'Jolly (+Spe -SpA)' },
  Naive: { up: 'spe', down: 'spd', label: 'Naive (+Spe -SpD)' },
  Modest: { up: 'spa', down: 'atk', label: 'Modest (+SpA -Atk)' },
  Mild: { up: 'spa', down: 'def', label: 'Mild (+SpA -Def)' },
  Quiet: { up: 'spa', down: 'spe', label: 'Quiet (+SpA -Spe)' },
  Rash: { up: 'spa', down: 'spd', label: 'Rash (+SpA -SpD)' },
  Calm: { up: 'spd', down: 'atk', label: 'Calm (+SpD -Atk)' },
  Gentle: { up: 'spd', down: 'def', label: 'Gentle (+SpD -Def)' },
  Sassy: { up: 'spd', down: 'spe', label: 'Sassy (+SpD -Spe)' },
  Careful: { up: 'spd', down: 'spa', label: 'Careful (+SpD -SpA)' },
};

export const NATURE_LIST = Object.keys(NATURES);

export function isMegaStoneItem(item?: string): boolean {
  if (!item) return false;
  const key = item.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!key) return false;
  if (key === 'redorb' || key === 'blueorb') return true;
  if (key === 'eviolite' || key === 'whiteherb' || key === 'weaknesspolicy') return false;
  // Mega Stones específicas (34 pedras — uma por espécie)
  if (MEGA_STONE_IDS.has(key)) return true;
  // Fallback: heurística para nomes canônicos (charizarditex, venusaurite, etc.)
  return key.endsWith('ite') || key.endsWith('itex') || key.endsWith('itey');
}

export function canPokemonMegaEvolve(
  speciesId: number,
  heldItem?: string,
  moves?: { id: string }[],
  megaAvailable?: boolean
): boolean {
  if (!megaAvailable) return false;
  const cleanItem = (heldItem || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (cleanItem === 'redorb' || cleanItem === 'blueorb') return false;
  // Rayquaza mega evolui com Dragon Ascent (sem pedra)
  if (speciesId === 384 && (moves || []).some((m) => m.id === 'dragonascent')) return true;
  // Pedras específicas desta espécie?
  const validStones = MEGA_STONES_FOR_SPECIES[speciesId];
  if (validStones) {
    return validStones.includes(cleanItem);
  }
  // Fallback: qualquer mega stone (para compatibilidade com saves antigos)
  return isMegaStoneItem(heldItem);
}

export function isZCrystalItem(item?: string): boolean {
  if (!item) return false;
  const key = item.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!key) return false;
  if (key === 'zcrystal') return true;
  return key.endsWith('iumz');
}

export interface AlternateFormMeta {
  formId: number;
  baseSpeciesId: number;
  name: string;
  types: [ElementType, ElementType?];
  baseStats: StatBlock;
  ability: string;
  hiddenAbility: string;
}

export const ALTERNATE_FORM_META: Record<number, AlternateFormMeta> = {
  10019: {
    formId: 10019,
    baseSpeciesId: 641,
    name: 'Tornadus-Therian',
    types: ['Flying'],
    baseStats: { hp: 79, atk: 100, def: 80, spa: 110, spd: 90, spe: 121 },
    ability: 'Regenerator',
    hiddenAbility: 'Regenerator',
  },
  10020: {
    formId: 10020,
    baseSpeciesId: 642,
    name: 'Thundurus-Therian',
    types: ['Electric', 'Flying'],
    baseStats: { hp: 79, atk: 105, def: 70, spa: 145, spd: 80, spe: 101 },
    ability: 'Volt Absorb',
    hiddenAbility: 'Volt Absorb',
  },
  10021: {
    formId: 10021,
    baseSpeciesId: 645,
    name: 'Landorus-Therian',
    types: ['Ground', 'Flying'],
    baseStats: { hp: 89, atk: 145, def: 90, spa: 105, spd: 80, spe: 91 },
    ability: 'Intimidate',
    hiddenAbility: 'Intimidate',
  },
};

export function calculateStats(
  species: PokemonSpecies,
  level: number,
  ivs: StatBlock,
  evs: StatBlock,
  nature: string,
  megaBoost?: Partial<StatBlock>,
  formId?: number
): StatBlock & { maxHp: number } {
  const nat = NATURES[nature] || NATURES.Hardy;
  const effectiveStats = (formId && ALTERNATE_FORM_META[formId]?.baseStats) || species.baseStats;

  const calcStat = (key: keyof StatBlock, base: number, iv: number, ev: number): number => {
    const effectiveBase = base + (megaBoost?.[key] || 0);
    if (key === 'hp') {
      return Math.floor(((2 * effectiveBase + iv + Math.floor(ev / 4)) * level) / 100) + level + 10;
    }
    let val = Math.floor(((2 * effectiveBase + iv + Math.floor(ev / 4)) * level) / 100) + 5;
    if (nat.up === key) val = Math.floor(val * 1.1);
    if (nat.down === key) val = Math.floor(val * 0.9);
    return val;
  };

  const maxHp = calcStat('hp', effectiveStats.hp, ivs.hp, evs.hp);
  return {
    hp: maxHp,
    maxHp,
    atk: calcStat('atk', effectiveStats.atk, ivs.atk, evs.atk),
    def: calcStat('def', effectiveStats.def, ivs.def, evs.def),
    spa: calcStat('spa', effectiveStats.spa, ivs.spa, evs.spa),
    spd: calcStat('spd', effectiveStats.spd, ivs.spd, evs.spd),
    spe: calcStat('spe', effectiveStats.spe, ivs.spe, evs.spe),
  };
}

export function expForNextLevel(level: number): number {
  const lv = Math.max(1, Math.min(100, Math.round(level)));
  return Math.max(40, Math.floor(lv * lv * 7 + lv * 18));
}

export function createPokemonInstance(
  species: PokemonSpecies,
  level: number,
  options?: {
    shiny?: boolean;
    hiddenAbility?: boolean;
    perfectIvs?: boolean;
    ot?: string;
    nature?: string;
    formId?: number;
  }
): PokemonInstance {
  const randIv = () => (options?.perfectIvs ? 31 : Math.floor(Math.random() * 32));
  const ivs: StatBlock = {
    hp: randIv(),
    atk: randIv(),
    def: randIv(),
    spa: randIv(),
    spd: randIv(),
    spe: randIv(),
  };
  const evs: StatBlock = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
  const nature = options?.nature || NATURE_LIST[Math.floor(Math.random() * NATURE_LIST.length)];
  const formMeta = options?.formId ? ALTERNATE_FORM_META[options.formId] : undefined;
  const formId = formMeta ? formMeta.formId : options?.formId;
  const stats = calculateStats(species, level, ivs, evs, nature, undefined, formId);
  const isHA = Boolean(options?.hiddenAbility);
  const sprite = formId
    ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${formId}.png`
    : species.sprite;

  return {
    uid: `pkmn-${species.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    speciesId: species.id,
    ...(formId ? { formId } : {}),
    name: formMeta ? formMeta.name : species.name,
    level,
    exp: 0,
    expToNext: expForNextLevel(level),
    types: formMeta ? [...formMeta.types] : [...species.types],
    stats,
    ivs,
    evs,
    nature,
    ability: formMeta ? (isHA ? formMeta.hiddenAbility : formMeta.ability) : isHA ? species.hiddenAbility : species.ability,
    isHiddenAbility: isHA,
    shiny: Boolean(options?.shiny),
    sprite,
    moves: getMovesForLevel(species, level),
    status: 'none',
    ot: options?.ot || 'Wild',
    friendship: 70, // base canônico
  };
}

/** Ovo que choca ao andar com ele na equipe (sistema de passos, como no original). */
export function createEggInstance(
  species: PokemonSpecies,
  stepsTotal: number,
  displayName: string
): PokemonInstance {
  const base = createPokemonInstance(species, 1, { ot: 'Ovo' });
  return {
    ...base,
    name: displayName,
    moves: [],
    isEgg: true,
    eggHatchSpeciesId: species.id,
    eggStepsTotal: stepsTotal,
    eggStepsRemaining: stepsTotal,
  };
}
