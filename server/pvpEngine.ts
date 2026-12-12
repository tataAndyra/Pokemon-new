import type { WebSocket } from 'ws';
import {
  ALL_MOVES,
  NON_CONTACT_PHYSICAL_MOVE_KEYS,
  type TwoTurnSemiInvulnerable,
  canHitSemiInvulnerable,
  doesMoveMakeContact,
  getTwoTurnMoveConfig,
  protectsFromContactEffects,
} from '../src/data/moves.ts';
import fs from 'node:fs';
import path from 'node:path';
import { calculateShowdownDamage, CONFUSION_SELF_HIT_CHANCE, confusionSelfHitDamage, getConfusionChance, getSecondaryDropChance, getSecondaryStatusChance, getStatusDropDelta, isKnownHeldItem, rollConfusionTurns } from '../src/utils/battleCalc.ts';
import { scoreAiMoves, estimateAiDamagePct, type AiCombatantView, type AiBattleContext, type AiHazards, type AiScreens } from '../src/utils/battleAI.ts';
import {
  POKEMON_SPECIES,
  isMoveCompatibleWithZCrystal,
  resolveZMoveForMove,
} from '../src/data/pokemonData.ts';
import { getFactoryTeamForFormat } from '../src/data/factoryTeams.ts';
import {
  ALTERNATE_FORM_META,
  calculateStats,
  canPokemonMegaEvolve,
  createPokemonInstance,
  getTypeEffectiveness,
  isMegaStoneItem,
  isZCrystalItem,
} from '../src/data/typeChart.ts';
import { resolveSpriteFormId } from '../src/utils/sprites.ts';
import { DAILY_VERMILION_HOURS, TOURNAMENT_CATEGORIES } from '../src/utils/tournaments.ts';
import type { ElementType, Move, PokemonInstance, PokemonSpecies, StatBlock } from '../src/types/game.ts';
import type {
  PvpActiveRoomSummary,
  PvpBattleAction,
  PvpBattleLogEntry,
  PvpChallenge,
  PvpChatMessage,
  PvpClientMessage,
  PvpFormat,
  PvpGlobalAnnouncement,
  PvpLeaderboardEntry,
  PvpLobbySnapshot,
  PvpPlayerTournament,
  PvpPokemonView,
  PvpRoomStateView,
  PvpServerMessage,
  PvpSideView,
  PvpStatStages,
  PvpTournamentMatchView,
  PvpTurnAnimationEvent,
  PvpVermilionLobbyState,
  PvpVermilionScheduleSlot,
} from '../src/types/pvp.ts';

type WeatherKind = 'none' | 'sun' | 'rain' | 'sand' | 'hail';
type TerrainKind = 'none' | 'electric' | 'psychic' | 'grassy' | 'misty';

interface BattlePokemon extends PokemonInstance {
  stages: PvpStatStages;
  atkStage: number;
  isMega: boolean;
  megaApplied?: boolean;
  turnsActive: number;
  revealedMoves: Set<string>;
  baseTypes: [ElementType, ElementType?];
  baseAbility: string;
  megaAvailable?: boolean;
  megaName?: string;
  megaTypes?: [ElementType, ElementType?];
  megaAbility?: string;
  megaBoost?: Partial<StatBlock>;
  stanceForm?: 'shield' | 'blade';
  battleBondActive?: boolean;
  primalReverted?: boolean;
  formId?: number;
  formName?: string;
  disguiseBroken?: boolean;
  illusionActive?: boolean;
  flashFireBoosted?: boolean;
  unburdenActive?: boolean;
  sleepTurns?: number;
  toxicCounter?: number;
  confusedTurns?: number;
  seededBySide?: 'p1' | 'p2';
  rampageMoveId?: string;
  rampageTurnsLeft?: number;
  recharging?: boolean;
  focusSashUsed?: boolean;
  sitrusUsed?: boolean;
  balloonPopped?: boolean;
  substituteHp?: number;
  perishTurns?: number;
  guardProtected?: boolean;
  guardKind?: 'protect' | 'king_shield' | 'wide_guard' | 'quick_guard';
  flinchedD?: boolean;
  redirecting?: boolean;
  wideGuard?: boolean;
  quickGuard?: boolean;
  helpingHandBoost?: boolean;
  enteredBattle?: boolean;
  tauntTurns?: number;
  encoredMoveId?: string;
  encoredTurns?: number;
  endureActive?: boolean;
  destinyBond?: boolean;
  lastMoveId?: string;
  dmgTakenPhysTurn?: number;
  dmgTakenSpecTurn?: number;
  choiceLockedMoveId?: string;
  chargingMove?: {
    moveId: string;
    moveName: string;
    moveIndex: number;
    semiInvulnerable: TwoTurnSemiInvulnerable | null;
  };
}

interface BattleSide {
  clientId: string;
  name: string;
  elo: number;
  activeIdx: number;
  megaUsed: boolean;
  zUsed: boolean;
  stealthRock: boolean;
  spikes: number;
  toxicSpikes: number;
  stickyWeb: boolean;
  reflectTurns: number;
  lightScreenTurns: number;
  tailwindTurns: number;
  pendingWishHeal?: boolean;
  pendingBatonPass?: { stages: PvpStatStages; substituteHp: number; perishTurns: number };
  safeguardTurns: number;
  mistTurns: number;
  protectedThisTurn: boolean;
  protectedKind?: 'protect' | 'king_shield';
  protectStreak: number;
  flinched: boolean;
  actedThisTurn?: boolean;
  plannedMoveForTurn?: Move | null;
  plannedWasZMove?: boolean;
  plannedMovesD?: (Move | null)[];
  switchReason?: 'faint' | 'pivot';
  active2Idx: number;
  bringIdxs?: number[];
  needsSwitchSlots?: number[];
  pendingPivotSlotD?: number;
  team: BattlePokemon[];
  pendingAction: PvpBattleAction | null;
  pendingActionsD?: (PvpBattleAction | null)[];
  needsSwitch: boolean;
  connected: boolean;
}

interface DoublesStep {
  sideKey: 'p1' | 'p2';
  slot: 0 | 1;
  act: Extract<PvpBattleAction, { type: 'move' }>;
}

interface PendingTurnStep {
  sideKey: 'p1' | 'p2';
  act: Extract<PvpBattleAction, { type: 'move' }>;
}

interface PendingTurnState {
  remainingAttackers: PendingTurnStep[];
  runEndOfTurnAfter: boolean;
}

interface TournamentRef {
  kind: 'player' | 'vermilion';
  tournamentId: string;
  matchId: string;
  rewardPvpPoints?: number;
  rewardElo?: number;
}

interface BattleRoom {
  roomId: string;
  format: PvpFormat;
  ranked: boolean;
  isPrivate: boolean;
  isAiRoom?: boolean;
  privateCode?: string;
  tournamentTitle?: string;
  tournamentRef?: TournamentRef;
  pvpPointsAwarded?: number;
  phase: 'team_preview' | 'battle' | 'forced_switch' | 'finished';
  turn: number;
  turnDeadline: number;
  weather: { kind: WeatherKind; turns: number };
  terrain: { kind: TerrainKind; turns: number };
  p1: BattleSide;
  p2: BattleSide;
  pendingTurn?: PendingTurnState;
  pendingDoublesQueue?: DoublesStep[] | null;
  spectators: Set<string>;
  logs: PvpBattleLogEntry[];
  chat: PvpChatMessage[];
  lastEvents: PvpTurnAnimationEvent[];
  winnerSide?: 'p1' | 'p2';
  winReason?: string;
  eloChange?: {
    p1Delta: number;
    p2Delta: number;
    p1NewElo: number;
    p2NewElo: number;
  };
  rematch: { p1: boolean; p2: boolean };
  timer?: ReturnType<typeof setTimeout>;
  aiTimer?: ReturnType<typeof setTimeout>;
}

const MEGA_ABILITY_BY_SPECIES: Record<number, string> = {
  3: 'Thick Fat',
  6: 'Tough Claws',
  9: 'Mega Launcher',
  65: 'Trace',
  94: 'Shadow Tag',
  115: 'Parental Bond',
  127: 'Aerilate',
  130: 'Mold Breaker',
  142: 'Tough Claws',
  150: 'Steadfast',
  181: 'Mold Breaker',
  212: 'Technician',
  214: 'Skill Link',
  229: 'Solar Power',
  248: 'Sand Stream',
  254: 'Lightning Rod',
  257: 'Speed Boost',
  260: 'Swift Swim',
  282: 'Pixilate',
  302: 'Magic Bounce',
  303: 'Huge Power',
  306: 'Filter',
  308: 'Pure Power',
  310: 'Intimidate',
  359: 'Magic Bounce',
  373: 'Aerilate',
  376: 'Tough Claws',
  384: 'Air Lock',
  428: 'Scrappy',
  445: 'Sand Force',
  448: 'Adaptability',
  475: 'Inner Focus',
};

function resolveMegaFormConfig(
  sp: PokemonSpecies,
  heldItem?: string
): {
  megaAvailable: boolean;
  megaName?: string;
  megaTypes?: [ElementType, ElementType?];
  megaBoost?: Partial<StatBlock>;
  megaAbility?: string;
} {
  if (!sp.megaAvailable) {
    return { megaAvailable: false };
  }
  const itemLower = (heldItem || '').toLowerCase();
  if (sp.id === 6 && itemLower.includes('charizardite y')) {
    return {
      megaAvailable: true,
      megaName: 'Mega Charizard Y',
      megaTypes: ['Fire', 'Flying'],
      megaBoost: { atk: 20, spa: 50, spd: 30 },
      megaAbility: 'Drought',
    };
  }
  if (sp.id === 6) {
    return {
      megaAvailable: true,
      megaName: 'Mega Charizard X',
      megaTypes: ['Fire', 'Dragon'],
      megaBoost: { atk: 46, def: 33, spa: 21 },
      megaAbility: 'Tough Claws',
    };
  }
  if (sp.id === 150 && itemLower.includes('mewtwonite y')) {
    return {
      megaAvailable: true,
      megaName: 'Mega Mewtwo Y',
      megaTypes: ['Psychic'],
      megaBoost: { atk: 40, def: -20, spa: 40, spd: 30, spe: 10 },
      megaAbility: 'Insomnia',
    };
  }
  if (sp.id === 150 && itemLower.includes('mewtwonite x')) {
    return {
      megaAvailable: true,
      megaName: 'Mega Mewtwo X',
      megaTypes: ['Psychic', 'Fighting'],
      megaBoost: { atk: 80, def: 10, spd: 10 },
      megaAbility: 'Steadfast',
    };
  }
  return {
    megaAvailable: true,
    megaName: sp.megaName,
    megaTypes: sp.megaTypes ? [...sp.megaTypes] : undefined,
    megaBoost: sp.megaBoost ? { ...sp.megaBoost } : undefined,
    megaAbility: MEGA_ABILITY_BY_SPECIES[sp.id] || sp.ability,
  };
}

function emptyStages(): PvpStatStages {
  return { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
}

function stageMultiplier(stage: number): number {
  const s = clamp(stage, -6, 6);
  return s >= 0 ? (2 + s) / 2 : 2 / (2 - s);
}

/** Espécies banidas do OU (e abaixo) na Gen7 SM — formato Ubers/Randbat escapam. */
const OU_BANNED_SPECIES = new Set([
  150, 249, 250, 257, 382, 383, 384, 386, 483, 484, 487, 491, 493, 578, 643, 644, 649, 681, 716, 717, 791, 792, 800, 802,
]);

/** Valida o time para o formato (Gen7 SM). Retorna a mensagem de erro ou null. */
function validateTeamForFormat(team: unknown[], format: PvpFormat): string | null {
  if (format === 'ubers' || format === 'random' || format === 'doubles') return null;
  const list = Array.isArray(team) ? team : [];
  for (const raw of list.slice(0, 6)) {
    const spId = (raw as { speciesId?: number })?.speciesId;
    const sp = POKEMON_SPECIES.find((s) => s.id === spId);
    if (!sp) continue;
    if (format === 'lc') {
      if (!sp.evolvesTo) return `${sp.name} não é legal em LC (apenas primeiro estágio de evolução).`;
      continue;
    }
    if (OU_BANNED_SPECIES.has(sp.id)) return `${sp.name} é banido neste formato (Gen7 SM).`;
  }
  return null;
}

function normalizeMoveKey(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Chave canônica do held item: aceita id ('choiceband') E nome ('Choice Band'). */
function itemKeyFn(raw: string | undefined): string {
  return (raw || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}
function hasItemKeyFn(raw: string | undefined, ...keys: string[]): boolean {
  const k = itemKeyFn(raw);
  return k.length > 0 && keys.some((x) => itemKeyFn(x) === k);
}

function resolveCanonicalMove(raw: Move): Move {
  const key = normalizeMoveKey(raw.id || raw.name || '');
  const canonical =
    ALL_MOVES[key] ||
    Object.values(ALL_MOVES).find((m) => normalizeMoveKey(m.name) === normalizeMoveKey(raw.name || ''));

  if (canonical) {
    const isNonContact =
      canonical.category !== 'physical' ||
      canonical.makesContact === false ||
      NON_CONTACT_PHYSICAL_MOVE_KEYS.has(normalizeMoveKey(canonical.id)) ||
      NON_CONTACT_PHYSICAL_MOVE_KEYS.has(normalizeMoveKey(canonical.name));
    return {
      ...canonical,
      // Hidden Power: tipo derivado dos IVs no prepareBattleTeam precisa sobreviver à resolução
      ...(canonical.id === 'hiddenpower' && raw.type && raw.type !== 'Normal' ? { type: raw.type } : {}),
      makesContact: isNonContact ? false : canonical.makesContact,
      pp: canonical.maxPp,
    };
  }

  const lower = (raw.name || raw.id || '').toLowerCase();
  let effect = raw.effect;
  let priority = raw.priority;
  let category = raw.category;
  let power = raw.power;

  if (!effect) {
    if (/(u-turn|uturn|volt switch|parting shot|baton pass)/.test(lower)) effect = 'pivot';
    else if (/king'?s shield/.test(lower)) {
      effect = 'king_shield';
      priority = 4;
      category = 'status';
      power = 0;
    } else if (/(protect|detect|spiky shield|baneful bunker)/.test(lower)) {
      effect = 'protect';
      priority = 4;
      category = 'status';
      power = 0;
    } else if (/stealth rock/.test(lower)) {
      effect = 'stealth_rock';
      category = 'status';
      power = 0;
    } else if (/toxic spikes/.test(lower)) {
      effect = 'toxic_spikes';
      category = 'status';
      power = 0;
    } else if (/\bspikes\b/.test(lower)) {
      effect = 'spikes';
      category = 'status';
      power = 0;
    } else if (/sticky web/.test(lower)) {
      effect = 'sticky_web';
      category = 'status';
      power = 0;
    } else if (/defog/.test(lower)) {
      effect = 'defog';
      category = 'status';
      power = 0;
    } else if (/rapid spin/.test(lower)) {
      effect = 'rapid_spin';
    } else if (/knock off/.test(lower)) {
      effect = 'knock_off';
    } else if (/(giga drain|drain punch|leech life|oblivion wing|horn leech|absorb)/.test(lower)) {
      effect = 'drain';
    } else if (/(flare blitz|brave bird|wild charge|double-edge|wood hammer)/.test(lower)) {
      effect = 'recoil';
    } else if (/(high jump kick|jump kick)/.test(lower)) {
      effect = 'crash';
    } else if (/(draco meteor|overheat|leaf storm)/.test(lower)) {
      effect = 'drop_self_spa';
    } else if (/close combat|dragon ascent/.test(lower)) {
      effect = 'drop_self_def_spd';
    } else if (/superpower/.test(lower)) {
      effect = 'drop_self_atk';
    } else if (/dragon dance/.test(lower)) {
      effect = 'buff_dd';
    } else if (/calm mind/.test(lower)) {
      effect = 'buff_cm';
    } else if (/geomancy/.test(lower)) {
      effect = 'buff_geomancy';
    } else if (/quiver dance/.test(lower)) {
      effect = 'buff_qd';
    } else if (/shell smash/.test(lower)) {
      effect = 'buff_smash';
    } else if (/electric terrain/.test(lower)) {
      effect = 'electric_terrain';
    } else if (/psychic terrain/.test(lower)) {
      effect = 'psychic_terrain';
    } else if (/grassy terrain/.test(lower)) {
      effect = 'grassy_terrain';
    } else if (/misty terrain/.test(lower)) {
      effect = 'misty_terrain';
    } else if (/sunny day/.test(lower)) {
      effect = 'weather_sun';
    } else if (/rain dance/.test(lower)) {
      effect = 'weather_rain';
    } else if (/sandstorm/.test(lower)) {
      effect = 'weather_sand';
    } else if (/bulk up/.test(lower)) {
      effect = 'buff_bulk';
    } else if (/nasty plot/.test(lower)) {
      effect = 'buff_nasty';
    } else if (/(air slash|iron head|rock slide|icicle crash|zen headbutt|fake out|bite)/.test(lower)) {
      effect = 'flinch';
    }
  }

  const isNonContact =
    category !== 'physical' ||
    raw.makesContact === false ||
    NON_CONTACT_PHYSICAL_MOVE_KEYS.has(key) ||
    NON_CONTACT_PHYSICAL_MOVE_KEYS.has(normalizeMoveKey(raw.name || ''));

  return {
    ...raw,
    effect,
    priority,
    category,
    power,
    makesContact: isNonContact ? false : raw.makesContact,
    pp: raw.maxPp || raw.pp || 15,
    maxPp: raw.maxPp || raw.pp || 15,
  };
}

interface ConnectedClient {
  clientId: string;
  ws: WebSocket;
  name: string;
  uid?: string;
  authVerified: boolean;
  elo: number;
  pvpPoints: number;
  wins: number;
  losses: number;
  status: 'lobby' | 'queue' | 'battle' | 'vermilion_lobby';
  queueFormat?: PvpFormat;
  queueTeam?: PokemonInstance[];
  roomId?: string;
}

interface PrivateWaitingRoom {
  code: string;
  hostId: string;
  format: PvpFormat;
  team: PokemonInstance[];
  createdAt: number;
}

interface InternalPlayerTournament extends PvpPlayerTournament {
  teamSnapshots: Map<string, PokemonInstance[]>;
}

const RANDOM_POOL_IDS = [
  3, 6, 9, 25, 94, 130, 131, 149, 160, 181, 212, 214, 248, 254, 282, 350, 376,
  392, 405, 445, 448, 571, 635, 637, 658, 663, 681, 700, 724, 733, 745, 778,
];

const AI_CLIENT_ID = 'ai-master';

/** Habilidades de forma especiais — válidas apenas na espécie canônica (inertes fora dela). */
const SPECIAL_FORM_ABILITIES: Record<number, string[]> = {
  555: ['zen mode'],
  658: ['battle bond'],
  681: ['stance change'],
  746: ['schooling'],
  773: ['rks system'],
  774: ['shields down'],
  777: ['comatose'],
  778: ['disguise'],
};

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function formatLabel(format: PvpFormat): string {
  switch (format) {
    case 'ou':
      return 'OU Competitivo Nv.100';
    case 'ubers':
      return 'Ubers Nv.100';
    case 'uu':
      return 'UU Competitivo Nv.100';
    case 'ru':
      return 'RU Competitivo Nv.100';
    case 'nu':
      return 'NU Competitivo Nv.100';
    case 'lc':
      return 'Little Cup (LC) Nv.5';
    case 'doubles':
      return 'Doubles 6v6 Nv.100';
    default:
      return 'Random Battle Nv.100';
  }
}

export class PvpServerEngine {
  private clients = new Map<string, ConnectedClient>();
  private rooms = new Map<string, BattleRoom>();
  private privateWaiting = new Map<string, PrivateWaitingRoom>();
  private challenges = new Map<string, PvpChallenge>();
  private ladder = new Map<string, PvpLeaderboardEntry>();
  private playerTournaments = new Map<string, InternalPlayerTournament>();
  private announcements: PvpGlobalAnnouncement[] = [];

  // Official Daily Vermilion Tournament state (3x/day, real players ONLY)
  private vermilionRegistered = new Map<string, { clientId: string; name: string; elo: number; pvpPoints: number; team: PokemonInstance[] }>();
  private vermilionPhase: PvpVermilionLobbyState['phase'] = 'waiting_window';
  private vermilionRound = 0;
  private vermilionMatches: PvpTournamentMatchView[] = [];
  private vermilionLastOutcome: string | undefined;
  private vermilionLastWinnerName: string | undefined;
  private vermilionActiveSlotKey = '';
  private vermilionProcessedSlots = new Set<string>();
  private vermilionAnnouncedKeys = new Set<string>();
  private vermilionLastPeriodicAnnouncement = 0;
  private schedulerInterval?: ReturnType<typeof setInterval>;
  private rng: () => number;
  private authVerifier?: (idToken: string) => Promise<{ uid: string } | null>;
  private persistLadderPath?: string;
  private ladderSaveTimer?: ReturnType<typeof setTimeout>;

  constructor(options?: {
    skipScheduler?: boolean;
    rng?: () => number;
    authVerifier?: (idToken: string) => Promise<{ uid: string } | null>;
    persistLadderPath?: string;
  }) {
    this.rng = options?.rng || Math.random;
    this.authVerifier = options?.authVerifier;
    this.persistLadderPath = options?.persistLadderPath;
    if (this.persistLadderPath) this.loadPersistedLadder();
    if (!options?.skipScheduler) {
      this.startVermilionScheduler();
    }
  }

  public dispose(): void {
    if (this.schedulerInterval) {
      clearInterval(this.schedulerInterval);
      this.schedulerInterval = undefined;
    }
    for (const room of this.rooms.values()) {
      if (room.timer) clearTimeout(room.timer);
      if (room.aiTimer) clearTimeout(room.aiTimer);
    }
    this.rooms.clear();
  }

  private getDayOfYear(d: Date): number {
    const start = new Date(d.getFullYear(), 0, 0);
    const diff = d.getTime() - start.getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24));
  }

  private buildScheduleForDate(baseDate: Date): PvpVermilionScheduleSlot[] {
    const dayOfYear = this.getDayOfYear(baseDate);
    return DAILY_VERMILION_HOURS.map((hour, slotIndex) => {
      const cat = TOURNAMENT_CATEGORIES[(dayOfYear * 3 + slotIndex) % TOURNAMENT_CATEGORIES.length];
      const start = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), hour, 0, 0, 0);
      const startsAt = start.getTime();
      const lobbyOpensAt = startsAt - 20 * 60 * 1000;
      return {
        slotIndex,
        hour,
        format: cat.id,
        tierLabel: cat.tier,
        level: cat.level,
        rewardPvpPoints: cat.rewardPvpPoints,
        rewardElo: cat.rewardElo,
        startsAt,
        lobbyOpensAt,
      };
    });
  }

  private getScheduleContext(now = Date.now()): {
    currentSlot: PvpVermilionScheduleSlot;
    dailySchedule: PvpVermilionScheduleSlot[];
    slotKey: string;
  } {
    const nowDate = new Date(now);
    const todaySlots = this.buildScheduleForDate(nowDate);
    const upcomingToday = todaySlots.find((s) => now < s.startsAt + 3 * 60 * 1000 && !this.vermilionProcessedSlots.has(this.slotKeyFor(s)));

    if (upcomingToday) {
      return {
        currentSlot: upcomingToday,
        dailySchedule: todaySlots,
        slotKey: this.slotKeyFor(upcomingToday),
      };
    }

    const tomorrowDate = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate() + 1);
    const tomorrowSlots = this.buildScheduleForDate(tomorrowDate);
    return {
      currentSlot: tomorrowSlots[0],
      dailySchedule: todaySlots,
      slotKey: this.slotKeyFor(tomorrowSlots[0]),
    };
  }

  private slotKeyFor(slot: PvpVermilionScheduleSlot): string {
    const d = new Date(slot.startsAt);
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}-${slot.hour}`;
  }

  private startVermilionScheduler(): void {
    this.tickVermilionScheduler();
    this.schedulerInterval = setInterval(() => this.tickVermilionScheduler(), 5000);
  }

  private emitGlobalAnnouncement(
    text: string,
    kind: PvpGlobalAnnouncement['kind']
  ): void {
    const now = Date.now();
    this.vermilionLastPeriodicAnnouncement = now;
    const announcement: PvpGlobalAnnouncement = {
      id: uid('ann'),
      text,
      kind,
      createdAt: now,
    };
    this.announcements.push(announcement);
    if (this.announcements.length > 25) {
      this.announcements = this.announcements.slice(-25);
    }
    for (const cid of this.clients.keys()) {
      this.sendToClient(cid, { type: 'chat:announcement', announcement });
    }
  }

  private tickVermilionScheduler(): void {
    const now = Date.now();
    const { currentSlot, slotKey } = this.getScheduleContext(now);
    if (this.vermilionActiveSlotKey !== slotKey && this.vermilionPhase !== 'in_progress') {
      this.vermilionActiveSlotKey = slotKey;
      this.vermilionPhase = now >= currentSlot.lobbyOpensAt ? 'registration_open' : 'waiting_window';
    }

    // Periodic global chat reminder every 1 hour while waiting or open
    if (now - this.vermilionLastPeriodicAnnouncement >= 60 * 60 * 1000 && this.vermilionPhase !== 'in_progress') {
      this.vermilionLastPeriodicAnnouncement = now;
      const minsLeft = Math.max(1, Math.ceil((currentSlot.startsAt - now) / 60000));
      const hourText = `${String(currentSlot.hour).padStart(2, '0')}:00`;
      this.emitGlobalAnnouncement(
        `[Torneio Vermilion · ${currentSlot.tierLabel} Nv.${currentSlot.level}] Próxima edição oficial às ${hourText} (em ~${minsLeft} min)! Vá até a Arena de Torneios em Vermilion City para entrar no lobby. Prêmio: +${currentSlot.rewardPvpPoints} Pontos PvP.`,
        now >= currentSlot.lobbyOpensAt ? 'vermilion_open' : 'vermilion_reminder'
      );
    }

    // Open registration announcement at lobbyOpensAt
    const openKey = `${slotKey}:open`;
    if (now >= currentSlot.lobbyOpensAt && now < currentSlot.startsAt && !this.vermilionAnnouncedKeys.has(openKey)) {
      this.vermilionAnnouncedKeys.add(openKey);
      if (this.vermilionPhase !== 'in_progress') {
        this.vermilionPhase = 'registration_open';
      }
      const hourText = `${String(currentSlot.hour).padStart(2, '0')}:00`;
      this.emitGlobalAnnouncement(
        `[Torneio Vermilion ABREU!] Lobby aberto para o torneio ${currentSlot.tierLabel} (Nv.${currentSlot.level}) das ${hourText}! Vá ao prédio Arena de Torneios em Vermilion City para competir (somente jogadores).`,
        'vermilion_open'
      );
      this.broadcastLobbyAll();
    }

    // Start check at scheduled hour
    if (
      now >= currentSlot.startsAt &&
      !this.vermilionProcessedSlots.has(slotKey) &&
      this.vermilionPhase !== 'in_progress'
    ) {
      this.vermilionProcessedSlots.add(slotKey);
      this.tryStartVermilionTournament(currentSlot, slotKey);
    }
  }

  private tryStartVermilionTournament(slot: PvpVermilionScheduleSlot, _slotKey: string): void {
    // Filter still-connected registered players who are not inside another active match
    const entrants = Array.from(this.vermilionRegistered.values()).filter((p) => {
      const c = this.clients.get(p.clientId);
      return Boolean(c && c.status !== 'battle');
    });

    if (entrants.length < 2) {
      for (const e of entrants) {
        const c = this.clients.get(e.clientId);
        if (c && c.status === 'vermilion_lobby') c.status = 'lobby';
      }
      this.vermilionRegistered.clear();
      this.vermilionPhase = 'insufficient_players';
      this.vermilionRound = 0;
      this.vermilionMatches = [];
      this.vermilionLastOutcome = `Torneio ${slot.tierLabel} das ${String(slot.hour).padStart(2, '0')}:00 cancelado: jogadores insuficientes (${entrants.length}/2 mínimos). Aguardando o próximo horário oficial.`;
      this.emitGlobalAnnouncement(
        `[Torneio Vermilion] ${this.vermilionLastOutcome}`,
        'vermilion_canceled'
      );
      this.broadcastLobbyAll();
      return;
    }

    this.vermilionPhase = 'in_progress';
    this.vermilionRound = 1;
    this.vermilionLastOutcome = undefined;
    this.vermilionMatches = this.buildBracketRound(entrants.map((e) => ({ clientId: e.clientId, name: e.name })), 1);

    this.emitGlobalAnnouncement(
      `[Torneio Vermilion INICIADO!] ${entrants.length} treinadores competem agora em ${slot.tierLabel} (Nv.${slot.level})!`,
      'vermilion_start'
    );

    this.launchReadyTournamentMatches('vermilion', 'vermilion-official', slot.format, `Torneio Vermilion · ${slot.tierLabel}`, slot.rewardPvpPoints, slot.rewardElo);
    this.broadcastLobbyAll();
  }

  private buildBracketRound(
    players: { clientId: string; name: string }[],
    round: number
  ): PvpTournamentMatchView[] {
    const shuffled = [...players].sort(() => Math.random() - 0.5);
    const matches: PvpTournamentMatchView[] = [];
    for (let i = 0; i < shuffled.length; i += 2) {
      const p1 = shuffled[i];
      const p2 = shuffled[i + 1];
      if (!p2) {
        matches.push({
          matchId: uid('tm'),
          round,
          p1Id: p1.clientId,
          p1Name: p1.name,
          winnerId: p1.clientId,
          winnerName: p1.name,
        });
      } else {
        matches.push({
          matchId: uid('tm'),
          round,
          p1Id: p1.clientId,
          p1Name: p1.name,
          p2Id: p2.clientId,
          p2Name: p2.name,
        });
      }
    }
    return matches;
  }

  private launchReadyTournamentMatches(
    kind: 'player' | 'vermilion',
    tournamentId: string,
    format: PvpFormat,
    title: string,
    rewardPvpPoints?: number,
    rewardElo?: number
  ): void {
    const matches =
      kind === 'vermilion'
        ? this.vermilionMatches
        : this.playerTournaments.get(tournamentId)?.matches || [];
    const currentRound =
      kind === 'vermilion'
        ? this.vermilionRound
        : this.playerTournaments.get(tournamentId)?.round || 1;

    for (const m of matches) {
      if (m.round !== currentRound || m.winnerId || m.roomId || !m.p2Id) continue;
      const c1 = this.clients.get(m.p1Id);
      const c2 = this.clients.get(m.p2Id);
      if (!c1 && !c2) continue;
      if (!c1) {
        m.winnerId = m.p2Id;
        m.winnerName = m.p2Name;
        continue;
      }
      if (!c2) {
        m.winnerId = m.p1Id;
        m.winnerName = m.p1Name;
        continue;
      }
      if (kind === 'vermilion') {
        const reg1 = this.vermilionRegistered.get(c1.clientId);
        const reg2 = this.vermilionRegistered.get(c2.clientId);
        if (reg1) c1.queueTeam = reg1.team;
        if (reg2) c2.queueTeam = reg2.team;
      } else {
        const pt = this.playerTournaments.get(tournamentId);
        if (pt) {
          c1.queueTeam = pt.teamSnapshots.get(c1.clientId) || c1.queueTeam;
          c2.queueTeam = pt.teamSnapshots.get(c2.clientId) || c2.queueTeam;
        }
      }

      const roomId = this.createRoom(c1, c2, format, {
        isPrivate: false,
        ranked: kind === 'vermilion',
        tournamentTitle: `${title} · Rodada ${currentRound}`,
        tournamentRef: {
          kind,
          tournamentId,
          matchId: m.matchId,
          rewardPvpPoints,
          rewardElo,
        },
      });
      m.roomId = roomId;
    }

    this.checkAdvanceTournamentRound(kind, tournamentId);
  }

  private onTournamentMatchFinished(ref: TournamentRef, winnerClientId: string, winnerName: string): void {
    const matches =
      ref.kind === 'vermilion'
        ? this.vermilionMatches
        : this.playerTournaments.get(ref.tournamentId)?.matches;
    if (!matches) return;

    const match = matches.find((m) => m.matchId === ref.matchId);
    if (!match || match.winnerId) return;
    match.winnerId = winnerClientId;
    match.winnerName = winnerName;

    this.checkAdvanceTournamentRound(ref.kind, ref.tournamentId);
  }

  private checkAdvanceTournamentRound(kind: 'player' | 'vermilion', tournamentId: string): void {
    if (kind === 'vermilion') {
      const roundMatches = this.vermilionMatches.filter((m) => m.round === this.vermilionRound);
      if (roundMatches.length === 0 || roundMatches.some((m) => !m.winnerId)) {
        this.broadcastLobbyAll();
        return;
      }
      const winners = roundMatches
        .filter((m) => m.winnerId && m.winnerName)
        .map((m) => ({ clientId: m.winnerId!, name: m.winnerName! }));

      if (winners.length <= 1) {
        const champ = winners[0];
        const ctx = this.getScheduleContext();
        const pts = ctx.currentSlot.rewardPvpPoints;
        const eloBonus = ctx.currentSlot.rewardElo;
        if (champ) {
          const client = this.clients.get(champ.clientId);
          if (client) {
            client.pvpPoints += pts;
            client.elo += eloBonus;
            this.syncLadderEntry(client);
          }
          this.vermilionLastWinnerName = champ.name;
          this.vermilionLastOutcome = `🏆 ${champ.name} venceu o Torneio Oficial de Vermilion (+${pts} Pontos PvP e +${eloBonus} ELO)!`;
          this.emitGlobalAnnouncement(
            `[Torneio Vermilion] 🏆 ${champ.name} sagrou-se CAMPEÃO e ganhou +${pts} Pontos PvP!`,
            'vermilion_winner'
          );
        }
        for (const reg of this.vermilionRegistered.values()) {
          const c = this.clients.get(reg.clientId);
          if (c && c.status === 'vermilion_lobby') c.status = 'lobby';
        }
        this.vermilionRegistered.clear();
        this.vermilionPhase = 'finished';
        this.broadcastLobbyAll();
        return;
      }

      this.vermilionRound += 1;
      const nextMatches = this.buildBracketRound(winners, this.vermilionRound);
      this.vermilionMatches.push(...nextMatches);
      const ctx = this.getScheduleContext();
      this.launchReadyTournamentMatches(
        'vermilion',
        'vermilion-official',
        ctx.currentSlot.format,
        `Torneio Vermilion · ${ctx.currentSlot.tierLabel}`,
        ptsForSlot(ctx.currentSlot),
        ctx.currentSlot.rewardElo
      );
      this.broadcastLobbyAll();
      return;
    }

    const pt = this.playerTournaments.get(tournamentId);
    if (!pt || pt.status !== 'running') return;
    const roundMatches = pt.matches.filter((m) => m.round === pt.round);
    if (roundMatches.length === 0 || roundMatches.some((m) => !m.winnerId)) {
      this.broadcastLobbyAll();
      return;
    }

    const winners = roundMatches
      .filter((m) => m.winnerId && m.winnerName)
      .map((m) => ({ clientId: m.winnerId!, name: m.winnerName! }));

    if (winners.length <= 1) {
      const champ = winners[0];
      pt.status = 'finished';
      pt.winnerName = champ?.name;
      if (champ) {
        const c = this.clients.get(champ.clientId);
        if (c) {
          c.pvpPoints += 40;
          this.syncLadderEntry(c);
        }
        this.emitGlobalAnnouncement(
          `[Torneio de Jogadores · ${pt.title}] 🏆 ${champ.name} venceu o torneio!`,
          'vermilion_winner'
        );
      }
      this.broadcastLobbyAll();
      return;
    }

    pt.round += 1;
    const nextMatches = this.buildBracketRound(winners, pt.round);
    pt.matches.push(...nextMatches);
    this.launchReadyTournamentMatches('player', pt.id, pt.format, pt.title);
    this.broadcastLobbyAll();
  }

  public registerConnection(ws: WebSocket): string {
    const clientId = uid('plr');
    const client: ConnectedClient = {
      clientId,
      ws,
      name: `Treinador-${clientId.slice(-4)}`,
      authVerified: false,
      elo: 1200,
      pvpPoints: 0,
      wins: 0,
      losses: 0,
      status: 'lobby',
    };
    this.clients.set(clientId, client);
    this.sendToClient(clientId, { type: 'lobby:state', lobby: this.buildLobbySnapshot(clientId) });
    return clientId;
  }

  public handleDisconnect(clientId: string): void {
    const client = this.clients.get(clientId);
    if (!client) return;

    this.vermilionRegistered.delete(clientId);

    for (const [tid, pt] of this.playerTournaments.entries()) {
      if (pt.status === 'open') {
        pt.participants = pt.participants.filter((p) => p.clientId !== clientId);
        pt.teamSnapshots.delete(clientId);
        if (pt.participants.length === 0) {
          this.playerTournaments.delete(tid);
        }
      }
    }

    for (const [code, waiting] of this.privateWaiting.entries()) {
      if (waiting.hostId === clientId) {
        this.privateWaiting.delete(code);
      }
    }

    for (const [cid, ch] of this.challenges.entries()) {
      if (ch.fromId === clientId || ch.toId === clientId) {
        this.challenges.delete(cid);
      }
    }

    if (client.roomId) {
      const room = this.rooms.get(client.roomId);
      if (room) {
        if (room.spectators.has(clientId)) {
          room.spectators.delete(clientId);
          this.broadcastRoomState(room);
        } else if (room.phase !== 'finished') {
          const side: 'p1' | 'p2' | null =
            room.p1.clientId === clientId ? 'p1' : room.p2.clientId === clientId ? 'p2' : null;
          if (side) {
            room[side].connected = false;
            const oppSide = side === 'p1' ? 'p2' : 'p1';
            this.addLog(room, `${room[side].name} desconectou da arena.`, 'system');
            this.finishMatch(room, oppSide, 'Desconexão do oponente');
          }
        }
      }
    }

    this.clients.delete(clientId);
    this.broadcastLobbyAll();
  }

  public handleMessage(clientId: string, raw: string): void {
    let msg: PvpClientMessage;
    try {
      msg = JSON.parse(raw) as PvpClientMessage;
    } catch {
      this.sendError(clientId, 'Mensagem WebSocket inválida.');
      return;
    }

    const client = this.clients.get(clientId);
    if (!client) return;

    if (this.authVerifier && !client.authVerified && msg.type !== 'auth:hello' && msg.type !== 'ping') {
      this.sendError(clientId, 'Entre na sua conta para jogar online.');
      return;
    }

    switch (msg.type) {
      case 'ping':
        this.sendToClient(clientId, { type: 'pong' });
        return;

      case 'auth:hello': {
        const finishHello = (verifiedUid?: string) => {
          const cleanName = (msg.name || '').trim().slice(0, 18) || client.name;
          client.name = cleanName;
          if (verifiedUid) {
            client.uid = verifiedUid;
            client.authVerified = true;
          }
          // Estatísticas vêm SEMPRE da escada do servidor — nunca do cliente.
          const existing = this.ladder.get(this.ladderKey(client));
          if (existing) {
            client.elo = existing.elo;
            client.pvpPoints = existing.pvpPoints;
            client.wins = existing.wins;
            client.losses = existing.losses;
          } else {
            client.elo = 1200;
            client.pvpPoints = 0;
            client.wins = 0;
            client.losses = 0;
          }
          if (this.isTrustedClient(client)) this.syncLadderEntry(client);
          this.broadcastLobbyAll();
        };
        if (this.authVerifier && !client.authVerified) {
          const token = typeof msg.idToken === 'string' ? msg.idToken : '';
          if (!token) {
            // Convidado (modo offline): sem token fica apenas no lobby até entrar na conta.
            finishHello();
            return;
          }
          void this.authVerifier(token).then((res) => {
            if (this.clients.get(clientId) !== client) return;
            if (!res) {
              this.sendError(clientId, 'Autenticação inválida. Entre na sua conta para jogar partidas classificadas.');
              return;
            }
            finishHello(res.uid);
          });
          return;
        }
        finishHello(client.uid);
        return;
      }

      case 'queue:join': {
        if (client.status === 'battle') {
          this.sendError(clientId, 'Finalize ou saia da sua batalha atual primeiro.');
          return;
        }
        const banErrQ = validateTeamForFormat(Array.isArray(msg.team) ? msg.team : [], msg.format);
        if (banErrQ) {
          this.sendError(clientId, banErrQ);
          return;
        }
        client.status = 'queue';
        client.queueFormat = msg.format;
        client.queueTeam = Array.isArray(msg.team) ? msg.team : [];
        this.tryMatchmake(clientId);
        this.broadcastLobbyAll();
        return;
      }

      case 'queue:leave': {
        if (client.status === 'queue') {
          client.status = 'lobby';
          client.queueFormat = undefined;
          client.queueTeam = undefined;
          this.broadcastLobbyAll();
        }
        return;
      }

      case 'ai:start': {
        if (client.status === 'battle') {
          const existingRoom = client.roomId ? this.rooms.get(client.roomId) : undefined;
          if (!existingRoom || existingRoom.phase === 'finished') {
            client.roomId = undefined;
            client.status = 'lobby';
          } else {
            this.sendError(clientId, 'Você já está em batalha.');
            return;
          }
        }
        const banErrAi = validateTeamForFormat(Array.isArray(msg.team) ? msg.team : [], msg.format);
        if (banErrAi) {
          this.sendError(clientId, banErrAi);
          return;
        }
        client.queueTeam = Array.isArray(msg.team) ? msg.team : [];
        this.createAiRoom(client, msg.format);
        return;
      }

      case 'challenge:send': {
        const target = this.clients.get(msg.toId);
        if (!target || target.clientId === clientId) {
          this.sendError(clientId, 'Treinador não encontrado.');
          return;
        }
        if (target.status === 'battle') {
          this.sendError(clientId, `${target.name} já está em batalha.`);
          return;
        }
        const banErrCh = validateTeamForFormat(Array.isArray(msg.team) ? msg.team : [], msg.format);
        if (banErrCh) {
          this.sendError(clientId, banErrCh);
          return;
        }
        const chId = uid('chg');
        client.queueTeam = Array.isArray(msg.team) ? msg.team : [];
        this.challenges.set(chId, {
          challengeId: chId,
          fromId: client.clientId,
          fromName: client.name,
          fromElo: client.elo,
          toId: target.clientId,
          toName: target.name,
          format: msg.format,
          ranked: Boolean(msg.ranked),
          createdAt: Date.now(),
        });
        this.broadcastLobbyAll();
        return;
      }

      case 'challenge:decline': {
        this.challenges.delete(msg.challengeId);
        this.broadcastLobbyAll();
        return;
      }

      case 'challenge:accept': {
        const ch = this.challenges.get(msg.challengeId);
        if (!ch || ch.toId !== clientId) {
          this.sendError(clientId, 'Desafio expirado ou inválido.');
          return;
        }
        const challenger = this.clients.get(ch.fromId);
        if (!challenger || challenger.status === 'battle') {
          this.challenges.delete(msg.challengeId);
          this.sendError(clientId, 'Desafiante não está mais disponível.');
          this.broadcastLobbyAll();
          return;
        }
        const banErrAcc = validateTeamForFormat(Array.isArray(msg.team) ? msg.team : [], ch.format);
        if (banErrAcc) {
          this.challenges.delete(msg.challengeId);
          this.sendError(clientId, banErrAcc);
          this.broadcastLobbyAll();
          return;
        }
        this.challenges.delete(msg.challengeId);
        client.queueTeam = Array.isArray(msg.team) ? msg.team : [];
        this.createRoom(challenger, client, ch.format, {
          isPrivate: false,
          ranked: ch.ranked,
        });
        return;
      }

      case 'room:create_private': {
        if (client.status === 'battle') {
          this.sendError(clientId, 'Você já está em batalha.');
          return;
        }
        const code = `PKM-${Math.floor(1000 + Math.random() * 9000)}`;
        this.privateWaiting.set(code, {
          code,
          hostId: clientId,
          format: msg.format,
          team: Array.isArray(msg.team) ? msg.team : [],
          createdAt: Date.now(),
        });
        this.sendToClient(clientId, {
          type: 'room:created_private',
          code,
          format: msg.format,
        });
        return;
      }

      case 'room:join_private': {
        const cleanCode = (msg.code || '').trim().toUpperCase();
        const waiting = this.privateWaiting.get(cleanCode);
        if (!waiting) {
          this.sendError(clientId, `Sala privada "${cleanCode}" não encontrada.`);
          return;
        }
        if (waiting.hostId === clientId) {
          this.sendError(clientId, 'Você já é o criador desta sala. Envie o código para outro jogador.');
          return;
        }
        const host = this.clients.get(waiting.hostId);
        if (!host || host.status === 'battle') {
          this.privateWaiting.delete(cleanCode);
          this.sendError(clientId, 'O criador da sala não está mais disponível.');
          return;
        }
        this.privateWaiting.delete(cleanCode);
        host.queueTeam = waiting.team;
        client.queueTeam = Array.isArray(msg.team) ? msg.team : [];
        this.createRoom(host, client, waiting.format, {
          isPrivate: true,
          ranked: false,
          privateCode: cleanCode,
        });
        return;
      }

      case 'tour:create': {
        if (client.status === 'battle') {
          this.sendError(clientId, 'Finalize sua batalha antes de criar um torneio.');
          return;
        }
        const title = (msg.title || '').trim().slice(0, 36) || `Copa ${client.name}`;
        const maxPlayers: 4 | 8 = msg.maxPlayers === 8 ? 8 : 4;
        const tId = uid('tour');
        const tour: InternalPlayerTournament = {
          id: tId,
          title,
          hostId: clientId,
          hostName: client.name,
          format: msg.format,
          maxPlayers,
          status: 'open',
          participants: [{ clientId, name: client.name, elo: client.elo }],
          round: 0,
          matches: [],
          createdAt: Date.now(),
          teamSnapshots: new Map([[clientId, Array.isArray(msg.team) ? msg.team : []]]),
        };
        this.playerTournaments.set(tId, tour);
        this.broadcastLobbyAll();
        return;
      }

      case 'tour:join': {
        const tour = this.playerTournaments.get(msg.tournamentId);
        if (!tour || tour.status !== 'open') {
          this.sendError(clientId, 'Torneio não encontrado ou já iniciado.');
          return;
        }
        if (tour.participants.some((p) => p.clientId === clientId)) return;
        if (tour.participants.length >= tour.maxPlayers) {
          this.sendError(clientId, 'Torneio já está lotado.');
          return;
        }
        tour.participants.push({ clientId, name: client.name, elo: client.elo });
        tour.teamSnapshots.set(clientId, Array.isArray(msg.team) ? msg.team : []);
        if (tour.participants.length >= tour.maxPlayers) {
          this.startPlayerTournament(tour);
        } else {
          this.broadcastLobbyAll();
        }
        return;
      }

      case 'tour:leave': {
        const tour = this.playerTournaments.get(msg.tournamentId);
        if (!tour || tour.status !== 'open') return;
        tour.participants = tour.participants.filter((p) => p.clientId !== clientId);
        tour.teamSnapshots.delete(clientId);
        if (tour.participants.length === 0) {
          this.playerTournaments.delete(tour.id);
        }
        this.broadcastLobbyAll();
        return;
      }

      case 'tour:start': {
        const tour = this.playerTournaments.get(msg.tournamentId);
        if (!tour || tour.status !== 'open') return;
        if (tour.hostId !== clientId) {
          this.sendError(clientId, 'Apenas o criador do torneio pode iniciar manualmente.');
          return;
        }
        if (tour.participants.length < 2) {
          this.sendError(clientId, 'São necessários pelo menos 2 jogadores reais para iniciar o torneio.');
          return;
        }
        this.startPlayerTournament(tour);
        return;
      }

      case 'vermilion:enter_lobby': {
        if (client.status === 'battle') {
          this.sendError(clientId, 'Finalize sua batalha antes de entrar no lobby de Vermilion.');
          return;
        }
        if (this.vermilionPhase === 'in_progress') {
          this.sendError(clientId, 'O Torneio Oficial de Vermilion já está em andamento. Aguarde a próxima edição.');
          return;
        }
        client.status = 'vermilion_lobby';
        client.queueTeam = Array.isArray(msg.team) ? msg.team : [];
        this.vermilionRegistered.set(clientId, {
          clientId,
          name: client.name,
          elo: client.elo,
          pvpPoints: client.pvpPoints,
          team: client.queueTeam,
        });
        if (this.vermilionPhase === 'insufficient_players' || this.vermilionPhase === 'finished') {
          const ctx = this.getScheduleContext();
          this.vermilionPhase = Date.now() >= ctx.currentSlot.lobbyOpensAt ? 'registration_open' : 'waiting_window';
        }
        this.broadcastLobbyAll();
        return;
      }

      case 'vermilion:update_team': {
        const existing = this.vermilionRegistered.get(clientId);
        if (existing) {
          existing.team = Array.isArray(msg.team) ? msg.team : existing.team;
          client.queueTeam = existing.team;
        }
        return;
      }

      case 'vermilion:leave_lobby': {
        this.vermilionRegistered.delete(clientId);
        if (client.status === 'vermilion_lobby') {
          client.status = 'lobby';
        }
        this.broadcastLobbyAll();
        return;
      }

      case 'room:spectate': {
        const room = this.rooms.get(msg.roomId);
        if (!room) {
          this.sendError(clientId, 'Sala não encontrada.');
          return;
        }
        if (room.p1.clientId !== clientId && room.p2.clientId !== clientId) {
          room.spectators.add(clientId);
          client.roomId = room.roomId;
          this.sendToClient(clientId, {
            type: 'room:state',
            state: this.buildRoomView(room, clientId),
          });
          this.broadcastRoomState(room);
          this.broadcastLobbyAll();
        }
        return;
      }

      case 'room:leave': {
        if (!client.roomId) return;
        const room = this.rooms.get(client.roomId);
        client.roomId = undefined;
        client.status = this.vermilionRegistered.has(clientId) ? 'vermilion_lobby' : 'lobby';
        if (room) {
          if (room.spectators.has(clientId)) {
            room.spectators.delete(clientId);
            this.broadcastRoomState(room);
          } else if (room.phase !== 'finished') {
            const side: 'p1' | 'p2' | null =
              room.p1.clientId === clientId ? 'p1' : room.p2.clientId === clientId ? 'p2' : null;
            if (side) {
              const opp = side === 'p1' ? 'p2' : 'p1';
              this.addLog(room, `${room[side].name} abandonou a partida.`, 'system');
              this.finishMatch(room, opp, 'Desistência');
            }
          }
          this.cleanupRoomIfEmpty(room);
        }
        this.broadcastLobbyAll();
        return;
      }

      case 'battle:action': {
        const room = this.rooms.get(msg.roomId);
        if (!room || room.phase === 'finished') return;
        const side: 'p1' | 'p2' | null =
          room.p1.clientId === clientId ? 'p1' : room.p2.clientId === clientId ? 'p2' : null;
        if (!side) return;
        this.handleBattleAction(room, side, msg.action);
        return;
      }

      case 'battle:chat': {
        const room = this.rooms.get(msg.roomId);
        if (!room) return;
        const cleanText = (msg.text || '').trim().slice(0, 180);
        if (!cleanText) return;
        room.chat.push({
          id: uid('chat'),
          sender: client.name,
          text: cleanText,
          time: Date.now(),
        });
        if (room.chat.length > 60) room.chat = room.chat.slice(-60);
        this.broadcastRoomState(room);
        return;
      }

      case 'battle:rematch': {
        const room = this.rooms.get(msg.roomId);
        if (!room || room.phase !== 'finished') return;
        if (room.isAiRoom && room.p1.clientId === clientId) {
          if (room.timer) clearTimeout(room.timer);
          if (room.aiTimer) clearTimeout(room.aiTimer);
          this.rooms.delete(room.roomId);
          client.queueTeam = Array.isArray(msg.team) ? msg.team : client.queueTeam;
          this.createAiRoom(client, room.format);
          return;
        }
        const side: 'p1' | 'p2' | null =
          room.p1.clientId === clientId ? 'p1' : room.p2.clientId === clientId ? 'p2' : null;
        if (!side) return;
        client.queueTeam = Array.isArray(msg.team) ? msg.team : [];
        room.rematch[side] = true;
        this.addLog(room, `${room[side].name} pediu revanche!`, 'system');

        if (room.rematch.p1 && room.rematch.p2) {
          const c1 = this.clients.get(room.p1.clientId);
          const c2 = this.clients.get(room.p2.clientId);
          if (c1 && c2) {
            if (room.timer) clearTimeout(room.timer);
            this.rooms.delete(room.roomId);
            this.createRoom(c1, c2, room.format, {
              isPrivate: room.isPrivate,
              ranked: room.ranked,
              privateCode: room.privateCode,
            });
            return;
          }
        }
        this.broadcastRoomState(room);
        return;
      }
    }
  }

  private startPlayerTournament(tour: InternalPlayerTournament): void {
    tour.status = 'running';
    tour.round = 1;
    tour.matches = this.buildBracketRound(
      tour.participants.map((p) => ({ clientId: p.clientId, name: p.name })),
      1
    );
    this.launchReadyTournamentMatches('player', tour.id, tour.format, tour.title);
    this.broadcastLobbyAll();
  }

  private tryMatchmake(joiningClientId: string): void {
    const joining = this.clients.get(joiningClientId);
    if (!joining || joining.status !== 'queue' || !joining.queueFormat) return;

    let bestOpponent: ConnectedClient | null = null;
    let bestEloDiff = Infinity;

    for (const candidate of this.clients.values()) {
      if (
        candidate.clientId !== joiningClientId &&
        candidate.status === 'queue' &&
        candidate.queueFormat === joining.queueFormat
      ) {
        const diff = Math.abs(candidate.elo - joining.elo);
        if (diff < bestEloDiff) {
          bestEloDiff = diff;
          bestOpponent = candidate;
        }
      }
    }

    if (bestOpponent) {
      this.createRoom(bestOpponent, joining, joining.queueFormat, {
        isPrivate: false,
        ranked: true,
      });
    }
  }

  private prepareBattleTeam(clientTeam: PokemonInstance[] | undefined, format: PvpFormat, ownerName: string): BattlePokemon[] {
    const targetLevel = format === 'lc' ? 5 : 100;

    if (format === 'random' || !clientTeam || clientTeam.length === 0) {
      if (format !== 'random' && (!clientTeam || clientTeam.length === 0)) {
        return this.prepareBattleTeam(getFactoryTeamForFormat(format), format, ownerName);
      }
      const shuffled = [...RANDOM_POOL_IDS].sort(() => Math.random() - 0.5).slice(0, 6);
      let assignedMega = false;
      let assignedZ = false;
      return shuffled.map((spId) => {
        const sp = POKEMON_SPECIES.find((s) => s.id === spId) || POKEMON_SPECIES[0];
        const inst = createPokemonInstance(sp, 100, {
          perfectIvs: true,
          hiddenAbility: Math.random() < 0.45,
          shiny: Math.random() < 0.14,
          ot: ownerName,
        });
        const evs: StatBlock = { hp: 4, atk: 0, def: 0, spa: 0, spd: 0, spe: 252 };
        if (sp.baseStats.atk >= sp.baseStats.spa) evs.atk = 252;
        else evs.spa = 252;
        const stats = calculateStats(sp, 100, inst.ivs, evs, inst.nature);

        let heldItem: string | undefined = 'Life Orb';
        if (sp.megaAvailable && !assignedMega) {
          heldItem = 'megastone';
          assignedMega = true;
        } else if (!assignedZ) {
          heldItem = 'zcrystal';
          assignedZ = true;
        }
        const megaCfg = resolveMegaFormConfig(sp, heldItem);
        const battleMon: BattlePokemon = {
          ...inst,
          evs,
          stats,
          heldItem,
          baseTypes: [...inst.types] as [ElementType, ElementType?],
          baseAbility: inst.ability,
          stages: emptyStages(),
          atkStage: 0,
          isMega: false,
          turnsActive: 0,
          revealedMoves: new Set<string>(),
          megaAvailable: megaCfg.megaAvailable,
          megaName: megaCfg.megaName,
          megaTypes: megaCfg.megaTypes,
          megaAbility: megaCfg.megaAbility,
          megaBoost: megaCfg.megaBoost,
          moves: inst.moves.map(resolveCanonicalMove),
        };
        if (/stance change/i.test(battleMon.ability)) {
          this.setStanceForm(battleMon, 'shield');
        }
        return battleMon;
      });
    }

    const capped = clientTeam.slice(0, 6);
    return capped.map((raw) => {
      const sp = POKEMON_SPECIES.find((s) => s.id === raw.speciesId) || POKEMON_SPECIES[0];
      const ivs: StatBlock = {
        hp: clamp(raw.ivs?.hp ?? 31, 0, 31),
        atk: clamp(raw.ivs?.atk ?? 31, 0, 31),
        def: clamp(raw.ivs?.def ?? 31, 0, 31),
        spa: clamp(raw.ivs?.spa ?? 31, 0, 31),
        spd: clamp(raw.ivs?.spd ?? 31, 0, 31),
        spe: clamp(raw.ivs?.spe ?? 31, 0, 31),
      };
      const evs: StatBlock = {
        hp: clamp(raw.evs?.hp ?? 0, 0, 252),
        atk: clamp(raw.evs?.atk ?? 0, 0, 252),
        def: clamp(raw.evs?.def ?? 0, 0, 252),
        spa: clamp(raw.evs?.spa ?? 0, 0, 252),
        spd: clamp(raw.evs?.spd ?? 0, 0, 252),
        spe: clamp(raw.evs?.spe ?? 0, 0, 252),
      };
      // Clamp canonico server-side: total de EVs <= 510 (o paste limita no cliente,
      // mas um cliente adulterado nao pode passar 252 em tudo)
      let evTotal = evs.hp + evs.atk + evs.def + evs.spa + evs.spd + evs.spe;
      if (evTotal > 510) {
        for (const k of ['spe', 'spd', 'spa', 'def', 'atk', 'hp'] as (keyof StatBlock)[]) {
          if (evTotal <= 510) break;
          const over = Math.min(evs[k], evTotal - 510);
          evs[k] -= over;
          evTotal -= over;
        }
      }
      const formMeta = raw.formId ? ALTERNATE_FORM_META[raw.formId] : undefined;
      const effectiveTypes: [ElementType, ElementType?] = formMeta ? [...formMeta.types] : [...sp.types];
      const stats = calculateStats(sp, targetLevel, ivs, evs, raw.nature || 'Hardy', undefined, raw.formId);
      const moves = (raw.moves && raw.moves.length > 0 ? raw.moves : sp.moves)
        .slice(0, 4)
        .map((mv) => {
          const rm = resolveCanonicalMove(mv);
          if (rm.id === 'hiddenpower') {
            const v =
              ((ivs.hp & 1) + ((ivs.atk & 1) << 1) + ((ivs.def & 1) << 2) + ((ivs.spe & 1) << 3) + ((ivs.spa & 1) << 4) + ((ivs.spd & 1) << 5)) % 16;
            const hpTypes: ElementType[] = ['Fighting', 'Flying', 'Poison', 'Ground', 'Rock', 'Bug', 'Ghost', 'Steel', 'Fire', 'Water', 'Grass', 'Electric', 'Psychic', 'Ice', 'Dragon', 'Dark'];
            rm.type = hpTypes[v]!;
          }
          return rm;
        });
      const megaCfg = resolveMegaFormConfig(sp, raw.heldItem);
      const defaultAbility = (
        formMeta ? (raw.isHiddenAbility ? formMeta.hiddenAbility : formMeta.ability) : raw.isHiddenAbility ? sp.hiddenAbility : sp.ability
      ) || '';
      const requestedAbility = (raw.ability || '').trim();
      const legalAbilities = [sp.ability, sp.hiddenAbility, formMeta?.ability, formMeta?.hiddenAbility, ...(SPECIAL_FORM_ABILITIES[sp.id] || [])]
        .filter((a): a is string => Boolean(a))
        .map((a) => a.trim().toLowerCase());
      const ability =
        requestedAbility && legalAbilities.includes(requestedAbility.toLowerCase()) ? requestedAbility : defaultAbility;

      const battleMon: BattlePokemon = {
        uid: raw.uid || uid('pk'),
        speciesId: sp.id,
        ...(raw.formId ? { formId: raw.formId } : {}),
        name: raw.name || formMeta?.name || sp.name,
        level: targetLevel,
        exp: 0,
        expToNext: targetLevel * targetLevel * 15,
        types: effectiveTypes,
        baseTypes: [...effectiveTypes] as [ElementType, ElementType?],
        stats,
        ivs,
        evs,
        nature: raw.nature || 'Hardy',
        ability,
        baseAbility: ability,
        isHiddenAbility: Boolean(raw.isHiddenAbility),
        shiny: Boolean(raw.shiny),
        sprite: raw.sprite || sp.sprite,
        heldItem: isKnownHeldItem(raw.heldItem) || isMegaStoneItem(raw.heldItem) || isZCrystalItem(raw.heldItem) ? raw.heldItem : undefined,
        moves,
        status: 'none',
        ot: ownerName,
        stages: emptyStages(),
        atkStage: 0,
        isMega: false,
        turnsActive: 0,
        revealedMoves: new Set<string>(),
        megaAvailable: megaCfg.megaAvailable,
        megaName: megaCfg.megaName,
        megaTypes: megaCfg.megaTypes,
        megaAbility: megaCfg.megaAbility,
        megaBoost: megaCfg.megaBoost,
      };
      if (/stance change/i.test(battleMon.ability)) {
        this.setStanceForm(battleMon, 'shield');
      }
      return battleMon;
    });
  }

  private createAiRoom(player: ConnectedClient, format: PvpFormat): string {
    const roomId = uid('room-ai');
    const p1Team = this.prepareBattleTeam(player.queueTeam, format, player.name);
    const aiFactory = format === 'random' ? undefined : getFactoryTeamForFormat(format);
    const aiName = `Master AI (${format.toUpperCase()})`;
    const p2Team = this.prepareBattleTeam(aiFactory, format, aiName);

    player.status = 'battle';
    player.queueFormat = undefined;
    player.roomId = roomId;

    const room: BattleRoom = {
      roomId,
      format,
      ranked: false,
      isPrivate: true,
      isAiRoom: true,
      tournamentTitle: `Duelo vs Master AI · ${formatLabel(format)}`,
      phase: 'team_preview',
      turn: 0,
      turnDeadline: Date.now() + 25000,
      weather: { kind: 'none', turns: 0 },
      terrain: { kind: 'none', turns: 0 },
      p1: {
        clientId: player.clientId,
        name: player.name,
        elo: player.elo,
        activeIdx: 0, active2Idx: -1,
        megaUsed: false,
        zUsed: false,
        stealthRock: false,
        spikes: 0,
        toxicSpikes: 0,
        stickyWeb: false,
        reflectTurns: 0, tailwindTurns: 0,
        lightScreenTurns: 0,
        safeguardTurns: 0,
        mistTurns: 0,
        protectedThisTurn: false,
        protectStreak: 0,
        flinched: false,
        team: p1Team,
        pendingAction: null,
        needsSwitch: false,
        connected: true,
      },
      p2: {
        clientId: AI_CLIENT_ID,
        name: aiName,
        elo: 1650,
        activeIdx: 0, active2Idx: -1,
        megaUsed: false,
        zUsed: false,
        stealthRock: false,
        spikes: 0,
        toxicSpikes: 0,
        stickyWeb: false,
        reflectTurns: 0, tailwindTurns: 0,
        lightScreenTurns: 0,
        safeguardTurns: 0,
        mistTurns: 0,
        protectedThisTurn: false,
        protectStreak: 0,
        flinched: false,
        team: p2Team,
        pendingAction: null,
        needsSwitch: false,
        connected: true,
      },
      spectators: new Set<string>(),
      logs: [],
      chat: [],
      lastEvents: [],
      rematch: { p1: false, p2: false },
    };

    this.addLog(room, `Duelo 1v1 iniciado: ${player.name} vs ${aiName} · ${formatLabel(format)} (Casual / Sem ELO)`, 'system');
    this.addLog(room, 'Preview de Equipe: escolha seu Pokémon inicial!', 'system');

    this.rooms.set(roomId, room);
    this.scheduleTurnTimeout(room, 25000);
    this.scheduleAiDecision(room);
    this.broadcastRoomState(room);
    this.broadcastLobbyAll();
    return roomId;
  }

  private createRoom(
    c1: ConnectedClient,
    c2: ConnectedClient,
    format: PvpFormat,
    opts: {
      isPrivate: boolean;
      ranked: boolean;
      privateCode?: string;
      tournamentTitle?: string;
      tournamentRef?: TournamentRef;
    }
  ): string {
    const roomId = uid('room');
    const p1Team = this.prepareBattleTeam(c1.queueTeam, format, c1.name);
    const p2Team = this.prepareBattleTeam(c2.queueTeam, format, c2.name);

    c1.status = 'battle';
    c1.queueFormat = undefined;
    c1.roomId = roomId;
    c2.status = 'battle';
    c2.queueFormat = undefined;
    c2.roomId = roomId;

    const room: BattleRoom = {
      roomId,
      format,
      ranked: opts.ranked,
      isPrivate: opts.isPrivate,
      privateCode: opts.privateCode,
      tournamentTitle: opts.tournamentTitle,
      tournamentRef: opts.tournamentRef,
      phase: 'team_preview',
      turn: 0,
      turnDeadline: Date.now() + 20000,
      weather: { kind: 'none', turns: 0 },
      terrain: { kind: 'none', turns: 0 },
      p1: {
        clientId: c1.clientId,
        name: c1.name,
        elo: c1.elo,
        activeIdx: 0, active2Idx: -1,
        megaUsed: false,
        zUsed: false,
        stealthRock: false,
        spikes: 0,
        toxicSpikes: 0,
        stickyWeb: false,
        reflectTurns: 0, tailwindTurns: 0,
        lightScreenTurns: 0,
        safeguardTurns: 0,
        mistTurns: 0,
        protectedThisTurn: false,
        protectStreak: 0,
        flinched: false,
        team: p1Team,
        pendingAction: null,
        needsSwitch: false,
        connected: true,
      },
      p2: {
        clientId: c2.clientId,
        name: c2.name,
        elo: c2.elo,
        activeIdx: 0, active2Idx: -1,
        megaUsed: false,
        zUsed: false,
        stealthRock: false,
        spikes: 0,
        toxicSpikes: 0,
        stickyWeb: false,
        reflectTurns: 0, tailwindTurns: 0,
        lightScreenTurns: 0,
        safeguardTurns: 0,
        mistTurns: 0,
        protectedThisTurn: false,
        protectStreak: 0,
        flinched: false,
        team: p2Team,
        pendingAction: null,
        needsSwitch: false,
        connected: true,
      },
      spectators: new Set<string>(),
      logs: [],
      chat: [],
      lastEvents: [],
      rematch: { p1: false, p2: false },
    };

    const modeTag = opts.tournamentTitle ? opts.tournamentTitle : opts.ranked ? 'Ranqueada' : 'Casual';
    this.addLog(room, `Batalha iniciada: ${c1.name} (${c1.elo}) vs ${c2.name} (${c2.elo}) · ${formatLabel(format)} · ${modeTag}`, 'system');
    this.addLog(room, 'Preview de Equipe: escolham qual Pokémon abrirá a luta!', 'system');

    this.rooms.set(roomId, room);
    this.scheduleTurnTimeout(room, 35000);
    this.broadcastRoomState(room);
    this.broadcastLobbyAll();
    return roomId;
  }

  private scheduleAiDecision(room: BattleRoom): void {
    if (!room.isAiRoom || room.phase === 'finished') return;
    if (room.aiTimer) clearTimeout(room.aiTimer);
    room.aiTimer = setTimeout(() => {
      if (room.phase === 'finished') return;
      if (room.format === 'doubles') {
        if (room.phase === 'team_preview' && !room.p2.pendingAction) {
          const bring = this.pickDoublesAiBring(room);
          this.handleBattleAction(room, 'p2', { type: 'lead', index: bring[0] ?? 0, bring });
          return;
        }
        if (room.phase === 'forced_switch' && (room.p2.needsSwitchSlots?.length ?? 0) > 0) {
          const slotD = room.p2.needsSwitchSlots![0] as 0 | 1;
          const benchIdxD = this.pickDoublesBenchIndex(room, 'p2');
          if (benchIdxD !== -1) this.handleBattleAction(room, 'p2', { type: 'switch', index: benchIdxD, slot: slotD });
          return;
        }
        if (room.phase === 'battle') {
          const actsD = room.p2.pendingActionsD ?? [null, null];
          const slotD: 0 | 1 | -1 = actsD[0] == null && room.p2.team[room.p2.activeIdx]?.stats.hp > 0 ? 0 : actsD[1] == null && room.p2.active2Idx >= 0 && room.p2.team[room.p2.active2Idx]?.stats.hp > 0 ? 1 : -1;
          if (slotD !== -1) {
            const actD = this.chooseDoublesAiAction(room, slotD);
            if (actD) this.handleBattleAction(room, 'p2', actD);
          }
        }
        return;
      }
      if (room.phase === 'team_preview' && !room.p2.pendingAction) {
        const bestLead = this.pickBestAiSwitchIndex(room, true);
        this.handleBattleAction(room, 'p2', { type: 'lead', index: bestLead });
        return;
      }
      if (room.phase === 'forced_switch' && room.p2.needsSwitch && !room.p2.pendingAction) {
        const nextIdx = this.pickBestAiSwitchIndex(room, false);
        if (nextIdx !== -1) {
          this.handleBattleAction(room, 'p2', { type: 'switch', index: nextIdx });
        }
        return;
      }
      if (room.phase === 'battle' && !room.p2.pendingAction) {
        const action = this.chooseMasterAiBattleAction(room);
        this.handleBattleAction(room, 'p2', action);
      }
    }, 350);
  }

  private aiCombatantView(room: BattleRoom, side: BattleSide, mon: BattlePokemon): AiCombatantView {
    const types = this.getEffectiveTypes(side, mon);
    return {
      name: mon.name,
      level: mon.level,
      types,
      stats: mon.stats,
      stages: mon.stages,
      status: mon.status,
      ability: mon.isMega && mon.megaAbility ? mon.megaAbility : mon.ability,
      heldItem: mon.heldItem,
      moves: mon.moves,
      effectiveSpe: this.getEffectiveSpeed(room, side, mon),
      grounded: this.isGrounded(mon, types),
      turnsOnField: mon.turnsActive,
      balloonPopped: mon.balloonPopped,
      flashFireBoosted: mon.flashFireBoosted,
      battleBondActive: mon.battleBondActive,
      substituteHp: mon.substituteHp ?? 0,
    };
  }

  private aiBattleContext(room: BattleRoom, atkSide: BattleSide, defSide: BattleSide): AiBattleContext {
    const hazardsOf = (s: BattleSide): AiHazards => ({
      stealthRock: s.stealthRock,
      spikes: s.spikes,
      toxicSpikes: s.toxicSpikes,
      stickyWeb: s.stickyWeb,
    });
    const screensOf = (s: BattleSide): AiScreens => ({
      reflect: s.reflectTurns > 0,
      lightScreen: s.lightScreenTurns > 0,
      auroraVeil: false,
    });
    return {
      weather: this.getEffectiveWeather(room),
      terrain: this.getEffectiveTerrain(room),
      attackerScreens: screensOf(atkSide),
      defenderScreens: screensOf(defSide),
      defenderSideHazards: hazardsOf(defSide),
      ownSideHazards: hazardsOf(atkSide),
      turn: room.turn,
      attackerTeamAlive: atkSide.team.filter((m) => m.stats.hp > 0).length,
      defenderTeamAlive: defSide.team.filter((m) => m.stats.hp > 0).length,
      defenderCharging: Boolean(defSide.team[defSide.activeIdx]?.chargingMove),
    };
  }

  // View de ameaça: se o mon está travado em Choice, só o golpe travado conta (explora o lock)
  private aiThreatView(room: BattleRoom, side: BattleSide, mon: BattlePokemon): AiCombatantView {
    const view = this.aiCombatantView(room, side, mon);
    const isChoice = hasItemKeyFn(mon.heldItem, 'choiceband', 'choicespecs', 'choicescarf');
    if (isChoice && mon.choiceLockedMoveId) {
      const locked = mon.moves.filter((m) => m.id === mon.choiceLockedMoveId && m.pp > 0);
      if (locked.length > 0) view.moves = locked;
    }
    return view;
  }

  private pickBestAiSwitchIndex(room: BattleRoom, allowZero: boolean): number {
    const p1Mon = room.p1.team[room.p1.activeIdx];
    const p1View = this.aiThreatView(room, room.p1, p1Mon);
    let bestIdx = -1;
    let bestScore = -Infinity;

    room.p2.team.forEach((mon, idx) => {
      if (mon.stats.hp <= 0) return;
      if (!allowZero && idx === room.p2.activeIdx) return;
      const view = this.aiCombatantView(room, room.p2, mon);
      const offScores = scoreAiMoves(view, p1View, this.aiBattleContext(room, room.p2, room.p1));
      const bestOffense = Math.max(0, ...offScores.map((s) => s.expectedDamagePct));
      const inScores = scoreAiMoves(p1View, view, this.aiBattleContext(room, room.p1, room.p2));
      const worstIncoming = Math.max(0, ...inScores.map((s) => s.expectedDamagePct));
      const srPct = room.p2.stealthRock ? getTypeEffectiveness('Rock', view.types) * 12.5 : 0;
      const speedBonus = view.effectiveSpe > p1View.effectiveSpe ? 6 : 0;
      const total = bestOffense - worstIncoming * 0.8 - srPct + speedBonus + (mon.stats.hp / Math.max(1, mon.stats.maxHp)) * 8;
      if (total > bestScore) {
        bestScore = total;
        bestIdx = idx;
      }
    });

    if (bestIdx === -1) {
      bestIdx = room.p2.team.findIndex((m, idx) => m.stats.hp > 0 && (allowZero || idx !== room.p2.activeIdx));
    }
    return bestIdx;
  }

  private chooseMasterAiBattleAction(room: BattleRoom): PvpBattleAction {
    const ai = room.p2;
    const pl = room.p1;
    const aiMon = ai.team[ai.activeIdx];
    const plMon = pl.team[pl.activeIdx];

    if (aiMon.chargingMove) {
      return { type: 'move', moveIndex: aiMon.chargingMove.moveIndex };
    }

    if (aiMon.rampageTurnsLeft && aiMon.rampageTurnsLeft > 0 && aiMon.rampageMoveId) {
      const rampIdx = aiMon.moves.findIndex((m) => m.id === aiMon.rampageMoveId && m.pp > 0);
      if (rampIdx !== -1) return { type: 'move', moveIndex: rampIdx };
    }

    const canMega = !ai.megaUsed && !aiMon.isMega && canPokemonMegaEvolve(aiMon.speciesId, aiMon.heldItem, aiMon.moves, aiMon.megaAvailable);
    const canZ = !ai.zUsed && isZCrystalItem(aiMon.heldItem);
    const hasAssaultVest = hasItemKeyFn(aiMon.heldItem, 'assaultvest');
    const isChoice = hasItemKeyFn(aiMon.heldItem, 'choiceband', 'choicespecs', 'choicescarf');
    const lockedIdx = isChoice && aiMon.choiceLockedMoveId
      ? aiMon.moves.findIndex((m) => m.id === aiMon.choiceLockedMoveId && m.pp > 0)
      : -1;

    // Encore ativo: a IA é forçada a repetir o golpe encordado
    if (aiMon.encoredMoveId && (aiMon.encoredTurns || 0) > 0) {
      const encIdx = aiMon.moves.findIndex((m) => m.id === aiMon.encoredMoveId && m.pp > 0);
      if (encIdx !== -1) return { type: 'move', moveIndex: encIdx, mega: canMega };
    }

    const aiView = this.aiCombatantView(room, ai, aiMon);
    const plView = this.aiThreatView(room, pl, plMon);
    const ctx = this.aiBattleContext(room, ai, pl);

    const ranked = scoreAiMoves(aiView, plView, ctx).filter((s) => {
      const idx = aiMon.moves.indexOf(s.move);
      if (idx === -1) return false;
      if (lockedIdx !== -1 && idx !== lockedIdx) return false;
      if (hasAssaultVest && s.move.category === 'status') return false;
      if ((aiMon.tauntTurns || 0) > 0 && s.move.category === 'status') return false;
      if (s.move.id === 'batonpass' && room.format !== 'ubers' && room.format !== 'random') return false;
      return true;
    });

    const best = ranked[0];
    if (!best) {
      const fallback = aiMon.moves.findIndex((m) => m.pp > 0 && m.category !== 'status');
      return { type: 'move', moveIndex: fallback === -1 ? 0 : fallback, mega: canMega };
    }
    const bestIdx = aiMon.moves.indexOf(best.move);

    // Troca defensiva: sem golpe útil e tomando muito dano -> recua p/ quem aguenta
    if (lockedIdx === -1 && best.expectedDamagePct < 18) {
      const flipped = scoreAiMoves(plView, aiView, this.aiBattleContext(room, pl, ai));
      const incomingPct = Math.max(0, ...flipped.map((s) => s.expectedDamagePct));
      if (incomingPct > 55) {
        const switchIdx = this.pickBestAiSwitchIndex(room, false);
        if (switchIdx !== -1) {
          const benchView = this.aiCombatantView(room, ai, ai.team[switchIdx]);
          const benchIn = Math.max(0, ...scoreAiMoves(plView, benchView, this.aiBattleContext(room, pl, ai)).map((s) => s.expectedDamagePct));
          if (benchIn < incomingPct * 0.6) {
            return { type: 'switch', index: switchIdx };
          }
        }
      }
    }

    // KO garantido contra nós e nosso melhor golpe não derruba: troca p/ quem sobrevive (não entrega o mon)
    if (lockedIdx === -1 && !best.ko && best.expectedDamagePct < 60) {
      const flipped2 = scoreAiMoves(plView, aiView, this.aiBattleContext(room, pl, ai));
      const incoming2 = Math.max(0, ...flipped2.map((s) => s.expectedDamagePct));
      if (incoming2 >= 98) {
        const switchIdx = this.pickBestAiSwitchIndex(room, false);
        if (switchIdx !== -1) {
          const benchView = this.aiCombatantView(room, ai, ai.team[switchIdx]);
          const benchThreat = scoreAiMoves(plView, benchView, this.aiBattleContext(room, pl, ai));
          const benchIn = Math.max(0, ...benchThreat.map((s) => s.expectedDamagePct));
          const benchOff = Math.max(0, ...scoreAiMoves(benchView, plView, ctx).map((s) => s.expectedDamagePct));
          if (benchIn < 65 && benchOff > 12) {
            return { type: 'switch', index: switchIdx };
          }
        }
      }
    }

    // Z-Move: usa quando o golpe Z supera bem o melhor golpe comum (ou derruba)
    if (canZ) {
      const aiTypes = aiMon.isMega && aiMon.megaTypes ? aiMon.megaTypes : aiMon.types;
      let bestZIdx = -1;
      let bestZPct = -1;
      let bestZKo = false;
      for (let i = 0; i < aiMon.moves.length; i++) {
        if (lockedIdx !== -1 && i !== lockedIdx) continue;
        const mv = aiMon.moves[i];
        if (mv.pp <= 0) continue;
        if (!isMoveCompatibleWithZCrystal(aiMon.heldItem, mv, aiMon.moves)) continue;
        const zMv = resolveZMoveForMove(aiMon.heldItem, mv, aiTypes, aiMon.stats.atk >= aiMon.stats.spa);
        const est = estimateAiDamagePct(aiView, plView, zMv, ctx, 85);
        if (est.pct > bestZPct) {
          bestZPct = est.pct;
          bestZIdx = i;
          bestZKo = est.ko;
        }
      }
      if (bestZIdx !== -1 && (bestZKo && !best.ko || bestZPct > Math.max(1, best.expectedDamagePct) * 1.3)) {
        return { type: 'move', moveIndex: bestZIdx, zMove: true, mega: canMega };
      }
    }

    return { type: 'move', moveIndex: bestIdx, mega: canMega };
  }

  private scheduleTurnTimeout(room: BattleRoom, ms: number): void {
    if (room.timer) clearTimeout(room.timer);
    if (room.isAiRoom) {
      room.timer = undefined;
      room.turnDeadline = Date.now() + 3600000;
      return;
    }
    room.turnDeadline = Date.now() + ms;
    room.timer = setTimeout(() => {
      if (room.phase === 'finished') return;
      if (room.format === 'doubles') {
        this.doublesTimeoutDefaults(room);
        return;
      }
      if (room.phase === 'team_preview') {
        if (!room.p1.pendingAction) room.p1.pendingAction = { type: 'lead', index: 0 };
        if (!room.p2.pendingAction) room.p2.pendingAction = { type: 'lead', index: 0 };
        this.resolveTeamPreview(room);
      } else if (room.phase === 'forced_switch') {
        if (room.p1.needsSwitch && !room.p1.pendingAction) {
          const nextIdx = room.p1.team.findIndex((p, idx) => idx !== room.p1.activeIdx && p.stats.hp > 0);
          if (nextIdx !== -1) room.p1.pendingAction = { type: 'switch', index: nextIdx };
        }
        if (room.p2.needsSwitch && !room.p2.pendingAction) {
          const nextIdx = room.p2.team.findIndex((p, idx) => idx !== room.p2.activeIdx && p.stats.hp > 0);
          if (nextIdx !== -1) room.p2.pendingAction = { type: 'switch', index: nextIdx };
        }
        this.resolveForcedSwitches(room);
      } else if (room.phase === 'battle') {
        const pickFallbackMove = (side: BattleSide): PvpBattleAction => {
          const active = side.team[side.activeIdx];
          if (active?.chargingMove) {
            return { type: 'move', moveIndex: active.chargingMove.moveIndex };
          }
          if (active?.rampageTurnsLeft && active.rampageTurnsLeft > 0 && active.rampageMoveId) {
            const rampIdx = active.moves.findIndex((m) => m.id === active.rampageMoveId && m.pp > 0);
            if (rampIdx !== -1) return { type: 'move', moveIndex: rampIdx };
          }
          if (active && hasItemKeyFn(active.heldItem, 'choiceband', 'choicespecs', 'choicescarf') && active.choiceLockedMoveId) {
            const lockedIdx = active.moves.findIndex((m) => m.id === active.choiceLockedMoveId && m.pp > 0);
            if (lockedIdx !== -1) return { type: 'move', moveIndex: lockedIdx };
          }
          const firstValid = active?.moves.findIndex((m) => m.pp > 0) ?? 0;
          return { type: 'move', moveIndex: firstValid >= 0 ? firstValid : 0 };
        };
        if (!room.p1.pendingAction) room.p1.pendingAction = pickFallbackMove(room.p1);
        if (!room.p2.pendingAction) room.p2.pendingAction = pickFallbackMove(room.p2);
        this.resolveBattleTurn(room);
      }
    }, ms);
  }

  private handleBattleAction(room: BattleRoom, side: 'p1' | 'p2', action: PvpBattleAction): void {
    const s = room[side];
    const oppSide = side === 'p1' ? 'p2' : 'p1';

    if (action.type === 'forfeit') {
      this.addLog(room, `${s.name} desistiu da partida.`, 'system');
      this.finishMatch(room, oppSide, 'Desistência');
      return;
    }

    if (room.format === 'doubles') {
      this.handleDoublesAction(room, side, action);
      return;
    }

    if (room.phase === 'team_preview') {
      if (action.type !== 'lead' || s.pendingAction) return;
      const idx = clamp(action.index, 0, s.team.length - 1);
      s.pendingAction = { type: 'lead', index: idx };
      if (room.p1.pendingAction && room.p2.pendingAction) {
        this.resolveTeamPreview(room);
      } else {
        this.broadcastRoomState(room);
      }
      return;
    }

    if (room.phase === 'forced_switch') {
      if (!s.needsSwitch || action.type !== 'switch' || s.pendingAction) return;
      const target = s.team[action.index];
      if (!target || target.stats.hp <= 0 || action.index === s.activeIdx) return;
      s.pendingAction = action;
      const bothDone =
        (!room.p1.needsSwitch || Boolean(room.p1.pendingAction)) &&
        (!room.p2.needsSwitch || Boolean(room.p2.pendingAction));
      if (bothDone) {
        this.resolveForcedSwitches(room);
      } else {
        this.broadcastRoomState(room);
      }
      return;
    }

    if (room.phase === 'battle' && s.pendingAction) {
      return;
    }

    if (room.phase === 'battle') {
      const active = s.team[s.activeIdx];
      if (active?.chargingMove) {
        if (action.type === 'switch') {
          this.sendError(s.clientId, `${active.name} está carregando ${active.chargingMove.moveName} e não pode trocar neste turno!`);
          return;
        }
        if (action.type === 'move') {
          if (action.moveIndex !== active.chargingMove.moveIndex || action.zMove) {
            this.sendError(s.clientId, `${active.name} precisa finalizar ${active.chargingMove.moveName} neste turno!`);
            return;
          }
        }
      }
      if (active?.recharging && action.type === 'switch') {
        this.sendError(s.clientId, `${active.name} está recarregando e não pode trocar neste turno!`);
        return;
      }
      if (active?.rampageTurnsLeft && active.rampageTurnsLeft > 0 && active.rampageMoveId) {
        if (action.type === 'switch') {
          this.sendError(s.clientId, `${active.name} está em fúria e não pode trocar de Pokémon!`);
          return;
        }
        if (action.type === 'move') {
          const rampMv = active.moves[action.moveIndex];
          if (rampMv && rampMv.id !== active.rampageMoveId) {
            this.sendError(s.clientId, `${active.name} está preso na fúria e precisa repetir o mesmo golpe!`);
            return;
          }
        }
      }
      if (action.type === 'switch') {
        const target = s.team[action.index];
        if (!target || target.stats.hp <= 0 || action.index === s.activeIdx) return;
      } else if (action.type === 'move') {
        if (!active || active.stats.hp <= 0) return;
        if (!action.zMove) {
          const hasAnyPp = active.moves.some((m) => m.pp > 0);
          const mv = active.moves[action.moveIndex];
          if (!active.chargingMove && hasAnyPp && (!mv || mv.pp <= 0)) return;
          if (!active.chargingMove && mv && hasItemKeyFn(active.heldItem, 'assaultvest') && mv.category === 'status') {
            this.sendError(s.clientId, 'Assault Vest impede o uso de golpes de Status!');
            return;
          }
          if (!active.chargingMove && mv && hasItemKeyFn(active.heldItem, 'choiceband', 'choicespecs', 'choicescarf') && active.choiceLockedMoveId && mv.id !== active.choiceLockedMoveId) {
            const lockedStillUsable = active.moves.some((m) => m.id === active.choiceLockedMoveId && m.pp > 0);
            if (lockedStillUsable) {
              this.sendError(s.clientId, 'Item Choice trava o uso no primeiro golpe escolhido até você trocar de Pokémon!');
              return;
            }
          }
        } else if (s.zUsed || !isZCrystalItem(active.heldItem)) {
          return;
        }
      }
      s.pendingAction = action;
      if (room.p1.pendingAction && room.p2.pendingAction) {
        this.resolveBattleTurn(room);
      } else {
        this.broadcastRoomState(room);
      }
    }
  }

  private slotMonIdx(side: BattleSide, slot: 0 | 1): number {
    if (slot === 1) return side.active2Idx;
    return side.activeIdx;
  }

  private aliveBringIdxs(side: BattleSide): number[] {
    const pool = side.bringIdxs && side.bringIdxs.length > 0 ? side.bringIdxs : side.team.map((_, i) => i);
    return pool.filter((i) => side.team[i] && side.team[i].stats.hp > 0);
  }

  private handleDoublesAction(room: BattleRoom, sideKey: 'p1' | 'p2', action: PvpBattleAction): void {
    const s = room[sideKey];

    if (room.phase === 'team_preview') {
      if (action.type !== 'lead' || s.pendingAction) return;
      s.pendingAction = action;
      if (room.p1.pendingAction && room.p2.pendingAction) {
        this.resolveTeamPreview(room);
      } else {
        this.broadcastRoomState(room);
      }
      return;
    }

    if (room.phase === 'forced_switch') {
      if (action.type !== 'switch') return;
      const needed = s.needsSwitchSlots ?? [];
      if (needed.length === 0) return;
      const slot = (action.slot === 1 && needed.includes(1) ? 1 : needed[0]) as 0 | 1;
      const curIdx = this.slotMonIdx(s, slot);
      const target = s.team[action.index];
      if (!target || target.stats.hp <= 0 || action.index === curIdx) return;
      if (action.index === s.activeIdx || action.index === s.active2Idx) return;
      if (s.bringIdxs && !s.bringIdxs.includes(action.index)) return;
      const wasPivotPause = room.pendingDoublesQueue != null && s.pendingPivotSlotD === slot;
      this.performSwitch(room, sideKey, action.index, room.lastEvents, wasPivotPause ? 'pivô' : 'entrada', slot);
      s.needsSwitchSlots = needed.filter((x) => x !== slot);
      if (s.pendingPivotSlotD === slot) s.pendingPivotSlotD = undefined;
      if (s.needsSwitchSlots.length === 0) s.needsSwitch = false;
      if (!this.finishDoublesForcedIfDone(room)) this.broadcastRoomState(room);
      return;
    }

    if (room.phase !== 'battle') return;
    s.pendingActionsD ??= [null, null];
    const slot = ((action as { slot?: number }).slot === 1 ? 1 : 0) as 0 | 1;
    if (s.pendingActionsD[slot]) return;
    const monIdx = this.slotMonIdx(s, slot);
    const mon = monIdx >= 0 ? s.team[monIdx] : undefined;
    if (!mon || mon.stats.hp <= 0) return;

    // Validações por slot (espelho do singles)
    if (mon.chargingMove) {
      if (action.type === 'switch') {
        this.sendError(s.clientId, `${mon.name} está carregando ${mon.chargingMove.moveName} e não pode trocar neste turno!`);
        return;
      }
      if (action.type === 'move' && (action.moveIndex !== mon.chargingMove.moveIndex || action.zMove)) {
        this.sendError(s.clientId, `${mon.name} precisa finalizar ${mon.chargingMove.moveName} neste turno!`);
        return;
      }
    }
    if (mon.recharging && action.type === 'switch') {
      this.sendError(s.clientId, `${mon.name} está recarregando e não pode trocar neste turno!`);
      return;
    }
    if (mon.rampageTurnsLeft && mon.rampageTurnsLeft > 0 && mon.rampageMoveId) {
      if (action.type === 'switch') {
        this.sendError(s.clientId, `${mon.name} está em fúria e não pode trocar de Pokémon!`);
        return;
      }
      if (action.type === 'move') {
        const rampMv = mon.moves[action.moveIndex];
        if (rampMv && rampMv.id !== mon.rampageMoveId) {
          this.sendError(s.clientId, `${mon.name} está preso na fúria e precisa repetir o mesmo golpe!`);
          return;
        }
      }
    }
    if (action.type === 'switch') {
      const target = s.team[action.index];
      if (!target || target.stats.hp <= 0 || action.index === monIdx || action.index === s.activeIdx || action.index === s.active2Idx) return;
      if (s.bringIdxs && !s.bringIdxs.includes(action.index)) return;
    } else if (action.type === 'move') {
      if (!action.zMove) {
        const hasAnyPp = mon.moves.some((m) => m.pp > 0);
        const mv = mon.moves[action.moveIndex];
        if (!mon.chargingMove && hasAnyPp && (!mv || mv.pp <= 0)) return;
        if (!mon.chargingMove && mv && hasItemKeyFn(mon.heldItem, 'assaultvest') && mv.category === 'status') {
          this.sendError(s.clientId, 'Assault Vest impede o uso de golpes de Status!');
          return;
        }
        if (!mon.chargingMove && mv && hasItemKeyFn(mon.heldItem, 'choiceband', 'choicespecs', 'choicescarf') && mon.choiceLockedMoveId && mv.id !== mon.choiceLockedMoveId) {
          const lockedStillUsable = mon.moves.some((m) => m.id === mon.choiceLockedMoveId && m.pp > 0);
          if (lockedStillUsable) {
            this.sendError(s.clientId, 'Item Choice trava o uso no primeiro golpe escolhido até você trocar de Pokémon!');
            return;
          }
        }
      } else if (s.zUsed || !isZCrystalItem(mon.heldItem)) {
        return;
      }
    }

    s.pendingActionsD[slot] = action;
    const bothDone = (sd: BattleSide) =>
      ([0, 1] as const).every((sl) => {
        const mi = this.slotMonIdx(sd, sl);
        return mi < 0 || (sd.team[mi]?.stats.hp ?? 0) <= 0 || sd.pendingActionsD?.[sl] != null;
      });
    if (bothDone(room.p1) && bothDone(room.p2)) {
      this.resolveDoublesTurn(room);
    } else {
      this.broadcastRoomState(room);
      if (room.isAiRoom && sideKey === 'p2') this.scheduleAiDecision(room);
    }
  }

  private resolveDoublesPreview(room: BattleRoom): void {
    const setupSide = (sideKey: 'p1' | 'p2') => {
      const s = room[sideKey];
      const leadAct = s.pendingAction?.type === 'lead' ? s.pendingAction : undefined;
      const aliveIdxs = s.team.map((p, i) => i).filter((i) => s.team[i].stats.hp > 0);
      let bring: number[] = [];
      if (leadAct?.bring && leadAct.bring.length > 0) {
        for (const bi of leadAct.bring) {
          if (Number.isInteger(bi) && bi >= 0 && bi < s.team.length && s.team[bi].stats.hp > 0 && !bring.includes(bi)) bring.push(bi);
        }
      }
      if (bring.length === 0 && leadAct) bring = [clamp(leadAct.index, 0, s.team.length - 1)];
      for (const ai of aliveIdxs) {
        if (bring.length >= 4) break;
        if (!bring.includes(ai)) bring.push(ai);
      }
      bring = bring.slice(0, 4);
      s.bringIdxs = bring;
      s.activeIdx = bring[0] ?? 0;
      s.active2Idx = bring.length > 1 ? bring[1]! : -1;
      for (const bi of bring) s.team[bi].enteredBattle = true;
      s.pendingAction = null;
    };
    setupSide('p1');
    setupSide('p2');
    room.phase = 'battle';
    room.turn = 1;

    const events: PvpTurnAnimationEvent[] = [];
    const entryOrder: { sideKey: 'p1' | 'p2'; idx: number }[] = [];
    for (const sideKey of ['p1', 'p2'] as const) {
      const s = room[sideKey];
      for (const idx of [s.activeIdx, s.active2Idx]) {
        if (idx >= 0) entryOrder.push({ sideKey, idx });
      }
    }
    entryOrder.sort((a, b) => {
      const sa = this.getEffectiveSpeed(room, room[a.sideKey], room[a.sideKey].team[a.idx]);
      const sb = this.getEffectiveSpeed(room, room[b.sideKey], room[b.sideKey].team[b.idx]);
      return sb - sa || this.rng() - 0.5;
    });
    for (const e of entryOrder) {
      const s = room[e.sideKey];
      const mon = s.team[e.idx];
      this.addLog(room, `${s.name} enviou ${mon.name}!`, 'switch');
      events.push({
        kind: 'switch',
        side: e.sideKey,
        activeIdxAfter: e.idx,
        pokemonName: mon.name,
        hpAfter: mon.stats.hp,
        maxHp: mon.stats.maxHp,
        isMegaAfter: mon.isMega,
        formIdAfter: mon.formId,
        formNameAfter: mon.formName,
        typesAfter: this.getEffectiveTypes(s, mon),
        statusAfter: mon.status,
        label: `${s.name} enviou ${mon.name}!`,
      });
      this.triggerEntryAbilities(room, e.sideKey, events, e.idx);
    }
    this.addLog(room, `Turno 1`, 'turn');
    room.lastEvents = events;
    this.scheduleTurnTimeout(room, 45000);
    this.scheduleAiDecision(room);
    this.broadcastRoomState(room);
  }

  private plannedMoveForSlot(
    room: BattleRoom,
    sideKey: 'p1' | 'p2',
    slot: 0 | 1,
    act: PvpBattleAction | null | undefined
  ): Move | null {
    if (!act || act.type !== 'move') return null;
    const s = room[sideKey];
    const monIdx = this.slotMonIdx(s, slot);
    if (monIdx < 0) return null;
    const mon = s.team[monIdx];
    if (mon.chargingMove && !act.zMove) {
      const charged = mon.moves[mon.chargingMove.moveIndex] || mon.moves.find((m) => m.id === mon.chargingMove!.moveId) || mon.moves[0];
      return charged ? resolveCanonicalMove(charged) : null;
    }
    if (act.zMove && !s.zUsed && isZCrystalItem(mon.heldItem)) {
      const types = this.getEffectiveTypes(s, mon);
      const chosenBase =
        mon.moves[act.moveIndex] && isMoveCompatibleWithZCrystal(mon.heldItem, mon.moves[act.moveIndex], mon.moves)
          ? mon.moves[act.moveIndex]
          : mon.moves.find((m) => isMoveCompatibleWithZCrystal(mon.heldItem, m, mon.moves)) || mon.moves[0];
      return resolveZMoveForMove(mon.heldItem, chosenBase, types, mon.stats.atk >= mon.stats.spa);
    }
    const chosen = mon.moves[act.moveIndex] || mon.moves[0];
    return chosen ? resolveCanonicalMove(chosen) : null;
  }

  private resolveDoublesTurn(room: BattleRoom): void {
    const a1 = (room.p1.pendingActionsD ?? [null, null]) as (PvpBattleAction | null)[];
    const a2 = (room.p2.pendingActionsD ?? [null, null]) as (PvpBattleAction | null)[];
    room.p1.pendingActionsD = undefined;
    room.p2.pendingActionsD = undefined;
    const events: PvpTurnAnimationEvent[] = [];

    // Resets de turno (todos os mons dos dois lados)
    for (const sideKey of ['p1', 'p2'] as const) {
      const s = room[sideKey];
      s.protectedThisTurn = false;
      s.protectedKind = undefined;
      s.flinched = false;
      s.actedThisTurn = false;
      s.team.forEach((m) => {
        m.guardProtected = false;
        m.guardKind = undefined;
        m.flinchedD = false;
        m.redirecting = false;
        m.wideGuard = false;
        m.quickGuard = false;
        m.helpingHandBoost = false;
        m.dmgTakenPhysTurn = 0;
        m.dmgTakenSpecTurn = 0;
      });
    }

    room.p1.plannedMovesD = [this.plannedMoveForSlot(room, 'p1', 0, a1[0]), this.plannedMoveForSlot(room, 'p1', 1, a1[1])];
    room.p2.plannedMovesD = [this.plannedMoveForSlot(room, 'p2', 0, a2[0]), this.plannedMoveForSlot(room, 'p2', 1, a2[1])];

    // 1. Trocas (com Pursuit interceptando quem sai)
    type SwEntry = { sideKey: 'p1' | 'p2'; slot: 0 | 1; act: Extract<PvpBattleAction, { type: 'switch' }>; speed: number };
    const switchEntries: SwEntry[] = [];
    ([['p1', a1], ['p2', a2]] as const).forEach(([sideKey, acts]) => {
      ([0, 1] as const).forEach((slot) => {
        const act = acts[slot];
        if (act?.type === 'switch') {
          const outIdx = this.slotMonIdx(room[sideKey], slot);
          const outMon = outIdx >= 0 ? room[sideKey].team[outIdx] : undefined;
          switchEntries.push({ sideKey, slot, act: act as Extract<PvpBattleAction, { type: 'switch' }>, speed: outMon ? this.getEffectiveSpeed(room, room[sideKey], outMon) : 0 });
        }
      });
    });
    switchEntries.sort((x, y) => y.speed - x.speed || this.rng() - 0.5);
    const pursuitActed = new Set<string>();
    for (const entry of switchEntries) {
      const oppKey: 'p1' | 'p2' = entry.sideKey === 'p1' ? 'p2' : 'p1';
      const oppActs = oppKey === 'p1' ? a1 : a2;
      const oppPlanned = room[oppKey].plannedMovesD ?? [];
      const outIdx = this.slotMonIdx(room[entry.sideKey], entry.slot);
      for (const oppSlot of [0, 1] as const) {
        const oppAct = oppActs[oppSlot];
        if (oppAct?.type === 'move' && oppPlanned[oppSlot]?.id === 'pursuit' && !pursuitActed.has(`${oppKey}:${oppSlot}`)) {
          pursuitActed.add(`${oppKey}:${oppSlot}`);
          this.executeSingleAttack(room, oppKey, entry.sideKey, oppAct, events, 80, { atkSlot: oppSlot, defTargetIdx: outIdx });
        }
      }
      room[entry.sideKey].actedThisTurn = true;
      this.performSwitch(room, entry.sideKey, entry.act.index, events, 'normal', entry.slot);
    }
    if (this.doublesWipeCheck(room, events)) return;

    // 2. Mega evoluções (as duas por velocidade, no máx. 1 por equipe via megaUsed)
    const megaEntries: { sideKey: 'p1' | 'p2'; slot: 0 | 1; speed: number }[] = [];
    ([['p1', a1], ['p2', a2]] as const).forEach(([sideKey, acts]) => {
      ([0, 1] as const).forEach((slot) => {
        const act = acts[slot];
        if (act?.type === 'move' && act.mega) {
          const mi = this.slotMonIdx(room[sideKey], slot);
          const mon = mi >= 0 ? room[sideKey].team[mi] : undefined;
          if (mon && mon.stats.hp > 0) megaEntries.push({ sideKey, slot, speed: this.getEffectiveSpeed(room, room[sideKey], mon) });
        }
      });
    });
    megaEntries.sort((x, y) => y.speed - x.speed || this.rng() - 0.5);
    const megaDone: { sideKey: 'p1' | 'p2'; idx: number }[] = [];
    for (const me of megaEntries) {
      if (this.applyMegaEvolution(room, me.sideKey, events, me.slot)) {
        megaDone.push({ sideKey: me.sideKey, idx: this.slotMonIdx(room[me.sideKey], me.slot) });
      }
    }
    for (const md of megaDone) this.triggerEntryAbilities(room, md.sideKey, events, md.idx);

    // 3. Fila de ataques por prioridade -> velocidade -> sorteio
    const queue: DoublesStep[] = [];
    ([['p1', a1], ['p2', a2]] as const).forEach(([sideKey, acts]) => {
      ([0, 1] as const).forEach((slot) => {
        const act = acts[slot];
        if (act?.type === 'move' && !pursuitActed.has(`${sideKey}:${slot}`)) {
          const mi = this.slotMonIdx(room[sideKey], slot);
          const mon = mi >= 0 ? room[sideKey].team[mi] : undefined;
          if (mon && mon.stats.hp > 0) queue.push({ sideKey, slot, act });
        }
      });
    });
    const prioOf = (st: DoublesStep) => {
      const planned = room[st.sideKey].plannedMovesD?.[st.slot];
      const mi = this.slotMonIdx(room[st.sideKey], st.slot);
      const mon = room[st.sideKey].team[mi];
      return planned && mon ? this.getMovePriority(mon, planned) : 0;
    };
    const speOf = (st: DoublesStep) => {
      const mi = this.slotMonIdx(room[st.sideKey], st.slot);
      const mon = room[st.sideKey].team[mi];
      return mon ? this.getEffectiveSpeed(room, room[st.sideKey], mon) : 0;
    };
    queue.sort((x, y) => prioOf(y) - prioOf(x) || speOf(y) - speOf(x));
    // embaralha grupos empatados em prioridade+velocidade (speed tie justo)
    for (let i = 0; i < queue.length; i++) {
      for (let j = i + 1; j < queue.length; j++) {
        if (prioOf(queue[i]) === prioOf(queue[j]) && speOf(queue[i]) === speOf(queue[j]) && this.rng() < 0.5) {
          const tmp = queue[i];
          queue[i] = queue[j];
          queue[j] = tmp;
        }
      }
    }

    room.pendingDoublesQueue = queue;
    room.lastEvents = events;
    this.executeDoublesQueue(room, events);
  }

  private doublesWipeCheck(room: BattleRoom, events: PvpTurnAnimationEvent[]): boolean {
    const alive1 = this.aliveBringIdxs(room.p1).length > 0;
    const alive2 = this.aliveBringIdxs(room.p2).length > 0;
    if (alive1 && alive2) return false;
    room.lastEvents = events;
    if (!alive1 && !alive2) {
      this.finishMatch(room, 'p1', 'Empate duplo resolvido para o desafiante');
    } else {
      this.finishMatch(room, alive1 ? 'p1' : 'p2', 'Todos os Pokémon derrotados');
    }
    return true;
  }

  private pauseDoublesForPivot(room: BattleRoom, sideKey: 'p1' | 'p2', slot: 0 | 1, events: PvpTurnAnimationEvent[]): void {
    const s = room[sideKey];
    s.pendingPivotSlotD = slot;
    s.needsSwitch = true;
    s.needsSwitchSlots = [slot];
    room.lastEvents = events;
    room.phase = 'forced_switch';
    this.scheduleTurnTimeout(room, 25000);
    this.scheduleAiDecision(room);
    this.broadcastRoomState(room);
  }

  private executeDoublesQueue(room: BattleRoom, events: PvpTurnAnimationEvent[]): void {
    const queue = room.pendingDoublesQueue ?? [];
    while (queue.length > 0) {
      const step = queue.shift()!;
      const atkSide = room[step.sideKey];
      const defKey: 'p1' | 'p2' = step.sideKey === 'p1' ? 'p2' : 'p1';
      const defSide = room[defKey];
      const atkMonIdx = this.slotMonIdx(atkSide, step.slot);
      const attacker = atkMonIdx >= 0 ? atkSide.team[atkMonIdx] : undefined;
      if (!attacker || attacker.stats.hp <= 0) continue;
      const planned = atkSide.plannedMovesD?.[step.slot] ?? null;
      if (!planned && !attacker.chargingMove) continue;
      const moveObj = planned ?? attacker.moves[step.act.moveIndex];
      if (!moveObj) continue;

      const isSpread = Boolean(moveObj.isSpread);
      const selfFieldEffects = new Set([
        'heal', 'buff_atk', 'buff_def', 'buff_spe', 'buff_dd', 'buff_cm', 'buff_qd', 'buff_geomancy', 'buff_smash', 'buff_bulk', 'buff_nasty',
        'weather_sun', 'weather_rain', 'weather_sand', 'weather_hail', 'electric_terrain', 'psychic_terrain', 'grassy_terrain', 'misty_terrain',
        'reflect', 'light_screen', 'safeguard', 'mist', 'aurora_veil', 'tailwind', 'substitute', 'endure', 'destiny_bond', 'protect', 'king_shield',
        'wide_guard', 'quick_guard', 'follow_me', 'rage_powder', 'helping_hand', 'stealth_rock', 'spikes', 'toxic_spikes', 'sticky_web',
        'defog', 'rapid_spin', 'haze', 'perish_song', 'baton_pass',
      ]);
      const isSelfField = selfFieldEffects.has(moveObj.effect || '') || (moveObj.effect?.startsWith('buff_') ?? false);

      // Quick Guard bloqueia golpes prioritários de dano
      if ((moveObj.priority || 0) > 0 && moveObj.category !== 'status' && !isSpread) {
        const qgMon = [defSide.activeIdx, defSide.active2Idx].map((i) => (i >= 0 ? defSide.team[i] : undefined)).find((m) => m && m.quickGuard && m.stats.hp > 0);
        if (qgMon) {
          const qgMsg = `🛡️ Quick Guard de ${qgMon.name} bloqueou ${moveObj.name}!`;
          this.addLog(room, qgMsg, 'effective');
          events.push({ kind: 'protect', side: defKey, targetSide: defKey, moveId: moveObj.id, moveName: moveObj.name, moveType: moveObj.type, label: qgMsg });
          continue;
        }
      }

      if (isSpread) {
        const wgMon = [defSide.activeIdx, defSide.active2Idx].map((i) => (i >= 0 ? defSide.team[i] : undefined)).find((m) => m && m.wideGuard && m.stats.hp > 0);
        if (wgMon) {
          const wgMsg = `🛡️ Wide Guard de ${wgMon.name} bloqueou ${moveObj.name}!`;
          this.addLog(room, wgMsg, 'effective');
          events.push({ kind: 'protect', side: defKey, targetSide: defKey, moveId: moveObj.id, moveName: moveObj.name, moveType: moveObj.type, label: wgMsg });
          continue;
        }
        const targets = [defSide.activeIdx, defSide.active2Idx].filter((i) => i >= 0 && defSide.team[i].stats.hp > 0);
        let pivotHit = false;
        for (let ti = 0; ti < targets.length; ti++) {
          const out = this.executeSingleAttack(room, step.sideKey, defKey, step.act, events, undefined, {
            atkSlot: step.slot,
            defTargetIdx: targets[ti],
            spread: true,
            skipPp: ti > 0,
          });
          if (out.triggeredPivot) pivotHit = true;
        }
        if (pivotHit && attacker.stats.hp > 0 && this.aliveBringIdxs(atkSide).some((bi) => bi !== atkSide.activeIdx && bi !== atkSide.active2Idx)) {
          this.pauseDoublesForPivot(room, step.sideKey, step.slot, events);
          return;
        }
        continue;
      }

      // Alvo único: resolve slot (0/1 oponente, 2 aliado, 3 si mesmo) + redirecionamento
      let defKeyUsed: 'p1' | 'p2' = defKey;
      let defTargetIdx: number;
      const ts = step.act.targetSlot ?? 0;
      if (ts === 2) {
        defKeyUsed = step.sideKey;
        defTargetIdx = this.slotMonIdx(atkSide, step.slot === 0 ? 1 : 0);
      } else if (ts === 3 || isSelfField) {
        defKeyUsed = step.sideKey;
        defTargetIdx = atkMonIdx;
      } else {
        defTargetIdx = ts === 1 && defSide.active2Idx >= 0 ? defSide.active2Idx : defSide.activeIdx;
        if (!isSelfField) {
          const redirectorIdx = [defSide.activeIdx, defSide.active2Idx]
            .filter((i) => i >= 0 && i !== defTargetIdx)
            .find((i) => defSide.team[i].redirecting && defSide.team[i].stats.hp > 0);
          if (redirectorIdx != null) defTargetIdx = redirectorIdx;
        }
      }
      const outcome = this.executeSingleAttack(room, step.sideKey, defKeyUsed, step.act, events, undefined, {
        atkSlot: step.slot,
        defTargetIdx,
      });
      if (outcome.triggeredPivot && attacker.stats.hp > 0 && this.aliveBringIdxs(atkSide).some((bi) => bi !== atkSide.activeIdx && bi !== atkSide.active2Idx)) {
        this.pauseDoublesForPivot(room, step.sideKey, step.slot, events);
        return;
      }
    }

    room.pendingDoublesQueue = null;
    this.runDoublesEndOfTurn(room, events);
  }

  private runDoublesEndOfTurn(room: BattleRoom, events: PvpTurnAnimationEvent[]): void {
    // Telas/Tailwind contam um turno por vez (por equipe)
    for (const sideKey of ['p1', 'p2'] as const) {
      const s = room[sideKey];
      if (s.reflectTurns > 0) s.reflectTurns -= 1;
      if (s.lightScreenTurns > 0) s.lightScreenTurns -= 1;
      if (s.safeguardTurns > 0) s.safeguardTurns -= 1;
      if (s.mistTurns > 0) s.mistTurns -= 1;
      if (s.tailwindTurns > 0) s.tailwindTurns -= 1;
    }
    const effWeather = this.getEffectiveWeather(room);
    const effTerrain = this.getEffectiveTerrain(room);

    for (const sideKey of ['p1', 'p2'] as const) {
      const s = room[sideKey];
      const oppSide = room[sideKey === 'p1' ? 'p2' : 'p1'];
      for (const slot of [0, 1] as const) {
        const mi = this.slotMonIdx(s, slot);
        if (mi < 0) continue;
        const pk = s.team[mi];
        if (!pk || pk.stats.hp <= 0) continue;
        pk.turnsActive += 1;

        if (pk.perishTurns && pk.perishTurns > 0) {
          pk.perishTurns -= 1;
          if (pk.perishTurns <= 0) {
            pk.stats.hp = 0;
            const perMsg = `🎵 A contagem do Perish Song terminou e ${pk.name} desmaiou!`;
            this.addLog(room, perMsg, 'system');
            events.push({ kind: 'faint', side: sideKey, pokemonName: pk.name, hpAfter: 0, maxHp: pk.stats.maxHp, label: perMsg });
            continue;
          }
        }
        if (pk.tauntTurns && pk.tauntTurns > 0) pk.tauntTurns -= 1;
        if (pk.encoredTurns && pk.encoredTurns > 0) {
          pk.encoredTurns -= 1;
          if (pk.encoredTurns <= 0) pk.encoredMoveId = undefined;
        }
        pk.endureActive = false;
        if (/magic guard/i.test(pk.ability)) continue;

        // DoT de status
        if (pk.status === 'burn' || pk.status === 'poison' || pk.status === 'toxic') {
          const chip = Math.max(1, Math.floor(pk.stats.maxHp * (pk.status === 'burn' ? 1 / 16 : pk.status === 'toxic' ? (pk.toxicCounter || 1) / 16 : 1 / 8)));
          if (pk.status === 'toxic') pk.toxicCounter = (pk.toxicCounter || 1) + 1;
          pk.stats.hp = Math.max(0, pk.stats.hp - chip);
          this.addLog(room, `${pk.name} sofreu ${chip} de dano por ${pk.status === 'burn' ? 'queimadura' : 'veneno'}!`, 'damage');
          events.push({ kind: 'status', side: sideKey, targetSide: sideKey, moveType: pk.status === 'burn' ? 'Fire' : 'Poison', statusAfter: pk.status, damage: chip, hpAfter: pk.stats.hp, maxHp: pk.stats.maxHp });
          if (pk.stats.hp <= 0) continue;
        }
        // Leech Seed
        if (pk.seededBySide) {
          const drain = Math.max(1, Math.floor(pk.stats.maxHp / 8));
          pk.stats.hp = Math.max(0, pk.stats.hp - drain);
          this.addLog(room, `🌱 Leech Seed drenou ${drain} HP de ${pk.name}!`, 'damage');
          events.push({ kind: 'status', side: sideKey, targetSide: sideKey, moveType: 'Grass', damage: drain, hpAfter: pk.stats.hp, maxHp: pk.stats.maxHp });
          const seederIdx = slot === 0 ? oppSide.activeIdx : oppSide.active2Idx;
          const seeder = seederIdx >= 0 ? oppSide.team[seederIdx] : undefined;
          if (seeder && seeder.stats.hp > 0 && seeder.stats.hp < seeder.stats.maxHp) {
            const healed = Math.min(drain, seeder.stats.maxHp - seeder.stats.hp);
            seeder.stats.hp += healed;
            this.addLog(room, `🌱 ${seeder.name} absorveu ${healed} HP com Leech Seed!`, 'effective');
          }
          if (pk.stats.hp <= 0) continue;
        }
        // Leftovers / Black Sludge
        if (pk.stats.hp > 0 && pk.stats.hp < pk.stats.maxHp) {
          if (hasItemKeyFn(pk.heldItem, 'leftovers')) {
            const heal = Math.max(1, Math.floor(pk.stats.maxHp / 16));
            pk.stats.hp = Math.min(pk.stats.maxHp, pk.stats.hp + heal);
            events.push({ kind: 'heal', side: sideKey, targetSide: sideKey, moveType: 'Grass', moveName: 'Leftovers', hpAfter: pk.stats.hp, maxHp: pk.stats.maxHp });
          } else if (hasItemKeyFn(pk.heldItem, 'blacksludge')) {
            const isPoison = this.getEffectiveTypes(s, pk).includes('Poison');
            if (isPoison) {
              const heal = Math.max(1, Math.floor(pk.stats.maxHp / 16));
              pk.stats.hp = Math.min(pk.stats.maxHp, pk.stats.hp + heal);
              events.push({ kind: 'heal', side: sideKey, targetSide: sideKey, moveType: 'Grass', moveName: 'Black Sludge', hpAfter: pk.stats.hp, maxHp: pk.stats.maxHp });
            } else {
              const hurt = Math.max(1, Math.floor(pk.stats.maxHp / 8));
              pk.stats.hp = Math.max(0, pk.stats.hp - hurt);
              this.addLog(room, `${pk.name} perdeu ${hurt} HP por Black Sludge!`, 'damage');
            }
          }
        }
        if (pk.stats.hp <= 0) continue;
        // Clima/terreno
        if (effWeather === 'sand') {
          const types = this.getEffectiveTypes(s, pk);
          if (!types.includes('Rock') && !types.includes('Ground') && !types.includes('Steel') && !/(magic guard|sand rush|sand force|sand veil|overcoat)/i.test(pk.ability)) {
            const chip = Math.max(1, Math.floor(pk.stats.maxHp / 16));
            pk.stats.hp = Math.max(0, pk.stats.hp - chip);
            this.addLog(room, `🌪️ A tempestade de areia feriu ${pk.name} (-${chip} HP)!`, 'damage');
            events.push({ kind: 'status', side: sideKey, targetSide: sideKey, moveType: 'Rock', damage: chip, hpAfter: pk.stats.hp, maxHp: pk.stats.maxHp });
          }
        } else if (effWeather === 'hail') {
          const types = this.getEffectiveTypes(s, pk);
          if (!types.includes('Ice') && !/(magic guard|ice body|overcoat)/i.test(pk.ability)) {
            const chip = Math.max(1, Math.floor(pk.stats.maxHp / 16));
            pk.stats.hp = Math.max(0, pk.stats.hp - chip);
            this.addLog(room, `🌨️ O granizo feriu ${pk.name} (-${chip} HP)!`, 'damage');
            events.push({ kind: 'status', side: sideKey, targetSide: sideKey, moveType: 'Ice', damage: chip, hpAfter: pk.stats.hp, maxHp: pk.stats.maxHp });
          }
        }
        if (effTerrain === 'grassy' && pk.stats.hp > 0 && pk.stats.hp < pk.stats.maxHp && this.isGrounded(pk, this.getEffectiveTypes(s, pk))) {
          const heal = Math.max(1, Math.floor(pk.stats.maxHp / 16));
          pk.stats.hp = Math.min(pk.stats.maxHp, pk.stats.hp + heal);
          events.push({ kind: 'heal', side: sideKey, targetSide: sideKey, moveType: 'Grass', moveName: 'Grassy Terrain', hpAfter: pk.stats.hp, maxHp: pk.stats.maxHp });
        }
      }
    }

    room.lastEvents = events;
    if (this.doublesWipeCheck(room, events)) return;

    // Reposições de fim de turno (slots vagos com banco disponível)
    let needsAny = false;
    for (const sideKey of ['p1', 'p2'] as const) {
      const s = room[sideKey];
      const slots: number[] = [];
      for (const slot of [0, 1] as const) {
        const mi = this.slotMonIdx(s, slot);
        if (mi >= 0 && s.team[mi].stats.hp <= 0) slots.push(slot);
      }
      const benchAlive = this.aliveBringIdxs(s).some((bi) => bi !== s.activeIdx && bi !== s.active2Idx);
      s.needsSwitchSlots = benchAlive ? slots : [];
      s.needsSwitch = slots.length > 0 && benchAlive;
      if (s.needsSwitch) needsAny = true;
    }
    if (needsAny) {
      room.phase = 'forced_switch';
      this.scheduleTurnTimeout(room, 25000);
      this.scheduleAiDecision(room);
      this.broadcastRoomState(room);
      return;
    }
    this.startNextDoublesTurn(room, events);
  }

  private startNextDoublesTurn(room: BattleRoom, events: PvpTurnAnimationEvent[]): void {
    room.turn += 1;
    room.phase = 'battle';
    room.lastEvents = events;
    this.addLog(room, `Turno ${room.turn}`, 'turn');
    this.scheduleTurnTimeout(room, 45000);
    this.scheduleAiDecision(room);
    this.broadcastRoomState(room);
  }

  private finishDoublesForcedIfDone(room: BattleRoom): boolean {
    const pending = [room.p1, room.p2].some((s) => (s.needsSwitchSlots?.length ?? 0) > 0);
    if (pending) return false;
    room.p1.needsSwitch = false;
    room.p2.needsSwitch = false;
    if (room.pendingDoublesQueue) {
      const q = room.pendingDoublesQueue;
      room.pendingDoublesQueue = q;
      room.phase = 'battle';
      this.executeDoublesQueue(room, room.lastEvents);
      return true;
    }
    this.startNextDoublesTurn(room, room.lastEvents ?? []);
    return true;
  }

  private pickDoublesAiBring(room: BattleRoom): number[] {
    const ai = room.p2;
    const pl = room.p1;
    const scored = ai.team
      .map((mon, idx) => ({ idx, mon }))
      .filter((x) => x.mon.stats.hp > 0)
      .map(({ idx, mon }) => {
        const view = this.aiCombatantView(room, ai, mon);
        let bestOffense = 0;
        let worstIncoming = 0;
        for (const opp of pl.team) {
          if (opp.stats.hp <= 0) continue;
          const oppView = this.aiCombatantView(room, pl, opp);
          const off = Math.max(0, ...scoreAiMoves(view, oppView, this.aiBattleContext(room, ai, pl)).map((s) => s.expectedDamagePct));
          const inc = Math.max(0, ...scoreAiMoves(oppView, view, this.aiBattleContext(room, pl, ai)).map((s) => s.expectedDamagePct));
          bestOffense = Math.max(bestOffense, off);
          worstIncoming = Math.max(worstIncoming, inc);
        }
        return { idx, score: bestOffense - worstIncoming * 0.8 };
      })
      .sort((a, b) => b.score - a.score)
      .map((x) => x.idx);
    return scored.slice(0, 4);
  }

  private pickDoublesBenchIndex(room: BattleRoom, sideKey: 'p1' | 'p2'): number {
    const s = room[sideKey];
    const opp = room[sideKey === 'p1' ? 'p2' : 'p1'];
    const candidates = this.aliveBringIdxs(s).filter((i) => i !== s.activeIdx && i !== s.active2Idx);
    if (candidates.length === 0) return -1;
    let bestIdx = candidates[0];
    let bestScore = -Infinity;
    for (const ci of candidates) {
      const view = this.aiCombatantView(room, s, s.team[ci]);
      let offense = 0;
      let incoming = 0;
      for (const oi of [opp.activeIdx, opp.active2Idx]) {
        if (oi < 0) continue;
        const oppView = this.aiCombatantView(room, opp, opp.team[oi]);
        offense = Math.max(offense, ...scoreAiMoves(view, oppView, this.aiBattleContext(room, s, opp)).map((x) => x.expectedDamagePct));
        incoming = Math.max(incoming, ...scoreAiMoves(oppView, view, this.aiBattleContext(room, opp, s)).map((x) => x.expectedDamagePct));
      }
      const score = offense - incoming * 0.8;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = ci;
      }
    }
    return bestIdx;
  }

  private chooseDoublesAiAction(room: BattleRoom, slot: 0 | 1): PvpBattleAction | null {
    const ai = room.p2;
    const pl = room.p1;
    const monIdx = this.slotMonIdx(ai, slot);
    if (monIdx < 0) return null;
    const mon = ai.team[monIdx];
    if (!mon || mon.stats.hp <= 0) return null;
    if (mon.chargingMove) return { type: 'move', moveIndex: mon.chargingMove.moveIndex, slot };
    if (mon.rampageTurnsLeft && mon.rampageTurnsLeft > 0 && mon.rampageMoveId) {
      const rampIdx = mon.moves.findIndex((m) => m.id === mon.rampageMoveId && m.pp > 0);
      if (rampIdx !== -1) return { type: 'move', moveIndex: rampIdx, slot };
    }
    const canMega = !ai.megaUsed && !mon.isMega && canPokemonMegaEvolve(mon.speciesId, mon.heldItem, mon.moves, mon.megaAvailable);
    const hasAssaultVest = hasItemKeyFn(mon.heldItem, 'assaultvest');
    const isChoice = hasItemKeyFn(mon.heldItem, 'choiceband', 'choicespecs', 'choicescarf');
    const lockedIdx = isChoice && mon.choiceLockedMoveId ? mon.moves.findIndex((m) => m.id === mon.choiceLockedMoveId && m.pp > 0) : -1;

    const monView = this.aiCombatantView(room, ai, mon);
    const ctx = this.aiBattleContext(room, ai, pl);
    let bestScore = -Infinity;
    let bestAction: PvpBattleAction | null = null;
    const oppSlots = ([pl.activeIdx, pl.active2Idx] as number[]).filter((i) => i >= 0 && pl.team[i].stats.hp > 0);
    for (let ts = 0; ts < Math.max(1, oppSlots.length); ts++) {
      const oppIdx = oppSlots[ts] ?? pl.activeIdx;
      const oppView = this.aiCombatantView(room, pl, pl.team[oppIdx]);
      const ranked = scoreAiMoves(monView, oppView, ctx).filter((sc) => {
        const idx = mon.moves.indexOf(sc.move);
        if (idx === -1) return false;
        if (lockedIdx !== -1 && idx !== lockedIdx) return false;
        if (hasAssaultVest && sc.move.category === 'status') return false;
        if ((mon.tauntTurns || 0) > 0 && sc.move.category === 'status') return false;
        if (sc.move.id === 'batonpass' && room.format !== 'ubers' && room.format !== 'random') return false;
        return true;
      });
      for (const sc of ranked) {
        const idx = mon.moves.indexOf(sc.move);
        if (sc.score > bestScore) {
          bestScore = sc.score;
          bestAction = { type: 'move', moveIndex: idx, targetSlot: ts, slot, mega: canMega };
        }
      }
    }
    // Troca defensiva se estiver encurralado
    if (bestAction && bestAction.type === 'move') {
      const bestMove = mon.moves[bestAction.moveIndex];
      const bestPct = bestMove ? (estimateAiDamagePct(monView, this.aiCombatantView(room, pl, pl.team[pl.activeIdx]), bestMove, ctx).pct) : 0;
      if (bestPct < 18 && lockedIdx === -1) {
        const benchIdx = this.pickDoublesBenchIndex(room, 'p2');
        if (benchIdx !== -1) {
          const benchView = this.aiCombatantView(room, ai, ai.team[benchIdx]);
          const oppView = this.aiCombatantView(room, pl, pl.team[pl.activeIdx]);
          const benchIn = Math.max(0, ...scoreAiMoves(oppView, benchView, this.aiBattleContext(room, pl, ai)).map((x) => x.expectedDamagePct));
          const monIn = Math.max(0, ...scoreAiMoves(oppView, monView, this.aiBattleContext(room, pl, ai)).map((x) => x.expectedDamagePct));
          if (benchIn < monIn * 0.6) return { type: 'switch', index: benchIdx, slot };
        }
      }
    }
    return bestAction;
  }

  private doublesTimeoutDefaults(room: BattleRoom): void {
    if (room.phase === 'team_preview') {
      for (const sideKey of ['p1', 'p2'] as const) {
        const s = room[sideKey];
        if (!s.pendingAction) {
          const bring = s.team.map((p, i) => i).filter((i) => s.team[i].stats.hp > 0).slice(0, 4);
          s.pendingAction = { type: 'lead', index: bring[0] ?? 0, bring };
        }
      }
      this.resolveTeamPreview(room);
      return;
    }
    if (room.phase === 'forced_switch') {
      for (const sideKey of ['p1', 'p2'] as const) {
        const s = room[sideKey];
        while ((s.needsSwitchSlots?.length ?? 0) > 0) {
          const slot = s.needsSwitchSlots![0] as 0 | 1;
          const bench = this.aliveBringIdxs(s).find((i) => i !== s.activeIdx && i !== s.active2Idx);
          if (bench == null) {
            s.needsSwitchSlots = [];
            break;
          }
          const wasPivotPause = room.pendingDoublesQueue != null && s.pendingPivotSlotD === slot;
          this.performSwitch(room, sideKey, bench, room.lastEvents, wasPivotPause ? 'pivô' : 'entrada', slot);
          s.needsSwitchSlots = (s.needsSwitchSlots ?? []).filter((x) => x !== slot);
          if (s.pendingPivotSlotD === slot) s.pendingPivotSlotD = undefined;
        }
        if ((s.needsSwitchSlots?.length ?? 0) === 0) s.needsSwitch = false;
      }
      if (!this.finishDoublesForcedIfDone(room)) this.broadcastRoomState(room);
      return;
    }
    if (room.phase === 'battle') {
      for (const sideKey of ['p1', 'p2'] as const) {
        const s = room[sideKey];
        s.pendingActionsD ??= [null, null];
        ([0, 1] as const).forEach((slot) => {
          const mi = this.slotMonIdx(s, slot);
          const mon = mi >= 0 ? s.team[mi] : undefined;
          if (!mon || mon.stats.hp <= 0 || s.pendingActionsD![slot]) return;
          let moveIndex = mon.moves.findIndex((m) => m.pp > 0);
          if (mon.chargingMove) moveIndex = mon.chargingMove.moveIndex;
          else if (mon.rampageTurnsLeft && mon.rampageTurnsLeft > 0 && mon.rampageMoveId) {
            const ri = mon.moves.findIndex((m) => m.id === mon.rampageMoveId && m.pp > 0);
            if (ri !== -1) moveIndex = ri;
          }
          s.pendingActionsD![slot] = { type: 'move', moveIndex: Math.max(0, moveIndex), slot };
        });
      }
      const done = (s: BattleSide) =>
        ([0, 1] as const).every((sl) => {
          const mi = this.slotMonIdx(s, sl);
          return mi < 0 || (s.team[mi]?.stats.hp ?? 0) <= 0 || s.pendingActionsD?.[sl] != null;
        });
      if (done(room.p1) && done(room.p2)) this.resolveDoublesTurn(room);
      else this.broadcastRoomState(room);
    }
  }

  private resolveTeamPreview(room: BattleRoom): void {
    if (room.format === 'doubles') {
      this.resolveDoublesPreview(room);
      return;
    }
    const p1Lead = room.p1.pendingAction?.type === 'lead' ? room.p1.pendingAction.index : 0;
    const p2Lead = room.p2.pendingAction?.type === 'lead' ? room.p2.pendingAction.index : 0;

    room.p1.activeIdx = clamp(p1Lead, 0, room.p1.team.length - 1);
    room.p2.activeIdx = clamp(p2Lead, 0, room.p2.team.length - 1);
    room.p1.pendingAction = null;
    room.p2.pendingAction = null;
    room.phase = 'battle';
    room.turn = 1;

    const p1Mon = room.p1.team[room.p1.activeIdx];
    const p2Mon = room.p2.team[room.p2.activeIdx];
    const events: PvpTurnAnimationEvent[] = [
      {
        kind: 'switch',
        side: 'p1',
        activeIdxAfter: room.p1.activeIdx,
        pokemonName: p1Mon.name,
        hpAfter: p1Mon.stats.hp,
        maxHp: p1Mon.stats.maxHp,
        isMegaAfter: p1Mon.isMega,
        formIdAfter: p1Mon.formId,
        formNameAfter: p1Mon.formName,
        typesAfter: this.getEffectiveTypes(room.p1, p1Mon),
        statusAfter: p1Mon.status,
        label: `${room.p1.name} enviou ${p1Mon.name}!`,
      },
      {
        kind: 'switch',
        side: 'p2',
        activeIdxAfter: room.p2.activeIdx,
        pokemonName: p2Mon.name,
        hpAfter: p2Mon.stats.hp,
        maxHp: p2Mon.stats.maxHp,
        isMegaAfter: p2Mon.isMega,
        formIdAfter: p2Mon.formId,
        formNameAfter: p2Mon.formName,
        typesAfter: this.getEffectiveTypes(room.p2, p2Mon),
        statusAfter: p2Mon.status,
        label: `${room.p2.name} enviou ${p2Mon.name}!`,
      },
    ];

    this.addLog(room, `Turno 1`, 'turn');
    this.addLog(room, `${room.p1.name} enviou ${p1Mon.name}!`, 'switch');
    this.addLog(room, `${room.p2.name} enviou ${p2Mon.name}!`, 'switch');

    const spe1 = this.getEffectiveSpeed(room, room.p1, p1Mon);
    const spe2 = this.getEffectiveSpeed(room, room.p2, p2Mon);
    const entryOrder: ('p1' | 'p2')[] =
      spe2 > spe1 || (spe1 === spe2 && this.rng() < 0.5) ? ['p2', 'p1'] : ['p1', 'p2'];
    entryOrder.forEach((sideKey) => {
      this.triggerEntryAbilities(room, sideKey, events);
    });
    room.lastEvents = events;

    this.scheduleTurnTimeout(room, 45000);
    this.scheduleAiDecision(room);
    this.broadcastRoomState(room);
  }

  private resolveForcedSwitches(room: BattleRoom): void {
    const events: PvpTurnAnimationEvent[] = [];
    (['p1', 'p2'] as const).forEach((sideKey) => {
      const s = room[sideKey];
      if (s.needsSwitch && s.pendingAction?.type === 'switch') {
        const wasPivot = s.switchReason === 'pivot';
        const targetIdx = s.pendingAction.index;
        s.needsSwitch = false;
        s.switchReason = undefined;
        s.pendingAction = null;
        this.performSwitch(room, sideKey, targetIdx, events, wasPivot ? 'pivô' : 'entrada');
      }
    });

    const p1Alive = room.p1.team.some((p) => p.stats.hp > 0);
    const p2Alive = room.p2.team.some((p) => p.stats.hp > 0);
    if (!p1Alive && !p2Alive) {
      room.lastEvents = events;
      this.finishMatch(room, 'p1', 'Empate duplo resolvido para o desafiante');
      return;
    }
    if (!p1Alive) {
      room.lastEvents = events;
      this.finishMatch(room, 'p2', 'Todos os Pokémon derrotados');
      return;
    }
    if (!p2Alive) {
      room.lastEvents = events;
      this.finishMatch(room, 'p1', 'Todos os Pokémon derrotados');
      return;
    }

    // If a Pokémon fainted directly to Stealth Rock upon switching in, stay in forced_switch
    const p1Down = room.p1.team[room.p1.activeIdx].stats.hp <= 0;
    const p2Down = room.p2.team[room.p2.activeIdx].stats.hp <= 0;
    if (p1Down || p2Down) {
      room.p1.needsSwitch = p1Down;
      room.p1.switchReason = p1Down ? 'faint' : undefined;
      room.p2.needsSwitch = p2Down;
      room.p2.switchReason = p2Down ? 'faint' : undefined;
      room.phase = 'forced_switch';
      room.lastEvents = events;
      this.scheduleTurnTimeout(room, 25000);
      this.scheduleAiDecision(room);
      this.broadcastRoomState(room);
      return;
    }

    if (room.pendingTurn) {
      const pending = room.pendingTurn;
      room.pendingTurn = undefined;
      room.phase = 'battle';
      this.continueTurnExecution(room, pending.remainingAttackers, events, pending.runEndOfTurnAfter);
      return;
    }

    room.phase = 'battle';
    room.turn += 1;
    room.lastEvents = events;
    this.addLog(room, `Turno ${room.turn}`, 'turn');
    this.scheduleTurnTimeout(room, 45000);
    this.scheduleAiDecision(room);
    this.broadcastRoomState(room);
  }

  private getEffectiveTypes(_side: BattleSide, pk: BattlePokemon): [ElementType, ElementType?] {
    if (pk.isMega && pk.megaTypes && pk.types.length > 0) return pk.types as [ElementType, ElementType?];
    if (pk.isMega && pk.megaTypes) return pk.megaTypes;
    return pk.types;
  }

  private getEffectiveWeather(room: BattleRoom): WeatherKind {
    const p1Mon = room.p1.team[room.p1.activeIdx];
    const p2Mon = room.p2.team[room.p2.activeIdx];
    if (
      (p1Mon && p1Mon.stats.hp > 0 && /(air lock|cloud nine)/i.test(p1Mon.ability)) ||
      (p2Mon && p2Mon.stats.hp > 0 && /(air lock|cloud nine)/i.test(p2Mon.ability))
    ) {
      return 'none';
    }
    return room.weather.kind;
  }

  private getEffectiveTerrain(room: BattleRoom): TerrainKind {
    return room.terrain.kind;
  }

  private isGrounded(pk: BattlePokemon, types: [ElementType, ElementType?], ignoreAbility = false): boolean {
    if (types.includes('Flying')) return false;
    if (!ignoreAbility && /levitate/i.test(pk.ability)) return false;
    if (hasItemKeyFn(pk.heldItem, 'airballoon') && !pk.balloonPopped) return false;
    return true;
  }

  private setStanceForm(pk: BattlePokemon, form: 'shield' | 'blade'): boolean {
    if (pk.stanceForm === form) return false;
    const sp = POKEMON_SPECIES.find((s) => s.id === pk.speciesId);
    if (!sp) return false;
    const baseOverride =
      form === 'shield'
        ? { ...sp.baseStats, atk: 50, def: 150, spa: 50, spd: 150 }
        : { ...sp.baseStats, atk: 150, def: 50, spa: 150, spd: 50 };
    const virtualSp: PokemonSpecies = { ...sp, baseStats: baseOverride };
    const prevHp = pk.stats.hp;
    const newStats = calculateStats(virtualSp, pk.level, pk.ivs, pk.evs, pk.nature);
    pk.stats = { ...newStats, hp: clamp(prevHp, 0, newStats.maxHp) };
    pk.stanceForm = form;
    pk.formId = form === 'blade' ? 10026 : 681;
    pk.formName = form === 'blade' ? 'Aegislash-Blade' : 'Aegislash';
    return true;
  }

  private applyMegaEvolution(
    room: BattleRoom,
    sideKey: 'p1' | 'p2',
    events: PvpTurnAnimationEvent[],
    slot: 0 | 1 = 0
  ): boolean {
    const s = room[sideKey];
    const pk = s.team[slot === 1 && s.active2Idx >= 0 ? s.active2Idx : s.activeIdx];
    if (!pk || pk.stats.hp <= 0 || s.megaUsed || pk.isMega || !canPokemonMegaEvolve(pk.speciesId, pk.heldItem, pk.moves, pk.megaAvailable)) {
      return false;
    }

    s.megaUsed = true;
    pk.isMega = true;
    const mName = pk.megaName || `Mega ${pk.name}`;
    const formId = resolveSpriteFormId(pk.speciesId, {
      isMega: true,
      megaName: mName,
      heldItem: pk.heldItem,
    });
    pk.formId = formId;
    pk.formName = mName;
    if (!pk.megaApplied) {
      const sp = POKEMON_SPECIES.find((spec) => spec.id === pk.speciesId);
      if (sp) {
        const newStats = calculateStats(sp, pk.level, pk.ivs, pk.evs, pk.nature, pk.megaBoost);
        const lostHp = Math.max(0, pk.stats.maxHp - pk.stats.hp);
        pk.stats = {
          ...newStats,
          hp: Math.max(1, newStats.maxHp - lostHp),
        };
      }
      if (pk.megaTypes) {
        pk.types = [...pk.megaTypes] as [ElementType, ElementType?];
        pk.baseTypes = [...pk.megaTypes] as [ElementType, ElementType?];
      }
      if (pk.megaAbility) {
        pk.ability = pk.megaAbility;
        pk.baseAbility = pk.megaAbility;
      }
      pk.megaApplied = true;
    }

    const msg = `✨ ${pk.name} de ${s.name} Mega Evoluiu para ${mName}!`;
    events.push({
      kind: 'mega',
      side: sideKey,
      moveType: pk.megaTypes?.[0] || pk.types[0],
      moveName: 'Mega Evolução',
      pokemonName: mName,
      isMegaAfter: true,
      formIdAfter: formId,
      formNameAfter: mName,
      typesAfter: [...pk.types] as [ElementType, ElementType?],
      weatherAfter: this.getEffectiveWeather(room),
      terrainAfter: this.getEffectiveTerrain(room),
      label: msg,
    });
    this.addLog(room, msg, 'effective');
    return true;
  }

  private getEffectiveSpeed(room: BattleRoom, side: BattleSide, pk: BattlePokemon): number {
    let spe = pk.stats.spe;
    spe = Math.floor(spe * stageMultiplier(pk.stages.spe));
    if (side.tailwindTurns > 0) spe = Math.floor(spe * 2);
    const weather = this.getEffectiveWeather(room);
    if (weather === 'sun' && /chlorophyll/i.test(pk.ability)) spe = Math.floor(spe * 2);
    if (weather === 'rain' && /swift swim/i.test(pk.ability)) spe = Math.floor(spe * 2);
    if (weather === 'sand' && /sand rush/i.test(pk.ability)) spe = Math.floor(spe * 2);
    if (this.getEffectiveTerrain(room) === 'electric' && /surge surfer/i.test(pk.ability)) spe = Math.floor(spe * 2);
    if (pk.unburdenActive && /unburden/i.test(pk.ability)) spe = Math.floor(spe * 2);
    if (hasItemKeyFn(pk.heldItem, 'choicescarf')) spe = Math.floor(spe * 1.5);
    const isQuickFeet = /quick feet/i.test(pk.ability);
    if (pk.status === 'paralyze' && !isQuickFeet) spe = Math.floor(spe * 0.5);
    if (pk.status !== 'none' && isQuickFeet) spe = Math.floor(spe * 1.5);
    void side;
    return Math.max(1, spe);
  }

  private adjustStage(pk: BattlePokemon, stat: keyof PvpStatStages, delta: number): number {
    const before = pk.stages[stat] || 0;
    const after = clamp(before + delta, -6, 6);
    pk.stages[stat] = after;
    if (stat === 'atk') pk.atkStage = after;
    return after - before;
  }

  private applyOpponentStatDrop(
    room: BattleRoom,
    sourceSideKey: 'p1' | 'p2',
    targetSideKey: 'p1' | 'p2',
    target: BattlePokemon,
    stat: keyof PvpStatStages,
    delta: number,
    ignoresAbility: boolean,
    events: PvpTurnAnimationEvent[],
    customLog?: string
  ): number {
    if (delta >= 0 || target.stats.hp <= 0) return 0;
    if (!ignoresAbility && room[targetSideKey].mistTurns > 0) return 0;
    if (!ignoresAbility) {
      if (/(clear body|full metal body|white smoke)/i.test(target.ability)) return 0;
      if (stat === 'atk' && /hyper cutter/i.test(target.ability)) return 0;
      if (stat === 'def' && /big pecks/i.test(target.ability)) return 0;
    }
    const diff = this.adjustStage(target, stat, delta);
    if (diff < 0) {
      const msg = customLog || `${target.name} teve ${stat.toUpperCase()} reduzido (${diff})!`;
      this.addLog(room, msg, 'status');
      events.push({
        kind: 'buff',
        side: sourceSideKey,
        targetSide: targetSideKey,
        moveType: 'Normal',
        stagesAfter: { ...target.stages },
        label: msg,
      });
      if (/competitive/i.test(target.ability)) {
        const g = this.adjustStage(target, 'spa', 2);
        if (g > 0) {
          const cMsg = `🔥 Competitive elevou o Sp. Atk de ${target.name} (+${g} SpA)!`;
          this.addLog(room, cMsg, 'effective');
          events.push({ kind: 'buff', side: targetSideKey, targetSide: targetSideKey, moveType: 'Psychic', moveName: 'Competitive', stagesAfter: { ...target.stages }, label: cMsg });
        }
      } else if (/defiant/i.test(target.ability)) {
        const g = this.adjustStage(target, 'atk', 2);
        if (g > 0) {
          const dMsg = `⚔️ Defiant elevou o Ataque de ${target.name} (+${g} Atk)!`;
          this.addLog(room, dMsg, 'effective');
          events.push({ kind: 'buff', side: targetSideKey, targetSide: targetSideKey, moveType: 'Fighting', moveName: 'Defiant', stagesAfter: { ...target.stages }, label: dMsg });
        }
      }
    }
    return diff;
  }

  // Consumable held items are eaten/destroyed in PvP too (berries, seeds,
  // Power Herb, Weakness Policy, Air Balloon...) — losing the item triggers Unburden.
  private consumeHeldItem(mon: BattlePokemon): string | undefined {
    const item = mon.heldItem;
    if (!item) return undefined;
    mon.heldItem = undefined;
    if (/unburden/i.test(mon.ability)) mon.unburdenActive = true;
    return item;
  }

  private tryCureWithLumBerry(
    room: BattleRoom,
    sideKey: 'p1' | 'p2',
    mon: BattlePokemon,
    events: PvpTurnAnimationEvent[]
  ): boolean {
    const cureBerries: Record<string, { label: string; cure: string }> = {
      lumberry: { label: 'Lum Berry', cure: 'all' },
      cheriberry: { label: 'Cheri Berry', cure: 'paralyze' },
      chestoberry: { label: 'Chesto Berry', cure: 'sleep' },
      pechaberry: { label: 'Pecha Berry', cure: 'poison' },
      rawstberry: { label: 'Rawst Berry', cure: 'burn' },
      aspearberry: { label: 'Aspear Berry', cure: 'freeze' },
      persimberry: { label: 'Persim Berry', cure: 'confusion' },
    };
    const berryCfg = cureBerries[itemKeyFn(mon.heldItem)];
    if (!berryCfg) return false;
    const curesStatus = mon.status !== 'none' && (berryCfg.cure === 'all' || mon.status === berryCfg.cure || (berryCfg.cure === 'poison' && mon.status === 'toxic'));
    const curesConfusion = (berryCfg.cure === 'all' || berryCfg.cure === 'confusion') && Boolean(mon.confusedTurns);
    if (!curesStatus && !curesConfusion) return false;
    if (curesStatus) {
      mon.status = 'none';
      mon.sleepTurns = undefined;
      mon.toxicCounter = undefined;
    }
    if (curesConfusion) mon.confusedTurns = undefined;
    this.consumeHeldItem(mon);
    const msg = curesStatus
      ? `🍒 ${mon.name} curou o status com ${berryCfg.label}!`
      : `🍒 ${mon.name} curou a confusão com ${berryCfg.label}!`;
    this.addLog(room, msg, 'effective');
    events.push({
      kind: 'heal',
      side: sideKey,
      targetSide: sideKey,
      moveType: 'Grass',
      moveName: berryCfg.label,
      statusAfter: 'none',
      label: msg,
    });
    return true;
  }

  private triggerEntryAbilities(room: BattleRoom, sideKey: 'p1' | 'p2', events: PvpTurnAnimationEvent[], monIdx?: number): void {
    const s = room[sideKey];
    const oppKey = sideKey === 'p1' ? 'p2' : 'p1';
    const oppSide = room[oppKey];
    const mon = s.team[monIdx ?? s.activeIdx];
    const oppMon = oppSide.team[oppSide.activeIdx];
    if (!mon || mon.stats.hp <= 0) return;

    // Primal Reversion (Kyogre + Blue Orb / Groudon + Red Orb)
    if (
      !mon.primalReverted &&
      ((mon.speciesId === 382 && hasItemKeyFn(mon.heldItem, 'blueorb')) ||
        (mon.speciesId === 383 && hasItemKeyFn(mon.heldItem, 'redorb')))
    ) {
      mon.primalReverted = true;
      const isKyogre = mon.speciesId === 382;
      const sp = POKEMON_SPECIES.find((spec) => spec.id === mon.speciesId);
      if (sp) {
        const primalBoost = isKyogre ? { atk: 50, spa: 30, spd: 20 } : { atk: 30, def: 20, spa: 50 };
        const newStats = calculateStats(sp, mon.level, mon.ivs, mon.evs, mon.nature, primalBoost);
        const lostHp = Math.max(0, mon.stats.maxHp - mon.stats.hp);
        mon.stats = { ...newStats, hp: Math.max(1, newStats.maxHp - lostHp) };
      }
      if (!isKyogre) {
        mon.types = ['Fire', 'Ground'];
        mon.baseTypes = ['Fire', 'Ground'];
      }
      mon.ability = isKyogre ? 'Drizzle' : 'Drought';
      mon.baseAbility = mon.ability;
      mon.formId = isKyogre ? 10077 : 10078;
      mon.formName = isKyogre ? 'Primal Kyogre' : 'Primal Groudon';
      const pMsg = `🌀 ${mon.name} realizou a Reversão Primitiva para ${mon.formName}!`;
      this.addLog(room, pMsg, 'effective');
      events.push({
        kind: 'transform',
        side: sideKey,
        targetSide: sideKey,
        moveType: isKyogre ? 'Water' : 'Fire',
        moveName: 'Primal Reversion',
        pokemonName: mon.formName,
        formIdAfter: mon.formId,
        formNameAfter: mon.formName,
        typesAfter: [...mon.types] as [ElementType, ElementType?],
        label: pMsg,
      });
    }

    // Illusion activates if another teammate is alive
    if (/illusion/i.test(mon.baseAbility)) {
      const hasDisguisePartner = s.team.some((p, idx) => idx !== s.activeIdx && p.stats.hp > 0);
      mon.illusionActive = hasDisguisePartner;
    }

    // Weather & Terrain setters
    if (/drought/i.test(mon.ability)) {
      if (room.weather.kind !== 'sun') {
        const sunTurns = hasItemKeyFn(mon.heldItem, 'heatrock') ? 8 : 5;
        room.weather = { kind: 'sun', turns: sunTurns };
        const effW = this.getEffectiveWeather(room);
        const msg = `☀️ Drought de ${mon.name} intensificou o sol!`;
        this.addLog(room, msg, 'effective');
        events.push({
          kind: 'buff',
          side: sideKey,
          targetSide: sideKey,
          moveType: 'Fire',
          moveName: 'Drought',
          weatherAfter: effW,
          label: msg,
        });
      }
    } else if (/drizzle/i.test(mon.ability)) {
      if (room.weather.kind !== 'rain') {
        const rainTurns = hasItemKeyFn(mon.heldItem, 'damprock') ? 8 : 5;
        room.weather = { kind: 'rain', turns: rainTurns };
        const effW = this.getEffectiveWeather(room);
        const msg = `🌧️ Drizzle de ${mon.name} trouxe chuva intensa!`;
        this.addLog(room, msg, 'effective');
        events.push({
          kind: 'buff',
          side: sideKey,
          targetSide: sideKey,
          moveType: 'Water',
          moveName: 'Drizzle',
          weatherAfter: effW,
          label: msg,
        });
      }
    } else if (/sand stream/i.test(mon.ability)) {
      if (room.weather.kind !== 'sand') {
        const sandTurns = hasItemKeyFn(mon.heldItem, 'smoothrock') ? 8 : 5;
        room.weather = { kind: 'sand', turns: sandTurns };
        const effW = this.getEffectiveWeather(room);
        const msg = `🌪️ Sand Stream de ${mon.name} ergueu uma tempestade de areia!`;
        this.addLog(room, msg, 'effective');
        events.push({
          kind: 'buff',
          side: sideKey,
          targetSide: sideKey,
          moveType: 'Rock',
          moveName: 'Sand Stream',
          weatherAfter: effW,
          label: msg,
        });
      }
    } else if (/snow warning/i.test(mon.ability)) {
      if (room.weather.kind !== 'hail') {
        const hailTurns = hasItemKeyFn(mon.heldItem, 'icyrock') ? 8 : 5;
        room.weather = { kind: 'hail', turns: hailTurns };
        const effW = this.getEffectiveWeather(room);
        const msg = `🌨️ Snow Warning de ${mon.name} invocou granizo!`;
        this.addLog(room, msg, 'effective');
        events.push({
          kind: 'buff',
          side: sideKey,
          targetSide: sideKey,
          moveType: 'Ice',
          moveName: 'Snow Warning',
          weatherAfter: effW,
          label: msg,
        });
      }
    }

    const terrainMeta: Record<Exclude<TerrainKind, 'none'>, { regex: RegExp; moveName: string; moveType: ElementType; msg: string }> = {
      electric: {
        regex: /electric surge/i,
        moveName: 'Electric Surge',
        moveType: 'Electric',
        msg: `⚡ Electric Surge de ${mon.name} eletrificou o campo!`,
      },
      psychic: {
        regex: /psychic surge/i,
        moveName: 'Psychic Surge',
        moveType: 'Psychic',
        msg: `🔮 Psychic Surge de ${mon.name} envolveu o campo em energia psíquica!`,
      },
      grassy: {
        regex: /grassy surge/i,
        moveName: 'Grassy Surge',
        moveType: 'Grass',
        msg: `🌿 Grassy Surge de ${mon.name} cobriu o campo de grama viva!`,
      },
      misty: {
        regex: /misty surge/i,
        moveName: 'Misty Surge',
        moveType: 'Fairy',
        msg: `🌫️ Misty Surge de ${mon.name} espalhou névoa protetora pelo campo!`,
      },
    };
    (['electric', 'psychic', 'grassy', 'misty'] as const).forEach((tk) => {
      const cfg = terrainMeta[tk];
      if (cfg.regex.test(mon.ability) && room.terrain.kind !== tk) {
        const tTurns = hasItemKeyFn(mon.heldItem, 'terrainextender') ? 8 : 5;
        room.terrain = { kind: tk, turns: tTurns };
        this.addLog(room, cfg.msg, 'effective');
        events.push({
          kind: 'buff',
          side: sideKey,
          targetSide: sideKey,
          moveType: cfg.moveType,
          moveName: cfg.moveName,
          terrainAfter: tk,
          label: cfg.msg,
        });
      }
    });

    // Terrain Seed items (Electric/Grassy Seed -> +1 Def, Psychic/Misty Seed -> +1 SpD)
    const activeTerrain = this.getEffectiveTerrain(room);
    const heldLower = itemKeyFn(mon.heldItem);
    const seedMatch: Record<string, { terrain: Exclude<TerrainKind, 'none'>; stat: 'def' | 'spd'; moveType: ElementType; label: string }> = {
      electricseed: { terrain: 'electric', stat: 'def', moveType: 'Electric', label: 'Electric Seed' },
      grassyseed: { terrain: 'grassy', stat: 'def', moveType: 'Grass', label: 'Grassy Seed' },
      psychicseed: { terrain: 'psychic', stat: 'spd', moveType: 'Psychic', label: 'Psychic Seed' },
      mistyseed: { terrain: 'misty', stat: 'spd', moveType: 'Fairy', label: 'Misty Seed' },
    };
    const seedCfg = seedMatch[heldLower];
    if (seedCfg && activeTerrain === seedCfg.terrain) {
      const gained = this.adjustStage(mon, seedCfg.stat, 1);
      if (gained > 0) {
        this.consumeHeldItem(mon);
        const sMsg = `🌱 ${seedCfg.label} de ${mon.name} elevou ${seedCfg.stat.toUpperCase()} (+1)!`;
        this.addLog(room, sMsg, 'effective');
        events.push({
          kind: 'buff',
          side: sideKey,
          targetSide: sideKey,
          moveType: seedCfg.moveType,
          moveName: seedCfg.label,
          stagesAfter: { ...mon.stages },
          label: sMsg,
        });
      }
    }

    if (/(air lock|cloud nine)/i.test(mon.ability) && room.weather.kind !== 'none') {
      const msg = `🌤️ ${mon.ability} de ${mon.name} anulou os efeitos do clima!`;
      this.addLog(room, msg, 'system');
      events.push({
        kind: 'buff',
        side: sideKey,
        targetSide: sideKey,
        moveType: 'Normal',
        moveName: mon.ability,
        weatherAfter: 'none',
        label: msg,
      });
    }

    if (!oppMon || oppMon.stats.hp <= 0) return;

    // Trace copies opponent's ability
    if (/trace/i.test(mon.ability) && !/(trace|illusion|stance change|disguise|multitype|forecast)/i.test(oppMon.ability)) {
      mon.ability = oppMon.ability;
      const msg = `🔎 Trace de ${mon.name} copiou ${oppMon.ability} de ${oppMon.name}!`;
      this.addLog(room, msg, 'effective');
      events.push({ kind: 'buff', side: sideKey, targetSide: sideKey, moveType: 'Psychic', moveName: 'Trace', label: msg });
      if (/^(intimidate|drought|drizzle|sand stream|electric surge|psychic surge|grassy surge|misty surge|download)$/i.test(mon.ability)) {
        this.triggerEntryAbilities(room, sideKey, events);
      }
    }

    // Download boosts Atk or SpA based on opponent defenses
    if (/download/i.test(mon.ability)) {
      const oppDef = oppMon.stats.def * stageMultiplier(oppMon.stages.def);
      const oppSpd = oppMon.stats.spd * stageMultiplier(oppMon.stages.spd);
      const boostStat: 'atk' | 'spa' = oppDef < oppSpd ? 'atk' : 'spa';
      const g = this.adjustStage(mon, boostStat, 1);
      if (g > 0) {
        const msg = `💾 Download elevou o ${boostStat.toUpperCase()} de ${mon.name} (+1)!`;
        this.addLog(room, msg, 'effective');
        events.push({ kind: 'buff', side: sideKey, targetSide: sideKey, moveType: 'Electric', moveName: 'Download', stagesAfter: { ...mon.stages }, label: msg });
      }
    }

    // Intimidate (-1 Atk to opponent, blocked by Clear Body/Full Metal Body/Inner Focus/Hyper Cutter/White Smoke)
    if (/^intimidate$/i.test((mon.ability || '').trim())) {
      const blocked = /(clear body|full metal body|hyper cutter|inner focus|white smoke)/i.test(oppMon.ability);
      if (blocked) {
        const bMsg = `🛡️ ${oppMon.ability} de ${oppMon.name} bloqueou Intimidate de ${mon.name}!`;
        this.addLog(room, bMsg, 'system');
        events.push({
          kind: 'buff',
          side: sideKey,
          targetSide: oppKey,
          moveType: 'Normal',
          moveName: 'Intimidate',
          stagesAfter: { ...oppMon.stages },
          label: bMsg,
        });
      } else {
        const diff = this.applyOpponentStatDrop(
          room,
          sideKey,
          oppKey,
          oppMon,
          'atk',
          -1,
          false,
          events,
          `🦁 ${mon.name} intimidou ${oppMon.name} (-1 Atk)!`
        );
        if (diff < 0 && /rattled/i.test(oppMon.ability)) {
          const rGain = this.adjustStage(oppMon, 'spe', 1);
          if (rGain > 0) {
            const rMsg = `⚡ Rattled elevou a Velocidade de ${oppMon.name} (+1 Spe)!`;
            this.addLog(room, rMsg, 'effective');
            events.push({ kind: 'buff', side: oppKey, targetSide: oppKey, moveType: 'Electric', moveName: 'Rattled', stagesAfter: { ...oppMon.stages }, label: rMsg });
          }
        }
      }
    }
  }

  private performSwitch(
    room: BattleRoom,
    sideKey: 'p1' | 'p2',
    newIdx: number,
    events: PvpTurnAnimationEvent[],
    mode: 'normal' | 'pivô' | 'entrada' = 'normal',
    slot: 0 | 1 = 0
  ): void {
    const s = room[sideKey];
    const prev = s.team[slot === 1 && s.active2Idx >= 0 ? s.active2Idx : s.activeIdx];
    if (prev) {
      prev.stages = emptyStages();
      prev.atkStage = 0;
      prev.choiceLockedMoveId = undefined;
      prev.seededBySide = undefined;
      prev.substituteHp = 0;
      prev.perishTurns = 0;
      prev.tauntTurns = 0;
      prev.encoredMoveId = undefined;
      prev.encoredTurns = 0;
      prev.endureActive = false;
      prev.destinyBond = false;
      prev.lastMoveId = undefined;
      prev.guardProtected = false;
      prev.guardKind = undefined;
      prev.flinchedD = false;
      prev.redirecting = false;
      prev.wideGuard = false;
      prev.quickGuard = false;
      prev.helpingHandBoost = false;
      prev.rampageMoveId = undefined;
      prev.rampageTurnsLeft = undefined;
      prev.chargingMove = undefined;
      prev.confusedTurns = undefined;
      prev.turnsActive = 0;
      prev.flashFireBoosted = false;
      prev.unburdenActive = false;
      prev.illusionActive = false;
      // Restore types (e.g. Protean) on switch-out
      if (prev.isMega && prev.megaTypes) {
        prev.types = [...prev.megaTypes] as [ElementType, ElementType?];
      } else {
        prev.types = [...prev.baseTypes] as [ElementType, ElementType?];
      }
      if (/stance change/i.test(prev.ability)) {
        this.setStanceForm(prev, 'shield');
      }
      if (/trace/i.test(prev.baseAbility)) {
        prev.ability = prev.baseAbility;
      }
      if (prev.ability.trim().toLowerCase() === 'natural cure' && prev.status !== 'none') {
        prev.status = 'none';
        prev.sleepTurns = undefined;
        prev.toxicCounter = undefined;
      }
      if (/regenerator/i.test(prev.ability) && prev.stats.hp > 0 && prev.stats.hp < prev.stats.maxHp) {
        const regen = Math.max(1, Math.floor(prev.stats.maxHp / 3));
        prev.stats.hp = Math.min(prev.stats.maxHp, prev.stats.hp + regen);
      }
    }

    if (slot === 1) s.active2Idx = newIdx;
    else s.activeIdx = newIdx;
    s.protectedThisTurn = false;
    s.protectedKind = undefined;
    s.protectStreak = 0;
    s.flinched = false;

    const incoming = s.team[newIdx];
    incoming.stages = emptyStages();
    incoming.atkStage = 0;
    incoming.choiceLockedMoveId = undefined;
    incoming.seededBySide = undefined;
    incoming.rampageMoveId = undefined;
    incoming.rampageTurnsLeft = undefined;
    incoming.chargingMove = undefined;
    incoming.confusedTurns = undefined;
    incoming.turnsActive = 0;
    incoming.flashFireBoosted = false;
    incoming.unburdenActive = false;
    incoming.substituteHp = 0;
    incoming.perishTurns = 0;
    incoming.tauntTurns = 0;
    incoming.encoredMoveId = undefined;
    incoming.encoredTurns = 0;
    incoming.endureActive = false;
    incoming.destinyBond = false;
    incoming.lastMoveId = undefined;
    incoming.guardProtected = false;
    incoming.guardKind = undefined;
    incoming.flinchedD = false;
    incoming.redirecting = false;
    incoming.wideGuard = false;
    incoming.quickGuard = false;
    incoming.helpingHandBoost = false;
    incoming.enteredBattle = true;
    // Baton Pass: recebe boosts/sub/perish de quem saiu
    if (s.pendingBatonPass) {
      incoming.stages = { ...s.pendingBatonPass.stages };
      incoming.atkStage = incoming.stages.atk;
      incoming.substituteHp = s.pendingBatonPass.substituteHp;
      incoming.perishTurns = s.pendingBatonPass.perishTurns;
      s.pendingBatonPass = undefined;
    }
    // Healing Wish/Lunar Dance pending: entra totalmente curado
    if (s.pendingWishHeal) {
      s.pendingWishHeal = false;
      incoming.stats.hp = incoming.stats.maxHp;
      incoming.status = 'none';
      incoming.sleepTurns = undefined;
      incoming.toxicCounter = undefined;
      incoming.confusedTurns = undefined;
    }

    const switchText =
      mode === 'entrada'
        ? `${s.name} enviou ${incoming.name}!`
        : `${s.name} retirou ${prev?.name || 'seu Pokémon'} e enviou ${incoming.name}!`;

    this.addLog(room, switchText, 'switch');
    events.push({
      kind: 'switch',
      side: sideKey,
      activeIdxAfter: s.activeIdx,
      pokemonName: incoming.name,
      hpAfter: incoming.stats.hp,
      maxHp: incoming.stats.maxHp,
      isMegaAfter: incoming.isMega,
      formIdAfter: incoming.formId,
      formNameAfter: incoming.formName,
      typesAfter: this.getEffectiveTypes(s, incoming),
      statusAfter: incoming.status,
      weatherAfter: this.getEffectiveWeather(room),
      terrainAfter: this.getEffectiveTerrain(room),
      label: switchText,
    });

    // Apply entry hazards on switch-in (Stealth Rock, Spikes, Toxic Spikes, Sticky Web)
    const incomingTypes = this.getEffectiveTypes(s, incoming);
    const hasBoots = hasItemKeyFn(incoming.heldItem, 'heavydutyboots');
    const hasMagicGuard = /magic guard/i.test(incoming.ability);
    const isGrounded =
      !incomingTypes.includes('Flying') &&
      !/levitate/i.test(incoming.ability) &&
      !(hasItemKeyFn(incoming.heldItem, 'airballoon') && !incoming.balloonPopped);

    const checkSitrusAndFaint = (faintCause: string): boolean => {
      if (
        incoming.stats.hp > 0 &&
        incoming.stats.hp <= incoming.stats.maxHp * 0.5 &&
        hasItemKeyFn(incoming.heldItem, 'sitrusberry', 'oranberry')
      ) {
        const berryLabel = itemKeyFn(incoming.heldItem) === 'oranberry' ? 'Oran Berry' : 'Sitrus Berry';
        const heal = itemKeyFn(incoming.heldItem) === 'oranberry' ? 20 : Math.max(1, Math.floor(incoming.stats.maxHp * 0.25));
        incoming.stats.hp = Math.min(incoming.stats.maxHp, incoming.stats.hp + heal);
        this.consumeHeldItem(incoming);
        const berryMsg = `🍒 ${incoming.name} ativou ${berryLabel} e recuperou ${heal} HP!`;
        this.addLog(room, berryMsg, 'effective');
        events.push({
          kind: 'heal',
          side: sideKey,
          targetSide: sideKey,
          moveType: 'Grass',
          moveName: berryLabel,
          hpAfter: incoming.stats.hp,
          maxHp: incoming.stats.maxHp,
          label: berryMsg,
        });
      }
      if (incoming.stats.hp <= 0) {
        const faintMsg = `${incoming.name} ${faintCause}!`;
        this.addLog(room, faintMsg, 'system');
        events.push({
          kind: 'faint',
          side: sideKey,
          pokemonName: incoming.name,
          hpAfter: 0,
          maxHp: incoming.stats.maxHp,
          label: faintMsg,
        });
        return true;
      }
      return false;
    };

    if (s.stealthRock && incoming.stats.hp > 0 && !hasMagicGuard && !hasBoots) {
      const eff = getTypeEffectiveness('Rock', incomingTypes);
      const srDamage = Math.max(1, Math.floor((incoming.stats.maxHp * eff) / 8));
      incoming.stats.hp = Math.max(0, incoming.stats.hp - srDamage);
      const srMsg = `🪨 Pedras pontiagudas feriram ${incoming.name}! (-${srDamage} HP)`;
      this.addLog(room, srMsg, 'damage');
      events.push({
        kind: 'hazard',
        side: sideKey,
        targetSide: sideKey,
        moveId: 'stealthrock',
        moveType: 'Rock',
        moveName: 'Stealth Rock',
        damage: srDamage,
        hpAfter: incoming.stats.hp,
        maxHp: incoming.stats.maxHp,
        label: srMsg,
      });
      if (checkSitrusAndFaint('desmaiou com as rochas')) return;
    }

    if (s.spikes > 0 && isGrounded && incoming.stats.hp > 0 && !hasMagicGuard && !hasBoots) {
      const frac = s.spikes >= 3 ? 4 : s.spikes === 2 ? 6 : 8;
      const spkDamage = Math.max(1, Math.floor(incoming.stats.maxHp / frac));
      incoming.stats.hp = Math.max(0, incoming.stats.hp - spkDamage);
      const spkMsg = `🗡️ Espinhos no solo feriram ${incoming.name}! (-${spkDamage} HP)`;
      this.addLog(room, spkMsg, 'damage');
      events.push({
        kind: 'hazard',
        side: sideKey,
        targetSide: sideKey,
        moveId: 'spikes',
        moveType: 'Ground',
        moveName: 'Spikes',
        damage: spkDamage,
        hpAfter: incoming.stats.hp,
        maxHp: incoming.stats.maxHp,
        label: spkMsg,
      });
      if (checkSitrusAndFaint('desmaiou nos espinhos')) return;
    }

    if (s.toxicSpikes > 0 && isGrounded && incoming.stats.hp > 0) {
      if (incomingTypes.includes('Poison')) {
        s.toxicSpikes = 0;
        const absMsg = `☠️ ${incoming.name} absorveu os Toxic Spikes do campo!`;
        this.addLog(room, absMsg, 'effective');
        events.push({
          kind: 'buff',
          side: sideKey,
          targetSide: sideKey,
          moveId: 'toxicspikes',
          moveType: 'Poison',
          moveName: 'Toxic Spikes',
          clearToxicSpikesOnly: true,
          clearHazardSide: sideKey,
          label: absMsg,
        });
      } else if (!hasBoots && !incomingTypes.includes('Steel') && incoming.status === 'none') {
        const heavyToxic = s.toxicSpikes >= 2;
        incoming.status = heavyToxic ? 'toxic' : 'poison';
        if (heavyToxic) incoming.toxicCounter = 1;
        const toxMsg = `☠️ ${incoming.name} pisou em Toxic Spikes e foi ${heavyToxic ? 'gravemente envenenado' : 'envenenado'}!`;
        this.addLog(room, toxMsg, 'status');
        events.push({
          kind: 'status',
          side: sideKey,
          targetSide: sideKey,
          moveId: 'toxicspikes',
          moveType: 'Poison',
          moveName: 'Toxic Spikes',
          statusAfter: heavyToxic ? 'toxic' : 'poison',
          hpAfter: incoming.stats.hp,
          maxHp: incoming.stats.maxHp,
          label: toxMsg,
        });
      }
    }

    if (s.stickyWeb && isGrounded && incoming.stats.hp > 0 && !hasBoots) {
      const oppSideKey: 'p1' | 'p2' = sideKey === 'p1' ? 'p2' : 'p1';
      if (/(clear body|full metal body|white smoke)/i.test(incoming.ability)) {
        const blkMsg = `🛡️ ${incoming.ability} de ${incoming.name} impediu a queda de Velocidade da Sticky Web!`;
        this.addLog(room, blkMsg, 'system');
        events.push({
          kind: 'hazard',
          side: sideKey,
          targetSide: sideKey,
          moveId: 'stickyweb',
          moveType: 'Bug',
          moveName: 'Sticky Web',
          hpAfter: incoming.stats.hp,
          maxHp: incoming.stats.maxHp,
          stagesAfter: { ...incoming.stages },
          label: blkMsg,
        });
      } else {
        const diff = this.adjustStage(incoming, 'spe', -1);
        const webMsg = `🕸️ ${incoming.name} ficou preso na Sticky Web (-1 Spe)!`;
        this.addLog(room, webMsg, 'status');
        events.push({
          kind: 'hazard',
          side: sideKey,
          targetSide: sideKey,
          moveId: 'stickyweb',
          moveType: 'Bug',
          moveName: 'Sticky Web',
          hpAfter: incoming.stats.hp,
          maxHp: incoming.stats.maxHp,
          stagesAfter: { ...incoming.stages },
          label: webMsg,
        });
        if (diff < 0) {
          if (/competitive/i.test(incoming.ability)) {
            const g = this.adjustStage(incoming, 'spa', 2);
            if (g > 0) {
              const cMsg = `🔥 Competitive elevou o Sp. Atk de ${incoming.name} (+${g} SpA)!`;
              this.addLog(room, cMsg, 'effective');
              events.push({ kind: 'buff', side: sideKey, targetSide: sideKey, moveType: 'Psychic', moveName: 'Competitive', stagesAfter: { ...incoming.stages }, label: cMsg });
            }
          } else if (/defiant/i.test(incoming.ability)) {
            const g = this.adjustStage(incoming, 'atk', 2);
            if (g > 0) {
              const dMsg = `⚔️ Defiant elevou o Ataque de ${incoming.name} (+${g} Atk)!`;
              this.addLog(room, dMsg, 'effective');
              events.push({ kind: 'buff', side: sideKey, targetSide: sideKey, moveType: 'Fighting', moveName: 'Defiant', stagesAfter: { ...incoming.stages }, label: dMsg });
            }
          }
          void oppSideKey;
        }
      }
    }

    this.triggerEntryAbilities(room, sideKey, events);
  }

  private resolveBattleTurn(room: BattleRoom): void {
    const a1 = room.p1.pendingAction || { type: 'move', moveIndex: 0 };
    const a2 = room.p2.pendingAction || { type: 'move', moveIndex: 0 };
    room.p1.pendingAction = null;
    room.p2.pendingAction = null;
    room.p1.protectedThisTurn = false;
    room.p1.protectedKind = undefined;
    room.p2.protectedThisTurn = false;
    room.p2.protectedKind = undefined;
    room.p1.flinched = false;
    room.p2.flinched = false;
    room.p1.actedThisTurn = false;
    room.p2.actedThisTurn = false;
    // Contadores de dano do turno (Counter/Mirror Coat/Metal Burst) zeram a cada turno
    for (const sideKey of ['p1', 'p2'] as const) {
      const act = room[sideKey].team[room[sideKey].activeIdx];
      if (act) {
        act.dmgTakenPhysTurn = 0;
        act.dmgTakenSpecTurn = 0;
      }
    }
    const events: PvpTurnAnimationEvent[] = [];

    const resolvePlannedMove = (sideKey: 'p1' | 'p2', act: PvpBattleAction): Move | null => {
      if (act.type !== 'move') return null;
      const s = room[sideKey];
      const pk = s.team[s.activeIdx];
      if (!pk) return null;
      if (pk.chargingMove) {
        const charged = pk.moves[pk.chargingMove.moveIndex] || pk.moves.find((m) => m.id === pk.chargingMove!.moveId);
        return charged ? resolveCanonicalMove(charged) : null;
      }
      if (act.zMove) {
        const types = this.getEffectiveTypes(s, pk);
        const chosenBase =
          pk.moves[act.moveIndex] && isMoveCompatibleWithZCrystal(pk.heldItem, pk.moves[act.moveIndex], pk.moves)
            ? pk.moves[act.moveIndex]
            : pk.moves.find((m) => isMoveCompatibleWithZCrystal(pk.heldItem, m, pk.moves)) || pk.moves[0];
        return resolveZMoveForMove(pk.heldItem, chosenBase, types, pk.stats.atk >= pk.stats.spa);
      }
      const chosen = pk.moves[act.moveIndex] || pk.moves[0];
      return chosen ? resolveCanonicalMove(chosen) : null;
    };

    room.p1.plannedMoveForTurn = resolvePlannedMove('p1', a1);
    room.p1.plannedWasZMove = a1.type === 'move' && Boolean(a1.zMove);
    room.p2.plannedMoveForTurn = resolvePlannedMove('p2', a2);
    room.p2.plannedWasZMove = a2.type === 'move' && Boolean(a2.zMove);

    // 1. Handle Switches first (faster Pokémon's trainer switches first; empate = sorteio)
    const switchSpe1 = this.getEffectiveSpeed(room, room.p1, room.p1.team[room.p1.activeIdx]);
    const switchSpe2 = this.getEffectiveSpeed(room, room.p2, room.p2.team[room.p2.activeIdx]);
    const switchOrder: ('p1' | 'p2')[] =
      switchSpe2 > switchSpe1 || (switchSpe1 === switchSpe2 && this.rng() < 0.5) ? ['p2', 'p1'] : ['p1', 'p2'];

    const pursuitActedSides = new Set<'p1' | 'p2'>();
    for (const sideKey of switchOrder) {
      const act = sideKey === 'p1' ? a1 : a2;
      if (act.type === 'switch') {
        // Pursuit: quem vai sair é atingido antes da troca, com o dobro do poder
        const oppKey: 'p1' | 'p2' = sideKey === 'p1' ? 'p2' : 'p1';
        const oppAct = oppKey === 'p1' ? a1 : a2;
        const oppPlanned = oppKey === 'p1' ? room.p1.plannedMoveForTurn : room.p2.plannedMoveForTurn;
        if (oppAct.type === 'move' && oppPlanned?.id === 'pursuit' && !pursuitActedSides.has(oppKey)) {
          pursuitActedSides.add(oppKey);
          this.executeSingleAttack(room, oppKey, sideKey, oppAct, events, 80);
        }
        room[sideKey].actedThisTurn = true;
        this.performSwitch(room, sideKey, act.index, events, 'normal');
      }
    }

    // Check if Stealth Rock KO'd the last Pokémon on either side during a voluntary switch
    const p1AliveAfterSwitch = room.p1.team.some((p) => p.stats.hp > 0);
    const p2AliveAfterSwitch = room.p2.team.some((p) => p.stats.hp > 0);
    if (!p1AliveAfterSwitch || !p2AliveAfterSwitch) {
      room.lastEvents = events;
      this.finishMatch(room, p1AliveAfterSwitch ? 'p1' : 'p2', 'Todos os Pokémon derrotados');
      return;
    }

    // 2. Handle Mega Evolutions declared this turn (faster mega-evolves first)
    const megaSides: ('p1' | 'p2')[] = [];
    const megaSpe1 = this.getEffectiveSpeed(room, room.p1, room.p1.team[room.p1.activeIdx]);
    const megaSpe2 = this.getEffectiveSpeed(room, room.p2, room.p2.team[room.p2.activeIdx]);
    const megaOrder: ('p1' | 'p2')[] =
      megaSpe2 > megaSpe1 || (megaSpe1 === megaSpe2 && this.rng() < 0.5) ? ['p2', 'p1'] : ['p1', 'p2'];
    for (const sideKey of megaOrder) {
      const act = sideKey === 'p1' ? a1 : a2;
      if (act.type === 'move' && act.mega && this.applyMegaEvolution(room, sideKey, events)) {
        megaSides.push(sideKey);
      }
    }
    for (const sideKey of megaSides) {
      this.triggerEntryAbilities(room, sideKey, events);
    }

    // 3. Determine attack execution order (priority -> effective speed -> RNG tie-break)
    const attackers: PendingTurnStep[] = [];
    if (a1.type === 'move' && !pursuitActedSides.has('p1')) attackers.push({ sideKey: 'p1', act: a1 });
    if (a2.type === 'move' && !pursuitActedSides.has('p2')) attackers.push({ sideKey: 'p2', act: a2 });

    if (attackers.length === 2) {
      const getMoveObj = (sideKey: 'p1' | 'p2', act: Extract<PvpBattleAction, { type: 'move' }>): Move | undefined => {
        const s = room[sideKey];
        const pk = s.team[s.activeIdx];
        if (pk.chargingMove) {
          return pk.moves[pk.chargingMove.moveIndex] || pk.moves.find((m) => m.id === pk.chargingMove!.moveId);
        }
        if (act.zMove) {
          const types = this.getEffectiveTypes(s, pk);
          const chosenBase =
            pk.moves[act.moveIndex] && isMoveCompatibleWithZCrystal(pk.heldItem, pk.moves[act.moveIndex], pk.moves)
              ? pk.moves[act.moveIndex]
              : pk.moves.find((m) => isMoveCompatibleWithZCrystal(pk.heldItem, m, pk.moves)) || pk.moves[0];
          return resolveZMoveForMove(pk.heldItem, chosenBase, types, pk.stats.atk >= pk.stats.spa);
        }
        return pk.moves[act.moveIndex] || pk.moves[0];
      };
      const m1 = getMoveObj('p1', attackers[0].act);
      const m2 = getMoveObj('p2', attackers[1].act);
      const prio1 = this.getMovePriority(room.p1.team[room.p1.activeIdx], m1);
      const prio2 = this.getMovePriority(room.p2.team[room.p2.activeIdx], m2);

      if (prio2 > prio1) {
        attackers.reverse();
      } else if (prio1 === prio2) {
        const spe1 = this.getEffectiveSpeed(room, room.p1, room.p1.team[room.p1.activeIdx]);
        const spe2 = this.getEffectiveSpeed(room, room.p2, room.p2.team[room.p2.activeIdx]);
        if (spe2 > spe1 || (spe1 === spe2 && this.rng() < 0.5)) {
          attackers.reverse();
        }
      }
    }

    this.continueTurnExecution(room, attackers, events, true);
  }

  private getMovePriority(pk: BattlePokemon, mv?: Move): number {
    if (!mv) return 0;
    let prio = mv.priority || 0;
    if (mv.effect === 'protect' || mv.effect === 'king_shield') prio = Math.max(prio, 4);
    if (mv.id === 'fakeout') prio = Math.max(prio, 3);
    const ab = (pk.ability || '').trim().toLowerCase();
    if (ab === 'prankster' && mv.category === 'status') prio += 1;
    if (ab === 'gale wings' && mv.type === 'Flying' && pk.stats.hp === pk.stats.maxHp) prio += 1;
    return prio;
  }

  private continueTurnExecution(
    room: BattleRoom,
    remainingAttackers: PendingTurnStep[],
    events: PvpTurnAnimationEvent[],
    runEndOfTurnAfter = true
  ): void {
    const queue = [...remainingAttackers];

    while (queue.length > 0) {
      const item = queue.shift()!;
      const atkSide = room[item.sideKey];
      const defSideKey: 'p1' | 'p2' = item.sideKey === 'p1' ? 'p2' : 'p1';
      const defSide = room[defSideKey];
      const attacker = atkSide.team[atkSide.activeIdx];
      const defender = defSide.team[defSide.activeIdx];

      if (!attacker || attacker.stats.hp <= 0 || !defender || defender.stats.hp <= 0) {
        continue;
      }

      const outcome = this.executeSingleAttack(room, item.sideKey, defSideKey, item.act, events);
      atkSide.actedThisTurn = true;

      const p1Alive = room.p1.team.some((p) => p.stats.hp > 0);
      const p2Alive = room.p2.team.some((p) => p.stats.hp > 0);
      if (!p1Alive && !p2Alive) {
        room.lastEvents = events;
        this.finishMatch(room, 'p1', 'Empate duplo resolvido para o desafiante');
        return;
      }
      if (!p1Alive) {
        room.lastEvents = events;
        this.finishMatch(room, 'p2', 'Todos os Pokémon derrotados');
        return;
      }
      if (!p2Alive) {
        room.lastEvents = events;
        this.finishMatch(room, 'p1', 'Todos os Pokémon derrotados');
        return;
      }

      if (outcome.triggeredPivot) {
        const hasBench = atkSide.team.some((p, i) => i !== atkSide.activeIdx && p.stats.hp > 0);
        if (hasBench) {
          const defDown = defender.stats.hp <= 0;
          if (defDown) {
            atkSide.needsSwitch = true;
            atkSide.switchReason = 'pivot';
            defSide.needsSwitch = true;
            defSide.switchReason = 'faint';
            room.pendingTurn = { remainingAttackers: [], runEndOfTurnAfter };
          } else {
            atkSide.needsSwitch = true;
            atkSide.switchReason = 'pivot';
            defSide.needsSwitch = false;
            defSide.switchReason = undefined;
            room.pendingTurn = { remainingAttackers: queue, runEndOfTurnAfter };
          }
          room.phase = 'forced_switch';
          room.lastEvents = events;
          this.scheduleTurnTimeout(room, 25000);
          this.scheduleAiDecision(room);
          this.broadcastRoomState(room);
          return;
        }
      }
    }

    if (runEndOfTurnAfter) {
      this.runEndOfTurn(room, events);
    }

    room.lastEvents = events;

    const p1Alive = room.p1.team.some((p) => p.stats.hp > 0);
    const p2Alive = room.p2.team.some((p) => p.stats.hp > 0);
    if (!p1Alive && !p2Alive) {
      this.finishMatch(room, 'p1', 'Empate duplo resolvido para o desafiante');
      return;
    }
    if (!p1Alive) {
      this.finishMatch(room, 'p2', 'Todos os Pokémon derrotados');
      return;
    }
    if (!p2Alive) {
      this.finishMatch(room, 'p1', 'Todos os Pokémon derrotados');
      return;
    }

    const p1Down = room.p1.team[room.p1.activeIdx].stats.hp <= 0;
    const p2Down = room.p2.team[room.p2.activeIdx].stats.hp <= 0;
    if (p1Down || p2Down) {
      room.p1.needsSwitch = p1Down;
      room.p1.switchReason = p1Down ? 'faint' : undefined;
      room.p2.needsSwitch = p2Down;
      room.p2.switchReason = p2Down ? 'faint' : undefined;
      room.phase = 'forced_switch';
      this.scheduleTurnTimeout(room, 25000);
      this.scheduleAiDecision(room);
      this.broadcastRoomState(room);
      return;
    }

    room.phase = 'battle';
    room.turn += 1;
    this.addLog(room, `Turno ${room.turn}`, 'turn');
    this.scheduleTurnTimeout(room, 45000);
    this.scheduleAiDecision(room);
    this.broadcastRoomState(room);
  }

  private runEndOfTurn(room: BattleRoom, events: PvpTurnAnimationEvent[]): void {
    // Telas/barreiras contam um turno por vez para cada lado
    for (const sideKey of ['p1', 'p2'] as const) {
      const s = room[sideKey];
      if (s.reflectTurns > 0) s.reflectTurns -= 1;
      if (s.lightScreenTurns > 0) s.lightScreenTurns -= 1;
      if (s.tailwindTurns > 0) s.tailwindTurns -= 1;
      if (s.safeguardTurns > 0) s.safeguardTurns -= 1;
      if (s.mistTurns > 0) s.mistTurns -= 1;
    }
    const effWeather = this.getEffectiveWeather(room);
    const effTerrain = this.getEffectiveTerrain(room);

    (['p1', 'p2'] as const).forEach((sideKey) => {
      const s = room[sideKey];
      const pk = s.team[s.activeIdx];
      if (!pk || pk.stats.hp <= 0) return;

      pk.turnsActive += 1;

      // Perish Song: contagem regressiva e desmaio ao zerar
      if (pk.perishTurns && pk.perishTurns > 0) {
        pk.perishTurns -= 1;
        if (pk.perishTurns <= 0) {
          pk.stats.hp = 0;
          const perFaintMsg = `🎵 A contagem do Perish Song terminou e ${pk.name} desmaiou!`;
          this.addLog(room, perFaintMsg, 'system');
          events.push({ kind: 'faint', side: sideKey, pokemonName: pk.name, hpAfter: 0, maxHp: pk.stats.maxHp, label: perFaintMsg });
          return;
        }
      }

      // Taunt/Encore contam por turno; Endure só vale no turno em que foi usado
      if (pk.tauntTurns && pk.tauntTurns > 0) pk.tauntTurns -= 1;
      if (pk.encoredTurns && pk.encoredTurns > 0) {
        pk.encoredTurns -= 1;
        if (pk.encoredTurns <= 0) pk.encoredMoveId = undefined;
      }
      pk.endureActive = false;

      // Grassy Terrain heals 1/16 maxHP per turn for grounded Pokémon
      if (
        effTerrain === 'grassy' &&
        pk.stats.hp > 0 &&
        pk.stats.hp < pk.stats.maxHp &&
        this.isGrounded(pk, this.getEffectiveTypes(s, pk))
      ) {
        const gHeal = Math.max(1, Math.floor(pk.stats.maxHp / 16));
        pk.stats.hp = Math.min(pk.stats.maxHp, pk.stats.hp + gHeal);
        const gMsg = `🌿 Grassy Terrain restaurou ${gHeal} HP de ${pk.name}!`;
        this.addLog(room, gMsg, 'effective');
        events.push({
          kind: 'heal',
          side: sideKey,
          targetSide: sideKey,
          moveType: 'Grass',
          moveName: 'Grassy Terrain',
          hpAfter: pk.stats.hp,
          maxHp: pk.stats.maxHp,
          label: gMsg,
        });
      }

      if (hasItemKeyFn(pk.heldItem, 'whiteherb') && pk.stages && Object.values(pk.stages).some((v) => (v as number) < 0)) {
        pk.stages = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
        this.consumeHeldItem(pk);
        const whMsg = `🌿 ${pk.name} usou White Herb e restaurou os atributos!`;
        this.addLog(room, whMsg, 'effective');
        events.push({ kind: 'buff', side: sideKey, targetSide: sideKey, moveType: 'Grass', moveName: 'White Herb', stagesAfter: { ...pk.stages }, label: whMsg });
      }

      if (hasItemKeyFn(pk.heldItem, 'leftovers', 'blacksludge') && pk.stats.hp < pk.stats.maxHp) {
        const isBlackSludge = hasItemKeyFn(pk.heldItem, 'blacksludge');
        const isPoison = this.getEffectiveTypes(s, pk).includes('Poison');
        if (isBlackSludge && !isPoison) {
          const hurt = Math.max(1, Math.floor(pk.stats.maxHp / 8));
          pk.stats.hp = Math.max(0, pk.stats.hp - hurt);
          const msg = `${pk.name} perdeu ${hurt} HP por Black Sludge!`;
          this.addLog(room, msg, 'damage');
          events.push({ kind: 'status', side: sideKey, targetSide: sideKey, moveType: 'Poison', damage: hurt, hpAfter: pk.stats.hp, maxHp: pk.stats.maxHp, label: msg });
        } else {
          const heal = Math.max(1, Math.floor(pk.stats.maxHp / 16));
          pk.stats.hp = Math.min(pk.stats.maxHp, pk.stats.hp + heal);
          const msg = `${pk.name} recuperou ${heal} HP com ${pk.heldItem}!`;
          this.addLog(room, msg, 'effective');
          events.push({ kind: 'heal', side: sideKey, targetSide: sideKey, moveType: 'Grass', moveName: pk.heldItem, hpAfter: pk.stats.hp, maxHp: pk.stats.maxHp, label: msg });
        }
      }

      // Leech Seed: drena 1/8 do HP máximo e cura o lado que semeou
      if (pk.stats.hp > 0 && pk.seededBySide && !/magic guard/i.test(pk.ability)) {
        const drain = Math.max(1, Math.floor(pk.stats.maxHp / 8));
        pk.stats.hp = Math.max(0, pk.stats.hp - drain);
        const seedMsg = `🌱 Leech Seed drenou ${drain} HP de ${pk.name}!`;
        this.addLog(room, seedMsg, 'damage');
        events.push({ kind: 'status', side: sideKey, targetSide: sideKey, moveType: 'Grass', damage: drain, hpAfter: pk.stats.hp, maxHp: pk.stats.maxHp, label: seedMsg });
        const receiverSide = room[pk.seededBySide];
        const receiver = receiverSide.team[receiverSide.activeIdx];
        if (receiver && receiver.stats.hp > 0 && receiver.stats.hp < receiver.stats.maxHp) {
          const healed = Math.min(drain, receiver.stats.maxHp - receiver.stats.hp);
          receiver.stats.hp += healed;
          const healMsg = `🌱 ${receiver.name} absorveu ${healed} HP com Leech Seed!`;
          this.addLog(room, healMsg, 'effective');
          events.push({ kind: 'heal', side: pk.seededBySide, targetSide: pk.seededBySide, moveType: 'Grass', moveName: 'Leech Seed', hpAfter: receiver.stats.hp, maxHp: receiver.stats.maxHp, label: healMsg });
        }
      }

      // Weather EOT effects
      if (pk.stats.hp > 0 && effWeather === 'sand') {
        const types = this.getEffectiveTypes(s, pk);
        const immuneToSand =
          types.includes('Rock') ||
          types.includes('Ground') ||
          types.includes('Steel') ||
          /(magic guard|sand rush|sand force|sand veil|overcoat)/i.test(pk.ability);
        if (!immuneToSand) {
          const sandChip = Math.max(1, Math.floor(pk.stats.maxHp / 16));
          pk.stats.hp = Math.max(0, pk.stats.hp - sandChip);
          const msg = `🌪️ A tempestade de areia feriu ${pk.name} (-${sandChip} HP)!`;
          this.addLog(room, msg, 'damage');
          events.push({ kind: 'status', side: sideKey, targetSide: sideKey, moveType: 'Rock', damage: sandChip, hpAfter: pk.stats.hp, maxHp: pk.stats.maxHp, label: msg });
        }
      } else if (pk.stats.hp > 0 && effWeather === 'hail') {
        const hailTypes = this.getEffectiveTypes(s, pk);
        const immuneToHail = hailTypes.includes('Ice') || /(magic guard|ice body|overcoat)/i.test(pk.ability);
        if (!immuneToHail) {
          const hailChip = Math.max(1, Math.floor(pk.stats.maxHp / 16));
          pk.stats.hp = Math.max(0, pk.stats.hp - hailChip);
          const msg = `🌨️ O granizo feriu ${pk.name} (-${hailChip} HP)!`;
          this.addLog(room, msg, 'damage');
          events.push({ kind: 'status', side: sideKey, targetSide: sideKey, moveType: 'Ice', damage: hailChip, hpAfter: pk.stats.hp, maxHp: pk.stats.maxHp, label: msg });
        }
      } else if (pk.stats.hp > 0 && effWeather === 'sun' && /solar power/i.test(pk.ability)) {
        const solarChip = Math.max(1, Math.floor(pk.stats.maxHp / 8));
        pk.stats.hp = Math.max(0, pk.stats.hp - solarChip);
        const msg = `☀️ Solar Power consumiu ${solarChip} HP de ${pk.name}!`;
        this.addLog(room, msg, 'damage');
        events.push({ kind: 'status', side: sideKey, targetSide: sideKey, moveType: 'Fire', damage: solarChip, hpAfter: pk.stats.hp, maxHp: pk.stats.maxHp, label: msg });
      } else if (pk.stats.hp > 0 && effWeather === 'rain') {
        if (/(rain dish|dry skin)/i.test(pk.ability) && pk.stats.hp < pk.stats.maxHp) {
          const denom = /dry skin/i.test(pk.ability) ? 8 : 16;
          const heal = Math.max(1, Math.floor(pk.stats.maxHp / denom));
          pk.stats.hp = Math.min(pk.stats.maxHp, pk.stats.hp + heal);
          const msg = `🌧️ ${pk.ability} de ${pk.name} recuperou ${heal} HP na chuva!`;
          this.addLog(room, msg, 'effective');
          events.push({ kind: 'heal', side: sideKey, targetSide: sideKey, moveType: 'Water', moveName: pk.ability, hpAfter: pk.stats.hp, maxHp: pk.stats.maxHp, label: msg });
        }
        if (/hydration/i.test(pk.ability) && pk.status !== 'none') {
          pk.status = 'none';
          pk.sleepTurns = undefined;
          pk.toxicCounter = undefined;
          const msg = `💧 Hydration curou o status de ${pk.name} na chuva!`;
          this.addLog(room, msg, 'effective');
          events.push({ kind: 'status', side: sideKey, targetSide: sideKey, moveType: 'Water', statusAfter: 'none', label: msg });
        }
      }

      if (pk.stats.hp > 0 && (pk.status === 'burn' || pk.status === 'poison' || pk.status === 'toxic') && !/magic guard/i.test(pk.ability)) {
        const toxicStep = pk.toxicCounter || 1;
        const dot = Math.max(1, Math.floor((pk.stats.maxHp * (pk.status === 'toxic' ? toxicStep : 1)) / (pk.status === 'poison' ? 8 : 16)));
        if (pk.status === 'toxic') pk.toxicCounter = toxicStep + 1;
        pk.stats.hp = Math.max(0, pk.stats.hp - dot);
        const msg = `${pk.name} sofreu ${dot} de dano por ${pk.status === 'burn' ? 'queimadura' : pk.status === 'toxic' ? 'veneno grave' : 'veneno'}!`;
        this.addLog(room, msg, 'status');
        events.push({
          kind: 'status',
          side: sideKey,
          targetSide: sideKey,
          moveType: pk.status === 'burn' ? 'Fire' : 'Poison',
          damage: dot,
          hpAfter: pk.stats.hp,
          maxHp: pk.stats.maxHp,
          statusAfter: pk.status,
          label: msg,
        });
      }

      if (pk.stats.hp > 0 && pk.status === 'none' && hasItemKeyFn(pk.heldItem, 'flameorb', 'toxicorb')) {
        const isToxicOrb = hasItemKeyFn(pk.heldItem, 'toxicorb');
        pk.status = isToxicOrb ? 'toxic' : 'burn';
        if (isToxicOrb) pk.toxicCounter = 1;
        const msg = isToxicOrb
          ? `🧪 ${pk.name} foi gravemente envenenado pela Toxic Orb!`
          : `🔥 ${pk.name} foi queimado pela Flame Orb!`;
        this.addLog(room, msg, 'status');
        events.push({
          kind: 'status',
          side: sideKey,
          targetSide: sideKey,
          moveType: isToxicOrb ? 'Poison' : 'Fire',
          statusAfter: pk.status,
          label: msg,
        });
      }

      if (pk.stats.hp > 0 && pk.status !== 'none' && /shed skin/i.test(pk.ability) && this.rng() < 0.33) {
        pk.status = 'none';
        pk.sleepTurns = undefined;
        pk.toxicCounter = undefined;
        const msg = `✨ Shed Skin curou o status de ${pk.name}!`;
        this.addLog(room, msg, 'effective');
        events.push({ kind: 'status', side: sideKey, targetSide: sideKey, moveType: 'Normal', statusAfter: 'none', label: msg });
      }

      if (pk.stats.hp > 0 && pk.ability.trim().toLowerCase() === 'speed boost') {
        const gained = this.adjustStage(pk, 'spe', 1);
        if (gained > 0) {
          const msg = `⚡ Speed Boost elevou a Velocidade de ${pk.name} (+1 Spe)!`;
          this.addLog(room, msg, 'effective');
          events.push({ kind: 'buff', side: sideKey, targetSide: sideKey, moveType: 'Electric', moveName: 'Speed Boost', stagesAfter: { ...pk.stages }, label: msg });
        }
      }

      if (pk.stats.hp <= 0) {
        const faintMsg = `${pk.name} desmaiou!`;
        this.addLog(room, faintMsg, 'system');
        events.push({ kind: 'faint', side: sideKey, pokemonName: pk.name, hpAfter: 0, maxHp: pk.stats.maxHp, label: faintMsg });
      }
    });

    if (room.weather.kind !== 'none') {
      room.weather.turns -= 1;
      if (room.weather.turns <= 0) {
        room.weather = { kind: 'none', turns: 0 };
        const wMsg = '🌤️ O clima retornou ao normal.';
        this.addLog(room, wMsg, 'system');
        events.push({ kind: 'buff', side: 'p1', targetSide: 'p1', moveType: 'Normal', weatherAfter: 'none', label: wMsg });
      }
    }

    if (room.terrain.kind !== 'none') {
      const prevTerrain = room.terrain.kind;
      room.terrain.turns -= 1;
      if (room.terrain.turns <= 0) {
        room.terrain = { kind: 'none', turns: 0 };
        const terrainLabel =
          prevTerrain === 'electric'
            ? 'O Terreno Elétrico dissipou-se.'
            : prevTerrain === 'psychic'
            ? 'O Terreno Psíquico dissipou-se.'
            : prevTerrain === 'grassy'
            ? 'O Terreno Gramado dissipou-se.'
            : 'O Terreno Nebuloso dissipou-se.';
        const terrainMoveType: ElementType =
          prevTerrain === 'electric'
            ? 'Electric'
            : prevTerrain === 'psychic'
            ? 'Psychic'
            : prevTerrain === 'grassy'
            ? 'Grass'
            : 'Fairy';
        this.addLog(room, terrainLabel, 'system');
        events.push({ kind: 'buff', side: 'p1', targetSide: 'p1', moveType: terrainMoveType, terrainAfter: 'none', label: terrainLabel });
      }
    }
  }

  private canInflictStatus(
    room: BattleRoom,
    defender: BattlePokemon,
    defTypes: [ElementType, ElementType?],
    status: 'burn' | 'paralyze' | 'poison' | 'toxic' | 'sleep' | 'freeze',
    ignoresAbility = false
  ): boolean {
    if (defender.status !== 'none') return false;
    const effTerrain = this.getEffectiveTerrain(room);
    if (effTerrain === 'misty' && this.isGrounded(defender, defTypes, ignoresAbility)) return false;
    if (status === 'burn' && (defTypes.includes('Fire') || (!ignoresAbility && /water veil/i.test(defender.ability)))) return false;
    if (status === 'paralyze' && (defTypes.includes('Electric') || (!ignoresAbility && /limber/i.test(defender.ability)))) return false;
    if ((status === 'poison' || status === 'toxic') && (defTypes.includes('Poison') || defTypes.includes('Steel') || (!ignoresAbility && /immunity/i.test(defender.ability)))) return false;
    if (status === 'freeze' && (defTypes.includes('Ice') || this.getEffectiveWeather(room) === 'sun' || (!ignoresAbility && /magma armor/i.test(defender.ability)))) return false;
    if (status === 'sleep') {
      if (!ignoresAbility && /(vital spirit|insomnia|sweet veil|comatose)/i.test(defender.ability)) return false;
      if (effTerrain === 'electric' && this.isGrounded(defender, defTypes, ignoresAbility)) return false;
    }
    return true;
  }

  private canInflictConfusion(defender: BattlePokemon, ignoresAbility = false): boolean {
    if (defender.confusedTurns) return false;
    if (!ignoresAbility && /own tempo/i.test(defender.ability)) return false;
    return true;
  }

  private executeSingleAttack(
    room: BattleRoom,
    atkSideKey: 'p1' | 'p2',
    defSideKey: 'p1' | 'p2',
    act: Extract<PvpBattleAction, { type: 'move' }>,
    events: PvpTurnAnimationEvent[],
    forcePower?: number,
    opts?: { atkSlot?: 0 | 1; defTargetIdx?: number; spread?: boolean; skipPp?: boolean }
  ): { triggeredPivot: boolean } {
    const atkSide = room[atkSideKey];
    const defSide = room[defSideKey];
    const atkIdxForMove = opts?.atkSlot === 1 && atkSide.active2Idx >= 0 ? atkSide.active2Idx : atkSide.activeIdx;
    const attacker = atkSide.team[atkIdxForMove];
    const defender = opts?.defTargetIdx != null ? defSide.team[opts.defTargetIdx] : defSide.team[defSide.activeIdx];
    if (!attacker || !defender) return { triggeredPivot: false };

    if (atkSide.flinched || (room.format === 'doubles' && attacker.flinchedD)) {
      atkSide.flinched = false;
      attacker.flinchedD = false;
      attacker.chargingMove = undefined;
      const msg = `${attacker.name} recuou (flinch) e não conseguiu agir!`;
      this.addLog(room, msg, 'status');
      events.push({ kind: 'miss', side: atkSideKey, targetSide: atkSideKey, label: msg });
      if (/steadfast/i.test(attacker.ability)) {
        const g = this.adjustStage(attacker, 'spe', 1);
        if (g > 0) {
          const sfMsg = `⚡ Steadfast elevou a Velocidade de ${attacker.name} (+1 Spe)!`;
          this.addLog(room, sfMsg, 'effective');
          events.push({ kind: 'buff', side: atkSideKey, targetSide: atkSideKey, moveType: 'Fighting', moveName: 'Steadfast', stagesAfter: { ...attacker.stages }, label: sfMsg });
        }
      }
      return { triggeredPivot: false };
    }

    if (attacker.recharging) {
      attacker.recharging = undefined;
      const msg = `${attacker.name} está recarregando!`;
      this.addLog(room, msg, 'status');
      events.push({ kind: 'status', side: atkSideKey, targetSide: atkSideKey, moveType: 'Normal', statusAfter: attacker.status, label: msg });
      return { triggeredPivot: false };
    }

    if (attacker.status === 'sleep') {
      if (attacker.sleepTurns === undefined) {
        attacker.sleepTurns = 1 + Math.floor(this.rng() * 3);
      }
      if (attacker.sleepTurns > 0) {
        attacker.sleepTurns -= /early bird/i.test(attacker.ability) ? 2 : 1;
        attacker.chargingMove = undefined;
        const msg = `${attacker.name} está dormindo profundamente!`;
        this.addLog(room, msg, 'status');
        events.push({ kind: 'status', side: atkSideKey, targetSide: atkSideKey, moveType: 'Psychic', statusAfter: 'sleep', label: msg });
        return { triggeredPivot: false };
      }
      attacker.status = 'none';
      attacker.sleepTurns = undefined;
      const wakeMsg = `${attacker.name} acordou!`;
      this.addLog(room, wakeMsg, 'status');
      events.push({ kind: 'status', side: atkSideKey, targetSide: atkSideKey, moveType: 'Normal', statusAfter: 'none', label: wakeMsg });
    }

    if (attacker.status === 'freeze') {
      if (this.rng() < 0.28 || this.getEffectiveWeather(room) === 'sun') {
        attacker.status = 'none';
        const thawMsg = `${attacker.name} descongelou!`;
        this.addLog(room, thawMsg, 'status');
        events.push({ kind: 'status', side: atkSideKey, targetSide: atkSideKey, moveType: 'Fire', statusAfter: 'none', label: thawMsg });
      } else {
        attacker.chargingMove = undefined;
        const msg = `${attacker.name} está congelado e não pôde agir!`;
        this.addLog(room, msg, 'status');
        events.push({ kind: 'status', side: atkSideKey, targetSide: atkSideKey, moveType: 'Ice', statusAfter: 'freeze', label: msg });
        return { triggeredPivot: false };
      }
    }

    if (attacker.confusedTurns) {
      attacker.confusedTurns -= 1;
      if (attacker.confusedTurns <= 0) {
        attacker.confusedTurns = undefined;
        const snapMsg = `${attacker.name} recuperou a sanidade!`;
        this.addLog(room, snapMsg, 'status');
        events.push({ kind: 'status', side: atkSideKey, targetSide: atkSideKey, moveType: 'Psychic', statusAfter: attacker.status, label: snapMsg });
      } else if (this.rng() < CONFUSION_SELF_HIT_CHANCE) {
        attacker.chargingMove = undefined;
        const confDmg = confusionSelfHitDamage(attacker.level, attacker.stats.atk, attacker.stats.def);
        const hpAfter = Math.max(0, attacker.stats.hp - confDmg);
        attacker.stats = { ...attacker.stats, hp: hpAfter };
        const selfMsg = `😵 ${attacker.name} está confuso e se machucou! (-${confDmg} HP)`;
        this.addLog(room, selfMsg, 'damage');
        events.push({ kind: 'attack', side: atkSideKey, targetSide: atkSideKey, moveType: 'Normal', moveName: 'Confusão', damage: confDmg, eff: 1, hpAfter, maxHp: attacker.stats.maxHp, label: selfMsg });
        return { triggeredPivot: false };
      } else {
        const confMsg = `${attacker.name} está confuso, mas conseguiu agir!`;
        this.addLog(room, confMsg, 'status');
        events.push({ kind: 'status', side: atkSideKey, targetSide: atkSideKey, moveType: 'Psychic', label: confMsg });
      }
    }

    if (attacker.status === 'paralyze' && this.rng() < 0.25) {
      attacker.chargingMove = undefined;
      const msg = `${attacker.name} está paralisado e não conseguiu atacar!`;
      this.addLog(room, msg, 'status');
      events.push({ kind: 'status', side: atkSideKey, targetSide: atkSideKey, moveType: 'Electric', statusAfter: 'paralyze', label: msg });
      return { triggeredPivot: false };
    }

    const atkTypes = this.getEffectiveTypes(atkSide, attacker);
    const defTypes = this.getEffectiveTypes(defSide, defender);

    const wasChargingState = attacker.chargingMove;
    const wasCharging = Boolean(wasChargingState && !act.zMove);
    let usedMoveIndex = act.moveIndex;

    let move: Move;
    let isZMove = false;
    if (act.zMove && !wasCharging && !atkSide.zUsed && isZCrystalItem(attacker.heldItem)) {
      atkSide.zUsed = true;
      isZMove = true;
      const chosenBase =
        attacker.moves[act.moveIndex] && isMoveCompatibleWithZCrystal(attacker.heldItem, attacker.moves[act.moveIndex], attacker.moves)
          ? attacker.moves[act.moveIndex]
          : attacker.moves.find((m) => isMoveCompatibleWithZCrystal(attacker.heldItem, m, attacker.moves)) || attacker.moves[0];
      if (chosenBase && chosenBase.pp > 0 && !opts?.skipPp) {
        chosenBase.pp = Math.max(0, chosenBase.pp - 1);
      }
      move = { ...resolveZMoveForMove(attacker.heldItem, chosenBase, atkTypes, attacker.stats.atk >= attacker.stats.spa) };
      const msg = `⚡ ${atkSide.name} liberou o Z-Move ${move.name}!`;
      events.push({
        kind: 'zmove',
        side: atkSideKey,
        targetSide: defSideKey,
        moveId: move.id,
        moveName: move.name,
        moveType: move.type,
        moveCategory: move.category,
        label: msg,
      });
      this.addLog(room, msg, 'effective');
    } else if (wasCharging && wasChargingState) {
      usedMoveIndex = wasChargingState.moveIndex;
      attacker.chargingMove = undefined;
      const charged =
        attacker.moves[usedMoveIndex] ||
        attacker.moves.find((m) => m.id === wasChargingState.moveId) ||
        attacker.moves[0];
      if (!charged) return { triggeredPivot: false };
      move = resolveCanonicalMove(charged);
      attacker.lastMoveId = move.id;
      attacker.revealedMoves.add(move.name);
      this.addLog(room, `${attacker.name} de ${atkSide.name} desferiu ${move.name}!`, 'move');
    } else {
      const hasAnyPp = attacker.moves.some((m) => m.pp > 0);
      if (!hasAnyPp) {
        move = { ...ALL_MOVES.struggle };
        this.addLog(room, `${attacker.name} de ${atkSide.name} ficou sem PP e usou Struggle!`, 'move');
      } else {
        let chosen = attacker.moves[act.moveIndex] || attacker.moves.find((m) => m.pp > 0) || attacker.moves[0];
        if (!chosen) return { triggeredPivot: false };
        // Encore: forca a repeticao do golpe encordado
        if (attacker.encoredMoveId && (attacker.encoredTurns || 0) > 0) {
          const enc = attacker.moves.find((m) => m.id === attacker.encoredMoveId && m.pp > 0);
          if (enc) chosen = enc;
        }
        if (!opts?.skipPp) chosen.pp = Math.max(0, chosen.pp - 1);
        attacker.lastMoveId = chosen.id;
        move = resolveCanonicalMove(chosen);
        if (hasItemKeyFn(attacker.heldItem, 'choiceband', 'choicespecs', 'choicescarf')) {
          attacker.choiceLockedMoveId = chosen.id;
        }
        if (move.effect === 'rampage') {
          if (attacker.rampageMoveId !== chosen.id) {
            attacker.rampageMoveId = chosen.id;
            attacker.rampageTurnsLeft = 2 + Math.floor(this.rng() * 2);
          }
          attacker.rampageTurnsLeft = Math.max(0, (attacker.rampageTurnsLeft || 1) - 1);
          if (attacker.rampageTurnsLeft <= 0) {
            attacker.rampageMoveId = undefined;
            attacker.rampageTurnsLeft = undefined;
            attacker.confusedTurns = rollConfusionTurns(this.rng);
            const rageMsg = `😵 ${attacker.name} ficou confuso após a fúria de ${move.name}!`;
            this.addLog(room, rageMsg, 'status');
            events.push({ kind: 'status', side: atkSideKey, targetSide: atkSideKey, moveId: move.id, moveName: move.name, moveType: move.type, moveCategory: 'status', label: rageMsg });
            this.tryCureWithLumBerry(room, atkSideKey, attacker, events);
          }
        }
        attacker.revealedMoves.add(move.name);
        this.addLog(room, `${attacker.name} de ${atkSide.name} usou ${move.name}!`, 'move');
      }
    }

    // Trump Card: poder = 40 x (PPs maximos - PPs restantes apos este uso)
    if (move.id === 'trumpcard' && !isZMove && !wasCharging) {
      const srcMove = attacker.moves[usedMoveIndex];
      if (srcMove) move = { ...move, power: Math.max(40, (srcMove.maxPp - srcMove.pp) * 40) };
    }

    // Destiny Bond expira ao comecar o turno do usuario (exceto se reusado agora)
    if (attacker.destinyBond && move.id !== 'destinybond') attacker.destinyBond = false;

    // Taunt impede golpes de status
    if ((attacker.tauntTurns || 0) > 0 && move.category === 'status' && !isZMove) {
      const srcTaunt = attacker.moves[usedMoveIndex];
      if (srcTaunt) srcTaunt.pp = Math.min(srcTaunt.maxPp, srcTaunt.pp + 1);
      const tauntMsg = `😤 ${attacker.name} não pode usar ${move.name} por causa do Taunt!`;
      this.addLog(room, tauntMsg, 'system');
      events.push({ kind: 'miss', side: atkSideKey, targetSide: atkSideKey, moveId: move.id, moveName: move.name, moveType: move.type, moveCategory: 'status', label: tauntMsg });
      return { triggeredPivot: false };
    }

    if (forcePower) move = { ...move, power: forcePower };

    if (move.recharge && !isZMove) attacker.recharging = true;

    // Two-turn move Charge Phase (Turn 1) unless already charging, Z-Move, weather bypass, or Power Herb
    const twoTurnCfg = !isZMove ? getTwoTurnMoveConfig(move) : null;
    if (!wasCharging && twoTurnCfg) {
      const effWeatherNow = this.getEffectiveWeather(room);
      const sunSkip = Boolean(twoTurnCfg.sunInstant && effWeatherNow === 'sun');
      const rainSkip = Boolean(twoTurnCfg.rainInstant && effWeatherNow === 'rain');
      const hasPowerHerb = hasItemKeyFn(attacker.heldItem, 'powerherb');

      const applyChargeBoost = (boost: NonNullable<typeof twoTurnCfg.chargeBoost>, prefix: string) => {
        const parts: string[] = [];
        (Object.keys(boost) as (keyof PvpStatStages)[]).forEach((stat) => {
          const d = (boost as unknown as Record<string, number | undefined>)[stat] || 0;
          const applied = this.adjustStage(attacker, stat, d);
          if (applied !== 0) parts.push(`${applied > 0 ? `+${applied}` : applied} ${stat.toUpperCase()}`);
        });
        if (parts.length > 0) {
          const bMsg = `${prefix} (${parts.join(', ')})!`;
          this.addLog(room, bMsg, 'effective');
          events.push({
            kind: 'buff',
            side: atkSideKey,
            targetSide: atkSideKey,
            moveId: move.id,
            moveName: move.name,
            moveType: move.type,
            stagesAfter: { ...attacker.stages },
            label: bMsg,
          });
        }
      };

      if (sunSkip) {
        this.addLog(room, `☀️ A luz solar intensa carregou ${move.name} instantaneamente!`, 'effective');
      } else if (rainSkip) {
        this.addLog(room, `🌧️ A chuva intensa carregou ${move.name} instantaneamente!`, 'effective');
        if (twoTurnCfg.chargeBoost) {
          applyChargeBoost(twoTurnCfg.chargeBoost, `⚡ ${attacker.name} absorveu energia com ${move.name}`);
        }
      } else if (hasPowerHerb) {
        const herbName = attacker.heldItem || 'Power Herb';
        this.consumeHeldItem(attacker);
        const herbMsg = `🌿 ${attacker.name} disparou ${move.name} em 1 turno com ${herbName}!`;
        this.addLog(room, herbMsg, 'effective');
        events.push({
          kind: 'buff',
          side: atkSideKey,
          targetSide: atkSideKey,
          moveId: move.id,
          moveName: herbName,
          moveType: 'Grass',
          stagesAfter: { ...attacker.stages },
          label: herbMsg,
        });
        if (twoTurnCfg.chargeBoost) {
          applyChargeBoost(twoTurnCfg.chargeBoost, `⬆️ ${attacker.name} recebeu bônus de ${move.name}`);
        }
      } else {
        attacker.chargingMove = {
          moveId: move.id,
          moveName: move.name,
          moveIndex: usedMoveIndex,
          semiInvulnerable: twoTurnCfg.semiInvulnerable,
        };
        const chargeLabel = `⏳ ${attacker.name} ${twoTurnCfg.chargeMsg}`;
        this.addLog(room, chargeLabel, 'status');
        if (twoTurnCfg.chargeBoost) {
          applyChargeBoost(twoTurnCfg.chargeBoost, `⬆️ ${attacker.name} carregou ${move.name}`);
        } else {
          events.push({
            kind: 'buff',
            side: atkSideKey,
            targetSide: atkSideKey,
            moveId: move.id,
            moveName: move.name,
            moveType: move.type,
            moveCategory: 'status',
            label: chargeLabel,
          });
        }
        return { triggeredPivot: false };
      }
    }

    // Stance Change (Aegislash) before executing attack or King's Shield
    if (/stance change/i.test(attacker.ability)) {
      if (move.category !== 'status' && this.setStanceForm(attacker, 'blade')) {
        const scMsg = `⚔️ ${attacker.name} assumiu a Blade Form!`;
        this.addLog(room, scMsg, 'effective');
        events.push({
          kind: 'transform',
          side: atkSideKey,
          targetSide: atkSideKey,
          moveType: 'Ghost',
          moveName: 'Stance Change',
          pokemonName: attacker.formName,
          formIdAfter: attacker.formId,
          formNameAfter: attacker.formName,
          label: scMsg,
        });
      } else if (move.effect === 'king_shield' && this.setStanceForm(attacker, 'shield')) {
        const scMsg = `🛡️ ${attacker.name} assumiu a Shield Form!`;
        this.addLog(room, scMsg, 'effective');
        events.push({
          kind: 'transform',
          side: atkSideKey,
          targetSide: atkSideKey,
          moveType: 'Steel',
          moveName: 'Stance Change',
          pokemonName: attacker.formName,
          formIdAfter: attacker.formId,
          formNameAfter: attacker.formName,
          label: scMsg,
        });
      }
    }

    // Effective move type (Pixilate / Aerilate convert Normal moves before Protean/damage)
    let moveType: ElementType = move.type;
    let ateBoost = false;
    if (!isZMove && move.type === 'Normal' && move.category !== 'status') {
      if (/pixilate/i.test(attacker.ability)) {
        moveType = 'Fairy';
        ateBoost = true;
      } else if (/aerilate/i.test(attacker.ability)) {
        moveType = 'Flying';
        ateBoost = true;
      }
    }

    // Protean changes user type before move execution
    if (attacker.ability.trim().toLowerCase() === 'protean' && !isZMove) {
      if (attacker.types.length !== 1 || attacker.types[0] !== moveType) {
        attacker.types = [moveType];
        this.addLog(room, `🦎 Protean mudou o tipo de ${attacker.name} para ${moveType}!`, 'effective');
      }
    }

    // Protect / Detect / King's Shield handling
    if (move.effect === 'protect' || move.effect === 'king_shield') {
      const successChance = 1 / Math.pow(3, atkSide.protectStreak);
      if (this.rng() <= successChance) {
        atkSide.protectedThisTurn = true;
        atkSide.protectedKind = move.effect === 'king_shield' ? 'king_shield' : 'protect';
        attacker.guardProtected = true;
        attacker.guardKind = move.effect === 'king_shield' ? 'king_shield' : 'protect';
        atkSide.protectStreak += 1;
        const msg =
          move.effect === 'king_shield'
            ? `🛡️ ${attacker.name} ergueu o King's Shield!`
            : `🛡️ ${attacker.name} assumiu postura de proteção!`;
        this.addLog(room, msg, 'effective');
        events.push({
          kind: 'protect',
          side: atkSideKey,
          targetSide: atkSideKey,
          moveId: move.id,
          moveName: move.name,
          moveType: move.type,
          moveCategory: 'status',
          label: msg,
        });
      } else {
        atkSide.protectStreak = 0;
        const msg = `Mas ${move.name} falhou!`;
        this.addLog(room, msg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: atkSideKey, moveName: move.name, moveType: move.type, label: msg });
      }
      return { triggeredPivot: false };
    }

    atkSide.protectStreak = 0;

    // Wide Guard / Quick Guard (dobles): proteções de equipe por turno
    if (move.effect === 'wide_guard' || move.effect === 'quick_guard') {
      const guardChance = 1 / Math.pow(3, atkSide.protectStreak);
      if (this.rng() <= guardChance) {
        atkSide.protectStreak += 1;
        if (move.effect === 'wide_guard') attacker.wideGuard = true;
        else attacker.quickGuard = true;
        attacker.guardProtected = true;
        attacker.guardKind = move.effect;
        const gMsg = move.effect === 'wide_guard' ? `🛡️ ${attacker.name} ergueu Wide Guard!` : `🛡️ ${attacker.name} ergueu Quick Guard!`;
        this.addLog(room, gMsg, 'effective');
        events.push({ kind: 'protect', side: atkSideKey, targetSide: atkSideKey, moveId: move.id, moveName: move.name, moveType: move.type, moveCategory: 'status', label: gMsg });
      } else {
        atkSide.protectStreak = 0;
        this.addLog(room, `Mas ${move.name} falhou!`, 'system');
      }
      return { triggeredPivot: false };
    }

    // Follow Me / Rage Powder: redireciona golpes dos oponentes (dobles)
    if (move.effect === 'follow_me' || move.effect === 'rage_powder') {
      if (move.effect === 'rage_powder' && attacker.types.includes('Grass')) {
        this.addLog(room, `${move.name} falhou (tipo Planta não espalha o pó)!`, 'system');
        return { triggeredPivot: false };
      }
      attacker.redirecting = true;
      const redirMsg = `🎯 ${attacker.name} atraiu os golpes dos oponentes!`;
      this.addLog(room, redirMsg, 'status');
      events.push({ kind: 'status', side: atkSideKey, targetSide: atkSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: redirMsg });
      return { triggeredPivot: false };
    }

    // Helping Hand: próximo golpe do aliado neste turno x1.5 (só dobles)
    if (move.effect === 'helping_hand') {
      if (room.format !== 'doubles') {
        this.addLog(room, `${move.name} falhou (sem aliado)!`, 'system');
        return { triggeredPivot: false };
      }
      defender.helpingHandBoost = true;
      const hhMsg = `🤝 ${attacker.name} ajudou ${defender.name}!`;
      this.addLog(room, hhMsg, 'effective');
      events.push({ kind: 'buff', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: hhMsg });
      return { triggeredPivot: false };
    }

    // Fake Out fails after first active turn
    if (move.id === 'fakeout' && attacker.turnsActive > 0) {
      const msg = `Fake Out falhou porque não é o primeiro turno em campo!`;
      this.addLog(room, msg, 'system');
      events.push({ kind: 'miss', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: move.category, label: msg });
      return { triggeredPivot: false };
    }

    // Sucker Punch fails if defender already moved or isn't using a damaging move
    if (move.id === 'suckerpunch') {
      const defMove = defSide.plannedMoveForTurn;
      const targetWillAttack = Boolean(
        !defSide.actedThisTurn &&
          defMove &&
          (defMove.category !== 'status' || defSide.plannedWasZMove)
      );
      if (!targetWillAttack) {
        const msg = `Mas Sucker Punch falhou!`;
        this.addLog(room, msg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: move.category, label: msg });
        return { triggeredPivot: false };
      }
    }

    const isHazardSetupMove =
      move.effect === 'stealth_rock' ||
      move.effect === 'spikes' ||
      move.effect === 'toxic_spikes' ||
      move.effect === 'sticky_web';

    const isFieldEffectMove =
      move.effect === 'electric_terrain' ||
      move.effect === 'psychic_terrain' ||
      move.effect === 'grassy_terrain' ||
      move.effect === 'misty_terrain' ||
      move.effect === 'weather_sun' ||
      move.effect === 'weather_rain' ||
      move.effect === 'weather_sand';

    // Prankster status moves cannot affect Dark-types
    if (/prankster/i.test(attacker.ability) && move.category === 'status' && !isHazardSetupMove && !isFieldEffectMove && move.effect !== 'defog' && move.effect !== 'heal' && !move.effect?.startsWith('buff_') && defTypes.includes('Dark')) {
      const msg = `Não afetou ${defender.name} (tipo Dark imune a Prankster)!`;
      this.addLog(room, msg, 'system');
      events.push({ kind: 'miss', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: move.category, label: msg });
      return { triggeredPivot: false };
    }

    // Check if defender is protected this turn
    const isSelfOrFieldMove =
      isHazardSetupMove ||
      isFieldEffectMove ||
      move.effect === 'defog' ||
      move.effect === 'heal' ||
      move.effect === 'healing_wish' ||
      Boolean(move.effect?.startsWith('buff_'));

    // Psychic Terrain blocks opponent priority moves (> 0) targeting grounded defenders
    if (
      !isSelfOrFieldMove &&
      this.getMovePriority(attacker, move) > 0 &&
      this.getEffectiveTerrain(room) === 'psychic' &&
      this.isGrounded(defender, defTypes)
    ) {
      const pMsg = `🔮 Psychic Terrain protegeu ${defender.name} do golpe prioritário ${move.name}!`;
      this.addLog(room, pMsg, 'system');
      events.push({ kind: 'miss', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: move.category, label: pMsg });
      return { triggeredPivot: false };
    }
    // Semi-invulnerable target avoidance (Fly, Bounce, Dig, Dive, Phantom Force, Shadow Force)
    const defSemiInvuln = defender.chargingMove?.semiInvulnerable;
    if (
      !isSelfOrFieldMove &&
      defSemiInvuln &&
      !canHitSemiInvulnerable(move, defSemiInvuln, attacker.ability, defender.ability)
    ) {
      const missMsg = `${attacker.name} usou ${move.name}, mas ${defender.name} desviou no meio da preparação!`;
      this.addLog(room, missMsg, 'system');
      events.push({ kind: 'miss', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: move.category, label: missMsg });
      if (move.effect === 'crash' && !/magic guard/i.test(attacker.ability)) {
        const crashDmg = Math.max(1, Math.floor(attacker.stats.maxHp / 2));
        attacker.stats.hp = Math.max(0, attacker.stats.hp - crashDmg);
        const crashMsg = `💥 ${attacker.name} colidiu e perdeu ${crashDmg} HP!`;
        this.addLog(room, crashMsg, 'damage');
        events.push({ kind: 'attack', side: atkSideKey, targetSide: atkSideKey, moveType: 'Fighting', moveName: 'Crash', damage: crashDmg, hpAfter: attacker.stats.hp, maxHp: attacker.stats.maxHp, label: crashMsg });
        if (attacker.stats.hp <= 0) {
          events.push({ kind: 'faint', side: atkSideKey, pokemonName: attacker.name, hpAfter: 0, maxHp: attacker.stats.maxHp });
        }
      }
      return { triggeredPivot: false };
    }

    const selfKoMove = move.id === 'finalgambit' || move.id === 'explosion' || move.id === 'selfdestruct' || move.id === 'mistyexplosion';
    const bypassesProtect = Boolean(twoTurnCfg?.bypassProtect) || move.id === 'hyperspacefury';
    const defIsProtectedNow = room.format === 'doubles' ? Boolean(defender.guardProtected) : defSide.protectedThisTurn;
    const defProtectedKindNow = room.format === 'doubles' ? defender.guardKind : defSide.protectedKind;
    if (bypassesProtect && defIsProtectedNow) {
      defSide.protectedThisTurn = false;
      defender.guardProtected = false;
      defender.guardKind = undefined;
      this.addLog(room, `👻 ${move.name} atravessou a proteção de ${defender.name}!`, 'effective');
    }

    const blockedByKingsShield =
      !bypassesProtect && defIsProtectedNow && defProtectedKindNow === 'king_shield' && move.category !== 'status';
    const blockedByStandardProtect =
      !bypassesProtect && defIsProtectedNow && defProtectedKindNow !== 'king_shield' && !isSelfOrFieldMove;

    if (blockedByStandardProtect || blockedByKingsShield) {
      const msg = `🛡️ ${defender.name} se protegeu do golpe ${move.name}!`;
      this.addLog(room, msg, 'effective');
      events.push({
        kind: 'protect',
        side: defSideKey,
        targetSide: defSideKey,
        moveId: move.id,
        moveName: move.name,
        moveType,
        label: msg,
      });
      if (blockedByKingsShield && doesMoveMakeContact(move, attacker.ability) && !protectsFromContactEffects(attacker.ability, attacker.heldItem)) {
        this.applyOpponentStatDrop(
          room,
          defSideKey,
          atkSideKey,
          attacker,
          'atk',
          -2,
          false,
          events,
          `🛡️ King's Shield reduziu drasticamente o Ataque de ${attacker.name} (-2 Atk)!`
        );
      }
      if (move.effect === 'crash' && !/magic guard/i.test(attacker.ability)) {
        const crashDmg = Math.max(1, Math.floor(attacker.stats.maxHp / 2));
        attacker.stats.hp = Math.max(0, attacker.stats.hp - crashDmg);
        const crashMsg = `💥 ${attacker.name} colidiu contra a proteção e perdeu ${crashDmg} HP!`;
        this.addLog(room, crashMsg, 'damage');
        events.push({ kind: 'status', side: atkSideKey, targetSide: atkSideKey, moveType: 'Fighting', moveName: 'Crash', damage: crashDmg, hpAfter: attacker.stats.hp, maxHp: attacker.stats.maxHp, label: crashMsg });
        if (attacker.stats.hp <= 0) {
          events.push({ kind: 'faint', side: atkSideKey, pokemonName: attacker.name, hpAfter: 0, maxHp: attacker.stats.maxHp, label: `${attacker.name} desmaiou!` });
          this.addLog(room, `${attacker.name} desmaiou!`, 'system');
        }
      }
      // Golpes suicidas (Final Gambit/Explosion) desmaiam o usuário mesmo bloqueados
      if (selfKoMove && attacker.stats.hp > 0) {
        attacker.stats.hp = 0;
        const selfMsg = `💥 ${attacker.name} se sacrificou com ${move.name} e desmaiou!`;
        this.addLog(room, selfMsg, 'system');
        events.push({ kind: 'faint', side: atkSideKey, pokemonName: attacker.name, hpAfter: 0, maxHp: attacker.stats.maxHp, label: selfMsg });
      }
      return { triggeredPivot: false };
    }

    // Substitute protege o usuário de golpes/status (exceto golpes de som)
    const SOUND_SUB_BYPASS = new Set(['bugbuzz', 'chatter', 'echoedvoice', 'hypervoice', 'perishsong', 'relicsong', 'round', 'snarl', 'snore', 'uproar']);
    if (move.effect === 'substitute') {
      if (attacker.substituteHp && attacker.substituteHp > 0) {
        const failMsg = `${move.name} já está ativo!`;
        this.addLog(room, failMsg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: atkSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: failMsg });
        return { triggeredPivot: false };
      }
      const subCost = Math.floor(attacker.stats.maxHp / 4);
      if (attacker.stats.hp <= subCost) {
        const failMsg = `${attacker.name} não tem HP suficiente para ${move.name}!`;
        this.addLog(room, failMsg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: atkSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: failMsg });
        return { triggeredPivot: false };
      }
      attacker.stats.hp -= subCost;
      attacker.substituteHp = subCost;
      const subMsg = `🎭 ${attacker.name} criou um Substitute!`;
      this.addLog(room, subMsg, 'effective');
      events.push({ kind: 'buff', side: atkSideKey, targetSide: atkSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', hpAfter: attacker.stats.hp, maxHp: attacker.stats.maxHp, label: subMsg });
      return { triggeredPivot: false };
    }
    if (
      move.category === 'status' &&
      !isSelfOrFieldMove &&
      defender.substituteHp &&
      defender.substituteHp > 0 &&
      !SOUND_SUB_BYPASS.has(move.id)
    ) {
      const blockedMsg = `🎭 O Substitute de ${defender.name} bloqueou ${move.name}!`;
      this.addLog(room, blockedMsg, 'system');
      events.push({ kind: 'miss', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: blockedMsg });
      return { triggeredPivot: false };
    }

    // Heal moves (weather-dependent Synthesis/Moonlight/Morning Sun + standard 50%)
    if (move.effect === 'heal') {
      const effWeather = this.getEffectiveWeather(room);
      let healFraction = 0.5;
      if (/synthesis|moonlight|morningsun/i.test(move.id)) {
        healFraction = effWeather === 'sun' ? 0.67 : effWeather === 'rain' || effWeather === 'sand' ? 0.25 : 0.5;
      }
      const healAmt = Math.max(1, Math.floor(attacker.stats.maxHp * healFraction));
      attacker.stats.hp = Math.min(attacker.stats.maxHp, attacker.stats.hp + healAmt);
      const msg = `${attacker.name} usou ${move.name} e recuperou ${healAmt} HP!`;
      this.addLog(room, msg, 'effective');
      events.push({
        kind: 'heal',
        side: atkSideKey,
        targetSide: atkSideKey,
        moveId: move.id,
        moveName: move.name,
        moveType,
        moveCategory: 'status',
        hpAfter: attacker.stats.hp,
        maxHp: attacker.stats.maxHp,
        label: msg,
      });
      return { triggeredPivot: false };
    }

    // Stealth Rock
    if (move.effect === 'stealth_rock') {
      if (defSide.stealthRock) {
        const msg = `Já existem rochas espalhadas no campo de ${defSide.name}!`;
        this.addLog(room, msg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: defSideKey, moveName: move.name, moveType: 'Rock', label: msg });
      } else {
        defSide.stealthRock = true;
        const msg = `🪨 Rochas pontiagudas passaram a flutuar no campo de ${defSide.name}!`;
        this.addLog(room, msg, 'effective');
        events.push({
          kind: 'hazard',
          side: atkSideKey,
          targetSide: defSideKey,
          moveId: move.id,
          moveName: move.name,
          moveType: 'Rock',
          moveCategory: 'status',
          stealthRockTarget: true,
          label: msg,
        });
      }
      return { triggeredPivot: false };
    }

    // Spikes (up to 3 layers)
    if (move.effect === 'spikes') {
      if (defSide.spikes >= 3) {
        const msg = `O campo de ${defSide.name} já atingiu 3 camadas de Spikes!`;
        this.addLog(room, msg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: defSideKey, moveName: move.name, moveType: 'Ground', label: msg });
      } else {
        defSide.spikes = Math.min(3, defSide.spikes + 1);
        const msg = `🗡️ Espinhos (${defSide.spikes}/3) foram espalhados no campo de ${defSide.name}!`;
        this.addLog(room, msg, 'effective');
        events.push({
          kind: 'hazard',
          side: atkSideKey,
          targetSide: defSideKey,
          moveId: move.id,
          moveName: move.name,
          moveType: 'Ground',
          moveCategory: 'status',
          spikesLayersTarget: defSide.spikes,
          label: msg,
        });
      }
      return { triggeredPivot: false };
    }

    // Toxic Spikes (up to 2 layers)
    if (move.effect === 'toxic_spikes') {
      if (defSide.toxicSpikes >= 2) {
        const msg = `O campo de ${defSide.name} já possui 2 camadas de Toxic Spikes!`;
        this.addLog(room, msg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: defSideKey, moveName: move.name, moveType: 'Poison', label: msg });
      } else {
        defSide.toxicSpikes = Math.min(2, defSide.toxicSpikes + 1);
        const msg = `☠️ Toxic Spikes (${defSide.toxicSpikes}/2) foram espalhados no campo de ${defSide.name}!`;
        this.addLog(room, msg, 'effective');
        events.push({
          kind: 'hazard',
          side: atkSideKey,
          targetSide: defSideKey,
          moveId: move.id,
          moveName: move.name,
          moveType: 'Poison',
          moveCategory: 'status',
          toxicSpikesLayersTarget: defSide.toxicSpikes,
          label: msg,
        });
      }
      return { triggeredPivot: false };
    }

    // Sticky Web
    if (move.effect === 'sticky_web') {
      if (defSide.stickyWeb) {
        const msg = `Já existe uma Sticky Web no campo de ${defSide.name}!`;
        this.addLog(room, msg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: defSideKey, moveName: move.name, moveType: 'Bug', label: msg });
      } else {
        defSide.stickyWeb = true;
        const msg = `🕸️ Uma Sticky Web foi tecida sob o campo de ${defSide.name}!`;
        this.addLog(room, msg, 'effective');
        events.push({
          kind: 'hazard',
          side: atkSideKey,
          targetSide: defSideKey,
          moveId: move.id,
          moveName: move.name,
          moveType: 'Bug',
          moveCategory: 'status',
          stickyWebTarget: true,
          label: msg,
        });
      }
      return { triggeredPivot: false };
    }

    // Perish Song: ambos os ativos desmaiam em 3 turnos (som ignora o Substitute)
    if (move.effect === 'perish_song') {
      attacker.perishTurns = 3;
      if (defender.stats.hp > 0) defender.perishTurns = 3;
      const perMsg = `🎵 ${attacker.name} cantou Perish Song! Todos os Pokémon em campo desmaiam em 3 turnos!`;
      this.addLog(room, perMsg, 'status');
      events.push({ kind: 'status', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: perMsg });
      return { triggeredPivot: false };
    }

    // Pain Split: soma os HPs e divide igualmente
    if (move.effect === 'pain_split') {
      const avg = Math.floor((attacker.stats.hp + defender.stats.hp) / 2);
      attacker.stats.hp = Math.min(attacker.stats.maxHp, avg);
      defender.stats.hp = Math.min(defender.stats.maxHp, avg);
      const psMsg = `💔 ${attacker.name} dividiu a dor com ${defender.name}! Ambos ficaram com ${Math.min(defender.stats.maxHp, avg)} HP.`;
      this.addLog(room, psMsg, 'effective');
      events.push({ kind: 'status', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', hpAfter: defender.stats.hp, maxHp: defender.stats.maxHp, label: psMsg });
      return { triggeredPivot: false };
    }

    // Memento: usuário desmaia e reduz Atk/SpA do alvo em -2
    if (move.effect === 'memento') {
      const memIgnores = /(mold breaker|teravolt|turboblaze)/i.test(attacker.ability) || /sunsteelstrike|moongeistbeam/.test(move.id);
      this.applyOpponentStatDrop(room, atkSideKey, defSideKey, defender, 'atk', -2, memIgnores, events, `🖤 ${defender.name} teve o Ataque drasticamente reduzido (-2 Atk)!`);
      this.applyOpponentStatDrop(room, atkSideKey, defSideKey, defender, 'spa', -2, memIgnores, events, `🖤 ${defender.name} teve o Sp. Atk drasticamente reduzido (-2 SpA)!`);
      attacker.stats.hp = 0;
      const memMsg = `🖤 ${attacker.name} se sacrificou com Memento e desmaiou!`;
      this.addLog(room, memMsg, 'system');
      events.push({ kind: 'faint', side: atkSideKey, pokemonName: attacker.name, hpAfter: 0, maxHp: attacker.stats.maxHp, label: memMsg });
      return { triggeredPivot: false };
    }

    // Healing Wish / Lunar Dance: desmaia e o próximo entra curado (falha sem banco)
    if (move.effect === 'healing_wish') {
      const hasBench = atkSide.team.some((p, i) => i !== atkSide.activeIdx && p.stats.hp > 0);
      if (!hasBench) {
        const failMsg = `${move.name} falhou (não há Pokémon no banco)!`;
        this.addLog(room, failMsg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: atkSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: failMsg });
        return { triggeredPivot: false };
      }
      atkSide.pendingWishHeal = true;
      attacker.stats.hp = 0;
      const wishMsg = `✨ ${attacker.name} usou ${move.name} e desmaiou para curar o substituto!`;
      this.addLog(room, wishMsg, 'system');
      events.push({ kind: 'faint', side: atkSideKey, pokemonName: attacker.name, hpAfter: 0, maxHp: attacker.stats.maxHp, label: wishMsg });
      return { triggeredPivot: false };
    }

    // Destiny Bond: se desmaiar antes da próxima jogada, o agressor desmaia junto
    if (move.effect === 'destiny_bond') {
      attacker.destinyBond = true;
      const dbMsg = `🔮 ${attacker.name} lançou Destiny Bond! Quem o derrubar neste turno cai junto!`;
      this.addLog(room, dbMsg, 'status');
      events.push({ kind: 'status', side: atkSideKey, targetSide: atkSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: dbMsg });
      return { triggeredPivot: false };
    }

    // Encore: força o alvo a repetir o último golpe
    if (move.effect === 'encore') {
      if (!defender.lastMoveId || defender.lastMoveId === 'encore') {
        const failMsg = `${move.name} falhou!`;
        this.addLog(room, failMsg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: failMsg });
        return { triggeredPivot: false };
      }
      defender.encoredMoveId = defender.lastMoveId;
      defender.encoredTurns = 3;
      const encMsg = `🎶 ${defender.name} foi forçado a repetir ${defender.lastMoveId}!`;
      this.addLog(room, encMsg, 'status');
      events.push({ kind: 'status', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: encMsg });
      return { triggeredPivot: false };
    }

    // Taunt: alvo sem golpes de status por 3 turnos
    if (move.effect === 'taunt') {
      defender.tauntTurns = 3;
      const tauntMsg = `😤 ${attacker.name} provocou ${defender.name} com Taunt!`;
      this.addLog(room, tauntMsg, 'status');
      events.push({ kind: 'status', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: tauntMsg });
      return { triggeredPivot: false };
    }

    // Trick/Switcheroo: troca os itens segurados
    if (move.effect === 'trick') {
      const unswappable = (it?: string) => Boolean(it && (isMegaStoneItem(it) || isZCrystalItem(it)));
      if (unswappable(attacker.heldItem) || unswappable(defender.heldItem)) {
        const failMsg = `${move.name} falhou (item não pode ser trocado)!`;
        this.addLog(room, failMsg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: failMsg });
        return { triggeredPivot: false };
      }
      const tmpItem = attacker.heldItem;
      attacker.heldItem = defender.heldItem;
      defender.heldItem = tmpItem;
      attacker.choiceLockedMoveId = undefined;
      defender.choiceLockedMoveId = undefined;
      if (tmpItem && /unburden/i.test(attacker.ability)) attacker.unburdenActive = true;
      const trickMsg = `🎩 ${attacker.name} trocou de item com ${defender.name}!`;
      this.addLog(room, trickMsg, 'effective');
      events.push({ kind: 'status', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: trickMsg });
      return { triggeredPivot: false };
    }

    // Roar/Whirlwind: força a troca do alvo (ignora Substitute — sons Gen 6+)
    if (move.effect === 'roar' || move.id === 'whirlwind') {
      const benchPoolD = room.format === 'doubles' ? this.aliveBringIdxs(defSide) : defSide.team.map((p, i) => i).filter((i) => defSide.team[i].stats.hp > 0);
      const benchIdxs = benchPoolD.filter((i) => i !== defSide.activeIdx && i !== defSide.active2Idx);
      if (benchIdxs.length === 0) {
        const failMsg = `${move.name} falhou (${defender.name} não tem para onde trocar)!`;
        this.addLog(room, failMsg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: failMsg });
        return { triggeredPivot: false };
      }
      const pickIdx = benchIdxs[Math.floor(this.rng() * benchIdxs.length)]!;
      this.addLog(room, `🌪️ ${attacker.name} usou ${move.name} e expulsou ${defender.name}!`, 'status');
      this.performSwitch(room, defSideKey, pickIdx, events, 'entrada', defSide.active2Idx >= 0 && defSide.team.indexOf(defender) === defSide.active2Idx ? 1 : 0);
      return { triggeredPivot: false };
    }

    // Haze: apaga os estágios dos dois ativos
    if (move.effect === 'haze') {
      attacker.stages = emptyStages();
      attacker.atkStage = 0;
      defender.stages = emptyStages();
      defender.atkStage = 0;
      const hazeMsg = `🌫️ ${attacker.name} usou ${move.name}! Os atributos voltaram ao normal!`;
      this.addLog(room, hazeMsg, 'effective');
      events.push({ kind: 'buff', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', stagesAfter: { ...defender.stages }, label: hazeMsg });
      return { triggeredPivot: false };
    }

    // Endure: sobrevive ao turno com 1 HP
    if (move.effect === 'endure') {
      attacker.endureActive = true;
      const endMsg = `🛡️ ${attacker.name} se prepara para aguentar tudo neste turno!`;
      this.addLog(room, endMsg, 'effective');
      events.push({ kind: 'buff', side: atkSideKey, targetSide: atkSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: endMsg });
      return { triggeredPivot: false };
    }

    // Baton Pass: troca passando boosts/Substitute/Perish ao substituto (banido na Gen7 SM fora de Ubers/Randbat)
    if (move.effect === 'baton_pass') {
      if (room.format !== 'ubers' && room.format !== 'random') {
        const banMsg = `🚫 Baton Pass é banido neste formato na Gen 7 SM!`;
        this.addLog(room, banMsg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: atkSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: banMsg });
        return { triggeredPivot: false };
      }
      const hasBench = atkSide.team.some((p, i) => i !== atkSide.activeIdx && p.stats.hp > 0);
      if (!hasBench) {
        const failMsg = `${move.name} falhou (não há Pokémon no banco)!`;
        this.addLog(room, failMsg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: atkSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: failMsg });
        return { triggeredPivot: false };
      }
      atkSide.pendingBatonPass = {
        stages: { ...attacker.stages },
        substituteHp: attacker.substituteHp || 0,
        perishTurns: attacker.perishTurns || 0,
      };
      const bpMsg = `🏃 ${attacker.name} passou o bastão!`;
      this.addLog(room, bpMsg, 'status');
      events.push({ kind: 'status', side: atkSideKey, targetSide: atkSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: bpMsg });
      return { triggeredPivot: true };
    }

    // Tailwind: dobra a velocidade da equipe por 4 turnos (Gen 7)
    if (move.effect === 'tailwind') {
      const atkRoomSide = room[atkSideKey];
      if (atkRoomSide.tailwindTurns > 0) {
        const failMsg = `${move.name} já está ativo no seu lado do campo!`;
        this.addLog(room, failMsg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: atkSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: failMsg });
        return { triggeredPivot: false };
      }
      atkRoomSide.tailwindTurns = 4;
      const twMsg = `🌪️ ${attacker.name} levantou Tailwind! A Velocidade da equipe dobra por 4 turnos!`;
      this.addLog(room, twMsg, 'effective');
      events.push({ kind: 'buff', side: atkSideKey, targetSide: atkSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: twMsg });
      return { triggeredPivot: false };
    }

    // Aurora Veil: só sob granizo; ergue Reflect + Light Screen juntos
    if (move.effect === 'aurora_veil') {
      const atkRoomSide = room[atkSideKey];
      if (this.getEffectiveWeather(room) !== 'hail') {
        const failMsg = `${move.name} falhou (sem granizo)!`;
        this.addLog(room, failMsg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: atkSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: failMsg });
        return { triggeredPivot: false };
      }
      if (atkRoomSide.reflectTurns > 0 && atkRoomSide.lightScreenTurns > 0) {
        const failMsg = `${move.name} já está ativo no seu lado do campo!`;
        this.addLog(room, failMsg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: atkSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: failMsg });
        return { triggeredPivot: false };
      }
      const veilTurns = hasItemKeyFn(attacker.heldItem, 'lightclay') ? 8 : 5;
      atkRoomSide.reflectTurns = veilTurns;
      atkRoomSide.lightScreenTurns = veilTurns;
      const veilMsg = `🌌 ${attacker.name} ergueu Aurora Veil! Reflect e Light Screen por ${veilTurns} turnos!`;
      this.addLog(room, veilMsg, 'effective');
      events.push({ kind: 'buff', side: atkSideKey, targetSide: atkSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: veilMsg });
      return { triggeredPivot: false };
    }

    // Telas/barreiras: Reflect, Light Screen, Safeguard, Mist (5 turnos; 8 com Light Clay nas telas de dano)
    if (move.effect === 'reflect' || move.effect === 'light_screen' || move.effect === 'safeguard' || move.effect === 'mist') {
      const atkRoomSide = room[atkSideKey];
      const field =
        move.effect === 'reflect' ? 'reflectTurns'
        : move.effect === 'light_screen' ? 'lightScreenTurns'
        : move.effect === 'safeguard' ? 'safeguardTurns'
        : 'mistTurns';
      if (atkRoomSide[field] > 0) {
        const failMsg = `${move.name} já está ativo no seu lado do campo!`;
        this.addLog(room, failMsg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: atkSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: failMsg });
        return { triggeredPivot: false };
      }
      const isDamageScreen = move.effect === 'reflect' || move.effect === 'light_screen';
      const turns = isDamageScreen && hasItemKeyFn(attacker.heldItem, 'lightclay') ? 8 : 5;
      atkRoomSide[field] = turns;
      const msg =
        move.effect === 'reflect' ? `🛡️ ${attacker.name} ergueu Reflect! O dano físico da equipe cai pela metade por ${turns} turnos!`
        : move.effect === 'light_screen' ? `🔮 ${attacker.name} ergueu Light Screen! O dano especial da equipe cai pela metade por ${turns} turnos!`
        : move.effect === 'safeguard' ? `🛡️ ${attacker.name} ergueu Safeguard! A equipe está imune a condições de status por ${turns} turnos!`
        : `🌫️ ${attacker.name} envolveu a equipe em Mist! Atributos protegidos por ${turns} turnos!`;
      this.addLog(room, msg, 'effective');
      events.push({ kind: 'buff', side: atkSideKey, targetSide: atkSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: msg });
      return { triggeredPivot: false };
    }

    // Defog: limpa armadilhas dos DOIS lados e o terreno (clima fica), e baixa a evasão do alvo
    if (move.effect === 'defog') {
      for (const sideKey of [atkSideKey, defSideKey] as const) {
        const roomSide = room[sideKey];
        roomSide.stealthRock = false;
        roomSide.spikes = 0;
        roomSide.toxicSpikes = 0;
        roomSide.stickyWeb = false;
        roomSide.reflectTurns = 0;
        roomSide.lightScreenTurns = 0;
        roomSide.tailwindTurns = 0;
        roomSide.safeguardTurns = 0;
        roomSide.mistTurns = 0;
      }
      room.terrain = { kind: 'none', turns: 0 };
      const defogIgnoresAbility =
        /(mold breaker|teravolt|turboblaze)/i.test(attacker.ability) || /sunsteelstrike|moongeistbeam/.test(move.id);
      this.applyOpponentStatDrop(
        room,
        atkSideKey,
        defSideKey,
        defender,
        'eva',
        -1,
        defogIgnoresAbility,
        events,
        `${defender.name} teve a evasão reduzida (-1 EVA) com Defog!`
      );
      const msg = `${attacker.name} dissipou todas as armadilhas do campo com Defog!`;
      this.addLog(room, msg, 'effective');
      events.push({
        kind: 'buff',
        side: atkSideKey,
        targetSide: defSideKey,
        moveId: move.id,
        moveName: move.name,
        moveType: 'Flying',
        moveCategory: 'status',
        clearHazardSide: 'both',
        terrainAfter: room.terrain.kind,
        label: msg,
      });
      return { triggeredPivot: false };
    }

    // Leech Seed
    if (move.effect === 'leech_seed') {
      if (defTypes.includes('Grass')) {
        const msg = `Não afetou ${defender.name} (tipo Planta é imune a Leech Seed)!`;
        this.addLog(room, msg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: msg });
      } else if (defender.seededBySide) {
        const msg = `${defender.name} já está sob efeito de Leech Seed!`;
        this.addLog(room, msg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: msg });
      } else {
        defender.seededBySide = atkSideKey;
        const msg = `🌱 ${defender.name} foi semeado por Leech Seed!`;
        this.addLog(room, msg, 'effective');
        events.push({ kind: 'status', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: msg });
      }
      return { triggeredPivot: false };
    }

    // Field Weather & Terrain moves (Sunny Day, Rain Dance, Sandstorm, Hail, Electric/Psychic/Grassy/Misty Terrain)
    if (move.effect && /^(weather_(sun|rain|sand|hail)|(electric|psychic|grassy|misty)_terrain)$/.test(move.effect)) {
      if (move.effect.startsWith('weather_')) {
        const wKind = move.effect.replace('weather_', '') as Exclude<WeatherKind, 'none'>;
        const rockKey = wKind === 'sun' ? 'heatrock' : wKind === 'rain' ? 'damprock' : wKind === 'hail' ? 'icyrock' : 'smoothrock';
        const wTurns = hasItemKeyFn(attacker.heldItem, rockKey) ? 8 : 5;
        room.weather = { kind: wKind, turns: wTurns };
        const effW = this.getEffectiveWeather(room);
        const wText =
          wKind === 'sun'
            ? `☀️ ${attacker.name} invocou Sol Intenso com ${move.name}!`
            : wKind === 'rain'
            ? `🌧️ ${attacker.name} invocou Chuva Intensa com ${move.name}!`
            : wKind === 'hail'
              ? `🌨️ ${attacker.name} invocou Granizo com ${move.name}!`
              : `🌪️ ${attacker.name} ergueu uma Tempestade de Areia com ${move.name}!`;
        this.addLog(room, wText, 'effective');
        events.push({
          kind: 'buff',
          side: atkSideKey,
          targetSide: atkSideKey,
          moveId: move.id,
          moveName: move.name,
          moveType,
          moveCategory: 'status',
          weatherAfter: effW,
          label: wText,
        });
      } else {
        const tKind = move.effect.replace('_terrain', '') as Exclude<TerrainKind, 'none'>;
        const tTurns = hasItemKeyFn(attacker.heldItem, 'terrainextender') ? 8 : 5;
        room.terrain = { kind: tKind, turns: tTurns };
        const tText =
          tKind === 'electric'
            ? `⚡ ${attacker.name} ativou o Terreno Elétrico!`
            : tKind === 'psychic'
            ? `🔮 ${attacker.name} ativou o Terreno Psíquico!`
            : tKind === 'grassy'
            ? `🌿 ${attacker.name} ativou o Terreno Gramado!`
            : `🌫️ ${attacker.name} ativou o Terreno Nebuloso!`;
        this.addLog(room, tText, 'effective');
        events.push({
          kind: 'buff',
          side: atkSideKey,
          targetSide: atkSideKey,
          moveId: move.id,
          moveName: move.name,
          moveType,
          moveCategory: 'status',
          terrainAfter: tKind,
          label: tText,
        });
      }
      return { triggeredPivot: false };
    }

    // Self-stat setup moves
    const setupMap: Partial<Record<NonNullable<Move['effect']>, Partial<PvpStatStages>>> = {
      buff_atk: { atk: 2 },
      buff_def: { def: 2 },
      buff_spe: { spe: 2 },
      buff_dd: { atk: 1, spe: 1 },
      buff_cm: { spa: 1, spd: 1 },
      buff_qd: { spa: 1, spd: 1, spe: 1 },
      buff_geomancy: { spa: 2, spd: 2, spe: 2 },
      buff_smash: { def: -1, spd: -1, atk: 2, spa: 2, spe: 2 },
      buff_bulk: { atk: 1, def: 1 },
      buff_nasty: { spa: 2 },
    };

    if (move.effect && setupMap[move.effect]) {
      const changes = setupMap[move.effect]!;
      const parts: string[] = [];
      (Object.keys(changes) as (keyof PvpStatStages)[]).forEach((stat) => {
        const delta = changes[stat] || 0;
        const applied = this.adjustStage(attacker, stat, delta);
        if (applied !== 0) {
          parts.push(`${applied > 0 ? `+${applied}` : applied} ${stat.toUpperCase()}`);
        }
      });
      const msg =
        parts.length > 0
          ? `⬆️ ${attacker.name} usou ${move.name} (${parts.join(', ')})!`
          : `${attacker.name} não pode elevar mais seus atributos!`;
      this.addLog(room, msg, 'effective');
      events.push({
        kind: 'buff',
        side: atkSideKey,
        targetSide: atkSideKey,
        moveId: move.id,
        moveName: move.name,
        moveType,
        moveCategory: 'status',
        stagesAfter: { ...attacker.stages },
        label: msg,
      });
      return { triggeredPivot: false };
    }

    const ignoresAbility =
      /(mold breaker|teravolt|turboblaze)/i.test(attacker.ability) ||
      /sunsteelstrike|moongeistbeam/.test(move.id);

    // Parting Shot / Baton Pass (status pivot)
    if (move.category === 'status' && move.effect === 'pivot') {
      if (move.id === 'partingshot') {
        this.applyOpponentStatDrop(room, atkSideKey, defSideKey, defender, 'atk', -1, ignoresAbility, events);
        this.applyOpponentStatDrop(room, atkSideKey, defSideKey, defender, 'spa', -1, ignoresAbility, events);
        const msg = `${attacker.name} reduziu Atk/SpA de ${defender.name} e recuou!`;
        this.addLog(room, msg, 'status');
      }
      return { triggeredPivot: true };
    }

    // Pure status infliction moves (Toxic, Will-O-Wisp, Thunder Wave, Hypnosis)
    if (move.category === 'status' || move.power === 0) {
      if (this.rng() * 100 > move.accuracy) {
        const missMsg = `${attacker.name} usou ${move.name}, mas errou!`;
        this.addLog(room, missMsg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: move.category, label: missMsg });
        return { triggeredPivot: false };
      }
      const effStatus = move.effect;
      if (
        !ignoresAbility &&
        defSide.safeguardTurns > 0 &&
        (effStatus === 'burn' ||
          effStatus === 'paralyze' ||
          effStatus === 'poison' ||
          effStatus === 'toxic' ||
          effStatus === 'sleep' ||
          effStatus === 'freeze' ||
          effStatus === 'confusion')
      ) {
        const sgMsg = `${defender.name} está protegido por Safeguard!`;
        this.addLog(room, sgMsg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: move.category, label: sgMsg });
        return { triggeredPivot: false };
      }
      if (
        (effStatus === 'burn' || effStatus === 'paralyze' || effStatus === 'poison' || effStatus === 'toxic' || effStatus === 'sleep' || effStatus === 'freeze') &&
        this.canInflictStatus(room, defender, defTypes, effStatus, ignoresAbility)
      ) {
        defender.status = effStatus;
        if (effStatus === 'sleep') defender.sleepTurns = 1 + Math.floor(this.rng() * 3);
        if (effStatus === 'toxic') defender.toxicCounter = 1;
        const statusLabel =
          effStatus === 'burn'
            ? `${defender.name} sofreu queimadura!`
            : effStatus === 'paralyze'
            ? `${defender.name} ficou paralisado!`
            : effStatus === 'poison'
            ? `${defender.name} foi envenenado!`
            : effStatus === 'toxic'
            ? `${defender.name} foi gravemente envenenado!`
            : effStatus === 'sleep'
            ? `${defender.name} caiu no sono!`
            : `${defender.name} foi congelado!`;
        this.addLog(room, statusLabel, 'status');
        events.push({
          kind: 'status',
          side: atkSideKey,
          targetSide: defSideKey,
          moveId: move.id,
          moveName: move.name,
          moveType,
          moveCategory: 'status',
          statusAfter: defender.status,
          label: statusLabel,
        });
        this.tryCureWithLumBerry(room, defSideKey, defender, events);
        if (
          (defender.status as string) !== 'none' &&
          !ignoresAbility &&
          /synchronize/i.test(defender.ability) &&
          (effStatus === 'burn' || effStatus === 'paralyze' || effStatus === 'poison' || effStatus === 'toxic') &&
          this.canInflictStatus(room, attacker, this.getEffectiveTypes(atkSide, attacker), effStatus, true)
        ) {
          attacker.status = effStatus;
          const syncMsg = `🔄 Synchronize de ${defender.name} transmitiu ${effStatus} para ${attacker.name}!`;
          this.addLog(room, syncMsg, 'status');
          events.push({ kind: 'status', side: defSideKey, targetSide: atkSideKey, moveType: 'Psychic', statusAfter: effStatus, label: syncMsg });
          this.tryCureWithLumBerry(room, atkSideKey, attacker, events);
        }
      } else if (effStatus === 'confusion') {
        if (this.canInflictConfusion(defender, ignoresAbility)) {
          defender.confusedTurns = rollConfusionTurns(this.rng);
          if (move.id === 'swagger' || move.id === 'flatter') {
            this.adjustStage(defender, move.id === 'swagger' ? 'atk' : 'spa', 2);
          }
          const confLabel = `${defender.name} ficou confuso!`;
          this.addLog(room, confLabel, 'status');
          events.push({ kind: 'status', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', stagesAfter: { ...defender.stages }, label: confLabel });
          this.tryCureWithLumBerry(room, defSideKey, defender, events);
        } else {
          const blockMsg = `${attacker.name} usou ${move.name}, mas ${defender.name} ${defender.confusedTurns ? 'já está confuso!' : 'não pode ficar confuso!'}`;
          this.addLog(room, blockMsg, 'system');
          events.push({ kind: 'miss', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: 'status', label: blockMsg });
        }
      } else if (
        effStatus === 'drop_atk' ||
        effStatus === 'drop_def' ||
        effStatus === 'drop_spa' ||
        effStatus === 'drop_spd' ||
        effStatus === 'drop_spe'
      ) {
        // Status moves that lower the target's stats (Growl, Leer, Tail Whip, Screech...)
        const statKey = effStatus.replace('drop_', '') as keyof PvpStatStages;
        const delta = getStatusDropDelta(move.id);
        this.applyOpponentStatDrop(
          room,
          atkSideKey,
          defSideKey,
          defender,
          statKey,
          delta,
          ignoresAbility,
          events,
          delta <= -2
            ? `${defender.name}: ${statKey.toUpperCase()} caiu drasticamente (${delta})!`
            : `${defender.name}: ${statKey.toUpperCase()} caiu (${delta})!`
        );
      } else {
        const failMsg = `Não afetou ${defender.name}!`;
        this.addLog(room, failMsg, 'system');
        events.push({ kind: 'miss', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: move.category, label: failMsg });
      }
      return { triggeredPivot: false };
    }

    // Accuracy check (Weather Thunder/Hurricane, Hustle, Compound Eyes, No Guard)
    const noGuard = /no guard/i.test(attacker.ability) || /no guard/i.test(defender.ability);
    const effWeather = this.getEffectiveWeather(room);
    let baseAcc = move.accuracy;
    if (/^(thunder|hurricane)$/i.test(move.id)) {
      if (effWeather === 'rain') baseAcc = 100;
      else if (effWeather === 'sun') baseAcc = 50;
    }
    const accBoost = /compound eyes/i.test(attacker.ability) ? 1.3 : 1;
    const hustlePenalty = /hustle/i.test(attacker.ability) && move.category === 'physical' ? 0.8 : 1;
    const evaStage = defender.stages?.eva || 0;
    const evaMult = evaStage >= 0 ? (2 + evaStage) / 2 : 2 / (2 - evaStage);
    const effectiveAcc =
      noGuard || isZMove || baseAcc >= 100
        ? 100
        : Math.min(100, (baseAcc * accBoost * hustlePenalty) / evaMult);
    if (this.rng() * 100 > effectiveAcc) {
      const missMsg = `${attacker.name} usou ${move.name}, mas errou o alvo!`;
      this.addLog(room, missMsg, 'system');
      events.push({ kind: 'miss', side: atkSideKey, targetSide: defSideKey, moveId: move.id, moveName: move.name, moveType, moveCategory: move.category, label: missMsg });

      if (move.effect === 'crash' && !/magic guard/i.test(attacker.ability)) {
        const crashDmg = Math.max(1, Math.floor(attacker.stats.maxHp / 2));
        attacker.stats.hp = Math.max(0, attacker.stats.hp - crashDmg);
        const crashMsg = `💥 ${attacker.name} colidiu no chão e perdeu ${crashDmg} HP!`;
        this.addLog(room, crashMsg, 'damage');
        events.push({ kind: 'attack', side: atkSideKey, targetSide: atkSideKey, moveType: 'Fighting', moveName: 'Crash', damage: crashDmg, hpAfter: attacker.stats.hp, maxHp: attacker.stats.maxHp, label: crashMsg });
        if (attacker.stats.hp <= 0) {
          events.push({ kind: 'faint', side: atkSideKey, pokemonName: attacker.name, hpAfter: 0, maxHp: attacker.stats.maxHp });
        }
      }
      return { triggeredPivot: false };
    }

    // Ability immunities & absorptions
    if (!ignoresAbility) {
      if (moveType === 'Water' && /(water absorb|dry skin)/i.test(defender.ability)) {
        const absorbHeal = Math.max(1, Math.floor(defender.stats.maxHp / 4));
        defender.stats.hp = Math.min(defender.stats.maxHp, defender.stats.hp + absorbHeal);
        const msg = `${defender.name} absorveu ${move.name} com ${defender.ability} (+${absorbHeal} HP)!`;
        this.addLog(room, msg, 'effective');
        events.push({ kind: 'heal', side: defSideKey, targetSide: defSideKey, moveType: 'Water', moveName: defender.ability, hpAfter: defender.stats.hp, maxHp: defender.stats.maxHp, label: msg });
        return { triggeredPivot: false };
      }
      if (moveType === 'Electric' && /volt absorb/i.test(defender.ability)) {
        const absorbHeal = Math.max(1, Math.floor(defender.stats.maxHp / 4));
        defender.stats.hp = Math.min(defender.stats.maxHp, defender.stats.hp + absorbHeal);
        const msg = `${defender.name} absorveu ${move.name} com Volt Absorb (+${absorbHeal} HP)!`;
        this.addLog(room, msg, 'effective');
        events.push({ kind: 'heal', side: defSideKey, targetSide: defSideKey, moveType: 'Electric', moveName: 'Volt Absorb', hpAfter: defender.stats.hp, maxHp: defender.stats.maxHp, label: msg });
        return { triggeredPivot: false };
      }
      if (moveType === 'Electric' && /lightning rod/i.test(defender.ability)) {
        this.adjustStage(defender, 'spa', 1);
        const msg = `⚡ Lightning Rod de ${defender.name} absorveu ${move.name} (+1 SpA)!`;
        this.addLog(room, msg, 'effective');
        events.push({ kind: 'buff', side: defSideKey, targetSide: defSideKey, moveType: 'Electric', moveName: 'Lightning Rod', stagesAfter: { ...defender.stages }, label: msg });
        return { triggeredPivot: false };
      }
      if (moveType === 'Electric' && /motor drive/i.test(defender.ability)) {
        this.adjustStage(defender, 'spe', 1);
        const msg = `⚡ Motor Drive de ${defender.name} absorveu ${move.name} (+1 Spe)!`;
        this.addLog(room, msg, 'effective');
        events.push({ kind: 'buff', side: defSideKey, targetSide: defSideKey, moveType: 'Electric', moveName: 'Motor Drive', stagesAfter: { ...defender.stages }, label: msg });
        return { triggeredPivot: false };
      }
      if (moveType === 'Fire' && /flash fire/i.test(defender.ability)) {
        defender.flashFireBoosted = true;
        const msg = `🔥 Flash Fire de ${defender.name} absorveu o golpe de Fogo!`;
        this.addLog(room, msg, 'effective');
        events.push({ kind: 'buff', side: defSideKey, targetSide: defSideKey, moveType: 'Fire', moveName: 'Flash Fire', label: msg });
        return { triggeredPivot: false };
      }
      if (moveType === 'Grass' && /sap sipper/i.test(defender.ability)) {
        this.adjustStage(defender, 'atk', 1);
        const msg = `🌿 Sap Sipper de ${defender.name} absorveu ${move.name} (+1 Atk)!`;
        this.addLog(room, msg, 'effective');
        events.push({ kind: 'buff', side: defSideKey, targetSide: defSideKey, moveType: 'Grass', moveName: 'Sap Sipper', stagesAfter: { ...defender.stages }, label: msg });
        return { triggeredPivot: false };
      }
    }

    // Type effectiveness & Levitate / Scrappy
    let eff = getTypeEffectiveness(moveType, defTypes);
    if (!ignoresAbility && moveType === 'Ground' && /levitate/i.test(defender.ability)) {
      eff = 0;
    }
    if (/scrappy/i.test(attacker.ability) && (moveType === 'Normal' || moveType === 'Fighting') && defTypes.includes('Ghost') && eff === 0) {
      eff = 1;
    }

    if (eff === 0) {
      const immuneMsg = `Não afetou ${defender.name}...`;
      this.addLog(room, immuneMsg, 'effective');
      events.push({
        kind: 'attack',
        side: atkSideKey,
        targetSide: defSideKey,
        moveId: move.id,
        moveName: move.name,
        moveType,
        moveCategory: move.category,
        damage: 0,
        eff: 0,
        hpAfter: defender.stats.hp,
        maxHp: defender.stats.maxHp,
        label: immuneMsg,
      });
      if (move.effect === 'crash' && !/magic guard/i.test(attacker.ability)) {
        const crashDmg = Math.max(1, Math.floor(attacker.stats.maxHp / 2));
        attacker.stats.hp = Math.max(0, attacker.stats.hp - crashDmg);
        const crashMsg = `💥 ${attacker.name} colidiu e perdeu ${crashDmg} HP!`;
        this.addLog(room, crashMsg, 'damage');
        events.push({ kind: 'attack', side: atkSideKey, targetSide: atkSideKey, moveType: 'Fighting', damage: crashDmg, hpAfter: attacker.stats.hp, maxHp: attacker.stats.maxHp, label: crashMsg });
        if (attacker.stats.hp <= 0) {
          events.push({ kind: 'faint', side: atkSideKey, pokemonName: attacker.name, hpAfter: 0, maxHp: attacker.stats.maxHp });
        }
      }
      if (selfKoMove && attacker.stats.hp > 0) {
        attacker.stats.hp = 0;
        const selfMsg = `💥 ${attacker.name} se sacrificou com ${move.name} e desmaiou!`;
        this.addLog(room, selfMsg, 'system');
        events.push({ kind: 'faint', side: atkSideKey, pokemonName: attacker.name, hpAfter: 0, maxHp: attacker.stats.maxHp, label: selfMsg });
      }
      return { triggeredPivot: false };
    }

    // Disguise (Mimikyu) absorbs first damaging attack
    if (!ignoresAbility && /disguise/i.test(defender.ability) && !defender.disguiseBroken) {
      defender.disguiseBroken = true;
      defender.illusionActive = false;
      const dMsg = `🎭 O Disguise de ${defender.name} absorveu completamente o golpe!`;
      this.addLog(room, dMsg, 'effective');
      events.push({
        kind: 'attack',
        side: atkSideKey,
        targetSide: defSideKey,
        moveId: move.id,
        moveName: move.name,
        moveType,
        moveCategory: move.category,
        damage: 0,
        eff,
        hpAfter: defender.stats.hp,
        maxHp: defender.stats.maxHp,
        label: dMsg,
      });
      if (selfKoMove && attacker.stats.hp > 0) {
        attacker.stats.hp = 0;
        const selfMsg = `💥 ${attacker.name} se sacrificou com ${move.name} e desmaiou!`;
        this.addLog(room, selfMsg, 'system');
        events.push({ kind: 'faint', side: atkSideKey, pokemonName: attacker.name, hpAfter: 0, maxHp: attacker.stats.maxHp, label: selfMsg });
      }
      return { triggeredPivot: false };
    }

    const effTerrain = this.getEffectiveTerrain(room);
    const currentAtkTypes = this.getEffectiveTypes(atkSide, attacker);
    const attackerGrounded = this.isGrounded(attacker, currentAtkTypes);
    const defenderGrounded = this.isGrounded(defender, defTypes, ignoresAbility);
    const defSp = POKEMON_SPECIES.find((s) => s.id === defender.speciesId);

    const hasRemovableItem =
      Boolean(defender.heldItem) &&
      !isMegaStoneItem(defender.heldItem) &&
      !isZCrystalItem(defender.heldItem);

    const calc = calculateShowdownDamage({
      attacker: {
        name: attacker.name,
        level: attacker.level,
        types: currentAtkTypes,
        stats: attacker.stats,
        stages: attacker.stages,
        status: attacker.status,
        ability: attacker.ability,
        heldItem: attacker.heldItem,
        flashFireBoosted: attacker.flashFireBoosted,
        battleBondActive: attacker.battleBondActive,
        effectiveSpe: this.getEffectiveSpeed(room, atkSide, attacker),
      },
      defender: {
        name: defender.name,
        level: defender.level,
        types: defTypes,
        stats: defender.stats,
        stages: defender.stages,
        status: defender.status,
        ability: defender.ability,
        heldItem: defender.heldItem,
        evolvesTo: Boolean(defSp?.evolvesTo),
        effectiveSpe: this.getEffectiveSpeed(room, defSide, defender),
      },
      move,
      weather: effWeather,
      terrain: effTerrain,
      attackerGrounded,
      defenderGrounded,
      defenderActedThisTurn: Boolean(defSide.actedThisTurn),
      defenderProtected: room.format === 'doubles' ? Boolean(defender.guardProtected) : Boolean(defSide.protectedThisTurn),
      isSpreadMultipleTargets: opts?.spread ?? false,
      isZMove,
      ateBoost,
      effectiveMoveType: moveType,
      semiInvulnerableTarget: defSemiInvuln || null,
      rng: () => this.rng(),
    });

    eff = calc.eff;
    moveType = calc.moveType;
    const crit = calc.crit;
    const makesContact = calc.makesContact;
    const sheerForceActive = calc.sheerForceActive;
    let damage = calc.damage;
    // Telas cortam o dano pela metade (críticos e Z-moves ignoram)
    if (!crit && !isZMove && damage > 0) {
      if (move.category === 'physical' && defSide.reflectTurns > 0) damage = Math.max(1, Math.floor(damage / 2));
      else if (move.category === 'special' && defSide.lightScreenTurns > 0) damage = Math.max(1, Math.floor(damage / 2));
    }

    // Helping Hand: próximo golpe do aliado neste turno x1.5
    if (attacker.helpingHandBoost && damage > 0) {
      damage = Math.floor(damage * 1.5);
      attacker.helpingHandBoost = false;
    }

    // Dano fixo (Final Gambit/Nature's Madness/Endeavor/Seismic Toss/...): ignora defesa/telas/berry
    const FIXED_DAMAGE_MOVES = new Set(['finalgambit', 'naturesmadness', 'superfang', 'endeavor', 'seismictoss', 'nightshade', 'sonicboom', 'dragonrage']);
    if (FIXED_DAMAGE_MOVES.has(move.id)) {
      let fixed = 0;
      if (move.id === 'finalgambit') fixed = Math.floor(attacker.stats.hp * eff);
      else if (move.id === 'naturesmadness' || move.id === 'superfang') fixed = Math.floor(defender.stats.hp * 0.5);
      else if (move.id === 'endeavor') fixed = Math.max(0, attacker.stats.hp - defender.stats.hp);
      else if (move.id === 'seismictoss' || move.id === 'nightshade') fixed = attacker.level;
      else if (move.id === 'sonicboom') fixed = 20;
      else if (move.id === 'dragonrage') fixed = 40;
      damage = eff > 0 ? fixed : 0;
    }

    // Counter/Mirror Coat/Metal Burst: devolvem multiplicado o dano sofrido neste turno
    if (move.id === 'counter' || move.id === 'mirrorcoat' || move.id === 'metalburst') {
      const taken =
        move.id === 'counter'
          ? attacker.dmgTakenPhysTurn || 0
          : move.id === 'mirrorcoat'
            ? attacker.dmgTakenSpecTurn || 0
            : (attacker.dmgTakenPhysTurn || 0) + (attacker.dmgTakenSpecTurn || 0);
      const mult = move.id === 'metalburst' ? 1.5 : 2;
      damage = eff > 0 && taken > 0 ? Math.floor(taken * mult * eff) : 0;
    }

    // Golpe multi-hit canônico (Gen 7): ex. Water Shuriken 2-5; Skill Link=máx; Battle Bond=3. Quebra Sturdy/Focus Sash.
    const mh = move.multiHit;
    let multiHitCount = 1;
    if (mh && damage > 0) {
      if (move.id === 'watershuriken' && attacker.battleBondActive) {
        multiHitCount = 3;
      } else if (/skill link/i.test(attacker.ability)) {
        multiHitCount = Math.max(1, Math.floor(mh.max));
      } else {
        const min = Math.max(1, Math.floor(mh.min));
        const max = Math.max(min, Math.floor(mh.max));
        if (min === max) multiHitCount = min;
        else if (min === 2 && max === 5) {
          const r = this.rng();
          multiHitCount = r < 0.375 ? 2 : r < 0.75 ? 3 : r < 0.875 ? 4 : 5;
        } else {
          multiHitCount = min + Math.floor(this.rng() * (max - min + 1));
        }
      }
      damage = Math.max(1, damage * multiHitCount);
    }

    if (calc.consumedResistBerry && !FIXED_DAMAGE_MOVES.has(move.id) && !(defender.substituteHp && defender.substituteHp > 0) && !/unnerve/i.test(attacker.ability)) {
      const berryName = defender.heldItem;
      this.consumeHeldItem(defender);
      const bMsg = `🍒 ${defender.name} reduziu o dano com ${berryName}!`;
      this.addLog(room, bMsg, 'effective');
      events.push({ kind: 'heal', side: defSideKey, targetSide: defSideKey, moveType: 'Grass', moveName: berryName, label: bMsg });
    }

    // Endure: aguenta o golpe ficando com 1 HP neste turno
    if (defender.endureActive && damage >= defender.stats.hp && defender.stats.hp > 1) {
      damage = defender.stats.hp - 1;
      this.addLog(room, `🛡️ ${defender.name} aguentou o golpe graças a Endure e ficou com 1 HP!`, 'effective');
    }

    // Focus Sash & Sturdy check
    const wasFullHp = defender.stats.hp === defender.stats.maxHp;
    const hasSturdy = !ignoresAbility && /sturdy/i.test(defender.ability);
    const hasSash = hasItemKeyFn(defender.heldItem, 'focussash');
    if (multiHitCount <= 1 && damage >= defender.stats.hp && wasFullHp && (hasSash || hasSturdy) && !(defender.substituteHp && defender.substituteHp > 0)) {
      damage = Math.max(0, defender.stats.hp - 1);
      this.addLog(
        room,
        `🛡️ ${defender.name} resistiu por 1 HP graças a ${hasSturdy ? 'Sturdy' : 'Focus Sash'}!`,
        'effective'
      );
    }

    const prevDefHp = defender.stats.hp;
    defender.stats.hp = Math.max(0, prevDefHp - damage);
    const actualDamage = Math.max(0, prevDefHp - defender.stats.hp);
    // Substitute absorve o dano (exceto golpes de som): HP do defensor fica intacto
    const subAbsorbed = Boolean(
      defender.substituteHp && defender.substituteHp > 0 && actualDamage > 0 && !SOUND_SUB_BYPASS.has(move.id)
    );
    if (subAbsorbed) {
      defender.stats.hp = prevDefHp;
      defender.substituteHp = Math.max(0, (defender.substituteHp ?? 0) - actualDamage);
      const subHitMsg =
        defender.substituteHp > 0
          ? `🎭 O Substitute de ${defender.name} absorveu o ataque!`
          : `🎭 O Substitute de ${defender.name} se despedaçou!`;
      this.addLog(room, subHitMsg, 'effective');
      events.push({ kind: 'status', side: defSideKey, targetSide: defSideKey, moveType: 'Normal', moveName: 'Substitute', damage: actualDamage, hpAfter: defender.stats.hp, maxHp: defender.stats.maxHp, label: subHitMsg });
    }
    const illusionBroken = Boolean(defender.illusionActive && actualDamage > 0 && !subAbsorbed);
    if (illusionBroken) {
      defender.illusionActive = false;
      this.addLog(room, `🎭 A ilusão de ${defender.name} foi revelada!`, 'status');
    }

    const pct = Math.round((actualDamage / Math.max(1, defender.stats.maxHp)) * 100);
    const dmgSummary = `${defender.name} perdeu ${pct}% de HP (${actualDamage} de dano)${crit ? ' · Crítico!' : ''}${
      eff >= 2 ? ' · Super efetivo!' : eff < 1 ? ' · Pouco efetivo.' : ''
    }`;

    const hadAnyHazard = atkSide.stealthRock || atkSide.spikes > 0 || atkSide.toxicSpikes > 0 || atkSide.stickyWeb;
    const clearedByRapidSpin = move.effect === 'rapid_spin' && attacker.stats.hp > 0 && hadAnyHazard;
    // Gen 7 (SM/USUM) canon: Rapid Spin only clears hazards — the +1 Speed
    // boost is a Gen 8 change and must not apply here.
    if (move.effect === 'rapid_spin' && attacker.stats.hp > 0 && hadAnyHazard) {
      atkSide.stealthRock = false;
      atkSide.spikes = 0;
      atkSide.toxicSpikes = 0;
      atkSide.stickyWeb = false;
      this.addLog(room, `🌀 ${attacker.name} removeu todas as armadilhas de seu campo!`, 'effective');
    }

    events.push({
      kind: 'attack',
      side: atkSideKey,
      targetSide: defSideKey,
      moveId: move.id,
      moveName: move.name,
      moveType,
      moveCategory: move.category,
      damage: actualDamage,
      eff,
      crit,
      hpAfter: defender.stats.hp,
      maxHp: defender.stats.maxHp,
      clearHazardSide: clearedByRapidSpin ? atkSideKey : undefined,
      label: `${attacker.name} usou ${move.name}!`,
    });

    this.addLog(room, dmgSummary, eff >= 2 ? 'effective' : 'damage');

    // Acumula dano sofrido neste turno (Counter/Mirror Coat/Metal Burst)
    if (!subAbsorbed && actualDamage > 0 && defender.stats.hp >= 0) {
      if (move.category === 'physical') defender.dmgTakenPhysTurn = (defender.dmgTakenPhysTurn || 0) + actualDamage;
      else if (move.category === 'special') defender.dmgTakenSpecTurn = (defender.dmgTakenSpecTurn || 0) + actualDamage;
    }

    // Clear Smog: apaga os estágios do alvo ao acertar
    if (move.id === 'clearsmog' && !subAbsorbed && defender.stats.hp > 0) {
      defender.stages = emptyStages();
      defender.atkStage = 0;
      this.addLog(room, `🌫️ ${move.name} dissipou as mudanças de atributos de ${defender.name}!`, 'effective');
    }

    // Dragon Tail/Circle Throw: expulsa o alvo após o dano (se sobreviver e tiver banco)
    if ((move.id === 'dragontail' || move.id === 'circlethrow') && !subAbsorbed && defender.stats.hp > 0) {
      const benchPoolDT = room.format === 'doubles' ? this.aliveBringIdxs(defSide) : defSide.team.map((p, i) => i).filter((i) => defSide.team[i].stats.hp > 0);
      const benchIdxs = benchPoolDT.filter((i) => i !== defSide.activeIdx && i !== defSide.active2Idx);
      if (benchIdxs.length > 0) {
        const pickIdx = benchIdxs[Math.floor(this.rng() * benchIdxs.length)]!;
        this.addLog(room, `💥 ${move.name} expulsou ${defender.name} do campo!`, 'status');
        this.performSwitch(room, defSideKey, pickIdx, events, 'entrada', defSide.active2Idx >= 0 && defSide.team.indexOf(defender) === defSide.active2Idx ? 1 : 0);
        return { triggeredPivot: false };
      }
    }

    // Knock Off item removal
    if (move.effect === 'knock_off' && hasRemovableItem && defender.stats.hp > 0 && !subAbsorbed) {
      const removed = defender.heldItem;
      defender.heldItem = undefined;
      defender.choiceLockedMoveId = undefined;
      if (/unburden/i.test(defender.ability)) defender.unburdenActive = true;
      const knockMsg = `💥 ${attacker.name} derrubou ${removed} de ${defender.name}!`;
      this.addLog(room, knockMsg, 'effective');
      events.push({ kind: 'status', side: atkSideKey, targetSide: defSideKey, moveType: 'Dark', moveName: 'Knock Off', label: knockMsg });
    }

    // Magician: golpe de contato rouba o item do alvo (se o usuário estiver sem item)
    if (
      !subAbsorbed &&
      /magician/i.test(attacker.ability) &&
      makesContact &&
      actualDamage > 0 &&
      defender.stats.hp > 0 &&
      !attacker.heldItem &&
      hasRemovableItem
    ) {
      const stolen = defender.heldItem;
      attacker.heldItem = stolen;
      defender.heldItem = undefined;
      defender.choiceLockedMoveId = undefined;
      if (/unburden/i.test(defender.ability)) defender.unburdenActive = true;
      const magMsg = `🎩 Magician de ${attacker.name} roubou ${stolen} de ${defender.name}!`;
      this.addLog(room, magMsg, 'effective');
      events.push({ kind: 'status', side: atkSideKey, targetSide: defSideKey, moveType: 'Psychic', moveName: 'Magician', label: magMsg });
    }

    // Drain healing (based on actual HP dealt, never overkill damage)
    if (move.effect === 'drain' && actualDamage > 0 && attacker.stats.hp > 0) {
      const ratio = move.id === 'oblivionwing' ? 0.75 : 0.5;
      const rootMult = hasItemKeyFn(attacker.heldItem, 'bigroot') ? 1.3 : 1;
      const drained = Math.max(1, Math.floor(actualDamage * ratio * rootMult));
      attacker.stats.hp = Math.min(attacker.stats.maxHp, attacker.stats.hp + drained);
      const drainMsg = `💚 ${attacker.name} drenou ${drained} HP!`;
      this.addLog(room, drainMsg, 'effective');
      events.push({
        kind: 'heal',
        side: atkSideKey,
        targetSide: atkSideKey,
        moveId: move.id,
        moveName: move.name,
        moveType,
        hpAfter: attacker.stats.hp,
        maxHp: attacker.stats.maxHp,
        label: drainMsg,
      });
    }

    // Shell Bell: heal 1/8 of the damage dealt by the attack
    if (actualDamage > 0 && attacker.stats.hp > 0 && hasItemKeyFn(attacker.heldItem, 'shellbell')) {
      const sbHeal = Math.max(1, Math.floor(actualDamage / 8));
      attacker.stats.hp = Math.min(attacker.stats.maxHp, attacker.stats.hp + sbHeal);
      const sbMsg = `🔔 ${attacker.name} recuperou ${sbHeal} HP com Shell Bell!`;
      this.addLog(room, sbMsg, 'effective');
      events.push({
        kind: 'heal',
        side: atkSideKey,
        targetSide: atkSideKey,
        moveType,
        moveName: 'Shell Bell',
        hpAfter: attacker.stats.hp,
        maxHp: attacker.stats.maxHp,
        label: sbMsg,
      });
    }

    // Self-stat drops (Draco Meteor, Overheat, Leaf Storm, Close Combat, Superpower)
    if (attacker.stats.hp > 0) {
      if (move.effect === 'drop_self_spa') {
        this.adjustStage(attacker, 'spa', -2);
        const msg = `⬇️ O Sp. Atk de ${attacker.name} caiu drasticamente (-2 SpA)!`;
        this.addLog(room, msg, 'status');
        events.push({ kind: 'buff', side: atkSideKey, targetSide: atkSideKey, moveType, moveName: move.name, stagesAfter: { ...attacker.stages }, label: msg });
      } else if (move.effect === 'drop_self_atk') {
        this.adjustStage(attacker, 'atk', -1);
        this.adjustStage(attacker, 'def', -1);
        const msg = `⬇️ Atk e Def de ${attacker.name} caíram (-1)!`;
        this.addLog(room, msg, 'status');
        events.push({ kind: 'buff', side: atkSideKey, targetSide: atkSideKey, moveType, moveName: move.name, stagesAfter: { ...attacker.stages }, label: msg });
      } else if (move.effect === 'drop_self_def_spd') {
        this.adjustStage(attacker, 'def', -1);
        this.adjustStage(attacker, 'spd', -1);
        const msg = `⬇️ Def e SpD de ${attacker.name} caíram (-1)!`;
        this.addLog(room, msg, 'status');
        events.push({ kind: 'buff', side: atkSideKey, targetSide: atkSideKey, moveType, moveName: move.name, stagesAfter: { ...attacker.stages }, label: msg });
      }
    }

    // Recoil damage (based on actual HP dealt, never overkill damage)
    if (move.effect === 'recoil' && actualDamage > 0 && attacker.stats.hp > 0 && !/(rock head|magic guard)/i.test(attacker.ability)) {
      const recoilPct = move.id === 'wildcharge' ? 0.25 : 0.33;
      const recoil = Math.max(1, Math.floor(actualDamage * recoilPct));
      attacker.stats.hp = Math.max(0, attacker.stats.hp - recoil);
      const recMsg = `${attacker.name} sofreu ${recoil} de dano de recuo!`;
      this.addLog(room, recMsg, 'damage');
      events.push({
        kind: 'status',
        side: atkSideKey,
        targetSide: atkSideKey,
        moveType,
        damage: recoil,
        hpAfter: attacker.stats.hp,
        maxHp: attacker.stats.maxHp,
        label: recMsg,
      });
      if (attacker.stats.hp <= 0) {
        events.push({ kind: 'faint', side: atkSideKey, pokemonName: attacker.name, hpAfter: 0, maxHp: attacker.stats.maxHp, label: `${attacker.name} desmaiou!` });
        this.addLog(room, `${attacker.name} desmaiou!`, 'system');
      }
    }

    // Life Orb recoil (suppressed by Sheer Force on secondary-effect moves!)
    if (!isZMove && !sheerForceActive && hasItemKeyFn(attacker.heldItem, 'lifeorb') && attacker.stats.hp > 0 && !/magic guard/i.test(attacker.ability)) {
      const orbRecoil = Math.max(1, Math.floor(attacker.stats.maxHp / 10));
      attacker.stats.hp = Math.max(0, attacker.stats.hp - orbRecoil);
      const orbMsg = `${attacker.name} perdeu ${orbRecoil} HP pelo Life Orb!`;
      this.addLog(room, orbMsg, 'damage');
      events.push({
        kind: 'status',
        side: atkSideKey,
        targetSide: atkSideKey,
        moveType: 'Dark',
        damage: orbRecoil,
        hpAfter: attacker.stats.hp,
        maxHp: attacker.stats.maxHp,
        label: orbMsg,
      });
      if (attacker.stats.hp <= 0) {
        events.push({ kind: 'faint', side: atkSideKey, pokemonName: attacker.name, hpAfter: 0, maxHp: attacker.stats.maxHp, label: `${attacker.name} desmaiou!` });
        this.addLog(room, `${attacker.name} desmaiou!`, 'system');
      }
    }

    // Golpes suicidas desmaiam o usuário após causar o dano
    if (selfKoMove && attacker.stats.hp > 0) {
      attacker.stats.hp = 0;
      const selfMsg = `💥 ${attacker.name} se sacrificou com ${move.name} e desmaiou!`;
      this.addLog(room, selfMsg, 'system');
      events.push({ kind: 'faint', side: atkSideKey, pokemonName: attacker.name, hpAfter: 0, maxHp: attacker.stats.maxHp, label: selfMsg });
    }

    // Destiny Bond: quem derrubou o usuário cai junto
    if (defender.stats.hp <= 0 && defender.destinyBond && attacker.stats.hp > 0 && attacker !== defender) {
      defender.destinyBond = false;
      attacker.stats.hp = 0;
      const dbMsg = `🔮 O Destiny Bond de ${defender.name} arrastou ${attacker.name} junto!`;
      this.addLog(room, dbMsg, 'system');
      events.push({ kind: 'faint', side: atkSideKey, pokemonName: attacker.name, hpAfter: 0, maxHp: attacker.stats.maxHp, label: dbMsg });
    }

    // Contact abilities & Rocky Helmet (only on contact moves, bypassed by Long Reach / Protective Pads, damage blocked by Magic Guard)
    if (!subAbsorbed && makesContact && !protectsFromContactEffects(attacker.ability, attacker.heldItem) && attacker.stats.hp > 0) {
      if (/rough skin|iron barbs/i.test(defender.ability) && !/magic guard/i.test(attacker.ability)) {
        const chip = Math.max(1, Math.floor(attacker.stats.maxHp / 8));
        attacker.stats.hp = Math.max(0, attacker.stats.hp - chip);
        const rsMsg = `${attacker.name} sofreu ${chip} de dano por ${defender.ability}!`;
        this.addLog(room, rsMsg, 'damage');
        events.push({ kind: 'status', side: atkSideKey, targetSide: atkSideKey, moveType: 'Dragon', damage: chip, hpAfter: attacker.stats.hp, maxHp: attacker.stats.maxHp, label: rsMsg });
      }
      if (attacker.stats.hp > 0 && hasItemKeyFn(defender.heldItem, 'rockyhelmet') && !/magic guard/i.test(attacker.ability)) {
        const chip = Math.max(1, Math.floor(attacker.stats.maxHp / 6));
        attacker.stats.hp = Math.max(0, attacker.stats.hp - chip);
        const rhMsg = `${attacker.name} sofreu ${chip} de dano pelo Rocky Helmet!`;
        this.addLog(room, rhMsg, 'damage');
        events.push({ kind: 'status', side: atkSideKey, targetSide: atkSideKey, moveType: 'Steel', damage: chip, hpAfter: attacker.stats.hp, maxHp: attacker.stats.maxHp, label: rhMsg });
      }
      if (attacker.stats.hp > 0) {
        const atkNowTypes = this.getEffectiveTypes(atkSide, attacker);
        if (/static/i.test(defender.ability) && this.rng() < 0.3 && this.canInflictStatus(room, attacker, atkNowTypes, 'paralyze', true)) {
          attacker.status = 'paralyze';
          const msg = `⚡ Static de ${defender.name} paralisou ${attacker.name}!`;
          this.addLog(room, msg, 'status');
          events.push({ kind: 'status', side: defSideKey, targetSide: atkSideKey, moveType: 'Electric', statusAfter: 'paralyze', label: msg });
          this.tryCureWithLumBerry(room, atkSideKey, attacker, events);
        } else if (/flame body/i.test(defender.ability) && this.rng() < 0.3 && this.canInflictStatus(room, attacker, atkNowTypes, 'burn', true)) {
          attacker.status = 'burn';
          const msg = `🔥 Flame Body de ${defender.name} queimou ${attacker.name}!`;
          this.addLog(room, msg, 'status');
          events.push({ kind: 'status', side: defSideKey, targetSide: atkSideKey, moveType: 'Fire', statusAfter: 'burn', label: msg });
          this.tryCureWithLumBerry(room, atkSideKey, attacker, events);
        } else if (/effect spore/i.test(defender.ability) && !atkNowTypes.includes('Grass') && !/overcoat/i.test(attacker.ability) && this.rng() < 0.3) {
          const roll = this.rng();
          const st: 'sleep' | 'paralyze' | 'poison' = roll < 0.34 ? 'sleep' : roll < 0.67 ? 'paralyze' : 'poison';
          if (this.canInflictStatus(room, attacker, atkNowTypes, st, true)) {
            attacker.status = st;
            if (st === 'sleep') attacker.sleepTurns = 1 + Math.floor(this.rng() * 3);
            const msg = `🍄 Effect Spore aplicou ${st} em ${attacker.name}!`;
            this.addLog(room, msg, 'status');
            events.push({ kind: 'status', side: defSideKey, targetSide: atkSideKey, moveType: 'Grass', statusAfter: st, label: msg });
            this.tryCureWithLumBerry(room, atkSideKey, attacker, events);
          }
        }
        if (/gooey/i.test(defender.ability)) {
          this.applyOpponentStatDrop(room, defSideKey, atkSideKey, attacker, 'spe', -1, true, events, `💧 Gooey reduziu a Velocidade de ${attacker.name} (-1 Spe)!`);
        }
      }
      if (attacker.stats.hp <= 0) {
        events.push({ kind: 'faint', side: atkSideKey, pokemonName: attacker.name, hpAfter: 0, maxHp: attacker.stats.maxHp, label: `${attacker.name} desmaiou!` });
        this.addLog(room, `${attacker.name} desmaiou!`, 'system');
      }
    }

    // Sitrus Berry trigger
    if (
      !subAbsorbed &&
      defender.stats.hp > 0 &&
      defender.stats.hp <= defender.stats.maxHp * 0.5 &&
      hasItemKeyFn(defender.heldItem, 'sitrusberry', 'oranberry')
    ) {
      const berryLabel = itemKeyFn(defender.heldItem) === 'oranberry' ? 'Oran Berry' : 'Sitrus Berry';
      const heal = itemKeyFn(defender.heldItem) === 'oranberry' ? 20 : Math.max(1, Math.floor(defender.stats.maxHp * 0.25));
      defender.stats.hp = Math.min(defender.stats.maxHp, defender.stats.hp + heal);
      this.consumeHeldItem(defender);
      const berryMsg = `🍒 ${defender.name} ativou ${berryLabel} e recuperou ${heal} HP!`;
      this.addLog(room, berryMsg, 'effective');
      events.push({ kind: 'heal', side: defSideKey, targetSide: defSideKey, moveType: 'Grass', moveName: berryLabel, hpAfter: defender.stats.hp, maxHp: defender.stats.maxHp, label: berryMsg });
    }

    // Starf Berry / Leppa Berry / Enigma Berry (pós-dano)
    if (!subAbsorbed && defender.stats.hp > 0 && defender.stats.hp <= defender.stats.maxHp * 0.25 && hasItemKeyFn(defender.heldItem, 'starfberry')) {
      const starStats = ['atk', 'def', 'spa', 'spd', 'spe'] as const;
      const pick = starStats[Math.floor(this.rng() * starStats.length)];
      const gained = this.adjustStage(defender, pick, 2);
      this.consumeHeldItem(defender);
      if (gained > 0) {
        const sMsg = `⭐ ${defender.name} ativou Starf Berry! ${pick.toUpperCase()} subiu muito (+2)!`;
        this.addLog(room, sMsg, 'effective');
        events.push({ kind: 'buff', side: defSideKey, targetSide: defSideKey, moveType: 'Normal', moveName: 'Starf Berry', stagesAfter: { ...defender.stages }, label: sMsg });
      }
    } else if (!subAbsorbed && defender.stats.hp > 0 && hasItemKeyFn(defender.heldItem, 'leppaberry')) {
      const depleted = defender.moves.find((m) => m.pp <= 0);
      if (depleted) {
        depleted.pp = Math.min(depleted.maxPp, depleted.pp + 10);
        this.consumeHeldItem(defender);
        const lMsg = `🍒 ${defender.name} ativou Leppa Berry e restaurou PP de ${depleted.name}!`;
        this.addLog(room, lMsg, 'effective');
        events.push({ kind: 'heal', side: defSideKey, targetSide: defSideKey, moveType: 'Grass', moveName: 'Leppa Berry', label: lMsg });
      }
    } else if (!subAbsorbed && defender.stats.hp > 0 && eff >= 2 && hasItemKeyFn(defender.heldItem, 'enigmaberry')) {
      const heal = Math.max(1, Math.floor(defender.stats.maxHp * 0.25));
      defender.stats.hp = Math.min(defender.stats.maxHp, defender.stats.hp + heal);
      this.consumeHeldItem(defender);
      const eMsg = `🍒 ${defender.name} ativou Enigma Berry e recuperou ${heal} HP!`;
      this.addLog(room, eMsg, 'effective');
      events.push({ kind: 'heal', side: defSideKey, targetSide: defSideKey, moveType: 'Grass', moveName: 'Enigma Berry', hpAfter: defender.stats.hp, maxHp: defender.stats.maxHp, label: eMsg });
    }

    // Air Balloon pop & Weakness Policy (pós-dano)
    if (!subAbsorbed && defender.heldItem && damage > 0 && !defender.balloonPopped && hasItemKeyFn(defender.heldItem, 'airballoon')) {
      defender.balloonPopped = true;
      this.consumeHeldItem(defender);
      const bMsg = `🎈 O Air Balloon de ${defender.name} estourou!`;
      this.addLog(room, bMsg, 'effective');
      events.push({ kind: 'status', side: defSideKey, targetSide: defSideKey, moveType: 'Normal', moveName: 'Air Balloon', label: bMsg });
    } else if (!subAbsorbed && defender.stats.hp > 0 && eff >= 2 && hasItemKeyFn(defender.heldItem, 'weaknesspolicy')) {
      this.consumeHeldItem(defender);
      const g1 = this.adjustStage(defender, 'atk', 2);
      const g2 = this.adjustStage(defender, 'spa', 2);
      if (g1 > 0 || g2 > 0) {
        const pMsg = `📜 ${defender.name} ativou a Weakness Policy! Ataque e Sp. Atk subiram (+2)!`;
        this.addLog(room, pMsg, 'effective');
        events.push({ kind: 'buff', side: defSideKey, targetSide: defSideKey, moveType: 'Psychic', moveName: 'Weakness Policy', stagesAfter: { ...defender.stages }, label: pMsg });
      }
    }

    // Justified & Rattled hit-reaction abilities
    if (!subAbsorbed && defender.stats.hp > 0 && !ignoresAbility) {
      if (/justified/i.test(defender.ability) && moveType === 'Dark') {
        const g = this.adjustStage(defender, 'atk', 1);
        if (g > 0) {
          const jMsg = `⚔️ Justified elevou o Ataque de ${defender.name} (+1 Atk)!`;
          this.addLog(room, jMsg, 'effective');
          events.push({ kind: 'buff', side: defSideKey, targetSide: defSideKey, moveType: 'Fighting', moveName: 'Justified', stagesAfter: { ...defender.stages }, label: jMsg });
        }
      }
      if (/rattled/i.test(defender.ability) && (moveType === 'Bug' || moveType === 'Ghost' || moveType === 'Dark')) {
        const g = this.adjustStage(defender, 'spe', 1);
        if (g > 0) {
          const rMsg = `⚡ Rattled elevou a Velocidade de ${defender.name} (+1 Spe)!`;
          this.addLog(room, rMsg, 'effective');
          events.push({ kind: 'buff', side: defSideKey, targetSide: defSideKey, moveType: 'Electric', moveName: 'Rattled', stagesAfter: { ...defender.stages }, label: rMsg });
        }
      }
    }

    // Secondary effects (suppressed by Sheer Force or defender Shield Dust)
    const secondaryEffectsApply =
      !subAbsorbed && defender.stats.hp > 0 && !sheerForceActive && !(!ignoresAbility && /shield dust/i.test(defender.ability));
    const graceMult = /serene grace/i.test(attacker.ability) ? 2 : 1;
    if (secondaryEffectsApply) {
      if (move.effect === 'flinch' && !/inner focus/i.test(defender.ability)) {
        const flinchChance = move.id === 'fakeout' ? 1 : 0.3 * graceMult;
        if (this.rng() < flinchChance) {
          defSide.flinched = true;
          defender.flinchedD = true;
        }
      } else if (
        (move.effect === 'burn' || move.effect === 'paralyze' || move.effect === 'poison' || move.effect === 'freeze') &&
        this.canInflictStatus(room, defender, defTypes, move.effect, ignoresAbility)
      ) {
        const baseChance = getSecondaryStatusChance(move.id);
        if (this.rng() < baseChance * graceMult) {
          defender.status = move.effect;
          const stMsg =
            move.effect === 'burn'
              ? `${defender.name} sofreu queimadura!`
              : move.effect === 'paralyze'
              ? `${defender.name} ficou paralisado!`
              : move.effect === 'poison'
              ? `${defender.name} foi envenenado!`
              : `${defender.name} foi congelado!`;
          this.addLog(room, stMsg, 'status');
          events.push({ kind: 'status', side: atkSideKey, targetSide: defSideKey, moveType, statusAfter: defender.status, label: stMsg });
          this.tryCureWithLumBerry(room, defSideKey, defender, events);
          if (
            (defender.status as string) !== 'none' &&
            !ignoresAbility &&
            /synchronize/i.test(defender.ability) &&
            (move.effect === 'burn' || move.effect === 'paralyze' || move.effect === 'poison') &&
            this.canInflictStatus(room, attacker, this.getEffectiveTypes(atkSide, attacker), move.effect, true)
          ) {
            attacker.status = move.effect;
            const syncMsg = `🔄 Synchronize transmitiu ${move.effect} para ${attacker.name}!`;
            this.addLog(room, syncMsg, 'status');
            events.push({ kind: 'status', side: defSideKey, targetSide: atkSideKey, moveType: 'Psychic', statusAfter: move.effect, label: syncMsg });
            this.tryCureWithLumBerry(room, atkSideKey, attacker, events);
          }
        }
      } else if (move.effect === 'confusion' && this.canInflictConfusion(defender, ignoresAbility)) {
        if (this.rng() < getConfusionChance(move.id) * graceMult) {
          defender.confusedTurns = rollConfusionTurns(this.rng);
          const confSecMsg = `${defender.name} ficou confuso!`;
          this.addLog(room, confSecMsg, 'status');
          events.push({ kind: 'status', side: atkSideKey, targetSide: defSideKey, moveType, label: confSecMsg });
          this.tryCureWithLumBerry(room, defSideKey, defender, events);
        }
      } else if (
        move.effect === 'drop_atk' ||
        move.effect === 'drop_def' ||
        move.effect === 'drop_spa' ||
        move.effect === 'drop_spd' ||
        move.effect === 'drop_spe'
      ) {
        // Canon secondary chances (Smogon/Showdown): e.g. Energy Ball 10%,
        // Shadow Ball 20%, Moonblast 30%, Rock Smash 50%, Rock Tomb 100%.
        const chance = getSecondaryDropChance(move.id, move.effect);
        if (this.rng() < chance * graceMult) {
          const statKey = move.effect.replace('drop_', '') as keyof PvpStatStages;
          this.applyOpponentStatDrop(room, atkSideKey, defSideKey, defender, statKey, -1, ignoresAbility, events);
        }
      } else if (move.effect === 'buff_atk_chance' && attacker.stats.hp > 0) {
        const chance = move.id === 'meteormash' ? 0.2 : 0.1;
        if (this.rng() < chance * graceMult) {
          const g = this.adjustStage(attacker, 'atk', 1);
          if (g > 0) {
            const bMsg = `⬆️ ${attacker.name} elevou o Ataque (+1 Atk)!`;
            this.addLog(room, bMsg, 'effective');
            events.push({ kind: 'buff', side: atkSideKey, targetSide: atkSideKey, moveType, moveName: move.name, stagesAfter: { ...attacker.stages }, label: bMsg });
          }
        }
      }
    }
    // Fang moves (Gen 7): flinch 10% e status 10% sao secundarios independentes.
    if (secondaryEffectsApply) {
      const fid = String(move.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if ((fid === 'firefang' || fid === 'icefang' || fid === 'thunderfang') && (move.effect === 'burn' || move.effect === 'freeze' || move.effect === 'paralyze')) {
        if (this.rng() < 0.1 * graceMult) {
          defSide.flinched = true;
          defender.flinchedD = true;
          const fMsg = `${defender.name} hesitou!`;
          this.addLog(room, fMsg, 'status');
          events.push({ kind: 'status', side: defSideKey, targetSide: defSideKey, moveType, statusAfter: defender.status, label: fMsg });
        }
      }
    }

    if (defender.stats.hp <= 0) {
      events.push({
        kind: 'faint',
        side: defSideKey,
        pokemonName: defender.name,
        hpAfter: 0,
        maxHp: defender.stats.maxHp,
        label: `${defender.name} desmaiou!`,
      });
      this.addLog(room, `${defender.name} desmaiou!`, 'system');
      if (/moxie/i.test(attacker.ability) && attacker.stats.hp > 0) {
        const gained = this.adjustStage(attacker, 'atk', 1);
        if (gained > 0) {
          const mMsg = `🔥 Moxie elevou o Ataque de ${attacker.name} (+1 Atk)!`;
          this.addLog(room, mMsg, 'effective');
          events.push({ kind: 'buff', side: atkSideKey, targetSide: atkSideKey, moveType: 'Dark', moveName: 'Moxie', stagesAfter: { ...attacker.stages }, label: mMsg });
        }
      }
      if (/beast boost/i.test(attacker.ability) && attacker.stats.hp > 0) {
        const entries: [keyof PvpStatStages, number][] = [
          ['atk', attacker.stats.atk],
          ['def', attacker.stats.def],
          ['spa', attacker.stats.spa],
          ['spd', attacker.stats.spd],
          ['spe', attacker.stats.spe],
        ];
        entries.sort((a, b) => b[1] - a[1]);
        const bestStat = entries[0][0];
        const gained = this.adjustStage(attacker, bestStat, 1);
        if (gained > 0) {
          const bbMsg = `✨ Beast Boost elevou ${bestStat.toUpperCase()} de ${attacker.name} (+1)!`;
          this.addLog(room, bbMsg, 'effective');
          events.push({ kind: 'buff', side: atkSideKey, targetSide: atkSideKey, moveType: 'Dragon', moveName: 'Beast Boost', stagesAfter: { ...attacker.stages }, label: bbMsg });
        }
      }
      if (/soul-?heart/i.test(attacker.ability) && attacker.stats.hp > 0) {
        const gained = this.adjustStage(attacker, 'spa', 1);
        if (gained > 0) {
          const shMsg = `💖 Soul-Heart elevou o Sp. Atk de ${attacker.name} (+1 SpA)!`;
          this.addLog(room, shMsg, 'effective');
          events.push({ kind: 'buff', side: atkSideKey, targetSide: atkSideKey, moveType: 'Fairy', moveName: 'Soul-Heart', stagesAfter: { ...attacker.stages }, label: shMsg });
        }
      }
      if (/battle bond/i.test(attacker.ability) && attacker.speciesId === 658 && attacker.stats.hp > 0 && !attacker.battleBondActive) {
        attacker.battleBondActive = true;
        attacker.formId = 10117;
        attacker.formName = 'Ash-Greninja';
        const sp = POKEMON_SPECIES.find((spec) => spec.id === attacker.speciesId);
        if (sp) {
          const newStats = calculateStats(sp, attacker.level, attacker.ivs, attacker.evs, attacker.nature, {
            atk: 50,
            spa: 50,
            spe: 10,
          });
          const lostHp = Math.max(0, attacker.stats.maxHp - attacker.stats.hp);
          attacker.stats = {
            ...newStats,
            hp: Math.max(1, newStats.maxHp - lostHp),
          };
        }
        const bbMsg = `💧🔥 Battle Bond ativado! ${attacker.name} sincronizou e virou Ash-Greninja!`;
        this.addLog(room, bbMsg, 'effective');
        events.push({
          kind: 'transform',
          side: atkSideKey,
          targetSide: atkSideKey,
          moveType: 'Water',
          moveName: 'Battle Bond',
          pokemonName: 'Ash-Greninja',
          formIdAfter: 10117,
          formNameAfter: 'Ash-Greninja',
          label: bbMsg,
        });
      }
    }

    const triggeredPivot = move.effect === 'pivot' && attacker.stats.hp > 0;
    if (triggeredPivot) {
      this.addLog(room, `🔄 ${attacker.name} prepara retorno tático com ${move.name}!`, 'switch');
    }

    return { triggeredPivot };
  }

  private pairMatchLog = new Map<string, { count: number; windowStart: number }>();

  private finishMatch(room: BattleRoom, winnerSide: 'p1' | 'p2', reason: string): void {
    if (room.phase === 'finished') return;
    if (room.timer) clearTimeout(room.timer);
    if (room.aiTimer) clearTimeout(room.aiTimer);

    room.phase = 'finished';
    room.winnerSide = winnerSide;
    room.winReason = reason;

    if (room.ranked && !room.isAiRoom) {
      const c1 = this.clients.get(room.p1.clientId);
      const c2 = this.clients.get(room.p2.clientId);
      if (c1 && c2 && this.isTrustedPair(c1, c2)) {
        const r1 = room.p1.elo;
        const r2 = room.p2.elo;
        const exp1 = 1 / (1 + Math.pow(10, (r2 - r1) / 400));
        const score1 = winnerSide === 'p1' ? 1 : 0;
        const K = 32;
        let p1Delta = Math.round(K * (score1 - exp1));
        if (winnerSide === 'p1' && p1Delta < 12) p1Delta = 12;
        if (winnerSide === 'p2' && p1Delta > -12) p1Delta = -12;

        // Anti-win-trade: pares repetidos em 24h não geram ELO após a 3ª partida
        const pairKey = [this.ladderKey(c1), this.ladderKey(c2)].sort().join('|');
        const now = Date.now();
        const rec = this.pairMatchLog.get(pairKey) || { count: 0, windowStart: now };
        if (now - rec.windowStart > 24 * 60 * 60 * 1000) {
          rec.count = 0;
          rec.windowStart = now;
        }
        rec.count += 1;
        this.pairMatchLog.set(pairKey, rec);
        const throttled = rec.count > 3;
        if (throttled) {
          p1Delta = 0;
          this.addLog(room, '⚖️ Partidas repetidas contra o mesmo oponente: ELO não alterado (anti-win-trade).', 'system');
        }

        const p2Delta = -p1Delta;

        const p1NewElo = Math.max(800, r1 + p1Delta);
        const p2NewElo = Math.max(800, r2 + p2Delta);

        room.eloChange = { p1Delta, p2Delta, p1NewElo, p2NewElo };
        room.p1.elo = p1NewElo;
        room.p2.elo = p2NewElo;

        c1.elo = p1NewElo;
        if (winnerSide === 'p1') c1.wins += 1;
        else c1.losses += 1;
        this.syncLadderEntry(c1);

        c2.elo = p2NewElo;
        if (winnerSide === 'p2') c2.wins += 1;
        else c2.losses += 1;
        this.syncLadderEntry(c2);
      } else {
        room.ranked = false;
      }
    }

    this.addLog(
      room,
      `🏆 Vitória de ${room[winnerSide].name}! (${reason})${!room.ranked ? ' · Partida Casual' : ''}`,
      'effective'
    );

    if (room.tournamentRef) {
      const winSideObj = room[winnerSide];
      this.onTournamentMatchFinished(room.tournamentRef, winSideObj.clientId, winSideObj.name);
    }

    this.broadcastRoomState(room);
    this.broadcastLobbyAll();
  }

  private ladderKey(c: ConnectedClient): string {
    return c.uid ? `uid:${c.uid}` : `name:${c.name}`;
  }

  private isTrustedClient(c: ConnectedClient): boolean {
    return !this.authVerifier || c.authVerified;
  }

  private isTrustedPair(a: ConnectedClient, b: ConnectedClient): boolean {
    return this.isTrustedClient(a) && this.isTrustedClient(b);
  }

  private loadPersistedLadder(): void {
    if (!this.persistLadderPath) return;
    try {
      if (!fs.existsSync(this.persistLadderPath)) return;
      const raw = JSON.parse(fs.readFileSync(this.persistLadderPath, 'utf8')) as Record<string, PvpLeaderboardEntry>;
      for (const [key, entry] of Object.entries(raw)) {
        if (entry && typeof entry.name === 'string' && typeof entry.elo === 'number') {
          this.ladder.set(key, entry);
        }
      }
    } catch {
      // arquivo corrompido — recomeça do zero
    }
  }

  private scheduleLadderSave(): void {
    if (!this.persistLadderPath || this.ladderSaveTimer) return;
    this.ladderSaveTimer = setTimeout(() => {
      this.ladderSaveTimer = undefined;
      try {
        const target = this.persistLadderPath!;
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, JSON.stringify(Object.fromEntries(this.ladder), null, 2));
      } catch {
        // ignora falha de disco
      }
    }, 1000);
  }

  private syncLadderEntry(c: ConnectedClient): void {
    this.ladder.set(this.ladderKey(c), {
      name: c.name,
      elo: c.elo,
      pvpPoints: c.pvpPoints,
      wins: c.wins,
      losses: c.losses,
    });
    this.scheduleLadderSave();
  }

  private cleanupRoomIfEmpty(room: BattleRoom): void {
    const p1Here = this.clients.get(room.p1.clientId)?.roomId === room.roomId;
    const p2Here = !room.isAiRoom && this.clients.get(room.p2.clientId)?.roomId === room.roomId;
    if (!p1Here && !p2Here && room.spectators.size === 0) {
      if (room.timer) clearTimeout(room.timer);
      if (room.aiTimer) clearTimeout(room.aiTimer);
      this.rooms.delete(room.roomId);
    }
  }

  private addLog(room: BattleRoom, text: string, kind: PvpBattleLogEntry['kind']): void {
    room.logs.push({ id: uid('log'), turn: room.turn, text, kind });
    if (room.logs.length > 140) room.logs = room.logs.slice(-140);
  }

  private serializeSide(side: BattleSide, revealAll: boolean): PvpSideView {
    const active = side.team[side.activeIdx] || side.team[0];
    const lastAlive = [...side.team].reverse().find((m) => m.stats.hp > 0);
    return {
      clientId: side.clientId,
      name: side.name,
      elo: side.elo,
      activeIdx: side.activeIdx,
      active2Idx: side.active2Idx,
      bringIdxs: side.bringIdxs,
      needsSwitchSlots: side.needsSwitchSlots,
      isMega: Boolean(active?.isMega),
      megaUsed: side.megaUsed,
      zUsed: side.zUsed,
      stealthRock: side.stealthRock,
      spikes: side.spikes,
      toxicSpikes: side.toxicSpikes,
      stickyWeb: side.stickyWeb,
      reflectTurns: side.reflectTurns,
      lightScreenTurns: side.lightScreenTurns,
      tailwindTurns: side.tailwindTurns,
      safeguardTurns: side.safeguardTurns,
      mistTurns: side.mistTurns,
      readyAction: Boolean(side.pendingAction) || Boolean(side.pendingActionsD?.some(Boolean)),
      needsSwitch: side.needsSwitch,
      switchReason: side.switchReason,
      connected: side.connected,
      team: side.team.map((pk, idx): PvpPokemonView => {
        const maskIllusion = Boolean(
          !revealAll &&
            (idx === side.activeIdx || idx === side.active2Idx) &&
            pk.illusionActive &&
            lastAlive &&
            lastAlive.uid !== pk.uid
        );
        // Dobles: reservas fora do bring4 ficam mascaradas pro oponente até entrarem
        const maskReserve = Boolean(
          !revealAll &&
            side.bringIdxs &&
            side.bringIdxs.length > 0 &&
            !side.bringIdxs.includes(idx) &&
            !pk.enteredBattle
        );
        return {
          uid: pk.uid,
          speciesId: maskReserve ? 0 : maskIllusion ? lastAlive!.speciesId : pk.speciesId,
          name: maskReserve ? '???' : maskIllusion ? lastAlive!.name : pk.name,
          level: pk.level,
          types: maskReserve ? (['Normal'] as [ElementType]) : maskIllusion ? lastAlive!.types : pk.types,
          hp: pk.stats.hp,
          maxHp: pk.stats.maxHp,
          shiny: maskReserve ? false : maskIllusion ? lastAlive!.shiny : pk.shiny,
          sprite: maskReserve ? '' : maskIllusion ? lastAlive!.sprite : pk.sprite,
          status: pk.status,
          heldItem: revealAll ? pk.heldItem : undefined,
          ability: revealAll ? pk.ability : '',
          atkStage: pk.stages.atk,
          stages: { ...pk.stages },
          spe: revealAll ? pk.stats.spe : 0,
          moves: revealAll ? pk.moves : undefined,
          revealedMoves: Array.from(pk.revealedMoves),
          megaAvailable: pk.megaAvailable,
          megaName: pk.megaName,
          megaTypes: pk.megaTypes,
          isMega: pk.isMega,
          formId: maskIllusion ? lastAlive!.formId : pk.formId,
          formName: maskIllusion ? lastAlive!.formName : pk.formName,
          choiceLockedMoveId: revealAll ? pk.choiceLockedMoveId : undefined,
          confusedTurns: pk.confusedTurns,
          perishTurns: pk.perishTurns ?? 0,
          substituteHp: pk.substituteHp ?? 0,
          protecting: Boolean(pk.guardProtected),
          seededBySide: pk.seededBySide,
          rampageMoveId: pk.rampageMoveId,
          rampageTurnsLeft: revealAll ? pk.rampageTurnsLeft : undefined,
          chargingMoveId: revealAll ? pk.chargingMove?.moveId : undefined,
          chargingMoveName: revealAll ? pk.chargingMove?.moveName : undefined,
          chargingMoveIndex: revealAll ? pk.chargingMove?.moveIndex : undefined,
          semiInvulnerable: pk.chargingMove?.semiInvulnerable || null,
        };
      }),
    };
  }

  private buildRoomView(room: BattleRoom, viewerClientId: string): PvpRoomStateView {
    const mySide: 'p1' | 'p2' | 'spectator' =
      room.p1.clientId === viewerClientId
        ? 'p1'
        : room.p2.clientId === viewerClientId
        ? 'p2'
        : 'spectator';
    return {
      roomId: room.roomId,
      format: room.format,
      ranked: room.ranked,
      isAi: room.isAiRoom,
      tournamentTitle: room.tournamentTitle,
      pvpPointsAwarded: room.pvpPointsAwarded,
      phase: room.phase,
      turn: room.turn,
      turnDeadline: room.turnDeadline,
      weather: this.getEffectiveWeather(room),
      terrain: this.getEffectiveTerrain(room),
      mySide,
      p1: this.serializeSide(room.p1, mySide === 'p1' || room.phase === 'finished'),
      p2: this.serializeSide(room.p2, mySide === 'p2' || room.phase === 'finished'),
      logs: room.logs,
      chat: room.chat,
      events: room.lastEvents,
      winnerSide: room.winnerSide,
      winReason: room.winReason,
      eloChange: room.eloChange,
      rematchRequested: { ...room.rematch },
      spectatorCount: room.spectators.size,
    };
  }

  private broadcastRoomState(room: BattleRoom): void {
    const targets = new Set<string>([room.p1.clientId, room.p2.clientId, ...room.spectators]);
    for (const cid of targets) {
      if (cid === AI_CLIENT_ID) continue;
      const c = this.clients.get(cid);
      if (c && (c.roomId === room.roomId || cid === room.p1.clientId || cid === room.p2.clientId)) {
        this.sendToClient(cid, {
          type: 'room:state',
          state: this.buildRoomView(room, cid),
        });
      }
    }
  }

  private buildVermilionLobbyView(now = Date.now()): PvpVermilionLobbyState {
    const ctx = this.getScheduleContext(now);
    const registeredPlayers = Array.from(this.vermilionRegistered.values()).map((r) => ({
      clientId: r.clientId,
      name: r.name,
      elo: r.elo,
      pvpPoints: r.pvpPoints,
    }));

    return {
      phase: this.vermilionPhase,
      currentSlot: ctx.currentSlot,
      dailySchedule: ctx.dailySchedule,
      lobbyOpen: now >= ctx.currentSlot.lobbyOpensAt && this.vermilionPhase !== 'in_progress',
      registeredPlayers,
      round: this.vermilionRound,
      matches: [...this.vermilionMatches],
      lastOutcome: this.vermilionLastOutcome,
      lastWinnerName: this.vermilionLastWinnerName,
      serverNow: now,
    };
  }

  private buildLobbySnapshot(forClientId: string): PvpLobbySnapshot {
    const onlinePlayers = Array.from(this.clients.values()).map((c) => ({
      clientId: c.clientId,
      name: c.name,
      elo: c.elo,
      pvpPoints: c.pvpPoints,
      wins: c.wins,
      losses: c.losses,
      status: c.status,
      queueFormat: c.queueFormat,
      roomId: c.roomId,
    }));

    const activeRooms: PvpActiveRoomSummary[] = Array.from(this.rooms.values())
      .filter((r) => !r.isPrivate)
      .map((r) => ({
        roomId: r.roomId,
        format: r.format,
        ranked: r.ranked,
        isAi: r.isAiRoom,
        tournamentTitle: r.tournamentTitle,
        p1Name: r.p1.name,
        p2Name: r.p2.name,
        p1Elo: r.p1.elo,
        p2Elo: r.p2.elo,
        turn: r.turn,
        spectatorCount: r.spectators.size,
        finished: r.phase === 'finished',
      }));

    const leaderboard = Array.from(this.ladder.values())
      .sort((a, b) => b.elo - a.elo)
      .slice(0, 15);

    const incomingChallenges = Array.from(this.challenges.values()).filter(
      (ch) => ch.toId === forClientId
    );

    const playerTournaments: PvpPlayerTournament[] = Array.from(this.playerTournaments.values())
      .map(({ teamSnapshots: _ts, ...pub }) => pub)
      .slice(-12)
      .reverse();

    return {
      selfId: forClientId,
      onlinePlayers,
      activeRooms,
      leaderboard,
      incomingChallenges,
      playerTournaments,
      vermilionTournament: this.buildVermilionLobbyView(),
      announcements: [...this.announcements],
    };
  }

  private broadcastLobbyAll(): void {
    for (const cid of this.clients.keys()) {
      this.sendToClient(cid, {
        type: 'lobby:state',
        lobby: this.buildLobbySnapshot(cid),
      });
    }
  }

  private sendError(clientId: string, message: string): void {
    this.sendToClient(clientId, { type: 'error', message });
  }

  private sendToClient(clientId: string, payload: PvpServerMessage): void {
    const c = this.clients.get(clientId);
    if (!c || c.ws.readyState !== 1) return;
    try {
      c.ws.send(JSON.stringify(payload));
    } catch {
      // ignore closed socket race
    }
  }

  public getPublicLadder(): PvpLeaderboardEntry[] {
    return Array.from(this.ladder.values()).sort((a, b) => b.elo - a.elo).slice(0, 20);
  }
}

function ptsForSlot(slot: PvpVermilionScheduleSlot): number {
  return slot.rewardPvpPoints;
}
