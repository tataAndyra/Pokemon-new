import type { PokemonSpecies } from '../types/game.ts';

/**
 * Correções canônicas (Gen 7 / SM-USUM) sobre `evolvesTo`.
 * Nem todo Pokémon evolui por NÍVEL: trade, friendship, stone, item, known_move, party, time.
 * Valor `null` = NÃO evolui automaticamente por nível (usa outro método / pedra).
 */
export const EVOLUTION_OVERRIDES: Record<number, PokemonSpecies['evolvesTo'] | null> = {
  // --- TROCA (trade) ---
  64: { speciesId: 65, level: 16, method: 'trade' }, // Kadabra → Alakazam
  67: { speciesId: 68, level: 28, method: 'trade' }, // Machoke → Machamp
  75: { speciesId: 76, level: 25, method: 'trade' }, // Graveler → Golem
  93: { speciesId: 94, level: 25, method: 'trade' }, // Haunter → Gengar
  112: { speciesId: 464, level: 42, method: 'trade_item', item: 'Protector' }, // Rhydon → Rhyperior
  356: { speciesId: 477, level: 40, method: 'trade_item', item: 'Reaper Cloth' }, // Dusclops → Dusknoir

  // --- TROCA + ITEM (trade_item) / ITEM ---
  95: { speciesId: 208, level: 1, method: 'trade_item', item: 'Metal Coat' }, // Onix → Steelix
  123: { speciesId: 212, level: 1, method: 'trade_item', item: 'Metal Coat' }, // Scyther → Scizor
  117: { speciesId: 230, level: 1, method: 'trade_item', item: 'Dragon Scale' }, // Seadra → Kingdra
  137: { speciesId: 233, level: 1, method: 'item', item: 'Up-Grade' }, // Porygon → Porygon2 (item, NOT level)
  233: { speciesId: 474, level: 1, method: 'item', item: 'Dubious Disc' }, // Porygon2 → Porygon-Z

  // --- PEDRA (stone) — não por nível ---
  25: null, // Pikachu → Raichu por ThunderStone
  133: null, // Eevee → (8 evoluções: stone/friendship/time/known_move)

  // --- AMIZADE (friendship) ---
  42: { speciesId: 169, level: 1, method: 'friendship' }, // Golbat → Crobat
  113: { speciesId: 242, level: 1, method: 'friendship' }, // Chansey → Blissey
  446: { speciesId: 143, level: 1, method: 'friendship' }, // Munchlax → Snorlax
};

/** Conjunto canônico de evolução por amizade/felicidade (Gen 7; nível não aplica). */
export const FRIENDSHIP_EVOLUTIONS = new Set<number>([42, 113, 446, 173, 174, 175, 298, 360, 433, 438, 439, 440, 458]);
