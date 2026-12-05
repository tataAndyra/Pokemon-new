import type { RegionId } from '../types/game';

export type TransportKind = 'boat' | 'train';

export interface TransportStop {
  zoneId: string;
  title: string;
  stationName: string;
  region: RegionId;
  regionLabel: string;
  requiredBadges: number;
  ticketPrice: number;
  arrivalX: number;
  arrivalY: number;
  description: string;
  connectionsLabel: string;
}

/**
 * Rotas maritimas CANONICAS.
 * - S.S. Aqua: Olivine (Johto) <-> Vermilion (Kanto).
 * - S.S. Tidal: Slateport <-> Lilycove (Hoenn) (intra-regional).
 * Sem balsas intercontinentais nao-canonicas.
 * (Seagallop para Ilhas Sevii sera habilitado por evento/quest.)
 */
export const BOAT_ROUTES: TransportStop[] = [
  {
    zoneId: 'kanto_vermilion',
    title: 'Porto de Vermilion',
    stationName: 'Doca do S.S. Aqua / Seagallop',
    region: 'kanto',
    regionLabel: 'Kanto',
    requiredBadges: 3,
    ticketPrice: 500,
    arrivalX: 16,
    arrivalY: 15,
    description: 'Porto canonico de Vermilion. O S.S. Aqua faz a rota Olivine <-> Vermilion.',
    connectionsLabel: 'Olivine (S.S. Aqua)',
  },
  {
    zoneId: 'johto_olivine',
    title: 'Porto Olivine',
    stationName: 'Terminal S.S. Aqua',
    region: 'johto',
    regionLabel: 'Johto',
    requiredBadges: 3,
    ticketPrice: 500,
    arrivalX: 15,
    arrivalY: 13,
    description: 'O S.S. Aqua liga Olivine (Johto) a Vermilion (Kanto).',
    connectionsLabel: 'Vermilion (S.S. Aqua)',
  },
  {
    zoneId: 'hoenn_slateport',
    title: 'Porto Slateport',
    stationName: 'Estaleiro S.S. Tidal',
    region: 'hoenn',
    regionLabel: 'Hoenn',
    requiredBadges: 5,
    ticketPrice: 300,
    arrivalX: 15,
    arrivalY: 14,
    description: 'Porto de Hoenn. S.S. Tidal (rota intra-regional).',
    connectionsLabel: 'Lilycove (S.S. Tidal)',
  },
  {
    zoneId: 'hoenn_lilycove',
    title: 'Porto Lilycove',
    stationName: 'Cais Leste S.S. Tidal',
    region: 'hoenn',
    regionLabel: 'Hoenn',
    requiredBadges: 5,
    ticketPrice: 300,
    arrivalX: 15,
    arrivalY: 13,
    description: 'Baia oriental de Hoenn. S.S. Tidal (rota intra-regional).',
    connectionsLabel: 'Slateport (S.S. Tidal)',
  },
];

/**
 * Rotas terrestres/ferroviarias CANONICAS.
 * - Magnet Train: Saffron (Kanto) <-> Goldenrod (Johto).
 * - Cable Car: Mauville <-> Mt. Chimney (Hoenn).
 * Sem linhas intercontinentais nao-canonicas.
 */
export const TRAIN_ROUTES: TransportStop[] = [
  {
    zoneId: 'kanto_saffron',
    title: 'Estacao Saffron (Magnet Train)',
    stationName: 'Trem Magneto - Kanto/Johto',
    region: 'kanto',
    regionLabel: 'Kanto',
    requiredBadges: 3,
    ticketPrice: 300,
    arrivalX: 12,
    arrivalY: 11,
    description: 'Trem Magneto liga Saffron (Kanto) a Goldenrod (Johto).',
    connectionsLabel: 'Goldenrod (Johto)',
  },
  {
    zoneId: 'johto_goldenrod',
    title: 'Estacao Goldenrod (Magnet Train)',
    stationName: 'Terminal Central Magneto',
    region: 'johto',
    regionLabel: 'Johto',
    requiredBadges: 3,
    ticketPrice: 300,
    arrivalX: 21,
    arrivalY: 7,
    description: 'Conexao direta Goldenrod (Johto) <-> Saffron (Kanto).',
    connectionsLabel: 'Saffron (Kanto)',
  },
  {
    zoneId: 'hoenn_mauville',
    title: 'Teleferico Mauville',
    stationName: 'Teleferico Rota 112',
    region: 'hoenn',
    regionLabel: 'Hoenn',
    requiredBadges: 4,
    ticketPrice: 0,
    arrivalX: 15,
    arrivalY: 6,
    description: 'Teleferico canonico entre Mauville e o topo do Mt. Chimney.',
    connectionsLabel: 'Mt. Chimney (Teleferico)',
  },
  {
    zoneId: 'hoenn_chimney',
    title: 'Topo Mt. Chimney (Teleferico)',
    stationName: 'Estacao Alpina do Vulcao',
    region: 'hoenn',
    regionLabel: 'Hoenn',
    requiredBadges: 4,
    ticketPrice: 0,
    arrivalX: 15,
    arrivalY: 7,
    description: 'Teleferico do Mt. Chimney de volta a Mauville.',
    connectionsLabel: 'Mauville City (Gratuito)',
  },
];