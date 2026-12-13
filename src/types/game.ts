export type RegionId = 'kanto' | 'johto' | 'hoenn' | 'sinnoh' | 'unova' | 'kalos' | 'alola';

export type SpriteMode = '2d' | '3d_showdown';

export type Direction = 'up' | 'down' | 'left' | 'right';

export type ElementType =
  | 'Normal' | 'Fire' | 'Water' | 'Grass' | 'Electric' | 'Ice'
  | 'Fighting' | 'Poison' | 'Ground' | 'Flying' | 'Psychic' | 'Bug'
  | 'Rock' | 'Ghost' | 'Dragon' | 'Dark' | 'Steel' | 'Fairy';

export type StatusCondition = 'none' | 'burn' | 'paralyze' | 'poison' | 'toxic' | 'sleep' | 'freeze';

export type PokemonRarity =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'very_rare'
  | 'extremely_rare'
  | 'ultra_rare'
  | 'legendary';

export type TrainerHatStyle =
  | 'classic'
  | 'visor'
  | 'alola'
  | 'beanie'
  | 'bandana'
  | 'fedora'
  | 'crown'
  | 'beret'
  | 'headphones'
  | 'straw_hat'
  | 'helmet'
  | 'cat_cap'
  | 'none';

export type TrainerHairStyle =
  | 'spiky'
  | 'short'
  | 'long'
  | 'ponytail'
  | 'curly'
  | 'twin_tails'
  | 'mohawk'
  | 'bob'
  | 'braids'
  | 'buns'
  | 'side_ponytail'
  | 'wavy';

export type TrainerJacketStyle =
  | 'sport'
  | 'hoodie'
  | 'coat'
  | 'vest'
  | 'kimono'
  | 'denim'
  | 'sailor';

export type TrainerHairDecor = 'none' | 'star' | 'pokeball' | 'flower' | 'bow';

export type TrainerFaceAccessory =
  | 'none'
  | 'glasses'
  | 'sunglasses'
  | 'goggles'
  | 'scarf'
  | 'bandaid';

export interface TrainerCustomization {
  name: string;
  skinColor: string;
  hairColor: string;
  jacketColor: string;
  hatStyle: TrainerHatStyle;
  pantsColor?: string;
  shoeColor?: string;
  hairStyle?: TrainerHairStyle;
  jacketStyle?: TrainerJacketStyle;
  faceAccessory?: TrainerFaceAccessory;
  hatColor?: string;
  backpackColor?: string;
  eyeColor?: string;
  hairDecor?: TrainerHairDecor;
}

export interface Move {
  id: string;
  name: string;
  type: ElementType;
  category: 'physical' | 'special' | 'status';
  power: number;
  accuracy: number;
  pp: number;
  maxPp: number;
  description: string;
  effect?:
    | 'burn'
    | 'paralyze'
    | 'sleep'
    | 'poison'
    | 'toxic'
    | 'freeze'
    | 'confusion'
    | 'heal'
    | 'buff_atk'
    | 'buff_def'
    | 'buff_spe'
    | 'pivot'
    | 'protect'
    | 'king_shield'
    | 'stealth_rock'
    | 'spikes'
    | 'toxic_spikes'
    | 'sticky_web'
    | 'defog'
    | 'reflect'
    | 'light_screen'
    | 'safeguard'
    | 'mist'
    | 'rapid_spin'
    | 'knock_off'
    | 'drain'
    | 'recoil'
    | 'crash'
    | 'flinch'
    | 'drop_atk'
    | 'drop_def'
    | 'drop_spd'
    | 'drop_spa'
    | 'drop_spe'
    | 'buff_atk_chance'
    | 'drop_self_atk'
    | 'drop_self_spa'
    | 'drop_self_def_spd'
    | 'drop_self_def_spd_spe'
    | 'drop_self_spe'
    | 'drop_acc'
    | 'drop_eva'
    | 'buff_eva'
    | 'buff_all'
    | 'buff_dd'
    | 'buff_cm'
    | 'buff_qd'
    | 'buff_geomancy'
    | 'buff_smash'
    | 'buff_bulk'
    | 'buff_nasty'
    | 'electric_terrain'
    | 'psychic_terrain'
    | 'grassy_terrain'
    | 'misty_terrain'
    | 'weather_sun'
    | 'weather_rain'
    | 'weather_sand'
    | 'leech_seed'
    | 'final_gambit'
    | 'tailwind'
    | 'substitute'
    | 'pain_split'
    | 'perish_song'
    | 'healing_wish'
    | 'memento'
    | 'encore'
    | 'taunt'
    | 'trick'
    | 'roar'
    | 'haze'
    | 'baton_pass'
    | 'endure'
    | 'destiny_bond'
    | 'weather_hail'
    | 'aurora_veil'
    | 'wide_guard'
    | 'quick_guard'
    | 'follow_me'
    | 'rage_powder'
    | 'helping_hand'
    | 'ally_switch'
    | 'attract'
    | 'spotlight'
    | 'rampage'
    | 'trick_room'
    | 'wonder_room'
    | 'magic_room'
    | 'gravity'
    | 'trap'
    | 'stockpile'
    | 'belly_drum'
    | 'charge'
    | 'recycle'
    | 'smack_down'
    | 'thief'
    | 'bestow'
    | 'gastroacid'
    | 'worry_seed'
    | 'skill_swap'
    | 'roleplay'
    | 'entrainment'
    | 'psych_up'
    | 'power_trick'
    | 'guard_swap'
    | 'power_swap'
    | 'speed_swap'
    | 'heart_swap'
    | 'topsyturvy'
    | 'disable'
    | 'swallow'
    | 'spitup';
  isZMove?: boolean;
  isSpread?: boolean;
  highCrit?: boolean;
  makesContact?: boolean;
  priority?: number;
  /** Golpe multi-hit (ex.: Water Shuriken 2-5 acertos). Distribuição canônica Gen 7. */
  multiHit?: { min: number; max: number };
  /** Exige turno de recarga após o uso (Hyper Beam, Frenzy Plant...). */
  recharge?: boolean;
}

export interface StatBlock {
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
}

export interface LearnsetEntry {
  level: number;
  move: Move;
}

// Método canônico de evolução (Gen 7). Nem todo Pokémon evolui por nível!
export type EvolutionMethod =
  | 'level' // por nível (padrão)
  | 'trade' // só por troca (Kadabra→Alakazam, Machoke→Machamp, Graveler→Golem, Haunter→Gengar...)
  | 'trade_item' // por troca segurando item (Onix→Steelix+MetalCoat, Scyther→Scizor+MetalCoat, Seadra→Kingdra+DragonScale, Porygon→Porygon2+Up-Grade...)
  | 'friendship' // por amizade/felicidade (Golbat→Crobat, Chansey→Blissey, Munchlax→Snorlax, Eevee→Espeon/Umbreon/Sylveon...)
  | 'stone' // por pedra evolutiva (Pikachu→Raichu ThunderStone, Eevee→..., etc.)
  | 'item' // por item (Porygon2→Porygon-Z DubiousDisc...)
  | 'known_move' // aprendendo golpe (Mimikyu.../Smeargle.../Shedinja...)
  | 'party' // Pokémon na equipe (Mantyke→Mantine Remoraid...)
  | 'time' // hora do dia (Eevee→Espeon dia / Umbreon noite...)
  | 'unknown';

export interface PokemonSpecies {
  id: number;
  name: string;
  region: RegionId;
  generation: number;
  types: [ElementType, ElementType?];
  baseStats: StatBlock;
  sprite: string;
  shinySprite?: string;
  moves: Move[];
  learnset?: LearnsetEntry[];
  catchRate: number;
  rarity: PokemonRarity;
  ability: string;
  hiddenAbility: string;
  evYield: Partial<StatBlock>;
  megaAvailable?: boolean;
  megaName?: string;
  megaTypes?: [ElementType, ElementType?];
  megaBoost?: Partial<StatBlock>;
  zMoveAvailable?: boolean;
  zMoveId?: string;
  evolvesTo?: { speciesId: number; level: number; method?: EvolutionMethod; item?: string };
}

export interface PokemonInstance {
  uid: string;
  speciesId: number;
  formId?: number;
  name: string;
  level: number;
  exp: number;
  expToNext: number;
  types: [ElementType, ElementType?];
  stats: StatBlock & { maxHp: number };
  ivs: StatBlock;
  evs: StatBlock;
  nature: string;
  ability: string;
  isHiddenAbility: boolean;
  shiny: boolean;
  /** Transiente (SÓ durante o encontro): natureza veio do Synchronize —
      vira o selo "S" branco ao lado do nome na batalha. Removido na captura. */
  natureSynced?: boolean;
  sprite: string;
  heldItem?: string;
  moves: Move[];
  status: StatusCondition;
  ot: string;
  /** Amizade/felicidade (Gen 7, 0-255). Usada p/ evoluções por friendship. */
  friendship?: number;
  /** Ovo: choca andando com ele na equipe (passos). Não batalha. */
  isEgg?: boolean;
  /** Espécie que nascerá do ovo. */
  eggHatchSpeciesId?: number;
  /** Passos restantes até chocar (Flame Body/Magma Armor = progresso 2x). */
  eggStepsRemaining?: number;
  eggStepsTotal?: number;
}

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type ItemSource = 'mart' | 'casino' | 'gems' | 'reward' | 'craft';

export interface Item {
  id: string;
  name: string;
  category: 'ball' | 'potion' | 'berry' | 'charm' | 'held' | 'stone' | 'vitamin' | 'rare' | 'material' | 'key' | 'tm' | 'hm';
  rarity: ItemRarity;
  source: ItemSource;
  description: string;
  price: number;
  coinPrice?: number;
  gemPrice?: number;
  minBadges?: number;
  icon: string;
  count: number;
}

export interface MarketplaceListing {
  id: string;
  sellerUid?: string;
  sellerName: string;
  type: 'pokemon' | 'item';
  pokemon?: PokemonInstance;
  item?: { id: string; name: string; count: number; icon: string; description: string };
  price: number;
  currency: 'pokedollars' | 'gems';
  status?: 'active' | 'sold' | 'cancelled';
  buyerUid?: string;
  buyerName?: string;
  createdAt: number;
  updatedAt?: number;
}

export interface MarketPayout {
  id: string;
  listingId: string;
  sellerUid: string;
  buyerUid: string;
  buyerName: string;
  amount: number;
  currency: 'pokedollars' | 'gems';
  summary: string;
  claimed: boolean;
  createdAt: number;
  claimedAt?: number;
}

export interface Badge {
  id: string;
  name: string;
  region: RegionId;
  leader: string;
  icon: string;
  description: string;
  unlocks: string;
}

export interface SeasonalEvent {
  id: string;
  title: string;
  region: RegionId;
  description: string;
  bossSpeciesId: number;
  bossName: string;
  bossLevel: number;
  bossSprite: string;
  bossHp: number;
  currentBossHp: number;
  active: boolean;
  rewardItem: string;
  rewardItemId: string;
  endsAt: string;
}

export type TileType =
  | 'grass'
  | 'tall_grass'
  | 'dark_grass'
  | 'path'
  | 'water'
  | 'deep_water'
  | 'waterfall'
  | 'tree'
  | 'rock'
  | 'ore'
  | 'wall'
  | 'roof_red'
  | 'roof_blue'
  | 'roof_gold'
  | 'door'
  | 'portal'
  | 'sand'
  | 'snow'
  | 'bridge'
  | 'flowers'
  | 'berry_tree'
  | 'heal_pad'
  | 'mart_counter'
  | 'casino_floor'
  | 'badge_gate'
  | 'interior_floor'
  | 'interior_wall'
  | 'rug_exit'
  | 'counter'
  | 'table'
  | 'slot_machine'
  | 'pc_desk'
  | 'cut_tree'
  | 'smash_rock'
  | 'boulder'
  | 'dark_floor';

export type NpcRole =
  | 'professor'
  | 'nurse'
  | 'mart'
  | 'gym_leader'
  | 'elite_four'
  | 'champion'
  | 'rival'
  | 'trainer'
  | 'casino'
  | 'market'
  | 'event_warden'
  | 'move_tutor'
  | 'egg_tutor'
  | 'move_relearner'
  | 'move_deleter'
  | 'nature_expert'
  | 'travel_boat'
  | 'travel_train'
  | 'daycare'
  | 'fossil_reviver'
  | 'relic_buyer'
  | 'event'
  | 'guide';

export type GymThemeId =
  | 'rock'
  | 'water'
  | 'electric'
  | 'grass'
  | 'poison'
  | 'psychic'
  | 'fire'
  | 'ground'
  | 'ghost'
  | 'dragon'
  | 'steel'
  | 'ice'
  | 'bug'
  | 'flying'
  | 'normal'
  | 'fighting'
  | 'dark'
  | 'fairy'
  | 'tournament'
  | 'league';

export interface MapNpc {
  id: string;
  name: string;
  role: NpcRole;
  x: number;
  y: number;
  dir: Direction;
  jacketColor: string;
  hairColor: string;
  dialogue: string[];
  healsParty?: boolean;
  hairStyle?: TrainerHairStyle;
  jacketStyle?: TrainerJacketStyle;
  hatStyle?: TrainerHatStyle;
  hatColor?: string;
  pantsColor?: string;
  hairDecor?: TrainerHairDecor;
  badgeId?: string;
  requiredBadges?: number;
  team?: { speciesId: number; level: number; shiny?: boolean; moves?: string[] }[];
  rewardMoney?: number;
  rewardGems?: number;
  isDouble?: boolean;
  sightRange?: number;
  /** Item-chave presente na mochila para este NPC dar algo (ex.: Tri-Pass de Celio). */
  giftItemId?: string;
  /** Diálogo extra exibido quando o gift é entregue. */
  giftDialogue?: string[];
  /** ID do evento sazonal (NPCs de evento, ex.: 'christmas'). */
  eventId?: string;
}

export interface MapPortal {
  x: number;
  y: number;
  targetZoneId: string;
  targetX: number;
  targetY: number;
  label: string;
  requiredBadges?: number;
  /** Item-chave obrigatório para atravessar (ex.: Tri-Pass / Rainbow Pass nas Sevii). */
  requiresItemId?: string;
}

export interface WildSpawnEntry {
  speciesId: number;
  minLv: number;
  maxLv: number;
  weight: number;
  terrain: 'grass' | 'horde' | 'water';
}

export interface MapBuilding {
  id: string;
  kind: 'pokecenter' | 'pokemart' | 'gym' | 'league' | 'lab' | 'casino' | 'house' | 'ship' | 'station';
  x: number; // top-left tile X
  y: number; // top-left tile Y
  w: number; // width in tiles (e.g. 4)
  h: number; // height in tiles (e.g. 3)
  label?: string;
  accentColor?: string;
  gymTheme?: GymThemeId;
}

export interface MapSign {
  x: number;
  y: number;
  title: string;
  text: string;
}

export interface WorldMapZone {
  id: string;
  name: string;
  subtitle: string;
  region: RegionId;
  width: number;
  height: number;
  tiles: TileType[][];
  buildings: MapBuilding[];
  signs: MapSign[];
  npcs: MapNpc[];
  portals: MapPortal[];
  wildPool: WildSpawnEntry[];
  requiredBadges: number;
  isInterior?: boolean;
  /** Caverna escura (ex.: Túnel da Rocha) — exige Flash (HM05) para iluminar. */
  isDarkCave?: boolean;
  /** Rota totalmente aquática (ex.: Rota 21) — exige Surf (HM03) para atravessar. */
  requiresSurf?: boolean;
  /** Item-chave obrigatório para voar até aqui (ex.: Tri-Pass nas Ilhas Sevii). */
  requiresItemId?: string;
  parentZoneId?: string;
  returnPos?: { x: number; y: number };
  gymTheme?: GymThemeId;
  palette: {
    grass: string;
    grassAlt: string;
    tallGrass: string;
    darkGrass: string;
    path: string;
    pathBorder: string;
    water: string;
    tree: string;
    treeDark: string;
    ambient: 'leaves' | 'autumn' | 'mist' | 'snow' | 'sparks' | 'petals' | 'sunlight';
  };
}

export interface ActiveHordeOutbreak {
  id: string;
  zoneId: string;
  zoneName: string;
  region: RegionId;
  speciesId: number;
  speciesName: string;
  rarity: PokemonRarity;
  minLv: number;
  maxLv: number;
  encounterChance: number;
  shinyBonus: number;
  startsAt: number;
  endsAt: number;
  tileSpots: { x: number; y: number }[];
}

export type ActiveModal =
  | null
  | 'team'
  | 'pc'
  | 'bag'
  | 'pokedex'
  | 'pvp'
  | 'market'
  | 'casino'
  | 'casino_slots'
  | 'casino_prizes'
  | 'events'
  | 'profile'
  | 'fly_map'
  | 'horde_radar'
  | 'pokepaste'
  | 'factory_teams'
  | 'teambuilder'
  | 'vermilion_tournaments'
  | 'crafting'
  | 'move_tutor'
  | 'egg_tutor'
  | 'move_relearner'
  | 'move_deleter'
  | 'nature_expert'
  | 'travel_boat'
  | 'travel_train'
  | 'daycare'
  | 'fossil_reviver'
  | 'relic_buyer'
  | 'options'
  | 'pause';

export interface BattleContext {
  mode: 'wild' | 'horde' | 'trainer' | 'gym' | 'boss' | 'pvp';
  terrain?: 'grass' | 'horde' | 'water';
  title: string;
  enemies: PokemonInstance[];
  currentEnemyIndex: number;
  npcId?: string;
  badgeReward?: string;
  rewardMoney: number;
  rewardGems?: number;
  eventId?: string;
  isHordeOutbreak?: boolean;
  pvpOpponentName?: string;
  isDouble?: boolean;
  /** Boss especial: não pode ser capturado (ex.: Mewtwo do altar). */
  noCatch?: boolean;
}
