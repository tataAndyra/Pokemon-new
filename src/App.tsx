import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  PokemonInstance,
  Item,
  MarketplaceListing,
  PokemonSpecies,
  TrainerCustomization,
  ActiveModal,
  BattleContext,
  MapNpc,
  MapSign,
  MapBuilding,
  WorldMapZone,
  SeasonalEvent,
  ActiveHordeOutbreak,
  SpriteMode,
  RegionId,
  ElementType,
} from './types/game';
import {
  CloudSaveData,
  cancelGlobalMarketListing,
  createGlobalMarketListing,
  loadCloudTrainerSave,
  logoutFirebase,
  markMarketPayoutClaimed,
  purchaseGlobalMarketListing,
  saveCloudTrainerSave,
  subscribeAuth,
  subscribeGlobalMarketListings,
  subscribeUnclaimedMarketPayouts,
  createTradeSession,
  clearStaleTradesBetween,
  declineOtherInvites,
  subscribeTradeSession,
  subscribeIncomingTrades,
  updateTradeSession,
  claimTradeCompletion,
  deleteTradeSession,
  devFindGiftTarget,
  devSendPokemonToUser,
  ensureDevRaltsListing,
  DEV_RALTS_LISTING_PRICE,
  type OnlinePresence,
  type TradeSession,
} from './services/firebase';
import {
  POKEMON_SPECIES,
  INITIAL_ITEMS,
  BADGES,
  SEASONAL_EVENTS_DATA,
} from './data/pokemonData';
import { WORLD_ZONES } from './data/worldMaps';
import {
  SEASONAL_EVENTS,
  getActiveSeasonalEvent,
  getNextSeasonalEvent,
  getSeasonalEventById,
  isSeasonalEventActive,
  daysUntilSeasonalEvent,
  seasonalEventDaysRemaining,
  countEventDexProgress,
  countEventSpecies,
  findLegendaryByAltar,
  readClaimedEventGifts,
  claimSeasonalEventGift,
  type SeasonalEventDef,
} from './data/seasonalEvents';
import { createBuildingInterior } from './data/interiors';
import { ALL_MOVES } from './data/moves';
import type { Move, StatBlock } from './types/game';
import { ALTERNATE_FORM_META, createPokemonInstance, createEggInstance, calculateStats, NATURE_LIST } from './data/typeChart';
import { applyAlternateForm } from './utils/progression';
import { derivedGender } from './utils/gender';
import { createFactoryTeam } from './data/factoryTeams';
import {
  REGION_STORY_CHAPTERS,
  REGIONAL_STARTER_OFFERS,
  RegionStoryChapter,
  RegionalStarterOffer,
} from './data/storyData';
import { POKEMON_RARITY_META } from './utils/rarity';
import { applyExpAndEvsToParty, resolvePendingEvolution, applyTradeEvolution, normalizeInstanceAbility } from './utils/progression';
import type { PendingEvolution, PendingMoveLearn } from './utils/progression';
import { rollHarvestBerries } from './utils/berries';
import { getActiveHordeOutbreaks } from './utils/hordeSchedule';
import { sound, MusicScene } from './utils/audio';
import {
  getOverworldFieldEffects,
  rollWildLevelWithAbility,
  rollWildHeldItem,
  rollPartyPickupDrops,
  rollWildPveDrops,
} from './utils/fieldAbilities';
import { TitleScreen } from './components/TitleScreen';
import { OverworldCanvas } from './components/OverworldCanvas';
import { PlayerTradeModal } from './components/PlayerTradeModal';
import { BattleScreen, BattleVictorySummary, BattleSnapshot } from './components/BattleScreen';
import { MapEditor, applyMapOverrides } from './components/MapEditor';

// Snapshot de batalha (PvE): sobrevive a refresh/queda — volta pra batalha onde parou.
const BATTLE_SNAP_KEY = 'pkm_battle_snapshot_v1';
function readBattleSnapshot(): BattleSnapshot | null {
  try {
    const raw = localStorage.getItem(BATTLE_SNAP_KEY);
    if (!raw) return null;
    const snap = JSON.parse(raw) as BattleSnapshot;
    if (snap.v !== 1 || !snap.battle || snap.battle.mode === 'pvp') return null;
    if (!Array.isArray(snap.enemies) || snap.enemies.every((e) => e.stats.hp <= 0)) return null;
    return snap;
  } catch {
    return null;
  }
}
function writeBattleSnapshot(snap: BattleSnapshot) {
  try {
    localStorage.setItem(BATTLE_SNAP_KEY, JSON.stringify(snap));
  } catch {
    /* quota/serialização: ignora */
  }
}
function clearBattleSnapshot() {
  try {
    localStorage.removeItem(BATTLE_SNAP_KEY);
  } catch {
    /* ignora */
  }
}
import { TeamPC } from './components/TeamPC';
import { BagInventory } from './components/BagInventory';
import { Pokedex } from './components/Pokedex';
import { PvPArena } from './components/PvPArena';
import { PokepasteModal } from './components/PokepasteModal';
import { TeamBuilderModal } from './components/TeamBuilderModal';
import { FactoryTeamsModal } from './components/FactoryTeamsModal';
import { VermilionTournamentsModal } from './components/VermilionTournamentsModal';
import { ShowdownPvPBattle } from './components/ShowdownPvPBattle';
import { usePvpSocket } from './utils/pvpSocket';
import { Marketplace } from './components/Marketplace';
import { Casino } from './components/Casino';
import { EventsModal } from './components/EventsModal';
import { TrainerProfile } from './components/TrainerProfile';
import { FlyMapModal } from './components/FlyMapModal';
import { HordeRadarModal } from './components/HordeRadarModal';
import { GlobalChat } from './components/GlobalChat';
import { sendRealtimePresence, startRealtime, stopRealtime, useRealtime } from './utils/realtime';
import { StoryCutsceneModal, RegionalStarterModal } from './components/StoryModals';
import { OptionsModal } from './components/OptionsModal';
import TrainerCustomizer from './components/TrainerCustomizer';
import { CraftingModal } from './components/CraftingModal';
import { MoveServicesModal } from './components/MoveServicesModal';
import { TravelModal } from './components/TravelModal';
import { DaycareFossilRelicModal } from './components/DaycareFossilRelicModal';
import type { TransportStop } from './data/travelRoutes';
import {
  CraftingRecipe,
  ORE_RESPAWN_MS,
  getBestPickaxe,
  getBestRod,
  getOreTierForNode,
} from './data/craftingRecipes';
import {
  GOLD_RUSH_DURATION_MS,
  SpecialOreKind,
  computeOverallTrainerLevel,
  getFishingCatchExp,
  getFishingHookExp,
  getFishingWinExp,
  getGoldRushStatus,
  getHuntingCatchExp,
  getHuntingEncounterExp,
  getHuntingRareBonus,
  getHuntingShinyBonus,
  getHuntingWinExp,
  grantSkillExp,
  isGoldRushActive,
  rollSpecialOreKind,
} from './utils/skills';
import { matchesHotkey, useGameSettings } from './utils/settings';
import { useUiLanguage } from './utils/i18n';
import {
  getEnvironmentOverride,
  setEnvironmentOverride,
  type DayPhase,
  type WeatherKind,
} from './utils/environment';
import { resolveHmFieldAccessWithLegacy } from './utils/hmField';
import { preloadAllBattleBackgrounds } from './utils/battleBackgrounds';

export default function App() {
  const uiLang = useUiLanguage();
  const [gameStarted, setGameStarted] = useState(false);
  // Edições de mapa do Editor DEV (localStorage) aplicadas uma vez no boot.
  const mapOverridesBootRef = useRef(false);
  if (!mapOverridesBootRef.current) {
    mapOverridesBootRef.current = true;
    applyMapOverrides();
  }
  const [customization, setCustomization] = useState<TrainerCustomization>({
    name: 'Red',
    skinColor: '#f5d0a9',
    hairColor: '#1e293b',
    jacketColor: '#dc2626',
    hatStyle: 'classic',
    pantsColor: '#1e3a8a',
    shoeColor: '#1e293b',
    hairStyle: 'spiky',
    hatColor: '#dc2626',
    backpackColor: '#b45309',
    eyeColor: '#0f172a',
  });

  const [currentZoneId, setCurrentZoneId] = useState('kanto_pallet');
  const [activeInteriorZone, setActiveInteriorZone] = useState<WorldMapZone | null>(null);
  // Checkpoint canônico: último Centro Pokémon usado. Derrota e Escape Rope voltam para cá.
  // Persiste em localStorage (NÃO toca no Firebase). 
  const [lastPokeCenter, setLastPokeCenter] = useState<{ zoneId: string; x: number; y: number }>(() => {
    try {
      const raw = window.localStorage.getItem('pkm_last_pokecenter_v1');
      if (raw) {
        const p = JSON.parse(raw);
        if (p && typeof p.zoneId === 'string' && typeof p.x === 'number' && typeof p.y === 'number') {
          return { zoneId: p.zoneId, x: p.x, y: p.y };
        }
      }
    } catch { /* ignore */ }
    return { zoneId: 'kanto_pallet', x: 5, y: 10 };
  });
  const lastPokeCenterRef = useRef(lastPokeCenter);
  lastPokeCenterRef.current = lastPokeCenter;
  const rememberPokeCenter = (cp: { zoneId: string; x: number; y: number }) => {
    lastPokeCenterRef.current = cp;
    setLastPokeCenter(cp);
    try { window.localStorage.setItem('pkm_last_pokecenter_v1', JSON.stringify(cp)); } catch { /* ignore */ }
  };
  // ===== Sistema ÚNICO de lendários-boss (história) =====
  // Todos os lendários de locais da história usam o mesmo sistema:
  // altar exige TODAS as insígnias + Pokémon Nv.100; boss Nv.100 não capturável,
  // 25k/250 gemas + drops aleatórios; contador de vitórias (localStorage local);
  // após 30 vitórias, 10% de chance de dropar ovo lendário (choca andando).
  // Lendários CAÇÁVEIS ficam para eventos sazonais futuros (ver docs/ROADMAP_LEGENDARIOS_EVENTOS.md).
  interface LegendaryBossConfig {
    npcId: string;
    speciesId: number;
    displayName: string;
    icon: string;
    title: string;
    winsStorageKey: string;
    eggSpeciesIds: number[];
    eggDisplayName: string;
    eggItemId: string;
  }
  const LEGENDARY_BOSS_CONFIGS: Record<string, LegendaryBossConfig> = {
    mewtwo_boss: {
      npcId: 'mewtwo_boss', speciesId: 150, displayName: 'Mewtwo', icon: '☠️',
      title: uiLang === 'en' ? '☠️ Mewtwo · Legendary Boss (Lv.100)' : '☠️ Mewtwo · Boss Lendário (Nv.100)', winsStorageKey: 'pkm_mewtwo_boss_wins_v1',
      eggSpeciesIds: [151, 150], eggDisplayName: uiLang === 'en' ? 'Legendary Egg' : 'Ovo Lendário', eggItemId: 'legendaryegg',
    },
    articuno_boss: {
      npcId: 'articuno_boss', speciesId: 144, displayName: 'Articuno', icon: '❄️',
      title: uiLang === 'en' ? '❄️ Articuno · Legendary Boss (Lv.100)' : '❄️ Articuno · Boss Lendário (Nv.100)', winsStorageKey: 'pkm_articuno_boss_wins_v1',
      eggSpeciesIds: [144], eggDisplayName: uiLang === 'en' ? 'Articuno Egg' : 'Ovo do Articuno', eggItemId: 'legendaryegg_articuno',
    },
    zapdos_boss: {
      npcId: 'zapdos_boss', speciesId: 145, displayName: 'Zapdos', icon: '⚡',
      title: uiLang === 'en' ? '⚡ Zapdos · Legendary Boss (Lv.100)' : '⚡ Zapdos · Boss Lendário (Nv.100)', winsStorageKey: 'pkm_zapdos_boss_wins_v1',
      eggSpeciesIds: [145], eggDisplayName: uiLang === 'en' ? 'Zapdos Egg' : 'Ovo do Zapdos', eggItemId: 'legendaryegg_zapdos',
    },
    moltres_boss: {
      npcId: 'moltres_boss', speciesId: 146, displayName: 'Moltres', icon: '🔥',
      title: uiLang === 'en' ? '🔥 Moltres · Legendary Boss (Lv.100)' : '🔥 Moltres · Boss Lendário (Nv.100)', winsStorageKey: 'pkm_moltres_boss_wins_v1',
      eggSpeciesIds: [146], eggDisplayName: uiLang === 'en' ? 'Moltres Egg' : 'Ovo do Moltres', eggItemId: 'legendaryegg_moltres',
    },
    celebi_boss: {
      npcId: 'celebi_boss', speciesId: 251, displayName: 'Celebi', icon: '🌿',
      title: uiLang === 'en' ? '🌿 Celebi · Legendary Boss (Lv.100)' : '🌿 Celebi · Boss Lendário (Nv.100)', winsStorageKey: 'pkm_celebi_boss_wins_v1',
      eggSpeciesIds: [251], eggDisplayName: uiLang === 'en' ? 'Celebi Egg' : 'Ovo do Celebi', eggItemId: 'legendaryegg_celebi',
    },
    suicune_boss: {
      npcId: 'suicune_boss', speciesId: 245, displayName: 'Suicune', icon: '💧',
      title: uiLang === 'en' ? '💧 Suicune · Legendary Boss (Lv.100)' : '💧 Suicune · Boss Lendário (Nv.100)', winsStorageKey: 'pkm_suicune_boss_wins_v1',
      eggSpeciesIds: [245], eggDisplayName: uiLang === 'en' ? 'Suicune Egg' : 'Ovo do Suicune', eggItemId: 'legendaryegg_suicune',
    },
    raikou_boss: {
      npcId: 'raikou_boss', speciesId: 243, displayName: 'Raikou', icon: '🌩️',
      title: uiLang === 'en' ? '🌩️ Raikou · Legendary Boss (Lv.100)' : '🌩️ Raikou · Boss Lendário (Nv.100)', winsStorageKey: 'pkm_raikou_boss_wins_v1',
      eggSpeciesIds: [243], eggDisplayName: uiLang === 'en' ? 'Raikou Egg' : 'Ovo do Raikou', eggItemId: 'legendaryegg_raikou',
    },
    entei_boss: {
      npcId: 'entei_boss', speciesId: 244, displayName: 'Entei', icon: '🔥',
      title: uiLang === 'en' ? '🔥 Entei · Legendary Boss (Lv.100)' : '🔥 Entei · Boss Lendário (Nv.100)', winsStorageKey: 'pkm_entei_boss_wins_v1',
      eggSpeciesIds: [244], eggDisplayName: uiLang === 'en' ? 'Entei Egg' : 'Ovo do Entei', eggItemId: 'legendaryegg_entei',
    },
    lugia_boss: {
      npcId: 'lugia_boss', speciesId: 249, displayName: 'Lugia', icon: '🌊',
      title: uiLang === 'en' ? '🌊 Lugia · Legendary Boss (Lv.100)' : '🌊 Lugia · Boss Lendário (Nv.100)', winsStorageKey: 'pkm_lugia_boss_wins_v1',
      eggSpeciesIds: [249], eggDisplayName: uiLang === 'en' ? 'Lugia Egg' : 'Ovo do Lugia', eggItemId: 'legendaryegg_lugia',
    },
    hooh_boss: {
      npcId: 'hooh_boss', speciesId: 250, displayName: 'Ho-Oh', icon: '🌈',
      title: uiLang === 'en' ? '🌈 Ho-Oh · Legendary Boss (Lv.100)' : '🌈 Ho-Oh · Boss Lendário (Nv.100)', winsStorageKey: 'pkm_hooh_boss_wins_v1',
      eggSpeciesIds: [250], eggDisplayName: uiLang === 'en' ? 'Ho-Oh Egg' : 'Ovo do Ho-Oh', eggItemId: 'legendaryegg_hooh',
    },
    groudon_boss: {
      npcId: 'groudon_boss', speciesId: 383, displayName: 'Groudon', icon: '🌋',
      title: uiLang === 'en' ? '🌋 Groudon · Legendary Boss (Lv.100)' : '🌋 Groudon · Boss Lendário (Nv.100)', winsStorageKey: 'pkm_groudon_boss_wins_v1',
      eggSpeciesIds: [383], eggDisplayName: uiLang === 'en' ? 'Groudon Egg' : 'Ovo do Groudon', eggItemId: 'legendaryegg_groudon',
    },
    kyogre_boss: {
      npcId: 'kyogre_boss', speciesId: 382, displayName: 'Kyogre', icon: '🌊',
      title: uiLang === 'en' ? '🌊 Kyogre · Legendary Boss (Lv.100)' : '🌊 Kyogre · Boss Lendário (Nv.100)', winsStorageKey: 'pkm_kyogre_boss_wins_v1',
      eggSpeciesIds: [382], eggDisplayName: uiLang === 'en' ? 'Kyogre Egg' : 'Ovo do Kyogre', eggItemId: 'legendaryegg_kyogre',
    },
    rayquaza_boss: {
      npcId: 'rayquaza_boss', speciesId: 384, displayName: 'Rayquaza', icon: '🐉',
      title: uiLang === 'en' ? '🐉 Rayquaza · Legendary Boss (Lv.100)' : '🐉 Rayquaza · Boss Lendário (Nv.100)', winsStorageKey: 'pkm_rayquaza_boss_wins_v1',
      eggSpeciesIds: [384], eggDisplayName: uiLang === 'en' ? 'Rayquaza Egg' : 'Ovo do Rayquaza', eggItemId: 'legendaryegg_rayquaza',
    },
    shaymin_boss: {
      npcId: 'shaymin_boss', speciesId: 492, displayName: 'Shaymin', icon: '🌸',
      title: uiLang === 'en' ? '🌸 Shaymin · Legendary Boss (Lv.100)' : '🌸 Shaymin · Boss Lendário (Nv.100)', winsStorageKey: 'pkm_shaymin_boss_wins_v1',
      eggSpeciesIds: [492], eggDisplayName: uiLang === 'en' ? 'Shaymin Egg' : 'Ovo do Shaymin', eggItemId: 'legendaryegg_shaymin',
    },
    regigigas_boss: {
      npcId: 'regigigas_boss', speciesId: 486, displayName: 'Regigigas', icon: '🏔️',
      title: uiLang === 'en' ? '🏔️ Regigigas · Legendary Boss (Lv.100)' : '🏔️ Regigigas · Boss Lendário (Nv.100)', winsStorageKey: 'pkm_regigigas_boss_wins_v1',
      eggSpeciesIds: [486], eggDisplayName: uiLang === 'en' ? 'Regigigas Egg' : 'Ovo do Regigigas', eggItemId: 'legendaryegg_regigigas',
    },
    dialga_boss: {
      npcId: 'dialga_boss', speciesId: 483, displayName: 'Dialga', icon: '⏳',
      title: uiLang === 'en' ? '⏳ Dialga · Legendary Boss (Lv.100)' : '⏳ Dialga · Boss Lendário (Nv.100)', winsStorageKey: 'pkm_dialga_boss_wins_v1',
      eggSpeciesIds: [483], eggDisplayName: uiLang === 'en' ? 'Dialga Egg' : 'Ovo do Dialga', eggItemId: 'legendaryegg_dialga',
    },
    virizion_boss: {
      npcId: 'virizion_boss', speciesId: 640, displayName: 'Virizion', icon: '🍃',
      title: uiLang === 'en' ? '🍃 Virizion · Legendary Boss (Lv.100)' : '🍃 Virizion · Boss Lendário (Nv.100)', winsStorageKey: 'pkm_virizion_boss_wins_v1',
      eggSpeciesIds: [640], eggDisplayName: uiLang === 'en' ? 'Virizion Egg' : 'Ovo do Virizion', eggItemId: 'legendaryegg_virizion',
    },
    thundurus_boss: {
      npcId: 'thundurus_boss', speciesId: 642, displayName: 'Thundurus', icon: '🌩️',
      title: uiLang === 'en' ? '🌩️ Thundurus · Legendary Boss (Lv.100)' : '🌩️ Thundurus · Boss Lendário (Nv.100)', winsStorageKey: 'pkm_thundurus_boss_wins_v1',
      eggSpeciesIds: [642], eggDisplayName: uiLang === 'en' ? 'Thundurus Egg' : 'Ovo do Thundurus', eggItemId: 'legendaryegg_thundurus',
    },
    zekrom_boss: {
      npcId: 'zekrom_boss', speciesId: 644, displayName: 'Zekrom', icon: '⚫',
      title: uiLang === 'en' ? '⚫ Zekrom · Legendary Boss (Lv.100)' : '⚫ Zekrom · Boss Lendário (Nv.100)', winsStorageKey: 'pkm_zekrom_boss_wins_v1',
      eggSpeciesIds: [644], eggDisplayName: uiLang === 'en' ? 'Zekrom Egg' : 'Ovo do Zekrom', eggItemId: 'legendaryegg_zekrom',
    },
    reshiram_boss: {
      npcId: 'reshiram_boss', speciesId: 643, displayName: 'Reshiram', icon: '⚪',
      title: uiLang === 'en' ? '⚪ Reshiram · Legendary Boss (Lv.100)' : '⚪ Reshiram · Boss Lendário (Nv.100)', winsStorageKey: 'pkm_reshiram_boss_wins_v1',
      eggSpeciesIds: [643], eggDisplayName: uiLang === 'en' ? 'Reshiram Egg' : 'Ovo do Reshiram', eggItemId: 'legendaryegg_reshiram',
    },
  };
  const getLegendaryBossWins = (cfg: LegendaryBossConfig): number => {
    try { return Math.max(0, parseInt(window.localStorage.getItem(cfg.winsStorageKey) || '0', 10) || 0); } catch { return 0; }
  };
  const setLegendaryBossWins = (cfg: LegendaryBossConfig, n: number) => {
    try { window.localStorage.setItem(cfg.winsStorageKey, String(Math.max(0, n))); } catch { /* ignore */ }
  };
  // Escada de cash selvagem por nível: Lv.1 = $120 ... Lv.100 = $380 (abate ou captura).
  const wildCashForLevel = (level: number): number => {
    const lv = Math.min(100, Math.max(1, level));
    return Math.round(120 + (lv - 1) * (260 / 99));
  };
  const [playerPos, setPlayerPos] = useState({ x: 15, y: 11 });
  const [mountMode, setMountMode] = useState<'walk' | 'bike' | 'surf'>('walk');
  const [pendingToolUse, setPendingToolUse] = useState<'rod' | 'pickaxe' | null>(null);
  const [badges, setBadges] = useState<string[]>([]);
  const [defeatedNpcs, setDefeatedNpcs] = useState<string[]>([]);
  const [pendingEvolution, setPendingEvolution] = useState<PendingEvolution | null>(null);
  const [pendingMoveLearn, setPendingMoveLearn] = useState<PendingMoveLearn | null>(null);
  const [pendingMoveLearnQueue, setPendingMoveLearnQueue] = useState<PendingMoveLearn[]>([]);
  const [minedNodes, setMinedNodes] = useState<string[]>([]);
  const [oreCooldowns, setOreCooldowns] = useState<Record<string, number>>({});
  const [specialOreNodes, setSpecialOreNodes] = useState<Record<string, SpecialOreKind>>({});
  const rolledOreKeysRef = useRef<Set<string>>(new Set());
  const [pickedBerries, setPickedBerries] = useState<string[]>([]);
  const [clearedTiles, setClearedTiles] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem('pkm_cleared_tiles_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.map(String);
      }
    } catch {
      // ignore localStorage errors
    }
    return [];
  });
  const [boulderPositions, setBoulderPositions] = useState<Record<string, { x: number; y: number }>>(() => {
    try {
      const raw = window.localStorage.getItem('pkm_boulders_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore localStorage errors
    }
    return {};
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('pkm_cleared_tiles_v1', JSON.stringify(clearedTiles.slice(0, 2000)));
    } catch {
      // ignore
    }
  }, [clearedTiles]);

  useEffect(() => {
    try {
      window.localStorage.setItem('pkm_boulders_v1', JSON.stringify(boulderPositions));
    } catch {
      // ignore
    }
  }, [boulderPositions]);
  const [caughtSpeciesIds, setCaughtSpeciesIds] = useState<number[]>([]);
  const [activeOutbreaks, setActiveOutbreaks] = useState<ActiveHordeOutbreak[]>(() => getActiveHordeOutbreaks());

  const [fishingLevel, setFishingLevel] = useState(1);
  const [fishingExp, setFishingExp] = useState(0);
  const [miningLevel, setMiningLevel] = useState(1);
  const [miningExp, setMiningExp] = useState(0);
  const [huntingLevel, setHuntingLevel] = useState(1);
  const [huntingExp, setHuntingExp] = useState(0);
  const [trainerLevel, setTrainerLevel] = useState(1);
  const [lastGoldRushClaim, setLastGoldRushClaim] = useState(0);
  const [claimedRegionStarters, setClaimedRegionStarters] = useState<RegionId[]>([]);
  const [storyIntroSeen, setStoryIntroSeen] = useState(false);
  const [visitedStoryRegions, setVisitedStoryRegions] = useState<RegionId[]>(['kanto']);
  const [activeStoryChapter, setActiveStoryChapter] = useState<RegionStoryChapter | null>(null);
  const [activeStarterOffer, setActiveStarterOffer] = useState<RegionalStarterOffer | null>(null);

  const [pokedollars, setPokedollars] = useState(5000);
  const [gems, setGems] = useState(50);
  const [casinoCoins, setCasinoCoins] = useState(300);
  const [pvpElo, setPvpElo] = useState(1200);
  const [pvpPoints, setPvpPoints] = useState<number>(() => {
    try {
      const n = Number(window.localStorage.getItem('pkm_pvp_points_v1'));
      return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
    } catch {
      return 0;
    }
  });
  const [pvpWins, setPvpWins] = useState(0);
  const [pvpLosses, setPvpLosses] = useState(0);
  const lastSeenServerPvpPointsRef = useRef<number | null>(null);

  const handleClaimGoldRush = () => {
    const now = Date.now();
    const status = getGoldRushStatus(lastGoldRushClaim, now);
    if (!status.canClaim) {
      addNotification(uiLang === 'en' ? '⏳ Gold Rush is still on cooldown (every 6h).' : '⏳ Gold Rush ainda está em recarga (a cada 6h).');
      return;
    }
    sound.playCatchSuccess();
    setPokedollars((p) => p + 3500);
    setGems((g) => g + 35);
    grantItem('starpiece', 1);
    setLastGoldRushClaim(now);

    // Re-roll active non-cooldown ore nodes in the current zone at boosted 1/100 Gold Rush rate!
    const zoneObj = activeInteriorZone || WORLD_ZONES[currentZoneId];
    if (zoneObj) {
      setSpecialOreNodes((prev) => {
        const next = { ...prev };
        for (let y = 0; y < zoneObj.height; y++) {
          for (let x = 0; x < zoneObj.width; x++) {
            if (zoneObj.tiles[y]?.[x] === 'ore') {
              const key = `${zoneObj.id}:${x},${y}`;
              rolledOreKeysRef.current.add(key);
              if ((oreCooldowns[key] || 0) <= now) {
                const rolled = rollSpecialOreKind(true, bestPickaxe.goldenChanceMultiplier);
                if (rolled) next[key] = rolled;
                else delete next[key];
              }
            }
          }
        }
        return next;
      });
    }

    addNotification(
      uiLang === 'en' ? '🪙 GOLD RUSH ACTIVE (20 min)! 1/100 chance of a Golden Stone or Diamond! +$3,500, +35 Gems and 1× Star Piece!' : '🪙 GOLD RUSH ATIVO (20 min)! Chance 1/100 de Pedra Dourada ou Diamante! +$3.500, +35 Gemas e 1× Star Piece!'
    );
  };

  const [party, setParty] = useState<PokemonInstance[]>([]);
  const [pvpTeam, setPvpTeam] = useState<PokemonInstance[]>(() => {
    try {
      const raw = window.localStorage.getItem('pkm_pvp_team_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore localStorage errors
    }
    return createFactoryTeam('ou_standard');
  });
  const [vermilionModalMode, setVermilionModalMode] = useState<'info' | 'arena'>('info');
  const [teamModalReturnTo, setTeamModalReturnTo] = useState<'pvp' | 'vermilion_tournaments'>('pvp');
  const partyRef = useRef<PokemonInstance[]>(party);
  partyRef.current = party;
  const [pcBox, setPcBox] = useState<PokemonInstance[]>([]);
  // Contagem de passos (como no original): cada tile andado conta 1, a pé ou de bicicleta.
  const [totalSteps, setTotalSteps] = useState(0);
  const LEGENDARY_EGG_STEPS = 2560;
  const addEggInstance = (speciesId: number, stepsTotal: number, displayName: string) => {
    const sp = POKEMON_SPECIES.find((s) => s.id === speciesId);
    if (!sp) return;
    const egg = createEggInstance(sp, stepsTotal, displayName);
    if (partyRef.current.length < 6) setParty([...partyRef.current, egg]);
    else setPcBox((b) => [...b, egg]);
  };
  // Repel (canônico): passos restantes sem encontros abaixo do nível do líder
  const [repelSteps, setRepelSteps] = useState<number>(() => {
    try { return Math.max(0, Number(localStorage.getItem('pkm_repel_steps_v1')) || 0); } catch { return 0; }
  });
  const repelStepsRef = useRef(repelSteps);
  useEffect(() => {
    repelStepsRef.current = repelSteps;
    try { localStorage.setItem('pkm_repel_steps_v1', String(repelSteps)); } catch { /* sem storage */ }
  }, [repelSteps]);
  const handleStepTaken = () => {
    setTotalSteps((s) => s + 1);
    if (repelStepsRef.current > 0) {
      const nextRepel = repelStepsRef.current - 1;
      repelStepsRef.current = nextRepel;
      setRepelSteps(nextRepel);
      if (nextRepel === 0) addNotification(uiLang === 'en' ? '🛡️ The Repel effect wore off!' : '🛡️ O efeito do Repel acabou!');
    }
    const currentParty = partyRef.current;
    if (!currentParty.some((p) => p.isEgg)) return;
    const flameBodyActive = currentParty.some(
      (p) => !p.isEgg && p.stats.hp > 0 && (p.ability === 'Flame Body' || p.ability === 'Magma Armor')
    );
    const inc = flameBodyActive ? 2 : 1;
    const hatched: PokemonInstance[] = [];
    const nextParty = currentParty.map((p) => {
      if (!p.isEgg) return p;
      const remaining = Math.max(0, (p.eggStepsRemaining ?? 0) - inc);
      if (remaining > 0) return { ...p, eggStepsRemaining: remaining };
      const sp = POKEMON_SPECIES.find((s) => s.id === (p.eggHatchSpeciesId ?? p.speciesId));
      if (!sp) return p;
      // Chance de shiny também no choco (0.4% = mesma base dos selvagens).
      const baby = createPokemonInstance(sp, 5, { ot: uiLang === 'en' ? 'Egg' : 'Ovo', shiny: Math.random() < 0.004 });
      hatched.push(baby);
      return baby;
    });
    setParty(nextParty);
    for (const baby of hatched) {
      sound.playShiny();
      setCaughtSpeciesIds((prev) => (prev.includes(baby.speciesId) ? prev : [...prev, baby.speciesId]));
      addNotification(uiLang === 'en' ? `🥚 The egg hatched! ✨ ${baby.name} Lv.5 was born and joined the team!` : `🥚 O ovo chocou! ✨ ${baby.name} Nv.5 nasceu e entrou para a equipe!`);
    }
  };
  const [inventory, setInventory] = useState<Item[]>(INITIAL_ITEMS);
  const [events, setEvents] = useState<SeasonalEvent[]>(SEASONAL_EVENTS_DATA);
  const [claimedEventGifts, setClaimedEventGifts] = useState<string[]>(() => readClaimedEventGifts());
  const handleClaimEventGift = (ev: SeasonalEventDef) => {
    if (!claimSeasonalEventGift(ev.id)) {
      addNotification(uiLang === 'en' ? '🎁 You already claimed this event gift!' : '🎁 Você já resgatou o presente deste evento!');
      return;
    }
    ev.gift.forEach((g) => grantItem(g.itemId, g.count));
    setClaimedEventGifts(readClaimedEventGifts());
    sound.playBadge();
    addNotification(uiLang === 'en' ? `🎁 ${ev.giftLabel} claimed: ${ev.gift.map((g) => {
      const it = INITIAL_ITEMS.find((i) => i.id === g.itemId);
      return `${it?.icon || ''} ${it?.name || g.itemId} ×${g.count}`;
    }).join(', ')}!` : `🎁 ${ev.giftLabel} resgatado: ${ev.gift.map((g) => {
      const it = INITIAL_ITEMS.find((i) => i.id === g.itemId);
      return `${it?.icon || ''} ${it?.name || g.itemId} ×${g.count}`;
    }).join(', ')}!`);
  };
  const handleTravelToEvent = (ev: SeasonalEventDef) => {
    if (!ev.hubZoneId || !WORLD_ZONES[ev.hubZoneId]) return;
    setActiveModal(null);
    setActiveInteriorZone(null);
    setMountMode('walk');
    setCurrentZoneId(ev.hubZoneId);
    setPlayerPos(ev.hubSpawn || { x: 15, y: 11 });
    sound.playHeal();
    addNotification(uiLang === 'en' ? `${ev.icon} You arrived at ${WORLD_ZONES[ev.hubZoneId].name}!` : `${ev.icon} Você chegou à ${WORLD_ZONES[ev.hubZoneId].name}!`);
  };

  // Mercado P2P: SÓ o que os players anunciam. Nenhum anúncio semeado/NPC, nada dado de graça. Preço livre. Shiny NÃO entra.
  const [listings, setListings] = useState<MarketplaceListing[]>([]);

  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [activeBattle, setActiveBattle] = useState<BattleContext | null>(null);
  const [pendingBattleSnap] = useState<BattleSnapshot | null>(() => readBattleSnapshot());
  const [restoreSnap, setRestoreSnap] = useState<BattleSnapshot | null>(null);
  // Refresh/queda no meio da batalha: restaura a batalha de onde parou (PvE).
  useEffect(() => {
    if (!gameStarted || !pendingBattleSnap || activeBattle || restoreSnap) return;
    const snap = pendingBattleSnap;
    if (snap.owner && customization.name && snap.owner !== customization.name) return;
    if (snap.participated.length > 0 && !party.some((p) => p.uid === snap.participated[0])) return;
    if (snap.activeIdx >= party.length) return;
    setActiveBattle({ ...snap.battle, enemies: snap.enemies });
    setRestoreSnap(snap);
    addNotification(uiLang === 'en' ? '🔁 Battle restored from where you left off!' : '🔁 Batalha restaurada de onde você parou!');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameStarted, pendingBattleSnap, customization.name, party.length]);
  const [dialogue, setDialogue] = useState<{
    speaker: string;
    lines: string[];
    index: number;
    onComplete?: () => void;
  } | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(() => sound.enabled);
  const settings = useGameSettings();
  const spriteMode: SpriteMode = settings.spriteMode;
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cloudSave, setCloudSave] = useState<CloudSaveData | null>(null);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudSaving, setCloudSaving] = useState(false);
  const quotaNotifiedRef = useRef(false);
  const [offlineGuest, setOfflineGuest] = useState(false);
  const [localCheckpoint, setLocalCheckpoint] = useState<CloudSaveData | null>(() => {
    try {
      const raw = window.localStorage.getItem('pkm_local_checkpoint_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as CloudSaveData;
        if (parsed && typeof parsed.trainerName === 'string' && parsed.currentZoneId) {
          return parsed;
        }
      }
    } catch {
      // ignore localStorage errors
    }
    return null;
  });
  const [toast, setToast] = useState<string | null>(null);
  const processedPvpRoomsRef = useRef<Set<string>>(new Set());
  const notifiedChallengesRef = useRef<Set<string>>(new Set());

  const [cloudListings, setCloudListings] = useState<MarketplaceListing[]>([]);
  const claimedPayoutIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    preloadAllBattleBackgrounds();
  }, []);

  useEffect(() => {
    const unsub = subscribeAuth(async (user) => {
      setFirebaseUser(user);
      setAuthLoading(false);
      if (user) {
        setCloudLoading(true);
        try {
          const loaded = await loadCloudTrainerSave(user.uid);
          setCloudSave(loaded);
        } catch (err) {
          console.error('Erro ao carregar save da nuvem:', err);
          setCloudSave(null);
        } finally {
          setCloudLoading(false);
        }
      } else {
        setCloudSave(null);
        setCloudLoading(false);
        setCloudListings([]);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!firebaseUser) return;
    const unsubListings = subscribeGlobalMarketListings((globalList) => {
      setCloudListings(globalList);
    });
    const unsubPayouts = subscribeUnclaimedMarketPayouts(firebaseUser.uid, async (payouts) => {
      for (const payout of payouts) {
        if (claimedPayoutIdsRef.current.has(payout.id)) continue;
        claimedPayoutIdsRef.current.add(payout.id);
        try {
          await markMarketPayoutClaimed(payout.id);
          if (payout.currency === 'gems') {
            setGems((g) => g + payout.amount);
          } else {
            setPokedollars((p) => p + payout.amount);
          }
          sound.playCatchSuccess();
          addNotification(
            uiLang === 'en' ? `Sale completed on the Marketplace! ${payout.buyerName} bought ${payout.summary} (+${
              payout.currency === 'gems'
                ? `${payout.amount} Gems`
                : `$${payout.amount.toLocaleString()}`
            }).` : `Venda concluída no Marketplace! ${payout.buyerName} comprou ${payout.summary} (+${
              payout.currency === 'gems'
                ? `${payout.amount} Gemas`
                : `$${payout.amount.toLocaleString()}`
            }).`
          );
        } catch (err) {
          claimedPayoutIdsRef.current.delete(payout.id);
          console.error('Erro ao resgatar payout do Marketplace:', err);
        }
      }
    });
    return () => {
      unsubListings();
      unsubPayouts();
    };
  }, [firebaseUser]);

  const pvpSocket = usePvpSocket(gameStarted, {
    name: customization.name,
    elo: pvpElo,
    pvpPoints,
    wins: pvpWins,
    losses: pvpLosses,
  });

  useEffect(() => {
    let targetScene: MusicScene = 'title';

    if (!gameStarted) {
      targetScene = 'title';
    } else if (pvpSocket.room) {
      targetScene = 'boss';
    } else if (activeBattle) {
      targetScene =
        activeBattle.mode === 'boss' ||
        activeBattle.mode === 'gym' ||
        activeBattle.mode === 'pvp'
          ? 'boss'
          : 'battle';
    } else if (activeInteriorZone) {
      const id = activeInteriorZone.id.toLowerCase();
      if (id.includes('gym') || id.includes('league')) targetScene = 'mystic';
      else if (id.includes('casino') || id.includes('mart')) targetScene = 'city';
      else targetScene = 'pallet';
    } else {
      const zone = WORLD_ZONES[currentZoneId];
      if (zone) {
        const id = zone.id.toLowerCase();
        const name = zone.name.toLowerCase();
        const text = `${id} ${name}`;
        if (
          /(mt_|tunnel|cave|cavern|tower|victory|league|ruin|coronet|spear|snow|ice|glacier|cinnabar_mansion|power_plant|distortion|pillar|chimney|iron_island|chargestone|dragonspiral|poni|lanakila|silver)/.test(text) ||
          zone.palette.ambient === 'snow'
        ) {
          targetScene = 'mystic';
        } else if (/(forest|woods|ilex|petalburg_woods|eterna_forest|pinwheel|santalune|jungle)/.test(text)) {
          targetScene = 'forest';
        } else if (
          /(pallet|new_bark|newbark|route29|route101|littleroot|twinleaf|route209|nuvema|vaniville|iki)/.test(id)
        ) {
          targetScene = 'pallet';
        } else if (
          /(town|city|viridian$|pewter|cerulean$|vermilion|celadon|saffron|fuchsia|cinnabar$|violet|goldenrod|ecruteak|olivine|cianwood|mahogany|blackthorn|slateport|mauville|fallarbor|lavaridge|fortree|lilycove|mossdeep|sootopolis|jubilife|oreburgh|eterna$|hearthome|solaceon|veilstone|pastoria|canalave|snowpoint|sunyshore|castelia|nimbasa|driftveil|mistralton|opelucid|lumiose|laverre|anistar|snowbelle|hauoli|heahea|konikoni|aether|malie|seafolk)/.test(id) ||
          zone.buildings.some((b) => b.kind === 'pokecenter' || b.kind === 'gym' || b.kind === 'casino')
        ) {
          targetScene = 'city';
        } else if (
          /(ocean|sea|water|cape|island|sevii|beach|bay|surf|cinnabar|pacificlog|alola|shalour|brooklet|melemele|ulaula)/.test(text)
        ) {
          targetScene = 'ocean';
        } else {
          targetScene = 'nature';
        }
      } else {
        targetScene = 'nature';
      }
    }

    sound.setScene(targetScene);
  }, [gameStarted, pvpSocket.room, activeBattle, activeInteriorZone, currentZoneId]);

  useEffect(() => {
    return sound.subscribe(() => setSoundEnabled(sound.enabled));
  }, []);

  const addNotification = (msg: string) => {
    setToast(msg);
  };

  const updatePvpTeam = useCallback(
    (nextTeam: PokemonInstance[]) => {
      setPvpTeam(nextTeam);
      try {
        window.localStorage.setItem('pkm_pvp_team_v1', JSON.stringify(nextTeam));
      } catch {
        // ignore storage quota errors
      }
      if (
        pvpSocket.lobby?.selfId &&
        pvpSocket.lobby.vermilionTournament?.registeredPlayers.some(
          (p) => p.clientId === pvpSocket.lobby?.selfId
        )
      ) {
        pvpSocket.updateVermilionTeam(nextTeam);
      }
    },
    [pvpSocket]
  );

  useEffect(() => {
    try {
      window.localStorage.setItem('pkm_pvp_points_v1', String(pvpPoints));
    } catch {
      // ignore storage quota errors
    }
  }, [pvpPoints]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(t);
  }, [toast]);

  // Refresh 3-hour Horde Outbreak schedule cleanly every 30s
  useEffect(() => {
    const iv = window.setInterval(() => {
      setActiveOutbreaks(getActiveHordeOutbreaks(Date.now()));
    }, 30000);
    return () => clearInterval(iv);
  }, []);

  // Close PvP / Vermilion modals automatically when a live PvP room starts
  useEffect(() => {
    if (pvpSocket.room && (activeModal === 'pvp' || activeModal === 'vermilion_tournaments')) {
      setActiveModal(null);
    }
  }, [pvpSocket.room, activeModal]);

  // Sync PvP Points awarded by Vermilion official tournaments from the authoritative server (delta-safe when spending in PvE tutors)
  useEffect(() => {
    const selfId = pvpSocket.lobby?.selfId;
    if (!selfId) return;
    const selfOnline = pvpSocket.lobby?.onlinePlayers.find((p) => p.clientId === selfId);
    if (!selfOnline) return;
    const prevServer = lastSeenServerPvpPointsRef.current;
    lastSeenServerPvpPointsRef.current = selfOnline.pvpPoints;
    if (prevServer === null) {
      if (selfOnline.pvpPoints > pvpPoints) {
        setPvpPoints(selfOnline.pvpPoints);
      }
    } else if (selfOnline.pvpPoints > prevServer) {
      setPvpPoints((cur) => cur + (selfOnline.pvpPoints - prevServer));
    }
  }, [pvpSocket.lobby, pvpPoints]);

  // Vermilion tournament announcements stay exclusively inside GlobalChat (no screen toast spam).

  // Notify player if challenged while exploring the world
  useEffect(() => {
    const incoming = pvpSocket.lobby?.incomingChallenges || [];
    for (const ch of incoming) {
      if (!notifiedChallengesRef.current.has(ch.challengeId)) {
        notifiedChallengesRef.current.add(ch.challengeId);
        if (activeModal !== 'pvp' && !pvpSocket.room) {
          addNotification(uiLang === 'en' ? `⚔️ ${ch.fromName} challenged you to a PvP battle! Open the PvP Arena to accept.` : `⚔️ ${ch.fromName} desafiou você para PvP! Abra Arena PvP para aceitar.`);
        }
      }
    }
  }, [pvpSocket.lobby?.incomingChallenges, activeModal, pvpSocket.room]);

  // Sync ELO, W/L, and PvP feedback once when a live PvP match ends (isolated from PvE progression)
  useEffect(() => {
    const room = pvpSocket.room;
    if (!room || room.phase !== 'finished' || room.mySide === 'spectator') return;
    if (processedPvpRoomsRef.current.has(room.roomId)) return;
    processedPvpRoomsRef.current.add(room.roomId);

    const won = room.winnerSide === room.mySide;
    if (room.isAi) {
      addNotification(
        won
          ? uiLang === 'en' ? '🤖 Victory over the Master PvP AI!' : '🤖 Vitória sobre a I.A. Master PvP!'
          : uiLang === 'en' ? '🤖 The Master PvP AI won this competitive practice match.' : '🤖 A I.A. Master PvP venceu este treino competitivo.'
      );
      return;
    }

    if (!room.ranked) {
      addNotification(
        won
          ? uiLang === 'en' ? '🤝 Victory in the Casual PvP match! (No ELO change)' : '🤝 Vitória na partida Casual PvP! (Sem alteração de ELO)'
          : uiLang === 'en' ? '🤝 Casual PvP match ended.' : '🤝 Partida Casual PvP encerrada.'
      );
      return;
    }

    if (room.eloChange) {
      const nextElo = room.mySide === 'p1' ? room.eloChange.p1NewElo : room.eloChange.p2NewElo;
      setPvpElo(nextElo);
    }
    if (won) {
      setPvpWins((w) => w + 1);
      addNotification(uiLang === 'en' ? '⚔️ Ranked PvP Victory! ELO ranking updated.' : '⚔️ Vitória Ranqueada PvP! Ranking ELO atualizado.');
    } else {
      setPvpLosses((l) => l + 1);
    }
  }, [pvpSocket.room]);

  useEffect(() => {
    if (!gameStarted || activeBattle || !activeModal || activeModal === 'options') return;
    const onModalKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const k = e.key.toLowerCase();
      if (
        k === 'escape' ||
        (activeModal === 'bag' && matchesHotkey(e.key, settings.overworldHotkeys.bag)) ||
        (activeModal === 'fly_map' && matchesHotkey(e.key, settings.overworldHotkeys.map)) ||
        (activeModal === 'pc' && matchesHotkey(e.key, settings.overworldHotkeys.pc))
      ) {
        e.preventDefault();
        sound.playClick();
        setActiveModal(null);
      }
    };
    window.addEventListener('keydown', onModalKey);
    return () => window.removeEventListener('keydown', onModalKey);
  }, [gameStarted, activeBattle, activeModal, settings.overworldHotkeys]);

  const hasItem = (id: string) => (inventory.find((i) => i.id === id)?.count || 0) > 0;
  const bestPickaxe = getBestPickaxe(inventory);
  const bestRod = getBestRod(inventory);
  const maxPokemonLevel = Math.max(
    0,
    ...party.map((p) => p.level),
    ...pcBox.map((p) => p.level)
  );

  // Initialize 1/500 (or 1/100 during Gold Rush) Gold/Diamond ore rolls when entering zones
  useEffect(() => {
    const zoneObj = activeInteriorZone || WORLD_ZONES[currentZoneId];
    if (!zoneObj) return;
    const goldRushOn = isGoldRushActive(lastGoldRushClaim);
    setSpecialOreNodes((prev) => {
      let changed = false;
      const next = { ...prev };
      for (let y = 0; y < zoneObj.height; y++) {
        for (let x = 0; x < zoneObj.width; x++) {
          if (zoneObj.tiles[y]?.[x] === 'ore') {
            const key = `${zoneObj.id}:${x},${y}`;
            if (!rolledOreKeysRef.current.has(key)) {
              rolledOreKeysRef.current.add(key);
              const rolled = rollSpecialOreKind(goldRushOn, bestPickaxe.goldenChanceMultiplier);
              if (rolled) {
                next[key] = rolled;
                changed = true;
              }
            }
          }
        }
      }
      return changed ? next : prev;
    });
  }, [currentZoneId, activeInteriorZone, bestPickaxe.goldenChanceMultiplier, lastGoldRushClaim]);

  // 1-minute ore node regeneration ticker + Gold/Diamond respawn roll (1/500 normal · 1/100 Gold Rush)
  useEffect(() => {
    const keys = Object.keys(oreCooldowns);
    if (keys.length === 0) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      const readyKeys: string[] = [];
      setOreCooldowns((prev) => {
        let changed = false;
        const next: Record<string, number> = {};
        for (const [k, exp] of Object.entries(prev)) {
          if (exp > now) {
            next[k] = exp;
          } else {
            readyKeys.push(k);
            changed = true;
          }
        }
        return changed ? next : prev;
      });
      if (readyKeys.length > 0) {
        const goldRushOn = isGoldRushActive(lastGoldRushClaim, now);
        setSpecialOreNodes((prev) => {
          const next = { ...prev };
          for (const k of readyKeys) {
            rolledOreKeysRef.current.add(k);
            const rolled = rollSpecialOreKind(goldRushOn, bestPickaxe.goldenChanceMultiplier);
            if (rolled) next[k] = rolled;
            else delete next[k];
          }
          return next;
        });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [oreCooldowns, bestPickaxe.goldenChanceMultiplier, lastGoldRushClaim]);

  const grantItem = (itemId: string, qty: number) => {
    setInventory((prev) =>
      prev.map((it) => (it.id === itemId ? { ...it, count: it.count + qty } : it))
    );
  };

  const consumeItem = (itemId: string, qty = 1) => {
    setInventory((prev) =>
      prev.map((it) => (it.id === itemId ? { ...it, count: Math.max(0, it.count - Math.max(1, qty)) } : it))
    );
  };

  const handleCraftRecipe = (recipe: CraftingRecipe) => {
    const cost = recipe.pokedollarsCost ?? 0;
    if (pokedollars < cost) {
      addNotification(uiLang === 'en' ? 'Not enough PokéDollars to forge this item!' : 'PokéDollars insuficientes para forjar este item!');
      return;
    }
    const missing = recipe.ingredients.find((ing) => (inventory.find((i) => i.id === ing.itemId)?.count || 0) < ing.qty);
    if (missing) {
      addNotification(uiLang === 'en' ? `Missing materials: ${missing.label}!` : `Faltam materiais: ${missing.label}!`);
      return;
    }
    sound.playBadge();
    if (cost > 0) setPokedollars((p) => p - cost);
    setInventory((prev) =>
      prev.map((it) => {
        let count = it.count;
        const ing = recipe.ingredients.find((i) => i.itemId === it.id);
        if (ing) count = Math.max(0, count - ing.qty);
        if (it.id === recipe.resultItemId) count += recipe.resultQty;
        return { ...it, count };
      })
    );
    addNotification(uiLang === 'en' ? `⚒️ Forged successfully: ${recipe.resultQty > 1 ? `${recipe.resultQty}× ` : ''}${recipe.resultName}!` : `⚒️ Forjou com sucesso: ${recipe.resultQty > 1 ? `${recipe.resultQty}× ` : ''}${recipe.resultName}!`);
  };

  const healAllParty = () => {
    sound.playHeal();
    setParty((prev) =>
      prev.map((p) => ({
        ...p,
        status: 'none',
        stats: { ...p.stats, hp: p.stats.maxHp },
        moves: p.moves.map((m) => ({ ...m, pp: m.maxPp })),
      }))
    );
  };

  // ===== DEV MODE (acesso total p/ teste): insígnias, teleporte, recursos =====
  const [showDevPanel, setShowDevPanel] = useState(false);
  const [devTargetZone, setDevTargetZone] = useState('');
  const [envPhase, setEnvPhase] = useState<DayPhase | 'auto'>(() => getEnvironmentOverride().phase ?? 'auto');
  const [envWeather, setEnvWeather] = useState<WeatherKind | 'auto'>(() => getEnvironmentOverride().weather);
  const [showMapEditor, setShowMapEditor] = useState(false);
  // DEV: aparência editável a qualquer momento + adicionar qualquer Pokémon
  const [showDevCustomizer, setShowDevCustomizer] = useState(false);
  const [devSpeciesQuery, setDevSpeciesQuery] = useState('');
  const [devSpeciesPick, setDevSpeciesPick] = useState<number | ''>('');
  const [devMonLevel, setDevMonLevel] = useState(100);
  const [devMonShiny, setDevMonShiny] = useState(false);
  const [devMonToPc, setDevMonToPc] = useState(false);
  // DEV: presente — enviar qualquer Pokémon para QUALQUER jogador, pelo nick.
  const [devGiftNick, setDevGiftNick] = useState('');
  const [devGiftNature, setDevGiftNature] = useState('');
  const [devGiftHa, setDevGiftHa] = useState(false);
  const [devGiftBusy, setDevGiftBusy] = useState(false);
  // DEV só aparece pro dono (e-mail da conta Firebase) e em localhost de teste.
  const DEV_OWNER_EMAILS = ['frostreficul@gmail.com'];
  const isDevOwner = Boolean(
    (firebaseUser && !offlineGuest && DEV_OWNER_EMAILS.includes((firebaseUser.email || '').toLowerCase())) ||
    (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'))
  );
  // Nome público: o dono aparece como DEV no chat/PvP/mercado (nunca o nome real).
  const publicTrainerName = isDevOwner ? 'DEV' : customization.name;

  // Presença online no mapa: publica posição e vê outros jogadores na mesma
  // zona — via servidor próprio /ws/realtime (SEM cota do Firestore; antes o
  // heartbeat queimava a cota diária e derrubava chat/save/troca junto).
  const realtime = useRealtime();
  const [showSocialPanel, setShowSocialPanel] = useState(false);
  const effectiveZoneId = activeInteriorZone?.id || currentZoneId;
  const effectiveRegion = (activeInteriorZone || WORLD_ZONES[currentZoneId])?.region || 'kanto';
  // Lista dos OUTROS (o snapshot do servidor inclui a minha presença).
  const allPresences = useMemo(
    () => realtime.presences.filter((p) => p.uid !== firebaseUser?.uid),
    [realtime.presences, firebaseUser?.uid]
  );
  const zonePresences = useMemo(
    () => allPresences.filter((p) => p.zoneId === effectiveZoneId),
    [allPresences, effectiveZoneId]
  );

  // Conexão: ligada enquanto logado e jogando; derrubada no logout (aí o
  // servidor remove minha presença sozinho — sem escrita manual).
  useEffect(() => {
    if (!firebaseUser || offlineGuest || !gameStarted) {
      stopRealtime();
      return;
    }
    startRealtime(publicTrainerName);
  }, [firebaseUser, offlineGuest, gameStarted, publicTrainerName]);

  // Visual do treinador que viaja na presença: o outro canvas desenha o
  // sprite IGUAL ao seu personagem (sem isso todo mundo vira o mesmo NPC).
  const presenceStyle = useMemo(() => {
    const c = customization;
    return {
      skin: c.skinColor,
      hair: c.hairColor,
      jacket: c.jacketColor,
      pants: c.pantsColor || '#1e293b',
      shoes: c.shoeColor || '#1e293b',
      eyeColor: c.eyeColor || '#0f172a',
      hairStyle: c.hairStyle || 'spiky',
      jacketStyle: c.jacketStyle || 'sport',
      faceAccessory: c.faceAccessory || 'none',
      hairDecor: c.hairDecor || 'none',
      hatStyle: c.hatStyle || 'none',
      hatColor: c.hatColor || c.jacketColor,
    } satisfies Record<string, string>;
  }, [customization]);

  const publishPresence = useCallback(() => {
    if (!firebaseUser || offlineGuest || !gameStarted) return;
    sendRealtimePresence(playerPos.x, playerPos.y, effectiveZoneId, effectiveRegion, presenceStyle);
  }, [firebaseUser, offlineGuest, gameStarted, playerPos.x, playerPos.y, effectiveZoneId, effectiveRegion, presenceStyle]);

  // Heartbeat de 15s + publicação ao focar/visibilidade; ao andar, o próprio
  // throttle "trailing" do cliente já publica (máx. 2×/s, última posição).
  useEffect(() => {
    if (!firebaseUser || offlineGuest || !gameStarted) return;
    publishPresence();
    const t = window.setInterval(publishPresence, 15000);
    const onVis = () => {
      if (!document.hidden) publishPresence();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', publishPresence);
    return () => {
      window.clearInterval(t);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', publishPresence);
    };
  }, [firebaseUser, offlineGuest, gameStarted, publishPresence]);

  // Troca entre jogadores: os dois no mesmo interior de PokéCenter
  const isPokecenterZoneId = (zoneId: string) => /center/i.test(zoneId);
  const presenceLocLabel = (zoneId: string) => {
    const z = WORLD_ZONES[zoneId];
    if (z) return z.name;
    if (zoneId.startsWith('int:')) {
      const parent = zoneId.split(':')[1];
      return `${WORLD_ZONES[parent]?.name || parent} (interior)`;
    }
    return zoneId;
  };
  const [activeTradeId, setActiveTradeId] = useState<string | null>(null);
  const activeTradeIdRef = useRef<string | null>(null);
  const [tradeSession, setTradeSession] = useState<TradeSession | null>(null);
  const [incomingTrade, setIncomingTrade] = useState<TradeSession | null>(null);
  const appliedTradesRef = useRef<Set<string>>(new Set());
  const processingTradesRef = useRef<Set<string>>(new Set());
  const claimFailedNotifiedRef = useRef<Set<string>>(new Set());
  const openTradeSession = (id: string) => {
    activeTradeIdRef.current = id;
    setActiveTradeId(id);
    setIncomingTrade(null);
  };
  const closeTradeSession = () => {
    activeTradeIdRef.current = null;
    setActiveTradeId(null);
    setTradeSession(null);
  };
  const creatingTradeRef = useRef(false);
  const startTradeWith = async (op: OnlinePresence) => {
    if (!firebaseUser || offlineGuest || creatingTradeRef.current) return;
    if (!isPokecenterZoneId(effectiveZoneId) || op.zoneId !== effectiveZoneId) {
      addNotification(uiLang === 'en' ? '🤝 Both players need to be at the same PokéCenter to trade.' : '🤝 Os dois precisam estar no mesmo PokéCenter para trocar.');
      return;
    }
    creatingTradeRef.current = true;
    sound.playClick();
    try {
      await clearStaleTradesBetween(firebaseUser.uid, op.uid);
      const id = await createTradeSession(firebaseUser.uid, publicTrainerName, op.uid, op.username);
      openTradeSession(id);
    } catch (err) {
      // Mostra o motivo real: cota do Firestore (resource-exhausted) e
      // permissão (permission-denied) são os comuns — sem isso o usuário
      // só via "não consegui abrir" e não sabia o que fazer.
      console.error('[trade] falha ao abrir troca:', err);
      const code = (err as { code?: string })?.code || '';
      if (code.includes('resource-exhausted')) {
        addNotification(uiLang === 'en' ? '🤝 Firestore quota exceeded — try again in a few minutes (resets around 5am).' : '🤝 Cota do Firestore estourada — tenta de novo em alguns minutos (reseta ~5h da manhã).');
      } else if (code.includes('permission-denied')) {
        addNotification(uiLang === 'en' ? '🤝 Permission denied — publish the new Firestore rules (firestore.rules).' : '🤝 Permissão negada — publique as novas regras do Firestore (firestore.rules).');
      } else {
        addNotification(uiLang === 'en' ? '🤝 I could not open the trade right now.' : '🤝 Não consegui abrir a troca agora.');
      }
    } finally {
      creatingTradeRef.current = false;
    }
  };
  useEffect(() => {
    if (!firebaseUser || offlineGuest) return;
    const unsub = subscribeIncomingTrades(firebaseUser.uid, (list) => {
      const t = list.find((x) => x.id !== activeTradeIdRef.current) || null;
      setIncomingTrade(t);
    });
    return unsub;
  }, [firebaseUser, offlineGuest]);
  useEffect(() => {
    if (!activeTradeId) {
      setTradeSession(null);
      return;
    }
    const unsub = subscribeTradeSession(activeTradeId, (t) => {
      setTradeSession(t);
      if (!t) closeTradeSession();
    });
    return unsub;
  }, [activeTradeId]);
  const handleSetMyOffer = async (
    mon: PokemonInstance | null,
    item: { id: string; name: string; count: number } | null,
    money: number
  ) => {
    if (!tradeSession || !firebaseUser) return;
    try {
      const isFrom = tradeSession.fromUid === firebaseUser.uid;
      const patch = isFrom
        ? { fromOffer: mon, fromItem: item, fromMoney: money, fromAccept: false, status: 'offered' as const }
        : { toOffer: mon, toItem: item, toMoney: money, toAccept: false, status: 'offered' as const };
      await updateTradeSession(tradeSession.id, patch);
    } catch (err) {
      console.error('Erro ao enviar oferta de troca:', err);
      if ((err as { code?: string })?.code === 'not-found') {
        closeTradeSession();
        addNotification(uiLang === 'en' ? '🤝 This trade has ended — start a new conversation.' : '🤝 Essa troca foi encerrada — abre uma nova conversa.');
        return;
      }
      const msg = err instanceof Error ? err.message.slice(0, 90) : String(err).slice(0, 90);
      addNotification(uiLang === 'en' ? `🤝 Error sending your offer: ${msg}` : `🤝 Erro ao enviar sua oferta: ${msg}`);
    }
  };
  const handleTradeAccept = async () => {
    if (!tradeSession || !firebaseUser) return;
    if (!tradeCanComplete) {
      addNotification(uiLang === 'en' ? '🤝 Both players need to be at the same PokéCenter to confirm.' : '🤝 Os dois precisam estar no mesmo PokéCenter para confirmar.');
      return;
    }
    const isFrom = tradeSession.fromUid === firebaseUser.uid;
    const myMoneyOffer = (isFrom ? tradeSession.fromMoney : tradeSession.toMoney) || 0;
    if (myMoneyOffer > pokedollars) {
      addNotification(uiLang === 'en' ? '💰 Not enough PokéDollars for this offer!' : '💰 PokéDollars insuficientes para essa oferta!');
      return;
    }
    sound.playClick();
    try {
      await updateTradeSession(
        tradeSession.id,
        isFrom
          ? { fromAccept: true, status: 'confirmed' }
          : { toAccept: true, status: 'confirmed' }
      );
    } catch (err) {
      console.error('Erro ao confirmar troca:', err);
      if ((err as { code?: string })?.code === 'not-found') {
        closeTradeSession();
        addNotification(uiLang === 'en' ? '🤝 This trade has ended — start a new conversation.' : '🤝 Essa troca foi encerrada — abre uma nova conversa.');
        return;
      }
      const msg = err instanceof Error ? err.message.slice(0, 90) : String(err).slice(0, 90);
      addNotification(uiLang === 'en' ? `🤝 Error confirming the trade: ${msg}` : `🤝 Erro ao confirmar a troca: ${msg}`);
    }
  };
  const handleTradeCancel = async () => {
    if (tradeSession) {
      await updateTradeSession(tradeSession.id, { status: 'declined' }).catch(() => undefined);
      await deleteTradeSession(tradeSession.id).catch(() => undefined);
    }
    closeTradeSession();
  };
  useEffect(() => {
    if (!tradeSession || !firebaseUser) return;
    if (tradeSession.status === 'declined') {
      if (activeTradeIdRef.current === tradeSession.id) closeTradeSession();
      return;
    }
    if (tradeSession.status === 'done') {
      if (activeTradeIdRef.current === tradeSession.id) closeTradeSession();
      return;
    }
    if (!tradeSession.fromAccept || !tradeSession.toAccept) return;
    if (appliedTradesRef.current.has(tradeSession.id)) return;
    if (processingTradesRef.current.has(tradeSession.id)) return;
    const isFrom = tradeSession.fromUid === firebaseUser.uid;
    const otherUid = isFrom ? tradeSession.toUid : tradeSession.fromUid;
    const otherPresence = allPresences.find((p) => p.uid === otherUid);
    if (
      !isPokecenterZoneId(effectiveZoneId) ||
      !otherPresence ||
      otherPresence.zoneId !== effectiveZoneId
    ) return;
    const myOffer = isFrom ? tradeSession.fromOffer : tradeSession.toOffer;
    const theirOffer = isFrom ? tradeSession.toOffer : tradeSession.fromOffer;
    const myMoneyOffer = (isFrom ? tradeSession.fromMoney : tradeSession.toMoney) || 0;
    const theirMoneyOffer = (isFrom ? tradeSession.toMoney : tradeSession.fromMoney) || 0;
    const myItemOffer = isFrom ? tradeSession.fromItem : tradeSession.toItem;
    const theirItemOffer = isFrom ? tradeSession.toItem : tradeSession.fromItem;
    if (pokedollars < myMoneyOffer) {
      addNotification(uiLang === 'en' ? '💰 Not enough PokéDollars to complete the trade!' : '💰 PokéDollars insuficientes para concluir a troca!');
      return;
    }
    processingTradesRef.current.add(tradeSession.id);
    void (async () => {
      try {
        const claimed = await claimTradeCompletion(tradeSession.id, firebaseUser.uid);
        if (!claimed) {
          // Não é silencioso: avisa uma vez por troca (a tentativa sozinha
          // renova quando a presença do outro voltar a ficar fresca).
          if (!claimFailedNotifiedRef.current.has(tradeSession.id)) {
            claimFailedNotifiedRef.current.add(tradeSession.id);
            addNotification(
              uiLang === 'en' ? '🤝 The trade cannot be completed yet: both players need to be at the same PokéCenter and online. As soon as both confirm, it will execute.' : '🤝 A troca ainda não pode ser concluída: os dois precisam estar no mesmo PokéCenter e online. Assim que os dois confirmarem, ela executa.'
            );
          }
          return;
        }
        appliedTradesRef.current.add(tradeSession.id);
        const received: PokemonInstance | null = theirOffer ? { ...theirOffer, ot: publicTrainerName } : null;
        if (myOffer) {
          const inParty = partyRef.current.some((p) => p.uid === myOffer.uid);
          if (inParty) {
            setParty((prev) => [...prev.filter((p) => p.uid !== myOffer.uid), ...(received ? [received] : [])]);
          } else {
            setPcBox((prev) => prev.filter((p) => p.uid !== myOffer.uid));
            if (received) {
              if (partyRef.current.length < 6) setParty((prev) => [...prev, received]);
              else setPcBox((prev) => [...prev, received]);
            }
          }
        } else if (received) {
          if (partyRef.current.length < 6) setParty((prev) => [...prev, received]);
          else setPcBox((prev) => [...prev, received]);
        }
        if (myItemOffer) consumeItem(myItemOffer.id, myItemOffer.count || 1);
        if (theirItemOffer) grantItem(theirItemOffer.id, theirItemOffer.count || 1);
        setPokedollars((prev) => prev - myMoneyOffer + theirMoneyOffer);
        sound.playBadge();
        addNotification(
          received
            ? uiLang === 'en' ? `🤝 Trade completed with ${isFrom ? tradeSession.toName : tradeSession.fromName}: ${received.name} is yours!` : `🤝 Troca concluída com ${isFrom ? tradeSession.toName : tradeSession.fromName}: ${received.name} é seu!`
            : uiLang === 'en' ? `🤝 Trade completed with ${isFrom ? tradeSession.toName : tradeSession.fromName}!` : `🤝 Troca concluída com ${isFrom ? tradeSession.toName : tradeSession.fromName}!`
        );
      } catch (err) {
        console.error('Erro ao concluir troca:', err);
        addNotification(uiLang === 'en' ? '🤝 The trade could not be completed. Please try again.' : '🤝 Não foi possível concluir a troca. Tente novamente.');
      } finally {
        processingTradesRef.current.delete(tradeSession.id);
      }
    })();
  }, [tradeSession, firebaseUser, allPresences, effectiveZoneId, pokedollars]);
  const tradeOtherPresence = tradeSession
    ? allPresences.find(
        (p) => p.uid === (tradeSession.fromUid === firebaseUser?.uid ? tradeSession.toUid : tradeSession.fromUid)
      )
    : undefined;
  const tradeCanComplete =
    !!tradeSession &&
    isPokecenterZoneId(effectiveZoneId) &&
    !!tradeOtherPresence &&
    tradeOtherPresence.zoneId === effectiveZoneId;

  const devGrantAllBadges = () => {
    setBadges(BADGES.map((b) => b.id));
    ['bicycle', 'surfboard', 'hm01', 'hm02', 'hm03', 'hm04', 'hm05', 'hm06', 'hm07', 'hm08'].forEach((id) => {
      if (!hasItem(id)) grantItem(id, 1);
    });
    sound.playBadge();
    addNotification(uiLang === 'en' ? `🛠️ DEV: all ${BADGES.length} badges + Bicycle/Surf Board/HMs unlocked!` : `🛠️ DEV: todas as ${BADGES.length} insígnias + Bicycle/Surf Board/HMs liberados!`);
  };
  const devGrantRiches = () => {
    setPokedollars((p) => p + 100000);
    setGems((g) => g + 5000);
    addNotification(uiLang === 'en' ? '🛠️ DEV: +$100,000 and +5,000 gems!' : '🛠️ DEV: +$100.000 e +5.000 gemas!');
  };
  const devGrantKit = () => {
    grantItem('masterball', 10);
    grantItem('ultraball', 20);
    grantItem('fullrestore', 10);
    grantItem('rarecandy', 20);
    grantItem('escaperope', 10);
    sound.playShiny();
    addNotification(uiLang === 'en' ? '🛠️ DEV: supreme kit delivered (Master Balls, Ultra Balls, Full Restores, Rare Candies, Escape Ropes)!' : '🛠️ DEV: kit supremo entregue (Master Balls, Ultra Balls, Full Restores, Rare Candies, Escape Ropes)!');
  };
  const devGrantHerbOrbs = () => {
    grantItem('powerherb', 1);
    grantItem('redorb', 1);
    grantItem('blueorb', 1);
    sound.playShiny();
    addNotification(uiLang === 'en' ? '🛠️ DEV: 🌿 Power Herb + 🔴 Red Orb + 🔵 Blue Orb delivered to your bag!' : '🛠️ DEV: 🌿 Power Herb + 🔴 Red Orb + 🔵 Blue Orb entregues na mochila!');
  };
  const devGrantAllItems = () => {
    for (const it of INITIAL_ITEMS) grantItem(it.id, it.rarity === 'legendary' ? 1 : 5);
    sound.playShiny();
    addNotification(uiLang === 'en' ? `🛠️ DEV: ALL ${INITIAL_ITEMS.length} game items delivered to your bag (5x each, legendaries 1x)!` : `🛠️ DEV: TODOS os ${INITIAL_ITEMS.length} itens do jogo entregues na mochila (5x cada, lendários 1x)!`);
  };
  const devPartyLevel100 = () => {
    const next = partyRef.current.map((p) => {
      if (p.isEgg) return p;
      const sp = POKEMON_SPECIES.find((s) => s.id === p.speciesId);
      if (!sp) return p;
      const fresh = createPokemonInstance(sp, 100, {
        shiny: p.shiny,
        hiddenAbility: p.isHiddenAbility,
        ot: p.ot,
        formId: p.formId,
      });
      const stats = calculateStats(sp, 100, p.ivs, p.evs, p.nature, undefined, p.formId);
      return {
        ...fresh,
        uid: p.uid,
        name: p.name,
        ivs: p.ivs,
        evs: p.evs,
        nature: p.nature,
        heldItem: p.heldItem,
        friendship: p.friendship,
        stats: { ...stats, hp: stats.maxHp },
      };
    });
    setParty(next);
    sound.playBadge();
    addNotification(uiLang === 'en' ? '⭐ DEV: entire team at Lv.100 (eggs ignored)!' : '⭐ DEV: equipe inteira no Nv.100 (ovos ignorados)!');
  };
  // Time UBER competitivo Lv.100 shiny: nature/EVs/item por set (estilo Showdown Gen 7).
  const devUberTeam = () => {
    interface UberSet { speciesId: number; nature: string; evs: StatBlock; heldItem: string; moves: string[] }
    const sets: UberSet[] = [
      { speciesId: 150, nature: 'Timid', evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 }, heldItem: 'Life Orb', moves: ['psystrike', 'icebeam', 'shadowball', 'focusblast'] },
      { speciesId: 384, nature: 'Jolly', evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 }, heldItem: 'Life Orb', moves: ['dragonascent', 'earthquake', 'swordsdance', 'vcreate'] },
      { speciesId: 392, nature: 'Modest', evs: { hp: 252, atk: 0, def: 4, spa: 252, spd: 0, spe: 0 }, heldItem: 'Blue Orb', moves: ['originpulse', 'icebeam', 'thunder', 'surf'] },
      { speciesId: 383, nature: 'Adamant', evs: { hp: 252, atk: 252, def: 4, spa: 0, spd: 0, spe: 0 }, heldItem: 'Red Orb', moves: ['precipiceblades', 'stealthrock', 'swordsdance', 'earthquake'] },
      { speciesId: 249, nature: 'Bold', evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 }, heldItem: 'Leftovers', moves: ['aeroblast', 'toxic', 'roost', 'whirlwind'] },
      { speciesId: 716, nature: 'Modest', evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 }, heldItem: 'Power Herb', moves: ['geomancy', 'moonblast', 'focusblast', 'thunder'] },
    ];
    const team: PokemonInstance[] = [];
    for (const s of sets) {
      const sp = POKEMON_SPECIES.find((x) => x.id === s.speciesId);
      if (!sp) continue;
      const ivs: StatBlock = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
      const mon = createPokemonInstance(sp, 100, { shiny: true, perfectIvs: true, ot: customization.name });
      const moves = s.moves
        .map((id) => (ALL_MOVES as Record<string, Move | undefined>)[id])
        .filter((m): m is Move => !!m)
        .map((m) => ({ ...m, pp: m.maxPp }));
      const stats = calculateStats(sp, 100, ivs, s.evs, s.nature);
      team.push({
        ...mon,
        name: sp.name,
        ivs,
        evs: s.evs,
        nature: s.nature,
        heldItem: s.heldItem,
        moves,
        stats: { ...stats, hp: stats.maxHp },
      });
    }
    if (team.length === 0) return;
    grantItem('redorb', 1);
    grantItem('blueorb', 1);
    setPcBox((prev) => [...prev, ...partyRef.current]);
    setParty(team);
    setCaughtSpeciesIds((prev) => Array.from(new Set([...prev, ...team.map((t) => t.speciesId)])));
    sound.playBadge();
    addNotification(uiLang === 'en' ? '☠️ DEV: UBER Lv.100 shiny team assembled (competitive nature/EVs/item)! Previous team sent to the PC Box.' : '☠️ DEV: TIME UBER Lv.100 shiny montado (nature/EVs/item competitivos)! Time anterior foi pro PC Box.');
  };
  // Time EEVEE LUTIONS completo (DEV): 6 evoluções na party (shiny) + 12 no PC Box, Lv.100 com
  // nature/EVs/moveset/item competitivos de Gen 7. Todos os Eevees ficam na party e na Box.
  const devEeveelutionTeam = () => {
    interface EeveeSet { speciesId: number; nature: string; evs: StatBlock; heldItem: string; moves: string[] }
    const ev = (hp: number, atk: number, def: number, spa: number, spd: number, spe: number): StatBlock => ({ hp, atk, def, spa, spd, spe });
    const partySets: EeveeSet[] = [
      // Vaporeon — bulky water, Scald/Toxic
      { speciesId: 134, nature: 'Modest',  evs: ev(252, 0, 0, 252, 4, 0),   heldItem: 'Leftovers',    moves: ['scald', 'icebeam', 'shadowball', 'toxic'] },
      // Jolteon — fast special sweeper, Choice Specs
      { speciesId: 135, nature: 'Timid',   evs: ev(4, 0, 0, 252, 0, 252),   heldItem: 'Choice Specs', moves: ['thunder', 'voltswitch', 'shadowball', 'signalbeam'] },
      // Espeon — special attacker, Calm Mind
      { speciesId: 196, nature: 'Timid',   evs: ev(4, 0, 0, 252, 0, 252),   heldItem: 'Life Orb',     moves: ['psychic', 'shadowball', 'dazzlinggleam', 'calmmind'] },
      // Umbreon — special wall, Crunch/Toxic
      { speciesId: 197, nature: 'Careful', evs: ev(252, 4, 0, 0, 252, 0),   heldItem: 'Leftovers',    moves: ['crunch', 'toxic', 'moonlight', 'protect'] },
      // Glaceon — special nuke, Choice Specs
      { speciesId: 471, nature: 'Modest',  evs: ev(252, 0, 0, 252, 4, 0),   heldItem: 'Choice Specs', moves: ['blizzard', 'icebeam', 'shadowball', 'waterpulse'] },
      // Sylveon — Pixilate Hyper Voice, Assault Vest
      { speciesId: 700, nature: 'Modest',  evs: ev(252, 0, 0, 252, 4, 0),   heldItem: 'Assault Vest', moves: ['hypervoice', 'moonblast', 'psyshock', 'dazzlinggleam'] },
    ];
    const boxSets: EeveeSet[] = [
      // Eevee (shiny + normal) — Eviolite substituído por Focus Sash (item existente no jogo)
      { speciesId: 133, nature: 'Adamant', evs: ev(252, 252, 0, 0, 4, 0),   heldItem: 'Focus Sash',   moves: ['quickattack', 'bite', 'bodyslam', 'protect'] },
      // Flareon (shiny + normal)
      { speciesId: 136, nature: 'Adamant', evs: ev(252, 252, 0, 0, 4, 0),   heldItem: 'Choice Band',  moves: ['flareblitz', 'superpower', 'crunch', 'quickattack'] },
      // Leafeon (shiny + normal)
      { speciesId: 470, nature: 'Jolly',   evs: ev(4, 252, 0, 0, 0, 252),   heldItem: 'Life Orb',     moves: ['leafblade', 'swordsdance', 'knockoff', 'protect'] },
      // Versões normais das 6 evoluções da party
      { speciesId: 134, nature: 'Modest',  evs: ev(252, 0, 0, 252, 4, 0),   heldItem: 'Leftovers',    moves: ['scald', 'icebeam', 'shadowball', 'toxic'] },
      { speciesId: 135, nature: 'Timid',   evs: ev(4, 0, 0, 252, 0, 252),   heldItem: 'Choice Specs', moves: ['thunder', 'voltswitch', 'shadowball', 'signalbeam'] },
      { speciesId: 196, nature: 'Timid',   evs: ev(4, 0, 0, 252, 0, 252),   heldItem: 'Life Orb',     moves: ['psychic', 'shadowball', 'dazzlinggleam', 'calmmind'] },
      { speciesId: 197, nature: 'Careful', evs: ev(252, 4, 0, 0, 252, 0),   heldItem: 'Leftovers',    moves: ['crunch', 'toxic', 'moonlight', 'protect'] },
      { speciesId: 471, nature: 'Modest',  evs: ev(252, 0, 0, 252, 4, 0),   heldItem: 'Choice Specs', moves: ['blizzard', 'icebeam', 'shadowball', 'waterpulse'] },
      { speciesId: 700, nature: 'Modest',  evs: ev(252, 0, 0, 252, 4, 0),   heldItem: 'Assault Vest', moves: ['hypervoice', 'moonblast', 'psyshock', 'dazzlinggleam'] },
    ];
    const buildMon = (s: EeveeSet, shiny: boolean): PokemonInstance | null => {
      const sp = POKEMON_SPECIES.find((x) => x.id === s.speciesId);
      if (!sp) return null;
      const ivs: StatBlock = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
      const mon = createPokemonInstance(sp, 100, { shiny, perfectIvs: true, ot: customization.name });
      const moves = s.moves
        .map((id) => (ALL_MOVES as Record<string, Move | undefined>)[id])
        .filter((m): m is Move => !!m)
        .map((m) => ({ ...m, pp: m.maxPp }));
      const stats = calculateStats(sp, 100, ivs, s.evs, s.nature);
      return {
        ...mon,
        name: sp.name,
        ivs,
        evs: s.evs,
        nature: s.nature,
        heldItem: s.heldItem,
        moves,
        stats: { ...stats, hp: stats.maxHp },
      };
    };
    const team = partySets.map((s) => buildMon(s, true)).filter((m): m is PokemonInstance => !!m);
    if (team.length === 0) return;
    const boxAdds: PokemonInstance[] = [];
    // Eevee, Flareon e Leafeon: shiny + normal
    for (const id of [133, 136, 470]) {
      const set = boxSets.find((s) => s.speciesId === id)!;
      for (const shiny of [true, false]) {
        const mon = buildMon(set, shiny);
        if (mon) boxAdds.push(mon);
      }
    }
    // Versões normais das 6 evoluções da party
    for (const s of partySets) {
      const mon = buildMon(s, false);
      if (mon) boxAdds.push(mon);
    }
    setPcBox((prev) => [...prev, ...partyRef.current, ...boxAdds]);
    setParty(team);
    setCaughtSpeciesIds((prev) => Array.from(new Set([...prev, ...team.map((t) => t.speciesId), ...boxAdds.map((t) => t.speciesId)])));
    sound.playShiny();
    addNotification(
      uiLang === 'en' ? `🌈 DEV: EEVEE LUTIONS Lv.100 team assembled — ${team.length} shiny in the party and ${boxAdds.length} in the PC Box (Eevee, Flareon, Leafeon + normal versions), with nature/EVs/moveset/item.` : `🌈 DEV: TIME EEVEE LUTIONS Lv.100 montado — ${team.length} shiny na party e ${boxAdds.length} no PC Box (Eevee, Flareon, Leafeon + versões normais), com nature/EVs/moveset/item.`
    );
  };
  // DEV: adiciona QUALQUER Pokémon escolhido (party se houver espaço, senão PC Box).
  const devAddPokemon = (speciesId: number) => {
    const sp = POKEMON_SPECIES.find((x) => x.id === speciesId);
    if (!sp) return;
    const lvl = Math.max(1, Math.min(100, Math.floor(Number(devMonLevel) || 100)));
    const mon = createPokemonInstance(sp, lvl, {
      shiny: devMonShiny,
      perfectIvs: true,
      ot: customization.name,
    });
    const toPc = devMonToPc || partyRef.current.length >= 6;
    if (toPc) {
      setPcBox((prev) => [...prev, mon]);
    } else {
      setParty((prev) => [...prev, mon]);
    }
    setCaughtSpeciesIds((prev) => (prev.includes(sp.id) ? prev : [...prev, sp.id]));
    sound.playShiny();
    addNotification(
      uiLang === 'en' ? `🛠️ DEV: ${sp.name}${devMonShiny ? ' ✨ shiny' : ''} Lv.${lvl} added ${toPc ? 'to the PC Box' : 'to the party'} (${mon.moves.length} moves).` : `🛠️ DEV: ${sp.name}${devMonShiny ? ' ✨ shiny' : ''} Lv.${lvl} adicionado ${toPc ? 'ao PC Box' : 'à party'} (${mon.moves.length} golpes).`
    );
  };
  // DEV: envia o Pokémon escolhido (bloco de cima) para o NICK digitado —
  // funciona com a pessoa OFFLINE; o presente vai direto pro save dela.
  const devGiftPokemon = async () => {
    const sp = POKEMON_SPECIES.find((x) => x.id === Number(devSpeciesPick));
    if (!sp || devGiftBusy) return;
    const nick = devGiftNick.trim();
    if (!nick) {
      addNotification(uiLang === 'en' ? '🛠️ DEV: enter the person nick or ID.' : '🛠️ DEV: digite o nick ou o ID da pessoa.');
      return;
    }
    const lvl = Math.max(1, Math.min(100, Math.floor(Number(devMonLevel) || 100)));
    const mon = createPokemonInstance(sp, lvl, {
      shiny: devMonShiny,
      hiddenAbility: devGiftHa,
      perfectIvs: true,
      nature: devGiftNature || undefined,
      ot: 'DEV',
    });
    setDevGiftBusy(true);
    try {
      // 0) Se bate com alguém ONLINE (nick exato ou uid), usa a presença
      //    direto: cobre quem ainda NUNCA salvou na nuvem (sem save/card em
      //    Firestore, a busca por nick não acha nada — e é o caso comum de
      //    quem só acaba de logar). O envio cria o save dela se não existir.
      const online = allPresences.find(
        (p) => p.uid === nick || p.username.toLowerCase() === nick.toLowerCase()
      );
      const target = online
        ? { uid: online.uid, trainerName: online.username }
        : await devFindGiftTarget(nick);
      if (!target) {
        addNotification(
          uiLang === 'en' ? `🛠️ DEV: found no one online with nick or ID "${nick}" — the person must be ONLINE now or have saved to the cloud at least once.` : `🛠️ DEV: não achei ninguém online com nick ou ID "${nick}" — a pessoa precisa estar ONLINE agora ou já ter salvo na nuvem uma vez.`
        );
        return;
      }
      const slot = await devSendPokemonToUser(target.uid, target.trainerName, mon);
      sound.playShiny();
      addNotification(
        `🎁 DEV: ${sp.name}${devMonShiny ? ' ✨ shiny' : ''} Lv.${lvl}` +
          `${devGiftNature ? ` nature ${devGiftNature}` : ''}` +
          uiLang === 'en' ? `${devGiftHa ? ' (hidden ability)' : ''} sent to ${target.trainerName}` : `${devGiftHa ? ' (hab. oculta)' : ''} enviado para ${target.trainerName}` +
          uiLang === 'en' ? ` (${slot === 'party' ? 'party' : 'PC Box'}) — works even if the person is OFFLINE!` : ` (${slot === 'party' ? 'party' : 'PC Box'}) — funciona com a pessoa OFFLINE!`
      );
    } catch (err) {
      console.error('DEV: falha ao enviar presente', err);
      const raw = err instanceof Error ? err.message : String(err);
      let msg = raw.slice(0, 140);
      if (/permission/i.test(raw)) {
        msg = uiLang === 'en' ? 'permission denied — publish the new Firestore rules' : 'permissão negada — publique as novas regras do Firestore';
      } else if (/resource-exhausted|quota/i.test(raw)) {
        msg = uiLang === 'en' ? 'Firebase quota exceeded — resets at 5am' : 'cota do Firebase estourada — volta às 5h da manhã';
      } else if (/offline|network/i.test(raw)) {
        msg = uiLang === 'en' ? 'no connection' : 'sem conexão';
      }
      addNotification(uiLang === 'en' ? `🛠️ DEV: could not send to "${nick}" (${msg}).` : `🛠️ DEV: não consegui enviar para "${nick}" (${msg}).`);
    } finally {
      setDevGiftBusy(false);
    }
  };
  // DEV: anuncia o Ralts Timid shiny Nv.50 por 500 no Marketplace Global —
  // a jogadora compra direto no market (vai pra party/box dela na compra).
  // ID fixo: chamar de novo não duplica; depois de vendido não recria.
  const [devRaltsBusy, setDevRaltsBusy] = useState(false);
  const devRaltsSeededRef = useRef(false);
  const devListRalts = async (silent = false): Promise<boolean> => {
    if (devRaltsBusy) return false;
    const sp =
      POKEMON_SPECIES.find((x) => x.name.toLowerCase() === 'ralts') ||
      POKEMON_SPECIES.find((x) => x.id === 280);
    if (!sp) {
      if (!silent) addNotification(uiLang === 'en' ? '🛠️ DEV: Ralts species not found in the data.' : '🛠️ DEV: espécie Ralts não encontrada nos dados.');
      return false;
    }
    setDevRaltsBusy(true);
    try {
      const mon = createPokemonInstance(sp, 50, {
        shiny: true,
        hiddenAbility: false,
        perfectIvs: true,
        nature: 'Timid',
        ot: 'DEV',
      });
      const result = await ensureDevRaltsListing(publicTrainerName || 'DEV', mon);
      if (!silent) {
        addNotification(
          result === 'created'
            ? uiLang === 'en' ? `🛒 DEV: Ralts ✨ shiny Timid Lv.50 listed for ${DEV_RALTS_LISTING_PRICE} PokéDollars — just buy it on the Marketplace!` : `🛒 DEV: Ralts ✨ shiny Timid Nv.50 anunciado por ${DEV_RALTS_LISTING_PRICE} PokéDollars — é só comprar no Marketplace!`
            : uiLang === 'en' ? '🛒 DEV: the Ralts listing already exists (active or already sold) — nothing duplicated.' : '🛒 DEV: o anúncio do Ralts já existe (ativo ou já vendido) — nada duplicado.'
        );
      }
      return true;
    } catch (err) {
      console.error('DEV: falha ao anunciar o Ralts', err);
      if (!silent) {
        const raw = err instanceof Error ? err.message : String(err);
        let msg = raw.slice(0, 120);
        if (/permission/i.test(raw)) msg = uiLang === 'en' ? 'permission denied — publish the new Firestore rules' : 'permissão negada — publique as novas regras do Firestore';
        else if (/resource-exhausted|quota/i.test(raw)) msg = uiLang === 'en' ? 'Firebase quota exceeded — resets at 5am' : 'cota do Firebase estourada — volta às 5h da manhã';
        else if (/offline|network/i.test(raw)) msg = uiLang === 'en' ? 'no connection' : 'sem conexão';
        addNotification(uiLang === 'en' ? `🛒 DEV: could not list the Ralts (${msg}).` : `🛒 DEV: não consegui anunciar o Ralts (${msg}).`);
      }
      return false;
    } finally {
      setDevRaltsBusy(false);
    }
  };
  // Auto-seed: logou com a conta DEV → garante o anúncio do Ralts uma vez
  // por sessão (se a cota estiver estourada, o botão do painel refaz assim
  // que resetar).
  useEffect(() => {
    if (!firebaseUser || offlineGuest || devRaltsSeededRef.current) return;
    if (!DEV_OWNER_EMAILS.includes((firebaseUser.email || '').toLowerCase())) return;
    devRaltsSeededRef.current = true;
    void devListRalts(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseUser, offlineGuest]);
  // Equipa Red Orb/Blue Orb no Groudon/Kyogre da party e do PC (troca o item atual, ex.: Leftovers).
  const devEquipPrimalOrbs = () => {
    grantItem('redorb', 1);
    grantItem('blueorb', 1);
    let changed = 0;
    const swap = (list: PokemonInstance[]) =>
      list.map((p) => {
        if (p.speciesId === 383 && p.heldItem !== 'Red Orb') { changed++; return { ...p, heldItem: 'Red Orb' }; }
        if (p.speciesId === 382 && p.heldItem !== 'Blue Orb') { changed++; return { ...p, heldItem: 'Blue Orb' }; }
        return p;
      });
    setParty((prev) => swap(prev));
    setPcBox((prev) => swap(prev));
    sound.playShiny();
    addNotification(
      changed > 0
        ? uiLang === 'en' ? `🔴🔵 DEV: Primal Orbs equipped on ${changed} mon(s) (Red Orb on Groudon, Blue Orb on Kyogre)!` : `🔴🔵 DEV: Orbs Primais equipados em ${changed} mon(s) (Red Orb no Groudon, Blue Orb no Kyogre)!`
        : uiLang === 'en' ? '🔴🔵 DEV: Red Orb and Blue Orb delivered to your bag (no Groudon/Kyogre in party/PC).' : '🔴🔵 DEV: Red Orb e Blue Orb entregues na mochila (nenhum Groudon/Kyogre na party/PC).'
    );
  };
  const devTeleport = (zoneId: string) => {
    const zone = WORLD_ZONES[zoneId];
    if (!zone) return;
    const walkable = new Set(['grass', 'tall_grass', 'dark_grass', 'path', 'portal', 'sand', 'bridge', 'flowers', 'snow']);
    const inBuilding = (x: number, y: number) =>
      (zone.buildings || []).some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
    const tileOk = (x: number, y: number, allowPortal: boolean) => {
      const t = zone.tiles[y]?.[x];
      if (!t || !walkable.has(t) || inBuilding(x, y)) return false;
      if (t === 'portal' && !allowPortal) return false;
      return true;
    };
    let landing: { x: number; y: number } | null = null;
    for (const allowPortal of [false, true]) {
      if (landing) break;
      for (const p of zone.portals || []) {
        if (landing) break;
        for (const [dx, dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]] as const) {
          if (tileOk(p.x + dx, p.y + dy, allowPortal)) { landing = { x: p.x + dx, y: p.y + dy }; break; }
        }
      }
    }
    if (!landing) {
      outerScan: for (let y = 0; y < zone.tiles.length; y++) {
        for (let x = 0; x < zone.tiles[y].length; x++) {
          if (tileOk(x, y, true)) { landing = { x, y }; break outerScan; }
        }
      }
    }
    if (!landing) { addNotification(uiLang === 'en' ? '🛠️ DEV: no safe tile in this zone.' : '🛠️ DEV: nenhum tile seguro nesta zona.'); return; }
    setActiveBattle(null);
    setDialogue(null);
    setActiveInteriorZone(null);
    setMountMode('walk');
    setCurrentZoneId(zoneId);
    setPlayerPos(landing);
    addNotification(uiLang === 'en' ? `🌀 DEV: teleported to ${zone.name}!` : `🌀 DEV: teleportou para ${zone.name}!`);
  };

  const buildCloudPayload = useCallback((): Omit<CloudSaveData, 'ownerUid' | 'createdAt' | 'updatedAt'> => {
    const inventoryCounts: Record<string, number> = {};
    for (const item of inventory) {
      if (item.count > 0) inventoryCounts[item.id] = item.count;
    }
    return {
      trainerName: publicTrainerName,
      currentZoneId,
      playerPos,
      customization,
      badges,
      defeatedNpcs,
      minedNodes,
      pickedBerries,
      caughtSpeciesIds,
      pokedollars,
      gems,
      casinoCoins,
      pvpElo,
      pvpPoints,
      pvpWins,
      pvpLosses,
      spriteMode,
      party,
      pcBox,
      inventoryCounts,
      fishingLevel,
      fishingExp,
      miningLevel,
      miningExp,
      huntingLevel,
      huntingExp,
      trainerLevel,
      lastGoldRushClaim,
      claimedRegionStarters,
      storyIntroSeen,
      visitedStoryRegions,
    };
  }, [
    inventory,
    customization,
    currentZoneId,
    playerPos,
    badges,
    defeatedNpcs,
    minedNodes,
    pickedBerries,
    caughtSpeciesIds,
    pokedollars,
    gems,
    casinoCoins,
    pvpElo,
    pvpPoints,
    pvpWins,
    pvpLosses,
    spriteMode,
    party,
    pcBox,
    fishingLevel,
    fishingExp,
    miningLevel,
    miningExp,
    huntingLevel,
    huntingExp,
    trainerLevel,
    lastGoldRushClaim,
    claimedRegionStarters,
    storyIntroSeen,
    visitedStoryRegions,
  ]);

  const saveProgressToCloud = useCallback(
    async (notifySuccess = false) => {
      if (!firebaseUser || offlineGuest || !gameStarted) return;
      const payload = buildCloudPayload();
      setCloudSaving(true);
      try {
        // Escrita do Firestore fica PENDENTE para sempre se a rede cai no
        // meio (o SDK fila a escrita). Sem este guard, o botão ficava
        // "Salvando..." pra sempre e Sair/Desconectar paravam de funcionar.
        const timeout = new Promise<'timeout'>((resolve) =>
          window.setTimeout(() => resolve('timeout'), 10000)
        );
        const outcome = await Promise.race([
          saveCloudTrainerSave(firebaseUser.uid, payload).then(() => 'ok' as const),
          timeout,
        ]);
        if (outcome === 'timeout') {
          addNotification(uiLang === 'en' ? '⏳ No response from the server (network or daily Firestore quota) — save stays queued.' : '⏳ Sem resposta do servidor (rede ou cota diária do Firestore) — save segue na fila.');
          return;
        }
        setCloudSave({ ...payload, ownerUid: firebaseUser.uid });
        if (notifySuccess) {
          addNotification(uiLang === 'en' ? '☁️ Progress saved to the cloud successfully!' : '☁️ Progresso salvo na nuvem com sucesso!');
        }
      } catch (err) {
        console.error('Erro ao salvar na nuvem:', err);
        const msg = String(err);
        if (msg.includes('Quota exceeded')) {
          if (!quotaNotifiedRef.current) {
            quotaNotifiedRef.current = true;
            addNotification(uiLang === 'en' ? '📶 Daily Firestore quota used up — it resets overnight. The local checkpoint keeps saving.' : '📶 Cota diária do Firestore acabou — volta ao normal de madrugada. O checkpoint local continua salvando.');
          }
        } else if (msg.includes('permissions')) {
          console.error(
            'SAVE RECUSADO PELAS RULES: abra o Firebase Console → Firestore → saves/{seu uid} e apague o campo "saveVersion" se existir (legado de build antiga).'
          );
          if (notifySuccess) {
            addNotification(uiLang === 'en' ? '🔒 Save rejected by the rules — details in the browser console.' : '🔒 Save recusado pelas rules — detalhe no console do navegador.');
          }
        } else if (notifySuccess) {
          addNotification(uiLang === 'en' ? '⚠️ Could not save to the cloud right now.' : '⚠️ Não foi possível salvar na nuvem agora.');
        }
      } finally {
        setCloudSaving(false);
      }
    },
    [firebaseUser, offlineGuest, gameStarted, buildCloudPayload]
  );

  const saveLocalCheckpoint = useCallback(
    (notifySuccess = false) => {
      if (!gameStarted) return;
      const payload: CloudSaveData = {
        ...buildCloudPayload(),
        ownerUid: firebaseUser?.uid || 'local_checkpoint',
      };
      try {
        window.localStorage.setItem('pkm_local_checkpoint_v1', JSON.stringify(payload));
        setLocalCheckpoint(payload);
        if (notifySuccess) {
          addNotification(uiLang === 'en' ? '💾 Local checkpoint saved successfully!' : '💾 Checkpoint local salvo com sucesso!');
        }
      } catch {
        if (notifySuccess) {
          addNotification(uiLang === 'en' ? '⚠️ Could not write the local checkpoint.' : '⚠️ Não foi possível gravar o checkpoint local.');
        }
      }
    },
    [gameStarted, firebaseUser?.uid, buildCloudPayload]
  );

  // Fast local checkpoint auto-save for offline & online sessions
  useEffect(() => {
    if (!gameStarted) return;
    const t = window.setTimeout(() => {
      saveLocalCheckpoint(false);
    }, 900);
    return () => clearTimeout(t);
  }, [gameStarted, buildCloudPayload, saveLocalCheckpoint]);

  // Autosave garantido da nuvem.
  //
  // O DEBOUNCE anterior (setTimeout 60s com playerPos/party/inventory nos
  // deps) era reiniciado a cada mudança: andando ou coletando item o timer
  // zerava e o save da nuvem ficava com a zona ANTIGA — era o "vou em um
  // mapa, volto em outro" e o "salva às vezes". Cada save são 2 escritas
  // (saves + trainers) e o plano grátis tem 20K escritas/DIA pro projeto
  // INTEIRO, então o throttle de 30s segura a cota. O save MANUAL (botão) e
  // o checkpoint local continuam como antes.
  //
  // Agora são 2 gatilhos que o movimento NÃO zera:
  //   1. INTERVALO fixo de 60s (salva mesmo andando).
  //   2. Zona nova: grava 5s depois de entrar no mapa (é o momento que se
  //      perdia).
  const saveProgressRef = useRef(saveProgressToCloud);
  useEffect(() => {
    saveProgressRef.current = saveProgressToCloud;
  });
  const lastCloudSaveAtRef = useRef(0);
  const autoSaveCloud = useCallback((minGapMs = 30_000) => {
    const now = Date.now();
    if (now - lastCloudSaveAtRef.current < minGapMs) return;
    lastCloudSaveAtRef.current = now;
    saveProgressRef.current(false);
  }, []);

  useEffect(() => {
    if (!gameStarted || !firebaseUser || offlineGuest) return;
    const t = window.setInterval(() => autoSaveCloud(30_000), 60_000);
    return () => window.clearInterval(t);
  }, [gameStarted, firebaseUser, offlineGuest, autoSaveCloud]);

  // Trocou de zona: persiste a zona nova logo depois de entrar.
  useEffect(() => {
    if (!gameStarted || !firebaseUser || offlineGuest) return;
    const t = window.setTimeout(() => autoSaveCloud(15_000), 5_000);
    return () => window.clearTimeout(t);
  }, [currentZoneId, gameStarted, firebaseUser, offlineGuest, autoSaveCloud]);

  const restoreSaveSnapshot = (save: CloudSaveData, options: { offline: boolean; toastMessage: string }) => {
    const validZone = WORLD_ZONES[save.currentZoneId] ? save.currentZoneId : 'kanto_pallet';
    setCustomization({
      pantsColor: '#1e3a8a',
      shoeColor: '#1e293b',
      hairStyle: 'spiky',
      jacketStyle: 'sport',
      faceAccessory: 'none',
      hatColor: save.customization?.jacketColor || '#dc2626',
      backpackColor: '#b45309',
      eyeColor: '#0f172a',
      ...save.customization,
    });
    const targetZoneObj = WORLD_ZONES[validZone] || WORLD_ZONES.kanto_pallet;
    const rawPos = save.playerPos || { x: 15, y: 11 };
    setCurrentZoneId(validZone);
    setPlayerPos({
      x: Math.max(0, Math.min(targetZoneObj.width - 1, Math.floor(Number.isFinite(rawPos.x) ? rawPos.x : 15))),
      y: Math.max(0, Math.min(targetZoneObj.height - 1, Math.floor(Number.isFinite(rawPos.y) ? rawPos.y : 11))),
    });
    setBadges(save.badges || []);
    setDefeatedNpcs(save.defeatedNpcs || []);
    setMinedNodes([]);
    setOreCooldowns({});
    rolledOreKeysRef.current.clear();
    setSpecialOreNodes({});
    setPickedBerries(save.pickedBerries || []);
    setCaughtSpeciesIds(save.caughtSpeciesIds || []);
    setPokedollars(save.pokedollars ?? 5000);
    setGems(save.gems ?? 50);
    setCasinoCoins(save.casinoCoins ?? 300);
    setPvpElo(save.pvpElo ?? 1200);
    setPvpPoints(save.pvpPoints ?? 0);
    setPvpWins(save.pvpWins ?? 0);
    setPvpLosses(save.pvpLosses ?? 0);
    const normFish = grantSkillExp(save.fishingLevel ?? 1, save.fishingExp ?? 0, 0);
    const normMine = grantSkillExp(save.miningLevel ?? 1, save.miningExp ?? 0, 0);
    const normHunt = grantSkillExp(save.huntingLevel ?? 1, save.huntingExp ?? 0, 0);
    setFishingLevel(normFish.nextLevel);
    setFishingExp(normFish.nextExp);
    setMiningLevel(normMine.nextLevel);
    setMiningExp(normMine.nextExp);
    setHuntingLevel(normHunt.nextLevel);
    setHuntingExp(normHunt.nextExp);
    setTrainerLevel(
      Math.max(
        save.trainerLevel ?? 1,
        computeOverallTrainerLevel(
          normFish.nextLevel,
          normMine.nextLevel,
          normHunt.nextLevel,
          (save.badges || []).length
        )
      )
    );
    setLastGoldRushClaim(save.lastGoldRushClaim ?? 0);
    const hasLegacyParty = (save.party || []).length > 0;
    const restoredClaimed: RegionId[] =
      save.claimedRegionStarters ?? (hasLegacyParty ? ['kanto'] : []);
    const restoredIntroSeen = save.storyIntroSeen ?? hasLegacyParty;
    const restoredVisited: RegionId[] = save.visitedStoryRegions ?? ['kanto'];
    setClaimedRegionStarters(restoredClaimed);
    setStoryIntroSeen(restoredIntroSeen);
    setVisitedStoryRegions(restoredVisited);
    // Migra habilidades ilegais gravadas em saves antigos (espécie/slot1 atuais vencem).
    setParty((save.party || []).map((p) => normalizeInstanceAbility(p)));
    setPcBox((save.pcBox || []).map((p) => normalizeInstanceAbility(p)));
    const counts = save.inventoryCounts || {};
    const saveBadges = save.badges || [];
    const starterToolIds = new Set(['oldrod', 'pickaxe', 'megabracelet']);
    const autoUnlockedIds = new Set<string>();
    if (saveBadges.includes('boulíder') || saveBadges.length >= 1) autoUnlockedIds.add('bicycle');
    if (saveBadges.includes('cascade') || saveBadges.length >= 2) autoUnlockedIds.add('surfboard');
    if (saveBadges.length >= 1) autoUnlockedIds.add('hm05'); // Flash · Boulder Badge
    if (saveBadges.includes('cascade') || saveBadges.length >= 2) autoUnlockedIds.add('hm03'); // Surf
    if (saveBadges.length >= 2) autoUnlockedIds.add('hm01'); // Cut · Cascade Badge
    if (saveBadges.length >= 3) autoUnlockedIds.add('hm02'); // Fly · Thunder Badge
    if (saveBadges.length >= 4) autoUnlockedIds.add('hm03'); // Surf · Soul Badge
    if (saveBadges.length >= 5) autoUnlockedIds.add('hm04'); // Strength · Rainbow Badge
    // HM06 (Rock Smash) NÃO é automática por insígnia: no canônico FRLG ela é
    // dada pelo senhor do Ember Spa (One Island). Quem já possui o disco no
    // save continua com ele via counts[] e o fallback legado de badge.
    if (saveBadges.length >= 7) autoUnlockedIds.add('hm07'); // Waterfall · Volcano Badge
    if (saveBadges.length >= 8) autoUnlockedIds.add('hm08'); // Dive
    setInventory(
      INITIAL_ITEMS.map((item) => ({
        ...item,
        count: Math.max(
          starterToolIds.has(item.id) || autoUnlockedIds.has(item.id) ? 1 : 0,
          counts[item.id] ?? 0
        ),
      }))
    );
    setActiveInteriorZone(null);
    setMountMode('walk');
    setOfflineGuest(options.offline);
    setGameStarted(true);
    setActiveStoryChapter(!restoredIntroSeen ? REGION_STORY_CHAPTERS.kanto : null);
    setActiveStarterOffer(null);
    addNotification(options.toastMessage);
  };

  const handleContinueCloudSave = (save: CloudSaveData) => {
    restoreSaveSnapshot(save, {
      offline: false,
      toastMessage: uiLang === 'en' ? `☁️ Welcome back, ${save.trainerName}! Adventure loaded successfully.` : `☁️ Bem-vindo de volta, ${save.trainerName}! Aventura carregada com sucesso.`,
    });
  };

  const handleContinueLocalCheckpoint = (save: CloudSaveData) => {
    restoreSaveSnapshot(save, {
      offline: !firebaseUser,
      toastMessage: uiLang === 'en' ? `💾 Local checkpoint loaded! Welcome back, ${save.trainerName}.` : `💾 Checkpoint local carregado! Bem-vindo de volta, ${save.trainerName}.`,
    });
  };

  const handleStartGame = (
    custom: TrainerCustomization,
    options?: { offline?: boolean }
  ) => {
    setCustomization(custom);
    setParty([]);
    setPcBox([]);
    setBadges([]);
    setDefeatedNpcs([]);
    setMinedNodes([]);
    setOreCooldowns({});
    rolledOreKeysRef.current.clear();
    setSpecialOreNodes({});
    setPickedBerries([]);
    setCaughtSpeciesIds([]);
    setFishingLevel(1);
    setFishingExp(0);
    setMiningLevel(1);
    setMiningExp(0);
    setHuntingLevel(1);
    setHuntingExp(0);
    setTrainerLevel(1);
    setLastGoldRushClaim(0);
    setClaimedRegionStarters([]);
    setStoryIntroSeen(false);
    setVisitedStoryRegions(['kanto']);
    setPokedollars(5000);
    setGems(50);
    setCasinoCoins(300);
    setPvpElo(1200);
    setPvpPoints(0);
    setPvpWins(0);
    setPvpLosses(0);
    setInventory(INITIAL_ITEMS);
    setActiveInteriorZone(null);
    setMountMode('walk');
    setCurrentZoneId('kanto_pallet');
    setPlayerPos({ x: 15, y: 11 });
    setOfflineGuest(Boolean(options?.offline));
    setGameStarted(true);
    setActiveStarterOffer(null);
    setActiveStoryChapter(REGION_STORY_CHAPTERS.kanto);
    addNotification(
      options?.offline
        ? uiLang === 'en' ? `Welcome to Pallet Town, ${custom.name}! Go to Professor Oak's Lab!` : `Bem-vindo a Pallet Town, ${custom.name}! Vá ao Laboratório do Prof. Carvalho!`
        : uiLang === 'en' ? `Welcome to Pallet Town, ${custom.name}! Talk to Prof. Oak in the Lab.` : `Bem-vindo a Pallet Town, ${custom.name}! Fale com o Prof. Carvalho no Laboratório.`
    );
  };

  const handleEmptyPartyWarning = () => {
    sound.playHit();
    setDialogue({
      speaker: uiLang === 'en' ? 'Prof. Oak' : 'Prof. Carvalho',
      lines: [
        uiLang === 'en' ? 'Hey! Wait! Do not enter the tall grass or try to fish without a Pokémon!' : 'Ei! Espere! Não entre na grama alta ou tente pescar sem um Pokémon!',
        uiLang === 'en' ? 'Wild Pokémon live out there. Enter my Lab (the golden building here in Pallet Town) and talk to me to choose one of the 4 Kanto starters!' : 'Pokémon selvagens vivem lá fora. Entre no meu Laboratório (prédio dourado aqui em Pallet Town) e fale comigo para escolher um dos 4 iniciais de Kanto!',
      ],
      index: 0,
    });
  };

  const triggerRegionStoryIfNew = (region: RegionId) => {
    if (!visitedStoryRegions.includes(region)) {
      setVisitedStoryRegions((prev) => [...prev, region]);
      setActiveStoryChapter(REGION_STORY_CHAPTERS[region]);
    }
  };

  const handleSelectRegionalStarter = (species: PokemonSpecies) => {
    if (!activeStarterOffer) return;
    const offerRegion = activeStarterOffer.region;
    const starterPk = createPokemonInstance(species, 5, {
      shiny: Math.random() < 0.005,
      ot: customization.name,
    });
    setClaimedRegionStarters((prev) => (prev.includes(offerRegion) ? prev : [...prev, offerRegion]));
    setCaughtSpeciesIds((prev) => (prev.includes(species.id) ? prev : [...prev, species.id]));
    if (partyRef.current.length < 6) {
      const next = [...partyRef.current, starterPk];
      partyRef.current = next;
      setParty(next);
      addNotification(uiLang === 'en' ? `🎉 ${species.name} (Lv. 5) joined your team!` : `🎉 ${species.name} (Nv. 5) entrou para a sua equipe!`);
    } else {
      setPcBox((prev) => [...prev, starterPk]);
      addNotification(uiLang === 'en' ? `💻 Team full! ${species.name} (Lv. 5) was sent to your PC Box!` : `💻 Equipe cheia! ${species.name} (Nv. 5) foi enviado para o seu PC Box!`);
    }
    setActiveStarterOffer(null);
  };

  const syncTrainerAccountLevel = (fLv: number, mLv: number, hLv: number) => {
    const computed = computeOverallTrainerLevel(fLv, mLv, hLv, badges.length);
    setTrainerLevel((lvl) => Math.max(lvl, computed));
  };

  const addFishingExp = (amount: number) => {
    if (amount <= 0) return;
    const res = grantSkillExp(fishingLevel, fishingExp, amount);
    setFishingLevel(res.nextLevel);
    setFishingExp(res.nextExp);
    if (res.leveledUp) {
      syncTrainerAccountLevel(res.nextLevel, miningLevel, huntingLevel);
      addNotification(
        uiLang === 'en' ? `🎣 Fishing Level rose to Lv. ${res.nextLevel}! Greater chance of aquatic rarities!` : `🎣 Nível de Pesca subiu para Nv. ${res.nextLevel}! Maior chance de raridades aquáticas!`
      );
    }
  };

  const addMiningExp = (amount: number) => {
    if (amount <= 0) return;
    const res = grantSkillExp(miningLevel, miningExp, amount);
    setMiningLevel(res.nextLevel);
    setMiningExp(res.nextExp);
    if (res.leveledUp) {
      syncTrainerAccountLevel(fishingLevel, res.nextLevel, huntingLevel);
      addNotification(
        uiLang === 'en' ? `⛏️ Mining rose to Lv. ${res.nextLevel}! Richer veins unlocked!` : `⛏️ Mineração subiu para Nv. ${res.nextLevel}! Veios mais valiosos liberados!`
      );
    }
    return res.nextLevel;
  };

  const addHuntingExp = (amount: number) => {
    if (amount <= 0) return;
    const res = grantSkillExp(huntingLevel, huntingExp, amount);
    setHuntingLevel(res.nextLevel);
    setHuntingExp(res.nextExp);
    if (res.leveledUp) {
      syncTrainerAccountLevel(fishingLevel, miningLevel, res.nextLevel);
      addNotification(
        uiLang === 'en' ? `🏹 Hunting Level rose to Lv. ${res.nextLevel}! +${Math.round(
          getHuntingRareBonus(res.nextLevel) * 100
        )}% chance of rarities!` : `🏹 Nível de Caça (Hunting) subiu para Nv. ${res.nextLevel}! +${Math.round(
          getHuntingRareBonus(res.nextLevel) * 100
        )}% chance de raridades!`
      );
    }
  };

  const rollWildSpecies = (
    zoneId: string,
    terrain: 'grass' | 'horde' | 'water',
    excludeLegendaries = false,
    rareEncounterMult = 1,
    attractType?: ElementType,
    attractWeightMult = 1
  ) => {
    const zone = WORLD_ZONES[zoneId] || WORLD_ZONES.kanto_pallet;
    let pool = zone.wildPool.filter((w) => {
      if (w.terrain !== terrain) return false;
      if (excludeLegendaries) {
        const sp = POKEMON_SPECIES.find((s) => s.id === w.speciesId);
        if (sp?.rarity === 'legendary') return false;
      }
      return true;
    });
    if (pool.length === 0) pool = zone.wildPool.filter((w) => w.terrain === terrain);
    if (pool.length === 0 && terrain === 'horde') {
      pool = zone.wildPool.filter((w) => w.terrain === 'grass');
    }
    if (pool.length === 0 && terrain === 'water') {
      pool = [
        { speciesId: 129, minLv: 6, maxLv: 15, weight: 75, terrain: 'water' },
        { speciesId: 54, minLv: 8, maxLv: 15, weight: 25, terrain: 'water' },
      ];
    }
    if (pool.length === 0) {
      pool = zone.wildPool.filter((w) => w.terrain !== 'water');
    }
    if (pool.length === 0) {
      pool = zone.wildPool.length > 0
        ? zone.wildPool
        : [{ speciesId: 16, minLv: 3, maxLv: 6, weight: 100, terrain: 'grass' }];
    }

    const weightedPool = pool.map((entry) => {
      const sp = POKEMON_SPECIES.find((s) => s.id === entry.speciesId);
      const rarityFactor = sp ? POKEMON_RARITY_META[sp.rarity].weightFactor : 1;
      const charmBoost = sp && sp.rarity !== 'common' ? rareEncounterMult : 1;
      const typeBoost = attractType && sp?.types.includes(attractType) ? attractWeightMult : 1;
      return {
        entry,
        effectiveWeight: Math.max(0.25, entry.weight * rarityFactor * charmBoost * typeBoost),
      };
    });

    const totalWeight = weightedPool.reduce((acc, item) => acc + item.effectiveWeight, 0);
    let r = Math.random() * totalWeight;
    for (const item of weightedPool) {
      r -= item.effectiveWeight;
      if (r <= 0) return item.entry;
    }
    return pool[0];
  };

  const spawnWildBattle = (terrain: 'grass' | 'horde' | 'water', isOutbreakSpot = false, fromFishing = false) => {
    if (partyRef.current.length === 0) {
      handleEmptyPartyWarning();
      return;
    }
    if (!partyRef.current.some((pk) => pk.stats.hp > 0 && !pk.isEgg)) {
      healAllParty();
      addNotification(uiLang === 'en' ? '🏥 Your team had no energy left and was restored automatically!' : '🏥 Sua equipe estava sem energia e foi restaurada automaticamente!');
      return;
    }
    const leadMon = partyRef.current.find((pk) => !pk.isEgg && pk.stats.hp > 0) || partyRef.current[0];
    const fieldFx = getOverworldFieldEffects(leadMon);

    const shinyActive = hasItem('shinycharm');
    const hunterActive = hasItem('huntercharm');
    const rareActive = hasItem('rarecharm');
    const zoneOutbreak =
      terrain === 'horde' ? activeOutbreaks.find((ob) => ob.zoneId === currentZoneId) : undefined;
    const triggerOutbreak = Boolean(
      zoneOutbreak && (isOutbreakSpot || Math.random() < zoneOutbreak.encounterChance)
    );

    const rareEncounterMult =
      (1 +
        (hunterActive ? 0.25 : 0) +
        (rareActive ? 0.12 : 0) +
        getHuntingRareBonus(huntingLevel) +
        (terrain === 'water' ? Math.min(0.25, Math.max(0, fishingLevel - 1) * 0.0045) : 0)) *
      fieldFx.rareEncounterBonus;
    const outbreakShiny = triggerOutbreak && zoneOutbreak ? zoneOutbreak.shinyBonus : 0;
    const baseShiny = 0.004;
    const shinyOdds =
      baseShiny * (shinyActive ? 1.5 : 1) +
      (hunterActive ? baseShiny * 0.15 : 0) +
      (rareActive ? baseShiny * 0.06 : 0) +
      getHuntingShinyBonus(huntingLevel) +
      fieldFx.shinyFlatBonus +
      outbreakShiny;
    const haOdds = 0.025 + (hunterActive ? 0.05 : 0) + (rareActive ? 0.04 : 0);

    const baseEntry = rollWildSpecies(
      currentZoneId,
      terrain,
      triggerOutbreak,
      rareEncounterMult,
      fieldFx.attractType,
      fieldFx.attractWeightMult
    );
    const chosenSp = triggerOutbreak && zoneOutbreak
      ? POKEMON_SPECIES.find((s) => s.id === zoneOutbreak.speciesId) || POKEMON_SPECIES[0]
      : POKEMON_SPECIES.find((s) => s.id === baseEntry.speciesId) || POKEMON_SPECIES[0];

    const isSoloLegendary = chosenSp.rarity === 'legendary';
    const count = terrain === 'horde' && !isSoloLegendary ? 3 : 1;
    const minLv = triggerOutbreak && zoneOutbreak ? zoneOutbreak.minLv : baseEntry.minLv;
    const maxLv = triggerOutbreak && zoneOutbreak ? zoneOutbreak.maxLv : baseEntry.maxLv;
    const baseLv = rollWildLevelWithAbility(minLv, maxLv, fieldFx.levelBias);
    // Repel canônico: encontro abaixo do nível do líder é descartado (pesca e outbreak escapam)
    if (!fromFishing && !triggerOutbreak && repelStepsRef.current > 0 && baseLv < leadMon.level) return;

    let syncedAny = false;
    let foundHeldAny = false;
    const enemies: PokemonInstance[] = [];
    for (let i = 0; i < count; i++) {
      const lvJitter = count > 1 ? Math.floor(Math.random() * 3) - 1 : 0;
      const lv = Math.max(2, Math.min(100, baseLv + lvJitter));
      const isShiny = Math.random() < shinyOdds;
      const isHA = Math.random() < haOdds;
      const syncNature =
        fieldFx.synchronizeNature && Math.random() < fieldFx.synchronizeChance
          ? fieldFx.synchronizeNature
          : undefined;
      if (syncNature) syncedAny = true;
      const wildHeld = rollWildHeldItem(chosenSp, fieldFx.wildHeldItemChance);
      if (wildHeld) foundHeldAny = true;

      const inst = createPokemonInstance(chosenSp, lv, {
        shiny: isShiny,
        hiddenAbility: isHA,
        nature: syncNature,
      });
      // Transiente: só neste encontro — vira o selo "S" branco ao lado do nome.
      if (syncNature) inst.natureSynced = true;
      // Formas de spawn: Meowstic♀ (Competitive), Pyroar♀, Shellos/Gastrodon East (Veilstone), estações (Deerling/Sawsbuck), tamanhos (Pumpkaboo/Gourgeist)
      let finalInst: PokemonInstance = inst;
      if (finalInst.speciesId === 678 && derivedGender(finalInst) === 'female') {
        finalInst = applyAlternateForm(finalInst, ALTERNATE_FORM_META[10025] ?? null);
      } else if (finalInst.speciesId === 668 && derivedGender(finalInst) === 'female') {
        finalInst = applyAlternateForm(finalInst, ALTERNATE_FORM_META[10551] ?? null);
      } else if ((finalInst.speciesId === 422 || finalInst.speciesId === 423) && currentZoneId === 'sinnoh_veilstone') {
        finalInst = applyAlternateForm(finalInst, ALTERNATE_FORM_META[finalInst.speciesId === 422 ? 10039 : 10040] ?? null);
      } else if (finalInst.speciesId === 585 || finalInst.speciesId === 586) {
        const monthNow = new Date().getMonth();
        const isDeerling = finalInst.speciesId === 585;
        const seasonFormId = monthNow >= 11 || monthNow <= 1 ? (isDeerling ? 10070 : 10073) : monthNow <= 4 ? null : monthNow <= 7 ? (isDeerling ? 10068 : 10071) : (isDeerling ? 10069 : 10072);
        if (seasonFormId) finalInst = applyAlternateForm(finalInst, ALTERNATE_FORM_META[seasonFormId] ?? null);
      } else if (finalInst.speciesId === 710 || finalInst.speciesId === 711) {
        let hashSize = 0;
        for (let ci = 0; ci < finalInst.uid.length; ci++) hashSize = (hashSize * 31 + finalInst.uid.charCodeAt(ci)) >>> 0;
        const sizeRoll = (hashSize % 100) / 100;
        const sizeFormId = finalInst.speciesId === 710
          ? sizeRoll < 0.5 ? null : sizeRoll < 0.7 ? 10027 : sizeRoll < 0.9 ? 10028 : 10029
          : sizeRoll < 0.5 ? null : sizeRoll < 0.7 ? 10030 : sizeRoll < 0.9 ? 10031 : 10032;
        if (sizeFormId) finalInst = applyAlternateForm(finalInst, ALTERNATE_FORM_META[sizeFormId] ?? null);
      }
      enemies.push(wildHeld ? { ...finalInst, heldItem: wildHeld } : finalInst);
    }

    const huntEncExp = getHuntingEncounterExp(enemies, {
      isHorde: count > 1,
      isOutbreak: triggerOutbreak,
    });
    addHuntingExp(huntEncExp);
    if (terrain === 'water') {
      addFishingExp(getFishingHookExp(enemies, bestRod.tier));
    }

    const rarityLabel = POKEMON_RARITY_META[chosenSp.rarity].label;
    if (isSoloLegendary) {
      sound.playShiny();
      addNotification(uiLang === 'en' ? `⚡ Rare Legendary Encounter! ${chosenSp.name} appeared! (+${huntEncExp} EXP Hunting)` : `⚡ Encontro Lendário Raro! ${chosenSp.name} apareceu! (+${huntEncExp} EXP Caça)`);
    } else if (enemies.some((e) => e.shiny)) {
      sound.playShiny();
      addNotification(uiLang === 'en' ? `A ${chosenSp.name} SHINY appeared${count > 1 ? ' in the horde!' : '!'} (+${huntEncExp} EXP Hunting)` : `Um ${chosenSp.name} SHINY apareceu${count > 1 ? ' na horda!' : '!'} (+${huntEncExp} EXP Caça)`);
    } else if (triggerOutbreak && zoneOutbreak) {
      sound.playEncounter();
      addNotification(uiLang === 'en' ? `🔥 3h Outbreak! A horde of 3× ${chosenSp.name} (${rarityLabel}) appeared!` : `🔥 Outbreak de 3h! Uma horda de 3× ${chosenSp.name} (${rarityLabel}) surgiu!`);
    } else if (fieldFx.attractType && chosenSp.types.includes(fieldFx.attractType)) {
      addNotification(uiLang === 'en' ? `[${fieldFx.leadAbility}] Attracted ${chosenSp.name} (${fieldFx.attractType})!` : `[${fieldFx.leadAbility}] Atraíu ${chosenSp.name} (${fieldFx.attractType})!`);
    } else if (syncedAny && fieldFx.synchronizeNature) {
      addNotification(uiLang === 'en' ? `[Synchronize] ${chosenSp.name} appeared with nature ${fieldFx.synchronizeNature}!` : `[Synchronize] ${chosenSp.name} apareceu com natureza ${fieldFx.synchronizeNature}!`);
    } else if (foundHeldAny && (fieldFx.leadAbility === 'Compound Eyes' || fieldFx.leadAbility === 'Super Luck')) {
      addNotification(uiLang === 'en' ? `[${fieldFx.leadAbility}] ${chosenSp.name} is holding an item!` : `[${fieldFx.leadAbility}] ${chosenSp.name} está segurando um item!`);
    }

    setActiveBattle({
      mode: isSoloLegendary ? 'wild' : terrain === 'horde' ? 'horde' : 'wild',
      terrain,
      title: isSoloLegendary
        ? uiLang === 'en' ? `Legendary · ${chosenSp.name}` : `Lendário · ${chosenSp.name}`
        : count > 1
        ? triggerOutbreak
          ? `Outbreak 3h · 3× ${chosenSp.name} (${rarityLabel})`
          : uiLang === 'en' ? `Horde · 3× ${chosenSp.name} (${rarityLabel})` : `Horda · 3× ${chosenSp.name} (${rarityLabel})`
        : terrain === 'water'
        ? uiLang === 'en' ? `Aquatic · ${chosenSp.name} (${rarityLabel})` : `Aquático · ${chosenSp.name} (${rarityLabel})`
        : uiLang === 'en' ? `Wild · ${chosenSp.name} (${rarityLabel})` : `Selvagem · ${chosenSp.name} (${rarityLabel})`,
      enemies,
      currentEnemyIndex: 0,
      rewardMoney: enemies.reduce((sum, e) => sum + wildCashForLevel(e.level), 0) * (isSoloLegendary ? 3 : 1),
    });
  };

  const handleInteractNpc = (npc: MapNpc) => {
    if (npc.id === 'ss_anne_captain' && !hasItem('hm01')) {
      grantItem('hm01', 1);
      sound.playBadge();
      addNotification(uiLang === 'en' ? '💽 Received HM01 · Cut (Reusable) from the S.S. Anne Captain!' : '💽 Recebeu HM01 · Cut (Reutilizável) do Capitão do S.S. Anne!');
      setDialogue({
        speaker: npc.name,
        lines: [
          ...npc.dialogue,
          uiLang === 'en' ? 'Take HM01 (Cut)! HMs are reusable discs in your Bag that never disappear after teaching your Pokémon.' : 'Receba a HM01 (Cut)! HMs são discos reutilizáveis na Mochila que nunca somem após ensinar seus Pokémon.',
        ],
        index: 0,
      });
      return;
    }
    // 1ª viagem às Ilhas Sevii (canônico FRLG): Bill leva de barco de
    // Cinnabar → One Island depois da Insígnia Vulcão (Blaine).
    if (npc.id === 'cin_bill_sevii') {
      if (badges.length < 7) {
        setDialogue({
          speaker: npc.name,
          lines: [uiLang === 'en' ? 'Come back when you have the Volcano Badge (Blaine)! Then my ship sails to the Sevii Islands.' : 'Volte quando tiver a Insígnia Vulcão (Blaine)! Aí meu barco parte para as Ilhas Sevii.'],
          index: 0,
        });
        return;
      }
      sound.playHeal();
      setDialogue({
        speaker: npc.name,
        lines: [
          ...npc.dialogue,
          uiLang === 'en' ? 'Come aboard! Our first stop is Island 1 — the Pokémon Network Center is waiting for you.' : 'Suba a bordo! Nossa primeira parada é a Ilha 1 — o Centro de Rede Pokémon está esperando por você.',
        ],
        index: 0,
        onComplete: () => {
          setActiveInteriorZone(null);
          setMountMode('walk');
          setCurrentZoneId('sevii_one_island');
          setPlayerPos({ x: 15, y: 17 });
          addNotification(uiLang === 'en' ? '⛴️ Bill took you by boat to Island 1 (One Island)!' : '⛴️ Bill te levou de barco até a Ilha 1 (One Island)!');
        },
      });
      return;
    }
    // Gift genérico de item-chave (ex.: Tri-Pass de Celio, HM06 do Ember Spa).
    if (npc.giftItemId && !hasItem(npc.giftItemId)) {
      grantItem(npc.giftItemId, 1);
      sound.playBadge();
      addNotification(uiLang === 'en' ? `🎁 ${npc.name} gave you a key item!` : `🎁 ${npc.name} entregou um item-chave para você!`);
      setDialogue({
        speaker: npc.name,
        lines: [...npc.dialogue, ...(npc.giftDialogue || [])],
        index: 0,
      });
      return;
    }
    if (npc.role === 'nurse' || npc.healsParty) {
      healAllParty();
      // Curar no Centro Pokémon = registra checkpoint (último PC usado).
      if (activeInteriorZone && activeInteriorZone.parentZoneId && activeInteriorZone.returnPos) {
        rememberPokeCenter({
          zoneId: activeInteriorZone.parentZoneId,
          x: activeInteriorZone.returnPos.x,
          y: activeInteriorZone.returnPos.y,
        });
      } else {
        rememberPokeCenter({ zoneId: currentZoneId, x: playerPos.x, y: playerPos.y });
      }
      setDialogue({ speaker: npc.name, lines: npc.dialogue, index: 0 });
      return;
    }
    if (npc.role === 'mart' || npc.role === 'market') {
      setActiveModal('market');
      return;
    }
    if (npc.role === 'casino') {
      setActiveModal('casino_prizes');
      return;
    }
    if (npc.role === 'event_warden') {
      setActiveModal('events');
      return;
    }
    if (
      npc.role === 'move_tutor' ||
      npc.role === 'egg_tutor' ||
      npc.role === 'move_relearner' ||
      npc.role === 'move_deleter' ||
      npc.role === 'nature_expert' ||
      npc.role === 'travel_boat' ||
      npc.role === 'travel_train' ||
      npc.role === 'daycare' ||
      npc.role === 'fossil_reviver' ||
      npc.role === 'relic_buyer'
    ) {
      sound.playClick();
      setActiveModal(npc.role);
      return;
    }

    const profOffer = Object.values(REGIONAL_STARTER_OFFERS).find((o) => o.professorId === npc.id);
    if (profOffer) {
      if (!claimedRegionStarters.includes(profOffer.region)) {
        setDialogue({
          speaker: npc.name,
          lines: [
            profOffer.region === 'kanto'
              ? uiLang === 'en' ? 'Hello! Welcome to my Lab! Choose one of these 4 starter Pokémon to begin your adventure!' : 'Olá! Bem-vindo ao meu Laboratório! Escolha um destes 4 Pokémon iniciais para iniciar sua aventura!'
              : uiLang === 'en' ? `Great to see you in ${profOffer.region.toUpperCase()}! I set aside 3 regional starters to strengthen your journey!` : `Que ótimo encontrar você em ${profOffer.region.toUpperCase()}! Separei 3 iniciais regionais para fortalecer sua jornada!`,
          ],
          index: 0,
          onComplete: () => setActiveStarterOffer(profOffer),
        });
        return;
      }
      setDialogue({
        speaker: npc.name,
        lines: [
          uiLang === 'en' ? `You already chose your partner from ${profOffer.region.toUpperCase()}! Keep catching new species to complete all 809 Pokédex entries!` : `Você já escolheu seu parceiro de ${profOffer.region.toUpperCase()}! Continue capturando novas espécies para completar as 809 entradas da Pokédex!`,
        ],
        index: 0,
      });
      return;
    }

    // Anunciante de Evento Sazonal (todos os Centros Pokémon): abre o modal de eventos
    // (altares de lendário têm role 'event' também — passam direto pro ramo do altar abaixo)
    if (npc.role === 'event' && !findLegendaryByAltar(npc.id)) {
      const activeEv = getActiveSeasonalEvent();
      sound.playClick();
      if (activeEv) {
        setDialogue({
          speaker: npc.name,
          lines: [
            ...(settings.uiLanguage === 'en' && activeEv.introLinesEn ? activeEv.introLinesEn : activeEv.introLines),
            settings.uiLanguage === 'en'
              ? 'I\'ll open the event panel — claim your gift and happy hunting!'
              : uiLang === 'en' ? 'I will open the event panel — claim your gift and happy hunting!' : 'Vou abrir o painel do evento — resgate seu presente e boa caçada!',
          ],
          index: 0,
          onComplete: () => setActiveModal('events'),
        });
      } else {
        const nextEv = getNextSeasonalEvent();
        const days = nextEv ? daysUntilSeasonalEvent(nextEv) : 0;
        setDialogue({
          speaker: npc.name,
          lines: [
            uiLang === 'en' ? '🎉 Seasonal events happen here at Pokémon Centers!' : '🎉 Eventos sazonais acontecem aqui nos Centros Pokémon!',
            nextEv
              ? uiLang === 'en' ? `No event active right now. The next one is ${nextEv.icon} ${nextEv.name} (${nextEv.windowLabel}) — ${days} day${days === 1 ? '' : 's'} away!` : `Nenhum evento ativo agora. O próximo é ${nextEv.icon} ${nextEv.name} (${nextEv.windowLabel}) — faltam ${days} dia${days === 1 ? '' : 's'}!`
              : uiLang === 'en' ? 'Come back anytime: new events arrive every season!' : 'Volte sempre: novos eventos chegam a cada estação!',
          ],
          index: 0,
          onComplete: () => setActiveModal('events'),
        });
      }
      return;
    }

    // Altar de lendário de evento sazonal: quest = N espécies da caça capturadas; lendário capturável
    const altarFound = findLegendaryByAltar(npc.id);
    if (altarFound) {
      const { ev, leg } = altarFound;
      if (!isSeasonalEventActive(ev)) {
        setDialogue({
          speaker: npc.name,
          lines: [uiLang === 'en' ? `${ev.icon} The magic of ${ev.shortName} has passed... The seal sleeps until the next edition of the event.` : `${ev.icon} A magia do ${ev.shortName} passou... O selo dorme até a próxima edição do evento.`],
          index: 0,
        });
        return;
      }
      if (caughtSpeciesIds.includes(leg.speciesId)) {
        setDialogue({
          speaker: npc.name,
          lines: [uiLang === 'en' ? `The altar is calm. The ${leg.name} is already traveling with you — take good care of it! ✨` : `O altar está tranquilo. O ${leg.name} já segue com você — cuide bem dele! ✨`],
          index: 0,
        });
        return;
      }
      const huntIds = leg.huntSpeciesIds ?? ev.huntSpeciesIds;
      const goal = leg.dexGoal ?? ev.dexGoal;
      const progress = countEventSpecies(caughtSpeciesIds, huntIds);
      const huntName =
        (leg.zoneId && WORLD_ZONES[leg.zoneId]?.name) || (ev.huntZoneId && WORLD_ZONES[ev.huntZoneId]?.name) || (uiLang === 'en' ? 'event region' : 'região do evento');
      const requiresName = leg.requiresSpeciesId
        ? POKEMON_SPECIES.find((s) => s.id === leg.requiresSpeciesId)?.name
        : undefined;
      const chainLocked = !!leg.requiresSpeciesId && !caughtSpeciesIds.includes(leg.requiresSpeciesId);
      if (chainLocked || progress < goal) {
        sound.playHit();
        setDialogue({
          speaker: npc.name,
          lines: [
            chainLocked
              ? uiLang === 'en' ? `The greater seal resists... First awaken and catch the previous ${requiresName} from this region.` : `O selo maior resiste... Primeiro desperte e capture o ${requiresName} anterior desta região.`
              : uiLang === 'en' ? `The seal resists... You caught ${progress}/${goal} species from ${huntName}.` : `O selo resiste... Você capturou ${progress}/${goal} espécies de ${huntName}.`,
            uiLang === 'en' ? `Hunt the Pokémon from ${huntName} and come back when you complete the collection to awaken the ${leg.name}!` : `Cace os Pokémon de ${huntName} e volte quando completar a coleção para despertar o ${leg.name}!`,
          ],
          index: 0,
        });
        return;
      }
      sound.playEncounter();
      setDialogue({
        speaker: npc.name,
        lines: [uiLang === 'en' ? `✨ The seal breaks! The ${leg.name} awakens before you! (Lv.${leg.level})` : `✨ O selo se parte! O ${leg.name} desperta diante de você! (Nv.${leg.level})`, uiLang === 'en' ? `Catch it to complete the ${ev.name}!` : `Capture-o para completar o ${ev.name}!`],
        index: 0,
        onComplete: () => {
          const sp = POKEMON_SPECIES.find((s) => s.id === leg.speciesId) || POKEMON_SPECIES[0];
          const legendaryMon = createPokemonInstance(sp, leg.level, { perfectIvs: true, ot: uiLang === 'en' ? 'Event Altar' : 'Altar do Evento' });
          setActiveBattle({
            mode: 'wild',
            title: uiLang === 'en' ? `${leg.name} · Legendary of the ${ev.name}` : `${leg.name} · Lendário do ${ev.name}`,
            enemies: [legendaryMon],
            currentEnemyIndex: 0,
            rewardMoney: 4000,
          });
        },
      });
      return;
    }

    // BOSS Lendário (sistema único): altar exige TODAS as insígnias + Pokémon Nv.100.
    const legendaryBossCfg = LEGENDARY_BOSS_CONFIGS[npc.id];
    if (legendaryBossCfg) {
      const cfg = legendaryBossCfg;
      const hasAllBadges = badges.length >= BADGES.length;
      const hasMaxLevel = partyRef.current.some((p) => !p.isEgg && p.level >= 100);
      if (!hasAllBadges || !hasMaxLevel) {
        sound.playHit();
        setDialogue({
          speaker: npc.name,
          lines: [
            !hasAllBadges
              ? uiLang === 'en' ? `The altar barrier resists... You have ${badges.length}/${BADGES.length} badges. Only with ALL badges does the seal open.` : `A barreira do altar resiste... Você tem ${badges.length}/${BADGES.length} insígnias. Só com TODAS as insígnias o selo se abre.`
              : uiLang === 'en' ? `The seal demands more power... Have at least one Pokémon at Lv.100 to challenge ${cfg.displayName}.` : `O selo exige mais poder... Tenha ao menos um Pokémon no Nv.100 para desafiar ${cfg.displayName}.`,
            uiLang === 'en' ? 'Come back when you are worthy. The legendary knows no mercy.' : 'Volte quando estiver digno. O lendário não conhece piedade.',
          ],
          index: 0,
        });
        return;
      }
      const wins = getLegendaryBossWins(cfg);
      sound.playClick();
      setDialogue({
        speaker: npc.name,
        lines: [
          uiLang === 'en' ? `${cfg.displayName} awakens! (Lv.100 · recorded wins: ${wins})` : `${cfg.displayName} desperta! (Nv.100 · vitórias registradas: ${wins})`,
          wins >= 30
            ? uiLang === 'en' ? `The altar is saturated with energy... there is a chance a ${cfg.eggDisplayName.toUpperCase()} will hatch in this battle!` : `O altar está saturado de energia... há chance de nascer um ${cfg.eggDisplayName.toUpperCase()} nesta batalha!`
            : uiLang === 'en' ? `After 30 wins the altar may generate a ${cfg.eggDisplayName}. Remaining: ${Math.max(0, 30 - wins)}.` : `Após 30 vitórias o altar pode gerar um ${cfg.eggDisplayName}. Faltam ${Math.max(0, 30 - wins)}.`,
        ],
        index: 0,
        onComplete: () => {
          sound.playEncounter();
          const sp = POKEMON_SPECIES.find((s) => s.id === cfg.speciesId) || POKEMON_SPECIES[0];
          const bossMon = createPokemonInstance(sp, 100, { perfectIvs: true, ot: cfg.displayName });
          bossMon.stats.maxHp = Math.floor(bossMon.stats.maxHp * 1.5);
          bossMon.stats.hp = bossMon.stats.maxHp;
          setActiveBattle({
            mode: 'boss',
            title: cfg.title,
            enemies: [bossMon],
            currentEnemyIndex: 0,
            npcId: cfg.npcId,
            rewardMoney: 25000,
            rewardGems: 250,
            noCatch: true,
          });
        },
      });
      return;
    }


    // Pescador de Vermilion: entrega a Old Rod UMA vez na história (como no original).
    if (npc.id === 'verm_fisherman') {
      if (!hasItem('oldrod')) {
        grantItem('oldrod', 1);
        sound.playShiny();
        setDialogue({
          speaker: npc.name,
          lines: [
            uiLang === 'en' ? 'Well, a trainer! Take my old rod — I caught plenty of Magikarp with it.' : 'Ora, um treinador! Pegue minha velha vara — pesquei muitos Magikarp com ela.',
            uiLang === 'en' ? '🎣 You received the Old Rod! Go to the water edge (blue tile) and press [F] to fish. Fishing raises your Fishing Level!' : '🎣 Você recebeu a Old Rod! Vá até a beira da água (tile azul) e pressione [F] para pescar. Pescar sobe seu Nível de Pesca!',
          ],
          index: 0,
        });
      } else {
        setDialogue({
          speaker: npc.name,
          lines: [uiLang === 'en' ? 'Got the rod, huh? Find calm waters and press [F]. Happy fishing!' : 'A vara está com você, hein? Ache águas tranquilas e pressione [F]. Boa pescaria!'],
          index: 0,
        });
      }
      return;
    }

    // Picareteiro do Mt. Moon: vende a primeira picareta ($3.000). Tiers superiores por forja.
    if (npc.id === 'mtmoon_pickaxe_vendor') {
      const PICKAXE_PRICE = 3000;
      if (hasItem('pickaxe') || hasItem('steelpickaxe') || hasItem('platinumpickaxe') || hasItem('masterpickaxe')) {
        setDialogue({
          speaker: npc.name,
          lines: [uiLang === 'en' ? 'Got a pickaxe already, huh? Go mine in CAVES — crystals on open routes cannot stand the sun!' : 'Já tem picareta, hein? Vá minerar nas CAVERNAS — nas rotas abertas não tem cristal que aguente o sol!'],
          index: 0,
        });
      } else if (pokedollars >= PICKAXE_PRICE) {
        setPokedollars((p) => p - PICKAXE_PRICE);
        grantItem('pickaxe', 1);
        sound.playShiny();
        setDialogue({
          speaker: npc.name,
          lines: [
            uiLang === 'en' ? `Deal closed! -$${PICKAXE_PRICE.toLocaleString()}` : `Negócio fechado! -$${PICKAXE_PRICE.toLocaleString()}`,
            uiLang === 'en' ? '⛏️ You received the Crystal Pickaxe! In caves, press [E] in front of crystals (*) to mine and raise your Mining Level!' : '⛏️ Você recebeu a Crystal Pickaxe! Nas cavernas, pressione [E] diante dos cristais (*) para minerar e subir seu Nível de Mineração!',
          ],
          index: 0,
        });
      } else {
        setDialogue({
          speaker: npc.name,
          lines: [
            uiLang === 'en' ? `My Crystal Pickaxe costs $${PICKAXE_PRICE.toLocaleString()}... you have $${pokedollars.toLocaleString()}.` : `Minha Crystal Pickaxe custa $${PICKAXE_PRICE.toLocaleString()}... você tem $${pokedollars.toLocaleString()}.`,
            uiLang === 'en' ? 'Win battles in the galleries and come back with full pockets!' : 'Venče batalhas nas galerias e volte com o bolso cheio!',
          ],
          index: 0,
        });
      }
      return;
    }

    const alreadyDefeated = defeatedNpcs.includes(npc.id);
    const isLeagueChallenge = npc.role === 'elite_four' || npc.role === 'champion';
    const canChallenge =
      Boolean(npc.team) &&
      (isLeagueChallenge ||
        ((npc.role === 'gym_leader' || npc.role === 'trainer' || npc.role === 'rival') && !alreadyDefeated));

    if (canChallenge && npc.team) {
      if (partyRef.current.length === 0) {
        handleEmptyPartyWarning();
        return;
      }
      const npcMinLevel = Math.min(...npc.team.map((t) => t.level));
      const highestPartyLevel = partyRef.current.reduce(
        (maxLv, mon) => Math.max(maxLv, mon.level),
        0
      );
      if ((npc.role === 'gym_leader' || isLeagueChallenge) && npcMinLevel >= 10 && highestPartyLevel < npcMinLevel) {
        sound.playHit();
        setDialogue({
          speaker: npc.name,
          lines: [
            uiLang === 'en' ? `Wait! My team is high level (minimum Lv.${npcMinLevel}).` : `Espere! Minha equipe é de alto nível (mínimo Nv.${npcMinLevel}).`,
            uiLang === 'en' ? `Level up at least one Pokémon to Level ${npcMinLevel} before challenging me! (Your current highest level: Lv.${highestPartyLevel}).` : `Fortaleça pelo menos um Pokémon até o Nível ${npcMinLevel} antes de me desafiar! (Seu maior nível atual: Nv.${highestPartyLevel}).`,
          ],
          index: 0,
        });
        return;
      }
      // Batalhas canônicas: nunca 4v1 — treinadores são sempre 1x1 sequencial (nunca isDouble com 4+ em campo).
      setDialogue({
        speaker: npc.name,
        lines: npc.dialogue,
        index: 0,
        onComplete: () => {
          sound.playEncounter();
          const teamInstances = npc.team!.map((slot) => {
            const sp = POKEMON_SPECIES.find((s) => s.id === slot.speciesId) || POKEMON_SPECIES[0];
            const inst = createPokemonInstance(sp, slot.level, {
              shiny: slot.shiny,
              perfectIvs: npc.role === 'gym_leader' || isLeagueChallenge,
              ot: npc.name,
            });
            if (slot.moves && slot.moves.length > 0) {
              const resolved = slot.moves
                .map((id) => (ALL_MOVES as Record<string, Move | undefined>)[id])
                .filter((m): m is Move => Boolean(m))
                .slice(0, 4)
                .map((m) => ({ ...m }));
              if (resolved.length > 0) inst.moves = resolved;
            }
            return inst;
          });
          setActiveBattle({
            mode: npc.role === 'gym_leader' || isLeagueChallenge ? 'gym' : 'trainer',
            title:
              npc.role === 'champion'
                ? uiLang === 'en' ? `♛ Champion · ${npc.name}` : `♛ Campeão · ${npc.name}`
                : npc.role === 'elite_four'
                ? `⚔️ Elite Four · ${npc.name}`
                : npc.role === 'gym_leader'
                ? uiLang === 'en' ? `Gym · ${npc.name}` : `Ginásio · ${npc.name}`
                : npc.role === 'rival'
                ? `Rival · ${npc.name}`
                : uiLang === 'en' ? `Challenger ${npc.name}` : `Desafiante ${npc.name}`,
            enemies: teamInstances,
            currentEnemyIndex: 0,
            npcId: npc.id,
            badgeReward: npc.badgeId,
            rewardMoney: npc.rewardMoney || 1000,
            rewardGems: npc.rewardGems || 0,
            // Nunca doubles quebrados (1 jogador ativo vs N inimigos). Treinador = 1x1 sequencial.
          });
        },
      });
      return;
    }

    if (alreadyDefeated && npc.role === 'gym_leader') {
      setDialogue({
        speaker: npc.name,
        lines: [uiLang === 'en' ? 'You already earned my Badge! Head to this region Elite Four or move on to your next destination!' : 'Você já conquistou minha Insígnia! Siga para a Elite Four desta região ou avance para o próximo destino!'],
        index: 0,
      });
      return;
    }

    if (alreadyDefeated && npc.role === 'rival') {
      setDialogue({
        speaker: npc.name,
        lines: [uiLang === 'en' ? 'You beat me this time, but I will keep training for our next encounter!' : 'Você me superou desta vez, mas vou continuar treinando para o nosso próximo encontro!'],
        index: 0,
      });
      return;
    }

    setDialogue({ speaker: npc.name, lines: npc.dialogue, index: 0 });
  };

  const handlePickBerry = (x: number, y: number) => {
    const key = `${currentZoneId}:${x},${y}`;
    if (pickedBerries.includes(key)) return;
    sound.playHeal();
    setPickedBerries((prev) => [...prev, key]);
    const harvestCount = 2 + Math.floor(Math.random() * 2);
    const picked = rollHarvestBerries(harvestCount);
    const counts = new Map<string, { name: string; count: number }>();
    picked.forEach((b) => {
      grantItem(b.id, 1);
      const cur = counts.get(b.id);
      counts.set(b.id, { name: b.name, count: (cur?.count || 0) + 1 });
    });
    const summary = Array.from(counts.values())
      .map((entry) => `${entry.count}× ${entry.name}`)
      .join(', ');
    addNotification(uiLang === 'en' ? `🍒 Harvested fresh Berries: ${summary}!` : `🍒 Colheu Berries frescas: ${summary}!`);
  };

  const handleClearTile = (x: number, y: number) => {
    const key = `${currentZoneId}:${x},${y}`;
    if (clearedTiles.includes(key)) return;
    sound.playClick();
    setClearedTiles((prev) => [...prev, key]);
  };

  const handlePushBoulder = (fromX: number, fromY: number, toX: number, toY: number) => {
    const prefix = `${currentZoneId}:`;
    setBoulderPositions((prev) => {
      const next = { ...prev };
      // A chave sempre aponta para o tile ORIGINAL da pedra no mapa,
      // para que o tile de origem seja liberado (fique "vazado") após o empurrão.
      let originKey = `${prefix}${fromX},${fromY}`;
      for (const k of Object.keys(next)) {
        if (!k.startsWith(prefix)) continue;
        const v = next[k];
        if (v && v.x === fromX && v.y === fromY) {
          originKey = k;
          break;
        }
      }
      next[originKey] = { x: toX, y: toY };
      return next;
    });
    sound.playClick();
  };

  const handleMineOre = (x: number, y: number) => {
    const activeZoneId = activeInteriorZone?.id || currentZoneId;
    const key = `${activeZoneId}:${x},${y}`;
    if ((oreCooldowns[key] || 0) > Date.now()) return;

    const specialKind = specialOreNodes[key] || null;
    const tier = getOreTierForNode(activeZoneId, x, y, miningLevel, specialKind);
    const pickaxe = getBestPickaxe(inventory);

    if (specialKind) {
      sound.playShiny();
    } else {
      sound.playMine();
    }

    // 1-minute cooldown to regenerate ore node
    setOreCooldowns((prev) => ({ ...prev, [key]: Date.now() + ORE_RESPAWN_MS }));
    setSpecialOreNodes((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });

    const nextLv = addMiningExp(tier.expReward) ?? miningLevel;

    const fieldFx = getOverworldFieldEffects(partyRef.current[0]);
    const greed = (hasItem('greedcharm') ? 1.25 : 1) * fieldFx.miningBonusMult * pickaxe.dropMultiplier;
    const oreQty = Math.random() < pickaxe.doubleDropChance ? 2 : 1;
    const isLunarCave = currentZoneId.includes('moon') || currentZoneId.includes('coronet');
    const isVolcano = currentZoneId.includes('cinnabar') || currentZoneId.includes('sootopolis');

    grantItem(tier.oreItemId, oreQty);

    if (specialKind === 'diamond') {
      const cash = Math.round((tier.baseMoney + nextLv * 700) * greed);
      const gemGain = Math.round(tier.baseGems * pickaxe.dropMultiplier);
      setPokedollars((p) => p + cash);
      setGems((g) => g + gemGain);
      grantItem('starpiece', 1);
      if (Math.random() < 0.6) grantItem('metalcoat', 1);
      if (Math.random() < 0.35) grantItem('abilitypatch', 1);
      addNotification(
        uiLang === 'en' ? `💎 DIAMOND STONE! +${oreQty}× Pure Diamond, +$${cash.toLocaleString()}, +${gemGain} Gems, +1 Star Piece (+${tier.expReward} EXP)!` : `💎 PEDRA DE DIAMANTE! +${oreQty}× Diamante Puro, +$${cash.toLocaleString()}, +${gemGain} Gemas, +1 Star Piece (+${tier.expReward} EXP)!`
      );
      return;
    }

    if (specialKind === 'golden') {
      const cash = Math.round((tier.baseMoney + nextLv * 550) * greed);
      const gemGain = Math.round(tier.baseGems * pickaxe.dropMultiplier);
      setPokedollars((p) => p + cash);
      setGems((g) => g + gemGain);
      grantItem('starpiece', 1);
      if (Math.random() < 0.5) grantItem('metalcoat', 1);
      if (Math.random() < 0.18) grantItem('bottlecap', 1);
      addNotification(
        uiLang === 'en' ? `🌟 GOLDEN STONE! +${oreQty}× Pure Golden Ore, +$${cash.toLocaleString()}, +${gemGain} Gems, +1 Star Piece (+${tier.expReward} EXP)!` : `🌟 PEDRA DOURADA! +${oreQty}× Ouro Dourado Puro, +$${cash.toLocaleString()}, +${gemGain} Gemas, +1 Star Piece (+${tier.expReward} EXP)!`
      );
      return;
    }

    const cashGain = Math.round((tier.baseMoney + nextLv * 120) * greed * (0.7 + Math.random() * 0.45));
    const gemGain = Math.round(tier.baseGems * pickaxe.dropMultiplier * (0.55 + Math.random() * 0.5));
    setPokedollars((p) => p + cashGain);
    setGems((g) => g + gemGain);

    const roll = Math.random();
    let bonusLabel = '';
    if (nextLv >= 3 && roll < 0.16) {
      grantItem('metalcoat', 1);
      bonusLabel = ' + 1× Metal Coat';
    } else if (nextLv >= 5 && roll < 0.3) {
      grantItem('starpiece', 1);
      bonusLabel = ' + 1× Star Piece';
    } else if (roll < 0.48) {
      const preferredStone = isLunarCave
        ? 'moonstone'
        : isVolcano
        ? 'firestone'
        : ['firestone', 'waterstone', 'thunderstone', 'leafstone', 'moonstone'][Math.floor(Math.random() * 5)];
      grantItem(preferredStone, 1);
      bonusLabel = uiLang === 'en' ? ' + Evolution Stone' : ' + Pedra Evolutiva';
    } else if (nextLv >= 8 && roll < 0.58) {
      grantItem('rarecandy', 1);
      bonusLabel = ' + 1× Rare Candy';
    } else if (roll < 0.72) {
      grantItem('ultraball', 2);
      bonusLabel = ' + 2× Ultra Ball';
    }

    addNotification(
      uiLang === 'en' ? `⛏️ [${tier.name}] +${oreQty}× ${tier.oreItemName}, +$${cashGain.toLocaleString()}, +${gemGain} Gems (+${tier.expReward} EXP)${bonusLabel}!` : `⛏️ [${tier.name}] +${oreQty}× ${tier.oreItemName}, +$${cashGain.toLocaleString()}, +${gemGain} Gemas (+${tier.expReward} EXP)${bonusLabel}!`
    );
  };

  const handleEnterBuilding = (b: MapBuilding) => {
    if (currentZoneId === 'kanto_vermilion' && b.id === 'ver_tournament_arena') {
      sound.playCatchSuccess();
      setVermilionModalMode('arena');
      setActiveModal('vermilion_tournaments');
      addNotification(uiLang === 'en' ? '🏆 Entered the Vermilion Tournament Arena!' : '🏆 Entrou na Arena de Torneios de Vermilion!');
      return;
    }
    const outdoorZone = WORLD_ZONES[currentZoneId] || WORLD_ZONES.kanto_pallet;
    // Torre Sprout (Violet/Johto): multi-andar com monges — entra na 1F.
    if (b.id === 'vio_house' && WORLD_ZONES['johto_sprout_tower_1f']) {
      sound.playStep();
      setActiveInteriorZone(null);
      setCurrentZoneId('johto_sprout_tower_1f');
      setPlayerPos({ x: 6, y: 9 });
      if (mountMode === 'bike') setMountMode('walk');
      addNotification(uiLang === 'en' ? `🌱 Entered Sprout Tower` : `🌱 Entrou em Torre Sprout`);
      return;
    }
    // Silph Co. (prédio multi-andar Saffron): entra na 1F.
    if (b.id === 'saf_silph' && WORLD_ZONES['kanto_silph_co_1f']) {
      sound.playStep();
      setActiveInteriorZone(null);
      setCurrentZoneId('kanto_silph_co_1f');
      setPlayerPos({ x: 6, y: 9 });
      if (mountMode === 'bike') setMountMode('walk');
      addNotification(uiLang === 'en' ? `🏢 Entered Silph Co.` : `🏢 Entrou em Silph Co.`);
      return;
    }
    // Dept. Store de Celadon: 4 andares como zonas próprias.
    if (b.id === 'cel_mart' && WORLD_ZONES['kanto_dept_1f']) {
      sound.playStep();
      setActiveInteriorZone(null);
      setCurrentZoneId('kanto_dept_1f');
      setPlayerPos({ x: 8, y: 9 });
      if (mountMode === 'bike') setMountMode('walk');
      addNotification(uiLang === 'en' ? `🏬 Entered Celadon Dept. Store` : `🏬 Entrou na Dept. Store Celadon`);
      return;
    }
    // Farol de Olivine: 4 andares até a Amphy e a Líder Jasmine no topo.
    if (b.id === 'oli_house' && WORLD_ZONES['johto_lighthouse_1f']) {
      sound.playStep();
      setActiveInteriorZone(null);
      setCurrentZoneId('johto_lighthouse_1f');
      setPlayerPos({ x: 6, y: 9 });
      if (mountMode === 'bike') setMountMode('walk');
      addNotification(uiLang === 'en' ? `🗼 Climbed the Olivine Lighthouse` : `🗼 Subiu no Farol Brilhante de Olivine`);
      return;
    }
    // Mansão Pokémon (Cinnabar): 1F/2F/B1F exploráveis como zonas próprias.
    if (b.id === 'cin_mansion' && WORLD_ZONES['kanto_cinnabar_mansion_1f']) {
      sound.playStep();
      setActiveInteriorZone(null);
      setCurrentZoneId('kanto_cinnabar_mansion_1f');
      setPlayerPos({ x: 8, y: 9 });
      if (mountMode === 'bike') setMountMode('walk');
      addNotification(uiLang === 'en' ? `🏚️ Entered the Pokémon Mansion` : `🏚️ Entrou na Mansão Pokémon`);
      return;
    }
    // Loja de Souvenirs de Mahogany: a fachada esconde o QG Rocket no porão.
    if (b.id === 'mah_shop' && WORLD_ZONES['johto_rocket_hq']) {
      sound.playStep();
      setActiveInteriorZone(null);
      setCurrentZoneId('johto_rocket_hq');
      setPlayerPos({ x: 8, y: 11 });
      if (mountMode === 'bike') setMountMode('walk');
      addNotification(uiLang === 'en' ? `🕵️ The "shop" hides stairs behind the counter — Rocket HQ!` : `🕵️ A "loja" esconde escadas atrás do balcão — QG Rocket!`);
      return;
    }
    // Usina Elétrica (Rota 10): interior dedicado com o altar do Zapdos dentro.
    if (b.id === 'r10_power_plant' && WORLD_ZONES['kanto_power_plant']) {
      sound.playStep();
      setActiveInteriorZone(null);
      setCurrentZoneId('kanto_power_plant');
      setPlayerPos({ x: 8, y: 9 });
      if (mountMode === 'bike') setMountMode('walk');
      addNotification(uiLang === 'en' ? `⚡ Entered the Power Plant` : `⚡ Entrou na Usina Elétrica`);
      return;
    }
    // Torre Fantasma multi-andar: entra na 1F como zona própria (não interior genérico).
    if (b.id === 'lav_tower' && WORLD_ZONES['kanto_pokemon_tower_1f']) {
      sound.playStep();
      setActiveInteriorZone(null);
      setCurrentZoneId('kanto_pokemon_tower_1f');
      setPlayerPos({ x: 6, y: 8 });
      if (mountMode === 'bike') setMountMode('walk');
      addNotification(uiLang === 'en' ? `🏰 Entered Ghost Tower · Pokémon Tower` : `🏰 Entrou em Torre Fantasma · Pokémon Tower`);
      return;
    }
    const interior = createBuildingInterior(outdoorZone, b);
    // Centro Pokémon = checkpoint canônico: guarda o ponto de retorno ao sair (último PC usado).
    if (b.kind === 'pokecenter') {
      const rp = interior.zone.returnPos;
      rememberPokeCenter({
        zoneId: outdoorZone.id,
        x: rp ? rp.x : interior.spawnX,
        y: rp ? rp.y : interior.spawnY,
      });
    }
    setActiveInteriorZone(interior.zone);
    setPlayerPos({ x: interior.spawnX, y: interior.spawnY });
    if (mountMode === 'bike') setMountMode('walk');
    addNotification(uiLang === 'en' ? `🚪 Entered ${b.label}` : `🚪 Entrou em ${b.label}`);
  };

  const handlePortalEnter = (
    targetZoneId: string,
    tx: number,
    ty: number,
    requiredBadges = 0,
    requiresItemId?: string
  ) => {
    // Retorno do Esconderijo Rocket para o interior dinâmico do Cassino de Celadon.
    if (targetZoneId === 'int:kanto_celadon:cel_casino') {
      const outdoor = WORLD_ZONES.kanto_celadon;
      const bld = outdoor.buildings.find((b) => b.id === 'cel_casino');
      if (bld) {
        const interior = createBuildingInterior(outdoor, bld);
        sound.playStep();
        setActiveInteriorZone(interior.zone);
        setPlayerPos({ x: tx, y: ty });
        return;
      }
    }
    if (activeInteriorZone && targetZoneId === activeInteriorZone.parentZoneId) {
      const parentZone = WORLD_ZONES[activeInteriorZone.parentZoneId] || WORLD_ZONES.kanto_pallet;
      sound.playStep();
      setActiveInteriorZone(null);
      setPlayerPos({
        x: Math.max(0, Math.min(parentZone.width - 1, tx)),
        y: Math.max(0, Math.min(parentZone.height - 1, ty)),
      });
      return;
    }
    if (badges.length < requiredBadges) {
      sound.playHit();
      addNotification(uiLang === 'en' ? `🔒 Area blocked! Earn ${requiredBadges} Badge(s) to advance.` : `🔒 Área bloqueada! Conquiste ${requiredBadges} Insígnia(s) para avançar.`);
      return;
    }
    if (requiresItemId && !hasItem(requiresItemId)) {
      sound.playHit();
      const itemLabel =
        requiresItemId === 'tri_pass'
          ? 'Tri-Pass'
          : requiresItemId === 'rainbow_pass'
            ? 'Rainbow Pass'
            : requiresItemId.toUpperCase();
      addNotification(uiLang === 'en' ? `🎫 Pass required! You need the ${itemLabel} to cross.` : `🎫 Passagem necessária! Você precisa do ${itemLabel} para atravessar.`);
      return;
    }
    const nextZone = WORLD_ZONES[targetZoneId];
    if (!nextZone) {
      console.warn('Portal target zone not found:', targetZoneId);
      addNotification(uiLang === 'en' ? '⚠️ Destination unavailable right now.' : '⚠️ Destino indisponível no momento.');
      return;
    }
    if (nextZone.requiresSurf) {
      const hm = resolveHmFieldAccessWithLegacy(inventory, party, badges);
      if (!hm.surf) {
        sound.playHit();
        addNotification(uiLang === 'en' ? '🌊 This path is all water! You need Surf (HM03) to cross it.' : '🌊 Este caminho é totalmente aquático! Você precisa de Surf (HM03) para atravessar.');
        return;
      }
      setMountMode('surf');
    } else if (WORLD_ZONES[currentZoneId]?.requiresSurf) {
      setMountMode('walk');
    }
    sound.playStep();
    setActiveInteriorZone(null);
    setCurrentZoneId(targetZoneId);
    setPlayerPos({
      x: Math.max(0, Math.min(nextZone.width - 1, tx)),
      y: Math.max(0, Math.min(nextZone.height - 1, ty)),
    });
    addNotification(uiLang === 'en' ? `🗺️ Entered ${nextZone.name}` : `🗺️ Entrou em ${nextZone.name}`);
    triggerRegionStoryIfNew(nextZone.region);
  };

  const applyExpAndEvs = (
    defeatedEnemies: PokemonInstance[],
    opts?: { isTrainerOrGym?: boolean; isHorde?: boolean; participantUids?: string[] }
  ) => {
    const result = applyExpAndEvsToParty(partyRef.current, defeatedEnemies, {
      isTrainerOrGym: opts?.isTrainerOrGym,
      isHorde: opts?.isHorde,
      hasLuckyEgg: hasItem('luckyegg'),
      participantUids: opts?.participantUids,
    });

    partyRef.current = result.nextParty;
    setParty(result.nextParty);

    if (result.evolvedIds.length > 0) {
      setCaughtSpeciesIds((prev) => Array.from(new Set([...prev, ...result.evolvedIds])));
    }
    if (result.pendingEvolutions && result.pendingEvolutions.length > 0) {
      setPendingEvolution((cur) => cur ?? result.pendingEvolutions[0]);
    }
    if (result.pendingMoveLearns && result.pendingMoveLearns.length > 0) {
      setPendingMoveLearn((cur) => {
        if (cur) { setPendingMoveLearnQueue((q) => [...q, ...result.pendingMoveLearns]); return cur; }
        const [first, ...rest] = result.pendingMoveLearns;
        setPendingMoveLearnQueue(rest);
        return first;
      });
    }

    if (result.notifications.length > 0) {
      addNotification(result.notifications[0]);
    }

    return result;
  };

  const handleCatchPokemon = (enemy: PokemonInstance, defeatedOthers: PokemonInstance[] = [], participantUids?: string[]) => {
    clearBattleSnapshot();
    setRestoreSnap(null);
    const isNewDex = !caughtSpeciesIds.includes(enemy.speciesId);
    const wasFished = activeBattle?.terrain === 'water';
    setCaughtSpeciesIds((prev) => (prev.includes(enemy.speciesId) ? prev : [...prev, enemy.speciesId]));
    const caught: PokemonInstance = {
      ...enemy,
      uid: `caught-${enemy.speciesId}-${Date.now()}`,
      ot: customization.name,
    };
    // Só no encontro: o selo "S" do Synchronize não viaja com o capturado.
    delete caught.natureSynced;
    const expTargets = [enemy, ...defeatedOthers];
    const result = applyExpAndEvsToParty(partyRef.current, expTargets, {
      isHorde: defeatedOthers.length > 0,
      hasLuckyEgg: hasItem('luckyegg'),
      participantUids,
    });

    const nextList = result.nextParty.length < 6 ? [...result.nextParty, caught] : result.nextParty;
    partyRef.current = nextList;
    setParty(nextList);
    if (result.pendingEvolutions && result.pendingEvolutions.length > 0) {
      setPendingEvolution((cur) => cur ?? result.pendingEvolutions[0]);
    }
    if (result.pendingMoveLearns && result.pendingMoveLearns.length > 0) {
      setPendingMoveLearn((cur) => {
        if (cur) { setPendingMoveLearnQueue((q) => [...q, ...result.pendingMoveLearns]); return cur; }
        const [first, ...rest] = result.pendingMoveLearns;
        setPendingMoveLearnQueue(rest);
        return first;
      });
    }

    const huntCatchExp = getHuntingCatchExp(enemy, defeatedOthers, isNewDex);
    addHuntingExp(huntCatchExp);
    const fishCatchExp = wasFished
      ? getFishingCatchExp(enemy, defeatedOthers, bestRod.tier, isNewDex)
      : 0;
    if (fishCatchExp > 0) {
      addFishingExp(fishCatchExp);
    }

    const skillExpTag =
      fishCatchExp > 0
        ? uiLang === 'en' ? ` (+${huntCatchExp} Hunting · +${fishCatchExp} Fishing)` : ` (+${huntCatchExp} Caça · +${fishCatchExp} Pesca)`
        : uiLang === 'en' ? ` (+${huntCatchExp} EXP Hunting)` : ` (+${huntCatchExp} EXP Caça)`;

    if (defeatedOthers.length > 0) {
      const hordeDrops = rollWildPveDrops(defeatedOthers, {
        isWater: wasFished,
        huntingLevel,
        leadAbility: partyRef.current[0]?.ability,
      });
      if (hordeDrops.length > 0) {
        hordeDrops.forEach((d) => grantItem(d.itemId, d.qty));
      }
    }

    // Captura paga a escada por nível (Lv.100 = $380), igual ao abate.
    const catchCash = Math.round(
      [enemy, ...defeatedOthers].reduce((s, e) => s + wildCashForLevel(e.level), 0) * (hasItem('greedcharm') ? 1.25 : 1)
    );
    setPokedollars((p) => p + catchCash);
    addNotification(uiLang === 'en' ? `💰 Catch rewarded: +$${catchCash.toLocaleString()}` : `💰 Captura recompensada: +$${catchCash.toLocaleString()}`);

    if (result.nextParty.length >= 6) {
      setPcBox((b) => [...b, caught]);
      addNotification(uiLang === 'en' ? `💻 ${caught.name} was sent to your PC Box!${skillExpTag}` : `💻 ${caught.name} foi enviado para o seu PC Box!${skillExpTag}`);
    } else {
      addNotification(uiLang === 'en' ? `🎉 ${caught.name} joined your Team!${skillExpTag}` : `🎉 ${caught.name} entrou para a sua Equipe!${skillExpTag}`);
    }

    if (result.evolvedIds.length > 0) {
      setCaughtSpeciesIds((prev) => Array.from(new Set([...prev, ...result.evolvedIds])));
    }
    setActiveBattle(null);
  };

  const handleBattleVictory = (
    battle: BattleContext,
    defeatedEnemies: PokemonInstance[],
    deferClose = false,
    participantUids?: string[]
  ): BattleVictorySummary => {
    const greedMult = hasItem('greedcharm') ? 1.25 : 1;
    const cash = Math.round(battle.rewardMoney * greedMult);
    setPokedollars((p) => p + cash);
    if (battle.rewardGems) setGems((g) => g + battle.rewardGems!);

    const expResult = applyExpAndEvs(defeatedEnemies, {
      isTrainerOrGym: battle.mode === 'trainer' || battle.mode === 'gym',
      isHorde: battle.mode === 'horde',
      participantUids,
    });

    const droppedItems: { itemId: string; itemName: string; qty: number }[] = [];
    const mergeDrop = (itemId: string, itemName: string, qty: number) => {
      const existing = droppedItems.find((d) => d.itemId === itemId);
      if (existing) existing.qty += qty;
      else droppedItems.push({ itemId, itemName, qty });
    };

    const victoryNotifications = [...expResult.notifications];

    if (battle.mode === 'wild' || battle.mode === 'horde' || battle.mode === 'boss') {
      const wildDrops = rollWildPveDrops(defeatedEnemies, {
        isWater: battle.terrain === 'water',
        isBoss: battle.mode === 'boss',
        huntingLevel,
        leadAbility: partyRef.current[0]?.ability,
      });
      if (wildDrops.length > 0) {
        wildDrops.forEach((d) => {
          grantItem(d.itemId, d.qty);
          mergeDrop(d.itemId, d.itemName, d.qty);
        });
        const dropText = wildDrops.map((d) => `${d.qty}× ${d.itemName}`).join(', ');
        victoryNotifications.push(uiLang === 'en' ? `🎁 Wild drop: ${dropText}` : `🎁 Drop selvagem: ${dropText}`);
      }
    }

    if (battle.mode === 'wild' || battle.mode === 'horde' || battle.mode === 'trainer') {
      const pickupDrops = rollPartyPickupDrops(partyRef.current);
      if (pickupDrops.length > 0) {
        pickupDrops.forEach((drop) => {
          grantItem(drop.itemId, 1);
          mergeDrop(drop.itemId, drop.itemName, 1);
        });
        const first = pickupDrops[0];
        victoryNotifications.push(uiLang === 'en' ? `[Pickup] ${first.pokemonName} found 1x ${first.itemName}` : `[Pickup] ${first.pokemonName} encontrou 1x ${first.itemName}`);
      }
    }

    // Boss Lendário (sistema único): registra vitória; após 30 vitórias, chance de dropar ovo (choca andando).
    const victoryBossCfg = battle.npcId ? LEGENDARY_BOSS_CONFIGS[battle.npcId] : undefined;
    if (victoryBossCfg) {
      const cfg = victoryBossCfg;
      const wins = getLegendaryBossWins(cfg) + 1;
      setLegendaryBossWins(cfg, wins);
      victoryNotifications.push(uiLang === 'en' ? `${cfg.icon} ${cfg.displayName} defeated! Victory No. ${wins} recorded at the altar.` : `${cfg.icon} ${cfg.displayName} derrotado! Vitória nº ${wins} registrada no altar.`);
      if (wins >= 30 && Math.random() < 0.10) {
        const eggSpeciesId = cfg.eggSpeciesIds[Math.floor(Math.random() * cfg.eggSpeciesIds.length)] ?? cfg.speciesId;
        addEggInstance(eggSpeciesId, LEGENDARY_EGG_STEPS, cfg.eggDisplayName);
        mergeDrop(cfg.eggItemId, cfg.eggDisplayName, 1);
        victoryNotifications.push(uiLang === 'en' ? `🥚 ${cfg.eggDisplayName.toUpperCase()}! The altar released a legendary egg — walk with it in your team until it hatches!` : `🥚 ${cfg.eggDisplayName.toUpperCase()}! O altar liberou um ovo lendário — ande com ele na equipe até chocar!`);
      }
    }

    const victorySummaryPayload: BattleVictorySummary = {
      totalExp: expResult.totalExp,
      notifications: victoryNotifications,
      leveledCount: expResult.leveledCount,
      evolvedIds: expResult.evolvedIds,
      rewardMoney: cash,
      rewardGems: battle.rewardGems,
      droppedItems,
    };

    if (battle.mode === 'wild' || battle.mode === 'horde' || battle.mode === 'boss') {
      addHuntingExp(getHuntingWinExp(defeatedEnemies, battle.mode));
      if (battle.terrain === 'water') {
        addFishingExp(getFishingWinExp(defeatedEnemies, bestRod.tier));
      }
    } else if (battle.mode === 'gym' || battle.mode === 'trainer') {
      setTrainerLevel((lvl) => Math.min(100, lvl + 1));
    }

    if (battle.npcId) {
      const isFirstClear = !defeatedNpcs.includes(battle.npcId);
      setDefeatedNpcs((prev) => (prev.includes(battle.npcId!) ? prev : [...prev, battle.npcId!]));

      if (isFirstClear && battle.npcId.startsWith('champ_')) {
        grantItem('masterball', 1);
        sound.playBadge();
        addNotification(uiLang === 'en' ? `🏆 CHAMPION DEFEATED! You won 1x 🟣 Master Ball and +${battle.rewardGems || 0} 💎 Gems!` : `🏆 CAMPEÃO DERROTADO! Você ganhou 1x 🟣 Master Ball e +${battle.rewardGems || 0} 💎 Gemas!`);
        if (!deferClose) setActiveBattle(null);
        return victorySummaryPayload;
      }
    }

    if (battle.badgeReward && !badges.includes(battle.badgeReward)) {
      const badgeObj = BADGES.find((b) => b.id === battle.badgeReward);
      const nextBadgeCount = badges.length + 1;
      setBadges((prev) => [...prev, battle.badgeReward!]);
      if (battle.badgeReward === 'boulíder' && !hasItem('bicycle')) grantItem('bicycle', 1);
      if (battle.badgeReward === 'cascade' && !hasItem('surfboard')) grantItem('surfboard', 1);
      const gymTmRewards: Record<string, { id: string; label: string }> = {
        boulíder: { id: 'tm_rockslide', label: 'TM80 · Rock Slide' },
        cascade: { id: 'tm_scald', label: 'TM55 · Scald' },
        thunder: { id: 'tm_thunderbolt', label: 'TM24 · Thunderbolt' },
        rainbow: { id: 'tm_gigadrain', label: 'TM19 · Giga Drain' },
        soul: { id: 'tm_toxic', label: 'TM06 · Toxic' },
        marsh: { id: 'tm_calmmind', label: 'TM04 · Calm Mind' },
        volcano: { id: 'tm_flamethrower', label: 'TM35 · Flamethrower' },
        earth: { id: 'tm_earthquake', label: 'TM26 · Earthquake' },
        fog: { id: 'tm_shadowball', label: 'TM30 · Shadow Ball' },
        rain: { id: 'tm_icebeam', label: 'TM13 · Ice Beam' },
        beacon: { id: 'tm_voltswitch', label: 'TM72 · Volt Switch' },
        legend: { id: 'tm_dragonclaw', label: 'TM02 · Dragon Claw' },
        psychic_kalos: { id: 'tm_dazzlinggleam', label: 'TM99 · Dazzling Gleam' },
        alola_champ: { id: 'tm_stoneedge', label: 'TM71 · Stone Edge' },
      };
      const gymTm = gymTmRewards[battle.badgeReward];
      if (gymTm) {
        grantItem(gymTm.id, 1);
        addNotification(uiLang === 'en' ? `💿 TM received: ${gymTm.label}!` : `💿 TM recebida: ${gymTm.label}!`);
      }

      const hmUnlocks: Array<{ cond: boolean; id: string; label: string }> = [
        { cond: nextBadgeCount >= 1, id: 'hm05', label: 'HM05 · Flash' },
        { cond: battle.badgeReward === 'cascade' || nextBadgeCount >= 2, id: 'hm03', label: 'HM03 · Surf' },
        { cond: nextBadgeCount >= 2, id: 'hm01', label: 'HM01 · Cut' },
        { cond: nextBadgeCount >= 3, id: 'hm02', label: 'HM02 · Fly' },
        { cond: nextBadgeCount >= 5, id: 'hm04', label: 'HM04 · Strength' },
        // HM06 Rock Smash: sem grant por insígnia — vem do senhor do Ember Spa
        // (One Island) no canônico FRLG.
        { cond: nextBadgeCount >= 7, id: 'hm07', label: 'HM07 · Waterfall' },
        { cond: nextBadgeCount >= 8, id: 'hm08', label: 'HM08 · Dive' },
      ];
      const unlockedLabels: string[] = [];
      hmUnlocks.forEach((u) => {
        if (u.cond && !hasItem(u.id)) {
          grantItem(u.id, 1);
          unlockedLabels.push(u.label);
        }
      });
      sound.playBadge();
      addNotification(uiLang === 'en' ? `🏅 Earned ${badgeObj?.icon || ''} ${badgeObj?.name || 'New Badge'}! ${badgeObj?.unlocks || ''}` : `🏅 Conquistou ${badgeObj?.icon || ''} ${badgeObj?.name || 'Nova Insígnia'}! ${badgeObj?.unlocks || ''}`);
      if (unlockedLabels.length > 0) {
        addNotification(uiLang === 'en' ? `💽 HM Unlocked: ${unlockedLabels.join(', ')} (Bag → TMs & HMs)!` : `💽 HM Desbloqueada: ${unlockedLabels.join(', ')} (Mochila → TMs & HMs)!`);
      }
    } else if (battle.mode === 'pvp') {
      // ELO/vitórias são registrados somente pelo servidor (pvpSocket.room) — cliente não calcula ELO
      setCasinoCoins((c) => c + 120);
      addNotification(uiLang === 'en' ? 'PvP Victory! +120 Tokens!' : 'Vitória PvP! +120 Fichas!');
    } else if (battle.mode === 'boss' && battle.eventId) {
      const ev = events.find((e) => e.id === battle.eventId);
      if (ev) {
        grantItem(ev.rewardItemId, 1);
        setEvents((prev) =>
          prev.map((item) =>
            item.id === ev.id
              ? { ...item, currentBossHp: Math.max(0, item.currentBossHp - 650) }
              : item
          )
        );
        addNotification(uiLang === 'en' ? `🔥 Seasonal Raid Won! Received ${ev.rewardItem}!` : `🔥 Raid Sazonal Vencida! Recebeu ${ev.rewardItem}!`);
      }
    } else if (droppedItems.length > 0) {
      const dropSummary = droppedItems.map((d) => `${d.qty}× ${d.itemName}`).join(', ');
      const expBit = expResult.totalExp > 0 ? `+${expResult.totalExp.toLocaleString()} EXP · ` : '';
      const lvlBit = expResult.leveledCount > 0 ? uiLang === 'en' ? ` · 🎉 +${expResult.leveledCount} Level!` : ` · 🎉 +${expResult.leveledCount} Nível!` : '';
      addNotification(uiLang === 'en' ? `Victory! ${expBit}+$${cash.toLocaleString()}${lvlBit} · 🎁 ${dropSummary}` : `Vitória! ${expBit}+$${cash.toLocaleString()}${lvlBit} · 🎁 ${dropSummary}`);
    } else {
      const expBit = expResult.totalExp > 0 ? `+${expResult.totalExp.toLocaleString()} EXP · ` : '';
      const lvlBit = expResult.leveledCount > 0 ? uiLang === 'en' ? ` · 🎉 +${expResult.leveledCount} Level!` : ` · 🎉 +${expResult.leveledCount} Nível!` : '';
      addNotification(uiLang === 'en' ? `Victory! ${expBit}+$${cash.toLocaleString()}${lvlBit}` : `Vitória! ${expBit}+$${cash.toLocaleString()}${lvlBit}`);
    }

    if (!deferClose) setActiveBattle(null);
    return victorySummaryPayload;
  };

  const handleBattleDefeat = () => {
    clearBattleSnapshot();
    setRestoreSnap(null);
    healAllParty();
    setActiveInteriorZone(null);
    setMountMode('walk');
    // Checkpoint canônico: volta para o ÚLTIMO Centro Pokémon usado (não fixo em Pallet).
    const cp = lastPokeCenterRef.current;
    const zoneId = cp?.zoneId || 'kanto_pallet';
    const px = typeof cp?.x === 'number' ? cp.x : 5;
    const py = typeof cp?.y === 'number' ? cp.y : 10;
    setCurrentZoneId(zoneId);
    setPlayerPos({ x: px, y: py });
    if (activeBattle?.mode === 'pvp') {
      setPvpElo((e) => Math.max(800, e - 18));
      setPvpLosses((l) => l + 1);
    }
    setActiveBattle(null);
    addNotification(uiLang === 'en' ? `🏥 You returned to the last Pokémon Center (${WORLD_ZONES[zoneId]?.name || zoneId}) and your team was healed.` : `🏥 Você retornou ao último Centro Pokémon (${WORLD_ZONES[zoneId]?.name || zoneId}) e sua equipe foi curada.`);
  };

  if (!gameStarted) {
    return (
      <TitleScreen
        firebaseUser={firebaseUser}
        authLoading={authLoading}
        cloudSave={cloudSave}
        cloudLoading={cloudLoading}
        localCheckpoint={localCheckpoint}
        onContinueCloudSave={handleContinueCloudSave}
        onContinueLocalCheckpoint={handleContinueLocalCheckpoint}
        onStartGame={handleStartGame}
      />
    );
  }

  const currentZone = activeInteriorZone || WORLD_ZONES[currentZoneId] || WORLD_ZONES.kanto_pallet;

  return (
    <div className="relative w-full bg-slate-950 select-none lg:h-dvh lg:overflow-hidden">
      {/* Global Toast Notification */}
      {toast && (
        <div className="fixed top-24 left-3 right-3 sm:right-auto z-50 sm:max-w-xs bg-slate-950/60 backdrop-blur-sm border border-amber-400/35 text-amber-100/90 px-3 py-1.5 rounded-lg text-[11px] font-medium flex items-center gap-1.5 pointer-events-none shadow-lg">
          <span>🔔</span>
          <span>{toast}</span>
        </div>
      )}

      {/* Jogadores online nesta zona: chip com botão Trading (os dois no PokéCenter) */}
      {gameStarted && zonePresences.length > 0 && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 flex flex-wrap justify-center gap-1.5 max-w-[92vw]">
          {zonePresences.map((op) => {
            const canTrade = isPokecenterZoneId(effectiveZoneId) && op.zoneId === effectiveZoneId;
            return (
              <span
                key={op.uid}
                className="flex items-center gap-1.5 rounded-full bg-slate-950/85 border border-slate-700/80 px-2.5 py-1 text-[11px] shadow-lg backdrop-blur-md"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                <span className="font-bold text-slate-100 max-w-[120px] truncate">{op.username}</span>
                <button
                  type="button"
                  disabled={!canTrade}
                  title={canTrade ? uiLang === 'en' ? 'Trade with this player' : 'Trocar com este jogador' : uiLang === 'en' ? 'Trade only at the same PokéCenter (both players together)' : 'Troca só no mesmo PokéCenter (os dois juntos)'}
                  onClick={() => void startTradeWith(op)}
                  className="px-2 py-0.5 rounded-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-35 disabled:cursor-not-allowed text-slate-950 text-[10px] font-black cursor-pointer"
                >
                  Trading
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* Painel Social: todos os jogadores online (qualquer região) */}
      {showSocialPanel && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center p-3 bg-slate-950/70 backdrop-blur-sm" onClick={() => setShowSocialPanel(false)}>
          <div
            className="w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 sticky top-0 bg-slate-900">
              <h3 className="font-display font-bold text-sm">{uiLang === 'en' ? '🌐 Social — Online Players (' : '🌐 Social — Jogadores Online ('}{allPresences.length})</h3>
              <button
                type="button"
                onClick={() => setShowSocialPanel(false)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold cursor-pointer"
              >
                {uiLang === 'en' ? 'Close' : 'Fechar'}
              </button>
            </div>
            <p className="px-4 pt-2 text-[11px] text-slate-400">
              {uiLang === 'en' ? 'Trading: both players must be at the same PokéCenter. Green = here with you.' : 'Trading: os dois no mesmo PokéCenter. Verde = aqui com você.'}
            </p>
            <div className="p-3 flex flex-col gap-1.5">
              {allPresences.length === 0 && (
                <p className="text-xs text-slate-500 px-1 py-3">{uiLang === 'en' ? 'No one else is online right now. Invite a friend to play together!' : 'Ninguém online agora além de você. Convide um amigo pra jogar junto!'}</p>
              )}
              {[...allPresences]
                .sort((a, b) => {
                  const aHere = a.zoneId === effectiveZoneId ? 0 : 1;
                  const bHere = b.zoneId === effectiveZoneId ? 0 : 1;
                  return aHere - bHere || a.username.localeCompare(b.username);
                })
                .map((op) => {
                  const here = op.zoneId === effectiveZoneId;
                  const canTrade = isPokecenterZoneId(effectiveZoneId) && op.zoneId === effectiveZoneId;
                  return (
                    <div
                      key={op.uid}
                      className="flex items-center gap-2 rounded-xl bg-slate-950/70 border border-slate-800 px-3 py-2"
                    >
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${here ? 'bg-emerald-400' : 'bg-sky-400'}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-bold truncate">
                          {op.username} {here && <span className="text-emerald-400 font-semibold">{uiLang === 'en' ? '· here' : '· aqui'}</span>}
                        </span>
                        <span className="block text-[10px] text-slate-500 truncate">{presenceLocLabel(op.zoneId)}</span>
                      </span>
                      <button
                        type="button"
                        disabled={!canTrade}
                        title={canTrade ? uiLang === 'en' ? 'Open trade with this player' : 'Abrir troca com este jogador' : uiLang === 'en' ? 'Trade only with both players inside a PokéCenter' : 'Troca só com os dois dentro de um PokéCenter'}
                        onClick={() => {
                          setShowSocialPanel(false);
                          void startTradeWith(op);
                        }}
                        className="px-2.5 py-1 rounded-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-35 disabled:cursor-not-allowed text-slate-950 text-[10px] font-black cursor-pointer shrink-0"
                      >
                        Trading
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* Convite de troca recebido */}
      {incomingTrade && !tradeSession && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[80] w-[min(92vw,360px)] rounded-2xl bg-slate-900 border border-emerald-500/40 shadow-2xl px-4 py-3">
          <p className="text-xs text-slate-200">
            🤝 <strong>{incomingTrade.fromName}</strong>{uiLang === 'en' ? ' wants to trade with you' : ' quer trocar com você'}
          </p>
          <div className="mt-2 flex gap-2 justify-end">
            <button
              type="button"
              onClick={async () => {
                try {
                  await updateTradeSession(incomingTrade.id, { status: 'offered' });
                  if (firebaseUser) void declineOtherInvites(firebaseUser.uid, incomingTrade.id, incomingTrade.fromUid);
                  openTradeSession(incomingTrade.id);
                } catch (err) {
                  console.error('Erro ao aceitar troca:', err);
                  addNotification(uiLang === 'en' ? '🤝 Could not accept the invite right now.' : '🤝 Não foi possível aceitar o convite agora.');
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-black cursor-pointer"
            >
              {uiLang === 'en' ? 'Accept and view offer' : 'Aceitar e ver oferta'}
            </button>
            <button
              type="button"
              onClick={async () => {
                await updateTradeSession(incomingTrade.id, { status: 'declined' });
                await deleteTradeSession(incomingTrade.id).catch(() => undefined);
                setIncomingTrade(null);
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-bold text-slate-200 cursor-pointer"
            >
              {uiLang === 'en' ? 'Decline' : 'Recusar'}
            </button>
          </div>
        </div>
      )}

      {/* Caixinha de troca entre jogadores */}
      {tradeSession && firebaseUser && (
        <PlayerTradeModal
          trade={tradeSession}
          myUid={firebaseUser.uid}
          myName={publicTrainerName}
          myParty={party}
          myBox={pcBox}
          myInventory={inventory.filter((i) => i.count > 0).map((i) => ({ id: i.id, name: i.name, count: i.count, icon: i.icon }))}
          myMoney={pokedollars}
          canTradeHere={tradeCanComplete}
          onSetMyOffer={(mon, item, money) => void handleSetMyOffer(mon, item, money)}
          onAccept={() => void handleTradeAccept()}
          onCancel={() => void handleTradeCancel()}
        />
      )}

      {pvpSocket.room ? (
        <ShowdownPvPBattle
          room={pvpSocket.room}
          spriteMode={spriteMode}
          customization={customization}
          onAction={(action) => pvpSocket.sendBattleAction(pvpSocket.room!.roomId, action)}
          onChat={(text) => pvpSocket.sendChat(pvpSocket.room!.roomId, text)}
          onRematch={() => pvpSocket.requestRematch(pvpSocket.room!.roomId, pvpTeam)}
          onLeave={() => {
            pvpSocket.leaveRoom();
            setActiveModal('pvp');
          }}
        />
      ) : activeBattle ? (
        <BattleScreen
          battle={activeBattle}
          party={party}
          inventory={inventory}
          caughtSpeciesIds={caughtSpeciesIds}
          customization={customization}
          spriteMode={spriteMode}
          onUpdateParty={setParty}
          onConsumeItem={consumeItem}
          onCatchPokemon={handleCatchPokemon}
          onBattleVictory={handleBattleVictory}
          onCloseVictory={() => {
            clearBattleSnapshot();
            setRestoreSnap(null);
            setActiveBattle(null);
          }}
          onBattleDefeat={handleBattleDefeat}
          onFlee={() => {
            clearBattleSnapshot();
            setRestoreSnap(null);
            setActiveBattle(null);
          }}
          restoreState={restoreSnap}
          onBattleSnapshot={writeBattleSnapshot}
        />
      ) : (
        <OverworldCanvas
          zone={currentZone}
          playerPos={playerPos}
          setPlayerPos={setPlayerPos}
          customization={customization}
          party={party}
          leadPokemon={party.find((p) => !p.isEgg) || party[0]}
          badges={badges}
          onlinePlayers={zonePresences}
          onPlayerClick={(op) => {
            const full = zonePresences.find((p) => p.uid === op.uid);
            if (full) void startTradeWith(full);
          }}
          onOpenSocialPanel={() => setShowSocialPanel(true)}
          defeatedNpcs={defeatedNpcs}
          mountMode={mountMode}
          setMountMode={setMountMode}
          hasPickaxe={hasItem('pickaxe')}
          hasRod={hasItem('oldrod')}
          hmAccess={resolveHmFieldAccessWithLegacy(inventory, party, badges)}
          clearedTiles={clearedTiles}
          boulderPositions={boulderPositions}
          ownedItemIds={inventory.filter((i) => i.count > 0).map((i) => i.id)}
          onClearTile={handleClearTile}
          onPushBoulder={handlePushBoulder}
          soundEnabled={soundEnabled}
          spriteMode={spriteMode}
          onToggleSound={() => {
            const next = !soundEnabled;
            sound.unlock();
            sound.enabled = next;
            setSoundEnabled(next);
          }}
          onStepTaken={handleStepTaken}
          onStepGrass={spawnWildBattle}
          onInteractNpc={handleInteractNpc}
          onReadSign={(sign: MapSign) => {
            setDialogue({ speaker: sign.title, lines: [sign.text], index: 0 });
          }}
          onEnterBuilding={handleEnterBuilding}
          onStepHealPad={() => {
            healAllParty();
            // Módulo de cura no Centro Pokémon = checkpoint canônico (último PC usado).
            if (activeInteriorZone && activeInteriorZone.parentZoneId && activeInteriorZone.returnPos) {
              rememberPokeCenter({
                zoneId: activeInteriorZone.parentZoneId,
                x: activeInteriorZone.returnPos.x,
                y: activeInteriorZone.returnPos.y,
              });
            } else {
              rememberPokeCenter({ zoneId: currentZoneId, x: playerPos.x, y: playerPos.y });
            }
            addNotification(uiLang === 'en' ? '🏥 Team 100% restored at the Pokémon Center!' : '🏥 Equipe 100% restaurada no Centro Pokémon!');
          }}
          onMineOre={handleMineOre}
          onPickBerry={handlePickBerry}
          onFishWater={() => {
            if (partyRef.current.length === 0) {
              handleEmptyPartyWarning();
              return;
            }
            if (!partyRef.current.some((pk) => pk.stats.hp > 0)) {
              healAllParty();
              addNotification(uiLang === 'en' ? '🏥 Your team was restored! Cast your rod again to fish.' : '🏥 Sua equipe foi restaurada! Lance a vara novamente para pescar.');
              return;
            }
            const rod = getBestRod(inventory);
            const fieldFx = getOverworldFieldEffects(partyRef.current[0]);
            const rareFishRollChance =
              rod.rareFishChance + Math.min(0.18, fishingLevel * 0.012) + fieldFx.rareFishBonus;
            // Raros SÓ da água do mapa atual: a lista era global e Froakie/
            // Lapras/Dratini/Primarina fisgavam em qualquer zona (fora do lugar).
            const zoneWaterIds = new Set(
              (WORLD_ZONES[currentZoneId]?.wildPool || [])
                .filter((w) => w.terrain === 'water')
                .map((w) => w.speciesId)
            );
            const rareWaterIds = (
              rod.tier >= 4
                ? [147, 131, 350, 130, 656, 230, 748, 788]
                : rod.tier >= 3
                ? [147, 131, 350, 130, 656, 230]
                : [131, 130, 656, 147]
            ).filter((id) => zoneWaterIds.has(id));
            if (rareFishRollChance > 0 && rareWaterIds.length > 0 && Math.random() < rareFishRollChance) {
              const pickId = rareWaterIds[Math.floor(Math.random() * rareWaterIds.length)];
              const sp = POKEMON_SPECIES.find((s) => s.id === pickId) || POKEMON_SPECIES[0];
              const minFishLv = 12 + badges.length * 4 + rod.levelBonus + Math.floor(fishingLevel / 5);
              const maxFishLv = Math.min(82, minFishLv + 8);
              const lv = rollWildLevelWithAbility(minFishLv, maxFishLv, fieldFx.levelBias);
              const syncNature =
                fieldFx.synchronizeNature && Math.random() < fieldFx.synchronizeChance
                  ? fieldFx.synchronizeNature
                  : undefined;
              const wildHeld = rollWildHeldItem(sp, fieldFx.wildHeldItemChance);
              const fishedMon = createPokemonInstance(sp, lv, {
                shiny: Math.random() < 0.012 + rod.shinyFlatBonus + fieldFx.shinyFlatBonus,
                nature: syncNature,
                perfectIvs: rod.tier >= 4 && Math.random() < 0.25,
              });
              // Transiente: só neste encontro — selo "S" branco ao lado do nome.
              if (syncNature) fishedMon.natureSynced = true;
              const finalMon = wildHeld ? { ...fishedMon, heldItem: wildHeld } : fishedMon;
              const fishHookExp = getFishingHookExp([finalMon], rod.tier);
              const huntEncExp = getHuntingEncounterExp([finalMon]);
              addFishingExp(fishHookExp);
              addHuntingExp(huntEncExp);
              const rarityLabel = POKEMON_RARITY_META[sp.rarity].label;
              sound.playShiny();
              addNotification(
                uiLang === 'en' ? `🎣 [${rod.name}] Hooked an aquatic rarity: ${sp.name}! (+${fishHookExp} Fishing · +${huntEncExp} Hunting)` : `🎣 [${rod.name}] Fisgou raridade aquática: ${sp.name}! (+${fishHookExp} Pesca · +${huntEncExp} Caça)`
              );
              setActiveBattle({
                mode: 'wild',
                terrain: 'water',
                title: `${rod.name} · ${sp.name} (${rarityLabel})`,
                enemies: [finalMon],
                currentEnemyIndex: 0,
                rewardMoney: wildCashForLevel(finalMon.level),
              });
              return;
            }
            addNotification(uiLang === 'en' ? `🎣 [${rod.name}] Hooked one! An aquatic Pokémon leapt out of the water!` : `🎣 [${rod.name}] Fisgou! Um Pokémon aquático saltou da água!`);
            spawnWildBattle('water', false, true);
          }}
          onPortalEnter={handlePortalEnter}
          onOpenModal={setActiveModal}
          dialogue={dialogue}
          onAdvanceDialogue={() => {
            if (!dialogue) return;
            if (dialogue.index < dialogue.lines.length - 1) {
              setDialogue({ ...dialogue, index: dialogue.index + 1 });
            } else {
              const cb = dialogue.onComplete;
              setDialogue(null);
              if (cb) cb();
            }
          }}
          minedNodes={minedNodes}
          oreCooldowns={oreCooldowns}
          specialOreNodes={specialOreNodes}
          goldRushEndsAt={
            isGoldRushActive(lastGoldRushClaim)
              ? lastGoldRushClaim + GOLD_RUSH_DURATION_MS
              : 0
          }
          miningLevel={miningLevel}
          bestPickaxeId={bestPickaxe.id}
          bestRodId={bestRod.id}
          pickedBerries={pickedBerries}
          activeHordeOutbreaks={activeOutbreaks}
          pendingToolUse={pendingToolUse}
          onClearPendingToolUse={() => setPendingToolUse(null)}
          onToolFeedback={addNotification}
          onEmptyPartyWarning={handleEmptyPartyWarning}
          modalOpen={activeModal !== null || activeStoryChapter !== null || activeStarterOffer !== null || showMapEditor || showDevCustomizer}
        />
      )}

      {/* Modal Drawers */}
      {(activeModal === 'team' || activeModal === 'pc') && (
        <TeamPC
          mode={activeModal === 'pc' ? 'pc' : 'team'}
          party={party}
          pcBox={pcBox}
          inventory={inventory}
          totalSteps={totalSteps}
          pokedollars={pokedollars}
          onSpendPokedollars={(amt) => setPokedollars((p) => Math.max(0, p - amt))}
          onSetParty={setParty}
          onSetPcBox={setPcBox}
          onConsumeItem={consumeItem}
          onGrantItem={grantItem}
          onRegisterCaughtSpecies={(ids) => {
            setCaughtSpeciesIds((prev) => Array.from(new Set([...prev, ...ids])));
          }}
          addNotification={addNotification}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'bag' && (
        <BagInventory
          inventory={inventory}
          party={party}
          pokedollars={pokedollars}
          gems={gems}
          badgesCount={badges.length}
          mountMode={mountMode}
          onSetParty={setParty}
          onConsumeItem={consumeItem}
          onGrantItem={grantItem}
          onRegisterCaughtSpecies={(ids) => {
            setCaughtSpeciesIds((prev) => Array.from(new Set([...prev, ...ids])));
          }}
          onUseKeyTool={(toolId) => {
            if (toolId === 'bicycle') {
              if (activeInteriorZone) {
                addNotification(uiLang === 'en' ? '🚲 You cannot ride your bicycle indoors!' : '🚲 Você não pode andar de bicicleta dentro de prédios!');
                return;
              }
              setMountMode((m) => (m === 'bike' ? 'walk' : 'bike'));
              setActiveModal(null);
            } else if (toolId.endsWith('rod')) {
              setActiveModal(null);
              setPendingToolUse('rod');
            } else if (toolId.includes('pickaxe')) {
              setActiveModal(null);
              setPendingToolUse('pickaxe');
            } else if (toolId === 'repel' || toolId === 'superrepel' || toolId === 'maxrepel') {
              if (repelStepsRef.current > 0) {
                addNotification(uiLang === 'en' ? `🛡️ A Repel is already active (${repelStepsRef.current} steps remaining). Wait for it to end before using another.` : `🛡️ Já há um Repel ativo (${repelStepsRef.current} passos restantes). Espere acabar para usar outro.`);
                return;
              }
              const repelTotal = toolId === 'repel' ? 100 : toolId === 'superrepel' ? 200 : 250;
              const repelLead = partyRef.current.find((p) => !p.isEgg && p.stats.hp > 0);
              consumeItem(toolId, 1);
              repelStepsRef.current = repelTotal;
              setRepelSteps(repelTotal);
              setActiveModal(null);
              sound.playClick();
              addNotification(uiLang === 'en' ? `🛡️ ${toolId === 'repel' ? 'Repel' : toolId === 'superrepel' ? 'Super Repel' : 'Max Repel'} applied! ${repelTotal} steps with no encounters below Lv.${repelLead?.level ?? '?'}${repelLead ? ` of ${repelLead.name}` : ''} (fishing still works).` : `🛡️ ${toolId === 'repel' ? 'Repel' : toolId === 'superrepel' ? 'Super Repel' : 'Max Repel'} aplicado! ${repelTotal} passos sem encontros abaixo do Nv.${repelLead?.level ?? '?'}${repelLead ? ` de ${repelLead.name}` : ''} (pesca continua funcionando).`);
            } else if (toolId === 'escaperope') {
              // Escape Rope canônico: só funciona dentro de cavernas/torres/mansões (interiores)
              if (!activeInteriorZone && !WORLD_ZONES[currentZoneId]?.isInterior) {
                addNotification(uiLang === 'en' ? '🪢 You cannot use an Escape Rope out here. Use it inside a cave, tower or mansion.' : '🪢 Você não pode usar Escape Rope aqui fora. Use-o dentro de uma caverna, torre ou mansão.');
                return;
              }
              // Escape Rope canônico: volta instantaneamente ao ÚLTIMO Centro Pokémon usado.
              const cp = lastPokeCenterRef.current;
              const zoneId = cp?.zoneId || 'kanto_pallet';
              const px = typeof cp?.x === 'number' ? cp.x : 5;
              const py = typeof cp?.y === 'number' ? cp.y : 10;
              setActiveModal(null);
              setActiveBattle(null);
              setActiveInteriorZone(null);
              setCurrentZoneId(zoneId);
              setPlayerPos({ x: px, y: py });
              consumeItem('escaperope', 1);
              sound.playStep();
              addNotification(uiLang === 'en' ? `🪢 Escape Rope! You returned to the last Pokémon Center (${WORLD_ZONES[zoneId]?.name || zoneId}).` : `🪢 Escape Rope! Você voltou ao último Centro Pokémon (${WORLD_ZONES[zoneId]?.name || zoneId}).`);
            }
          }}
          addNotification={addNotification}
          onOpenTeam={() => setActiveModal('team')}
          onOpenCrafting={() => setActiveModal('crafting')}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'pokedex' && (
        <Pokedex
          caughtSpeciesIds={caughtSpeciesIds}
          spriteMode={spriteMode}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'pvp' && !pvpSocket.room && (
        <PvPArena
          pvpTeam={pvpTeam}
          trainerName={publicTrainerName}
          elo={pvpElo}
          pvpPoints={pvpPoints}
          wins={pvpWins}
          losses={pvpLosses}
          connected={pvpSocket.connected}
          reconnecting={pvpSocket.reconnecting}
          lobby={pvpSocket.lobby}
          privateCode={pvpSocket.privateCode}
          error={pvpSocket.error}
          onClearError={pvpSocket.clearError}
          onJoinQueue={(fmt, team) => pvpSocket.joinQueue(fmt, team)}
          onLeaveQueue={pvpSocket.leaveQueue}
          onStartAiBattle={(fmt, team) => {
            setActiveModal(null);
            pvpSocket.startAiBattle(fmt, team);
          }}
          onSendChallenge={(toId, fmt, team, ranked) =>
            pvpSocket.sendChallenge(toId, fmt, team, ranked)
          }
          onAcceptChallenge={(chId, team) => pvpSocket.acceptChallenge(chId, team)}
          onDeclineChallenge={pvpSocket.declineChallenge}
          onCreatePrivateRoom={(fmt, team) => pvpSocket.createPrivateRoom(fmt, team)}
          onJoinPrivateRoom={(code, team) => pvpSocket.joinPrivateRoom(code, team)}
          onSpectateRoom={pvpSocket.spectateRoom}
          onCreateTournament={(title, fmt, maxPlayers, team) =>
            pvpSocket.createTournament(title, fmt, maxPlayers, team)
          }
          onJoinTournament={(tourId, team) => pvpSocket.joinTournament(tourId, team)}
          onLeaveTournament={pvpSocket.leaveTournament}
          onStartTournament={pvpSocket.startTournament}
          onOpenPokepaste={() => {
            setTeamModalReturnTo('pvp');
            setActiveModal('pokepaste');
          }}
          onOpenFactoryTeams={() => {
            setTeamModalReturnTo('pvp');
            setActiveModal('factory_teams');
          }}
          onOpenTeamBuilder={() => {
            setTeamModalReturnTo('pvp');
            setActiveModal('teambuilder');
          }}
          onOpenVermilionInfo={() => {
            setVermilionModalMode('info');
            setActiveModal('vermilion_tournaments');
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'pokepaste' && (
        <PokepasteModal
          currentTeam={pvpTeam}
          onImportTeam={(imported) => {
            updatePvpTeam(imported);
            addNotification(uiLang === 'en' ? `📋 PvP team imported successfully (${imported.length} Pokémon)!` : `📋 Equipe PvP importada com sucesso (${imported.length} Pokémon)!`);
          }}
          onClose={() => setActiveModal(teamModalReturnTo)}
        />
      )}

      {activeModal === 'teambuilder' && (
        <TeamBuilderModal
          currentTeam={pvpTeam}
          onImportTeam={(imported) => {
            updatePvpTeam(imported);
            addNotification(uiLang === 'en' ? `🛠️ PvP team saved successfully (${imported.length} Pokémon)!` : `🛠️ Equipe PvP salva com sucesso (${imported.length} Pokémon)!`);
          }}
          onOpenPokepaste={() => setActiveModal('pokepaste')}
          onClose={() => setActiveModal(teamModalReturnTo)}
        />
      )}

      {activeModal === 'factory_teams' && (
        <FactoryTeamsModal
          onSelectTeam={(factoryTeam) => {
            updatePvpTeam(factoryTeam);
            addNotification(uiLang === 'en' ? '🛡️ Factory PvP team loaded successfully!' : '🛡️ Time de fábrica PvP carregado com sucesso!');
          }}
          onClose={() => setActiveModal(teamModalReturnTo)}
        />
      )}

      {activeModal === 'vermilion_tournaments' && (
        <VermilionTournamentsModal
          entryMode={vermilionModalMode}
          pvpTeam={pvpTeam}
          trainerName={publicTrainerName}
          pvpPoints={pvpPoints}
          connected={pvpSocket.connected}
          lobby={pvpSocket.lobby}
          onEnterVermilionLobby={(team) => pvpSocket.enterVermilionLobby(team)}
          onLeaveVermilionLobby={pvpSocket.leaveVermilionLobby}
          onOpenPokepaste={() => {
            setTeamModalReturnTo('vermilion_tournaments');
            setActiveModal('pokepaste');
          }}
          onOpenFactoryTeams={() => {
            setTeamModalReturnTo('vermilion_tournaments');
            setActiveModal('factory_teams');
          }}
          onOpenTeamBuilder={() => {
            setTeamModalReturnTo('vermilion_tournaments');
            setActiveModal('teambuilder');
          }}
          onClose={() => setActiveModal(vermilionModalMode === 'info' ? 'pvp' : null)}
        />
      )}

      {activeModal === 'market' && (
        <Marketplace
          // Mercado só tem o que players anunciam (sem NPC/seeds); shiny é vendável; NPCs não se vendem. Preço livre.
          listings={firebaseUser ? [...cloudListings, ...listings] : listings}
          currentUserUid={firebaseUser?.uid || null}
          trainerName={publicTrainerName || 'Red'}
          isOnline={Boolean(firebaseUser)}
          inventory={inventory}
          pcBox={pcBox}
          badgesCount={badges.length}
          pokedollars={pokedollars}
          setPokedollars={setPokedollars}
          gems={gems}
          setGems={setGems}
          onGrantItem={grantItem}
          onConsumeItem={consumeItem}
          onPublishListing={async ({ type, pokemon, item, qty = 1, price, currency }) => {
            const cleanQty = Math.max(1, Math.floor(qty));
            if (type === 'pokemon' && pokemon) {
              if (firebaseUser) {
                try {
                  await createGlobalMarketListing({
                    sellerName: publicTrainerName || (uiLang === 'en' ? 'Trainer' : 'Treinador'),
                    type: 'pokemon',
                    pokemon,
                    price,
                    currency,
                  });
                } catch (err) {
                  addNotification(
                    err instanceof Error ? err.message : uiLang === 'en' ? 'Error listing Pokémon on the market.' : 'Erro ao anunciar Pokémon no mercado.'
                  );
                  return false;
                }
              } else {
                setListings((prev) => [
                  {
                    id: `mkt-${Date.now()}`,
                    sellerName: publicTrainerName || (uiLang === 'en' ? 'You' : 'Você'),
                    type: 'pokemon',
                    pokemon,
                    price,
                    currency,
                    createdAt: Date.now(),
                  },
                  ...prev,
                ]);
              }
              sound.playClick();
              setPcBox((prev) => prev.filter((p) => p.uid !== pokemon.uid));
              addNotification(uiLang === 'en' ? `${pokemon.name} listed on the Global Marketplace!` : `${pokemon.name} anunciado no Marketplace Global!`);
              return true;
            }
            if (type === 'item' && item) {
              const listingItem = {
                id: item.id,
                name: item.name,
                count: cleanQty,
                icon: item.icon,
                description: item.description,
              };
              if (firebaseUser) {
                try {
                  await createGlobalMarketListing({
                    sellerName: publicTrainerName || (uiLang === 'en' ? 'Trainer' : 'Treinador'),
                    type: 'item',
                    item: listingItem,
                    price,
                    currency,
                  });
                } catch (err) {
                  addNotification(
                    err instanceof Error ? err.message : uiLang === 'en' ? 'Error listing item on the market.' : 'Erro ao anunciar item no mercado.'
                  );
                  return false;
                }
              } else {
                setListings((prev) => [
                  {
                    id: `mkt-${Date.now()}`,
                    sellerName: publicTrainerName || (uiLang === 'en' ? 'You' : 'Você'),
                    type: 'item',
                    item: listingItem,
                    price,
                    currency,
                    createdAt: Date.now(),
                  },
                  ...prev,
                ]);
              }
              sound.playClick();
              consumeItem(item.id, cleanQty);
              addNotification(uiLang === 'en' ? `${cleanQty}x ${item.name} listed on the Global Marketplace!` : `${cleanQty}x ${item.name} anunciado no Marketplace Global!`);
              return true;
            }
            return false;
          }}
          onBuyListing={async (listing) => {
            if (listing.currency === 'pokedollars' && pokedollars < listing.price) {
              addNotification(uiLang === 'en' ? 'Not enough PokéDollars!' : 'PokéDollars insuficientes!');
              return false;
            }
            if (listing.currency === 'gems' && gems < listing.price) {
              addNotification(uiLang === 'en' ? 'Not enough Gems!' : 'Gemas insuficientes!');
              return false;
            }

            if (listing.sellerUid) {
              if (!firebaseUser) {
                addNotification(uiLang === 'en' ? 'Log in online to buy listings from other players.' : 'Faça login online para comprar anúncios de outros jogadores.');
                return false;
              }
              try {
                await purchaseGlobalMarketListing(listing.id, publicTrainerName || (uiLang === 'en' ? 'Trainer' : 'Treinador'));
              } catch (err) {
                addNotification(
                  err instanceof Error ? err.message : uiLang === 'en' ? 'Could not complete the purchase.' : 'Não foi possível concluir a compra.'
                );
                return false;
              }
            } else {
              setListings((prev) => prev.filter((l) => l.id !== listing.id));
            }

            if (listing.currency === 'pokedollars') {
              setPokedollars((p) => p - listing.price);
            } else {
              setGems((g) => g - listing.price);
            }
            sound.playShiny();
            if (listing.pokemon) {
              // Recebido por TROCA (market) → evolução canônica por trade/trade_item (Kadabra→Alakazam, Onix→Steelix+MetalCoat...).
              const base = listing.pokemon!;
              const evolved = applyTradeEvolution(base);
              const mon = evolved || base;
              setCaughtSpeciesIds((prev) =>
                prev.includes(mon.speciesId) ? prev : [...prev, mon.speciesId]
              );
              if (party.length < 6) setParty((p) => [...p, mon]);
              else setPcBox((b) => [...b, mon]);
              addNotification(
                evolved
                  ? uiLang === 'en' ? `Bought ${base.name} and ${base.name} evolved into ${mon.name} (canonical trade evolution)!` : `Comprou ${base.name} e ${base.name} evoluiu para ${mon.name} (evolução por troca canônica)!`
                  : uiLang === 'en' ? `Bought ${base.name} on the Marketplace!` : `Comprou ${base.name} no Marketplace!`
              );
            } else if (listing.item) {
              grantItem(listing.item.id, listing.item.count);
              addNotification(uiLang === 'en' ? `Bought ${listing.item.count}x ${listing.item.name} on the Marketplace!` : `Comprou ${listing.item.count}x ${listing.item.name} no Marketplace!`);
            }
            return true;
          }}
          onCancelListing={async (listing) => {
            if (listing.sellerUid) {
              try {
                await cancelGlobalMarketListing(listing.id);
              } catch (err) {
                addNotification(
                  err instanceof Error ? err.message : uiLang === 'en' ? 'Error cancelling listing.' : 'Erro ao cancelar anúncio.'
                );
                return false;
              }
            } else {
              setListings((prev) => prev.filter((l) => l.id !== listing.id));
            }
            sound.playClick();
            if (listing.pokemon) {
              setPcBox((b) => [...b, listing.pokemon!]);
              addNotification(uiLang === 'en' ? `Removed ${listing.pokemon.name} from the Marketplace (returned to PC).` : `Retirou ${listing.pokemon.name} do Marketplace (devolvido ao PC).`);
            } else if (listing.item) {
              grantItem(listing.item.id, listing.item.count);
              addNotification(
                uiLang === 'en' ? `Removed ${listing.item.count}x ${listing.item.name} from the Marketplace (returned to your Bag).` : `Retirou ${listing.item.count}x ${listing.item.name} do Marketplace (devolvido à Mochila).`
              );
            }
            return true;
          }}
          addNotification={addNotification}
          onClose={() => setActiveModal(null)}
        />
      )}

      {(activeModal === 'casino' || activeModal === 'casino_slots' || activeModal === 'casino_prizes') && (
        <Casino
          initialView={activeModal === 'casino_prizes' ? 'prizes' : 'slots'}
          pokedollars={pokedollars}
          setPokedollars={setPokedollars}
          casinoCoins={casinoCoins}
          setCasinoCoins={setCasinoCoins}
          inventory={inventory}
          onGrantItem={grantItem}
          onReceivePokemon={(pk) => {
            setCaughtSpeciesIds((prev) => (prev.includes(pk.speciesId) ? prev : [...prev, pk.speciesId]));
            if (party.length < 6) {
              setParty((p) => [...p, pk]);
              addNotification(uiLang === 'en' ? `🎉 ${pk.name} joined your Team!` : `🎉 ${pk.name} entrou para a sua Equipe!`);
            } else {
              setPcBox((b) => [...b, pk]);
              addNotification(uiLang === 'en' ? `💻 ${pk.name} was sent to your PC Box!` : `💻 ${pk.name} foi enviado para o seu PC Box!`);
            }
          }}
          trainerName={publicTrainerName}
          addNotification={addNotification}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'events' && (
        <EventsModal
          events={events}
          seasonalActive={getActiveSeasonalEvent()}
          claimedGifts={claimedEventGifts}
          caughtIds={caughtSpeciesIds}
          dexProgress={(() => {
            const a = getActiveSeasonalEvent();
            return a ? countEventDexProgress(caughtSpeciesIds, a) : 0;
          })()}
          onClaimGift={handleClaimEventGift}
          onTravelToEvent={handleTravelToEvent}
          onTriggerBossBattle={(ev) => {
            setActiveModal(null);
            const sp = POKEMON_SPECIES.find((s) => s.id === ev.bossSpeciesId) || POKEMON_SPECIES[0];
            const bossInstance = createPokemonInstance(sp, ev.bossLevel, {
              perfectIvs: true,
              hiddenAbility: true,
              shiny: Math.random() < 0.03,
              ot: 'Raid Boss',
            });
            bossInstance.stats.maxHp = Math.floor(bossInstance.stats.maxHp * 1.6);
            bossInstance.stats.hp = bossInstance.stats.maxHp;
            addHuntingExp(getHuntingEncounterExp([bossInstance]));
            setActiveBattle({
              mode: 'boss',
              title: uiLang === 'en' ? `Seasonal Raid · ${ev.bossName}` : `Raid Sazonal · ${ev.bossName}`,
              enemies: [bossInstance],
              currentEnemyIndex: 0,
              eventId: ev.id,
              rewardMoney: 7500,
              rewardGems: 100,
            });
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'profile' && (
        <TrainerProfile
          customization={customization}
          uid={firebaseUser?.uid}
          badges={badges}
          championsDefeated={defeatedNpcs.filter((id) => id.startsWith('champ_')).length}
          pokedollars={pokedollars}
          gems={gems}
          elo={pvpElo}
          caughtCount={caughtSpeciesIds.length}
          trainerLevel={trainerLevel}
          fishingLevel={fishingLevel}
          fishingExp={fishingExp}
          miningLevel={miningLevel}
          miningExp={miningExp}
          huntingLevel={huntingLevel}
          huntingExp={huntingExp}
          lastGoldRushClaim={lastGoldRushClaim}
          onClaimGoldRush={handleClaimGoldRush}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'fly_map' && (
        <FlyMapModal
          currentZoneId={activeInteriorZone?.parentZoneId || currentZoneId}
          badges={badges}
          defeatedNpcs={defeatedNpcs}
          ownedItemIds={inventory.filter((i) => i.count > 0).map((i) => i.id)}
          onFlyToZone={(zoneId) => {
            setActiveInteriorZone(null);
            setMountMode('walk');
            setCurrentZoneId(zoneId);
            setPlayerPos({ x: 15, y: 11 });
            setActiveModal(null);
            addNotification(uiLang === 'en' ? `🕊️ Flew to ${WORLD_ZONES[zoneId].name}!` : `🕊️ Voou para ${WORLD_ZONES[zoneId].name}!`);
            triggerRegionStoryIfNew(WORLD_ZONES[zoneId].region);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'horde_radar' && (
        <HordeRadarModal
          outbreaks={activeOutbreaks}
          currentZoneId={activeInteriorZone?.parentZoneId || currentZoneId}
          badgesCount={badges.length}
          onTravelToZone={(zoneId) => {
            setActiveInteriorZone(null);
            setMountMode('walk');
            setCurrentZoneId(zoneId);
            setPlayerPos({ x: 15, y: 11 });
            setActiveModal(null);
            addNotification(uiLang === 'en' ? `✨ Traveled to the Outbreak at ${WORLD_ZONES[zoneId].name}!` : `✨ Viajou até o Outbreak em ${WORLD_ZONES[zoneId].name}!`);
            triggerRegionStoryIfNew(WORLD_ZONES[zoneId].region);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'pause' && (
        <div className="fixed inset-0 bg-slate-950/85 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-sm w-full max-h-[92dvh] overflow-y-auto shadow-2xl flex flex-col gap-2.5 text-center">
            <h2 className="font-display font-bold text-xl text-white">{uiLang === 'en' ? 'Pause Menu' : 'Menu de Pausa'}</h2>
            <p className="text-xs text-slate-400">
              {customization.name} · {badges.length}/{BADGES.length}{uiLang === 'en' ? ' Badges · ' : ' Insígnias · '}{caughtSpeciesIds.length} Pokédex
            </p>
            <button
              onClick={() => { sound.playClick(); setActiveModal(null); }}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs cursor-pointer"
            >
              {uiLang === 'en' ? 'Continue Adventure' : 'Continuar Aventura'}
            </button>
            <button
              onClick={() => { sound.playClick(); setActiveModal('options'); }}
              className="w-full py-2.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-amber-200 font-bold rounded-xl text-xs cursor-pointer"
            >
              {uiLang === 'en' ? '⚙️ Options & Controls' : '⚙️ Opções & Controles'}
            </button>
            {firebaseUser && !offlineGuest ? (
              <button
                onClick={() => {
                  saveLocalCheckpoint(false);
                  saveProgressToCloud(true);
                }}
                disabled={cloudSaving}
                className="w-full py-2.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 font-bold rounded-xl text-xs cursor-pointer disabled:opacity-60"
              >
                {cloudSaving ? uiLang === 'en' ? 'Saving Progress...' : 'Salvando Progresso...' : uiLang === 'en' ? '☁️ Save Progress Online' : '☁️ Salvar Progresso Online'}
              </button>
            ) : (
              <button
                onClick={() => saveLocalCheckpoint(true)}
                className="w-full py-2.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 font-bold rounded-xl text-xs cursor-pointer"
              >
                {uiLang === 'en' ? '💾 Save Local Checkpoint' : '💾 Salvar Checkpoint Local'}
              </button>
            )}
            <button
              onClick={async () => {
                saveLocalCheckpoint(false);
                if (firebaseUser && !offlineGuest) {
                  await saveProgressToCloud(false);
                }
                setActiveModal(null);
                setGameStarted(false);
              }}
              className="w-full py-2.5 bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 font-bold rounded-xl text-xs cursor-pointer"
            >
              {uiLang === 'en' ? 'Back to Title Screen' : 'Voltar à Tela Inicial'}
            </button>
            {firebaseUser && (
              <button
                onClick={async () => {
                  await logoutFirebase();
                  setActiveModal(null);
                  setGameStarted(false);
                }}
                className="w-full py-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 font-semibold rounded-xl text-[11px] cursor-pointer"
              >
                {uiLang === 'en' ? 'Log Out' : 'Desconectar Conta'}
              </button>
            )}
          </div>
        </div>
      )}
      {activeModal === 'crafting' && (
        <CraftingModal
          inventory={inventory}
          pokedollars={pokedollars}
          miningLevel={miningLevel}
          fishingLevel={fishingLevel}
          trainerLevel={trainerLevel}
          maxPokemonLevel={maxPokemonLevel}
          badgesCount={badges.length}
          onCraftRecipe={handleCraftRecipe}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === 'options' && (
        <OptionsModal onClose={() => setActiveModal(null)} />
      )}
      {activeStoryChapter && (
        <StoryCutsceneModal
          chapter={activeStoryChapter}
          onFinish={() => {
            if (activeStoryChapter.region === 'kanto') {
              setStoryIntroSeen(true);
            }
            setActiveStoryChapter(null);
          }}
        />
      )}

      {activeStarterOffer && (
        <RegionalStarterModal
          offer={activeStarterOffer}
          spriteMode={spriteMode}
          onSelectStarter={handleSelectRegionalStarter}
          onClose={() => setActiveStarterOffer(null)}
        />
      )}

      {(activeModal === 'move_tutor' ||
        activeModal === 'egg_tutor' ||
        activeModal === 'move_relearner' ||
        activeModal === 'move_deleter' ||
        activeModal === 'nature_expert') && (
        <MoveServicesModal
          mode={activeModal}
          party={party}
          pcBox={pcBox}
          pokedollars={pokedollars}
          pvpPoints={pvpPoints}
          gems={gems}
          onSpendCurrency={(currency, amount) => {
            if (amount <= 0) return true;
            if (currency === 'pokedollars') {
              if (pokedollars < amount) return false;
              setPokedollars((p) => p - amount);
              return true;
            }
            if (currency === 'pvpPoints') {
              if (pvpPoints < amount) return false;
              setPvpPoints((pts) => Math.max(0, pts - amount));
              return true;
            }
            if (gems < amount) return false;
            setGems((g) => Math.max(0, g - amount));
            return true;
          }}
          onUpdatePokemon={(updated) => {
            setParty((prev) => prev.map((p) => (p.uid === updated.uid ? updated : p)));
            setPcBox((prev) => prev.map((p) => (p.uid === updated.uid ? updated : p)));
          }}
          addNotification={addNotification}
          onClose={() => setActiveModal(null)}
        />
      )}

      {(activeModal === 'travel_boat' || activeModal === 'travel_train') && (
        <TravelModal
          mode={activeModal}
          currentZoneId={activeInteriorZone?.parentZoneId || currentZoneId}
          badgesCount={badges.length}
          pokedollars={pokedollars}
          ownedItemIds={inventory.filter((i) => i.count > 0).map((i) => i.id)}
          onTravel={(stop: TransportStop) => {
            if (badges.length < stop.requiredBadges) {
              addNotification(uiLang === 'en' ? `Requires ${stop.requiredBadges} Badges to travel to ${stop.titleEn ?? stop.title}!` : `Requer ${stop.requiredBadges} Insígnias para viajar até ${stop.title}!`);
              return;
            }
            if (stop.requiresItemId && !hasItem(stop.requiresItemId)) {
              const passName =
                stop.requiresItemId === 'tri_pass'
                  ? 'Tri-Pass'
                  : stop.requiresItemId === 'rainbow_pass'
                    ? 'Rainbow Pass'
                    : stop.requiresItemId;
              addNotification(uiLang === 'en' ? `🎫 Boarding blocked: you need the ${passName}!` : `🎫 Embarque bloqueado: você precisa do ${passName}!`);
              return;
            }
            if (pokedollars < stop.ticketPrice) {
              addNotification(uiLang === 'en' ? 'Not enough PokéDollars for the fare!' : 'PokéDollars insuficientes para a passagem!');
              return;
            }
            if (stop.ticketPrice > 0) {
              setPokedollars((p) => p - stop.ticketPrice);
            }
            sound.playHeal();
            setActiveInteriorZone(null);
            setMountMode('walk');
            setCurrentZoneId(stop.zoneId);
            setPlayerPos({ x: stop.arrivalX, y: stop.arrivalY });
            setActiveModal(null);
            addNotification(
              uiLang === 'en' ? `${activeModal === 'travel_boat' ? '⚓ Disembarked' : '🚆 Arrived'} at ${stop.titleEn ?? stop.title}!` : `${activeModal === 'travel_boat' ? '⚓ Desembarcou' : '🚆 Chegou'} em ${stop.title}!`
            );
            triggerRegionStoryIfNew(stop.region);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {(activeModal === 'daycare' ||
        activeModal === 'fossil_reviver' ||
        activeModal === 'relic_buyer') && (
        <DaycareFossilRelicModal
          mode={activeModal}
          party={party}
          pcBox={pcBox}
          inventory={inventory}
          pokedollars={pokedollars}
          gems={gems}
          trainerName={publicTrainerName}
          onSpendPokedollars={(amt) => setPokedollars((p) => Math.max(0, p - amt))}
          onSpendGems={(amt) => setGems((g) => Math.max(0, g - amt))}
          onGrantPokedollars={(amt) => setPokedollars((p) => p + amt)}
          onGrantGems={(amt) => setGems((g) => g + amt)}
          onConsumeItem={(id, qty) => consumeItem(id, qty)}
          onReceivePokemon={(pk) => {
            setCaughtSpeciesIds((prev) =>
              prev.includes(pk.speciesId) ? prev : [...prev, pk.speciesId]
            );
            if (party.length < 6) {
              setParty((p) => [...p, pk]);
              addNotification(uiLang === 'en' ? `🎉 ${pk.name} joined your Team!` : `🎉 ${pk.name} entrou para sua Equipe!`);
            } else {
              setPcBox((b) => [...b, pk]);
              addNotification(uiLang === 'en' ? `💻 ${pk.name} was sent to your PC Box!` : `💻 ${pk.name} foi enviado para o seu PC Box!`);
            }
          }}
          addNotification={addNotification}
          onClose={() => setActiveModal(null)}
        />
      )}

      {pendingEvolution && (() => {
        const mon = party.find((p) => p.uid === pendingEvolution.uid);
        const evoSp = POKEMON_SPECIES.find((s) => s.id === pendingEvolution.toSpeciesId);
        if (!mon || !evoSp) return null;
        return (
          <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-4">
            <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl border border-white/10 bg-slate-900 p-5 shadow-2xl">
              <div className="text-xs font-bold uppercase tracking-widest text-amber-300 mb-2">{uiLang === 'en' ? 'Evolution' : 'Evolução'}</div>
              <div className="text-lg font-black text-white mb-1">{uiLang === 'en' ? 'What? ' : 'O que? '}{mon.name}{uiLang === 'en' ? ' is evolving!' : ' está evoluindo!'}</div>
              <div className="text-sm text-slate-300 mb-4">{mon.name}{uiLang === 'en' ? ' can evolve into ' : ' pode evoluir para '}<span className="font-bold text-emerald-300">{evoSp.name}</span>{uiLang === 'en' ? '. Do you want to evolve?' : '. Deseja evoluir?'}</div>
              <div className="flex items-center justify-center gap-4 mb-4">
                <img src={mon.sprite} alt={mon.name} className="w-20 h-20 object-contain" style={{ imageRendering: 'pixelated' }} />
                <div className="text-2xl text-slate-400">→</div>
                <img src={evoSp.sprite} alt={evoSp.name} className="w-20 h-20 object-contain" style={{ imageRendering: 'pixelated' }} />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setPendingEvolution(null);
                  }}
                  className="flex-1 rounded-xl border border-white/10 bg-slate-800 px-4 py-2 text-sm font-bold text-slate-200 hover:bg-slate-700"
                >
                  {uiLang === 'en' ? 'Cancel (B)' : 'Cancelar (B)'}
                </button>
                <button
                  onClick={() => {
                    const evolved = resolvePendingEvolution(mon, pendingEvolution.toSpeciesId);
                    const next = partyRef.current.map((p) => (p.uid === mon.uid ? evolved : p));
                    partyRef.current = next;
                    setParty(next);
                    setCaughtSpeciesIds((prev) => Array.from(new Set([...prev, evolved.speciesId])));
                    addNotification(uiLang === 'en' ? `Congratulations! ${mon.name} evolved into ${evoSp.name}!` : `Parabéns! ${mon.name} evoluiu para ${evoSp.name}!`);
                    sound.playEvolutionStart?.();
                    setPendingEvolution(null);
                  }}
                  className="flex-1 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-black text-white hover:bg-emerald-400"
                >
                  {uiLang === 'en' ? 'Evolve' : 'Evoluir'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {pendingMoveLearn && !pendingEvolution && (() => {
        const mon = party.find((p) => p.uid === pendingMoveLearn.uid);
        if (!mon) return null;
        const move = pendingMoveLearn.move;
        const full = (mon.moves || []).length >= 4;
        return (
          <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-4">
            <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-2xl border border-white/10 bg-slate-900 p-5 shadow-2xl">
              <div className="text-xs font-bold uppercase tracking-widest text-sky-300 mb-2">{uiLang === 'en' ? 'Learn move' : 'Aprender golpe'}</div>
              <div className="text-lg font-black text-white mb-1">{mon.name}{uiLang === 'en' ? ' wants to learn ' : ' quer aprender '}{move.name}</div>
              <div className="text-sm text-slate-300 mb-3">
                {uiLang === 'en' ? 'Type ' : 'Tipo '}{move.type} · {move.category}{uiLang === 'en' ? ' · Power ' : ' · Poder '}{move.power || '—'} · Acc {move.accuracy}%
                {full ? uiLang === 'en' ? ' · Choose a move to forget, or cancel.' : ' · Escolha um golpe para esquecer, ou cancele.' : ''}
              </div>
              {full && (
                <div className="grid grid-cols-2 gap-2 mb-3">
                  {(mon.moves || []).map((m, idx) => (
                    <button
                      key={`${m.id}-${idx}`}
                      onClick={() => {
                        const nextMoves = (mon.moves || []).map((mm, i) => (i === idx ? { ...move } : { ...mm }));
                        const next = partyRef.current.map((p) => (p.uid === mon.uid ? { ...p, moves: nextMoves } : p));
                        partyRef.current = next;
                        setParty(next);
                        addNotification(uiLang === 'en' ? `${mon.name} forgot ${m.name} and learned ${move.name}!` : `${mon.name} esqueceu ${m.name} e aprendeu ${move.name}!`);
                        setPendingMoveLearnQueue((q) => { const [n, ...r] = q; setTimeout(() => setPendingMoveLearn(n ?? null), 0); return r; });
                      }}
                      className="rounded-lg border border-white/10 bg-slate-800 px-3 py-2 text-left text-xs text-slate-200 hover:bg-slate-700"
                    >
                      <div className="font-bold">{m.name}</div>
                      <div className="text-slate-400">{m.type} · {m.power || '—'} BP</div>
                    </button>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    addNotification(uiLang === 'en' ? `${mon.name} did not learn ${move.name}.` : `${mon.name} não aprendeu ${move.name}.`);
                    setPendingMoveLearnQueue((q) => { const [n, ...r] = q; setTimeout(() => setPendingMoveLearn(n ?? null), 0); return r; });
                  }}
                  className="flex-1 rounded-xl border border-white/10 bg-slate-800 px-4 py-2 text-sm font-bold text-slate-200 hover:bg-slate-700"
                >
                  {uiLang === 'en' ? 'Do not learn' : 'Não aprender'}
                </button>
                {!full && (
                  <button
                    onClick={() => {
                      const nextMoves = [...(mon.moves || []).map((mm) => ({ ...mm })), { ...move }];
                      const next = partyRef.current.map((p) => (p.uid === mon.uid ? { ...p, moves: nextMoves } : p));
                      partyRef.current = next;
                      setParty(next);
                      addNotification(uiLang === 'en' ? `${mon.name} learned ${move.name}!` : `${mon.name} aprendeu ${move.name}!`);
                      setPendingMoveLearnQueue((q) => { const [n, ...r] = q; setTimeout(() => setPendingMoveLearn(n ?? null), 0); return r; });
                    }}
                    className="flex-1 rounded-xl bg-sky-500 px-4 py-2 text-sm font-black text-white hover:bg-sky-400"
                  >
                    {uiLang === 'en' ? 'Learn' : 'Aprender'}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      <GlobalChat
        uid={firebaseUser?.uid || 'offline'}
        isAuthenticated={Boolean(firebaseUser) && !offlineGuest}
        announcements={pvpSocket.announcements}
        inBattle={Boolean(pvpSocket.room || activeBattle)}
      />

      {/* DEV MODE: acesso total p/ teste — só dono/localhost, botão acima do chat */}
      {isDevOwner && !activeBattle && !pvpSocket.room && !activeModal && (
        <>
      <button
        type="button"
        onClick={() => setShowDevPanel((s) => !s)}
        className="fixed bottom-[calc(max(12px,env(safe-area-inset-bottom))+164px)] sm:bottom-[calc(max(12px,env(safe-area-inset-bottom))+96px)] right-2 sm:right-4 z-[80] min-h-11 min-w-11 rounded-full bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-black px-4 py-2.5 shadow-lg shadow-black/50 border border-fuchsia-300/50 cursor-pointer"
        title={uiLang === 'en' ? 'DEV Mode: badges, teleport and resources' : "Modo DEV: insígnias, teleporte e recursos"}
      >
        🛠️ DEV
      </button>
      {showDevPanel && (
        <div className="fixed bottom-[calc(max(12px,env(safe-area-inset-bottom))+132px)] sm:bottom-[calc(max(12px,env(safe-area-inset-bottom))+64px)] right-2 sm:right-4 z-[80] w-[320px] max-w-[92vw] max-h-[calc(100dvh-180px)] overflow-y-auto rounded-2xl bg-slate-950/95 border border-fuchsia-400/40 shadow-2xl shadow-black/70 p-4 text-white">
          <div className="flex items-center justify-between mb-1">
            <div className="font-black text-sm">{uiLang === 'en' ? '🛠️ DEV MODE' : '🛠️ MODO DEV'}</div>
            <button type="button" onClick={() => setShowDevPanel(false)} className="text-slate-400 hover:text-white text-lg leading-none cursor-pointer">×</button>
          </div>
          <div className="text-[11px] text-slate-400 mb-3">
            {uiLang === 'en' ? 'Current zone: ' : 'Zona atual: '}<strong className="text-fuchsia-200">{WORLD_ZONES[currentZoneId]?.name || currentZoneId}</strong>
            {' · '}{uiLang === 'en' ? 'Badges: ' : 'Insígnias: '}{badges.length}/{BADGES.length}
          </div>
          <div className="grid grid-cols-2 gap-2 mb-3">
            <button type="button" onClick={devGrantAllBadges} className="rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black px-2 py-2 cursor-pointer">{uiLang === 'en' ? '🏅 All Badges' : '🏅 Todas Insígnias'}</button>
            <button type="button" onClick={devGrantRiches} className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black px-2 py-2 cursor-pointer">💰 +$100k / +5k💎</button>
            <button type="button" onClick={devGrantKit} className="rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black px-2 py-2 cursor-pointer">{uiLang === 'en' ? '🎒 Supreme Kit' : '🎒 Kit Supremo'}</button>
            <button type="button" onClick={() => { healAllParty(); addNotification(uiLang === 'en' ? '🛠️ DEV: team healed!' : '🛠️ DEV: equipe curada!'); }} className="rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-black px-2 py-2 cursor-pointer">{uiLang === 'en' ? '🏥 Heal Team' : '🏥 Curar Equipe'}</button>
            <button type="button" onClick={devPartyLevel100} className="rounded-lg bg-violet-500 hover:bg-violet-400 text-white text-xs font-black px-2 py-2 cursor-pointer col-span-2">{uiLang === 'en' ? '⭐ Team Lv.100' : '⭐ Equipe Nv.100'}</button>
            <button type="button" onClick={devUberTeam} className="rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-black px-2 py-2 cursor-pointer col-span-2">{uiLang === 'en' ? '☠️ UBER Team Lv.100 Shiny' : '☠️ Time UBER Lv.100 Shiny'}</button>
            <button type="button" onClick={devEeveelutionTeam} className="rounded-lg bg-gradient-to-r from-sky-500 via-fuchsia-500 to-amber-400 hover:brightness-110 text-slate-950 text-xs font-black px-2 py-2 cursor-pointer col-span-2">{uiLang === 'en' ? '🌈 EEVEE LUTIONS Team Lv.100 (party + Box)' : '🌈 Time EEVEE LUTIONS Lv.100 (party + Box)'}</button>
            <button type="button" onClick={() => setShowDevCustomizer(true)} className="rounded-lg bg-pink-600 hover:bg-pink-500 text-white text-xs font-black px-2 py-2 cursor-pointer col-span-2">{uiLang === 'en' ? '🎨 Change Trainer Appearance' : '🎨 Mudar Aparência do Treinador'}</button>
            <button type="button" onClick={devEquipPrimalOrbs} className="rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-black px-2 py-2 cursor-pointer col-span-2">{uiLang === 'en' ? '🔴🔵 Equip Primal Orbs' : '🔴🔵 Equipar Orbs Primais'}</button>
            <button type="button" onClick={devGrantHerbOrbs} className="rounded-lg bg-lime-600 hover:bg-lime-500 text-white text-xs font-black px-2 py-2 cursor-pointer col-span-2">{uiLang === 'en' ? '🌿 Power Herb + Primal Orbs' : '🌿 Power Herb + Orbes Primais'}</button>
            <button type="button" onClick={devGrantAllItems} className="rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black px-2 py-2 cursor-pointer col-span-2">{uiLang === 'en' ? '🎁 ALL Game Items' : '🎁 TODOS os Itens do Jogo'}</button>
            <button type="button" onClick={() => setShowMapEditor(true)} className="rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-black px-2 py-2 cursor-pointer col-span-2">{uiLang === 'en' ? '🗺️ Map Editor (paint tiles)' : '🗺️ Editor de Mapa (pintar tiles)'}</button>
          </div>
          {showMapEditor && <MapEditor key={currentZone.id} zone={currentZone} onClose={() => setShowMapEditor(false)} />}

          {/* DEV: iluminação / clima (não mexe em dados salvos) */}
          <div className="mb-3 grid grid-cols-2 gap-2">
            <label className="block text-[11px] font-bold text-slate-300">
              {uiLang === 'en' ? '🌗 Time of day' : '🌗 Hora do dia'}
              <select
                value={envPhase}
                onChange={(e) => {
                  const v = e.target.value as DayPhase | 'auto';
                  setEnvPhase(v);
                  setEnvironmentOverride({ phase: v === 'auto' ? null : v });
                }}
                className="mt-1 w-full rounded-lg bg-slate-800 border border-slate-600 text-xs px-2 py-2 cursor-pointer"
              >
                <option value="auto">{uiLang === 'en' ? 'Automatic (clock)' : 'Automático (relógio)'}</option>
                <option value="day">{uiLang === 'en' ? '☀️ Day' : '☀️ Dia'}</option>
                <option value="dusk">{uiLang === 'en' ? '🌇 Dusk' : '🌇 Entardecer'}</option>
                <option value="night">{uiLang === 'en' ? '🌙 Night' : '🌙 Noite'}</option>
                <option value="dawn">{uiLang === 'en' ? '🌅 Dawn' : '🌅 Amanhecer'}</option>
              </select>
            </label>
            <label className="block text-[11px] font-bold text-slate-300">
              {uiLang === 'en' ? '🌦️ Weather' : '🌦️ Clima'}
              <select
                value={envWeather}
                onChange={(e) => {
                  const v = e.target.value as WeatherKind | 'auto';
                  setEnvWeather(v);
                  setEnvironmentOverride({ weather: v });
                }}
                className="mt-1 w-full rounded-lg bg-slate-800 border border-slate-600 text-xs px-2 py-2 cursor-pointer"
              >
                <option value="auto">{uiLang === 'en' ? 'Automatic (by map)' : 'Automático (por mapa)'}</option>
                <option value="none">{uiLang === 'en' ? '☀️ Clear' : '☀️ Limpo'}</option>
                <option value="rain">{uiLang === 'en' ? '🌧️ Rain' : '🌧️ Chuva'}</option>
                <option value="fog">{uiLang === 'en' ? '🌫️ Fog' : '🌫️ Névoa'}</option>
                <option value="sandstorm">{uiLang === 'en' ? '🏜️ Sandstorm' : '🏜️ Tempestade de areia'}</option>
                <option value="snow">{uiLang === 'en' ? '❄️ Snow' : '❄️ Neve'}</option>
                <option value="sun">{uiLang === 'en' ? '🔥 Hot sun' : '🔥 Sol quente'}</option>
              </select>
            </label>
          </div>
          <label className="block text-[11px] font-bold text-slate-300 mb-1">{uiLang === 'en' ? '🌀 Teleport to any map:' : '🌀 Teleporte para qualquer mapa:'}</label>
          <select
            value={devTargetZone}
            onChange={(e) => setDevTargetZone(e.target.value)}
            className="w-full rounded-lg bg-slate-800 border border-slate-600 text-xs px-2 py-2 mb-2 cursor-pointer"
          >
            <option value="">{uiLang === 'en' ? '— choose the map —' : '— escolha o mapa —'}</option>
            {Object.entries(WORLD_ZONES)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([id, z]) => (
                <option key={id} value={id}>{z.name} ({id})</option>
              ))}
          </select>
          <button
            type="button"
            disabled={!devTargetZone}
            onClick={() => devTeleport(devTargetZone)}
            className="w-full rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 disabled:opacity-40 text-white text-xs font-black px-2 py-2.5 cursor-pointer disabled:cursor-not-allowed"
          >
            {uiLang === 'en' ? '🌀 TELEPORT' : '🌀 TELEPORTAR'}
          </button>
          <div className="text-[10px] text-slate-500 mt-2">{uiLang === 'en' ? 'Local test access (does not touch Firebase).' : 'Acesso local de teste (não mexe no Firebase).'}</div>

          {/* DEV: adicionar QUALQUER Pokémon (igual ao teleporte, com busca) */}
          <div className="mt-3 pt-3 border-t border-slate-700">
            <label className="block text-[11px] font-bold text-slate-300 mb-1">{uiLang === 'en' ? '🧬 Add any Pokémon:' : '🧬 Adicionar qualquer Pokémon:'}</label>
            <input
              value={devSpeciesQuery}
              onChange={(e) => setDevSpeciesQuery(e.target.value)}
              placeholder={uiLang === 'en' ? 'Search by name or No...' : "Buscar por nome ou nº..."}
              className="w-full rounded-lg bg-slate-800 border border-slate-600 text-xs px-2 py-2 mb-2 text-slate-100"
            />
            <select
              value={devSpeciesPick}
              onChange={(e) => setDevSpeciesPick(e.target.value ? Number(e.target.value) : '')}
              className="w-full rounded-lg bg-slate-800 border border-slate-600 text-xs px-2 py-2 mb-2 cursor-pointer"
            >
              <option value="">{uiLang === 'en' ? '— choose the Pokémon —' : '— escolha o Pokémon —'}</option>
              {POKEMON_SPECIES
                .filter((sp) => {
                  const q = devSpeciesQuery.trim().toLowerCase();
                  if (!q) return true;
                  return sp.name.toLowerCase().includes(q) || String(sp.id) === q;
                })
                .sort((a, b) => a.id - b.id)
                .map((sp) => (
                  <option key={sp.id} value={sp.id}>#{String(sp.id).padStart(3, '0')} {sp.name}</option>
                ))}
            </select>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <label className="flex items-center gap-1.5 rounded-lg bg-slate-800 border border-slate-600 px-2 py-1.5 text-[11px] font-bold text-slate-200 cursor-pointer">
                {uiLang === 'en' ? 'Lv.' : 'Nv.'}
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={devMonLevel}
                  onChange={(e) => setDevMonLevel(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
                  className="w-full bg-transparent text-slate-100 outline-none"
                />
              </label>
              <label className="flex items-center gap-1.5 rounded-lg bg-slate-800 border border-slate-600 px-2 py-1.5 text-[11px] font-bold text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={devMonShiny}
                  onChange={(e) => setDevMonShiny(e.target.checked)}
                  className="accent-amber-400"
                />
                ✨ Shiny
              </label>
              <label className="flex items-center gap-1.5 rounded-lg bg-slate-800 border border-slate-600 px-2 py-1.5 text-[11px] font-bold text-slate-200 cursor-pointer col-span-2">
                <input
                  type="checkbox"
                  checked={devMonToPc}
                  onChange={(e) => setDevMonToPc(e.target.checked)}
                  className="accent-sky-400"
                />
                {uiLang === 'en' ? 'Send to PC Box (otherwise to party if there is space)' : 'Mandar pro PC Box (senão vai pra party se tiver espaço)'}
              </label>
            </div>
            <button
              type="button"
              disabled={!devSpeciesPick}
              onClick={() => devAddPokemon(Number(devSpeciesPick))}
              className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-black px-2 py-2.5 cursor-pointer disabled:cursor-not-allowed"
            >
              {uiLang === 'en' ? '➕ ADD POKÉMON' : '➕ ADICIONAR POKÉMON'}
            </button>
          </div>

          {/* DEV: ENVIAR o Pokémon escolhido para OUTRO jogador, pelo nick */}
          <div className="mt-3 pt-3 border-t border-slate-700">
            <label className="block text-[11px] font-bold text-slate-300 mb-1">
              {uiLang === 'en' ? '🎁 Send Pokémon to a player (nick or ID — copy from their profile):' : '🎁 Enviar Pokémon para um jogador (nick ou ID — copie no perfil dele):'}
            </label>
            <input
              value={devGiftNick}
              onChange={(e) => setDevGiftNick(e.target.value)}
              placeholder={uiLang === 'en' ? 'person nick or ID...' : "nick ou ID da pessoa..."}
              className="w-full rounded-lg bg-slate-800 border border-slate-600 text-xs px-2 py-2 mb-2 text-slate-100"
            />
            <div className="grid grid-cols-2 gap-2 mb-2">
              <label className="flex items-center gap-1.5 rounded-lg bg-slate-800 border border-slate-600 px-2 py-1.5 text-[11px] font-bold text-slate-200 col-span-2">
                {uiLang === 'en' ? 'Nature:' : 'Natureza:'}
                <select
                  value={devGiftNature}
                  onChange={(e) => setDevGiftNature(e.target.value)}
                  className="flex-1 min-w-0 bg-slate-800 text-slate-100 outline-none cursor-pointer"
                >
                  <option value="">{uiLang === 'en' ? 'Random' : 'Aleatória'}</option>
                  {[...NATURE_LIST].sort().map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-1.5 rounded-lg bg-slate-800 border border-slate-600 px-2 py-1.5 text-[11px] font-bold text-slate-200 cursor-pointer col-span-2">
                <input
                  type="checkbox"
                  checked={devGiftHa}
                  onChange={(e) => setDevGiftHa(e.target.checked)}
                  className="accent-violet-400"
                />
                {uiLang === 'en' ? 'Hidden ability' : 'Hab. oculta (hidden ability)'}
              </label>
            </div>
            <div className="text-[10px] text-slate-500 mb-2">
              {uiLang === 'en' ? 'Uses the Pokémon/level/✨shiny chosen above. Works if the person is' : 'Usa o Pokémon/nível/✨shiny escolhidos acima. Funciona com a pessoa'}
              <b className="text-amber-300"> OFFLINE</b>{uiLang === 'en' ? ': goes straight to their PC Box' : ': vai direto pro PC Box'}
              {uiLang === 'en' ? ' (if their team is empty, it joins the party).' : ' dela (se a equipe dela estiver vazia, entra na party).'}
            </div>
            <button
              type="button"
              disabled={!devSpeciesPick || !devGiftNick.trim() || devGiftBusy}
              onClick={() => void devGiftPokemon()}
              className="w-full rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white text-xs font-black px-2 py-2.5 cursor-pointer disabled:cursor-not-allowed"
            >
              {devGiftBusy ? uiLang === 'en' ? '⏳ SENDING…' : '⏳ ENVIANDO…' : uiLang === 'en' ? '🎁 SEND GIFT (NICK OR ID)' : '🎁 ENVIAR PRESENTE (NICK OU ID)'}
            </button>
            <div className="text-[10px] text-slate-500 mt-3 mb-1.5">
              {uiLang === 'en' ? 'Or list the ' : 'Ou anuncia o '}<b className="text-slate-300">{uiLang === 'en' ? 'Ralts ✨ shiny Timid Lv.50' : 'Ralts ✨ shiny Timid Nv.50'}</b>{uiLang === 'en' ? ' in the Marketplace Global for ' : ' no Marketplace Global por '}<b className="text-amber-300">{DEV_RALTS_LISTING_PRICE}</b>{uiLang === 'en' ? ' — the buyer purchases it there and it goes straight to their party/box. (Logging into the DEV account already lists it automatically, once.)' : ' — a pessoa compra lá e ele entra direto na party/box dela. (Logar na conta DEV já anuncia sozinho, 1 vez.)'}
            </div>
            <button
              type="button"
              disabled={devRaltsBusy}
              onClick={() => void devListRalts(false)}
              className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-black px-2 py-2.5 cursor-pointer disabled:cursor-not-allowed"
            >
              {devRaltsBusy ? uiLang === 'en' ? '⏳ LISTING…' : '⏳ ANUNCIANDO…' : uiLang === 'en' ? `🛒 LIST RALTS TIMID SHINY LV.50 — ${DEV_RALTS_LISTING_PRICE}` : `🛒 ANUNCIAR RALTS TIMID SHINY NV.50 — ${DEV_RALTS_LISTING_PRICE}`}
            </button>
          </div>
        </div>
      )}

      {showDevCustomizer && (
        <TrainerCustomizer
          initial={customization}
          onSave={(c) => {
            setCustomization(c);
            setShowDevCustomizer(false);
            sound.playClick();
            addNotification(uiLang === 'en' ? '🎨 DEV: appearance updated!' : '🎨 DEV: aparência atualizada!');
          }}
          onClose={() => setShowDevCustomizer(false)}
        />
      )}
        </>
      )}
    </div>
  );
}
