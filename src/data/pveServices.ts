import type { Move, PokemonSpecies } from '../types/game';
import { ALL_MOVES } from './moves';
import { POKEMON_SPECIES } from './pokemonData';
import { getSpeciesLearnset } from '../utils/learnsets';

export interface TutorMoveOffer {
  move: Move;
  categoryTag: 'Competitivo' | 'Cobertura' | 'Hazards & Suporte' | 'Prioridade' | 'Setup & Cura' | 'Egg Especial';
  cashPrice: number;
  pvpPointsPrice: number;
  gemPrice: number;
  compatibleTypes?: string[]; // empty/undefined = universal or custom predicate
  preferPhysical?: boolean;
  preferSpecial?: boolean;
  requiresFlyingOrWings?: boolean;
  descriptionNote?: string;
}

export const COMPETITIVE_TUTOR_OFFERS: TutorMoveOffer[] = [
  // Hazards & Controle de Campo
  { move: ALL_MOVES.stealthrock, categoryTag: 'Hazards & Suporte', cashPrice: 3200, pvpPointsPrice: 20, gemPrice: 12, compatibleTypes: ['Rock', 'Ground', 'Steel', 'Fighting'] },
  { move: ALL_MOVES.spikes, categoryTag: 'Hazards & Suporte', cashPrice: 2800, pvpPointsPrice: 18, gemPrice: 10, compatibleTypes: ['Ground', 'Grass', 'Steel', 'Bug', 'Ice', 'Poison'] },
  { move: ALL_MOVES.toxicspikes, categoryTag: 'Hazards & Suporte', cashPrice: 2800, pvpPointsPrice: 18, gemPrice: 10, compatibleTypes: ['Poison', 'Bug', 'Water'] },
  { move: ALL_MOVES.stickyweb, categoryTag: 'Hazards & Suporte', cashPrice: 3200, pvpPointsPrice: 20, gemPrice: 12, compatibleTypes: ['Bug', 'Electric'] },
  { move: ALL_MOVES.defog, categoryTag: 'Hazards & Suporte', cashPrice: 3000, pvpPointsPrice: 18, gemPrice: 12, compatibleTypes: ['Flying', 'Bug', 'Ghost', 'Fairy', 'Psychic', 'Dragon'] },
  { move: ALL_MOVES.rapidspin, categoryTag: 'Hazards & Suporte', cashPrice: 2600, pvpPointsPrice: 15, gemPrice: 10, compatibleTypes: ['Normal', 'Ground', 'Steel', 'Water', 'Rock', 'Ice'] },
  { move: ALL_MOVES.protect, categoryTag: 'Hazards & Suporte', cashPrice: 2200, pvpPointsPrice: 12, gemPrice: 8 },
  { move: ALL_MOVES.toxic, categoryTag: 'Hazards & Suporte', cashPrice: 2400, pvpPointsPrice: 15, gemPrice: 9 },
  { move: ALL_MOVES.willowisp, categoryTag: 'Hazards & Suporte', cashPrice: 2800, pvpPointsPrice: 18, gemPrice: 10, compatibleTypes: ['Fire', 'Ghost', 'Psychic', 'Dark'] },
  { move: ALL_MOVES.thunderwave, categoryTag: 'Hazards & Suporte', cashPrice: 2500, pvpPointsPrice: 15, gemPrice: 9, compatibleTypes: ['Electric', 'Psychic', 'Fairy', 'Normal', 'Steel', 'Ghost'] },

  // Pivots & Utilidade Tática
  { move: ALL_MOVES.uturn, categoryTag: 'Competitivo', cashPrice: 3600, pvpPointsPrice: 22, gemPrice: 14, compatibleTypes: ['Bug', 'Flying', 'Fighting', 'Dark', 'Normal', 'Psychic', 'Grass', 'Fire', 'Water'] },
  { move: ALL_MOVES.voltswitch, categoryTag: 'Competitivo', cashPrice: 3600, pvpPointsPrice: 22, gemPrice: 14, compatibleTypes: ['Electric', 'Steel', 'Bug'] },
  { move: ALL_MOVES.knockoff, categoryTag: 'Competitivo', cashPrice: 4000, pvpPointsPrice: 25, gemPrice: 15, compatibleTypes: ['Dark', 'Fighting', 'Grass', 'Poison', 'Normal', 'Bug', 'Water', 'Ghost'] },

  // Setup & Cura
  { move: ALL_MOVES.swordsdance, categoryTag: 'Setup & Cura', cashPrice: 3800, pvpPointsPrice: 24, gemPrice: 14, compatibleTypes: ['Normal', 'Fighting', 'Steel', 'Bug', 'Grass', 'Dark', 'Ground', 'Rock', 'Dragon', 'Fire', 'Water'] },
  { move: ALL_MOVES.calmmind, categoryTag: 'Setup & Cura', cashPrice: 3800, pvpPointsPrice: 24, gemPrice: 14, compatibleTypes: ['Psychic', 'Fairy', 'Ghost', 'Water', 'Electric', 'Fire', 'Ice', 'Dragon'] },
  { move: ALL_MOVES.bulkup, categoryTag: 'Setup & Cura', cashPrice: 3400, pvpPointsPrice: 20, gemPrice: 12, compatibleTypes: ['Fighting', 'Normal', 'Dark', 'Ground', 'Rock', 'Steel', 'Fire', 'Water'] },
  { move: ALL_MOVES.roost, categoryTag: 'Setup & Cura', cashPrice: 3200, pvpPointsPrice: 20, gemPrice: 12, compatibleTypes: ['Flying', 'Dragon', 'Bug'] },
  { move: ALL_MOVES.synthesis, categoryTag: 'Setup & Cura', cashPrice: 3000, pvpPointsPrice: 18, gemPrice: 10, compatibleTypes: ['Grass', 'Bug'] },

  // Cobertura Elemental Físico & Especial
  { move: ALL_MOVES.earthquake, categoryTag: 'Cobertura', cashPrice: 4500, pvpPointsPrice: 28, gemPrice: 16, compatibleTypes: ['Ground', 'Rock', 'Steel', 'Fighting', 'Dragon', 'Fire', 'Water', 'Normal'] },
  { move: ALL_MOVES.earthpower, categoryTag: 'Cobertura', cashPrice: 4200, pvpPointsPrice: 26, gemPrice: 15, compatibleTypes: ['Ground', 'Rock', 'Steel', 'Fire', 'Dragon', 'Poison'] },
  { move: ALL_MOVES.icebeam, categoryTag: 'Cobertura', cashPrice: 4000, pvpPointsPrice: 25, gemPrice: 15, compatibleTypes: ['Ice', 'Water', 'Normal', 'Psychic', 'Dragon', 'Electric'] },
  { move: ALL_MOVES.icepunch, categoryTag: 'Cobertura', cashPrice: 3500, pvpPointsPrice: 22, gemPrice: 13, compatibleTypes: ['Ice', 'Fighting', 'Water', 'Normal', 'Dark', 'Psychic', 'Electric'] },
  { move: ALL_MOVES.thunderbolt, categoryTag: 'Cobertura', cashPrice: 4000, pvpPointsPrice: 25, gemPrice: 15, compatibleTypes: ['Electric', 'Normal', 'Steel', 'Psychic', 'Ghost', 'Dragon'] },
  { move: ALL_MOVES.flamethrower, categoryTag: 'Cobertura', cashPrice: 4000, pvpPointsPrice: 25, gemPrice: 15, compatibleTypes: ['Fire', 'Dragon', 'Rock', 'Ground', 'Normal', 'Ghost'] },
  { move: ALL_MOVES.heatwave, categoryTag: 'Cobertura', cashPrice: 4200, pvpPointsPrice: 26, gemPrice: 15, compatibleTypes: ['Fire', 'Flying', 'Dragon'] },
  { move: ALL_MOVES.scald, categoryTag: 'Cobertura', cashPrice: 3800, pvpPointsPrice: 24, gemPrice: 14, compatibleTypes: ['Water', 'Fire', 'Ice'] },
  { move: ALL_MOVES.gigadrain, categoryTag: 'Cobertura', cashPrice: 3500, pvpPointsPrice: 22, gemPrice: 13, compatibleTypes: ['Grass', 'Bug', 'Poison', 'Ghost'] },
  { move: ALL_MOVES.energyball, categoryTag: 'Cobertura', cashPrice: 3800, pvpPointsPrice: 24, gemPrice: 14, compatibleTypes: ['Grass', 'Bug', 'Poison', 'Psychic', 'Fairy', 'Ghost'] },
  { move: ALL_MOVES.sludgebomb, categoryTag: 'Cobertura', cashPrice: 3800, pvpPointsPrice: 24, gemPrice: 14, compatibleTypes: ['Poison', 'Grass', 'Bug', 'Ghost', 'Water', 'Ground'] },
  { move: ALL_MOVES.shadowball, categoryTag: 'Cobertura', cashPrice: 3800, pvpPointsPrice: 24, gemPrice: 14, compatibleTypes: ['Ghost', 'Psychic', 'Dark', 'Normal', 'Fairy', 'Poison'] },
  { move: ALL_MOVES.darkpulse, categoryTag: 'Cobertura', cashPrice: 3800, pvpPointsPrice: 24, gemPrice: 14, compatibleTypes: ['Dark', 'Ghost', 'Psychic', 'Poison', 'Dragon', 'Fire'] },
  { move: ALL_MOVES.flashcannon, categoryTag: 'Cobertura', cashPrice: 3800, pvpPointsPrice: 24, gemPrice: 14, compatibleTypes: ['Steel', 'Rock', 'Electric', 'Water', 'Ice'] },
  { move: ALL_MOVES.dazzlinggleam, categoryTag: 'Cobertura', cashPrice: 3800, pvpPointsPrice: 24, gemPrice: 14, compatibleTypes: ['Fairy', 'Psychic', 'Grass', 'Electric', 'Normal'] },
  { move: ALL_MOVES.psychic, categoryTag: 'Cobertura', cashPrice: 4000, pvpPointsPrice: 25, gemPrice: 15, compatibleTypes: ['Psychic', 'Fairy', 'Ghost', 'Bug', 'Poison', 'Electric'] },
  { move: ALL_MOVES.psyshock, categoryTag: 'Cobertura', cashPrice: 4200, pvpPointsPrice: 26, gemPrice: 15, compatibleTypes: ['Psychic', 'Fairy', 'Ghost'] },
  { move: ALL_MOVES.focusblast, categoryTag: 'Cobertura', cashPrice: 4600, pvpPointsPrice: 30, gemPrice: 18, compatibleTypes: ['Fighting', 'Psychic', 'Ghost', 'Fire', 'Dark', 'Normal'] },
  { move: ALL_MOVES.closecombat, categoryTag: 'Cobertura', cashPrice: 4800, pvpPointsPrice: 32, gemPrice: 18, compatibleTypes: ['Fighting', 'Normal', 'Dark', 'Steel', 'Rock', 'Fire', 'Flying'] },
  { move: ALL_MOVES.drainpunch, categoryTag: 'Cobertura', cashPrice: 3600, pvpPointsPrice: 22, gemPrice: 13, compatibleTypes: ['Fighting', 'Normal', 'Dark', 'Grass', 'Poison', 'Ghost'] },
  { move: ALL_MOVES.ironhead, categoryTag: 'Cobertura', cashPrice: 3800, pvpPointsPrice: 24, gemPrice: 14, compatibleTypes: ['Steel', 'Rock', 'Ground', 'Dragon', 'Normal', 'Fighting'] },
  { move: ALL_MOVES.rockslide, categoryTag: 'Cobertura', cashPrice: 3400, pvpPointsPrice: 20, gemPrice: 12, compatibleTypes: ['Rock', 'Ground', 'Fighting', 'Normal', 'Steel', 'Dragon', 'Fire'] },
  { move: ALL_MOVES.stoneedge, categoryTag: 'Cobertura', cashPrice: 4400, pvpPointsPrice: 28, gemPrice: 16, compatibleTypes: ['Rock', 'Ground', 'Fighting', 'Steel', 'Dragon'] },
  { move: ALL_MOVES.playrough, categoryTag: 'Cobertura', cashPrice: 4000, pvpPointsPrice: 25, gemPrice: 15, compatibleTypes: ['Fairy', 'Normal', 'Dark', 'Electric', 'Grass', 'Steel'] },
  { move: ALL_MOVES.dragonclaw, categoryTag: 'Cobertura', cashPrice: 4000, pvpPointsPrice: 25, gemPrice: 15, compatibleTypes: ['Dragon', 'Fire', 'Rock', 'Ground', 'Dark', 'Steel'] },
  { move: ALL_MOVES.dracometeor, categoryTag: 'Cobertura', cashPrice: 5500, pvpPointsPrice: 38, gemPrice: 22, compatibleTypes: ['Dragon'] },
  { move: ALL_MOVES.hiddenpowerice, categoryTag: 'Cobertura', cashPrice: 3200, pvpPointsPrice: 20, gemPrice: 12 },
  { move: ALL_MOVES.hiddenpowerfire, categoryTag: 'Cobertura', cashPrice: 3200, pvpPointsPrice: 20, gemPrice: 12 },
  { move: ALL_MOVES.solarbeam, categoryTag: 'Cobertura', cashPrice: 4200, pvpPointsPrice: 26, gemPrice: 15, compatibleTypes: ['Grass', 'Fire', 'Fairy', 'Bug', 'Psychic', 'Ground'] },
  { move: ALL_MOVES.solarblade, categoryTag: 'Cobertura', cashPrice: 4400, pvpPointsPrice: 28, gemPrice: 16, compatibleTypes: ['Grass', 'Fire', 'Steel', 'Bug'] },
  { move: ALL_MOVES.fly, categoryTag: 'Cobertura', cashPrice: 3200, pvpPointsPrice: 20, gemPrice: 12, compatibleTypes: ['Flying', 'Dragon'] },
  { move: ALL_MOVES.dig, categoryTag: 'Cobertura', cashPrice: 2800, pvpPointsPrice: 18, gemPrice: 10, compatibleTypes: ['Ground', 'Rock', 'Steel', 'Dark', 'Normal', 'Fire', 'Dragon'] },
  { move: ALL_MOVES.phantomforce, categoryTag: 'Cobertura', cashPrice: 4200, pvpPointsPrice: 26, gemPrice: 15, compatibleTypes: ['Ghost', 'Dark', 'Psychic'] },
  { move: ALL_MOVES.powergem, categoryTag: 'Cobertura', cashPrice: 4800, pvpPointsPrice: 32, gemPrice: 18, compatibleTypes: ['Rock', 'Steel', 'Psychic', 'Fairy', 'Dragon'] },
];

export const EGG_TUTOR_OFFERS: TutorMoveOffer[] = [
  { move: ALL_MOVES.extremespeed, categoryTag: 'Prioridade', cashPrice: 6200, pvpPointsPrice: 42, gemPrice: 24, compatibleTypes: ['Normal', 'Dragon', 'Fire', 'Electric', 'Fighting', 'Flying'] },
  { move: ALL_MOVES.bulletpunch, categoryTag: 'Prioridade', cashPrice: 4500, pvpPointsPrice: 28, gemPrice: 16, compatibleTypes: ['Steel', 'Fighting', 'Bug', 'Rock'] },
  { move: ALL_MOVES.machpunch, categoryTag: 'Prioridade', cashPrice: 4200, pvpPointsPrice: 26, gemPrice: 15, compatibleTypes: ['Fighting', 'Fire', 'Grass', 'Normal'] },
  { move: ALL_MOVES.aquajet, categoryTag: 'Prioridade', cashPrice: 4200, pvpPointsPrice: 26, gemPrice: 15, compatibleTypes: ['Water', 'Ice', 'Flying'] },
  { move: ALL_MOVES.iceshard, categoryTag: 'Prioridade', cashPrice: 4200, pvpPointsPrice: 26, gemPrice: 15, compatibleTypes: ['Ice', 'Water', 'Ground'] },
  { move: ALL_MOVES.shadowsneak, categoryTag: 'Prioridade', cashPrice: 4200, pvpPointsPrice: 26, gemPrice: 15, compatibleTypes: ['Ghost', 'Psychic', 'Dark', 'Poison'] },
  { move: ALL_MOVES.suckerpunch, categoryTag: 'Prioridade', cashPrice: 4800, pvpPointsPrice: 30, gemPrice: 18, compatibleTypes: ['Dark', 'Poison', 'Ghost', 'Fighting', 'Bug', 'Normal'] },
  { move: ALL_MOVES.fakeout, categoryTag: 'Prioridade', cashPrice: 4600, pvpPointsPrice: 30, gemPrice: 17, compatibleTypes: ['Normal', 'Dark', 'Fighting', 'Electric', 'Fire', 'Water', 'Psychic'] },

  { move: ALL_MOVES.dragondance, categoryTag: 'Egg Especial', cashPrice: 6000, pvpPointsPrice: 40, gemPrice: 22, compatibleTypes: ['Dragon', 'Water', 'Fire', 'Rock', 'Ground', 'Dark', 'Flying'] },
  { move: ALL_MOVES.quiverdance, categoryTag: 'Egg Especial', cashPrice: 6000, pvpPointsPrice: 40, gemPrice: 22, compatibleTypes: ['Bug', 'Grass', 'Fairy', 'Flying'] },
  { move: ALL_MOVES.shellsmash, categoryTag: 'Egg Especial', cashPrice: 6200, pvpPointsPrice: 42, gemPrice: 24, compatibleTypes: ['Water', 'Rock', 'Bug', 'Fire', 'Ice', 'Normal'] },
  { move: ALL_MOVES.nastyplot, categoryTag: 'Egg Especial', cashPrice: 5400, pvpPointsPrice: 35, gemPrice: 20, compatibleTypes: ['Dark', 'Ghost', 'Psychic', 'Fire', 'Electric', 'Poison', 'Normal', 'Fairy'] },
  { move: ALL_MOVES.partingshot, categoryTag: 'Egg Especial', cashPrice: 4800, pvpPointsPrice: 30, gemPrice: 18, compatibleTypes: ['Dark', 'Ghost', 'Normal', 'Fire'] },

  { move: ALL_MOVES.outrage, categoryTag: 'Egg Especial', cashPrice: 5500, pvpPointsPrice: 36, gemPrice: 20, compatibleTypes: ['Dragon', 'Fire', 'Ground', 'Water', 'Normal'] },
  { move: ALL_MOVES.highjumpkick, categoryTag: 'Egg Especial', cashPrice: 5200, pvpPointsPrice: 34, gemPrice: 19, compatibleTypes: ['Fighting', 'Fire', 'Flying', 'Normal'] },
  { move: ALL_MOVES.leafblade, categoryTag: 'Egg Especial', cashPrice: 4600, pvpPointsPrice: 28, gemPrice: 16, compatibleTypes: ['Grass', 'Bug', 'Fighting', 'Psychic'] },
  { move: ALL_MOVES.meteormash, categoryTag: 'Egg Especial', cashPrice: 5200, pvpPointsPrice: 34, gemPrice: 19, compatibleTypes: ['Steel', 'Fighting', 'Rock', 'Fairy', 'Psychic'] },
  { move: ALL_MOVES.liquidation, categoryTag: 'Egg Especial', cashPrice: 4600, pvpPointsPrice: 28, gemPrice: 16, compatibleTypes: ['Water', 'Fighting', 'Bug'] },
  { move: ALL_MOVES.waterfall, categoryTag: 'Egg Especial', cashPrice: 4200, pvpPointsPrice: 26, gemPrice: 15, compatibleTypes: ['Water', 'Dragon', 'Ice'] },
  { move: ALL_MOVES.zenheadbutt, categoryTag: 'Egg Especial', cashPrice: 4200, pvpPointsPrice: 26, gemPrice: 15, compatibleTypes: ['Psychic', 'Normal', 'Fighting', 'Steel', 'Rock', 'Dragon'] },
  { move: ALL_MOVES.acrobatics, categoryTag: 'Egg Especial', cashPrice: 4600, pvpPointsPrice: 28, gemPrice: 16, compatibleTypes: ['Flying', 'Bug', 'Grass', 'Fire', 'Electric', 'Fighting'] },
  { move: ALL_MOVES.iciclecrash, categoryTag: 'Egg Especial', cashPrice: 4600, pvpPointsPrice: 28, gemPrice: 16, compatibleTypes: ['Ice', 'Water', 'Ground'] },
  { move: ALL_MOVES.powerwhip, categoryTag: 'Egg Especial', cashPrice: 5000, pvpPointsPrice: 32, gemPrice: 18, compatibleTypes: ['Grass', 'Poison', 'Normal', 'Dragon'] },
  { move: ALL_MOVES.hornleech, categoryTag: 'Egg Especial', cashPrice: 4400, pvpPointsPrice: 28, gemPrice: 16, compatibleTypes: ['Grass', 'Normal', 'Bug'] },
  { move: ALL_MOVES.firefang, categoryTag: 'Egg Especial', cashPrice: 3400, pvpPointsPrice: 20, gemPrice: 12, compatibleTypes: ['Fire', 'Dark', 'Dragon', 'Ground', 'Rock', 'Electric', 'Normal'] },
  { move: ALL_MOVES.icefang, categoryTag: 'Egg Especial', cashPrice: 3400, pvpPointsPrice: 20, gemPrice: 12, compatibleTypes: ['Ice', 'Water', 'Dark', 'Dragon', 'Ground', 'Normal'] },
  { move: ALL_MOVES.thunderfang, categoryTag: 'Egg Especial', cashPrice: 3400, pvpPointsPrice: 20, gemPrice: 12, compatibleTypes: ['Electric', 'Dark', 'Dragon', 'Fire', 'Normal'] },

  { move: ALL_MOVES.softboiled, categoryTag: 'Setup & Cura', cashPrice: 4800, pvpPointsPrice: 30, gemPrice: 18, compatibleTypes: ['Normal', 'Fairy', 'Psychic'] },
  { move: ALL_MOVES.slackoff, categoryTag: 'Setup & Cura', cashPrice: 4800, pvpPointsPrice: 30, gemPrice: 18, compatibleTypes: ['Normal', 'Ground', 'Water', 'Fire', 'Poison'] },
  { move: ALL_MOVES.moonlight, categoryTag: 'Setup & Cura', cashPrice: 4600, pvpPointsPrice: 28, gemPrice: 16, compatibleTypes: ['Fairy', 'Dark', 'Psychic', 'Bug', 'Poison', 'Grass'] },
  { move: ALL_MOVES.morningsun, categoryTag: 'Setup & Cura', cashPrice: 4600, pvpPointsPrice: 28, gemPrice: 16, compatibleTypes: ['Fire', 'Bug', 'Psychic', 'Normal'] },
];

export function canSpeciesLearnTutorOffer(species: PokemonSpecies, offer: TutorMoveOffer): boolean {
  // Mew (#151) learns practically every TM/Tutor move!
  if (species.id === 151) return true;
  if (!offer.compatibleTypes || offer.compatibleTypes.length === 0) return true;
  // Canonical check: the species can learn this tutor/egg move when it integrates
  // into its own curated learnset, or when the move type is part of its type pool
  // (fallback for species without a curated learnset).
  const learnsMove = getSpeciesLearnset(species).some((e) => e.move.id === offer.move.id);
  if (learnsMove) return true;
  return species.types.some((t) => t !== undefined && offer.compatibleTypes!.includes(t));
}

export function getRelearnableMovesForPokemon(species: PokemonSpecies, level: number): { move: Move; learnLevel: number }[] {
  const learnset = getSpeciesLearnset(species);
  const byId = new Map<string, { move: Move; learnLevel: number }>();

  for (const entry of learnset) {
    if (entry.level <= Math.max(1, level)) {
      byId.set(entry.move.id, { move: { ...entry.move }, learnLevel: entry.level });
    }
  }
  // Canônico: move relearner relembra SÓ golpes do learnset por nível (nível alcançado).
  // NÃO despeja species.moves (pool completo com TM-only, ex.: Gyarados Earthquake=TM26) como aprendível sem TM.
  // Golpe só-por-TM exige o TM; só-por-tutor exige o tutor; nada "botado do nada".
  return Array.from(byId.values()).sort((a, b) => a.learnLevel - b.learnLevel);
}

export {
  TM_HM_ENTRIES,
  TM_HM_BY_ITEM_ID,
  canSpeciesLearnTmHm,
  type TmHmEntry,
} from './pokemonData';

export interface FossilEntry {
  id: string;
  fossilName: string;
  speciesId: number;
  regionLabel: string;
  level: number;
  cashPrice: number;
  gemDiscountPrice: number;
  discountOreId: string;
  discountOreName: string;
  description: string;
}

export const FOSSIL_CATALOG: FossilEntry[] = [
  {
    id: 'helix',
    fossilName: 'Helix Fossil',
    speciesId: 138,
    regionLabel: 'Kanto (Mt. Moon)',
    level: 16,
    cashPrice: 2500,
    gemDiscountPrice: 12,
    discountOreId: 'copperore',
    discountOreName: 'Minério de Cobre',
    description: 'Fóssil espiral pré-histórico que revive Omanyte (Rock/Water).',
  },
  {
    id: 'dome',
    fossilName: 'Dome Fossil',
    speciesId: 140,
    regionLabel: 'Kanto (Mt. Moon)',
    level: 16,
    cashPrice: 2500,
    gemDiscountPrice: 12,
    discountOreId: 'copperore',
    discountOreName: 'Minério de Cobre',
    description: 'Fóssil blindado antigo que revive Kabuto (Rock/Water).',
  },
  {
    id: 'old_amber',
    fossilName: 'Old Amber',
    speciesId: 142,
    regionLabel: 'Kanto (Pewter/Cinnabar)',
    level: 22,
    cashPrice: 4800,
    gemDiscountPrice: 24,
    discountOreId: 'ironore',
    discountOreName: 'Minério de Ferro',
    description: 'Âmbar dourado raro com DNA de Aerodactyl (capaz de Mega Evoluir!).',
  },
  {
    id: 'root',
    fossilName: 'Root Fossil',
    speciesId: 345,
    regionLabel: 'Hoenn (Deserto 111)',
    level: 24,
    cashPrice: 3200,
    gemDiscountPrice: 16,
    discountOreId: 'ironore',
    discountOreName: 'Minério de Ferro',
    description: 'Fóssil botânico marinho que revive Lileep (Rock/Grass).',
  },
  {
    id: 'claw',
    fossilName: 'Claw Fossil',
    speciesId: 347,
    regionLabel: 'Hoenn (Deserto 111)',
    level: 24,
    cashPrice: 3200,
    gemDiscountPrice: 16,
    discountOreId: 'ironore',
    discountOreName: 'Minério de Ferro',
    description: 'Fóssil de garra ancestral que revive Anorith (Rock/Bug).',
  },
  {
    id: 'skull',
    fossilName: 'Skull Fossil',
    speciesId: 408,
    regionLabel: 'Sinnoh (Subterrâneo)',
    level: 28,
    cashPrice: 3800,
    gemDiscountPrice: 19,
    discountOreId: 'crystalore',
    discountOreName: 'Cristal Safira',
    description: 'Crânio jurássico que revive Cranidos (Rock, Ataque massivo!).',
  },
  {
    id: 'armor',
    fossilName: 'Armor Fossil',
    speciesId: 410,
    regionLabel: 'Sinnoh (Ilha de Ferro)',
    level: 28,
    cashPrice: 3800,
    gemDiscountPrice: 19,
    discountOreId: 'crystalore',
    discountOreName: 'Cristal Safira',
    description: 'Escudo fossilizado que revive Shieldon (Rock/Steel).',
  },
  {
    id: 'cover',
    fossilName: 'Cover Fossil',
    speciesId: 564,
    regionLabel: 'Unova (Castelo Relíquia)',
    level: 32,
    cashPrice: 4400,
    gemDiscountPrice: 22,
    discountOreId: 'crystalore',
    discountOreName: 'Cristal Safira',
    description: 'Carapaça antiga que revive Tirtouga (Water/Rock, aprende Shell Smash!).',
  },
  {
    id: 'plume',
    fossilName: 'Plume Fossil',
    speciesId: 566,
    regionLabel: 'Unova (Castelo Relíquia)',
    level: 32,
    cashPrice: 4400,
    gemDiscountPrice: 22,
    discountOreId: 'crystalore',
    discountOreName: 'Cristal Safira',
    description: 'Pluma ancestral que revive Archen (Rock/Flying, veloz!).',
  },
  {
    id: 'jaw',
    fossilName: 'Jaw Fossil',
    speciesId: 696,
    regionLabel: 'Kalos (Caverna Brilhante)',
    level: 36,
    cashPrice: 5200,
    gemDiscountPrice: 26,
    discountOreId: 'platinumore',
    discountOreName: 'Minério de Platina',
    description: 'Mandíbula titânica que revive Tyrunt (Rock/Dragon!).',
  },
  {
    id: 'sail',
    fossilName: 'Sail Fossil',
    speciesId: 698,
    regionLabel: 'Kalos (Caverna Brilhante)',
    level: 36,
    cashPrice: 5200,
    gemDiscountPrice: 26,
    discountOreId: 'platinumore',
    discountOreName: 'Minério de Platina',
    description: 'Vela glacial pré-histórica que revive Amaura (Rock/Ice!).',
  },
];

// Walk backwards along evolvesTo chains so breeding Charizard yields Charmander, etc.
let preEvoMapCache: Map<number, number> | null = null;
function getPreEvoMap(): Map<number, number> {
  if (preEvoMapCache) return preEvoMapCache;
  const map = new Map<number, number>();
  for (const sp of POKEMON_SPECIES) {
    if (sp.evolvesTo?.speciesId && sp.evolvesTo.speciesId !== sp.id) {
      map.set(sp.evolvesTo.speciesId, sp.id);
    }
  }
  preEvoMapCache = map;
  return map;
}

export function resolveBaseEggSpecies(speciesId: number): PokemonSpecies {
  const preMap = getPreEvoMap();
  let cur = speciesId;
  const visited = new Set<number>([cur]);
  while (preMap.has(cur)) {
    const prev = preMap.get(cur)!;
    if (visited.has(prev)) break;
    visited.add(prev);
    cur = prev;
  }
  return POKEMON_SPECIES.find((s) => s.id === cur) || POKEMON_SPECIES[0];
}

export function canPokemonBreedPair(a: PokemonSpecies, b: PokemonSpecies): { ok: boolean; reason?: string } {
  if (a.rarity === 'legendary' || b.rarity === 'legendary') {
    return { ok: false, reason: 'Pokémon Lendários não podem gerar ovos na Creche!' };
  }
  if (a.id === 132 && b.id === 132) {
    return { ok: false, reason: 'Dois Ditto não podem gerar ovos juntos!' };
  }
  if (a.id === 132 || b.id === 132) {
    return { ok: true };
  }
  const baseA = resolveBaseEggSpecies(a.id).id;
  const baseB = resolveBaseEggSpecies(b.id).id;
  if (baseA === baseB) {
    return { ok: true };
  }
  const sharesType = a.types.some((t) => t && b.types.includes(t));
  if (sharesType) {
    return { ok: true };
  }
  return {
    ok: false,
    reason: 'Escolha Pokémon da mesma família, que compartilhem ao menos 1 Tipo, ou use um Ditto (#132)!',
  };
}

export function getMatchingEggMovesForSpecies(species: PokemonSpecies): Move[] {
  return EGG_TUTOR_OFFERS.filter((o) => canSpeciesLearnTutorOffer(species, o)).map((o) => ({ ...o.move }));
}

export const RELIC_BUY_PRICES: Record<string, { cashPrice: number; gemPrice: number }> = {
  copperore: { cashPrice: 450, gemPrice: 2 },
  ironore: { cashPrice: 900, gemPrice: 4 },
  crystalore: { cashPrice: 1550, gemPrice: 7 },
  platinumore: { cashPrice: 2650, gemPrice: 12 },
  mythrilore: { cashPrice: 4400, gemPrice: 18 },
  goldenore: { cashPrice: 13500, gemPrice: 48 },
  diamondore: { cashPrice: 17500, gemPrice: 65 },
  starpiece: { cashPrice: 4200, gemPrice: 20 },
};
