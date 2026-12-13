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
  // Rayquaza mega evolui com Dragon Ascent (sem pedra) — cânone SM
  if (speciesId === 384) return (moves || []).some((m) => m.id === 'dragonascent');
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
  10086: {
    formId: 10086,
    baseSpeciesId: 720,
    name: 'Hoopa-Unbound',
    types: ['Psychic', 'Dark'],
    baseStats: { hp: 80, atk: 160, def: 60, spa: 170, spd: 130, spe: 80 },
    ability: 'Magician',
    hiddenAbility: 'Magician',
  },
  10008: {
    formId: 10008,
    baseSpeciesId: 479,
    name: 'Rotom-Heat',
    types: ['Electric', 'Fire'],
    baseStats: { hp: 50, atk: 65, def: 107, spa: 105, spd: 107, spe: 86 },
    ability: 'Levitate',
    hiddenAbility: 'Levitate',
  },
  10009: {
    formId: 10009,
    baseSpeciesId: 479,
    name: 'Rotom-Wash',
    types: ['Electric', 'Water'],
    baseStats: { hp: 50, atk: 65, def: 107, spa: 105, spd: 107, spe: 86 },
    ability: 'Levitate',
    hiddenAbility: 'Levitate',
  },
  10010: {
    formId: 10010,
    baseSpeciesId: 479,
    name: 'Rotom-Frost',
    types: ['Electric', 'Ice'],
    baseStats: { hp: 50, atk: 65, def: 107, spa: 105, spd: 107, spe: 86 },
    ability: 'Levitate',
    hiddenAbility: 'Levitate',
  },
  10011: {
    formId: 10011,
    baseSpeciesId: 479,
    name: 'Rotom-Fan',
    types: ['Electric', 'Flying'],
    baseStats: { hp: 50, atk: 65, def: 107, spa: 105, spd: 107, spe: 86 },
    ability: 'Levitate',
    hiddenAbility: 'Levitate',
  },
  10012: {
    formId: 10012,
    baseSpeciesId: 479,
    name: 'Rotom-Mow',
    types: ['Electric', 'Grass'],
    baseStats: { hp: 50, atk: 65, def: 107, spa: 105, spd: 107, spe: 86 },
    ability: 'Levitate',
    hiddenAbility: 'Levitate',
  },
  10007: {
    formId: 10007,
    baseSpeciesId: 487,
    name: 'Giratina-Origin',
    types: ['Ghost', 'Dragon'],
    baseStats: { hp: 150, atk: 120, def: 100, spa: 120, spd: 100, spe: 90 },
    ability: 'Levitate',
    hiddenAbility: 'Levitate',
  },
  10006: {
    formId: 10006,
    baseSpeciesId: 492,
    name: 'Shaymin-Sky',
    types: ['Grass', 'Flying'],
    baseStats: { hp: 100, atk: 103, def: 75, spa: 120, spd: 75, spe: 127 },
    ability: 'Serene Grace',
    hiddenAbility: 'Serene Grace',
  },
  10001: {
    formId: 10001,
    baseSpeciesId: 386,
    name: 'Deoxys-Attack',
    types: ['Psychic'],
    baseStats: { hp: 50, atk: 180, def: 20, spa: 180, spd: 20, spe: 150 },
    ability: 'Pressure',
    hiddenAbility: 'Pressure',
  },
  10002: {
    formId: 10002,
    baseSpeciesId: 386,
    name: 'Deoxys-Defense',
    types: ['Psychic'],
    baseStats: { hp: 50, atk: 70, def: 160, spa: 70, spd: 160, spe: 90 },
    ability: 'Pressure',
    hiddenAbility: 'Pressure',
  },
  10003: {
    formId: 10003,
    baseSpeciesId: 386,
    name: 'Deoxys-Speed',
    types: ['Psychic'],
    baseStats: { hp: 50, atk: 95, def: 90, spa: 95, spd: 90, spe: 180 },
    ability: 'Pressure',
    hiddenAbility: 'Pressure',
  },
  10024: {
    formId: 10024,
    baseSpeciesId: 647,
    name: 'Keldeo-Resolute',
    types: ['Water', 'Fighting'],
    baseStats: { hp: 91, atk: 72, def: 90, spa: 129, spd: 90, spe: 108 },
    ability: 'Justified',
    hiddenAbility: 'Justified',
  },
  10018: {
    formId: 10018,
    baseSpeciesId: 648,
    name: 'Meloetta-Pirouette',
    types: ['Normal', 'Fighting'],
    baseStats: { hp: 100, atk: 128, def: 90, spa: 77, spd: 77, spe: 128 },
    ability: 'Serene Grace',
    hiddenAbility: 'Serene Grace',
  },
  10017: {
    formId: 10017,
    baseSpeciesId: 555,
    name: 'Darmanitan-Zen',
    types: ['Fire', 'Psychic'],
    baseStats: { hp: 105, atk: 30, def: 105, spa: 140, spd: 105, spe: 55 },
    ability: 'Zen Mode',
    hiddenAbility: 'Zen Mode',
  },
  10126: {
    formId: 10126,
    baseSpeciesId: 745,
    name: 'Lycanroc-Midnight',
    types: ['Rock'],
    baseStats: { hp: 85, atk: 115, def: 75, spa: 55, spd: 75, spe: 82 },
    ability: 'Keen Eye',
    hiddenAbility: 'No Guard',
  },
  10152: {
    formId: 10152,
    baseSpeciesId: 745,
    name: 'Lycanroc-Dusk',
    types: ['Rock'],
    baseStats: { hp: 75, atk: 117, def: 65, spa: 55, spd: 65, spe: 110 },
    ability: 'Tough Claws',
    hiddenAbility: 'Tough Claws',
  },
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
  10123: {
    formId: 10123, baseSpeciesId: 741, name: 'Oricorio Pom-Pom', types: ['Electric', 'Flying'],
    baseStats: { hp: 75, atk: 70, def: 70, spa: 98, spd: 70, spe: 93 },
    ability: 'Dancer', hiddenAbility: 'Dancer',
  },
  10124: {
    formId: 10124, baseSpeciesId: 741, name: "Oricorio Pa'u", types: ['Psychic', 'Flying'],
    baseStats: { hp: 75, atk: 70, def: 70, spa: 98, spd: 70, spe: 93 },
    ability: 'Dancer', hiddenAbility: 'Dancer',
  },
  10125: {
    formId: 10125, baseSpeciesId: 741, name: 'Oricorio Sensu', types: ['Ghost', 'Flying'],
    baseStats: { hp: 75, atk: 70, def: 70, spa: 98, spd: 70, spe: 93 },
    ability: 'Dancer', hiddenAbility: 'Dancer',
  },
  10127: {
    formId: 10127, baseSpeciesId: 746, name: 'Wishiwashi-School', types: ['Water'],
    baseStats: { hp: 45, atk: 140, def: 130, spa: 140, spd: 135, spe: 30 },
    ability: 'Schooling', hiddenAbility: 'Schooling',
  },
  10181: {
    formId: 10181, baseSpeciesId: 718, name: 'Zygarde-10%', types: ['Dragon', 'Ground'],
    baseStats: { hp: 54, atk: 100, def: 71, spa: 61, spd: 85, spe: 115 },
    ability: 'Aura Break', hiddenAbility: 'Aura Break',
  },
  10120: {
    formId: 10120, baseSpeciesId: 718, name: 'Zygarde-Complete', types: ['Dragon', 'Ground'],
    baseStats: { hp: 216, atk: 100, def: 121, spa: 91, spd: 95, spe: 85 },
    ability: 'Power Construct', hiddenAbility: 'Power Construct',
  },
  10136: {
    formId: 10136, baseSpeciesId: 774, name: 'Minior-Core', types: ['Rock', 'Flying'],
    baseStats: { hp: 60, atk: 100, def: 60, spa: 100, spd: 60, spe: 120 },
    ability: 'Shields Down', hiddenAbility: 'Shields Down',
  },
  10004: {
    formId: 10004, baseSpeciesId: 413, name: 'Wormadam-Sandy', types: ['Bug', 'Ground'],
    baseStats: { hp: 60, atk: 79, def: 105, spa: 59, spd: 85, spe: 36 },
    ability: 'Anticipation', hiddenAbility: 'Overcoat',
  },
  10005: {
    formId: 10005, baseSpeciesId: 413, name: 'Wormadam-Trash', types: ['Bug', 'Steel'],
    baseStats: { hp: 60, atk: 69, def: 95, spa: 69, spd: 95, spe: 36 },
    ability: 'Anticipation', hiddenAbility: 'Overcoat',
  },
  10013: {
    formId: 10013, baseSpeciesId: 351, name: 'Castform-Sunny', types: ['Fire'],
    baseStats: { hp: 70, atk: 70, def: 70, spa: 70, spd: 70, spe: 70 },
    ability: 'Forecast', hiddenAbility: 'Forecast',
  },
  10014: {
    formId: 10014, baseSpeciesId: 351, name: 'Castform-Rainy', types: ['Water'],
    baseStats: { hp: 70, atk: 70, def: 70, spa: 70, spd: 70, spe: 70 },
    ability: 'Forecast', hiddenAbility: 'Forecast',
  },
  10015: {
    formId: 10015, baseSpeciesId: 351, name: 'Castform-Snowy', types: ['Ice'],
    baseStats: { hp: 70, atk: 70, def: 70, spa: 70, spd: 70, spe: 70 },
    ability: 'Forecast', hiddenAbility: 'Forecast',
  },
  10068: {
    formId: 10068, baseSpeciesId: 585, name: 'Deerling-Summer', types: ['Normal', 'Grass'],
    baseStats: { hp: 60, atk: 60, def: 50, spa: 40, spd: 50, spe: 75 },
    ability: 'Chlorophyll', hiddenAbility: 'Sap Sipper',
  },
  10069: {
    formId: 10069, baseSpeciesId: 585, name: 'Deerling-Autumn', types: ['Normal', 'Grass'],
    baseStats: { hp: 60, atk: 60, def: 50, spa: 40, spd: 50, spe: 75 },
    ability: 'Chlorophyll', hiddenAbility: 'Sap Sipper',
  },
  10070: {
    formId: 10070, baseSpeciesId: 585, name: 'Deerling-Winter', types: ['Normal', 'Grass'],
    baseStats: { hp: 60, atk: 60, def: 50, spa: 40, spd: 50, spe: 75 },
    ability: 'Chlorophyll', hiddenAbility: 'Sap Sipper',
  },
  10071: {
    formId: 10071, baseSpeciesId: 586, name: 'Sawsbuck-Summer', types: ['Normal', 'Grass'],
    baseStats: { hp: 80, atk: 100, def: 70, spa: 60, spd: 70, spe: 95 },
    ability: 'Chlorophyll', hiddenAbility: 'Sap Sipper',
  },
  10072: {
    formId: 10072, baseSpeciesId: 586, name: 'Sawsbuck-Autumn', types: ['Normal', 'Grass'],
    baseStats: { hp: 80, atk: 100, def: 70, spa: 60, spd: 70, spe: 95 },
    ability: 'Chlorophyll', hiddenAbility: 'Sap Sipper',
  },
  10073: {
    formId: 10073, baseSpeciesId: 586, name: 'Sawsbuck-Winter', types: ['Normal', 'Grass'],
    baseStats: { hp: 80, atk: 100, def: 70, spa: 60, spd: 70, spe: 95 },
    ability: 'Chlorophyll', hiddenAbility: 'Sap Sipper',
  },
  10039: {
    formId: 10039, baseSpeciesId: 422, name: 'Shellos-East', types: ['Water'],
    baseStats: { hp: 76, atk: 40, def: 48, spa: 57, spd: 56, spe: 34 },
    ability: 'Sticky Hold', hiddenAbility: 'Storm Drain',
  },
  10040: {
    formId: 10040, baseSpeciesId: 423, name: 'Gastrodon-East', types: ['Water', 'Ground'],
    baseStats: { hp: 111, atk: 83, def: 68, spa: 92, spd: 82, spe: 50 },
    ability: 'Sticky Hold', hiddenAbility: 'Storm Drain',
  },
  10034: {
    formId: 10034, baseSpeciesId: 412, name: 'Burmy-Sandy', types: ['Bug'],
    baseStats: { hp: 40, atk: 29, def: 45, spa: 29, spd: 29, spe: 36 },
    ability: 'Shed Skin', hiddenAbility: 'Overcoat',
  },
  10035: {
    formId: 10035, baseSpeciesId: 412, name: 'Burmy-Trash', types: ['Bug'],
    baseStats: { hp: 40, atk: 29, def: 45, spa: 29, spd: 29, spe: 36 },
    ability: 'Shed Skin', hiddenAbility: 'Overcoat',
  },
  10137: {
    formId: 10137, baseSpeciesId: 774, name: 'Minior-Core Orange', types: ['Rock', 'Flying'],
    baseStats: { hp: 60, atk: 100, def: 60, spa: 100, spd: 60, spe: 120 },
    ability: 'Shields Down', hiddenAbility: 'Shields Down',
  },
  10138: {
    formId: 10138, baseSpeciesId: 774, name: 'Minior-Core Yellow', types: ['Rock', 'Flying'],
    baseStats: { hp: 60, atk: 100, def: 60, spa: 100, spd: 60, spe: 120 },
    ability: 'Shields Down', hiddenAbility: 'Shields Down',
  },
  10139: {
    formId: 10139, baseSpeciesId: 774, name: 'Minior-Core Green', types: ['Rock', 'Flying'],
    baseStats: { hp: 60, atk: 100, def: 60, spa: 100, spd: 60, spe: 120 },
    ability: 'Shields Down', hiddenAbility: 'Shields Down',
  },
  10140: {
    formId: 10140, baseSpeciesId: 774, name: 'Minior-Core Blue', types: ['Rock', 'Flying'],
    baseStats: { hp: 60, atk: 100, def: 60, spa: 100, spd: 60, spe: 120 },
    ability: 'Shields Down', hiddenAbility: 'Shields Down',
  },
  10141: {
    formId: 10141, baseSpeciesId: 774, name: 'Minior-Core Indigo', types: ['Rock', 'Flying'],
    baseStats: { hp: 60, atk: 100, def: 60, spa: 100, spd: 60, spe: 120 },
    ability: 'Shields Down', hiddenAbility: 'Shields Down',
  },
  10142: {
    formId: 10142, baseSpeciesId: 774, name: 'Minior-Core Violet', types: ['Rock', 'Flying'],
    baseStats: { hp: 60, atk: 100, def: 60, spa: 100, spd: 60, spe: 120 },
    ability: 'Shields Down', hiddenAbility: 'Shields Down',
  },
  // Vivillon: 18 padrões (Icy Snow com id próprio p/ não colidir com Hoopa-Unbound 10086)
  10163: { formId: 10163, baseSpeciesId: 666, name: 'Vivillon-Icy Snow', types: ['Bug', 'Flying'], baseStats: { hp: 80, atk: 50, def: 50, spa: 90, spd: 50, spe: 89 }, ability: 'Compound Eyes', hiddenAbility: 'Shield Dust' },
  10087: { formId: 10087, baseSpeciesId: 666, name: 'Vivillon-Polar', types: ['Bug', 'Flying'], baseStats: { hp: 80, atk: 50, def: 50, spa: 90, spd: 50, spe: 89 }, ability: 'Compound Eyes', hiddenAbility: 'Shield Dust' },
  10088: { formId: 10088, baseSpeciesId: 666, name: 'Vivillon-Tundra', types: ['Bug', 'Flying'], baseStats: { hp: 80, atk: 50, def: 50, spa: 90, spd: 50, spe: 89 }, ability: 'Compound Eyes', hiddenAbility: 'Shield Dust' },
  10089: { formId: 10089, baseSpeciesId: 666, name: 'Vivillon-Continental', types: ['Bug', 'Flying'], baseStats: { hp: 80, atk: 50, def: 50, spa: 90, spd: 50, spe: 89 }, ability: 'Compound Eyes', hiddenAbility: 'Shield Dust' },
  10090: { formId: 10090, baseSpeciesId: 666, name: 'Vivillon-Garden', types: ['Bug', 'Flying'], baseStats: { hp: 80, atk: 50, def: 50, spa: 90, spd: 50, spe: 89 }, ability: 'Compound Eyes', hiddenAbility: 'Shield Dust' },
  10091: { formId: 10091, baseSpeciesId: 666, name: 'Vivillon-Elegant', types: ['Bug', 'Flying'], baseStats: { hp: 80, atk: 50, def: 50, spa: 90, spd: 50, spe: 89 }, ability: 'Compound Eyes', hiddenAbility: 'Shield Dust' },
  10092: { formId: 10092, baseSpeciesId: 666, name: 'Vivillon-Modern', types: ['Bug', 'Flying'], baseStats: { hp: 80, atk: 50, def: 50, spa: 90, spd: 50, spe: 89 }, ability: 'Compound Eyes', hiddenAbility: 'Shield Dust' },
  10093: { formId: 10093, baseSpeciesId: 666, name: 'Vivillon-Marine', types: ['Bug', 'Flying'], baseStats: { hp: 80, atk: 50, def: 50, spa: 90, spd: 50, spe: 89 }, ability: 'Compound Eyes', hiddenAbility: 'Shield Dust' },
  10200: { formId: 10200, baseSpeciesId: 666, name: 'Vivillon-Archipelago', types: ['Bug', 'Flying'], baseStats: { hp: 80, atk: 50, def: 50, spa: 90, spd: 50, spe: 89 }, ability: 'Compound Eyes', hiddenAbility: 'Shield Dust' },
  10201: { formId: 10201, baseSpeciesId: 666, name: 'Vivillon-High Plains', types: ['Bug', 'Flying'], baseStats: { hp: 80, atk: 50, def: 50, spa: 90, spd: 50, spe: 89 }, ability: 'Compound Eyes', hiddenAbility: 'Shield Dust' },
  10202: { formId: 10202, baseSpeciesId: 666, name: 'Vivillon-Sandstorm', types: ['Bug', 'Flying'], baseStats: { hp: 80, atk: 50, def: 50, spa: 90, spd: 50, spe: 89 }, ability: 'Compound Eyes', hiddenAbility: 'Shield Dust' },
  10203: { formId: 10203, baseSpeciesId: 666, name: 'Vivillon-River', types: ['Bug', 'Flying'], baseStats: { hp: 80, atk: 50, def: 50, spa: 90, spd: 50, spe: 89 }, ability: 'Compound Eyes', hiddenAbility: 'Shield Dust' },
  10204: { formId: 10204, baseSpeciesId: 666, name: 'Vivillon-Monsoon', types: ['Bug', 'Flying'], baseStats: { hp: 80, atk: 50, def: 50, spa: 90, spd: 50, spe: 89 }, ability: 'Compound Eyes', hiddenAbility: 'Shield Dust' },
  10205: { formId: 10205, baseSpeciesId: 666, name: 'Vivillon-Savanna', types: ['Bug', 'Flying'], baseStats: { hp: 80, atk: 50, def: 50, spa: 90, spd: 50, spe: 89 }, ability: 'Compound Eyes', hiddenAbility: 'Shield Dust' },
  10164: { formId: 10164, baseSpeciesId: 666, name: 'Vivillon-Sun', types: ['Bug', 'Flying'], baseStats: { hp: 80, atk: 50, def: 50, spa: 90, spd: 50, spe: 89 }, ability: 'Compound Eyes', hiddenAbility: 'Shield Dust' },
  10101: { formId: 10101, baseSpeciesId: 666, name: 'Vivillon-Ocean', types: ['Bug', 'Flying'], baseStats: { hp: 80, atk: 50, def: 50, spa: 90, spd: 50, spe: 89 }, ability: 'Compound Eyes', hiddenAbility: 'Shield Dust' },
  10102: { formId: 10102, baseSpeciesId: 666, name: 'Vivillon-Jungle', types: ['Bug', 'Flying'], baseStats: { hp: 80, atk: 50, def: 50, spa: 90, spd: 50, spe: 89 }, ability: 'Compound Eyes', hiddenAbility: 'Shield Dust' },
  10162: { formId: 10162, baseSpeciesId: 666, name: 'Vivillon-Poke Ball', types: ['Bug', 'Flying'], baseStats: { hp: 80, atk: 50, def: 50, spa: 90, spd: 50, spe: 89 }, ability: 'Compound Eyes', hiddenAbility: 'Shield Dust' },
  // Furfrou: trims (Cosméticos Gen7)
  10115: { formId: 10115, baseSpeciesId: 676, name: 'Furfrou-Heart Trim', types: ['Normal'], baseStats: { hp: 75, atk: 80, def: 60, spa: 65, spd: 90, spe: 102 }, ability: 'Fur Coat', hiddenAbility: 'Fur Coat' },
  10116: { formId: 10116, baseSpeciesId: 676, name: 'Furfrou-Star Trim', types: ['Normal'], baseStats: { hp: 75, atk: 80, def: 60, spa: 65, spd: 90, spe: 102 }, ability: 'Fur Coat', hiddenAbility: 'Fur Coat' },
  10217: { formId: 10217, baseSpeciesId: 676, name: 'Furfrou-Diamond Trim', types: ['Normal'], baseStats: { hp: 75, atk: 80, def: 60, spa: 65, spd: 90, spe: 102 }, ability: 'Fur Coat', hiddenAbility: 'Fur Coat' },
  10118: { formId: 10118, baseSpeciesId: 676, name: 'Furfrou-Debutante Trim', types: ['Normal'], baseStats: { hp: 75, atk: 80, def: 60, spa: 65, spd: 90, spe: 102 }, ability: 'Fur Coat', hiddenAbility: 'Fur Coat' },
  10119: { formId: 10119, baseSpeciesId: 676, name: 'Furfrou-Matron Trim', types: ['Normal'], baseStats: { hp: 75, atk: 80, def: 60, spa: 65, spd: 90, spe: 102 }, ability: 'Fur Coat', hiddenAbility: 'Fur Coat' },
  10121: { formId: 10121, baseSpeciesId: 676, name: 'Furfrou-La Reine Trim', types: ['Normal'], baseStats: { hp: 75, atk: 80, def: 60, spa: 65, spd: 90, spe: 102 }, ability: 'Fur Coat', hiddenAbility: 'Fur Coat' },
  // Pumpkaboo/Gourgeist por tamanho (stats do PokeAPI por forma)
  10027: { formId: 10027, baseSpeciesId: 710, name: 'Pumpkaboo-Small', types: ['Ghost', 'Grass'], baseStats: { hp: 44, atk: 66, def: 70, spa: 44, spd: 55, spe: 56 }, ability: 'Pickup', hiddenAbility: 'Insomnia' },
  10028: { formId: 10028, baseSpeciesId: 710, name: 'Pumpkaboo-Large', types: ['Ghost', 'Grass'], baseStats: { hp: 54, atk: 66, def: 70, spa: 44, spd: 55, spe: 46 }, ability: 'Pickup', hiddenAbility: 'Insomnia' },
  10029: { formId: 10029, baseSpeciesId: 710, name: 'Pumpkaboo-Super', types: ['Ghost', 'Grass'], baseStats: { hp: 59, atk: 66, def: 70, spa: 44, spd: 55, spe: 41 }, ability: 'Pickup', hiddenAbility: 'Insomnia' },
  10030: { formId: 10030, baseSpeciesId: 711, name: 'Gourgeist-Small', types: ['Ghost', 'Grass'], baseStats: { hp: 55, atk: 85, def: 122, spa: 58, spd: 75, spe: 99 }, ability: 'Pickup', hiddenAbility: 'Insomnia' },
  10031: { formId: 10031, baseSpeciesId: 711, name: 'Gourgeist-Large', types: ['Ghost', 'Grass'], baseStats: { hp: 75, atk: 95, def: 122, spa: 58, spd: 75, spe: 69 }, ability: 'Pickup', hiddenAbility: 'Insomnia' },
  10032: { formId: 10032, baseSpeciesId: 711, name: 'Gourgeist-Super', types: ['Ghost', 'Grass'], baseStats: { hp: 85, atk: 100, def: 122, spa: 58, spd: 75, spe: 54 }, ability: 'Pickup', hiddenAbility: 'Insomnia' },
  // Pikachu de boné (cosméticos Gen7)
  10094: { formId: 10094, baseSpeciesId: 25, name: 'Pikachu (Original Cap)', types: ['Electric'], baseStats: { hp: 35, atk: 55, def: 40, spa: 50, spd: 50, spe: 90 }, ability: 'Static', hiddenAbility: 'Lightning Rod' },
  10095: { formId: 10095, baseSpeciesId: 25, name: 'Pikachu (Hoenn Cap)', types: ['Electric'], baseStats: { hp: 35, atk: 55, def: 40, spa: 50, spd: 50, spe: 90 }, ability: 'Static', hiddenAbility: 'Lightning Rod' },
  10096: { formId: 10096, baseSpeciesId: 25, name: 'Pikachu (Sinnoh Cap)', types: ['Electric'], baseStats: { hp: 35, atk: 55, def: 40, spa: 50, spd: 50, spe: 90 }, ability: 'Static', hiddenAbility: 'Lightning Rod' },
  10097: { formId: 10097, baseSpeciesId: 25, name: 'Pikachu (Unova Cap)', types: ['Electric'], baseStats: { hp: 35, atk: 55, def: 40, spa: 50, spd: 50, spe: 90 }, ability: 'Static', hiddenAbility: 'Lightning Rod' },
  10098: { formId: 10098, baseSpeciesId: 25, name: 'Pikachu (Kalos Cap)', types: ['Electric'], baseStats: { hp: 35, atk: 55, def: 40, spa: 50, spd: 50, spe: 90 }, ability: 'Static', hiddenAbility: 'Lightning Rod' },
  10099: { formId: 10099, baseSpeciesId: 25, name: 'Pikachu (Alola Cap)', types: ['Electric'], baseStats: { hp: 35, atk: 55, def: 40, spa: 50, spd: 50, spe: 90 }, ability: 'Static', hiddenAbility: 'Lightning Rod' },
  // Fêmeas com forma/ability próprias
  10025: {
    formId: 10025, baseSpeciesId: 678, name: 'Meowstic-Female', types: ['Psychic'],
    baseStats: { hp: 74, atk: 48, def: 76, spa: 83, spd: 81, spe: 104 },
    ability: 'Keen Eye', hiddenAbility: 'Competitive',
  },
  10551: {
    formId: 10551, baseSpeciesId: 668, name: 'Pyroar-Female', types: ['Fire', 'Normal'],
    baseStats: { hp: 86, atk: 68, def: 72, spa: 109, spd: 66, spe: 106 },
    ability: 'Rivalry', hiddenAbility: 'Unnerve',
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
