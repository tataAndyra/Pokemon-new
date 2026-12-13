import type { ElementType, Move, StatBlock, StatusCondition } from '../types/game.ts';
import { doesMoveMakeContact } from '../data/moves.ts';
import { getTypeEffectiveness } from '../data/typeChart.ts';

export type BattleWeatherKind = 'none' | 'sun' | 'rain' | 'sand' | 'hail';
export type BattleTerrainKind = 'none' | 'electric' | 'psychic' | 'grassy' | 'misty';

export interface CalcStages {
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
}

export interface CalcCombatant {
  name: string;
  level: number;
  types: [ElementType, ElementType?];
  stats: StatBlock & { maxHp: number };
  stages: CalcStages;
  status: StatusCondition;
  ability: string;
  heldItem?: string;
  evolvesTo?: boolean;
  friendship?: number;
  flashFireBoosted?: boolean;
  battleBondActive?: boolean;
  effectiveSpe?: number;
  turnsActive?: number;
}

export interface DamageCalcInput {
  attacker: CalcCombatant;
  defender: CalcCombatant;
  move: Move;
  weather?: BattleWeatherKind;
  terrain?: BattleTerrainKind;
  attackerGrounded?: boolean;
  defenderGrounded?: boolean;
  defenderActedThisTurn?: boolean;
  defenderProtected?: boolean;
  isZMove?: boolean;
  isSpreadMultipleTargets?: boolean;
  ateBoost?: boolean;
  effectiveMoveType?: ElementType;
  semiInvulnerableTarget?: 'air' | 'ground' | 'water' | 'shadow' | null;
  rng?: () => number;
  fixedRoll?: number; // 85..100 for exact min/max testing
  forceCrit?: boolean;
  /** Wonder Room: troca Def e SpD do defensor no cálculo. */
  wonderRoom?: boolean;
  /** Magic Room: itens equipados dos dois lados são ignorados (como Klutz para o portador). */
  magicRoom?: boolean;
  /** Gravity: todos grounded; Terrestre acerta Voadores/Levitate. */
  gravity?: boolean;
}

export interface DamageCalcResult {
  damage: number;
  eff: number;
  crit: boolean;
  makesContact: boolean;
  ignoresAbility: boolean;
  hasSecondary: boolean;
  sheerForceActive: boolean;
  moveType: ElementType;
  movePower: number;
  consumedResistBerry?: string;
}

const TYPE_BOOST_ITEMS: Record<string, ElementType> = {
  charcoal: 'Fire',
  flameplate: 'Fire',
  mysticwater: 'Water',
  splashplate: 'Water',
  seaincense: 'Water',
  waveincense: 'Water',
  miracleseed: 'Grass',
  meadowplate: 'Grass',
  roseincense: 'Grass',
  magnet: 'Electric',
  zapplate: 'Electric',
  nevermeltice: 'Ice',
  icicleplate: 'Ice',
  blackbelt: 'Fighting',
  fistplate: 'Fighting',
  poisonbarb: 'Poison',
  toxicplate: 'Poison',
  softsand: 'Ground',
  earthplate: 'Ground',
  sharpbeak: 'Flying',
  skyplate: 'Flying',
  twistedspoon: 'Psychic',
  mindplate: 'Psychic',
  oddincense: 'Psychic',
  silverpowder: 'Bug',
  insectplate: 'Bug',
  hardstone: 'Rock',
  stoneplate: 'Rock',
  rockincense: 'Rock',
  spelltag: 'Ghost',
  spookyplate: 'Ghost',
  dragonfang: 'Dragon',
  dracoplate: 'Dragon',
  blackglasses: 'Dark',
  dreadplate: 'Dark',
  metalcoat: 'Steel',
  ironplate: 'Steel',
  pixieplate: 'Fairy',
  silkscarf: 'Normal',
};

const RESIST_BERRY_TYPES: Record<string, ElementType> = {
  occaberry: 'Fire',
  passhoberry: 'Water',
  wacanberry: 'Electric',
  rindoberry: 'Grass',
  yacheberry: 'Ice',
  chopleberry: 'Fighting',
  kebiaberry: 'Poison',
  shucaberry: 'Ground',
  cobaberry: 'Flying',
  payapaberry: 'Psychic',
  tangaberry: 'Bug',
  chartiberry: 'Rock',
  kasibberry: 'Ghost',
  habanberry: 'Dragon',
  colburberry: 'Dark',
  babiriberry: 'Steel',
  roseliberry: 'Fairy',
  chilanberry: 'Normal',
};

/** Itens de batalha válidos (chave normalizada). Mega Stones/Z-Crystals são validados por isMegaStoneItem/isZCrystalItem. */
const KNOWN_HELD_ITEM_KEYS = new Set<string>([
  'leftovers', 'blacksludge', 'lifeorb', 'choiceband', 'choicespecs', 'choicescarf', 'airballoon',
  'focussash', 'assaultvest', 'expertbelt', 'rockyhelmet', 'whiteherb', 'weaknesspolicy',
  'heavydutyboots', 'shellbell', 'flameorb', 'toxicorb', 'bigroot', 'powerherb', 'protectivepads',
  'heatrock', 'damprock', 'smoothrock', 'icyrock', 'terrainextender', 'metalcoat', 'eviolite',
  'machobrace', 'powerweight', 'powerbracer', 'powerbelt', 'powerlens', 'powerband', 'poweranklet',
  'electricseed', 'grassyseed', 'mistyseed', 'psychicseed', 'smokeball',
  'kingsrock', 'razorfang', 'quickclaw', 'focusband', 'custapberry', 'absorbbulb', 'luminousmoss',
  'gripclaw', 'bindingband', 'ironball', 'laggingtail', 'fullincense', 'roomservice', 'destinyknot',
  'thickclub', 'lightball', 'metalpowder', 'quickpowder', 'everstone', 'adrenalineorb', 'ejectbutton', 'redcard',
  'mentalherb', 'muscleband', 'wiseglasses', 'scopelens', 'razorclaw', 'griseousorb',
  'figyberry', 'iappaberry', 'aguavberry', 'wikiberry', 'magoberry', 'liechiberry', 'ganlonberry', 'salacberry',
  'petayaberry', 'apicotberry', 'keeberry', 'marangaberry', 'rowapberry',
  'oranberry', 'sitrusberry', 'cheriberry', 'chestoberry', 'pechaberry', 'rawstberry', 'aspearberry',
  'lumberry', 'persimberry', 'leppaberry', 'pomegberry', 'kelpsyberry', 'qualotberry', 'hondewberry', 'grepaberry',
  'tamatoberry', 'starfberry', 'enigmaberry',
  ...Object.keys(TYPE_BOOST_ITEMS),
  ...Object.keys(RESIST_BERRY_TYPES),
]);

export function isKnownHeldItem(raw: string | undefined): boolean {
  const key = (raw || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (key.length === 0) return false;
  if (KNOWN_HELD_ITEM_KEYS.has(key)) return true;
  // Plates do Arceus e Memories do Silvally (tipos por item, resolvidos no prepare)
  if (key.endsWith('plate') || key.endsWith('memory')) return true;
  return false;
}

const IRON_FIST_MOVE_KEYS = new Set<string>([
  'bulletpunch',
  'cometpunch',
  'dizzypunch',
  'drainpunch',
  'dynamicpunch',
  'firepunch',
  'focuspunch',
  'hammerarm',
  'icehammer',
  'icepunch',
  'machpunch',
  'megapunch',
  'meteormash',
  'poweruppunch',
  'shadowpunch',
  'skyuppercut',
  'thunderpunch',
]);

const HIGH_CRIT_MOVE_KEYS = new Set<string>([
  'aeroblast',
  'aircutter',
  'attackorder',
  'blazekick',
  'crabhammer',
  'crosschop',
  'crosspoison',
  'drillrun',
  'karatechop',
  'leafblade',
  'nightslash',
  'poisonTail',
  'poisontail',
  'psychocut',
  'razorleaf',
  'shadowblast',
  'shadowclaw',
  'skyattack',
  'slash',
  'spacialrend',
  'stoneedge',
]);

export function pokeRound(num: number): number {
  return num % 1 > 0.5 ? Math.ceil(num) : Math.floor(num);
}

export function applyMod4096(value: number, mod4096: number): number {
  if (mod4096 === 4096) return value;
  return pokeRound((value * mod4096) / 4096);
}

export function statStageMultiplier(stage: number): number {
  const s = Math.max(-6, Math.min(6, stage));
  return s >= 0 ? (2 + s) / 2 : 2 / (2 - s);
}

export function cleanKey(raw: string | undefined): string {
  return (raw || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Chave canônica do held item: aceita id ('powerherb') E nome ('Power Herb'). */
export function heldItemKey(raw: string | undefined): string {
  return cleanKey(raw);
}

export function hasHeldItem(raw: string | undefined, ...keys: string[]): boolean {
  const k = cleanKey(raw);
  return k.length > 0 && keys.some((x) => cleanKey(x) === k);
}

export function getTypeBoostItemMod4096(heldItem: string | undefined, moveType: ElementType, isPhys: boolean): number {
  const key = cleanKey(heldItem);
  if (!key) return 4096;
  if (TYPE_BOOST_ITEMS[key] === moveType) return 4915; // 1.2x
  if (isPhys && key === 'muscleband') return 4505; // 1.1x
  if (!isPhys && key === 'wiseglasses') return 4505; // 1.1x
  return 4096;
}

export function getResistBerryMatch(heldItem: string | undefined, moveType: ElementType, eff: number): boolean {
  const key = cleanKey(heldItem);
  if (!key) return false;
  const berryType = RESIST_BERRY_TYPES[key];
  if (!berryType || berryType !== moveType) return false;
  if (berryType === 'Normal') return eff >= 1;
  return eff >= 2;
}

// ---------------------------------------------------------------------------
// Canon secondary stat-drop chances (Smogon / Pokémon Showdown data/moves.ts)
// ---------------------------------------------------------------------------
const SECONDARY_DROP_CHANCE: Record<string, number> = {
  energyball: 0.1,
  psychic: 0.1,
  bugbuzz: 0.1,
  flashcannon: 0.1,
  focusblast: 0.1,
  earthpower: 0.1,
  shadowball: 0.2,
  crunch: 0.2,
  liquidation: 0.2,
  moonblast: 0.3,
  rocksmash: 0.5,
  mudslap: 1,
};

const SECONDARY_DROP_DEFAULT: Record<string, number> = {
  drop_atk: 0.1,
  drop_def: 0.1,
  drop_spd: 0.1,
  drop_spa: 0.1,
  // Every damaging Speed-lowering secondary in canon (Rock Tomb, Icy Wind,
  // Bulldoze, Electroweb, Low Sweep, Mud Shot...) is 100%.
  drop_spe: 1,
};

/** Chance (0..1) that a damaging move's secondary stat drop triggers. */
export function getSecondaryDropChance(moveId: string, effect: string | undefined): number {
  if (!effect) return 0;
  const byMove = SECONDARY_DROP_CHANCE[moveId];
  if (byMove !== undefined) return byMove;
  return SECONDARY_DROP_DEFAULT[effect] ?? 0.1;
}

/** Stage magnitude applied by a STATUS stat-lowering move (canon: -1 or -2). */
export function getStatusDropDelta(moveId: string): number {
  // -2 status drops in canon
  if (moveId === 'screech' || moveId === 'charm' || moveId === 'featherdance' || moveId === 'metalsound') {
    return -2;
  }
  return -1;
}

// ---------------------------------------------------------------------------
// Canon damaging-move status secondary chances (Smogon / Showdown data/moves.ts)
// Most are 10%; the 30%/20%/50% exceptions are listed explicitly.
// ---------------------------------------------------------------------------
const SECONDARY_STATUS_CHANCE: Record<string, number> = {
  poisonsting: 0.3,
  spark: 0.3,
  bodyslam: 0.3,
  sludgebomb: 0.3,
  sludgewave: 0.3,
  scald: 0.3,
  gunkshot: 0.3,
  poisonjab: 0.3,
  lavaplume: 0.3,
  freezeshock: 0.3,
  iceburn: 0.3,
  lick: 0.3,
  thunder: 0.3,
  dragonbreath: 0.3,
  bounce: 0.3,
  blueflare: 0.2,
  boltstrike: 0.2,
  triattack: 0.2,
  sacredfire: 0.5,
};

/** Chance (0..1) that a damaging move's burn/paralyze/poison/freeze secondary triggers. */
export function getSecondaryStatusChance(moveId: string): number {
  return SECONDARY_STATUS_CHANCE[moveId] ?? 0.1;
}

/** Chance (0..1) that a damaging move's flinch secondary triggers. */
const FLINCH_CHANCE: Record<string, number> = {
  fakeout: 1,
  zippyzap: 1,
  darkpulse: 0.2,
  waterfall: 0.2,
  zenheadbutt: 0.2,
};

export function getFlinchChance(moveId: string): number {
  return FLINCH_CHANCE[moveId] ?? 0.3;
}

// ---------------------------------------------------------------------------
// Confusão (volátil, Gen 5+): 33% de auto-golpe, dano físico typeless 40 BP.
// ---------------------------------------------------------------------------
const CONFUSION_CHANCE: Record<string, number> = {
  dynamicpunch: 1,
  waterpulse: 0.2,
  rockclimb: 0.2,
};

/** Chance (0..1) que o efeito secundário de confusão de um golpe ofensivo dispara. */
export function getConfusionChance(moveId: string): number {
  return CONFUSION_CHANCE[moveId] ?? 0.1;
}

export const CONFUSION_SELF_HIT_CHANCE = 0.33;

/** Auto-golpe da confusão: físico typeless 40 BP usando Atk/Def brutos (sem stages). */
export function confusionSelfHitDamage(level: number, atk: number, def: number): number {
  const safeDef = Math.max(1, def);
  return Math.max(1, Math.floor(Math.floor((Math.floor((2 * level) / 5 + 2) * 40 * atk) / safeDef) / 50) + 2);
}

/** Duração canônica 2-5 (o Pokémon sai antes de agir no último turno). */
export function rollConfusionTurns(rng: () => number = Math.random): number {
  return 2 + Math.floor(rng() * 4);
}

/** Chance (0..1) that a damaging move raises the user's Atk (Meteor Mash 20%, Metal Claw 10%). */
export function getAtkBuffChance(moveId: string): number {
  return moveId === 'meteormash' ? 0.2 : 0.1;
}

export function calculateShowdownDamage(input: DamageCalcInput): DamageCalcResult {
  let {
    attacker,
    defender,
    move,
    weather = 'none',
    terrain = 'none',
    attackerGrounded = true,
    defenderGrounded = true,
    defenderActedThisTurn = false,
    defenderProtected = false,
    isZMove = Boolean(move.isZMove),
    isSpreadMultipleTargets = false,
    ateBoost = false,
    semiInvulnerableTarget = null,
    rng = Math.random,
    fixedRoll,
    forceCrit,
    wonderRoom = false,
    magicRoom = false,
    gravity = false,
  } = input;

  // Magic Room anula itens dos dois lados; Klutz anula o item do próprio portador
  if (magicRoom || /klutz/i.test(attacker.ability)) attacker = { ...attacker, heldItem: undefined };
  if (magicRoom || /klutz/i.test(defender.ability)) defender = { ...defender, heldItem: undefined };

  const moveIdKey = cleanKey(move.id || move.name);
  const ignoresAbility =
    /(mold breaker|teravolt|turboblaze)/i.test(attacker.ability) ||
    moveIdKey === 'sunsteelstrike' ||
    moveIdKey === 'moongeistbeam';

  let moveType: ElementType = input.effectiveMoveType || move.type;
  let movePower = move.power;

  if (!isZMove && moveIdKey === 'weatherball') {
    if (weather === 'sun') {
      moveType = 'Fire';
      movePower = 100;
    } else if (weather === 'rain') {
      moveType = 'Water';
      movePower = 100;
    } else if (weather === 'sand') {
      moveType = 'Rock';
      movePower = 100;
    }
  }

  const isPhys = move.category === 'physical';
  const makesContact = doesMoveMakeContact(move, attacker.ability);
  const hasSecondary = Boolean(
    !isZMove &&
      move.effect &&
      ['burn', 'paralyze', 'poison', 'freeze', 'flinch', 'drop_atk', 'drop_def', 'drop_spd', 'drop_spa', 'drop_spe', 'buff_atk_chance'].includes(
        move.effect
      )
  );
  const sheerForceActive = /sheer force/i.test(attacker.ability) && hasSecondary;

  if (move.category === 'status' || movePower <= 0) {
    return {
      damage: 0,
      eff: 1,
      crit: false,
      makesContact,
      ignoresAbility,
      hasSecondary,
      sheerForceActive,
      moveType,
      movePower: 0,
    };
  }

  // Liquid Voice: golpes de som viram Água
  const SOUND_MOVE_KEYS_CALC = new Set(['bugbuzz', 'chatter', 'echoedvoice', 'grasswhistle', 'growl', 'healbell', 'hypervoice', 'metalsound', 'perishsong', 'relicsong', 'round', 'screech', 'sing', 'snarl', 'snore', 'supersonic', 'uproar', 'swagger', 'flatter', 'disarmingvoice', 'boomburst', 'echoedvoice']);
  if (/liquid voice/i.test(attacker.ability) && SOUND_MOVE_KEYS_CALC.has(moveIdKey)) {
    moveType = 'Water';
  }
  // Galvanize (Alolan Golem): golpes Normal viram Electric (+20% no bp abaixo)
  if (/galvanize/i.test(attacker.ability) && moveType === 'Normal') {
    moveType = 'Electric';
  }
  // Multi-Attack (Silvally): o tipo segue o tipo atual do portador (Memory equipada)
  if (moveIdKey === 'multiattack' || moveIdKey === 'multattack') {
    moveType = attacker.types[0];
  }
  let eff = getTypeEffectiveness(moveType, defender.types);
  if (!ignoresAbility && moveType === 'Ground' && /levitate/i.test(defender.ability)) {
    eff = 0;
  }
  // Air Balloon: imune a Ground enquanto o balão estiver inteiro (Gravity restaura abaixo)
  if (moveType === 'Ground' && !gravity && hasHeldItem(defender.heldItem, 'airballoon')) {
    eff = 0;
  }
  // Delta Stream: neutraliza as fraquezas do tipo Voador
  if (!ignoresAbility && /delta stream/i.test(defender.ability) && defender.types.includes('Flying') && (moveType === 'Rock' || moveType === 'Electric' || moveType === 'Ice')) {
    eff = getTypeEffectiveness(moveType, (defender.types.filter((t) => t !== 'Flying').length ? defender.types.filter((t) => t !== 'Flying') : ['Normal']) as typeof defender.types);
  }
  // Gravity: Terrestre acerta Voadores/Levitate (todos grounded)
  if (gravity && moveType === 'Ground' && eff === 0) {
    eff = getTypeEffectiveness(moveType, (defender.types.filter((t) => t !== 'Flying').length ? defender.types.filter((t) => t !== 'Flying') : ['Normal']) as typeof defender.types);
  }
  // Thousand Arrows: acerta Voadores e Levitate
  if (moveIdKey === 'thousandarrows' && eff === 0) {
    eff = getTypeEffectiveness(moveType, (defender.types.filter((t) => t !== 'Flying').length ? defender.types.filter((t) => t !== 'Flying') : ['Normal']) as typeof defender.types);
  }
  if (/scrappy/i.test(attacker.ability) && (moveType === 'Normal' || moveType === 'Fighting') && defender.types.includes('Ghost') && eff === 0) {
    eff = 1;
  }
  if (eff === 0) {
    return {
      damage: 0,
      eff: 0,
      crit: false,
      makesContact,
      ignoresAbility,
      hasSecondary,
      sheerForceActive,
      moveType,
      movePower,
    };
  }

  // Dynamic base power moves (Showdown Gen 7 rules)
  if (!isZMove) {
    if (moveIdKey === 'gyroball') {
      const atkSpe = Math.max(1, attacker.effectiveSpe ?? attacker.stats.spe);
      const defSpe = Math.max(1, defender.effectiveSpe ?? defender.stats.spe);
      movePower = Math.min(150, Math.max(1, Math.floor((25 * defSpe) / atkSpe) + 1));
    } else if (moveIdKey === 'facade' && attacker.status !== 'none') {
      movePower = movePower * 2;
    } else if (moveIdKey === 'return' || moveIdKey === 'frustration') {
      const friend = Math.max(0, Math.min(255, attacker.friendship ?? 255));
      movePower = moveIdKey === 'return'
        ? Math.max(1, Math.floor((friend * 2) / 5))
        : Math.max(1, Math.floor(((255 - friend) * 2) / 5));
    } else if (moveIdKey === 'acrobatics') {
      movePower = attacker.heldItem ? 55 : 110;
    } else if (moveIdKey === 'watershuriken' && attacker.battleBondActive) {
      movePower = 20;
    } else if (moveIdKey === 'eruption' || moveIdKey === 'waterspout') {
      movePower = Math.max(1, Math.floor(150 * (attacker.stats.hp / Math.max(1, attacker.stats.maxHp))));
    } else if (moveIdKey === 'flail' || moveIdKey === 'reversal') {
      const frac = attacker.stats.hp / Math.max(1, attacker.stats.maxHp);
      movePower = frac > 0.6875 ? 20 : frac > 0.3542 ? 40 : frac > 0.2083 ? 60 : frac > 0.1042 ? 80 : frac > 0.0417 ? 100 : 200;
    } else if (moveIdKey === 'electroball') {
      const atkSpe = Math.max(1, attacker.effectiveSpe ?? attacker.stats.spe);
      const defSpe = Math.max(1, defender.effectiveSpe ?? defender.stats.spe);
      const ratio = defSpe / atkSpe;
      movePower = ratio >= 4 ? 150 : ratio >= 3 ? 90 : ratio >= 2 ? 60 : 40;
    } else if ((moveIdKey === 'solarbeam' || moveIdKey === 'solarblade') && (weather === 'rain' || weather === 'sand')) {
      movePower = pokeRound(movePower * 0.5);
    } else if (
      (semiInvulnerableTarget === 'ground' && (moveIdKey === 'earthquake' || moveIdKey === 'magnitude')) ||
      (semiInvulnerableTarget === 'water' && (moveIdKey === 'surf' || moveIdKey === 'whirlpool')) ||
      (semiInvulnerableTarget === 'air' && (moveIdKey === 'gust' || moveIdKey === 'twister'))
    ) {
      movePower = movePower * 2;
    }
  }

  const defKey = heldItemKey(defender.heldItem);
  const defHasRemovableItem =
    Boolean(defender.heldItem) &&
    defKey !== 'megastone' &&
    defKey !== 'redorb' &&
    defKey !== 'blueorb' &&
    defKey !== 'zcrystal' &&
    !defKey.endsWith('ite') &&
    !defKey.endsWith('itex') &&
    !defKey.endsWith('itey') &&
    !defKey.endsWith('iumz');

  if (!isZMove && move.effect === 'knock_off' && defHasRemovableItem) {
    movePower = applyMod4096(movePower, 6144); // 1.5x -> 65 becomes 97
  }

  // Base power modifiers (Showdown 4096 chain)
  let bpMod = 4096;
  const chainBp = (m4096: number) => {
    bpMod = Math.round((bpMod * m4096) / 4096);
  };

  if (ateBoost) chainBp(4915); // 1.2x (-ate Gen 7+)
  if (/galvanize/i.test(attacker.ability) && move.type === 'Normal') chainBp(4915); // 1.2x Galvanize
  if (/neuroforce/i.test(attacker.ability) && eff > 1) chainBp(5120); // 1.25x em golpes super-efetivos
  if (/technician/i.test(attacker.ability) && movePower <= 60) chainBp(6144); // 1.5x
  if (/tough claws/i.test(attacker.ability) && makesContact) chainBp(5325); // 1.3x
  if (/iron fist/i.test(attacker.ability) && IRON_FIST_MOVE_KEYS.has(moveIdKey)) chainBp(4915); // 1.2x
  if (/reckless/i.test(attacker.ability) && (move.effect === 'recoil' || move.effect === 'crash')) chainBp(4915); // 1.2x
  if (/mega launcher/i.test(attacker.ability) && /(pulse|aurasphere)/i.test(moveIdKey)) chainBp(6144); // 1.5x
  if (/strong jaw/i.test(attacker.ability) && /(bite|crunch|fang)/i.test(moveIdKey)) chainBp(6144); // 1.5x
  if (sheerForceActive) chainBp(5325); // 1.3x
  if (/sand force/i.test(attacker.ability) && weather === 'sand' && (moveType === 'Rock' || moveType === 'Ground' || moveType === 'Steel')) {
    chainBp(5325); // 1.3x
  }
  if (/analytic/i.test(attacker.ability) && defenderActedThisTurn) chainBp(5325); // 1.3x

  const typeItemMod = getTypeBoostItemMod4096(attacker.heldItem, moveType, isPhys);
  if (typeItemMod !== 4096) chainBp(typeItemMod);

  if (
    (moveType === 'Grass' && /overgrow/i.test(attacker.ability)) ||
    (moveType === 'Fire' && /blaze/i.test(attacker.ability)) ||
    (moveType === 'Water' && /torrent/i.test(attacker.ability)) ||
    (moveType === 'Bug' && /swarm/i.test(attacker.ability))
  ) {
    if (attacker.stats.hp <= Math.floor(attacker.stats.maxHp / 3)) {
      chainBp(6144); // 1.5x
    }
  }

  const hasFairyAura = /fairy aura/i.test(attacker.ability) || /fairy aura/i.test(defender.ability);
  const hasDarkAura = /dark aura/i.test(attacker.ability) || /dark aura/i.test(defender.ability);
  const auraBroken = /aura break/i.test(defender.ability);
  if (moveType === 'Fairy' && hasFairyAura) chainBp(auraBroken ? 3072 : 5448); // 1.33x (0.75x com Aura Break)
  if (moveType === 'Dark' && hasDarkAura) chainBp(auraBroken ? 3072 : 5448); // 1.33x (0.75x com Aura Break)

  // Gen 7 Terrains (1.5x boost; Grassy halves Earthquake; Misty halves Dragon)
  if (terrain === 'electric' && moveType === 'Electric' && attackerGrounded) chainBp(6144);
  else if (terrain === 'psychic' && moveType === 'Psychic' && attackerGrounded) chainBp(6144);
  else if (terrain === 'grassy' && moveType === 'Grass' && attackerGrounded) chainBp(6144);
  if (terrain === 'grassy' && moveIdKey === 'earthquake' && defenderGrounded) chainBp(2048);
  if (terrain === 'misty' && moveType === 'Dragon' && defenderGrounded) chainBp(2048);

  movePower = Math.max(1, applyMod4096(movePower, bpMod));

  // Critical hit stage (Gen 7+: 0 = 1/24, 1 = 1/8, 2 = 1/2, 3+ = 100%)
  let critStage = 0;
  if (move.highCrit || HIGH_CRIT_MOVE_KEYS.has(moveIdKey)) critStage += 1;
  if (/super luck/i.test(attacker.ability)) critStage += 1;
  if (hasHeldItem(attacker.heldItem, 'scopelens', 'razorclaw')) critStage += 1;
  const critChance = critStage >= 3 ? 1 : critStage === 2 ? 0.5 : critStage === 1 ? 1 / 8 : 1 / 24;
  const critBlocked = !ignoresAbility && /(battle armor|shell armor)/i.test(defender.ability);
  const mercilessCrit = /merciless/i.test(attacker.ability) && (defender.status === 'poison' || defender.status === 'toxic');
  const crit = mercilessCrit ? !critBlocked : forceCrit !== undefined ? (!critBlocked && forceCrit) : (!critBlocked && rng() < critChance);

  // Attacking & Defending Stats
  const usesPhysDef = isPhys || /psyshock|psystrike|secretsword/i.test(moveIdKey);
  const atkUnaware = !ignoresAbility && /unaware/i.test(defender.ability);
  const defUnaware = /(sacredsword|darkestlariat|spectralthief)/i.test(moveIdKey) || /unaware/i.test(attacker.ability);

  const rawAtkStage = atkUnaware ? 0 : isPhys ? attacker.stages.atk : attacker.stages.spa;
  const effAtkStage = crit && rawAtkStage < 0 ? 0 : rawAtkStage;
  const rawDefStage = defUnaware ? 0 : wonderRoom ? (usesPhysDef ? defender.stages.spd : defender.stages.def) : usesPhysDef ? defender.stages.def : defender.stages.spd;
  const effDefStage = crit && rawDefStage > 0 ? 0 : rawDefStage;

  let atkStat = Math.floor((isPhys ? attacker.stats.atk : attacker.stats.spa) * statStageMultiplier(effAtkStage));
  let atkMod = 4096;
  const chainAtk = (m4096: number) => {
    atkMod = Math.round((atkMod * m4096) / 4096);
  };
  if (isPhys && /(huge power|pure power)/i.test(attacker.ability)) chainAtk(8192);
  if (isPhys && /hustle/i.test(attacker.ability)) chainAtk(6144);
  if (!isPhys && weather === 'sun' && /solar power/i.test(attacker.ability)) chainAtk(6144);
  if (isPhys && /guts/i.test(attacker.ability) && attacker.status !== 'none') chainAtk(6144);
  if (/defeatist/i.test(attacker.ability) && attacker.stats.hp <= attacker.stats.maxHp / 2) chainAtk(2048);
  if (!isPhys && /flare boost/i.test(attacker.ability) && attacker.status === 'burn') chainAtk(6144);
  if (isPhys && /toxic boost/i.test(attacker.ability) && (attacker.status === 'poison' || attacker.status === 'toxic')) chainAtk(6144);
  if (/flower gift/i.test(attacker.ability) && weather === 'sun') chainAtk(6144);
  if (/steelworker/i.test(attacker.ability) && moveType === 'Steel') chainAtk(6144);
  if (/water bubble/i.test(attacker.ability) && moveType === 'Water') chainAtk(8192);
  if (/slow start/i.test(attacker.ability) && (attacker.turnsActive ?? 99) < 5) chainAtk(2048);
  if (attacker.name === 'Marowak' && isPhys && hasHeldItem(attacker.heldItem, 'thickclub')) chainAtk(8192);
  if (attacker.name === 'Pikachu' && hasHeldItem(attacker.heldItem, 'lightball')) chainAtk(8192);
  if (moveType === 'Fire' && attacker.flashFireBoosted) chainAtk(6144);
  if (isPhys && hasHeldItem(attacker.heldItem, 'choiceband')) chainAtk(6144);
  if (!isPhys && hasHeldItem(attacker.heldItem, 'choicespecs')) chainAtk(6144);
  if (!ignoresAbility && /thick fat/i.test(defender.ability) && (moveType === 'Fire' || moveType === 'Ice')) chainAtk(2048);
  atkStat = Math.max(1, applyMod4096(atkStat, atkMod));

  let defStat = Math.floor((wonderRoom ? (usesPhysDef ? defender.stats.spd : defender.stats.def) : usesPhysDef ? defender.stats.def : defender.stats.spd) * statStageMultiplier(effDefStage));
  if (!usesPhysDef && weather === 'sand' && defender.types.includes('Rock')) {
    defStat = applyMod4096(defStat, 6144);
  }
  if (!usesPhysDef && weather === 'hail' && defender.types.includes('Ice')) {
    defStat = applyMod4096(defStat, 6144);
  }
  if (usesPhysDef && /fur coat/i.test(defender.ability)) {
    defStat = applyMod4096(defStat, 8192);
  }
  if (usesPhysDef && /grass pelt/i.test(defender.ability) && terrain === 'grassy') {
    defStat = applyMod4096(defStat, 6144);
  }
  if (usesPhysDef && defender.name === 'Ditto' && hasHeldItem(defender.heldItem, 'metalpowder')) {
    defStat = applyMod4096(defStat, 6144);
  }
  if (!usesPhysDef && defender.name === 'Ditto' && hasHeldItem(defender.heldItem, 'metalpowder')) {
    defStat = applyMod4096(defStat, 6144);
  }
  let defMod = 4096;
  const chainDef = (m4096: number) => {
    defMod = Math.round((defMod * m4096) / 4096);
  };
  if (usesPhysDef && !ignoresAbility && /marvel scale/i.test(defender.ability) && defender.status !== 'none') {
    chainDef(6144);
  }
  if (!usesPhysDef && hasHeldItem(defender.heldItem, 'assaultvest')) chainDef(6144);
  if (hasHeldItem(defender.heldItem, 'eviolite') && defender.evolvesTo) chainDef(6144);
  defStat = Math.max(1, applyMod4096(defStat, defMod));

  // Core Showdown integer base damage
  let baseDamage =
    Math.floor(
      Math.floor((Math.floor((2 * attacker.level) / 5 + 2) * movePower * atkStat) / Math.max(1, defStat)) / 50
    ) + 2;

  // 1. Spread modifier
  if (isSpreadMultipleTargets) {
    baseDamage = applyMod4096(baseDamage, 3072); // 0.75x
  }

  // 2. Weather modifier
  if (weather === 'sun') {
    if (moveType === 'Fire') baseDamage = applyMod4096(baseDamage, 6144);
    else if (moveType === 'Water') baseDamage = applyMod4096(baseDamage, 2048);
  } else if (weather === 'rain') {
    if (moveType === 'Water') baseDamage = applyMod4096(baseDamage, 6144);
    else if (moveType === 'Fire') baseDamage = applyMod4096(baseDamage, 2048);
  }

  // 3. Critical hit (1.5x in Gen 6+)
  if (crit) {
    baseDamage = applyMod4096(baseDamage, 6144);
  }

  // 4. Random factor: 16 discrete integer rolls 85..100
  const roll =
    fixedRoll !== undefined
      ? Math.max(85, Math.min(100, Math.round(fixedRoll)))
      : 85 + Math.min(15, Math.floor(rng() * 16));
  baseDamage = Math.floor((baseDamage * roll) / 100);

  // 5. STAB (1.5x or 2.0x Adaptability)
  if (attacker.types.includes(moveType)) {
    const stabMod = /adaptability/i.test(attacker.ability) ? 8192 : 6144;
    baseDamage = applyMod4096(baseDamage, stabMod);
  }

  // 6. Type effectiveness
  baseDamage = Math.floor(baseDamage * eff);

  // 7. Burn halving (Gen 6+ Facade, Guts e criticos ignoram a reducão por queimadura)
  if (!crit && attacker.status === 'burn' && isPhys && moveIdKey !== 'facade' && !/guts/i.test(attacker.ability)) {
    baseDamage = applyMod4096(baseDamage, 2048);
  }

  // 8. Final modifiers (Showdown 4096 chain)
  let finalMod = 4096;
  const chainFinal = (m4096: number) => {
    finalMod = Math.round((finalMod * m4096) / 4096);
  };
  if (crit && /sniper/i.test(attacker.ability)) chainFinal(6144); // extra 1.5x -> 2.25x total
  if (!ignoresAbility && /fluffy/i.test(defender.ability)) {
    if (moveType === 'Fire') chainFinal(8192);
    else if (makesContact) chainFinal(2048);
  }
  if (!ignoresAbility && /water bubble/i.test(defender.ability) && moveType === 'Fire') chainFinal(2048);
  if (!ignoresAbility && /(multiscale|shadow shield)/i.test(defender.ability) && defender.stats.hp === defender.stats.maxHp) {
    chainFinal(2048); // 0.5x
  }
  if (!ignoresAbility && /(solid rock|filter|prism armor)/i.test(defender.ability) && eff >= 2) {
    chainFinal(3072); // 0.75x
  }
  if (/tinted lens/i.test(attacker.ability) && eff < 1) {
    chainFinal(8192); // 2.0x
  }
  if (!ignoresAbility && /dry skin/i.test(defender.ability) && moveType === 'Fire') {
    chainFinal(5120); // 1.25x
  }
  if (!isZMove && !sheerForceActive && hasHeldItem(attacker.heldItem, 'lifeorb')) {
    chainFinal(5324); // 1.3x (Sheer Force substitui o boost do Life Orb)
  }
  if (eff >= 2 && hasHeldItem(attacker.heldItem, 'expertbelt')) {
    chainFinal(4915); // 1.2x
  }
  let consumedResistBerry: string | undefined;
  if (!/unnerve/i.test(attacker.ability) && getResistBerryMatch(defender.heldItem, moveType, eff)) {
    chainFinal(2048); // 0.5x
    consumedResistBerry = defender.heldItem;
  }
  if (isZMove && defenderProtected) {
    chainFinal(1024); // 0.25x
  }

  let damage = applyMod4096(baseDamage, finalMod);
  damage = Math.max(1, damage);

  // Bulletproof: imune a golpes de bola/bomba
  const BALL_BULLETPROOF_KEYS = new Set(['acidspray', 'aurasphere', 'barrage', 'beakblast', 'bulletseed', 'electroball', 'focusblast', 'gyroball', 'iceball', 'mistball', 'rockblast', 'seedbomb', 'shadowball', 'sludgebomb', 'weatherball', 'zapcannon']);
  if (!ignoresAbility && /bulletproof/i.test(defender.ability) && BALL_BULLETPROOF_KEYS.has(moveIdKey)) {
    damage = 0;
  }

  return {
    damage,
    eff,
    crit,
    makesContact,
    ignoresAbility,
    hasSecondary,
    sheerForceActive,
    moveType,
    movePower,
    consumedResistBerry,
  };
}

export function calculateShowdownDamageRange(input: Omit<DamageCalcInput, 'fixedRoll' | 'forceCrit' | 'rng'>): {
  min: number;
  max: number;
  critMin: number;
  critMax: number;
  eff: number;
  makesContact: boolean;
} {
  const minRes = calculateShowdownDamage({ ...input, fixedRoll: 85, forceCrit: false });
  const maxRes = calculateShowdownDamage({ ...input, fixedRoll: 100, forceCrit: false });
  const critMinRes = calculateShowdownDamage({ ...input, fixedRoll: 85, forceCrit: true });
  const critMaxRes = calculateShowdownDamage({ ...input, fixedRoll: 100, forceCrit: true });
  return {
    min: minRes.damage,
    max: maxRes.damage,
    critMin: critMinRes.damage,
    critMax: critMaxRes.damage,
    eff: minRes.eff,
    makesContact: minRes.makesContact,
  };
}
