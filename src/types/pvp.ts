import type { ElementType, Move, PokemonInstance, StatBlock, StatusCondition } from './game.ts';

export type PvpFormat = 'ou' | 'ubers' | 'uu' | 'ru' | 'nu' | 'lc' | 'doubles' | 'random';

export interface PvpPlayerSummary {
  clientId: string;
  name: string;
  elo: number;
  pvpPoints: number;
  wins: number;
  losses: number;
  status: 'lobby' | 'queue' | 'battle' | 'vermilion_lobby';
  queueFormat?: PvpFormat;
  /** ELO separado por formato (chave = formato). */
  ratings?: Record<string, number>;
  roomId?: string;
}

export interface PvpActiveRoomSummary {
  roomId: string;
  format: PvpFormat;
  ranked: boolean;
  isAi?: boolean;
  tournamentTitle?: string;
  p1Name: string;
  p2Name: string;
  p1Elo: number;
  p2Elo: number;
  turn: number;
  spectatorCount: number;
  finished: boolean;
}

export interface PvpLeaderboardEntry {
  name: string;
  elo: number;
  pvpPoints: number;
  wins: number;
  losses: number;
}

export interface PvpChallenge {
  challengeId: string;
  fromId: string;
  fromName: string;
  fromElo: number;
  toId: string;
  toName: string;
  format: PvpFormat;
  ranked: boolean;
  createdAt: number;
}

export interface PvpTournamentMatchView {
  matchId: string;
  round: number;
  p1Id: string;
  p1Name: string;
  p2Id?: string;
  p2Name?: string;
  winnerId?: string;
  winnerName?: string;
  roomId?: string;
}

export interface PvpPlayerTournament {
  id: string;
  title: string;
  hostId: string;
  hostName: string;
  format: PvpFormat;
  maxPlayers: 4 | 8;
  status: 'open' | 'running' | 'finished';
  participants: { clientId: string; name: string; elo: number; eliminated?: boolean }[];
  round: number;
  matches: PvpTournamentMatchView[];
  winnerName?: string;
  createdAt: number;
}

export interface PvpVermilionScheduleSlot {
  slotIndex: number;
  hour: number;
  format: PvpFormat;
  tierLabel: string;
  level: number;
  rewardPvpPoints: number;
  rewardElo: number;
  startsAt: number;
  lobbyOpensAt: number;
}

export interface PvpVermilionLobbyState {
  phase: 'waiting_window' | 'registration_open' | 'in_progress' | 'insufficient_players' | 'finished';
  currentSlot: PvpVermilionScheduleSlot;
  dailySchedule: PvpVermilionScheduleSlot[];
  lobbyOpen: boolean;
  registeredPlayers: { clientId: string; name: string; elo: number; pvpPoints: number }[];
  round: number;
  matches: PvpTournamentMatchView[];
  lastOutcome?: string;
  lastWinnerName?: string;
  serverNow: number;
}

export interface PvpGlobalAnnouncement {
  id: string;
  text: string;
  kind: 'vermilion_open' | 'vermilion_start' | 'vermilion_canceled' | 'vermilion_winner' | 'vermilion_reminder';
  createdAt: number;
}

export interface PvpLobbySnapshot {
  selfId: string;
  onlinePlayers: PvpPlayerSummary[];
  activeRooms: PvpActiveRoomSummary[];
  leaderboard: PvpLeaderboardEntry[];
  incomingChallenges: PvpChallenge[];
  playerTournaments: PvpPlayerTournament[];
  vermilionTournament: PvpVermilionLobbyState;
  announcements: PvpGlobalAnnouncement[];
}

export interface PvpStatStages {
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
  eva?: number;
  acc?: number;
}

export interface PvpPokemonView {
  uid: string;
  speciesId: number;
  name: string;
  level: number;
  types: [ElementType, ElementType?];
  hp: number;
  maxHp: number;
  shiny: boolean;
  sprite: string;
  status: StatusCondition;
  heldItem?: string;
  ability: string;
  atkStage: number;
  stages?: PvpStatStages;
  spe: number;
  moves?: Move[];
  revealedMoves?: string[];
  megaAvailable?: boolean;
  megaName?: string;
  megaTypes?: [ElementType, ElementType?];
  isMega?: boolean;
  formId?: number;
  formName?: string;
  choiceLockedMoveId?: string;
  confusedTurns?: number;
  perishTurns?: number;
  substituteHp?: number;
  protecting?: boolean;
  seededBySide?: 'p1' | 'p2';
  rampageMoveId?: string;
  rampageTurnsLeft?: number;
  chargingMoveId?: string;
  chargingMoveName?: string;
  chargingMoveIndex?: number;
  semiInvulnerable?: 'air' | 'ground' | 'water' | 'shadow' | null;
}

export interface PvpSideView {
  clientId: string;
  name: string;
  elo: number;
  activeIdx: number;
  active2Idx?: number;
  bringIdxs?: number[];
  needsSwitchSlots?: number[];
  isMega: boolean;
  megaUsed?: boolean;
  zUsed: boolean;
  stealthRock?: boolean;
  spikes?: number;
  toxicSpikes?: number;
  stickyWeb?: boolean;
  reflectTurns?: number;
  lightScreenTurns?: number;
  tailwindTurns?: number;
  safeguardTurns?: number;
  mistTurns?: number;
  readyAction: boolean;
  needsSwitch: boolean;
  switchReason?: 'faint' | 'pivot';
  connected: boolean;
  team: PvpPokemonView[];
}

export interface PvpBattleLogEntry {
  id: string;
  turn: number;
  text: string;
  kind: 'turn' | 'move' | 'damage' | 'effective' | 'status' | 'switch' | 'system';
}

export interface PvpChatMessage {
  id: string;
  sender: string;
  text: string;
  time: number;
}

export interface PvpTurnAnimationEvent {
  kind:
    | 'attack'
    | 'status'
    | 'heal'
    | 'buff'
    | 'hazard'
    | 'switch'
    | 'mega'
    | 'transform'
    | 'zmove'
    | 'faint'
    | 'miss'
    | 'protect';
  side: 'p1' | 'p2';
  targetSide?: 'p1' | 'p2';
  moveId?: string;
  moveName?: string;
  moveType?: ElementType;
  moveCategory?: 'physical' | 'special' | 'status';
  damage?: number;
  eff?: number;
  crit?: boolean;
  hpAfter?: number;
  maxHp?: number;
  activeIdxAfter?: number;
  pokemonName?: string;
  statusAfter?: StatusCondition;
  stagesAfter?: PvpStatStages;
  isMegaAfter?: boolean;
  formIdAfter?: number;
  formNameAfter?: string;
  typesAfter?: [ElementType, ElementType?];
  stealthRockTarget?: boolean;
  spikesLayersTarget?: number;
  toxicSpikesLayersTarget?: number;
  stickyWebTarget?: boolean;
  clearToxicSpikesOnly?: boolean;
  clearHazardSide?: 'p1' | 'p2' | 'both';
  weatherAfter?: 'none' | 'sun' | 'rain' | 'sand' | 'hail';
  terrainAfter?: 'none' | 'electric' | 'psychic' | 'grassy' | 'misty';
  label?: string;
}

export interface PvpRoomStateView {
  roomId: string;
  format: PvpFormat;
  ranked: boolean;
  isAi?: boolean;
  tournamentTitle?: string;
  pvpPointsAwarded?: number;
  phase: 'team_preview' | 'battle' | 'forced_switch' | 'finished';
  turn: number;
  turnDeadline: number;
  weather?: 'none' | 'sun' | 'rain' | 'sand' | 'hail';
  terrain?: 'none' | 'electric' | 'psychic' | 'grassy' | 'misty';
  mySide: 'p1' | 'p2' | 'spectator';
  p1: PvpSideView;
  p2: PvpSideView;
  logs: PvpBattleLogEntry[];
  chat: PvpChatMessage[];
  events: PvpTurnAnimationEvent[];
  winnerSide?: 'p1' | 'p2';
  winReason?: string;
  eloChange?: {
    p1Delta: number;
    p2Delta: number;
    p1NewElo: number;
    p2NewElo: number;
  };
  rematchRequested: {
    p1: boolean;
    p2: boolean;
  };
  spectatorCount: number;
}

export type PvpBattleAction =
  | { type: 'lead'; index: number; bring?: number[] }
  | { type: 'move'; moveIndex: number; mega?: boolean; zMove?: boolean; targetSlot?: number; slot?: number }
  | { type: 'switch'; index: number; slot?: number }
  | { type: 'forfeit' };

export type PvpClientMessage =
  | {
      type: 'auth:hello';
      name: string;
      idToken?: string;
      elo?: number;
      pvpPoints?: number;
      wins?: number;
      losses?: number;
    }
  | { type: 'queue:join'; format: PvpFormat; team: PokemonInstance[] }
  | { type: 'queue:leave' }
  | { type: 'ai:start'; format: PvpFormat; team: PokemonInstance[] }
  | { type: 'challenge:send'; toId: string; format: PvpFormat; ranked?: boolean; team: PokemonInstance[] }
  | { type: 'challenge:accept'; challengeId: string; team: PokemonInstance[] }
  | { type: 'challenge:decline'; challengeId: string }
  | { type: 'room:create_private'; format: PvpFormat; team: PokemonInstance[] }
  | { type: 'room:join_private'; code: string; team: PokemonInstance[] }
  | { type: 'room:spectate'; roomId: string }
  | { type: 'room:leave' }
  | { type: 'tour:create'; title: string; format: PvpFormat; maxPlayers: 4 | 8; team: PokemonInstance[] }
  | { type: 'tour:join'; tournamentId: string; team: PokemonInstance[] }
  | { type: 'tour:leave'; tournamentId: string }
  | { type: 'tour:start'; tournamentId: string }
  | { type: 'vermilion:enter_lobby'; team: PokemonInstance[] }
  | { type: 'vermilion:leave_lobby' }
  | { type: 'vermilion:update_team'; team: PokemonInstance[] }
  | { type: 'battle:action'; roomId: string; action: PvpBattleAction }
  | { type: 'battle:chat'; roomId: string; text: string }
  | { type: 'battle:rematch'; roomId: string; team: PokemonInstance[] }
  | { type: 'ping' };

export type PvpServerMessage =
  | { type: 'lobby:state'; lobby: PvpLobbySnapshot }
  | { type: 'room:created_private'; code: string; format: PvpFormat }
  | { type: 'room:state'; state: PvpRoomStateView }
  | { type: 'room:closed'; roomId: string; reason?: string }
  | { type: 'chat:announcement'; announcement: PvpGlobalAnnouncement }
  | { type: 'error'; message: string }
  | { type: 'pong' };

export type { StatBlock, PokemonInstance };
