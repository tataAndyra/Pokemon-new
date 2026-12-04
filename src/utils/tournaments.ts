import type { PvpFormat } from '../types/pvp.ts';

export interface TournamentCategory {
  id: PvpFormat;
  name: string;
  tier: 'OU' | 'Ubers' | 'UU' | 'RU' | 'NU' | 'LC' | 'Doubles';
  level: number;
  rewardPvpPoints: number;
  rewardElo: number;
  description: string;
}

export const TOURNAMENT_CATEGORIES: TournamentCategory[] = [
  {
    id: 'ou',
    name: 'Torneio Oficial OU',
    tier: 'OU',
    level: 100,
    rewardPvpPoints: 120,
    rewardElo: 45,
    description: 'Formato padrão competitivo 6v6 Nv. 100 com Mega Evoluções e Z-Moves.',
  },
  {
    id: 'nu',
    name: 'Torneio Oficial NU',
    tier: 'NU',
    level: 100,
    rewardPvpPoints: 100,
    rewardElo: 35,
    description: 'Categoria estratégica Nv. 100 para Pokémon menos usados no metagame.',
  },
  {
    id: 'uu',
    name: 'Torneio Oficial UU',
    tier: 'UU',
    level: 100,
    rewardPvpPoints: 110,
    rewardElo: 40,
    description: 'Batalhas equilibradas Nv. 100 de alta velocidade e leitura tática.',
  },
  {
    id: 'ru',
    name: 'Torneio Oficial RU',
    tier: 'RU',
    level: 100,
    rewardPvpPoints: 105,
    rewardElo: 38,
    description: 'Metagame tático Nv. 100 com grande variedade de cores defensivos.',
  },
  {
    id: 'ubers',
    name: 'Torneio Oficial Ubers',
    tier: 'Ubers',
    level: 100,
    rewardPvpPoints: 160,
    rewardElo: 60,
    description: 'Categoria máxima Nv. 100 com lendários permitidos.',
  },
  {
    id: 'lc',
    name: 'Torneio Oficial Little Cup (LC)',
    tier: 'LC',
    level: 5,
    rewardPvpPoints: 110,
    rewardElo: 40,
    description: 'Exclusivo para Pokémon em estágio inicial no Nível 5.',
  },
  {
    id: 'doubles',
    name: 'Torneio Oficial Doubles 6v6',
    tier: 'Doubles',
    level: 100,
    rewardPvpPoints: 140,
    rewardElo: 50,
    description: 'Formato em duplas Nv. 100 focado em sinergia e proteção.',
  },
];

export const DAILY_VERMILION_HOURS = [14, 18, 22] as const;

export const PVP_FORMAT_META: Record<PvpFormat, { label: string; short: string; level: number; desc: string }> = {
  ou: { label: 'OU (Lv.100)', short: 'OU', level: 100, desc: 'Tier padrão competitivo 6v6 Nv.100' },
  ubers: { label: 'Ubers (Lv.100)', short: 'Ubers', level: 100, desc: 'Lendários e poder máximo Nv.100' },
  uu: { label: 'UU (Lv.100)', short: 'UU', level: 100, desc: 'Competitivo UnderUsed Nv.100' },
  ru: { label: 'RU (Lv.100)', short: 'RU', level: 100, desc: 'Competitivo RarelyUsed Nv.100' },
  nu: { label: 'NU (Lv.100)', short: 'NU', level: 100, desc: 'Competitivo NeverUsed Nv.100' },
  lc: { label: 'LC (Lv.5)', short: 'LC', level: 5, desc: 'Little Cup · Estágio inicial Nv.5' },
  doubles: { label: 'Doubles (Lv.100)', short: 'Doubles', level: 100, desc: 'Regras Doubles competitivas Nv.100' },
  random: { label: 'Random (Lv.100)', short: 'Random', level: 100, desc: 'Times aleatórios balanceados Nv.100' },
};
