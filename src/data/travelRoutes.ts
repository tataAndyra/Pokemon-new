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
  /** Item-chave obrigatorio para embarcar (ex.: Tri-Pass nas Ilhas Sevii). */
  requiresItemId?: string;
}

/**
 * Rotas maritimas.
 * - S.S. Aqua: Olivine (Johto) <-> Vermilion (Kanto) (canonica).
 * - S.S. Tidal: Slateport <-> Lilycove (Hoenn) (intra-regional).
 * - Seagallop: Vermilion <-> Ilhas Sevii 1-3 (Hi-Speed 7, requer Tri-Pass).
 * - Rede inter-regional (Fase A): Hoenn -> Sinnoh (Canalave) -> Unova (Castelia)
 *   -> Kalos (Lumiose) -> Alola (Melemele), com gates por total de insígnias.
 *   Os portais de borda de mapa continuam como atalho terrestre.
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
    description: 'Porto de Hoenn. S.S. Tidal (rota intra-regional) e ferry inter-regional para Johto/Sinnoh.',
    connectionsLabel: 'Lilycove (S.S. Tidal) · Johto/Kanto · Sinnoh (Canalave)',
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
  {
    zoneId: 'sinnoh_canalave',
    title: 'Porto Canalave',
    stationName: 'Terminal Marítimo de Canalave',
    region: 'sinnoh',
    regionLabel: 'Sinnoh',
    requiredBadges: 8,
    ticketPrice: 1000,
    arrivalX: 15,
    arrivalY: 14,
    description: 'Porto de Canalave (Sinnoh). Balsas inter-regionais ligam Hoenn a Sinnoh pelo oceano norte.',
    connectionsLabel: 'Hoenn (Slateport/Lilycove) · Unova (Castelia)',
  },
  {
    zoneId: 'unova_castelia',
    title: 'Porto Castelia',
    stationName: 'Pier Skyarrow - Castelia City',
    region: 'unova',
    regionLabel: 'Unova',
    requiredBadges: 16,
    ticketPrice: 1500,
    arrivalX: 15,
    arrivalY: 14,
    description: 'Castelia (Unova) é a grande cidade portuária: balsas para Sinnoh e voos para Kalos partem daqui.',
    connectionsLabel: 'Sinnoh (Canalave) · Kalos (Lumiose)',
  },
  {
    zoneId: 'kalos_lumiose',
    title: 'Aeroporto Lumiose (Prism Tower Line)',
    stationName: 'Aeroporto Internacional de Lumiose',
    region: 'kalos',
    regionLabel: 'Kalos',
    requiredBadges: 24,
    ticketPrice: 2000,
    arrivalX: 15,
    arrivalY: 14,
    description: 'Hub aéreo de Kalos: voos diretos para Unova e Alola, com trens para o resto do continente.',
    connectionsLabel: 'Unova (Castelia) · Alola (Melemele)',
  },
  {
    zoneId: 'alola_melemele',
    title: 'Aeroporto Hau\'oli (Melemele)',
    stationName: 'Aeroporto Internacional de Hau\'oli',
    region: 'alola',
    regionLabel: 'Alola',
    requiredBadges: 32,
    ticketPrice: 2500,
    arrivalX: 15,
    arrivalY: 14,
    description: 'Porta aérea de Alola: voos de Kalos chegam à Ilha Melemele, terra dos Grandes Trials.',
    connectionsLabel: 'Kalos (Lumiose)',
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
  // ======================================================================
  // SEAGALLOP · Ilhas Sevii (canonico FRLG)
  // Seagallop Hi-Speed 7: Vermilion <-> Ilhas 1-3 · requer Tri-Pass
  // (dado por Celio na Rede de Comunicações da Ilha 1, apos Blaine).
  // ======================================================================
  {
    zoneId: 'sevii_one_island',
    title: 'Ilha 1 (One Island)',
    stationName: 'Doca Seagallop · Rede de Comunicacoes',
    region: 'kanto',
    regionLabel: 'Ilhas Sevii',
    requiredBadges: 7,
    ticketPrice: 200,
    arrivalX: 15,
    arrivalY: 17,
    description: 'One Island: Centro Pokemon, Rede de Comunicacoes (Celio) e Kindle Road ao norte.',
    connectionsLabel: 'Vermilion (Hi-Speed 7) · Ilhas 2 e 3',
    requiresItemId: 'tri_pass',
  },
  {
    zoneId: 'sevii_two_island',
    title: 'Ilha 2 (Two Island)',
    stationName: 'Doca Seagallop · Costa Bravo',
    region: 'kanto',
    regionLabel: 'Ilhas Sevii',
    requiredBadges: 7,
    ticketPrice: 200,
    arrivalX: 15,
    arrivalY: 17,
    description: 'Two Island: Ilha dos Jogos (Joyful Game Corner) e a Costa Brave ao leste.',
    connectionsLabel: 'Vermilion (Hi-Speed 7) · Ilhas 1 e 3',
    requiresItemId: 'tri_pass',
  },
  {
    zoneId: 'sevii_three_island',
    title: 'Ilha 3 (Three Island)',
    stationName: 'Doca Seagallop · Ponte Bond',
    region: 'kanto',
    regionLabel: 'Ilhas Sevii',
    requiredBadges: 7,
    ticketPrice: 200,
    arrivalX: 15,
    arrivalY: 17,
    description: 'Three Island: Ponte Bond a oeste leva a Floresta de Berries (Lostelle).',
    connectionsLabel: 'Vermilion (Hi-Speed 7) · Ilhas 1 e 2',
    requiresItemId: 'tri_pass',
  },
  {
    zoneId: 'sevii_four_island',
    title: 'Ilha 4 (Four Island)',
    stationName: 'Doca Seagallop · Praia do Tesouro',
    region: 'kanto',
    regionLabel: 'Ilhas Sevii',
    requiredBadges: 7,
    ticketPrice: 200,
    arrivalX: 15,
    arrivalY: 17,
    description: 'Four Island: lagoa dos Heracross ao leste e caminho para a Ilha 5 ao norte.',
    connectionsLabel: 'Vermilion (Hi-Speed 7) · Ilha 3 · Ilha 5',
    requiresItemId: 'rainbow_pass',
  },
  {
    zoneId: 'sevii_five_island',
    title: 'Ilha 5 (Five Island)',
    stationName: 'Doca Seagallop · Meadows',
    region: 'kanto',
    regionLabel: 'Ilhas Sevii',
    requiredBadges: 7,
    ticketPrice: 200,
    arrivalX: 15,
    arrivalY: 18,
    description: 'Five Island: os prados floridos do nordeste guardam Tangela raros.',
    connectionsLabel: 'Vermilion (Hi-Speed 7) · Ilha 4 · Ilha 6',
    requiresItemId: 'rainbow_pass',
  },
  {
    zoneId: 'sevii_six_island',
    title: 'Ilha 6 (Six Island)',
    stationName: 'Doca Seagallop · Ruínas',
    region: 'kanto',
    regionLabel: 'Ilhas Sevii',
    requiredBadges: 7,
    ticketPrice: 200,
    arrivalX: 15,
    arrivalY: 17,
    description: 'Six Island: ruínas ao norte onde Seviper e Zangoose se enfrentam.',
    connectionsLabel: 'Vermilion (Hi-Speed 7) · Ilha 5 · Ilha 7',
    requiresItemId: 'rainbow_pass',
  },
  {
    zoneId: 'sevii_seven_island',
    title: 'Ilha 7 (Seven Island)',
    stationName: 'Doca Seagallop · Praia Sul',
    region: 'kanto',
    regionLabel: 'Ilhas Sevii',
    requiredBadges: 7,
    ticketPrice: 200,
    arrivalX: 18,
    arrivalY: 17,
    description: 'Seven Island: a jóia remota das Sevii, com ruínas ao norte e ferry direto para Vermilion.',
    connectionsLabel: 'Vermilion (Hi-Speed 7) · Ilha 6',
    requiresItemId: 'rainbow_pass',
  },
];