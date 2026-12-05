import type { ItemRarity, ItemSource, PokemonRarity } from '../types/game.ts';

export const RARITY_STYLE: Record<
  ItemRarity,
  { label: string; badge: string; border: string }
> = {
  common: {
    label: 'Comum',
    badge: 'bg-slate-800 text-slate-300 border-slate-600/60',
    border: 'border-slate-800',
  },
  uncommon: {
    label: 'Incomum',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    border: 'border-emerald-500/35',
  },
  rare: {
    label: 'Raro',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
    border: 'border-sky-500/40',
  },
  epic: {
    label: 'Épico',
    badge: 'bg-purple-500/20 text-purple-300 border-purple-500/50',
    border: 'border-purple-500/45',
  },
  legendary: {
    label: 'Lendário',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-400/70',
    border: 'border-amber-400/60',
  },
};

export const POKEMON_RARITY_META: Record<
  PokemonRarity,
  {
    label: string;
    shortLabel: string;
    textColor: string;
    weightFactor: number;
    expMultiplier: number;
  }
> = {
  common: {
    label: 'Comum',
    shortLabel: 'Comum',
    textColor: 'text-slate-300',
    weightFactor: 1.0,
    expMultiplier: 1.0,
  },
  uncommon: {
    label: 'Incomum',
    shortLabel: 'Incomum',
    textColor: 'text-emerald-300',
    weightFactor: 0.45,
    expMultiplier: 1.12,
  },
  rare: {
    label: 'Raro',
    shortLabel: 'Raro',
    textColor: 'text-sky-300',
    weightFactor: 0.18,
    expMultiplier: 1.25,
  },
  very_rare: {
    label: 'Muito Raro',
    shortLabel: 'Muito Raro',
    textColor: 'text-indigo-300',
    weightFactor: 0.075,
    expMultiplier: 1.42,
  },
  extremely_rare: {
    label: 'Extremamente Raro',
    shortLabel: 'Extr. Raro',
    textColor: 'text-purple-300',
    weightFactor: 0.032,
    expMultiplier: 1.62,
  },
  ultra_rare: {
    label: 'Ultra Raro',
    shortLabel: 'Ultra Raro',
    textColor: 'text-fuchsia-300',
    weightFactor: 0.014,
    expMultiplier: 1.85,
  },
  legendary: {
    label: 'Lendário',
    shortLabel: 'Lendário',
    textColor: 'text-amber-300',
    weightFactor: 0.004,
    expMultiplier: 2.2,
  },
};

export const SOURCE_LABEL: Record<ItemSource, string> = {
  mart: 'PokéMart',
  casino: 'Exclusivo Cassino',
  gems: 'Relíquia (Gemas)',
  reward: 'Liga / Raid Lendária',
  craft: 'Forja & Mineração',
};
