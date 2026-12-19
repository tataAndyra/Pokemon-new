import React, { useState, useRef, useEffect } from 'react';
import { BattleContext, PokemonInstance, Move, Item, SpriteMode, StatusCondition, TrainerCustomization, ElementType, StatBlock } from '../types/game';
import {
  POKEMON_SPECIES,
  Z_MOVES,
  isMoveCompatibleWithZCrystal,
  isEvSpeedHalvingItem,
  resolveZMoveForMove,
  resolveZMoveForSet,
} from '../data/pokemonData';
import {
  ALL_MOVES,
  canHitSemiInvulnerable,
  doesMoveMakeContact,
  getTwoTurnMoveConfig,
  protectsFromContactEffects,
  TwoTurnSemiInvulnerable,
} from '../data/moves';
import { ALTERNATE_FORM_META, calculateStats, canPokemonMegaEvolve, getTypeEffectiveness, isMegaStoneItem, isZCrystalItem, TYPE_COLORS } from '../data/typeChart';
import { applyAlternateForm } from '../utils/progression';
import { BattleTerrainKind, BattleWeatherKind, calculateShowdownDamage, CONFUSION_SELF_HIT_CHANCE, confusionSelfHitDamage, getAtkBuffChance, getConfusionChance, getFlinchChance, getSecondaryDropChance, getSecondaryStatusChance, getStatusDropDelta, hasHeldItem, heldItemKey, rollConfusionTurns } from '../utils/battleCalc';
import { scoreAiMoves, type AiCombatantView } from '../utils/battleAI';
import { POKEMON_RARITY_META, pokemonRarityLabel } from '../utils/rarity';
import { BERRY_MAP } from '../utils/berries';
import { sound } from '../utils/audio';
import { getHpBarGradient, getMoveButtonStyle, getStatusUi } from '../utils/battleUi';
import { getPokemonFallbackUrl, getPokemonSpriteUrl, shouldFlipPlayerSprite } from '../utils/sprites';
import {
  getCachedSpriteMetrics,
  isAirborneSpecies,
  loadSpriteMetrics,
  SpriteTrimMetrics,
} from '../utils/spriteBounds';
import { getBattlePlatformWidth, getBattleSpeciesScale } from '../utils/pokemonScale';
import {
  BattleBiome,
  getArenaBgUrl,
  isBattleBackgroundReady,
  markBattleBackgroundReady,
  preloadBattleBackground,
} from '../utils/battleBackgrounds';
import { TrainerThrowCanvas } from './TrainerThrowCanvas';
import { type ActiveVfxEffect, PvpMoveVfx } from './PvpMoveVfx';
import { ChevronLeft, Sparkles, Zap, RefreshCw, Backpack, Shield, Flame, Snowflake, Swords, Settings, ArrowLeft, Footprints, Sun, CloudRain, Wind } from 'lucide-react';
import { AudioControlButton } from './AudioControlButton';
import { ItemIcon } from './ItemIcon';
import { POTION_HEAL_MAP, movePpEligible, moveBaseMaxPp } from './BagInventory';
import { gendersDiffer } from '../utils/gender';
import { getDayPhase } from '../utils/environment';
import { OptionsModal } from './OptionsModal';
import { formatKeyLabel, matchesHotkey, useGameSettings } from '../utils/settings';
import { useTranslate, useUiLanguage } from '../utils/i18n';

const PokeballSvg: React.FC<{ ballId?: string; className?: string }> = ({ ballId = 'pokeball', className = 'w-10 h-10' }) => (
  <ItemIcon itemId={ballId} className={className} />
);

export type ArenaBiome = BattleBiome;

export const BattlePlatform: React.FC<{
  biome: ArenaBiome;
  width: number;
  selected?: boolean;
  isPlayer?: boolean;
  uid?: string;
}> = ({ biome, width, selected, isPlayer, uid = '0' }) => {
  const height = Math.round(width * 0.34);
  const gradId = `pad-${biome}-${isPlayer ? 'p' : 'e'}-${uid}`;
  const palette =
    biome === 'arena'
      ? { top: '#1e293b', top2: '#334155', rim: '#0f172a', ring: '#38bdf8' }
      : biome === 'water'
      ? { top: '#fde68a', top2: '#eab308', rim: '#0284c7', ring: '#7dd3fc' }
      : biome === 'boss'
      ? { top: '#312e81', top2: '#1e1b4b', rim: '#090d16', ring: '#c084fc' }
      : biome === 'horde'
      ? { top: '#34d399', top2: '#065f46', rim: '#3f2e18', ring: '#a7f3d0' }
      : { top: '#4ade80', top2: '#15803d', rim: '#713f12', ring: '#bbf7d0' };

  return (
    <div
      className="relative pointer-events-none select-none flex items-center justify-center"
      style={{ width: `${width}px`, height: `${height}px` }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 220 76"
        className="w-full h-full overflow-visible drop-shadow-[0_10px_18px_rgba(0,0,0,0.6)]"
      >
        <defs>
          <radialGradient id={gradId} cx="50%" cy="42%" r="55%">
            <stop offset="0%" stopColor={palette.top} stopOpacity="0.95" />
            <stop offset="100%" stopColor={palette.top2} stopOpacity="0.92" />
          </radialGradient>
        </defs>
        {/* 3D Beveled Pedestal Rim */}
        <ellipse cx="110" cy="44" rx="104" ry="30" fill={palette.rim} opacity="0.92" />
        {/* Top Perspective Surface */}
        <ellipse
          cx="110"
          cy="36"
          rx="104"
          ry="29"
          fill={`url(#${gradId})`}
          stroke={selected ? '#fbbf24' : palette.ring}
          strokeWidth={selected ? '3.5' : '1.8'}
          strokeOpacity={selected ? '0.95' : '0.6'}
        />
        {/* Inner Arena Ring */}
        <ellipse
          cx="110"
          cy="36"
          rx="76"
          ry="19"
          fill="none"
          stroke={selected ? '#fde047' : '#ffffff'}
          strokeWidth="1.2"
          strokeOpacity={selected ? '0.65' : '0.24'}
          strokeDasharray={biome === 'boss' ? '6 5' : undefined}
        />
        {/* Ground Contact Shadow right beneath the Pokémon's feet */}
        <ellipse cx="110" cy="37" rx="54" ry="13" fill="rgba(2, 6, 23, 0.58)" />
      </svg>
    </div>
  );
};

interface GroundedSpriteProps {
  src: string;
  fallbackSrc?: string;
  alt: string;
  boxSize: number;
  speciesId: number;
  types: PokemonInstance['types'];
  flipX?: boolean;
  shiny?: boolean;
  hitFlash?: boolean;
  mega?: boolean;
  status?: StatusCondition;
  morphFlash?: boolean;
  lunge?: 'player' | 'enemy' | null;
  faintAnim?: boolean;
  semiInvulnerable?: TwoTurnSemiInvulnerable | null;
}

export const GroundedBattleSprite: React.FC<GroundedSpriteProps> = ({
  src,
  fallbackSrc,
  alt,
  boxSize,
  speciesId,
  types,
  flipX = false,
  shiny = false,
  hitFlash = false,
  mega = false,
  status = 'none',
  morphFlash = false,
  lunge = null,
  faintAnim = false,
  semiInvulnerable = null,
}) => {
  const [activeSrc, setActiveSrc] = useState(src);
  const [metrics, setMetrics] = useState<SpriteTrimMetrics | null>(() => getCachedSpriteMetrics(src) ?? null);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [metricsTimeout, setMetricsTimeout] = useState(false);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const prevSpeciesRef = useRef(speciesId);

  useEffect(() => {
    const sameSpeciesFormSwap = prevSpeciesRef.current === speciesId && imgLoaded && activeSrc !== src;
    prevSpeciesRef.current = speciesId;

    setImgError(false);
    const cached = getCachedSpriteMetrics(src);

    const swapToNewSrc = (resolvedUrl: string) => {
      setActiveSrc(resolvedUrl);
      if (cached) {
        setMetrics(cached);
        setMetricsTimeout(false);
      }
    };

    if (sameSpeciesFormSwap) {
      // Keep the current form visible until the Mega/alternate sprite finishes preloading
      let cancelled = false;
      const pre = new Image();
      pre.referrerPolicy = 'no-referrer';
      let swapped = false;
      const commit = (url: string) => {
        if (cancelled || swapped) return;
        swapped = true;
        swapToNewSrc(url);
        if (!cached) {
          loadSpriteMetrics(url).then((m) => {
            if (!cancelled) setMetrics(m);
          });
        }
      };
      pre.onload = () => commit(src);
      pre.onerror = () => {
        if (fallbackSrc && fallbackSrc !== src) commit(fallbackSrc);
        else commit(src);
      };
      pre.src = src;
      if (pre.complete && pre.naturalWidth > 0) {
        commit(src);
      } else {
        const safety = window.setTimeout(() => commit(src), 380);
        return () => {
          cancelled = true;
          window.clearTimeout(safety);
        };
      }
      return () => {
        cancelled = true;
      };
    }

    setActiveSrc(src);
    setNaturalSize(null);
    setImgLoaded(false);
    if (cached) {
      setMetrics(cached);
      setMetricsTimeout(false);
      return;
    }
    setMetrics(null);
    setMetricsTimeout(false);
    let active = true;
    const timer = window.setTimeout(() => {
      if (active) setMetricsTimeout(true);
    }, 320);
    loadSpriteMetrics(src).then((m) => {
      if (active) setMetrics(m);
    });
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [src, speciesId]);

  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setNaturalSize({ w: el.naturalWidth, h: el.naturalHeight });
      setImgLoaded(true);
    }
  }, [activeSrc]);

  useEffect(() => {
    if (activeSrc === src) return;
    const cached = getCachedSpriteMetrics(activeSrc);
    if (cached) {
      setMetrics(cached);
      return;
    }
    let active = true;
    loadSpriteMetrics(activeSrc).then((m) => {
      if (active) setMetrics(m);
    });
    return () => {
      active = false;
    };
  }, [activeSrc, src]);

  const airborne = isAirborneSpecies(speciesId, types);
  const isAnimatedGif = activeSrc.endsWith('.gif');
  const speciesScale = getBattleSpeciesScale(speciesId, mega);

  if (imgError) {
    return (
      <div
        style={{ width: `${boxSize}px`, height: `${boxSize}px` }}
        className="flex flex-col items-center justify-end pb-2 text-slate-300"
      >
        <div className="w-16 h-16 rounded-full bg-slate-800/80 border border-slate-600 flex items-center justify-center text-xs font-bold">
          {alt.slice(0, 3).toUpperCase()}
        </div>
      </div>
    );
  }

  // Strict canonical size rule anchored on measured opaque pixels + intrinsic aspect ratio lock (width: auto)
  // so small species never exceed larger species and wide/tall sprites NEVER compress or stretch.
  const trueNatW = naturalSize?.w ?? (metrics ? metrics.naturalWidth : 120);
  const trueNatH = naturalSize?.h ?? (metrics ? metrics.naturalHeight : 120);
  const useExactMetrics = Boolean(
    metrics &&
      !metrics.isFallback &&
      (!naturalSize ||
        Math.abs(metrics.naturalWidth / Math.max(1, metrics.naturalHeight) - trueNatW / Math.max(1, trueNatH)) < 0.08)
  );
  const trimW = useExactMetrics ? metrics!.trimWidth : trueNatW * 0.84;
  const trimH = useExactMetrics ? metrics!.trimHeight : trueNatH * 0.84;
  const visualMeasure = Math.max(1, trimH, trimW * 0.68);
  const targetOpaqueSpan = boxSize * speciesScale;
  const maxAllowedTrimWidth = boxSize * Math.min(1.52, Math.max(0.54, speciesScale * 1.42));

  let pixelRatio = targetOpaqueSpan / visualMeasure;
  if (trimW * pixelRatio > maxAllowedTrimWidth) {
    pixelRatio = maxAllowedTrimWidth / Math.max(1, trimW);
  }

  const imgDisplayHeight = Math.max(24, Math.round(trueNatH * pixelRatio));
  const readyToDisplay = imgLoaded && (Boolean(metrics) || metricsTimeout);

  const centerXFrac = useExactMetrics ? metrics!.centerXFrac : 0.5;
  const bottomFrac = useExactMetrics ? metrics!.bottomFrac : (isAnimatedGif ? 0.92 : 0.9);
  const hoverClass = speciesScale < 0.65 ? '-translate-y-2' : '-translate-y-3';

  const semiInvulnClass =
    semiInvulnerable === 'air'
      ? '-translate-y-7 opacity-40'
      : semiInvulnerable === 'ground' || semiInvulnerable === 'water'
      ? 'translate-y-4 opacity-35'
      : semiInvulnerable === 'shadow'
      ? 'opacity-20 brightness-75'
      : '';

  return (
    <div
      style={{ width: `${boxSize}px`, height: `${boxSize}px` }}
      className={`relative pointer-events-none select-none transition-all duration-300 ${semiInvulnClass} ${
        lunge === 'player' ? 'animate-lunge-player' : lunge === 'enemy' ? 'animate-lunge-enemy' : ''
      }`}
    >
      <div
        className={`absolute inset-0 ${
          airborne
            ? `${hoverClass} animate-float-slow`
            : isAnimatedGif
            ? ''
            : 'animate-breathe-grounded'
        }`}
      >
        <div className={`w-full h-full relative ${flipX ? '-scale-x-100' : ''} ${morphFlash ? 'animate-transform-morph' : faintAnim ? 'animate-faint-drop' : ''}`}>
          <img
            ref={imgRef}
            src={activeSrc}
            alt={alt}
            referrerPolicy="no-referrer"
            onLoad={(e) => {
              const nw = e.currentTarget.naturalWidth;
              const nh = e.currentTarget.naturalHeight;
              if (nw > 0 && nh > 0) {
                setNaturalSize({ w: nw, h: nh });
              }
              setImgLoaded(true);
            }}
            onError={() => {
              if (fallbackSrc && activeSrc !== fallbackSrc) {
                setActiveSrc(fallbackSrc);
              } else {
                setImgError(true);
              }
            }}
            style={{
              height: `${imgDisplayHeight}px`,
              width: 'auto',
              maxWidth: 'none',
              maxHeight: 'none',
              left: '50%',
              bottom: '0px',
              imageRendering: 'auto',
              transform: `translate(${-(centerXFrac * 100)}%, ${(1 - bottomFrac) * 100}%)`,
            }}
            className={`absolute transition-opacity duration-150 ${
              readyToDisplay ? 'opacity-100' : 'opacity-0'
            } ${
              status === 'freeze'
                ? 'brightness-110 saturate-75 drop-shadow-[0_0_12px_rgba(56,189,248,0.75)]'
                : mega
                ? 'drop-shadow-[0_0_10px_rgba(251,191,36,0.45)]'
                : shiny
                ? 'drop-shadow-[0_6px_14px_rgba(250,204,21,0.6)]'
                : 'drop-shadow-[0_10px_12px_rgba(0,0,0,0.6)]'
            } ${hitFlash ? 'animate-hit-flash' : ''} ${
              shiny && !isAnimatedGif ? 'brightness-125 saturate-150' : ''
            }`}
          />
          {status === 'freeze' && readyToDisplay && (
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-0 w-full h-full pointer-events-none opacity-65 drop-shadow-[0_0_8px_rgba(56,189,248,0.7)]"
              aria-hidden="true"
            >
              <polygon
                points="50,14 68,36 62,82 38,82 32,36"
                fill="rgba(125,211,252,0.18)"
                stroke="rgba(186,230,253,0.72)"
                strokeWidth="1.6"
              />
              <polygon
                points="32,48 50,30 68,48 60,82 40,82"
                fill="rgba(56,189,248,0.14)"
                stroke="rgba(224,242,254,0.6)"
                strokeWidth="1.2"
              />
            </svg>
          )}
        </div>
      </div>
    </div>
  );
};

export interface BattleVictorySummary {
  totalExp: number;
  notifications: string[];
  leveledCount: number;
  evolvedIds: number[];
  rewardMoney: number;
  rewardGems?: number;
  droppedItems?: { itemId: string; itemName: string; qty: number }[];
}

/** Snapshot serializável da batalha (refresh/queda de energia volta de onde parou). */
export interface BattleSnapshot {
  v: 1;
  savedAt: number;
  owner: string;
  battle: BattleContext;
  activeIdx: number;
  enemyIdx: number;
  enemies: PokemonInstance[];
  playerStages: { atk: number; def: number; spa: number; spd: number; spe: number };
  enemyStages: { atk: number; def: number; spa: number; spd: number; spe: number };
  isMega: boolean;
  zUsed: boolean;
  playerCharging: { uid: string; move: Move; moveIndex: number; baseMoveId?: string; semiInvulnerable: TwoTurnSemiInvulnerable | null } | null;
  enemyCharging: { uid: string; move: Move; moveIndex: number; baseMoveId?: string; semiInvulnerable: TwoTurnSemiInvulnerable | null } | null;
  weather: { kind: BattleWeatherKind; turns: number };
  terrain: { kind: BattleTerrainKind; turns: number };
  participated: string[];
  logs: string[];
}

interface Props {
  battle: BattleContext;
  party: PokemonInstance[];
  inventory: Item[];
  caughtSpeciesIds?: number[];
  customization?: TrainerCustomization;
  spriteMode?: SpriteMode;
  onUpdateParty: (newParty: PokemonInstance[]) => void;
  onConsumeItem: (itemId: string) => void;
  onCatchPokemon: (pokemon: PokemonInstance, defeatedOthers?: PokemonInstance[], participantUids?: string[]) => void;
  onBattleVictory: (
    battle: BattleContext,
    defeatedEnemies: PokemonInstance[],
    deferClose?: boolean,
    participantUids?: string[]
  ) => BattleVictorySummary | void;
  onCloseVictory?: () => void;
  onBattleDefeat: () => void;
  onFlee: () => void;
  restoreState?: BattleSnapshot | null;
  onBattleSnapshot?: (snap: BattleSnapshot) => void;
}

export const BattleScreen: React.FC<Props> = ({
  battle,
  party,
  inventory,
  caughtSpeciesIds = [],
  customization,
  spriteMode = '3d_showdown',
  onUpdateParty,
  onConsumeItem,
  onCatchPokemon,
  onBattleVictory,
  onCloseVictory,
  onBattleDefeat,
  onFlee,
  restoreState,
  onBattleSnapshot,
}) => {
  const settings = useGameSettings();
  const tr = useTranslate();
  const uiLang = useUiLanguage();
  const battleSpeedRef = useRef(settings.battleSpeed);
  battleSpeedRef.current = settings.battleSpeed;

  const firstAlive = Math.max(0, party.findIndex((p) => p.stats.hp > 0 && !p.isEgg));
  const [activeIdx, setActiveIdx] = useState(() => {
    const r = restoreState?.activeIdx;
    return r !== undefined && party[r] && party[r].stats.hp > 0 && !party[r].isEgg ? r : firstAlive;
  });
  // Quem entrou em campo nesta batalha — EVs só vão para os participantes.
  const participatedRef = useRef<Set<string>>(new Set<string>(restoreState?.participated || []));
  useEffect(() => {
    const pk = party[activeIdx];
    if (pk) participatedRef.current.add(pk.uid);
  }, [activeIdx, party]);
  const [enemies, setEnemies] = useState<PokemonInstance[]>(() =>
    battle.enemies.map((e) => ({
      ...e,
      stats: { ...e.stats },
      moves: e.moves.map((m) => ({ ...m })),
    }))
  );
  const [enemyIdx, setEnemyIdx] = useState(() => {
    const r = restoreState?.enemyIdx;
    return r !== undefined && r >= 0 && r < battle.enemies.length ? r : 0;
  });

  const [commandView, setCommandView] = useState<'root' | 'fight'>(() =>
    battle.mode === 'pvp' || restoreState?.playerCharging ? 'fight' : 'root'
  );
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [victorySummary, setVictorySummary] = useState<BattleVictorySummary | null>(null);
  const isQuickWildVictory = battle.mode === 'wild' || battle.mode === 'horde';
  // Fechamento automático da vitória: agendado UMA vez no momento da vitória (ref),
  // então nenhum re-render/settings consegue cancelar ou adiar — batalha fecha sozinha.
  const onCloseVictoryRef = useRef(onCloseVictory);
  onCloseVictoryRef.current = onCloseVictory;
  const victoryCloseTimerRef = useRef<number | null>(null);
  const scheduleVictoryAutoClose = (delayMs: number) => {
    if (victoryCloseTimerRef.current) window.clearTimeout(victoryCloseTimerRef.current);
    victoryCloseTimerRef.current = window.setTimeout(() => {
      victoryCloseTimerRef.current = null;
      onCloseVictoryRef.current?.();
    }, delayMs);
  };
  const cancelVictoryAutoClose = () => {
    if (victoryCloseTimerRef.current) {
      window.clearTimeout(victoryCloseTimerRef.current);
      victoryCloseTimerRef.current = null;
    }
  };
  useEffect(
    () => () => {
      if (victoryCloseTimerRef.current) window.clearTimeout(victoryCloseTimerRef.current);
    },
    []
  );
  // Rede de segurança: qualquer caminho que monte o painel de vitória agenda o fechamento sozinho.
  useEffect(() => {
    if (!victorySummary) return;
    scheduleVictoryAutoClose(isQuickWildVictory ? 1200 : 1800);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [victorySummary]);
  const [bagCursor, setBagCursor] = useState(0);
  const [switchCursor, setSwitchCursor] = useState(0);

  const [playerStages, setPlayerStages] = useState(() => restoreState?.playerStages || { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });
  const [enemyStages, setEnemyStages] = useState(() => restoreState?.enemyStages || { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });
  const [isMega, setIsMega] = useState(() => restoreState?.isMega || false);
  const [playerMegaMorph, setPlayerMegaMorph] = useState(false);
  const [zUsed, setZUsed] = useState(() => restoreState?.zUsed || false);
  const [zArmed, setZArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [screenShake, setScreenShake] = useState(false);
  const [enemyHitFlash, setEnemyHitFlash] = useState(false);
  const [enemyHitFlashAll, setEnemyHitFlashAll] = useState(false);
  const [playerHitFlash, setPlayerHitFlash] = useState(false);
  const [faintingEnemyIdx, setFaintingEnemyIdx] = useState<number | null>(null);
  const [playerFainting, setPlayerFainting] = useState(false);
  const [pveVfx, setPveVfx] = useState<ActiveVfxEffect | null>(null);
  const pveVfxIdRef = useRef(0);
  const [pokeballThrown, setPokeballThrown] = useState<string | null>(null);

  const [showBag, setShowBag] = useState(false);
  const [showSwitch, setShowSwitch] = useState(false);
  const [forcedSwitch, setForcedSwitch] = useState(false);

  const biome: ArenaBiome =
    battle.mode === 'gym' || battle.mode === 'pvp'
      ? 'arena'
      : battle.mode === 'horde'
      ? 'horde'
      : battle.mode === 'boss'
      ? 'boss'
      : battle.terrain === 'water'
      ? 'water'
      : 'meadow';
  const arenaBgUrl = getArenaBgUrl(biome);

  const [arenaImgError, setArenaImgError] = useState(false);
  const [arenaBgLoaded, setArenaBgLoaded] = useState<boolean>(() => isBattleBackgroundReady(arenaBgUrl));
  const [playerLunge, setPlayerLunge] = useState(false);
  const [enemyLungeIdx, setEnemyLungeIdx] = useState<number | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 960,
    height: typeof window !== 'undefined' ? Math.max(200, Math.floor(window.innerHeight * 0.4)) : 440,
  }));

  useEffect(() => {
    setArenaImgError(false);
    if (isBattleBackgroundReady(arenaBgUrl)) {
      setArenaBgLoaded(true);
      return;
    }
    setArenaBgLoaded(false);
    let active = true;
    preloadBattleBackground(arenaBgUrl).then((ok) => {
      if (active && ok) setArenaBgLoaded(true);
    });
    const fallbackTimer = window.setTimeout(() => {
      if (active) setArenaBgLoaded(true);
    }, 2500);
    return () => {
      active = false;
      window.clearTimeout(fallbackTimer);
    };
  }, [arenaBgUrl]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const partyRef = useRef(party);
  partyRef.current = party;
  const activeIdxRef = useRef(activeIdx);
  activeIdxRef.current = activeIdx;
  const enemiesRef = useRef(enemies);
  enemiesRef.current = enemies;
  const enemyIdxRef = useRef(enemyIdx);
  const playerTurnsOnFieldRef = useRef(0);
  const enemyTurnsOnFieldRef = useRef(0);
  const fleeAttemptsRef = useRef(0);
  useEffect(() => { playerTurnsOnFieldRef.current = 0; }, [activeIdx]);
  useEffect(() => { enemyTurnsOnFieldRef.current = 0; }, [enemyIdx]);
  enemyIdxRef.current = enemyIdx;
  const isMegaRef = useRef(isMega);
  isMegaRef.current = isMega;
  const playerStagesRef = useRef(playerStages);
  playerStagesRef.current = playerStages;
  const enemyStagesRef = useRef(enemyStages);
  enemyStagesRef.current = enemyStages;
  const playerProtectRef = useRef(false);
  const playerKingsShieldRef = useRef(false);
  const enemyProtectRef = useRef(false);
  const enemyKingsShieldRef = useRef(false);
  const playerFlinchRef = useRef(false);
  const enemyFlinchRef = useRef(false);

  interface HazardLayers {
    rocks: boolean;
    spikes: number;
    toxicSpikes: number;
    web: boolean;
  }
  const emptyHazards = (): HazardLayers => ({ rocks: false, spikes: 0, toxicSpikes: 0, web: false });
  const playerHazardsRef = useRef<HazardLayers>(emptyHazards());
  const enemyHazardsRef = useRef<HazardLayers>(emptyHazards());
  const pivotPendingRef = useRef<'before' | 'after' | null>(null);
  const playerRechargeRef = useRef<string | null>(null);
  const enemyRechargeRef = useRef<string | null>(null);
  const playerProtectCountRef = useRef(0);
  const enemyProtectCountRef = useRef(0);
  const sleepTurnsRef = useRef<Record<string, number>>({});
  const toxicCountersRef = useRef<Record<string, number>>({});
  // Habilidade/item do oponente só aparecem na placa quando revelados em batalha
  // (ativação observável) — sem isso, selvagem "mostra" a habilidade de graça.
  const abilityRevealedRef = useRef<Set<string>>(new Set());
  const itemRevealedRef = useRef<Set<string>>(new Set());
  const ALWAYS_KNOWN_ENEMY_ABILITY =
    /^(intimidate|drizzle|drought|sand stream|snow warning|electric surge|psychic surge|grassy surge|misty surge|download|trace|frisk|forewarn|anticipation|neutralizing gas|imposter|air lock|cloud nine|delta stream|desolate land|primordial sea)$/i;
  const isEnemyAbilityKnown = (e: PokemonInstance) =>
    battle.mode === 'boss' ||
    battle.mode === 'pvp' ||
    abilityRevealedRef.current.has(e.uid) ||
    ALWAYS_KNOWN_ENEMY_ABILITY.test((e.ability || '').trim());
  const isEnemyItemKnown = (e: PokemonInstance) =>
    battle.mode === 'boss' || battle.mode === 'pvp' || itemRevealedRef.current.has(e.uid);
  const revealEnemyAbility = (uid: string) => {
    abilityRevealedRef.current.add(uid);
  };
  const revealEnemyItem = (uid: string) => {
    itemRevealedRef.current.add(uid);
  };
  const confusionTurnsRef = useRef<Record<string, number>>({});
  const leechSeedRef = useRef<Record<string, 'me' | 'opp'>>({});
  const rampageRef = useRef<Record<string, { moveId: string; turnsLeft: number }>>({});
  const rageConfuseRef = useRef<Set<string>>(new Set());
  const choiceLockRef = useRef<Record<string, string>>({});
  // Telas/Tailwind/Substitute/Perish (contadores por lado; 0 = inativo)
  type ScreenState = { reflect: number; light: number; safeguard: number; mist: number };
  const zeroScreens = (): ScreenState => ({ reflect: 0, light: 0, safeguard: 0, mist: 0 });
  const playerScreensRef = useRef<ScreenState>(zeroScreens());
  const enemyScreensRef = useRef<ScreenState>(zeroScreens());
  const playerTailwindRef = useRef(0);
  const enemyTailwindRef = useRef(0);
  const playerSubHpRef = useRef(0);
  const enemySubHpRef = useRef(0);
  const SOUND_SUB_BYPASS_PVE = new Set(['bugbuzz', 'chatter', 'echoedvoice', 'hypervoice', 'perishsong', 'relicsong', 'round', 'snarl', 'snore', 'swagger', 'flatter', 'uproar']);
  const perishPlayerRef = useRef(0);
  const perishEnemyRef = useRef(0);
  const pendingWishPlayerRef = useRef(false);
  const pendingWishEnemyRef = useRef(false);
  const tauntPlayerRef = useRef(0);
  const tauntEnemyRef = useRef(0);
  const encoredRef = useRef<Record<string, { moveId: string; turns: number }>>({});
  // Espelhos do motor PvP: Disable/Cursed Body, trapping parcial, salas de campo
  const playerDisabledRef = useRef<{ moveId: string; turns: number } | null>(null);
  const enemyDisabledRef = useRef<{ moveId: string; turns: number } | null>(null);
  const playerTrapRef = useRef<{ turns: number; sourceItem?: string } | null>(null);
  const enemyTrapRef = useRef<{ turns: number; sourceItem?: string } | null>(null);
  const roomTurnsRef = useRef({ trick: 0, wonder: 0, magic: 0, gravity: 0 });
  const TRAP_MOVE_IDS_PVE = new Set(['wrap', 'firespin', 'whirlpool', 'sandtomb', 'infestation', 'bind', 'thousandwaves']);
  const DANCE_MOVE_IDS_PVE = new Set(['swordsdance', 'dragondance', 'quiverdance', 'petaldance', 'fierydance', 'featherdance', 'revelationdance', 'teeterdance', 'petalblizzard', 'relicsong']);
  const playerLastBerryRef = useRef<string | null>(null);
  const enemyLastBerryRef = useRef<string | null>(null);
  const playerCustapArmedRef = useRef(false);
  const enemyCustapArmedRef = useRef(false);
  const infatuatedRef = useRef<Record<string, boolean>>({});
  const enemyLastMoveRef = useRef<Record<string, string>>({});
  const playerLastMoveRef = useRef<string>('');
  const playerEndureRef = useRef(false);
  const enemyEndureRef = useRef(false);
  const playerDmgPhysTurnRef = useRef(0);
  const playerDmgSpecTurnRef = useRef(0);
  const enemyDmgPhysTurnRef = useRef(0);
  const enemyDmgSpecTurnRef = useRef(0);
  const enemyPursuitConsumedRef = useRef(false);
  const pendingBatonPassPlayerRef = useRef<{ stages: { atk: number; def: number; spa: number; spd: number; spe: number }; sub: number; perish: number } | null>(null);
  const pendingBatonPassEnemyRef = useRef<{ stages: { atk: number; def: number; spa: number; spd: number; spe: number }; sub: number; perish: number } | null>(null);
  const tryCureConfusionBerry = (side: 'me' | 'opp', uid: string) => {
    const idx = side === 'me' ? activeIdxRef.current : enemyIdxRef.current;
    const list = side === 'me' ? partyRef.current : enemiesRef.current;
    const mon = list[idx];
    if (!mon || mon.uid !== uid) return;
    const key = heldItemKey(mon.heldItem);
    if (key !== 'persimberry' && key !== 'lumberry') return;
    if (side === 'me') playerLastBerryRef.current = key;
    else enemyLastBerryRef.current = key;
    delete confusionTurnsRef.current[uid];
    const cleaned = list.map((m, i) => (i === idx ? { ...m, heldItem: undefined } : m));
    if (side === 'me') {
      partyRef.current = cleaned;
      onUpdateParty(cleaned);
    } else {
      enemiesRef.current = cleaned;
      setEnemies(cleaned);
    }
    pushLog(uiLang === 'en' ? `🍒 ${mon.name} cured its confusion with ${key === 'persimberry' ? 'Persim Berry' : 'Lum Berry'}!` : `🍒 ${mon.name} curou a confusão com ${key === 'persimberry' ? 'Persim Berry' : 'Lum Berry'}!`);
  };

  const [pveWeather, setPveWeather] = useState<BattleWeatherKind>(() => restoreState?.weather.kind || 'none');
  const [pveWeatherTurns, setPveWeatherTurns] = useState(() => restoreState?.weather.turns || 0);
  const pveWeatherRef = useRef<BattleWeatherKind>(restoreState?.weather.kind || 'none');
  const pveWeatherTurnsRef = useRef(restoreState?.weather.turns || 0);
  const setWeatherState = (w: BattleWeatherKind, turns = 0) => {
    pveWeatherRef.current = w;
    pveWeatherTurnsRef.current = w === 'none' ? 0 : turns;
    setPveWeather(w);
    setPveWeatherTurns(w === 'none' ? 0 : turns);
  };

  const [pveTerrain, setPveTerrain] = useState<BattleTerrainKind>(() => restoreState?.terrain.kind || 'none');
  const [pveTerrainTurns, setPveTerrainTurns] = useState(() => restoreState?.terrain.turns || 0);
  const pveTerrainRef = useRef<BattleTerrainKind>(restoreState?.terrain.kind || 'none');
  const pveTerrainTurnsRef = useRef(restoreState?.terrain.turns || 0);
  const setTerrainState = (t: BattleTerrainKind, turns = 0) => {
    pveTerrainRef.current = t;
    pveTerrainTurnsRef.current = t === 'none' ? 0 : turns;
    setPveTerrain(t);
    setPveTerrainTurns(t === 'none' ? 0 : turns);
  };

  interface PveChargingState {
    uid: string;
    move: Move;
    moveIndex: number;
    baseMoveId?: string;
    semiInvulnerable: TwoTurnSemiInvulnerable | null;
  }
  const [playerChargingState, setPlayerChargingState] = useState<PveChargingState | null>(() => restoreState?.playerCharging || null);
  const playerChargingRef = useRef<PveChargingState | null>(restoreState?.playerCharging || null);
  const setPlayerCharging = (next: PveChargingState | null) => {
    playerChargingRef.current = next;
    setPlayerChargingState(next);
  };

  const [enemyChargingUid, setEnemyChargingUid] = useState<string | null>(() => restoreState?.enemyCharging?.uid || null);
  const [enemyChargingSemi, setEnemyChargingSemi] = useState<TwoTurnSemiInvulnerable | null>(() => restoreState?.enemyCharging?.semiInvulnerable || null);
  const enemyChargingRef = useRef<PveChargingState | null>(restoreState?.enemyCharging || null);
  const setEnemyCharging = (next: PveChargingState | null) => {
    enemyChargingRef.current = next;
    setEnemyChargingUid(next?.uid ?? null);
    setEnemyChargingSemi(next?.semiInvulnerable ?? null);
  };

  const timersRef = useRef<number[]>([]);
  const schedule = (fn: () => void, ms: number) => {
    const mult = battleSpeedRef.current === 'fast' ? 0.55 : 1;
    const id = window.setTimeout(fn, Math.round(ms * mult));
    timersRef.current.push(id);
  };
  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => clearTimeout(id));
    };
  }, []);

  const player = party[activeIdx] || party[0];
  const enemy = enemies[enemyIdx] || enemies[0];

  const [logs, setLogs] = useState<string[]>(() =>
    restoreState?.logs && restoreState.logs.length > 0
      ? restoreState.logs
      : [uiLang === 'en' ? `${battle.title}: ${enemy.shiny ? '✨ SHINY ' : ''}${enemy.name} (Lv.${enemy.level}) entered battle!` : `${battle.title}: ${enemy.shiny ? '✨ SHINY ' : ''}${enemy.name} (Nv.${enemy.level}) entrou em combate!`]
  );

  const pushLog = (msg: string) => {
    setLogs((prev) => [msg, ...prev.slice(0, 5)]);
  };

  // Snapshot da batalha (PvE): salva o estado a cada mudança para sobreviver a refresh/queda de energia.
  useEffect(() => {
    if (battle.mode === 'pvp' || !onBattleSnapshot || victorySummary) return;
    if (enemiesRef.current.every((e) => e.stats.hp <= 0)) return;
    const t = window.setTimeout(() => {
      onBattleSnapshot({
        v: 1,
        savedAt: Date.now(),
        owner: customization?.name || '',
        battle,
        activeIdx: activeIdxRef.current,
        enemyIdx: enemyIdxRef.current,
        enemies: enemiesRef.current,
        playerStages: playerStagesRef.current,
        enemyStages: enemyStagesRef.current,
        isMega: isMegaRef.current,
        zUsed,
        playerCharging: playerChargingRef.current,
        enemyCharging: enemyChargingRef.current,
        weather: { kind: pveWeatherRef.current, turns: pveWeatherTurnsRef.current },
        terrain: { kind: pveTerrainRef.current, turns: pveTerrainTurnsRef.current },
        participated: [...participatedRef.current],
        logs,
      });
    }, 300);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enemies, party, activeIdx, enemyIdx, playerStages, enemyStages, isMega, zUsed, playerChargingState, enemyChargingUid, logs, pveWeather, pveTerrain, victorySummary]);

  // Dualidade Mega X/Y (só PvE; PvP intocado): Charizard e Mewtwo têm duas pedras com stats/tipos próprios
  const MEGA_DUALITY: Record<number, { x: { types: PokemonInstance['types']; boost: Partial<StatBlock> }; y: { types: PokemonInstance['types']; boost: Partial<StatBlock> } }> = {
    6: {
      x: { types: ['Fire', 'Dragon'], boost: { atk: 46, def: 33, spa: 21 } },
      y: { types: ['Fire', 'Flying'], boost: { atk: 20, spa: 50, spd: 30 } },
    },
    150: {
      x: { types: ['Psychic', 'Fighting'], boost: { atk: 80, def: 10, spa: 40, spd: 10, spe: 10 } },
      y: { types: ['Psychic'], boost: { atk: 40, def: -20, spa: 40, spd: 30, spe: 10 } },
    },
  };
  const megaVariantFor = (mon: PokemonInstance): 'x' | 'y' | null => {
    const k = heldItemKey(mon.heldItem);
    if (mon.speciesId === 6) return k === 'charizarditey' ? 'y' : k === 'charizarditex' ? 'x' : null;
    if (mon.speciesId === 150) return k.endsWith('y') ? 'y' : k.endsWith('x') ? 'x' : null;
    return null;
  };
  const megaTypesFor = (mon: PokemonInstance, fallback?: PokemonInstance['types']): PokemonInstance['types'] | undefined => {
    const v = megaVariantFor(mon);
    const d = v ? MEGA_DUALITY[mon.speciesId]?.[v] : undefined;
    return d ? d.types : fallback;
  };

  const hasBracelet = (inventory.find((i) => i.id === 'megabracelet')?.count || 0) > 0;
  const playerSpecies = POKEMON_SPECIES.find((s) => s.id === player.speciesId);
  const canMega = Boolean(
    hasBracelet &&
      !isMega &&
      canPokemonMegaEvolve(player.speciesId, player.heldItem, player.moves, playerSpecies?.megaAvailable)
  );
  const canZMove = Boolean(hasBracelet && isZCrystalItem(player.heldItem) && !zUsed);
  const activePlayerTypes =
    isMega ? (megaTypesFor(player, playerSpecies?.megaTypes) ?? player.types) : player.types;

  // Preload Mega sprite & metrics before transformation so Mega swap never flickers
  useEffect(() => {
    if (!playerSpecies?.megaAvailable) return;
    const megaUrl = getPokemonSpriteUrl(player.speciesId, {
      mode: spriteMode,
      shiny: player.shiny,
      side: 'back',
      isMega: true,
      megaName: playerSpecies.megaName,
      heldItem: player.heldItem,
    });
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.src = megaUrl;
    void loadSpriteMetrics(megaUrl);
  }, [player.speciesId, player.shiny, player.heldItem, playerSpecies?.megaAvailable, playerSpecies?.megaName, spriteMode]);

  const PVE_MEGA_ABILITY_BY_SPECIES: Record<number, string> = {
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
    384: 'Delta Stream',
    428: 'Scrappy',
    445: 'Sand Force',
    448: 'Adaptability',
    475: 'Inner Focus',
  };

  const getEffectiveAbility = (mon: PokemonInstance, megaActive: boolean): string => {
    if (!megaActive) return mon.ability || '';
    const itemKey = heldItemKey(mon.heldItem);
    if (mon.speciesId === 6 && itemKey === 'charizarditey') return 'Drought';
    if (mon.speciesId === 150 && itemKey === 'mewtwonitey') return 'Insomnia';
    return PVE_MEGA_ABILITY_BY_SPECIES[mon.speciesId] || mon.ability || '';
  };

  /**
   * Número de acertos canônico (Gen 7) para golpes multi-hit.
   * Skill Link = sempre o máximo; Battle Bond + Water Shuriken = 3; faixa 2-5 = 37.5%/37.5%/12.5%/12.5%.
   */
  const rollMultiHitCount = (move: Move, attacker: PokemonInstance, attackerMega = false): number => {
    const mh = move.multiHit;
    if (!mh) return 1;
    if (move.id === 'watershuriken' && (attacker as { battleBondActive?: boolean }).battleBondActive) return 3;
    const ability = getEffectiveAbility(attacker, attackerMega);
    if (/skill link/i.test(ability)) return mh.max;
    const min = Math.max(1, Math.floor(mh.min));
    const max = Math.max(min, Math.floor(mh.max));
    if (min === max) return min;
    if (min === 2 && max === 5) {
      const r = Math.random();
      if (r < 0.375) return 2;
      if (r < 0.75) return 3;
      if (r < 0.875) return 4;
      return 5;
    }
    return min + Math.floor(Math.random() * (max - min + 1));
  };

  const getEffectiveStats = (mon: PokemonInstance, megaActive: boolean) => {
    let base = mon.stats;
    if (megaActive) {
      const sp = POKEMON_SPECIES.find((s) => s.id === mon.speciesId);
      const megaVariantBoost = megaVariantFor(mon) ? MEGA_DUALITY[mon.speciesId][megaVariantFor(mon)!].boost : undefined;
      const megaBoostForMon = megaVariantBoost ?? sp?.megaBoost;
      if (sp && megaBoostForMon) {
        const calc = calculateStats(sp, mon.level, mon.ivs, mon.evs, mon.nature, megaBoostForMon);
        base = { ...calc, hp: mon.stats.hp, maxHp: mon.stats.maxHp };
      }
    }
    // Canon: Macho Brace e Power Items cortam pela metade a Velocidade do portador; Choice Scarf ×1.5.
    let effSpe = base.spe;
    if (isEvSpeedHalvingItem(mon.heldItem)) effSpe = Math.max(1, Math.floor(effSpe / 2));
    if (hasHeldItem(mon.heldItem, 'choicescarf')) effSpe = Math.floor(effSpe * 1.5);
    // Iron Ball corta a velocidade pela metade; Quick Powder dobra a do Ditto (suprimidos por Magic Room/Klutz)
    const heldWorksStats = roomTurnsRef.current.magic <= 0 && !/klutz/i.test(getEffectiveAbility(mon, megaActive));
    if (heldWorksStats && hasHeldItem(mon.heldItem, 'ironball')) effSpe = Math.max(1, Math.floor(effSpe / 2));
    if (heldWorksStats && mon.speciesId === 132 && hasHeldItem(mon.heldItem, 'quickpowder')) effSpe = effSpe * 2;
    return effSpe === base.spe ? base : { ...base, spe: effSpe };
  };

  const stageMult = (stage: number) => (stage >= 0 ? (2 + stage) / 2 : 2 / (2 - stage));
  const clampStage = (s: number) => Math.max(-6, Math.min(6, s));
  const isStatusImmune = (st: StatusCondition, types: [ElementType, ElementType?]): boolean => {
    if (st === 'burn') return types.includes('Fire');
    if (st === 'poison' || st === 'toxic') return types.includes('Poison') || types.includes('Steel');
    if (st === 'paralyze') return types.includes('Electric');
    return false;
  };
  const isRemovableItem = (item?: string) => Boolean(item && !isMegaStoneItem(item) && !isZCrystalItem(item));

  const isMonGrounded = (
    mon: PokemonInstance,
    megaActive: boolean,
    typesOverride?: PokemonInstance['types']
  ): boolean => {
    const effTypes = typesOverride || mon.types;
    const ab = getEffectiveAbility(mon, megaActive);
    if (roomTurnsRef.current.gravity > 0) return true;
    // Iron Ball prende o portador ao solo (suprimido por Magic Room/Klutz)
    if (roomTurnsRef.current.magic <= 0 && !/klutz/i.test(ab) && hasHeldItem(mon.heldItem, 'ironball')) return true;
    if (effTypes.includes('Flying') || /levitate/i.test(ab) || hasHeldItem(mon.heldItem, 'airballoon')) {
      return false;
    }
    return true;
  };

  const getEffectiveWeather = (): BattleWeatherKind => {
    const pCur = partyRef.current[activeIdxRef.current];
    const eCur = enemiesRef.current[enemyIdxRef.current];
    const pAb = pCur ? getEffectiveAbility(pCur, isMegaRef.current) : '';
    const eAb = eCur?.ability || '';
    if (/(air lock|cloud nine|delta stream)/i.test(pAb) || /(air lock|cloud nine|delta stream)/i.test(eAb)) {
      return 'none';
    }
    return pveWeatherRef.current;
  };

  // Reversão Primitiva (PvE): Kyogre+Blue Orb / Groudon+Red Orb (mesmos boosts do PvP).
  const PRIMAL_FORM: Record<number, { formId: number; ability: string; boost: Partial<StatBlock> }> = {
    382: { formId: 10077, ability: 'Primordial Sea', boost: { atk: 50, spa: 30, spd: 20 } },
    383: { formId: 10078, ability: 'Desolate Land', boost: { atk: 30, def: 20, spa: 50 } },
  };
  const primalConfigFor = (mon: PokemonInstance) => {
    const cfg = PRIMAL_FORM[mon.speciesId];
    if (!cfg || mon.formId === cfg.formId) return null;
    if (mon.speciesId === 382 && !hasHeldItem(mon.heldItem, 'blueorb')) return null;
    if (mon.speciesId === 383 && !hasHeldItem(mon.heldItem, 'redorb')) return null;
    return cfg;
  };
  const applyPrimalReversion = (mon: PokemonInstance): PokemonInstance => {
    const cfg = primalConfigFor(mon);
    if (!cfg) return mon;
    const sp = POKEMON_SPECIES.find((s) => s.id === mon.speciesId);
    if (!sp) return mon;
    const boosted = calculateStats(sp, mon.level, mon.ivs, mon.evs, mon.nature, cfg.boost);
    const lostHp = Math.max(0, mon.stats.maxHp - mon.stats.hp);
    return {
      ...mon,
      formId: cfg.formId,
      ability: cfg.ability,
      isHiddenAbility: false,
      types: mon.speciesId === 383 ? (['Fire', 'Ground'] as PokemonInstance['types']) : mon.types,
      stats: { ...boosted, hp: Math.max(1, boosted.maxHp - lostHp) },
      sprite: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${cfg.formId}.png`,
    };
  };

  // Seeds de terreno (Gen 7): consomem ao entrar/ativar terreno com o portador grounded
  const checkTerrainSeeds = () => {
    const terr = pveTerrainRef.current;
    if (terr === 'none' || roomTurnsRef.current.magic > 0) return;
    const seedFor = terr === 'electric' ? 'electricseed' : terr === 'grassy' ? 'grassyseed' : terr === 'misty' ? 'mistyseed' : terr === 'psychic' ? 'psychicseed' : null;
    if (!seedFor) return;
    const boost: Partial<{ atk: number; def: number; spa: number; spd: number; spe: number }> =
      terr === 'electric' || terr === 'grassy' ? { def: 1 } : { spd: 1 };
    const boostLabel = uiLang === 'en' ? (terr === 'electric' || terr === 'grassy' ? 'Defense' : 'Sp. Defense') : terr === 'electric' || terr === 'grassy' ? 'Defesa' : 'Sp. Defesa';
    const pCur = partyRef.current[activeIdxRef.current];
    if (pCur && pCur.stats.hp > 0 && hasHeldItem(pCur.heldItem, seedFor) && isMonGrounded(pCur, isMegaRef.current)) {
      const ns = applyStageChange(playerStagesRef.current, boost);
      playerStagesRef.current = ns;
      setPlayerStages(ns);
      const np = partyRef.current.map((pk, i) => (i === activeIdxRef.current ? { ...pk, heldItem: undefined } : pk));
      partyRef.current = np;
      onUpdateParty(np);
      pushLog(uiLang === 'en' ? `🌱 ${seedFor} of ${pCur.name} raised ${boostLabel}!` : `🌱 ${seedFor} de ${pCur.name} elevou a ${boostLabel}!`);
    }
    const eCur = enemiesRef.current[enemyIdxRef.current];
    if (eCur && eCur.stats.hp > 0 && hasHeldItem(eCur.heldItem, seedFor) && isMonGrounded(eCur, false)) {
      const ns = applyStageChange(enemyStagesRef.current, boost);
      enemyStagesRef.current = ns;
      setEnemyStages(ns);
      const ne = enemiesRef.current.map((en, i) => (i === enemyIdxRef.current ? { ...en, heldItem: undefined } : en));
      enemiesRef.current = ne;
      setEnemies(ne);
      pushLog(uiLang === 'en' ? `🌱 ${seedFor} of ${eCur.name} raised ${boostLabel}!` : `🌱 ${seedFor} de ${eCur.name} elevou a ${boostLabel}!`);
    }
  };

  // Formas por HP (PvE): Wishiwashi School >25%, Minior Core ≤50%, Zygarde Complete (Power Construct) ≤50%
  const syncHpForms = () => {
    const syncSide = (list: PokemonInstance[], isPlayer: boolean) => {
      let changed = false;
      const next = list.map((pk) => {
        if (pk.stats.hp <= 0) return pk;
        const frac = pk.stats.hp / Math.max(1, pk.stats.maxHp);
        let meta: (typeof ALTERNATE_FORM_META)[number] | null = null;
        let want = false;
        if (pk.speciesId === 746) {
          const school = frac > 0.25;
          meta = school ? ALTERNATE_FORM_META[10127] ?? null : null;
          want = school ? pk.formId !== 10127 : pk.formId === 10127;
        } else if (pk.speciesId === 774) {
          const core = frac <= 0.5;
          const CORE_IDS = [10136, 10137, 10138, 10139, 10140, 10141, 10142];
          const isCore = CORE_IDS.includes(pk.formId ?? -1);
          meta = core ? (isCore ? ALTERNATE_FORM_META[pk.formId!] ?? null : ALTERNATE_FORM_META[10136] ?? null) : null;
          want = core ? !isCore : isCore;
        } else if (pk.speciesId === 351) {
          const wNow = pveWeatherRef.current;
          const targetId = wNow === 'sun' ? 10013 : wNow === 'rain' ? 10014 : wNow === 'hail' ? 10015 : null;
          meta = targetId ? ALTERNATE_FORM_META[targetId] ?? null : null;
          want = pk.formId !== (targetId ?? undefined);
        } else if (pk.speciesId === 718 && (/power construct/i.test(pk.ability) || pk.formId === 10181)) {
          const complete = frac <= 0.5;
          meta = complete ? ALTERNATE_FORM_META[10120] ?? null : pk.formId === 10181 ? ALTERNATE_FORM_META[10181] ?? null : null;
          want = complete ? pk.formId !== 10120 : pk.formId === 10120;
        }
        if (!want) return pk;
        changed = true;
        pushLog(meta ? uiLang === 'en' ? `🔄 ${pk.name} changed to ${meta.name}!` : `🔄 ${pk.name} mudou para ${meta.name}!` : uiLang === 'en' ? `🔄 ${pk.name} returned to its base form!` : `🔄 ${pk.name} voltou à forma base!`);
        return applyAlternateForm(pk, meta);
      });
      if (!changed) return;
      if (isPlayer) { partyRef.current = next; onUpdateParty(next); }
      else { enemiesRef.current = next; setEnemies(next); }
    };
    syncSide(partyRef.current, true);
    syncSide(enemiesRef.current, false);
  };

  const applyEntryAbility = (mon: PokemonInstance | undefined, megaActive: boolean) => {
    if (!mon || mon.stats.hp <= 0) return;
    // Reversão Primitiva ao entrar em campo (jogador ou inimigo)
    const primalCfg = primalConfigFor(mon);
    if (primalCfg) {
      const entryUid = mon.uid;
      const transformed = applyPrimalReversion(mon);
      const pIdx = partyRef.current.findIndex((pk) => pk.uid === entryUid);
      if (pIdx !== -1) {
        const nextParty = partyRef.current.map((pk, i) => (i === pIdx ? transformed : pk));
        partyRef.current = nextParty;
        onUpdateParty(nextParty);
      } else {
        const updatedE = enemiesRef.current.map((en) => (en.uid === entryUid ? transformed : en));
        enemiesRef.current = updatedE;
        setEnemies(updatedE);
      }
      sound.playShiny();
      pushLog(uiLang === 'en' ? `🌀 ${mon.name} performed Primal Reversion!` : `🌀 ${mon.name} realizou a Reversão Primitiva!`);
      mon = transformed;
    }
    // Griseous Orb: Giratina vira Origin ao entrar (PvE)
    if (mon.speciesId === 487 && hasHeldItem(mon.heldItem, 'griseousorb') && mon.formId !== 10007) {
      const transformedG = applyAlternateForm(mon, ALTERNATE_FORM_META[10007] ?? null);
      if (transformedG !== mon) {
        const entryUid = mon.uid;
        const pIdxG = partyRef.current.findIndex((pk) => pk.uid === entryUid);
        if (pIdxG !== -1) {
          const nextPartyG = partyRef.current.map((pk, i) => (i === pIdxG ? transformedG : pk));
          partyRef.current = nextPartyG;
          onUpdateParty(nextPartyG);
        } else {
          const updatedEG = enemiesRef.current.map((en) => (en.uid === entryUid ? transformedG : en));
          enemiesRef.current = updatedEG;
          setEnemies(updatedEG);
        }
        pushLog(uiLang === 'en' ? `🔮 Griseous Orb of ${mon.name} revealed Giratina-Origin!` : `🔮 Griseous Orb de ${mon.name} revelou Giratina-Origin!`);
        mon = transformedG;
      }
    }
    const ab = getEffectiveAbility(mon, megaActive);
    if (/desolate land/i.test(ab)) {
      setWeatherState('sun', 5);
      pushLog(uiLang === 'en' ? `🌋 Desolate Land of ${mon.name} summoned Extreme Sun!` : `🌋 Desolate Land de ${mon.name} invocou Sol Extremo!`);
    } else if (/primordial sea/i.test(ab)) {
      setWeatherState('rain', 5);
      pushLog(uiLang === 'en' ? `🌊 Primordial Sea of ${mon.name} summoned Primeval Rain!` : `🌊 Primordial Sea de ${mon.name} invocou Chuva Primeva!`);
    } else if (/drought/i.test(ab)) {
      setWeatherState('sun', hasHeldItem(mon.heldItem, 'heatrock') ? 8 : 5);
      pushLog(uiLang === 'en' ? `☀️ Drought of ${mon.name} summoned Intense Sun!` : `☀️ Drought de ${mon.name} invocou Sol Intenso!`);
    } else if (/drizzle/i.test(ab)) {
      setWeatherState('rain', hasHeldItem(mon.heldItem, 'damprock') ? 8 : 5);
      pushLog(uiLang === 'en' ? `🌧️ Drizzle of ${mon.name} summoned Intense Rain!` : `🌧️ Drizzle de ${mon.name} invocou Chuva Intensa!`);
    } else if (/sand stream/i.test(ab)) {
      setWeatherState('sand', hasHeldItem(mon.heldItem, 'smoothrock') ? 8 : 5);
      pushLog(uiLang === 'en' ? `🏜️ Sand Stream of ${mon.name} summoned a Sandstorm!` : `🏜️ Sand Stream de ${mon.name} invocou Tempestade de Areia!`);
    } else if (/snow warning/i.test(ab)) {
      setWeatherState('hail', hasHeldItem(mon.heldItem, 'icyrock') ? 8 : 5);
      pushLog(uiLang === 'en' ? `❄️ Snow Warning of ${mon.name} summoned Hail!` : `❄️ Snow Warning de ${mon.name} invocou Granizo!`);
    } else if (/electric surge/i.test(ab)) {
      setTerrainState('electric', hasHeldItem(mon.heldItem, 'terrainextender') ? 8 : 5);
      pushLog(uiLang === 'en' ? `⚡ Electric Surge of ${mon.name} electrified the field!` : `⚡ Electric Surge de ${mon.name} eletrificou o campo!`);
    } else if (/psychic surge/i.test(ab)) {
      setTerrainState('psychic', hasHeldItem(mon.heldItem, 'terrainextender') ? 8 : 5);
      pushLog(uiLang === 'en' ? `🔮 Psychic Surge of ${mon.name} created a Psychic Terrain!` : `🔮 Psychic Surge de ${mon.name} criou um Campo Psíquico!`);
    } else if (/grassy surge/i.test(ab)) {
      setTerrainState('grassy', hasHeldItem(mon.heldItem, 'terrainextender') ? 8 : 5);
      pushLog(uiLang === 'en' ? `🌿 Grassy Surge of ${mon.name} covered the field in grass!` : `🌿 Grassy Surge de ${mon.name} cobriu o campo de grama!`);
    } else if (/misty surge/i.test(ab)) {
      setTerrainState('misty', hasHeldItem(mon.heldItem, 'terrainextender') ? 8 : 5);
      pushLog(uiLang === 'en' ? `✨ Misty Surge of ${mon.name} created Misty Terrain!` : `✨ Misty Surge de ${mon.name} criou Névoa Feérica!`);
    } else if (/(air lock|cloud nine|delta stream)/i.test(ab)) {
      pushLog(uiLang === 'en' ? `🌬️ ${ab} of ${mon.name} neutralized the weather effects!` : `🌬️ ${ab} de ${mon.name} neutralizou os efeitos climáticos!`);
    }
    // Intimidate ao entrar (espelho PvP): -1 Ataque do oponente ativo; Adrenaline Orb reage com +1 Velocidade
    if (/intimidate/i.test(ab)) {
      const isPlayerSide = partyRef.current.some((pk) => pk.uid === mon.uid);
      const foeMon = isPlayerSide ? enemiesRef.current[enemyIdxRef.current] : partyRef.current[activeIdxRef.current];
      const foeAb = foeMon ? getEffectiveAbility(foeMon, isPlayerSide ? false : isMegaRef.current) : '';
      const intimidateImmune = foeMon ? (/inner focus|own tempo|oblivious|ability shield|scary face/i.test(foeAb) || foeMon.types.includes('Dark') && /oblivious/i.test(foeAb)) : true;
      if (foeMon && foeMon.stats.hp > 0 && !intimidateImmune) {
        pushLog(uiLang === 'en' ? `😤 Intimidate of ${mon.name} lowered the Attack of ${foeMon.name}! (-1 Attack)` : `😤 Intimidate de ${mon.name} reduziu o Ataque de ${foeMon.name}! (-1 Ataque)`);
        if (isPlayerSide) {
          const ns = applyStageChange(enemyStagesRef.current, { atk: -1 });
          enemyStagesRef.current = ns;
          setEnemyStages(ns);
        } else {
          const ns = applyStageChange(playerStagesRef.current, { atk: -1 });
          playerStagesRef.current = ns;
          setPlayerStages(ns);
        }
        // Adrenaline Orb do alvo: +1 Velocidade e consome (suprimido por Magic Room/Klutz)
        if (roomTurnsRef.current.magic <= 0 && !/klutz/i.test(foeAb) && hasHeldItem(foeMon.heldItem, 'adrenalineorb')) {
          if (isPlayerSide) {
            const ns2 = applyStageChange(enemyStagesRef.current, { spe: 1 });
            enemyStagesRef.current = ns2;
            setEnemyStages(ns2);
            const ne2 = enemiesRef.current.map((en, i) => (i === enemyIdxRef.current ? { ...en, heldItem: undefined } : en));
            enemiesRef.current = ne2;
            setEnemies(ne2);
          } else {
            const ns2 = applyStageChange(playerStagesRef.current, { spe: 1 });
            playerStagesRef.current = ns2;
            setPlayerStages(ns2);
            const np2 = partyRef.current.map((pk, i) => (i === activeIdxRef.current ? { ...pk, heldItem: undefined } : pk));
            partyRef.current = np2;
            onUpdateParty(np2);
          }
          pushLog(uiLang === 'en' ? `🔴 Adrenaline Orb of ${foeMon.name} raised its Speed! (+1 Speed)` : `🔴 Adrenaline Orb de ${foeMon.name} elevou sua Velocidade! (+1 Velocidade)`);
        }
      }
    }
    checkTerrainSeeds();
    syncHpForms();
  };

  // Ao sair da batalha, Primitivos revertem (stats/tipos/habilidade base).
  useEffect(() => {
    return () => {
      const reverted = partyRef.current.map((pk) => {
        const cfg = PRIMAL_FORM[pk.speciesId];
        if (!cfg || pk.formId !== cfg.formId) return pk;
        const sp = POKEMON_SPECIES.find((s) => s.id === pk.speciesId);
        if (!sp) return pk;
        const base = calculateStats(sp, pk.level, pk.ivs, pk.evs, pk.nature);
        return {
          ...pk,
          formId: undefined,
          ability: sp.ability,
          isHiddenAbility: false,
          types: [...sp.types] as PokemonInstance['types'],
          sprite: sp.sprite,
          stats: { ...base, hp: Math.min(base.maxHp, pk.stats.hp) },
        };
      });
      if (reverted.some((pk, i) => pk !== partyRef.current[i])) onUpdateParty(reverted);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mountEntryInitRef = useRef(false);
  useEffect(() => {
    if (mountEntryInitRef.current) return;
    mountEntryInitRef.current = true;
    const pInit = partyRef.current[activeIdxRef.current];
    const eInit = enemiesRef.current[enemyIdxRef.current];
    if (pInit && eInit) {
      const pFirst = pInit.stats.spe >= eInit.stats.spe;
      if (pFirst) {
        applyEntryAbility(pInit, isMegaRef.current);
        applyEntryAbility(eInit, false);
      } else {
        applyEntryAbility(eInit, false);
        applyEntryAbility(pInit, isMegaRef.current);
      }
    }
  }, []);

  const computeDamage = (
    attacker: PokemonInstance,
    defender: PokemonInstance,
    move: Move,
    atkStagesObj = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    defStagesObj = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    attackerMega = false,
    defenderMega = false,
    attackerTypesOverride?: PokemonInstance['types'],
    defenderTypesOverride?: PokemonInstance['types'],
    isSpreadMultipleTargets = false,
    semiInvulnerableTarget: TwoTurnSemiInvulnerable | null = null
  ) => {
    const atkAbility = getEffectiveAbility(attacker, attackerMega);
    const defAbility = getEffectiveAbility(defender, defenderMega);
    const defaultContact = doesMoveMakeContact(move, atkAbility);
    if (move.category === 'status' || move.power === 0) {
      return {
        damage: 0,
        eff: 1,
        crit: false,
        missed: false,
        makesContact: defaultContact,
        ignoresAbility: false,
        sheerForceActive: false,
        consumedResistBerry: undefined as string | undefined,
        moveType: move.type,
      };
    }
    const noGuard = /no guard/i.test(atkAbility) || /no guard/i.test(defAbility);
    const effWeather = getEffectiveWeather();
    let effectiveAcc = move.accuracy;
    if (!move.isZMove) {
      const moveKey = (move.id || move.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if (effWeather === 'rain' && (moveKey === 'thunder' || moveKey === 'hurricane')) effectiveAcc = 100;
      else if (effWeather === 'sun' && (moveKey === 'thunder' || moveKey === 'hurricane')) effectiveAcc = 50;
      if (roomTurnsRef.current.gravity > 0 && effectiveAcc < 100) effectiveAcc = Math.min(100, Math.floor(effectiveAcc * (5 / 3)));
    }
    if (!move.isZMove && !noGuard && effectiveAcc < 100 && Math.random() * 100 > effectiveAcc) {
      return {
        damage: 0,
        eff: 1,
        crit: false,
        missed: true,
        makesContact: defaultContact,
        ignoresAbility: false,
        sheerForceActive: false,
        consumedResistBerry: undefined as string | undefined,
        moveType: move.type,
      };
    }

    const atkEffStats = getEffectiveStats(attacker, attackerMega);
    const defEffStats = getEffectiveStats(defender, defenderMega);
    const atkTypes = attackerTypesOverride || attacker.types;
    const defTypes = defenderTypesOverride || defender.types;
    const defSp = POKEMON_SPECIES.find((s) => s.id === defender.speciesId);

    let effectiveMoveType: ElementType = move.type;
    let ateBoost = false;
    if (!move.isZMove && move.type === 'Normal') {
      if (/pixilate/i.test(atkAbility)) {
        effectiveMoveType = 'Fairy';
        ateBoost = true;
      } else if (/aerilate/i.test(atkAbility)) {
        effectiveMoveType = 'Flying';
        ateBoost = true;
      } else if (/refrigerate/i.test(atkAbility)) {
        effectiveMoveType = 'Ice';
        ateBoost = true;
      } else if (/galvanize/i.test(atkAbility)) {
        effectiveMoveType = 'Electric';
        ateBoost = true;
      }
    }

    const atkSpeEff = Math.floor(atkEffStats.spe * stageMult(atkStagesObj.spe) * (attacker.status === 'paralyze' ? 0.5 : 1));
    const defSpeEff = Math.floor(defEffStats.spe * stageMult(defStagesObj.spe) * (defender.status === 'paralyze' ? 0.5 : 1));

    const trumpMove = move.id === 'trumpcard' ? { ...move, power: Math.max(40, (move.maxPp - move.pp + 1) * 40) } : move;
    const calc = calculateShowdownDamage({
      attacker: {
        name: attacker.name,
        level: attacker.level,
        types: atkTypes,
        stats: atkEffStats,
        stages: atkStagesObj,
        status: attacker.status,
        ability: atkAbility,
        heldItem: attacker.heldItem,
        friendship: attacker.friendship,
        effectiveSpe: atkSpeEff,
      },
      defender: {
        name: defender.name,
        level: defender.level,
        types: defTypes,
        stats: defEffStats,
        stages: defStagesObj,
        status: defender.status,
        ability: defAbility,
        heldItem: defender.heldItem,
        evolvesTo: Boolean(defSp?.evolvesTo),
        effectiveSpe: defSpeEff,
      },
      move: trumpMove,
      weather: effWeather,
      terrain: pveTerrainRef.current,
      wonderRoom: roomTurnsRef.current.wonder > 0,
      magicRoom: roomTurnsRef.current.magic > 0,
      gravity: roomTurnsRef.current.gravity > 0,
      attackerGrounded: isMonGrounded(attacker, attackerMega, atkTypes),
      defenderGrounded: isMonGrounded(defender, defenderMega, defTypes),
      isZMove: Boolean(move.isZMove),
      isSpreadMultipleTargets,
      ateBoost,
      effectiveMoveType,
      semiInvulnerableTarget,
    });

    // Dano fixo (Final Gambit/Nature's Madness/Endeavor/Seismic Toss/Sonic Boom...)
    const FIXED_PVE = new Set(['finalgambit', 'naturesmadness', 'superfang', 'endeavor', 'seismictoss', 'nightshade', 'sonicboom', 'dragonrage', 'counter', 'mirrorcoat', 'metalburst']);
    let fixedDamage: number | undefined;
    if (FIXED_PVE.has(move.id) && calc.eff > 0) {
      if (move.id === 'finalgambit') fixedDamage = Math.floor(attacker.stats.hp * calc.eff);
      else if (move.id === 'naturesmadness' || move.id === 'superfang') fixedDamage = Math.floor(defender.stats.hp * 0.5);
      else if (move.id === 'endeavor') fixedDamage = Math.max(0, attacker.stats.hp - defender.stats.hp);
      else if (move.id === 'seismictoss' || move.id === 'nightshade') fixedDamage = attacker.level;
      else if (move.id === 'sonicboom') fixedDamage = 20;
      else if (move.id === 'dragonrage') fixedDamage = 40;
      else if (move.id === 'counter' || move.id === 'mirrorcoat' || move.id === 'metalburst') {
        const atkIsPlayer = attacker.uid === partyRef.current[activeIdxRef.current]?.uid;
        const takenPhys = atkIsPlayer ? playerDmgPhysTurnRef.current : enemyDmgPhysTurnRef.current;
        const takenSpec = atkIsPlayer ? playerDmgSpecTurnRef.current : enemyDmgSpecTurnRef.current;
        const taken = move.id === 'counter' ? takenPhys : move.id === 'mirrorcoat' ? takenSpec : takenPhys + takenSpec;
        fixedDamage = Math.floor(taken * (move.id === 'metalburst' ? 1.5 : 2) * calc.eff);
      }
    } else if (FIXED_PVE.has(move.id)) {
      fixedDamage = 0;
    }
    // Telas do lado defensor cortam o dano pela metade (críticos e Z ignoram)
    let finalDamage = fixedDamage ?? calc.damage;
    if (!calc.crit && !move.isZMove && finalDamage > 0) {
      const defScreens = defender.uid === partyRef.current[activeIdxRef.current]?.uid ? playerScreensRef.current : enemyScreensRef.current;
      if (move.category === 'physical' && defScreens.reflect > 0) finalDamage = Math.max(1, Math.floor(finalDamage / 2));
      else if (move.category === 'special' && defScreens.light > 0) finalDamage = Math.max(1, Math.floor(finalDamage / 2));
    }
    return {
      damage: finalDamage,
      eff: calc.eff,
      crit: calc.crit,
      missed: false,
      makesContact: calc.makesContact,
      ignoresAbility: calc.ignoresAbility,
      sheerForceActive: calc.sheerForceActive,
      consumedResistBerry: fixedDamage !== undefined ? undefined : calc.consumedResistBerry,
      moveType: calc.moveType,
    };
  };

  const aiViewOf = (mon: PokemonInstance, mega: boolean, stages: { atk: number; def: number; spa: number; spd: number; spe: number }, turnsOnField: number): AiCombatantView => {
    const stats = getEffectiveStats(mon, mega);
    const ability = getEffectiveAbility(mon, mega);
    const effWeather = getEffectiveWeather();
    const effSpe = Math.floor(
      stats.spe *
        stageMult(stages.spe) *
        (mon.status === 'paralyze' && !/quick feet/i.test(ability) ? 0.5 : 1) *
        ((/chlorophyll/i.test(ability) && effWeather === 'sun') ||
        (/swift swim/i.test(ability) && effWeather === 'rain') ||
        (/sand rush/i.test(ability) && effWeather === 'sand') ||
        (/surge surfer/i.test(ability) && pveTerrainRef.current === 'electric')
          ? 2
          : 1) *
        (/quick feet/i.test(ability) && mon.status !== 'none' ? 1.5 : 1) *
        (/unburden/i.test(ability) && !mon.heldItem ? 2 : 1)
    );
    return {
      name: mon.name,
      level: mon.level,
      types: mon.types,
      stats: { ...stats, hp: mon.stats.hp, maxHp: mon.stats.maxHp },
      stages,
      status: mon.status,
      ability,
      heldItem: mon.heldItem,
      moves: mon.moves,
      effectiveSpe: effSpe,
      grounded: isMonGrounded(mon, mega, mon.types),
      turnsOnField,
    };
  };

  const pickBestEnemyMove = (attacker: PokemonInstance, target: PokemonInstance): Move => {
    if (enemyChargingRef.current && enemyChargingRef.current.uid === attacker.uid) {
      return enemyChargingRef.current.move;
    }
    const effWeather = getEffectiveWeather();
    const atkView = aiViewOf(attacker, false, enemyStagesRef.current, enemyTurnsOnFieldRef.current);
    const defView = aiViewOf(target, isMegaRef.current, playerStagesRef.current, playerTurnsOnFieldRef.current);
    if (enemyTailwindRef.current > 0) atkView.effectiveSpe = Math.floor(atkView.effectiveSpe * 2);
    if (playerTailwindRef.current > 0) defView.effectiveSpe = Math.floor(defView.effectiveSpe * 2);
    const hazardsOf = (h: HazardLayers) => ({
      stealthRock: h.rocks,
      spikes: h.spikes,
      toxicSpikes: h.toxicSpikes,
      stickyWeb: h.web,
    });
    const ranked = scoreAiMoves(atkView, defView, {
      weather: effWeather,
      terrain: pveTerrainRef.current,
      defenderScreens: { reflect: playerScreensRef.current.reflect > 0, lightScreen: playerScreensRef.current.light > 0, auroraVeil: false },
      attackerScreens: { reflect: enemyScreensRef.current.reflect > 0, lightScreen: enemyScreensRef.current.light > 0, auroraVeil: false },
      defenderSideHazards: hazardsOf(playerHazardsRef.current),
      ownSideHazards: hazardsOf(enemyHazardsRef.current),
      turn: enemyTurnsOnFieldRef.current + 1,
      attackerTeamAlive: enemiesRef.current.filter((en) => en.stats.hp > 0).length,
      defenderTeamAlive: partyRef.current.filter((pk) => pk.stats.hp > 0 && !pk.isEgg).length,
      defenderCharging: Boolean(playerChargingRef.current),
    });

    // Disable (espelho PvP): o golpe desabilitado sai da lista de candidatos
    const disabledMoveIdE = enemyDisabledRef.current?.moveId;
    const usableRanked = disabledMoveIdE ? ranked.filter((s) => s.move.id !== disabledMoveIdE) : ranked;
    // Assault Vest não pode usar golpe de status
    let candidate = usableRanked[0];
    if (candidate && hasHeldItem(attacker.heldItem, 'assaultvest') && candidate.move.category === 'status') {
      candidate = usableRanked.find((s) => s.move.category !== 'status') ?? candidate;
    }
    return candidate?.move ?? attacker.moves.find((m) => m.pp > 0) ?? attacker.moves[0];
  };

  const applyStageChange = (
    current: { atk: number; def: number; spa: number; spd: number; spe: number },
    deltas: Partial<{ atk: number; def: number; spa: number; spd: number; spe: number }>
  ) => ({
    atk: clampStage(current.atk + (deltas.atk || 0)),
    def: clampStage(current.def + (deltas.def || 0)),
    spa: clampStage(current.spa + (deltas.spa || 0)),
    spd: clampStage(current.spd + (deltas.spd || 0)),
    spe: clampStage(current.spe + (deltas.spe || 0)),
  });

  const resolveEntryHazards = (mon: PokemonInstance, hazards: HazardLayers) => {
    const logs: string[] = [];
    let hp = mon.stats.hp;
    let status = mon.status;
    let speDrop = false;
    let absorbedToxicSpikes = false;
    if (heldItemKey(mon.heldItem) === 'heavydutyboots') {
      return { mon, logs, fainted: false, speDrop, absorbedToxicSpikes };
    }
    const grounded = isMonGrounded(mon, false);
    if (hazards.rocks) {
      const eff = getTypeEffectiveness('Rock', mon.types);
      const dmg = Math.max(1, Math.floor((mon.stats.maxHp * eff) / 8));
      hp = Math.max(0, hp - dmg);
      logs.push(uiLang === 'en' ? `🪨 Stealth Rock hurt ${mon.name}! (-${dmg} HP)` : `🪨 Stealth Rock feriu ${mon.name}! (-${dmg} HP)`);
    }
    if (hp > 0 && grounded && hazards.spikes > 0) {
      const dmg = Math.max(1, Math.floor(mon.stats.maxHp / (hazards.spikes === 1 ? 8 : hazards.spikes === 2 ? 6 : 4)));
      hp = Math.max(0, hp - dmg);
      logs.push(uiLang === 'en' ? `⛰️ Spikes hurt ${mon.name}! (-${dmg} HP)` : `⛰️ Spikes feriram ${mon.name}! (-${dmg} HP)`);
    }
    if (hp > 0 && grounded && hazards.toxicSpikes > 0) {
      if (mon.types.includes('Steel')) {
        absorbedToxicSpikes = true;
        logs.push(uiLang === 'en' ? `✨ ${mon.name} absorbed the Toxic Spikes!` : `✨ ${mon.name} absorveu as Toxic Spikes!`);
      } else if (status === 'none') {
        if (hazards.toxicSpikes >= 2) {
          status = 'toxic';
          logs.push(uiLang === 'en' ? `☠️ ${mon.name} was badly poisoned by the Toxic Spikes!` : `☠️ ${mon.name} foi gravemente envenenado pelas Toxic Spikes!`);
        } else {
          status = 'poison';
          logs.push(uiLang === 'en' ? `☠️ ${mon.name} was poisoned by the Toxic Spikes!` : `☠️ ${mon.name} foi envenenado pelas Toxic Spikes!`);
        }
      }
    }
    if (hp > 0 && grounded && hazards.web) {
      speDrop = true;
      logs.push(uiLang === 'en' ? `🕸️ Sticky Web lowered the Speed of ${mon.name}!` : `🕸️ Sticky Web reduziu a Velocidade de ${mon.name}!`);
    }
    if (status === 'toxic') toxicCountersRef.current[mon.uid] = 1;
    // Sitrus/Oran também disparam ao entrar em campo ferido pelos hazards (espelho PvP)
    let entryHeldItem = mon.heldItem;
    if (hp > 0 && hp <= Math.floor(mon.stats.maxHp * 0.5)) {
      const bk = heldItemKey(entryHeldItem);
      if (bk === 'sitrusberry' || bk === 'oranberry') {
        const healAmt = bk === 'sitrusberry' ? Math.max(20, Math.floor(mon.stats.maxHp * 0.25)) : 20;
        hp = Math.min(mon.stats.maxHp, hp + healAmt);
        entryHeldItem = undefined;
        logs.push(uiLang === 'en' ? `🍒 ${mon.name} ate ${bk === 'sitrusberry' ? 'Sitrus Berry' : 'Oran Berry'} and recovered +${healAmt} HP!` : `🍒 ${mon.name} comeu ${bk === 'sitrusberry' ? 'Sitrus Berry' : 'Oran Berry'} e recuperou +${healAmt} HP!`);
        if (partyRef.current.some((pk) => pk.uid === mon.uid)) playerLastBerryRef.current = bk;
        else enemyLastBerryRef.current = bk;
      }
    }
    return { mon: { ...mon, stats: { ...mon.stats, hp }, status, heldItem: entryHeldItem }, logs, fainted: hp <= 0, speDrop, absorbedToxicSpikes };
  };

  const enemyPivotRetarget = (): 'none' | 'switched' | 'fainted' => {
    const currentIdx = enemyIdxRef.current;
    // Pivot entra com o melhor counter do banco (não o primeiro da fila)
    const zeroStages0 = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
    const playerMon = partyRef.current[activeIdxRef.current];
    let benchIdx = -1;
    let benchScore = -Infinity;
    if (playerMon) {
      const plView = aiViewOf(playerMon, isMegaRef.current, playerStagesRef.current, playerTurnsOnFieldRef.current);
      const weatherNow = getEffectiveWeather();
      enemiesRef.current.forEach((en, i) => {
        if (i === currentIdx || en.stats.hp <= 0) return;
        const enView = aiViewOf(en, false, zeroStages0, 0);
        const offense = Math.max(0, ...scoreAiMoves(enView, plView, { weather: weatherNow, terrain: pveTerrainRef.current }).map((s) => s.expectedDamagePct));
        const incoming = Math.max(0, ...scoreAiMoves(plView, enView, { weather: weatherNow, terrain: pveTerrainRef.current }).map((s) => s.expectedDamagePct));
        const score = offense - incoming * 0.8 + (en.stats.hp / Math.max(1, en.stats.maxHp)) * 8;
        if (score > benchScore) {
          benchScore = score;
          benchIdx = i;
        }
      });
    }
    if (benchIdx === -1) {
      benchIdx = enemiesRef.current.findIndex((en, i) => i !== currentIdx && en.stats.hp > 0);
    }
    if (benchIdx === -1) return 'none';
    const leaver = enemiesRef.current[currentIdx];
    const entering = enemiesRef.current[benchIdx];
    const entryHaz = resolveEntryHazards(entering, playerHazardsRef.current);
    if (entryHaz.absorbedToxicSpikes) playerHazardsRef.current = { ...playerHazardsRef.current, toxicSpikes: 0 };
    if (leaver) pushLog(uiLang === 'en' ? `${leaver.name} withdrew to switch Pokémon!` : `${leaver.name} recuou para trocar de Pokémon!`);
    entryHaz.logs.forEach((line) => pushLog(line));
    const withHazards = enemiesRef.current.map((en, i) => (i === benchIdx ? entryHaz.mon : en));
    enemiesRef.current = withHazards;
    setEnemies(withHazards);
    if (entryHaz.fainted) {
      handleEnemyFaintTransition(withHazards, benchIdx, entering.name);
      return 'fainted';
    }
    setEnemyIdx(benchIdx);
    enemyIdxRef.current = benchIdx;
    const zeroStages = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
    enemyStagesRef.current = zeroStages;
    setEnemyStages(zeroStages);
    enemyFlinchRef.current = false;
    enemyProtectCountRef.current = 0;
    if (leaver) {
      delete toxicCountersRef.current[leaver.uid];
      delete sleepTurnsRef.current[leaver.uid];
      delete confusionTurnsRef.current[leaver.uid];
      delete leechSeedRef.current[leaver.uid];
      delete rampageRef.current[leaver.uid];
      delete choiceLockRef.current[leaver.uid];
      rageConfuseRef.current.delete(leaver.uid);
      delete infatuatedRef.current[leaver.uid];
      perishEnemyRef.current = 0;
      enemyDisabledRef.current = null;
      enemyTrapRef.current = null;
      enemyLastBerryRef.current = null;
      enemySubHpRef.current = 0;
    }
    if (entryHaz.speDrop) {
      const ns = applyStageChange(zeroStages, { spe: -1 });
      enemyStagesRef.current = ns;
      setEnemyStages(ns);
    }
    applyEntryAbility(entryHaz.mon, false);
    return 'switched';
  };

  const handlePlayerFaintTransition = (updatedParty: PokemonInstance[], faintedName: string) => {
    for (const pk of updatedParty) if (pk.stats.hp <= 0) delete infatuatedRef.current[pk.uid];
    perishPlayerRef.current = 0;
    playerDisabledRef.current = null;
    playerTrapRef.current = null;
    playerLastBerryRef.current = null;
    playerSubHpRef.current = 0;
    setPlayerCharging(null);
    setPlayerFainting(true);
    const nextAlive = updatedParty.findIndex((pk) => pk.stats.hp > 0 && !pk.isEgg);
    if (nextAlive === -1) {
      pushLog(uiLang === 'en' ? 'Your whole team fainted! Returning to the Pokémon Center...' : 'Toda a sua equipe desmaiou! Retornando ao Centro Pokémon...');
      schedule(() => {
        setPveVfx(null);
        setPlayerFainting(false);
        onBattleDefeat();
      }, 1350);
    } else {
      pushLog(tr('battle.log.faintChoose', { name: faintedName }));
      schedule(() => {
        setPveVfx(null);
        setPlayerFainting(false);
        setForcedSwitch(true);
        setShowSwitch(true);
        setBusy(false);
      }, 820);
    }
  };

  const handleEnemyFaintTransition = (updatedEnemies: PokemonInstance[], faintedIdx: number, faintedName: string) => {
    perishEnemyRef.current = 0;
    enemyDisabledRef.current = null;
    enemyTrapRef.current = null;
    enemyLastBerryRef.current = null;
    enemySubHpRef.current = 0;
    const faintedMon = updatedEnemies[faintedIdx];
    if (faintedMon) delete infatuatedRef.current[faintedMon.uid];
    if (faintedMon && enemyChargingRef.current?.uid === faintedMon.uid) {
      setEnemyCharging(null);
    }
    const allDefeated = updatedEnemies.every((en) => en.stats.hp <= 0);
    setFaintingEnemyIdx(faintedIdx);
    if (allDefeated) {
      sound.playBadge();
      pushLog(uiLang === 'en' ? `Victory! All opponents were defeated!` : `Vitória! Todos os oponentes foram derrotados!`);
      schedule(() => {
        setPveVfx(null);
        setFaintingEnemyIdx(null);
        const summary = onBattleVictory(battle, updatedEnemies, Boolean(onCloseVictory), [...participatedRef.current]);
        if (summary && onCloseVictory) {
          const rewardParts = [
            `+${summary.totalExp.toLocaleString()} EXP`,
            `+$${summary.rewardMoney.toLocaleString()}`,
          ];
          if (summary.droppedItems && summary.droppedItems.length > 0) {
            rewardParts.push(
              `🎁 ${summary.droppedItems.map((d) => `${d.qty}× ${d.itemName}`).join(', ')}`
            );
          }
          pushLog(uiLang === 'en' ? `🏆 Victory! ${rewardParts.join(' · ')}` : `🏆 Vitória! ${rewardParts.join(' · ')}`);
          summary.notifications.forEach((n) => pushLog(n));
          setVictorySummary(summary);
          scheduleVictoryAutoClose(isQuickWildVictory ? 1200 : 1800);
          setBusy(false);
        }
      }, isQuickWildVictory ? 550 : 950);
    } else {
      sound.playCatchSuccess();
      pushLog(tr('battle.log.faintNext', { name: faintedName }));
      schedule(() => {
        setPveVfx(null);
        setFaintingEnemyIdx(null);
        const nextLivingIdx = updatedEnemies.findIndex((en) => en.stats.hp > 0);
        if (nextLivingIdx !== -1) {
          const entering = updatedEnemies[nextLivingIdx];
          const entryHaz = resolveEntryHazards(entering, playerHazardsRef.current);
          if (entryHaz.absorbedToxicSpikes) playerHazardsRef.current = { ...playerHazardsRef.current, toxicSpikes: 0 };
          entryHaz.logs.forEach((line) => pushLog(line));
          let entryMonE = entryHaz.mon;
          if (pendingWishEnemyRef.current && !entryHaz.fainted) {
            pendingWishEnemyRef.current = false;
            entryMonE = { ...entryHaz.mon, stats: { ...entryHaz.mon.stats, hp: entryHaz.mon.stats.maxHp }, status: 'none' as const };
            pushLog(uiLang === 'en' ? `✨ Healing Wish healed ${entering.name} completely!` : `✨ Healing Wish curou ${entering.name} completamente!`);
          }
          const withHazards = updatedEnemies.map((en, i) => (i === nextLivingIdx ? entryMonE : en));
          enemiesRef.current = withHazards;
          setEnemies(withHazards);
          if (entryHaz.fainted) {
            handleEnemyFaintTransition(withHazards, nextLivingIdx, entering.name);
            return;
          }
          setEnemyIdx(nextLivingIdx);
          enemyIdxRef.current = nextLivingIdx;
          const zeroStages = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
          enemyStagesRef.current = zeroStages;
          setEnemyStages(zeroStages);
          enemyFlinchRef.current = false;
          enemyProtectCountRef.current = 0;
          if (entryHaz.speDrop) {
            const nextSt = applyStageChange(zeroStages, { spe: -1 });
            enemyStagesRef.current = nextSt;
            setEnemyStages(nextSt);
          }
          applyEntryAbility(entryMonE, false);
        }
        setBusy(false);
      }, 820);
    }
  };

  const runEndOfTurnStatus = (onComplete: (bothSurvived: boolean) => void) => {
    const curParty = partyRef.current;
    const pIdx = activeIdxRef.current;
    const p = curParty[pIdx];
    const eIdx = enemyIdxRef.current;
    const e = enemiesRef.current[eIdx];

    let delay = 0;
    let playerDied = false;
    let enemyDied = false;

    syncHpForms();

    // Telas e Tailwind contam um turno por vez
    for (const scrRef of [playerScreensRef, enemyScreensRef]) {
      const scr = scrRef.current;
      if (scr.reflect > 0) scr.reflect -= 1;
      if (scr.light > 0) scr.light -= 1;
      if (scr.safeguard > 0) scr.safeguard -= 1;
      if (scr.mist > 0) scr.mist -= 1;
    }
    if (playerTailwindRef.current > 0) playerTailwindRef.current -= 1;
    if (enemyTailwindRef.current > 0) enemyTailwindRef.current -= 1;
    if (tauntPlayerRef.current > 0) tauntPlayerRef.current -= 1;
    if (tauntEnemyRef.current > 0) tauntEnemyRef.current -= 1;
    for (const encUid of Object.keys(encoredRef.current)) {
      const encRec = encoredRef.current[encUid];
      if (encRec) {
        encRec.turns -= 1;
        if (encRec.turns <= 0) delete encoredRef.current[encUid];
      }
    }
    // Disable/Cursed Body: contagem regressiva (espelho PvP)
    if (playerDisabledRef.current) {
      playerDisabledRef.current.turns -= 1;
      if (playerDisabledRef.current.turns <= 0) playerDisabledRef.current = null;
    }
    if (enemyDisabledRef.current) {
      enemyDisabledRef.current.turns -= 1;
      if (enemyDisabledRef.current.turns <= 0) enemyDisabledRef.current = null;
    }
    // Salas de campo: contam 1 turno por vez (espelho PvP)
    for (const rk of ['trick', 'wonder', 'magic', 'gravity'] as const) {
      if (roomTurnsRef.current[rk] > 0) {
        roomTurnsRef.current[rk] -= 1;
        if (roomTurnsRef.current[rk] === 0) {
          const lbl = rk === 'trick' ? 'Trick Room' : rk === 'wonder' ? 'Wonder Room' : rk === 'magic' ? 'Magic Room' : 'Gravity';
          schedule(() => pushLog(uiLang === 'en' ? `🌌 ${lbl} dissipated.` : `🌌 ${lbl} se dissipou.`), 30);
        }
      }
    }
    playerEndureRef.current = false;
    enemyEndureRef.current = false;

    const pAbility = p ? getEffectiveAbility(p, isMegaRef.current) : '';
    const effWeather = getEffectiveWeather();
    const curTerrain = pveTerrainRef.current;

    if (p && p.stats.hp > 0 && (p.status === 'burn' || p.status === 'poison' || p.status === 'toxic') && !/magic guard/i.test(pAbility) && !/poison heal/i.test(pAbility)) {
      const dotStatus = p.status;
      const toxicStep = toxicCountersRef.current[p.uid] || 1;
      if (dotStatus === 'toxic') toxicCountersRef.current[p.uid] = toxicStep + 1;
      const dot =
        dotStatus === 'burn'
          ? Math.max(1, Math.floor(p.stats.maxHp / 16))
          : dotStatus === 'toxic'
          ? Math.max(1, Math.floor((p.stats.maxHp * toxicStep) / 16))
          : Math.max(1, Math.floor(p.stats.maxHp / 8));
      schedule(() => {
        const latestParty = partyRef.current;
        const curP = latestParty[pIdx];
        if (!curP || curP.stats.hp <= 0) return;
        const nextHp = Math.max(0, curP.stats.hp - dot);
        const nextParty = latestParty.map((pk, i) =>
          i === pIdx ? { ...pk, stats: { ...pk.stats, hp: nextHp } } : pk
        );
        partyRef.current = nextParty;
        onUpdateParty(nextParty);
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'me',
          targetSide: 'me',
          event: { kind: 'status', side: 'p1', targetSide: 'p1', moveType: dotStatus === 'burn' ? 'Fire' : 'Poison', statusAfter: dotStatus, damage: dot },
        });
        setPlayerHitFlash(true);
        schedule(() => setPlayerHitFlash(false), 340);
        schedule(() => setPveVfx(null), 680);
        sound.playHit();
        pushLog(tr('battle.log.dot', { name: curP.name, dmg: dot, cause: dotStatus === 'burn' ? tr('battle.log.causeBurn') : dotStatus === 'toxic' ? tr('battle.log.causeToxic') : tr('battle.log.causePoison') }));
        if (nextHp <= 0) {
          playerDied = true;
          handlePlayerFaintTransition(nextParty, curP.name);
        }
      }, delay + 120);
      delay += 760;
    }

    if (e && e.stats.hp > 0 && (e.status === 'burn' || e.status === 'poison' || e.status === 'toxic') && !/magic guard/i.test(e.ability || '') && !/poison heal/i.test(e.ability || '')) {
      const dotStatus = e.status;
      const toxicStep = toxicCountersRef.current[e.uid] || 1;
      if (dotStatus === 'toxic') toxicCountersRef.current[e.uid] = toxicStep + 1;
      const dot =
        dotStatus === 'burn'
          ? Math.max(1, Math.floor(e.stats.maxHp / 16))
          : dotStatus === 'toxic'
          ? Math.max(1, Math.floor((e.stats.maxHp * toxicStep) / 16))
          : Math.max(1, Math.floor(e.stats.maxHp / 8));
      schedule(() => {
        if (playerDied) return;
        const latestEnemies = enemiesRef.current;
        const curE = latestEnemies[eIdx];
        if (!curE || curE.stats.hp <= 0) return;
        const nextHp = Math.max(0, curE.stats.hp - dot);
        const nextEnemies = latestEnemies.map((en, i) =>
          i === eIdx ? { ...en, stats: { ...en.stats, hp: nextHp } } : en
        );
        enemiesRef.current = nextEnemies;
        setEnemies(nextEnemies);
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'opp',
          targetSide: 'opp',
          event: { kind: 'status', side: 'p2', targetSide: 'p2', moveType: dotStatus === 'burn' ? 'Fire' : 'Poison', statusAfter: dotStatus, damage: dot },
        });
        setEnemyHitFlash(true);
        schedule(() => setEnemyHitFlash(false), 340);
        schedule(() => setPveVfx(null), 680);
        sound.playHit();
        pushLog(tr('battle.log.dot', { name: curE.name, dmg: dot, cause: dotStatus === 'burn' ? tr('battle.log.causeBurn') : dotStatus === 'toxic' ? tr('battle.log.causeToxic') : tr('battle.log.causePoison') }));
        if (nextHp <= 0) {
          enemyDied = true;
          handleEnemyFaintTransition(nextEnemies, eIdx, curE.name);
        }
      }, delay + 120);
      delay += 760;
    }

    // Leech Seed: drena 1/8 do HP máximo e cura o lado que semeou
    if (p && p.stats.hp > 0 && leechSeedRef.current[p.uid] && !/magic guard/i.test(pAbility)) {
      const seedDmg = Math.max(1, Math.floor(p.stats.maxHp / 8));
      const seeder = leechSeedRef.current[p.uid];
      schedule(() => {
        if (playerDied) return;
        const latestParty = partyRef.current;
        const curP = latestParty[pIdx];
        if (!curP || curP.stats.hp <= 0) return;
        const nextHp = Math.max(0, curP.stats.hp - seedDmg);
        const nextParty = latestParty.map((pk, i) => (i === pIdx ? { ...pk, stats: { ...pk.stats, hp: nextHp } } : pk));
        partyRef.current = nextParty;
        onUpdateParty(nextParty);
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'me',
          targetSide: 'me',
          event: { kind: 'status', side: 'p1', targetSide: 'p1', moveType: 'Grass', damage: seedDmg },
        });
        setPlayerHitFlash(true);
        schedule(() => setPlayerHitFlash(false), 340);
        schedule(() => setPveVfx(null), 680);
        sound.playHit();
        pushLog(uiLang === 'en' ? `🌱 Leech Seed drained ${seedDmg} HP from ${curP.name}!` : `🌱 Leech Seed drenou ${seedDmg} HP de ${curP.name}!`);
        if (seeder === 'opp') {
          const latestEnemies = enemiesRef.current;
          const seedE = latestEnemies[eIdx];
          if (seedE && seedE.stats.hp > 0 && seedE.stats.hp < seedE.stats.maxHp) {
            const healed = Math.min(seedDmg, seedE.stats.maxHp - seedE.stats.hp);
            const healedEnemies = latestEnemies.map((en, i) => (i === eIdx ? { ...en, stats: { ...en.stats, hp: en.stats.hp + healed } } : en));
            enemiesRef.current = healedEnemies;
            setEnemies(healedEnemies);
            pushLog(uiLang === 'en' ? `🌱 ${seedE.name} absorbed ${healed} HP with Leech Seed!` : `🌱 ${seedE.name} absorveu ${healed} HP com Leech Seed!`);
          }
        }
        if (nextHp <= 0) {
          playerDied = true;
          handlePlayerFaintTransition(nextParty, curP.name);
        }
      }, delay + 120);
      delay += 760;
    }
    if (e && e.stats.hp > 0 && leechSeedRef.current[e.uid] && !/magic guard/i.test(e.ability || '')) {
      const seedDmgE = Math.max(1, Math.floor(e.stats.maxHp / 8));
      const seederE = leechSeedRef.current[e.uid];
      schedule(() => {
        if (playerDied || enemyDied) return;
        const latestEnemies = enemiesRef.current;
        const curE = latestEnemies[eIdx];
        if (!curE || curE.stats.hp <= 0) return;
        const nextHp = Math.max(0, curE.stats.hp - seedDmgE);
        const nextEnemies = latestEnemies.map((en, i) => (i === eIdx ? { ...en, stats: { ...en.stats, hp: nextHp } } : en));
        enemiesRef.current = nextEnemies;
        setEnemies(nextEnemies);
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'opp',
          targetSide: 'opp',
          event: { kind: 'status', side: 'p2', targetSide: 'p2', moveType: 'Grass', damage: seedDmgE },
        });
        setEnemyHitFlash(true);
        schedule(() => setEnemyHitFlash(false), 340);
        schedule(() => setPveVfx(null), 680);
        sound.playHit();
        pushLog(uiLang === 'en' ? `🌱 Leech Seed drained ${seedDmgE} HP from ${curE.name}!` : `🌱 Leech Seed drenou ${seedDmgE} HP de ${curE.name}!`);
        if (seederE === 'me') {
          const latestParty = partyRef.current;
          const seedP = latestParty[pIdx];
          if (seedP && seedP.stats.hp > 0 && seedP.stats.hp < seedP.stats.maxHp) {
            const healed = Math.min(seedDmgE, seedP.stats.maxHp - seedP.stats.hp);
            const healedParty = latestParty.map((pk, i) => (i === pIdx ? { ...pk, stats: { ...pk.stats, hp: pk.stats.hp + healed } } : pk));
            partyRef.current = healedParty;
            onUpdateParty(healedParty);
            pushLog(uiLang === 'en' ? `🌱 ${seedP.name} absorbed ${healed} HP with Leech Seed!` : `🌱 ${seedP.name} absorveu ${healed} HP com Leech Seed!`);
          }
        }
        if (nextHp <= 0) {
          enemyDied = true;
          handleEnemyFaintTransition(nextEnemies, eIdx, curE.name);
        }
      }, delay + 120);
      delay += 760;
    }

    // Perish Song: contagem regressiva e desmaio ao zerar
    if (p && p.stats.hp > 0 && perishPlayerRef.current > 0) {
      perishPlayerRef.current -= 1;
      const perLeft = perishPlayerRef.current;
      schedule(() => {
        if (playerDied) return;
        const curP = partyRef.current[pIdx];
        if (!curP || curP.stats.hp <= 0) return;
        if (perLeft > 0) {
          pushLog(uiLang === 'en' ? `🎵 ${curP.name}: fainting in ${perLeft} ${perLeft === 1 ? uiLang === 'en' ? 'turn' : 'turno' : uiLang === 'en' ? 'turns' : 'turnos'} (Perish Song)!` : `🎵 ${curP.name}: desmaio em ${perLeft} ${perLeft === 1 ? 'turno' : 'turnos'} (Perish Song)!`);
          return;
        }
        const nextParty = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, stats: { ...pk.stats, hp: 0 } } : pk));
        partyRef.current = nextParty;
        onUpdateParty(nextParty);
        pushLog(uiLang === 'en' ? `🎵 The Perish Song count ended and ${curP.name} fainted!` : `🎵 A contagem do Perish Song terminou e ${curP.name} desmaiou!`);
        playerDied = true;
        handlePlayerFaintTransition(nextParty, curP.name);
      }, delay + 100);
      delay += 520;
    }
    if (e && e.stats.hp > 0 && perishEnemyRef.current > 0) {
      perishEnemyRef.current -= 1;
      const perLeftE = perishEnemyRef.current;
      schedule(() => {
        if (playerDied || enemyDied) return;
        const curE = enemiesRef.current[eIdx];
        if (!curE || curE.stats.hp <= 0) return;
        if (perLeftE > 0) {
          pushLog(uiLang === 'en' ? `🎵 ${curE.name}: fainting in ${perLeftE} ${perLeftE === 1 ? uiLang === 'en' ? 'turn' : 'turno' : uiLang === 'en' ? 'turns' : 'turnos'} (Perish Song)!` : `🎵 ${curE.name}: desmaio em ${perLeftE} ${perLeftE === 1 ? 'turno' : 'turnos'} (Perish Song)!`);
          return;
        }
        const nextEnemies = enemiesRef.current.map((en, i) => (i === eIdx ? { ...en, stats: { ...en.stats, hp: 0 } } : en));
        enemiesRef.current = nextEnemies;
        setEnemies(nextEnemies);
        pushLog(uiLang === 'en' ? `🎵 The Perish Song count ended and ${curE.name} fainted!` : `🎵 A contagem do Perish Song terminou e ${curE.name} desmaiou!`);
        enemyDied = true;
        handleEnemyFaintTransition(nextEnemies, eIdx, curE.name);
      }, delay + 100);
      delay += 520;
    }

    // Aprisionamento parcial: dano 1/8 por turno (1/4 com Binding Band do autor)
    if (p && p.stats.hp > 0 && playerTrapRef.current && playerTrapRef.current.turns > 0 && !/magic guard/i.test(pAbility)) {
      playerTrapRef.current.turns -= 1;
      const trapLeftP = playerTrapRef.current.turns;
      const trapDmgP = Math.max(1, Math.floor(p.stats.maxHp / (heldItemKey(playerTrapRef.current.sourceItem) === 'bindingband' ? 4 : 8)));
      if (trapLeftP <= 0) playerTrapRef.current = null;
      schedule(() => {
        if (playerDied) return;
        const curP = partyRef.current[pIdx];
        if (!curP || curP.stats.hp <= 0) return;
        const nextHp = Math.max(0, curP.stats.hp - trapDmgP);
        const nextParty = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, stats: { ...pk.stats, hp: nextHp } } : pk));
        partyRef.current = nextParty;
        onUpdateParty(nextParty);
        setPlayerHitFlash(true);
        schedule(() => setPlayerHitFlash(false), 340);
        pushLog(uiLang === 'en' ? `🌀 ${curP.name} is trapped and lost ${trapDmgP} HP per turn!` : `🌀 ${curP.name} está preso e perdeu ${trapDmgP} HP por turno!`);
        if (nextHp <= 0) {
          playerDied = true;
          handlePlayerFaintTransition(nextParty, curP.name);
        }
      }, delay + 100);
      delay += 560;
    }
    if (e && e.stats.hp > 0 && enemyTrapRef.current && enemyTrapRef.current.turns > 0 && !/magic guard/i.test(e.ability || '')) {
      enemyTrapRef.current.turns -= 1;
      const trapLeftE = enemyTrapRef.current.turns;
      const trapDmgE = Math.max(1, Math.floor(e.stats.maxHp / (heldItemKey(enemyTrapRef.current.sourceItem) === 'bindingband' ? 4 : 8)));
      if (trapLeftE <= 0) enemyTrapRef.current = null;
      schedule(() => {
        if (playerDied || enemyDied) return;
        const curE = enemiesRef.current[eIdx];
        if (!curE || curE.stats.hp <= 0) return;
        const nextHp = Math.max(0, curE.stats.hp - trapDmgE);
        const nextEnemies = enemiesRef.current.map((en, i) => (i === eIdx ? { ...en, stats: { ...en.stats, hp: nextHp } } : en));
        enemiesRef.current = nextEnemies;
        setEnemies(nextEnemies);
        setEnemyHitFlash(true);
        schedule(() => setEnemyHitFlash(false), 340);
        pushLog(uiLang === 'en' ? `🌀 ${curE.name} is trapped and lost ${trapDmgE} HP per turn!` : `🌀 ${curE.name} está preso e perdeu ${trapDmgE} HP por turno!`);
        if (nextHp <= 0) {
          enemyDied = true;
          handleEnemyFaintTransition(nextEnemies, eIdx, curE.name);
        }
      }, delay + 100);
      delay += 560;
    }

    // Moody (Gen 7): +2 num atributo aleatório, -1 noutro (espelho PvP)
    if (p && p.stats.hp > 0 && /moody/i.test(pAbility)) {
      const moodyStatsP = ['atk', 'def', 'spa', 'spd', 'spe'] as const;
      const upP = moodyStatsP[Math.floor(Math.random() * moodyStatsP.length)];
      let downP = moodyStatsP[Math.floor(Math.random() * moodyStatsP.length)];
      if (downP === upP) downP = moodyStatsP[(moodyStatsP.indexOf(upP) + 1) % moodyStatsP.length];
      schedule(() => {
        if (playerDied) return;
        const curP = partyRef.current[pIdx];
        if (!curP || curP.stats.hp <= 0) return;
        const deltasP: Partial<{ atk: number; def: number; spa: number; spd: number; spe: number }> = {};
        deltasP[upP] = 2;
        deltasP[downP] = -1;
        const ns = applyStageChange(playerStagesRef.current, deltasP);
        playerStagesRef.current = ns;
        setPlayerStages(ns);
        pushLog(uiLang === 'en' ? `🌙 Moody of ${curP.name}: ${upP.toUpperCase()} rises, ${downP.toUpperCase()} falls!` : `🌙 Moody de ${curP.name}: ${upP.toUpperCase()} sobe, ${downP.toUpperCase()} cai!`);
      }, delay + 80);
      delay += 420;
    }
    if (e && e.stats.hp > 0 && /moody/i.test(e.ability || '')) {
      const moodyStatsE = ['atk', 'def', 'spa', 'spd', 'spe'] as const;
      const upE = moodyStatsE[Math.floor(Math.random() * moodyStatsE.length)];
      let downE = moodyStatsE[Math.floor(Math.random() * moodyStatsE.length)];
      if (downE === upE) downE = moodyStatsE[(moodyStatsE.indexOf(upE) + 1) % moodyStatsE.length];
      schedule(() => {
        if (playerDied || enemyDied) return;
        const curE = enemiesRef.current[eIdx];
        if (!curE || curE.stats.hp <= 0) return;
        const deltasE: Partial<{ atk: number; def: number; spa: number; spd: number; spe: number }> = {};
        deltasE[upE] = 2;
        deltasE[downE] = -1;
        const ns = applyStageChange(enemyStagesRef.current, deltasE);
        enemyStagesRef.current = ns;
        setEnemyStages(ns);
        pushLog(uiLang === 'en' ? `🌙 Moody of ${curE.name}: ${upE.toUpperCase()} rises, ${downE.toUpperCase()} falls!` : `🌙 Moody de ${curE.name}: ${upE.toUpperCase()} sobe, ${downE.toUpperCase()} cai!`);
      }, delay + 80);
      delay += 420;
    }

    // Poison Heal: veneno cura 1/8 em vez de ferir (espelho PvP)
    if (p && p.stats.hp > 0 && /poison heal/i.test(pAbility) && (p.status === 'poison' || p.status === 'toxic') && p.stats.hp < p.stats.maxHp) {
      const phHealP = Math.max(1, Math.floor(p.stats.maxHp / 8));
      schedule(() => {
        if (playerDied) return;
        const curP = partyRef.current[pIdx];
        if (!curP || curP.stats.hp <= 0 || curP.status === 'none') return;
        const nextHp = Math.min(curP.stats.maxHp, curP.stats.hp + phHealP);
        const gained = nextHp - curP.stats.hp;
        if (gained <= 0) return;
        const nextParty = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, stats: { ...pk.stats, hp: nextHp } } : pk));
        partyRef.current = nextParty;
        onUpdateParty(nextParty);
        pushLog(uiLang === 'en' ? `☠️ Poison Heal of ${curP.name} recovered ${gained} HP!` : `☠️ Poison Heal de ${curP.name} recuperou ${gained} HP!`);
      }, delay + 100);
      delay += 500;
    }
    if (e && e.stats.hp > 0 && /poison heal/i.test(e.ability || '') && (e.status === 'poison' || e.status === 'toxic') && e.stats.hp < e.stats.maxHp) {
      const phHealE = Math.max(1, Math.floor(e.stats.maxHp / 8));
      schedule(() => {
        if (playerDied || enemyDied) return;
        const curE = enemiesRef.current[eIdx];
        if (!curE || curE.stats.hp <= 0 || curE.status === 'none') return;
        const nextHp = Math.min(curE.stats.maxHp, curE.stats.hp + phHealE);
        const gained = nextHp - curE.stats.hp;
        if (gained <= 0) return;
        const nextEnemies = enemiesRef.current.map((en, i) => (i === eIdx ? { ...en, stats: { ...en.stats, hp: nextHp } } : en));
        enemiesRef.current = nextEnemies;
        setEnemies(nextEnemies);
        revealEnemyAbility(curE.uid);
        pushLog(uiLang === 'en' ? `☠️ Poison Heal of ${curE.name} recovered ${gained} HP!` : `☠️ Poison Heal de ${curE.name} recuperou ${gained} HP!`);
      }, delay + 100);
      delay += 500;
    }

    // Leaf Guard: cura status sob sol (espelho PvP)
    if (p && p.stats.hp > 0 && /leaf guard/i.test(pAbility) && effWeather === 'sun' && p.status !== 'none') {
      schedule(() => {
        if (playerDied) return;
        const curP = partyRef.current[pIdx];
        if (!curP || curP.stats.hp <= 0 || curP.status === 'none') return;
        const nextParty = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, status: 'none' as const } : pk));
        partyRef.current = nextParty;
        onUpdateParty(nextParty);
        delete toxicCountersRef.current[curP.uid];
        pushLog(uiLang === 'en' ? `🍃 Leaf Guard cured the status of ${curP.name} in the sun!` : `🍃 Leaf Guard curou o status de ${curP.name} sob o sol!`);
      }, delay + 80);
      delay += 420;
    }
    if (e && e.stats.hp > 0 && /leaf guard/i.test(e.ability || '') && effWeather === 'sun' && e.status !== 'none') {
      schedule(() => {
        if (playerDied || enemyDied) return;
        const curE = enemiesRef.current[eIdx];
        if (!curE || curE.stats.hp <= 0 || curE.status === 'none') return;
        const nextEnemies = enemiesRef.current.map((en, i) => (i === eIdx ? { ...en, status: 'none' as const } : en));
        enemiesRef.current = nextEnemies;
        setEnemies(nextEnemies);
        delete toxicCountersRef.current[curE.uid];
        pushLog(uiLang === 'en' ? `🍃 Leaf Guard cured the status of ${curE.name} in the sun!` : `🍃 Leaf Guard curou o status de ${curE.name} sob o sol!`);
      }, delay + 80);
      delay += 420;
    }

    // Confusão pós-fúria (Outrage/Thrash/Petal Dance)
    if (p && p.stats.hp > 0 && rageConfuseRef.current.has(p.uid)) {
      rageConfuseRef.current.delete(p.uid);
      schedule(() => {
        if (playerDied) return;
        const cur = partyRef.current[pIdx];
        if (!cur || cur.stats.hp <= 0 || confusionTurnsRef.current[cur.uid]) return;
        confusionTurnsRef.current[cur.uid] = rollConfusionTurns();
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'me',
          targetSide: 'me',
          event: { kind: 'status', side: 'p1', targetSide: 'p1', moveType: 'Normal' },
        });
        schedule(() => setPveVfx(null), 650);
        pushLog(uiLang === 'en' ? `😵 ${cur.name} became confused after the rampage!` : `😵 ${cur.name} ficou confuso após a fúria!`);
        tryCureConfusionBerry('me', cur.uid);
      }, delay + 100);
      delay += 560;
    }
    if (e && e.stats.hp > 0 && rageConfuseRef.current.has(e.uid)) {
      rageConfuseRef.current.delete(e.uid);
      schedule(() => {
        if (playerDied || enemyDied) return;
        const cur = enemiesRef.current[eIdx];
        if (!cur || cur.stats.hp <= 0 || confusionTurnsRef.current[cur.uid]) return;
        confusionTurnsRef.current[cur.uid] = rollConfusionTurns();
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'opp',
          targetSide: 'opp',
          event: { kind: 'status', side: 'p2', targetSide: 'p2', moveType: 'Normal' },
        });
        schedule(() => setPveVfx(null), 650);
        pushLog(uiLang === 'en' ? `😵 ${cur.name} became confused after the rampage!` : `😵 ${cur.name} ficou confuso após a fúria!`);
        tryCureConfusionBerry('opp', cur.uid);
      }, delay + 100);
      delay += 560;
    }

    // Flame Orb / Toxic Orb: aplicam status no fim do turno (se o portador não tiver status)
    if (p && p.stats.hp > 0 && p.status === 'none') {
      const orbKey = heldItemKey(p.heldItem);
      if (orbKey === 'flameorb' || orbKey === 'toxicorb') {
        const orbIsToxic = orbKey === 'toxicorb';
        schedule(() => {
          if (playerDied || enemyDied) return;
          const cur = partyRef.current[pIdx];
          if (!cur || cur.stats.hp <= 0 || cur.status !== 'none') return;
          const nextP = partyRef.current.map((pk, i) =>
            i === pIdx ? { ...pk, status: orbIsToxic ? ('toxic' as const) : ('burn' as const) } : pk
          );
          partyRef.current = nextP;
          onUpdateParty(nextP);
          if (orbIsToxic) toxicCountersRef.current[cur.uid] = 1;
          setPveVfx({
            id: ++pveVfxIdRef.current,
            attackerSide: 'me',
            targetSide: 'me',
            event: { kind: 'status', side: 'p1', targetSide: 'p1', moveType: orbIsToxic ? 'Poison' : 'Fire', statusAfter: orbIsToxic ? 'toxic' : 'burn' },
          });
          setPlayerHitFlash(true);
          schedule(() => setPlayerHitFlash(false), 340);
          schedule(() => setPveVfx(null), 680);
          pushLog(orbIsToxic ? uiLang === 'en' ? `🧪 ${cur.name} was badly poisoned by the Toxic Orb!` : `🧪 ${cur.name} foi gravemente envenenado pela Toxic Orb!` : uiLang === 'en' ? `🔥 ${cur.name} was burned by the Flame Orb!` : `🔥 ${cur.name} foi queimado pela Flame Orb!`);
        }, delay + 80);
        delay += 420;
      }
    }
    if (e && e.stats.hp > 0 && e.status === 'none') {
      const orbKeyE = heldItemKey(e.heldItem);
      if (orbKeyE === 'flameorb' || orbKeyE === 'toxicorb') {
        const orbIsToxicE = orbKeyE === 'toxicorb';
        schedule(() => {
          if (playerDied || enemyDied) return;
          const cur = enemiesRef.current[eIdx];
          if (!cur || cur.stats.hp <= 0 || cur.status !== 'none') return;
          const nextE = enemiesRef.current.map((en, i) =>
            i === eIdx ? { ...en, status: orbIsToxicE ? ('toxic' as const) : ('burn' as const) } : en
          );
          enemiesRef.current = nextE;
          setEnemies(nextE);
          if (orbIsToxicE) toxicCountersRef.current[cur.uid] = 1;
          setPveVfx({
            id: ++pveVfxIdRef.current,
            attackerSide: 'opp',
            targetSide: 'opp',
            event: { kind: 'status', side: 'p2', targetSide: 'p2', moveType: orbIsToxicE ? 'Poison' : 'Fire', statusAfter: orbIsToxicE ? 'toxic' : 'burn' },
          });
          setEnemyHitFlash(true);
          schedule(() => setEnemyHitFlash(false), 340);
          schedule(() => setPveVfx(null), 680);
          pushLog(orbIsToxicE ? uiLang === 'en' ? `🧪 ${cur.name} was badly poisoned by the Toxic Orb!` : `🧪 ${cur.name} foi gravemente envenenado pela Toxic Orb!` : uiLang === 'en' ? `🔥 ${cur.name} was burned by the Flame Orb!` : `🔥 ${cur.name} foi queimado pela Flame Orb!`);
        }, delay + 80);
        delay += 420;
      }
    }

    // Weather & Grassy Terrain End-of-Turn effects
    if (effWeather === 'sand') {
      const sp = p ? POKEMON_SPECIES.find((s) => s.id === p.speciesId) : undefined;
      const pTypes = isMegaRef.current && p ? (megaTypesFor(p, sp?.megaTypes) ?? p.types) : p?.types || [];
      const pImmuneSand =
        pTypes.includes('Rock') ||
        pTypes.includes('Ground') ||
        pTypes.includes('Steel') ||
        /(magic guard|overcoat|sand veil|sand rush|sand force)/i.test(pAbility) ||
        playerChargingRef.current?.uid === p?.uid;
      if (p && p.stats.hp > 0 && !pImmuneSand) {
        const chip = Math.max(1, Math.floor(p.stats.maxHp / 16));
        schedule(() => {
          if (playerDied || enemyDied) return;
          const latestP = partyRef.current[pIdx];
          if (!latestP || latestP.stats.hp <= 0) return;
          const nextHp = Math.max(0, latestP.stats.hp - chip);
          const nextP = partyRef.current.map((pk, i) =>
            i === pIdx ? { ...pk, stats: { ...pk.stats, hp: nextHp } } : pk
          );
          partyRef.current = nextP;
          onUpdateParty(nextP);
          sound.playHit();
          pushLog(uiLang === 'en' ? `🏜️ ${latestP.name} took ${chip} damage from the sandstorm!` : `🏜️ ${latestP.name} sofreu ${chip} de dano da Tempestade de Areia!`);
          if (nextHp <= 0) {
            playerDied = true;
            handlePlayerFaintTransition(nextP, latestP.name);
          }
        }, delay + 120);
        delay += 420;
      }

      const eAb = e?.ability || '';
      const eImmuneSand =
        !e ||
        e.types.includes('Rock') ||
        e.types.includes('Ground') ||
        e.types.includes('Steel') ||
        /(magic guard|overcoat|sand veil|sand rush|sand force)/i.test(eAb) ||
        enemyChargingRef.current?.uid === e.uid;
      if (e && e.stats.hp > 0 && !eImmuneSand) {
        const chip = Math.max(1, Math.floor(e.stats.maxHp / 16));
        schedule(() => {
          if (playerDied || enemyDied) return;
          const latestE = enemiesRef.current[eIdx];
          if (!latestE || latestE.stats.hp <= 0) return;
          const nextHp = Math.max(0, latestE.stats.hp - chip);
          const nextE = enemiesRef.current.map((en, i) =>
            i === eIdx ? { ...en, stats: { ...en.stats, hp: nextHp } } : en
          );
          enemiesRef.current = nextE;
          setEnemies(nextE);
          sound.playHit();
          pushLog(uiLang === 'en' ? `🏜️ ${latestE.name} took ${chip} damage from the sandstorm!` : `🏜️ ${latestE.name} sofreu ${chip} de dano da Tempestade de Areia!`);
          if (nextHp <= 0) {
            enemyDied = true;
            handleEnemyFaintTransition(nextE, eIdx, latestE.name);
          }
        }, delay + 120);
        delay += 420;
      }
    }

    if (effWeather === 'hail') {
      const spH = p ? POKEMON_SPECIES.find((s) => s.id === p.speciesId) : undefined;
      const pTypesH = isMegaRef.current && p ? (megaTypesFor(p, spH?.megaTypes) ?? p.types) : p?.types || [];
      const pImmuneHail =
        pTypesH.includes('Ice') ||
        /(magic guard|ice body|overcoat)/i.test(pAbility);
      if (p && p.stats.hp > 0 && !pImmuneHail) {
        const chipH = Math.max(1, Math.floor(p.stats.maxHp / 16));
        schedule(() => {
          if (playerDied || enemyDied) return;
          const latestP = partyRef.current[pIdx];
          if (!latestP || latestP.stats.hp <= 0) return;
          const nextHp = Math.max(0, latestP.stats.hp - chipH);
          const nextP = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, stats: { ...pk.stats, hp: nextHp } } : pk));
          partyRef.current = nextP;
          onUpdateParty(nextP);
          sound.playHit();
          pushLog(uiLang === 'en' ? `🌨️ ${latestP.name} took ${chipH} damage from hail!` : `🌨️ ${latestP.name} sofreu ${chipH} de dano do granizo!`);
          if (nextHp <= 0) {
            playerDied = true;
            handlePlayerFaintTransition(nextP, latestP.name);
          }
        }, delay + 120);
        delay += 420;
      }
      const eAbH = e?.ability || '';
      const eImmuneHail =
        !e ||
        e.types.includes('Ice') ||
        /(magic guard|ice body|overcoat)/i.test(eAbH);
      if (e && e.stats.hp > 0 && !eImmuneHail) {
        const chipHE = Math.max(1, Math.floor(e.stats.maxHp / 16));
        schedule(() => {
          if (playerDied || enemyDied) return;
          const latestE = enemiesRef.current[eIdx];
          if (!latestE || latestE.stats.hp <= 0) return;
          const nextHp = Math.max(0, latestE.stats.hp - chipHE);
          const nextE = enemiesRef.current.map((en, i) => (i === eIdx ? { ...en, stats: { ...en.stats, hp: nextHp } } : en));
          enemiesRef.current = nextE;
          setEnemies(nextE);
          sound.playHit();
          pushLog(uiLang === 'en' ? `🌨️ ${latestE.name} took ${chipHE} damage from hail!` : `🌨️ ${latestE.name} sofreu ${chipHE} de dano do granizo!`);
          if (nextHp <= 0) {
            enemyDied = true;
            handleEnemyFaintTransition(nextE, eIdx, latestE.name);
          }
        }, delay + 120);
        delay += 420;
      }
    }

    if (curTerrain === 'grassy') {
      schedule(() => {
        if (playerDied || enemyDied) return;
        const latestP = partyRef.current[pIdx];
        const pSp = latestP ? POKEMON_SPECIES.find((s) => s.id === latestP.speciesId) : undefined;
        const pTypes = isMegaRef.current && latestP ? (megaTypesFor(latestP, pSp?.megaTypes) ?? latestP.types) : latestP?.types;
        if (latestP && latestP.stats.hp > 0 && latestP.stats.hp < latestP.stats.maxHp && isMonGrounded(latestP, isMegaRef.current, pTypes) && !playerChargingRef.current?.semiInvulnerable) {
          const heal = Math.max(1, Math.floor(latestP.stats.maxHp / 16));
          const nextP = partyRef.current.map((pk, i) =>
            i === pIdx ? { ...pk, stats: { ...pk.stats, hp: Math.min(pk.stats.maxHp, pk.stats.hp + heal) } } : pk
          );
          partyRef.current = nextP;
          onUpdateParty(nextP);
          pushLog(uiLang === 'en' ? `🌿 ${latestP.name} recovered ${heal} HP from Grassy Terrain!` : `🌿 ${latestP.name} recuperou ${heal} HP pelo Grassy Terrain!`);
        }
        const latestE = enemiesRef.current[eIdx];
        if (latestE && latestE.stats.hp > 0 && latestE.stats.hp < latestE.stats.maxHp && isMonGrounded(latestE, false) && !(enemyChargingRef.current?.uid === latestE.uid && enemyChargingRef.current?.semiInvulnerable)) {
          const heal = Math.max(1, Math.floor(latestE.stats.maxHp / 16));
          const nextE = enemiesRef.current.map((en, i) =>
            i === eIdx ? { ...en, stats: { ...en.stats, hp: Math.min(en.stats.maxHp, en.stats.hp + heal) } } : en
          );
          enemiesRef.current = nextE;
          setEnemies(nextE);
          pushLog(uiLang === 'en' ? `🌿 ${latestE.name} recovered ${heal} HP from Grassy Terrain!` : `🌿 ${latestE.name} recuperou ${heal} HP pelo Grassy Terrain!`);
        }
      }, delay + 80);
      delay += 260;
    }

    // Itens de fim de turno: Lum Berry (cura status), Leftovers (+1/16 HP) e Black Sludge (cura Veneno / fere o resto)
    // (Magic Room anula os itens dos dois lados — espelho PvP)
    if (p && p.stats.hp > 0 && heldItemKey(p.heldItem) && roomTurnsRef.current.magic <= 0) {
      const pKey = heldItemKey(p.heldItem);
      if (pKey === 'lumberry' && p.status !== 'none') {
        const stName = p.status;
        schedule(() => {
          if (playerDied || enemyDied) return;
          const cur = partyRef.current[pIdx];
          if (!cur || cur.stats.hp <= 0 || cur.status === 'none') return;
          playerLastBerryRef.current = pKey;
          const nextP = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, status: 'none' as const, heldItem: undefined } : pk));
          partyRef.current = nextP;
          onUpdateParty(nextP);
          pushLog(uiLang === 'en' ? `🍒 ${cur.name} ate Lum Berry e healed ${stName}!` : `🍒 ${cur.name} comeu Lum Berry e curou ${stName}!`);
        }, delay + 80);
        delay += 420;
      } else if (pKey === 'leftovers' && p.stats.hp < p.stats.maxHp) {
        schedule(() => {
          if (playerDied || enemyDied) return;
          const cur = partyRef.current[pIdx];
          if (!cur || cur.stats.hp <= 0 || cur.stats.hp >= cur.stats.maxHp) return;
          const heal = Math.max(1, Math.floor(cur.stats.maxHp / 16));
          const nextHp = Math.min(cur.stats.maxHp, cur.stats.hp + heal);
          const nextP = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, stats: { ...pk.stats, hp: nextHp } } : pk));
          partyRef.current = nextP;
          onUpdateParty(nextP);
          pushLog(uiLang === 'en' ? `🍖 ${cur.name} recovered ${heal} HP with Leftovers!` : `🍖 ${cur.name} recuperou ${heal} HP com Leftovers!`);
        }, delay + 80);
        delay += 420;
      } else if (pKey === 'blacksludge' && p.stats.hp < p.stats.maxHp && p.types.includes('Poison')) {
        schedule(() => {
          if (playerDied || enemyDied) return;
          const cur = partyRef.current[pIdx];
          if (!cur || cur.stats.hp <= 0 || cur.stats.hp >= cur.stats.maxHp) return;
          const heal = Math.max(1, Math.floor(cur.stats.maxHp / 16));
          const nextHp = Math.min(cur.stats.maxHp, cur.stats.hp + heal);
          const nextP = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, stats: { ...pk.stats, hp: nextHp } } : pk));
          partyRef.current = nextP;
          onUpdateParty(nextP);
          pushLog(uiLang === 'en' ? `🖤 ${cur.name} recovered ${heal} HP with Black Sludge!` : `🖤 ${cur.name} recuperou ${heal} HP com Black Sludge!`);
        }, delay + 80);
        delay += 420;
      } else if (pKey === 'blacksludge' && !p.types.includes('Poison')) {
        const chipAmt = Math.max(1, Math.floor(p.stats.maxHp / 8));
        schedule(() => {
          if (playerDied || enemyDied) return;
          const cur = partyRef.current[pIdx];
          if (!cur || cur.stats.hp <= 0) return;
          const nextHp = Math.max(0, cur.stats.hp - chipAmt);
          const nextP = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, stats: { ...pk.stats, hp: nextHp } } : pk));
          partyRef.current = nextP;
          onUpdateParty(nextP);
          sound.playHit();
          pushLog(uiLang === 'en' ? `🖤 ${cur.name} took ${chipAmt} damage from Black Sludge!` : `🖤 ${cur.name} sofreu ${chipAmt} de dano do Black Sludge!`);
          if (nextHp <= 0) {
            playerDied = true;
            handlePlayerFaintTransition(nextP, cur.name);
          }
        }, delay + 80);
        delay += 420;
      }
    }
    if (e && e.stats.hp > 0 && heldItemKey(e.heldItem) && roomTurnsRef.current.magic <= 0) {
      const eKey = heldItemKey(e.heldItem);
      if (eKey === 'lumberry' && e.status !== 'none') {
        const stName = e.status;
        schedule(() => {
          if (playerDied || enemyDied) return;
          const cur = enemiesRef.current[eIdx];
          if (!cur || cur.stats.hp <= 0 || cur.status === 'none') return;
          enemyLastBerryRef.current = eKey;
          const nextE = enemiesRef.current.map((en, i) => (i === eIdx ? { ...en, status: 'none' as const, heldItem: undefined } : en));
          enemiesRef.current = nextE;
          setEnemies(nextE);
          revealEnemyItem(cur.uid);
          pushLog(uiLang === 'en' ? `🍒 ${cur.name} ate Lum Berry e healed ${stName}!` : `🍒 ${cur.name} comeu Lum Berry e curou ${stName}!`);
        }, delay + 80);
        delay += 420;
      } else if (eKey === 'leftovers' && e.stats.hp < e.stats.maxHp) {
        schedule(() => {
          if (playerDied || enemyDied) return;
          const cur = enemiesRef.current[eIdx];
          if (!cur || cur.stats.hp <= 0 || cur.stats.hp >= cur.stats.maxHp) return;
          const heal = Math.max(1, Math.floor(cur.stats.maxHp / 16));
          const nextHp = Math.min(cur.stats.maxHp, cur.stats.hp + heal);
          const nextE = enemiesRef.current.map((en, i) => (i === eIdx ? { ...en, stats: { ...en.stats, hp: nextHp } } : en));
          enemiesRef.current = nextE;
          setEnemies(nextE);
          revealEnemyItem(cur.uid);
          pushLog(uiLang === 'en' ? `🍖 ${cur.name} recovered ${heal} HP with Leftovers!` : `🍖 ${cur.name} recuperou ${heal} HP com Leftovers!`);
        }, delay + 80);
        delay += 420;
      } else if (eKey === 'blacksludge' && e.stats.hp < e.stats.maxHp && e.types.includes('Poison')) {
        schedule(() => {
          if (playerDied || enemyDied) return;
          const cur = enemiesRef.current[eIdx];
          if (!cur || cur.stats.hp <= 0 || cur.stats.hp >= cur.stats.maxHp) return;
          const heal = Math.max(1, Math.floor(cur.stats.maxHp / 16));
          const nextHp = Math.min(cur.stats.maxHp, cur.stats.hp + heal);
          const nextE = enemiesRef.current.map((en, i) => (i === eIdx ? { ...en, stats: { ...en.stats, hp: nextHp } } : en));
          enemiesRef.current = nextE;
          setEnemies(nextE);
          revealEnemyItem(cur.uid);
          pushLog(uiLang === 'en' ? `🖤 ${cur.name} recovered ${heal} HP with Black Sludge!` : `🖤 ${cur.name} recuperou ${heal} HP com Black Sludge!`);
        }, delay + 80);
        delay += 420;
      } else if (eKey === 'blacksludge' && !e.types.includes('Poison')) {
        const chipAmt = Math.max(1, Math.floor(e.stats.maxHp / 8));
        schedule(() => {
          if (playerDied || enemyDied) return;
          const cur = enemiesRef.current[eIdx];
          if (!cur || cur.stats.hp <= 0) return;
          const nextHp = Math.max(0, cur.stats.hp - chipAmt);
          const nextE = enemiesRef.current.map((en, i) => (i === eIdx ? { ...en, stats: { ...en.stats, hp: nextHp } } : en));
          enemiesRef.current = nextE;
          setEnemies(nextE);
          sound.playHit();
          revealEnemyItem(cur.uid);
          pushLog(uiLang === 'en' ? `🖤 ${cur.name} took ${chipAmt} damage from Black Sludge!` : `🖤 ${cur.name} sofreu ${chipAmt} de dano do Black Sludge!`);
          if (nextHp <= 0) {
            enemyDied = true;
            handleEnemyFaintTransition(nextE, eIdx, cur.name);
          }
        }, delay + 80);
        delay += 420;
      }
    }

    // Harvest: regenera a berry consumida (50%, garantido sob sol) — espelho PvP
    if (p && p.stats.hp > 0 && /harvest/i.test(pAbility)) {
      schedule(() => {
        if (playerDied || enemyDied) return;
        const cur = partyRef.current[pIdx];
        if (!cur || cur.uid !== p.uid || cur.stats.hp <= 0 || heldItemKey(cur.heldItem) || !playerLastBerryRef.current) return;
        if (!/harvest/i.test(getEffectiveAbility(cur, isMegaRef.current))) return;
        const berryId = playerLastBerryRef.current;
        if (effWeather !== 'sun' && Math.random() >= 0.5) return;
        playerLastBerryRef.current = null;
        const nextP = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, heldItem: berryId } : pk));
        partyRef.current = nextP;
        onUpdateParty(nextP);
        pushLog(uiLang === 'en' ? `🌾 Harvest of ${cur.name} regenerated ${BERRY_MAP[berryId]?.name || berryId}!` : `🌾 Harvest de ${cur.name} regenerou ${BERRY_MAP[berryId]?.name || berryId}!`);
      }, delay + 80);
      delay += 420;
    }
    if (e && e.stats.hp > 0 && /harvest/i.test(e.ability || '')) {
      schedule(() => {
        if (playerDied || enemyDied) return;
        const cur = enemiesRef.current[eIdx];
        if (!cur || cur.uid !== e.uid || cur.stats.hp <= 0 || heldItemKey(cur.heldItem) || !enemyLastBerryRef.current) return;
        if (!/harvest/i.test(cur.ability || '')) return;
        const berryId = enemyLastBerryRef.current;
        if (effWeather !== 'sun' && Math.random() >= 0.5) return;
        enemyLastBerryRef.current = null;
        const nextE = enemiesRef.current.map((en, i) => (i === eIdx ? { ...en, heldItem: berryId } : en));
        enemiesRef.current = nextE;
        setEnemies(nextE);
        pushLog(uiLang === 'en' ? `🌾 Harvest of ${cur.name} regenerated ${BERRY_MAP[berryId]?.name || berryId}!` : `🌾 Harvest de ${cur.name} regenerou ${BERRY_MAP[berryId]?.name || berryId}!`);
      }, delay + 80);
      delay += 420;
    }

    // White Herb: restaura estágios negativos no fim do turno (consome o item)
    if (p && p.stats.hp > 0 && heldItemKey(p.heldItem) === 'whiteherb' && Object.values(playerStagesRef.current).some((v) => v < 0)) {
      schedule(() => {
        if (playerDied || enemyDied) return;
        if (!Object.values(playerStagesRef.current).some((v) => v < 0)) return;
        const zeroP = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
        playerStagesRef.current = zeroP;
        setPlayerStages(zeroP);
        const nextP = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, heldItem: undefined } : pk));
        partyRef.current = nextP;
        onUpdateParty(nextP);
        pushLog(uiLang === 'en' ? `🌿 ${p.name} used White Herb and restored its stats!` : `🌿 ${p.name} usou White Herb e restaurou os atributos!`);
      }, delay + 60);
      delay += 360;
    }
    if (e && e.stats.hp > 0 && heldItemKey(e.heldItem) === 'whiteherb' && Object.values(enemyStagesRef.current).some((v) => v < 0)) {
      schedule(() => {
        if (playerDied || enemyDied) return;
        if (!Object.values(enemyStagesRef.current).some((v) => v < 0)) return;
        const zeroE = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
        enemyStagesRef.current = zeroE;
        setEnemyStages(zeroE);
        const nextE = enemiesRef.current.map((en, i) => (i === eIdx ? { ...en, heldItem: undefined } : en));
        enemiesRef.current = nextE;
        setEnemies(nextE);
        pushLog(uiLang === 'en' ? `🌿 ${e.name} used White Herb and restored its stats!` : `🌿 ${e.name} usou White Herb e restaurou os atributos!`);
      }, delay + 60);
      delay += 360;
    }

    // Decrement weather and terrain turn counters
    schedule(() => {
      if (playerDied || enemyDied) return;
      if (pveWeatherRef.current !== 'none') {
        const nextWT = pveWeatherTurnsRef.current - 1;
        if (nextWT <= 0) {
          const ended = pveWeatherRef.current;
          setWeatherState('none', 0);
          pushLog(
            ended === 'sun'
              ? uiLang === 'en' ? '☀️ The sun returned to normal.' : '☀️ O Sol voltou ao normal.'
              : ended === 'rain'
              ? uiLang === 'en' ? '🌧️ The rain stopped.' : '🌧️ A chuva parou.'
              : uiLang === 'en' ? '🏜️ The sandstorm subsided.' : '🏜️ A tempestade de areia cessou.'
          );
        } else {
          setWeatherState(pveWeatherRef.current, nextWT);
        }
      }
      if (pveTerrainRef.current !== 'none') {
        const nextTT = pveTerrainTurnsRef.current - 1;
        if (nextTT <= 0) {
          setTerrainState('none', 0);
          pushLog(uiLang === 'en' ? '✨ The arena terrain returned to normal.' : '✨ O terreno da arena voltou ao normal.');
        } else {
          setTerrainState(pveTerrainRef.current, nextTT);
        }
      }
    }, delay + 40);

    schedule(() => {
      onComplete(!playerDied && !enemyDied);
    }, delay + 60);
  };

  const executeEnemyAttack = (onDone: (playerSurvived: boolean, delayNextMs?: number) => void, forcedMove?: Move, isDancerCopy = false) => {
    const curParty = partyRef.current;
    const pIdx = activeIdxRef.current;
    const p = curParty[pIdx];
    const livingEnemies = enemiesRef.current.filter((e) => e.stats.hp > 0);

    if (!p || p.stats.hp <= 0 || livingEnemies.length === 0) {
      onDone(true, 0);
      return;
    }

    if (enemyPursuitConsumedRef.current) {
      enemyPursuitConsumedRef.current = false;
      onDone(true, 0);
      return;
    }

    const chargedMon = enemyChargingRef.current
      ? livingEnemies.find((e) => e.uid === enemyChargingRef.current!.uid)
      : undefined;
    if (enemyChargingRef.current && !chargedMon) {
      setEnemyCharging(null);
    }

    // Canônico: em batalha 1x1 quem ataca é o Pokémon ATIVO (em campo), nunca um da bancada.
    // Só em multi (horda/dupla, todos em campo) sorteia entre os vivos em campo.
    const isMultiOnFieldBattle = battle.mode === 'horde' || Boolean(battle.isDouble);
    const activeEnemy = enemiesRef.current[enemyIdxRef.current];
    const attackingEnemy =
      chargedMon ||
      (isMultiOnFieldBattle
        ? livingEnemies[Math.floor(Math.random() * livingEnemies.length)]
        : activeEnemy && activeEnemy.stats.hp > 0
        ? activeEnemy
        : livingEnemies[0]);
    const atkIndex = enemiesRef.current.findIndex((item) => item.uid === attackingEnemy.uid);
    const isResolvingChargeTurn = Boolean(chargedMon);

    if (enemyRechargeRef.current === attackingEnemy.uid) {
      enemyRechargeRef.current = null;
      pushLog(uiLang === 'en' ? `😵 ${attackingEnemy.name} is recharging!` : `😵 ${attackingEnemy.name} está recarregando!`);
      onDone(true, 700);
      return;
    }

    if (enemyFlinchRef.current && (isResolvingChargeTurn || atkIndex === enemyIdxRef.current)) {
      enemyFlinchRef.current = false;
      if (isResolvingChargeTurn) setEnemyCharging(null);
      pushLog(uiLang === 'en' ? `${attackingEnemy.name} withdrew and could not attack!` : `${attackingEnemy.name} recuou e não conseguiu atacar!`);
      onDone(true, 620);
      return;
    }

    // Truant (espelho PvP): vadio a cada dois turnos em campo
    if (/truant/i.test(getEffectiveAbility(attackingEnemy, false)) && enemyTurnsOnFieldRef.current % 2 === 1) {
      if (isResolvingChargeTurn) setEnemyCharging(null);
      pushLog(uiLang === 'en' ? `🥱 ${attackingEnemy.name} is loafing (Truant) and did not attack!` : `🥱 ${attackingEnemy.name} está vadiando (Truant) e não atacou!`);
      onDone(true, 650);
      return;
    }

    if (attackingEnemy.status === 'sleep') {
      const earlyBirdSleep = /early bird/i.test(getEffectiveAbility(attackingEnemy, false));
      const turnsLeft = (sleepTurnsRef.current[attackingEnemy.uid] ?? 1) - (earlyBirdSleep ? 2 : 1);
      if (turnsLeft <= 0) {
        delete sleepTurnsRef.current[attackingEnemy.uid];
        const woke = enemiesRef.current.map((item) =>
          item.uid === attackingEnemy.uid ? { ...item, status: 'none' as const } : item
        );
        setEnemies(woke);
        enemiesRef.current = woke;
        pushLog(uiLang === 'en' ? `${attackingEnemy.name} woke up!` : `${attackingEnemy.name} acordou!`);
      } else {
        sleepTurnsRef.current[attackingEnemy.uid] = turnsLeft;
        if (isResolvingChargeTurn) setEnemyCharging(null);
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'opp',
          targetSide: 'opp',
          event: { kind: 'status', side: 'p2', targetSide: 'p2', statusAfter: 'sleep' },
        });
        schedule(() => setPveVfx(null), 650);
        pushLog(uiLang === 'en' ? `${attackingEnemy.name} is asleep!` : `${attackingEnemy.name} está dormindo!`);
        onDone(true, 720);
        return;
      }
    }

    let bestMove = forcedMove
      ? forcedMove
      : isResolvingChargeTurn && enemyChargingRef.current
      ? enemyChargingRef.current.move
      : pickBestEnemyMove(attackingEnemy, p);
    if (isResolvingChargeTurn) setEnemyCharging(null);
    if (!bestMove) {
      onDone(true, 0);
      return;
    }

    // Infatuation (Attract): 50% de não conseguir atacar
    if (infatuatedRef.current[attackingEnemy.uid] && Math.random() < 0.5) {
      pushLog(uiLang === 'en' ? `💘 ${attackingEnemy.name} is infatuated and could not attack!` : `💘 ${attackingEnemy.name} está apaixonado e não conseguiu atacar!`);
      onDone(true, 620);
      return;
    }
    // Custap Berry armada na ordem: consome ao disparar com prioridade
    if (enemyCustapArmedRef.current) {
      enemyCustapArmedRef.current = false;
      if (hasHeldItem(attackingEnemy.heldItem, 'custapberry')) {
        const noCustapE = enemiesRef.current.map((en) => (en.uid === attackingEnemy.uid ? { ...en, heldItem: undefined } : en));
        enemiesRef.current = noCustapE;
        setEnemies(noCustapE);
        enemyLastBerryRef.current = 'custapberry';
        pushLog(uiLang === 'en' ? `🍇 Custap Berry of ${attackingEnemy.name} activated priority!` : `🍇 Custap Berry de ${attackingEnemy.name} ativou a prioridade!`);
      }
    }
    const rageE = rampageRef.current[attackingEnemy.uid];
    let forcedIdE = '';
    if (rageE && rageE.turnsLeft > 0) {
      forcedIdE = rageE.moveId;
    } else if (hasHeldItem(attackingEnemy.heldItem, 'choiceband', 'choicespecs', 'choicescarf') && choiceLockRef.current[attackingEnemy.uid]) {
      forcedIdE = choiceLockRef.current[attackingEnemy.uid];
    }
    if (!isDancerCopy && forcedIdE && forcedIdE !== bestMove.id && ALL_MOVES[forcedIdE] && attackingEnemy.moves.some((m) => m.id === forcedIdE && m.pp > 0)) {
      bestMove = ALL_MOVES[forcedIdE];
      pushLog(uiLang === 'en' ? `${rageE && rageE.turnsLeft > 0 ? uiLang === 'en' ? `😵 ${attackingEnemy.name} is enraged` : `😵 ${attackingEnemy.name} está em fúria` : uiLang === 'en' ? `🔒 ${attackingEnemy.name} is locked by the Choice item` : `🔒 ${attackingEnemy.name} está travado pelo item Choice`} and repeats ${bestMove.name}!` : `${rageE && rageE.turnsLeft > 0 ? `😵 ${attackingEnemy.name} está em fúria` : `🔒 ${attackingEnemy.name} está travado pelo item Choice`} e repete ${bestMove.name}!`);
    }
    if (!isDancerCopy && hasHeldItem(attackingEnemy.heldItem, 'assaultvest') && bestMove.category === 'status') {
      const altE = attackingEnemy.moves.find((m) => m.pp > 0 && ALL_MOVES[m.id] && ALL_MOVES[m.id].category !== 'status');
      if (altE) bestMove = ALL_MOVES[altE.id];
    }
    // Encore/Taunt do lado inimigo
    if (!rageE && !isDancerCopy) {
      const encE = encoredRef.current[attackingEnemy.uid];
      if (encE && encE.turns > 0) {
        const encMoveE = attackingEnemy.moves.find((m) => m.id === encE.moveId && m.pp > 0);
        if (encMoveE && encMoveE.id !== bestMove.id) bestMove = encMoveE;
      }
    }
    if (!isDancerCopy && tauntEnemyRef.current > 0 && bestMove.category === 'status') {
      const altTauntE = attackingEnemy.moves.find((m) => m.pp > 0 && m.category !== 'status');
      if (altTauntE) bestMove = altTauntE;
    }
    enemyLastMoveRef.current[attackingEnemy.uid] = bestMove.id;
    if (bestMove.effect === 'rampage') {
      const r = rampageRef.current[attackingEnemy.uid];
      if (!r || r.moveId !== bestMove.id) {
        rampageRef.current[attackingEnemy.uid] = { moveId: bestMove.id, turnsLeft: 2 + Math.floor(Math.random() * 2) };
      }
      const rr = rampageRef.current[attackingEnemy.uid];
      rr.turnsLeft -= 1;
      if (rr.turnsLeft <= 0) {
        delete rampageRef.current[attackingEnemy.uid];
        rageConfuseRef.current.add(attackingEnemy.uid);
      }
    }
    if (hasHeldItem(attackingEnemy.heldItem, 'choiceband', 'choicespecs', 'choicescarf')) {
      choiceLockRef.current[attackingEnemy.uid] = bestMove.id;
    }

    if (attackingEnemy.status === 'freeze') {
      if (bestMove.type === 'Fire' || Math.random() < 0.25) {
        const thawed = enemiesRef.current.map((item) =>
          item.uid === attackingEnemy.uid ? { ...item, status: 'none' as const } : item
        );
        setEnemies(thawed);
        enemiesRef.current = thawed;
        pushLog(uiLang === 'en' ? `${attackingEnemy.name} has thawed out!` : `${attackingEnemy.name} descongelou!`);
      } else {
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'opp',
          targetSide: 'opp',
          event: { kind: 'status', side: 'p2', targetSide: 'p2', moveType: 'Ice', statusAfter: 'freeze' },
        });
        schedule(() => setPveVfx(null), 650);
        pushLog(uiLang === 'en' ? `${attackingEnemy.name} is frozen and cannot move!` : `${attackingEnemy.name} está congelado e não pode se mover!`);
        onDone(true, 720);
        return;
      }
    }

    if (confusionTurnsRef.current[attackingEnemy.uid]) {
      const confLeft = confusionTurnsRef.current[attackingEnemy.uid] - 1;
      if (confLeft <= 0) {
        delete confusionTurnsRef.current[attackingEnemy.uid];
        pushLog(uiLang === 'en' ? `${attackingEnemy.name} regained its senses!` : `${attackingEnemy.name} recuperou a sanidade!`);
      } else {
        confusionTurnsRef.current[attackingEnemy.uid] = confLeft;
        if (isResolvingChargeTurn) setEnemyCharging(null);
        if (Math.random() < CONFUSION_SELF_HIT_CHANCE) {
          const confDmg = confusionSelfHitDamage(attackingEnemy.level, attackingEnemy.stats.atk, attackingEnemy.stats.def);
          const confHpAfter = Math.max(0, attackingEnemy.stats.hp - confDmg);
          const confEnemies = enemiesRef.current.map((item) =>
            item.uid === attackingEnemy.uid ? { ...item, stats: { ...item.stats, hp: confHpAfter } } : item
          );
          enemiesRef.current = confEnemies;
          setEnemies(confEnemies);
          setPveVfx({
            id: ++pveVfxIdRef.current,
            attackerSide: 'opp',
            targetSide: 'opp',
            event: { kind: 'status', side: 'p2', targetSide: 'p2', statusAfter: attackingEnemy.status, damage: confDmg },
          });
          setEnemyHitFlash(true);
          schedule(() => setEnemyHitFlash(false), 320);
          schedule(() => setPveVfx(null), 650);
          sound.playHit();
          pushLog(uiLang === 'en' ? `😵 ${attackingEnemy.name} is confused and hurt itself! (-${confDmg} HP)` : `😵 ${attackingEnemy.name} está confuso e se machucou! (-${confDmg} HP)`);
          if (confHpAfter <= 0) {
            handleEnemyFaintTransition(confEnemies, atkIndex, attackingEnemy.name);
            onDone(false, 1200);
            return;
          }
          onDone(true, 720);
          return;
        }
        pushLog(uiLang === 'en' ? `${attackingEnemy.name} is confused, but managed to act!` : `${attackingEnemy.name} está confuso, mas conseguiu agir!`);
      }
    }

    if (attackingEnemy.status === 'paralyze' && Math.random() < 0.25) {
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'opp',
        targetSide: 'opp',
        event: { kind: 'status', side: 'p2', targetSide: 'p2', moveType: 'Electric', statusAfter: 'paralyze' },
      });
      schedule(() => setPveVfx(null), 650);
      pushLog(uiLang === 'en' ? `${attackingEnemy.name} is paralyzed and could not attack!` : `${attackingEnemy.name} está paralisado e não conseguiu atacar!`);
      onDone(true, 720);
      return;
    }

    // 2-Turn Move Check (Turn 1 charging / Weather instant / Power Herb)
    const twoTurnCfg = getTwoTurnMoveConfig(bestMove);
    let workingEnemy = enemiesRef.current.find((en) => en.uid === attackingEnemy.uid) || attackingEnemy;
    if (!isResolvingChargeTurn && twoTurnCfg) {
      if (twoTurnCfg.chargeBoost) {
        const nextSt = applyStageChange(enemyStagesRef.current, twoTurnCfg.chargeBoost);
        enemyStagesRef.current = nextSt;
        setEnemyStages(nextSt);
      }
      const effWeather = getEffectiveWeather();
      const weatherInstant = Boolean(
        (twoTurnCfg.sunInstant && effWeather === 'sun') || (twoTurnCfg.rainInstant && effWeather === 'rain')
      );
      const hasPowerHerb = hasHeldItem(workingEnemy.heldItem, 'powerherb');
      if (!weatherInstant && !hasPowerHerb) {
        const mIdx = workingEnemy.moves.findIndex((m) => m.id === bestMove.id);
        setEnemyCharging({
          uid: workingEnemy.uid,
          move: bestMove,
          moveIndex: mIdx,
          semiInvulnerable: twoTurnCfg.semiInvulnerable,
        });
        sound.playShiny();
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'opp',
          targetSide: 'opp',
          event: { kind: twoTurnCfg.chargeBoost ? 'buff' : 'status', side: 'p2', targetSide: 'p2', moveId: bestMove.id, moveName: bestMove.name, moveType: bestMove.type },
        });
        schedule(() => setPveVfx(null), 700);
        pushLog(`${workingEnemy.name} ${(uiLang === 'en' ? twoTurnCfg.chargeMsgEn : twoTurnCfg.chargeMsg)}`);
        onDone(true, 780);
        return;
      } else if (hasPowerHerb && !weatherInstant) {
        pushLog(uiLang === 'en' ? `🌿 ${workingEnemy.name} activated ${bestMove.name} in 1 turn with Power Herb!` : `🌿 ${workingEnemy.name} ativou ${bestMove.name} em 1 turno com Power Herb!`);
      } else {
        pushLog(uiLang === 'en' ? `${effWeather === 'sun' ? uiLang === 'en' ? '☀️ Intense Sun' : '☀️ O Sol Intenso' : uiLang === 'en' ? '🌧️ Intense Rain' : '🌧️ A Chuva Intensa'} allowed ${bestMove.name} instantly!` : `${effWeather === 'sun' ? '☀️ O Sol Intenso' : '🌧️ A Chuva Intensa'} permitiu ${bestMove.name} instantâneo!`);
      }
    }

    if (bestMove.recharge) enemyRechargeRef.current = attackingEnemy.uid;
    if (bestMove.effect !== 'protect' && bestMove.effect !== 'king_shield') enemyProtectCountRef.current = 0;

    // Enemy Heal / Buff / Protect / Weather / Terrain
    if (bestMove.effect === 'heal') {
      sound.playHeal();
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'opp',
        targetSide: 'opp',
        event: { kind: 'heal', side: 'p2', targetSide: 'p2', moveId: bestMove.id, moveName: bestMove.name, moveType: bestMove.type, moveCategory: 'status' },
      });
      const healAmt = Math.floor(workingEnemy.stats.maxHp * 0.5);
      schedule(() => {
        const updated = enemiesRef.current.map((en) =>
          en.uid === workingEnemy.uid
            ? { ...en, stats: { ...en.stats, hp: Math.min(en.stats.maxHp, en.stats.hp + healAmt) } }
            : en
        );
        enemiesRef.current = updated;
        setEnemies(updated);
        pushLog(uiLang === 'en' ? `${workingEnemy.name} used ${bestMove.name} e recovered ${healAmt} HP!` : `${workingEnemy.name} usou ${bestMove.name} e recuperou ${healAmt} HP!`);
      }, 280);
      schedule(() => setPveVfx(null), 700);
      onDone(true, 800);
      return;
    }

    if (bestMove.effect === 'protect' || bestMove.effect === 'king_shield') {
      const protectOdds = Math.pow(1 / 3, enemyProtectCountRef.current);
      if (Math.random() >= protectOdds) {
        enemyProtectCountRef.current = 0;
        pushLog(uiLang === 'en' ? `${workingEnemy.name} used ${bestMove.name}, but failed!` : `${workingEnemy.name} usou ${bestMove.name}, mas falhou!`);
        onDone(true, 700);
        return;
      }
      enemyProtectCountRef.current += 1;
      enemyProtectRef.current = true;
      if (bestMove.effect === 'king_shield') enemyKingsShieldRef.current = true;
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'opp',
        targetSide: 'opp',
        event: { kind: 'protect', side: 'p2', targetSide: 'p2', moveId: bestMove.id, moveName: bestMove.name, moveType: bestMove.type },
      });
      schedule(() => setPveVfx(null), 700);
      pushLog(uiLang === 'en' ? `${workingEnemy.name} activated ${bestMove.name}!` : `${workingEnemy.name} ativou ${bestMove.name}!`);
      onDone(true, 760);
      return;
    }

    if (bestMove.effect === 'weather_sun' || bestMove.effect === 'weather_rain' || bestMove.effect === 'weather_sand' || bestMove.effect === 'weather_hail') {
      const nextW: BattleWeatherKind = bestMove.effect === 'weather_sun' ? 'sun' : bestMove.effect === 'weather_rain' ? 'rain' : bestMove.effect === 'weather_hail' ? 'hail' : 'sand';
      setWeatherState(nextW, hasHeldItem(workingEnemy.heldItem, nextW === 'sun' ? 'heatrock' : nextW === 'rain' ? 'damprock' : nextW === 'hail' ? 'icyrock' : 'smoothrock') ? 8 : 5);
      syncHpForms();
      sound.playShiny();
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'opp',
        targetSide: 'opp',
        event: { kind: 'status', side: 'p2', targetSide: 'p2', moveId: bestMove.id, moveName: bestMove.name, moveType: bestMove.type },
      });
      schedule(() => setPveVfx(null), 700);
      pushLog(uiLang === 'en' ? `${workingEnemy.name} used ${bestMove.name}!` : `${workingEnemy.name} usou ${bestMove.name}!`);
      onDone(true, 760);
      return;
    }

    if (
      bestMove.effect === 'electric_terrain' ||
      bestMove.effect === 'psychic_terrain' ||
      bestMove.effect === 'grassy_terrain' ||
      bestMove.effect === 'misty_terrain'
    ) {
      const nextT: BattleTerrainKind =
        bestMove.effect === 'electric_terrain'
          ? 'electric'
          : bestMove.effect === 'psychic_terrain'
          ? 'psychic'
          : bestMove.effect === 'grassy_terrain'
          ? 'grassy'
          : 'misty';
      setTerrainState(nextT, hasHeldItem(workingEnemy.heldItem, 'terrainextender') ? 8 : 5);
      checkTerrainSeeds();
      sound.playShiny();
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'opp',
        targetSide: 'opp',
        event: { kind: 'status', side: 'p2', targetSide: 'p2', moveId: bestMove.id, moveName: bestMove.name, moveType: bestMove.type },
      });
      schedule(() => setPveVfx(null), 700);
      pushLog(uiLang === 'en' ? `${workingEnemy.name} used ${bestMove.name}!` : `${workingEnemy.name} usou ${bestMove.name}!`);
      onDone(true, 760);
      return;
    }

    // Telas, Tailwind, Substitute, Perish Song, Pain Split, Memento, Healing Wish (inimigo)
    const statusVfxE = (targetSide: 'p1' | 'p2') => {
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'opp',
        targetSide: targetSide === 'p1' ? 'me' : 'opp',
        event: { kind: 'status', side: 'p2', targetSide, moveId: bestMove.id, moveName: bestMove.name, moveType: bestMove.type, moveCategory: 'status' },
      });
      schedule(() => setPveVfx(null), 700);
    };
    if (bestMove.effect === 'aurora_veil') {
      if (getEffectiveWeather() !== 'hail') {
        pushLog(uiLang === 'en' ? `${bestMove.name} failed (no hail)!` : `${bestMove.name} falhou (sem granizo)!`);
      } else if (enemyScreensRef.current.reflect > 0 && enemyScreensRef.current.light > 0) {
        pushLog(uiLang === 'en' ? `${bestMove.name} is already active!` : `${bestMove.name} já está ativo!`);
      } else {
        const veilTurnsE = hasHeldItem(workingEnemy.heldItem, 'lightclay') ? 8 : 5;
        enemyScreensRef.current = { ...enemyScreensRef.current, reflect: veilTurnsE, light: veilTurnsE };
        pushLog(uiLang === 'en' ? `🌌 ${workingEnemy.name} raised Aurora Veil!` : `🌌 ${workingEnemy.name} ergueu Aurora Veil!`);
      }
      statusVfxE('p2');
      onDone(true, 760);
      return;
    }
    if (bestMove.effect === 'reflect' || bestMove.effect === 'light_screen' || bestMove.effect === 'safeguard' || bestMove.effect === 'mist') {
      const field = bestMove.effect === 'reflect' ? 'reflect' : bestMove.effect === 'light_screen' ? 'light' : bestMove.effect === 'safeguard' ? 'safeguard' : 'mist';
      if (enemyScreensRef.current[field] > 0) {
        pushLog(uiLang === 'en' ? `${bestMove.name} is already active!` : `${bestMove.name} já está ativo!`);
      } else {
        const turns = (field === 'reflect' || field === 'light') && hasHeldItem(workingEnemy.heldItem, 'lightclay') ? 8 : 5;
        enemyScreensRef.current = { ...enemyScreensRef.current, [field]: turns };
        pushLog(
          field === 'reflect'
            ? uiLang === 'en' ? `🛡️ ${workingEnemy.name} raised Reflect!` : `🛡️ ${workingEnemy.name} ergueu Reflect!`
            : field === 'light'
              ? uiLang === 'en' ? `🔮 ${workingEnemy.name} raised Light Screen!` : `🔮 ${workingEnemy.name} ergueu Light Screen!`
              : field === 'safeguard'
                ? uiLang === 'en' ? `🛡️ ${workingEnemy.name} raised Safeguard!` : `🛡️ ${workingEnemy.name} ergueu Safeguard!`
                : uiLang === 'en' ? `🌫️ ${workingEnemy.name} wrapped the team in Mist!` : `🌫️ ${workingEnemy.name} envolveu a equipe em Mist!`
        );
      }
      statusVfxE('p2');
      onDone(true, 760);
      return;
    }
    if (bestMove.effect === 'tailwind') {
      if (enemyTailwindRef.current > 0) pushLog(uiLang === 'en' ? `${bestMove.name} is already active!` : `${bestMove.name} já está ativo!`);
      else {
        enemyTailwindRef.current = 4;
        pushLog(uiLang === 'en' ? `🌪️ ${workingEnemy.name} raised Tailwind!` : `🌪️ ${workingEnemy.name} levantou Tailwind!`);
      }
      statusVfxE('p2');
      onDone(true, 760);
      return;
    }
    if (bestMove.effect === 'substitute') {
      const costE = Math.floor(workingEnemy.stats.maxHp / 4);
      if (enemySubHpRef.current > 0) {
        pushLog(uiLang === 'en' ? `${bestMove.name} is already active!` : `${bestMove.name} já está ativo!`);
      } else if (workingEnemy.stats.hp <= costE) {
        pushLog(uiLang === 'en' ? `${workingEnemy.name} does not have enough HP for ${bestMove.name}!` : `${workingEnemy.name} não tem HP suficiente para ${bestMove.name}!`);
      } else {
        const nextEnemiesSub = enemiesRef.current.map((en, i) => (i === atkIndex ? { ...en, stats: { ...en.stats, hp: en.stats.hp - costE } } : en));
        enemiesRef.current = nextEnemiesSub;
        setEnemies(nextEnemiesSub);
        enemySubHpRef.current = costE;
        pushLog(uiLang === 'en' ? `🎭 ${workingEnemy.name} created a Substitute!` : `🎭 ${workingEnemy.name} criou um Substitute!`);
      }
      statusVfxE('p2');
      onDone(true, 760);
      return;
    }
    if (bestMove.effect === 'perish_song') {
      perishEnemyRef.current = 3;
      if (p.stats.hp > 0) perishPlayerRef.current = 3;
      pushLog(uiLang === 'en' ? `🎵 ${workingEnemy.name} sang Perish Song! Everyone faints in 3 turns!` : `🎵 ${workingEnemy.name} cantou Perish Song! Todos desmaiam em 3 turnos!`);
      statusVfxE('p1');
      onDone(true, 760);
      return;
    }
    if (bestMove.effect === 'pain_split') {
      if (playerSubHpRef.current > 0) {
        pushLog(uiLang === 'en' ? `🎭 The Substitute of ${p.name} blocked ${bestMove.name}!` : `🎭 O Substitute de ${p.name} bloqueou ${bestMove.name}!`);
      } else {
        const avgE = Math.floor((workingEnemy.stats.hp + p.stats.hp) / 2);
        const nextEnemiesPs = enemiesRef.current.map((en, i) => (i === atkIndex ? { ...en, stats: { ...en.stats, hp: Math.min(en.stats.maxHp, avgE) } } : en));
        const nextPartyPs = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, stats: { ...pk.stats, hp: Math.min(pk.stats.maxHp, avgE) } } : pk));
        enemiesRef.current = nextEnemiesPs;
        setEnemies(nextEnemiesPs);
        partyRef.current = nextPartyPs;
        onUpdateParty(nextPartyPs);
        pushLog(uiLang === 'en' ? `💔 ${workingEnemy.name} shared its pain with ${p.name}!` : `💔 ${workingEnemy.name} dividiu a dor com ${p.name}!`);
      }
      statusVfxE('p1');
      onDone(true, 760);
      return;
    }
    if (bestMove.effect === 'memento') {
      if (playerSubHpRef.current > 0) {
        pushLog(uiLang === 'en' ? `🎭 The Substitute of ${p.name} blocked ${bestMove.name}!` : `🎭 O Substitute de ${p.name} bloqueou ${bestMove.name}!`);
        statusVfxE('p1');
        onDone(true, 760);
        return;
      }
      const nsMemE = applyStageChange(playerStagesRef.current, { atk: -2, spa: -2 });
      playerStagesRef.current = nsMemE;
      setPlayerStages(nsMemE);
      const nextEnemiesMem = enemiesRef.current.map((en, i) => (i === atkIndex ? { ...en, stats: { ...en.stats, hp: 0 } } : en));
      enemiesRef.current = nextEnemiesMem;
      setEnemies(nextEnemiesMem);
      pushLog(uiLang === 'en' ? `🖤 ${workingEnemy.name} sacrificed itself with ${bestMove.name} and fainted!` : `🖤 ${workingEnemy.name} se sacrificou com ${bestMove.name} e desmaiou!`);
      handleEnemyFaintTransition(nextEnemiesMem, atkIndex, workingEnemy.name);
      return;
    }
    if (bestMove.effect === 'healing_wish') {
      const hasBenchWishE = enemiesRef.current.some((en, i) => i !== atkIndex && en.stats.hp > 0);
      if (!hasBenchWishE) {
        pushLog(uiLang === 'en' ? `${bestMove.name} failed (no Pokémon in reserve)!` : `${bestMove.name} falhou (não há Pokémon no banco)!`);
        statusVfxE('p2');
        onDone(true, 760);
        return;
      }
      pendingWishEnemyRef.current = true;
      const nextEnemiesWish = enemiesRef.current.map((en, i) => (i === atkIndex ? { ...en, stats: { ...en.stats, hp: 0 } } : en));
      enemiesRef.current = nextEnemiesWish;
      setEnemies(nextEnemiesWish);
      pushLog(uiLang === 'en' ? `✨ ${workingEnemy.name} used ${bestMove.name} and fainted to heal the substitute!` : `✨ ${workingEnemy.name} usou ${bestMove.name} e desmaiou para curar o substituto!`);
      handleEnemyFaintTransition(nextEnemiesWish, atkIndex, workingEnemy.name);
      return;
    }
    if (bestMove.effect === 'baton_pass') {
      const hasBenchBpE = enemiesRef.current.some((en, i) => i !== atkIndex && en.stats.hp > 0);
      if (!hasBenchBpE) {
        pushLog(uiLang === 'en' ? `${bestMove.name} failed (no Pokémon in reserve)!` : `${bestMove.name} falhou (não há Pokémon no banco)!`);
        statusVfxE('p2');
        onDone(true, 760);
        return;
      }
      pendingBatonPassEnemyRef.current = { stages: { ...enemyStagesRef.current }, sub: enemySubHpRef.current, perish: perishEnemyRef.current };
      pushLog(uiLang === 'en' ? `🏃 ${workingEnemy.name} used Baton Pass!` : `🏃 ${workingEnemy.name} passou o bastão!`);
      statusVfxE('p2');
      const bpResult = enemyPivotRetarget();
      if (bpResult === 'switched' && pendingBatonPassEnemyRef.current) {
        const bpSnap = pendingBatonPassEnemyRef.current;
        pendingBatonPassEnemyRef.current = null;
        enemyStagesRef.current = { ...bpSnap.stages };
        setEnemyStages({ ...bpSnap.stages });
        enemySubHpRef.current = bpSnap.sub;
        perishEnemyRef.current = bpSnap.perish;
      } else {
        pendingBatonPassEnemyRef.current = null;
      }
      onDone(bpResult !== 'fainted', 760);
      return;
    }

    if (bestMove.effect === 'encore') {
      const lastP = playerLastMoveRef.current;
      if (!lastP || lastP === 'encore') {
        pushLog(uiLang === 'en' ? `${bestMove.name} failed!` : `${bestMove.name} falhou!`);
      } else {
        encoredRef.current[p.uid] = { moveId: lastP, turns: 3 };
        pushLog(uiLang === 'en' ? `🎶 ${p.name} was forced to repeat ${ALL_MOVES[lastP]?.name || lastP}!` : `🎶 ${p.name} foi forçado a repetir ${ALL_MOVES[lastP]?.name || lastP}!`);
      }
      statusVfxE('p1');
      onDone(true, 760);
      return;
    }
    if (bestMove.effect === 'taunt') {
      if (playerSubHpRef.current > 0) pushLog(uiLang === 'en' ? `🎭 The Substitute of ${p.name} blocked ${bestMove.name}!` : `🎭 O Substitute de ${p.name} bloqueou ${bestMove.name}!`);
      else {
        tauntPlayerRef.current = 3;
        pushLog(uiLang === 'en' ? `😤 ${workingEnemy.name} taunted ${p.name} with Taunt!` : `😤 ${workingEnemy.name} provocou ${p.name} com Taunt!`);
      }
      statusVfxE('p1');
      onDone(true, 760);
      return;
    }
    if (bestMove.effect === 'disable') {
      const lastP = playerLastMoveRef.current;
      if (!lastP || lastP === 'disable') {
        pushLog(uiLang === 'en' ? `${bestMove.name} failed!` : `${bestMove.name} falhou!`);
      } else {
        playerDisabledRef.current = { moveId: lastP, turns: 4 };
        pushLog(uiLang === 'en' ? `🚫 ${bestMove.name} disabled ${ALL_MOVES[lastP]?.name || lastP} of ${p.name} for 4 turns!` : `🚫 ${bestMove.name} desabilitou ${ALL_MOVES[lastP]?.name || lastP} de ${p.name} por 4 turnos!`);
      }
      statusVfxE('p1');
      onDone(true, 760);
      return;
    }
    if (bestMove.effect === 'attract') {
      if (playerSubHpRef.current > 0) {
        pushLog(uiLang === 'en' ? `🎭 The Substitute of ${p.name} blocked ${bestMove.name}!` : `🎭 O Substitute de ${p.name} bloqueou ${bestMove.name}!`);
      } else if (infatuatedRef.current[p.uid] || !gendersDiffer(workingEnemy, p)) {
        pushLog(uiLang === 'en' ? `${bestMove.name} failed!` : `${bestMove.name} falhou!`);
      } else {
        infatuatedRef.current[p.uid] = true;
        pushLog(uiLang === 'en' ? `💘 ${p.name} became infatuated with ${workingEnemy.name}!` : `💘 ${p.name} ficou apaixonado por ${workingEnemy.name}!`);
        if (hasHeldItem(p.heldItem, 'destinyknot')) {
          infatuatedRef.current[workingEnemy.uid] = true;
          pushLog(uiLang === 'en' ? `💘 Destiny Knot of ${p.name} maof ${workingEnemy.name} fall in love too!` : `💘 Destiny Knot de ${p.name} fez ${workingEnemy.name} se apaixonar também!`);
        }
      }
      statusVfxE('p1');
      onDone(true, 760);
      return;
    }
    if (bestMove.effect === 'trick_room' || bestMove.effect === 'wonder_room' || bestMove.effect === 'magic_room' || bestMove.effect === 'gravity') {
      const roomFieldE = bestMove.effect === 'trick_room' ? 'trick' : bestMove.effect === 'wonder_room' ? 'wonder' : bestMove.effect === 'magic_room' ? 'magic' : 'gravity';
      const roomLabelE = bestMove.effect === 'trick_room' ? 'Trick Room' : bestMove.effect === 'wonder_room' ? 'Wonder Room' : bestMove.effect === 'magic_room' ? 'Magic Room' : 'Gravity';
      if (roomTurnsRef.current[roomFieldE] > 0) {
        roomTurnsRef.current[roomFieldE] = 0;
        pushLog(uiLang === 'en' ? `🌌 ${workingEnemy.name} turned off ${roomLabelE}!` : `🌌 ${workingEnemy.name} desligou ${roomLabelE}!`);
      } else {
        roomTurnsRef.current[roomFieldE] = 5;
        pushLog(uiLang === 'en' ? `🌌 ${workingEnemy.name} activated ${roomLabelE} for 5 turns!` : `🌌 ${workingEnemy.name} ativou ${roomLabelE} por 5 turnos!`);
        if (bestMove.effect === 'trick_room') {
          if (heldItemKey(workingEnemy.heldItem) === 'roomservice') {
            const nsE2 = applyStageChange(enemyStagesRef.current, { spe: 2 });
            enemyStagesRef.current = nsE2;
            setEnemyStages(nsE2);
            const neRoomSvc2 = enemiesRef.current.map((en) => (en.uid === workingEnemy.uid ? { ...en, heldItem: undefined } : en));
            enemiesRef.current = neRoomSvc2;
            setEnemies(neRoomSvc2);
            pushLog(uiLang === 'en' ? `🛎️ Room Service of ${workingEnemy.name} raised its Speed!` : `🛎️ Room Service de ${workingEnemy.name} elevou sua Velocidade!`);
          }
          if (heldItemKey(p.heldItem) === 'roomservice') {
            const nsP2 = applyStageChange(playerStagesRef.current, { spe: 2 });
            playerStagesRef.current = nsP2;
            setPlayerStages(nsP2);
            const npRoomSvc2 = partyRef.current.map((pk) => (pk.uid === p.uid ? { ...pk, heldItem: undefined } : pk));
            partyRef.current = npRoomSvc2;
            onUpdateParty(npRoomSvc2);
            pushLog(uiLang === 'en' ? `🛎️ Room Service of ${p.name} raised its Speed!` : `🛎️ Room Service de ${p.name} elevou sua Velocidade!`);
          }
        }
      }
      statusVfxE('p1');
      onDone(true, 760);
      return;
    }
    if (bestMove.effect === 'trick') {
      const unswappableE = (it?: string) => Boolean(it && (isMegaStoneItem(it) || isZCrystalItem(it)));
      if (unswappableE(workingEnemy.heldItem) || unswappableE(p.heldItem)) {
        pushLog(uiLang === 'en' ? `${bestMove.name} failed (item cannot be switched)!` : `${bestMove.name} falhou (item não pode ser trocado)!`);
      } else {
        const tmpItemE = workingEnemy.heldItem;
        const nextEnemiesTrickE = enemiesRef.current.map((en, i) => (i === atkIndex ? { ...en, heldItem: p.heldItem } : en));
        const nextPartyTrickE = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, heldItem: tmpItemE } : pk));
        enemiesRef.current = nextEnemiesTrickE;
        setEnemies(nextEnemiesTrickE);
        partyRef.current = nextPartyTrickE;
        onUpdateParty(nextPartyTrickE);
        delete choiceLockRef.current[p.uid];
        delete choiceLockRef.current[workingEnemy.uid];
        pushLog(uiLang === 'en' ? `🎩 ${workingEnemy.name} swapped items with ${p.name}!` : `🎩 ${workingEnemy.name} trocou de item com ${p.name}!`);
      }
      statusVfxE('p1');
      onDone(true, 760);
      return;
    }
    if (bestMove.effect === 'roar' || bestMove.id === 'whirlwind') {
      const benchAliveP = partyRef.current.some((pk, i) => i !== pIdx && pk.stats.hp > 0 && !pk.isEgg);
      if (!benchAliveP) {
        pushLog(uiLang === 'en' ? `${bestMove.name} failed (${p.name} has nowhere to switch)!` : `${bestMove.name} falhou (${p.name} não tem para onde trocar)!`);
        statusVfxE('p1');
        onDone(true, 760);
        return;
      }
      pushLog(uiLang === 'en' ? `🌪️ ${workingEnemy.name} used ${bestMove.name} and forced out ${p.name}!` : `🌪️ ${workingEnemy.name} usou ${bestMove.name} e expulsou ${p.name}!`);
      setForcedSwitch(true);
      setShowSwitch(true);
      setBusy(false);
      return;
    }
    if (bestMove.effect === 'haze') {
      const zeroStH = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
      enemyStagesRef.current = zeroStH;
      setEnemyStages(zeroStH);
      playerStagesRef.current = zeroStH;
      setPlayerStages(zeroStH);
      pushLog(uiLang === 'en' ? `🌫️ ${workingEnemy.name} used ${bestMove.name}! Stats returned to normal!` : `🌫️ ${workingEnemy.name} usou ${bestMove.name}! Os atributos voltaram ao normal!`);
      statusVfxE('p1');
      onDone(true, 760);
      return;
    }
    if (bestMove.effect === 'endure') {
      enemyEndureRef.current = true;
      pushLog(uiLang === 'en' ? `🛡️ ${workingEnemy.name} prepares to endure everything this turn!` : `🛡️ ${workingEnemy.name} se prepara para aguentar tudo neste turno!`);
      statusVfxE('p2');
      onDone(true, 760);
      return;
    }

    if (
      bestMove.effect === 'stealth_rock' ||
      bestMove.effect === 'spikes' ||
      bestMove.effect === 'toxic_spikes' ||
      bestMove.effect === 'sticky_web' ||
      bestMove.effect === 'defog' ||
      bestMove.effect === 'rapid_spin' ||
      bestMove.effect === 'leech_seed'
    ) {
      if (playerProtectRef.current && !bestMove.isZMove) {
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'me',
          targetSide: 'me',
          event: { kind: 'protect', side: 'p1', targetSide: 'p1', moveType: 'Normal' },
        });
        schedule(() => setPveVfx(null), 700);
        pushLog(uiLang === 'en' ? `${p.name} blocked ${bestMove.name} with protection!` : `${p.name} bloqueou ${bestMove.name} com proteção!`);
        onDone(true, 760);
        return;
      }
      const hz = playerHazardsRef.current;
      if (bestMove.effect === 'stealth_rock') {
        if (hz.rocks) pushLog(uiLang === 'en' ? 'There are already Stealth Rocks scattered on the field!' : 'Já há Stealth Rock espalhadas pelo campo!');
        else {
          playerHazardsRef.current = { ...hz, rocks: true };
          pushLog(uiLang === 'en' ? `🪨 ${workingEnemy.name} scattered sharp rocks on its siof of the field!` : `🪨 ${workingEnemy.name} espalhou pedras afiadas pelo seu lado do campo!`);
        }
      } else if (bestMove.effect === 'spikes') {
        if (hz.spikes >= 3) pushLog(uiLang === 'en' ? 'Spikes are already at max layers!' : 'Já há o máximo de camadas de Spikes!');
        else {
          playerHazardsRef.current = { ...hz, spikes: hz.spikes + 1 };
          pushLog(uiLang === 'en' ? `⛰️ ${workingEnemy.name} scattered Spikes on its side! (layer ${hz.spikes + 1}/3)` : `⛰️ ${workingEnemy.name} espalhou Spikes no seu lado! (camada ${hz.spikes + 1}/3)`);
        }
      } else if (bestMove.effect === 'toxic_spikes') {
        if (hz.toxicSpikes >= 2) pushLog(uiLang === 'en' ? 'Toxic Spikes are already at max!' : 'Já há o máximo de Toxic Spikes!');
        else {
          playerHazardsRef.current = { ...hz, toxicSpikes: hz.toxicSpikes + 1 };
          pushLog(uiLang === 'en' ? `☠️ ${workingEnemy.name} scattered Toxic Spikes on its side! (layer ${hz.toxicSpikes + 1}/2)` : `☠️ ${workingEnemy.name} espalhou Toxic Spikes no seu lado! (camada ${hz.toxicSpikes + 1}/2)`);
        }
      } else if (bestMove.effect === 'sticky_web') {
        if (hz.web) pushLog(uiLang === 'en' ? 'A Sticky Web is already on the field!' : 'Já há uma Sticky Web no campo!');
        else {
          playerHazardsRef.current = { ...hz, web: true };
          pushLog(uiLang === 'en' ? `🕸️ ${workingEnemy.name} laid a Sticky Web on its siof of the field!` : `🕸️ ${workingEnemy.name} esticou uma Sticky Web no seu lado do campo!`);
        }
      } else if (bestMove.effect === 'defog') {
        playerHazardsRef.current = emptyHazards();
        enemyHazardsRef.current = emptyHazards();
        setTerrainState('none', 0);
        pushLog(uiLang === 'en' ? `💨 ${workingEnemy.name} used ${bestMove.name}! A strong wind blew away all hazards!` : `💨 ${workingEnemy.name} usou ${bestMove.name}! Um vento forte levou todas as armadilhas!`);
      } else if (bestMove.effect === 'leech_seed') {
        if (Math.random() * 100 > bestMove.accuracy) {
          pushLog(tr('battle.log.usedMiss', { name: workingEnemy.name, move: bestMove.name }));
        } else if ((p.types || []).includes('Grass')) {
          pushLog(uiLang === 'en' ? `Did not affect ${p.name} (Grass type is immune to Leech Seed)!` : `Não afetou ${p.name} (tipo Planta é imune a Leech Seed)!`);
        } else if (leechSeedRef.current[p.uid]) {
          pushLog(uiLang === 'en' ? `${p.name} is already seeded by Leech Seed!` : `${p.name} já está semeado por Leech Seed!`);
        } else {
          leechSeedRef.current[p.uid] = 'opp';
          pushLog(uiLang === 'en' ? `🌱 ${p.name} was seeded by Leech Seed!` : `🌱 ${p.name} foi semeado por Leech Seed!`);
        }
      } else {
        const enemyHadHazards =
          enemyHazardsRef.current.rocks ||
          enemyHazardsRef.current.spikes > 0 ||
          enemyHazardsRef.current.toxicSpikes > 0 ||
          enemyHazardsRef.current.web;
        enemyHazardsRef.current = emptyHazards();
        pushLog(
          enemyHadHazards
            ? uiLang === 'en' ? `🌀 ${workingEnemy.name} spun and removed hazards from its side!` : `🌀 ${workingEnemy.name} girou e removeu as armadilhas do seu lado!`
            : uiLang === 'en' ? `🌀 ${workingEnemy.name} used ${bestMove.name}, but there were no hazards!` : `🌀 ${workingEnemy.name} usou ${bestMove.name}, mas não havia armadilhas!`
        );
      }
      sound.playShiny();
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'opp',
        targetSide: 'opp',
        event: { kind: 'status', side: 'p2', targetSide: 'p2', moveId: bestMove.id, moveName: bestMove.name, moveType: bestMove.type },
      });
      schedule(() => setPveVfx(null), 700);
      onDone(true, 760);
      return;
    }

    if (bestMove.category === 'status' && bestMove.effect === 'pivot') {
      if (playerProtectRef.current && !bestMove.isZMove) {
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'me',
          targetSide: 'me',
          event: { kind: 'protect', side: 'p1', targetSide: 'p1', moveType: 'Normal' },
        });
        schedule(() => setPveVfx(null), 700);
        pushLog(uiLang === 'en' ? `${p.name} blocked ${bestMove.name} with protection!` : `${p.name} bloqueou ${bestMove.name} com proteção!`);
        onDone(true, 760);
        return;
      }
      if (bestMove.id === 'partingshot') {
        const nextSt = applyStageChange(playerStagesRef.current, { atk: -1, spa: -1 });
        playerStagesRef.current = nextSt;
        setPlayerStages(nextSt);
        pushLog(uiLang === 'en' ? `🎤 ${workingEnemy.name} used ${bestMove.name}! Attack and Sp. Atk of ${p.name} fell!` : `🎤 ${workingEnemy.name} usou ${bestMove.name}! Ataque e Sp. Atk de ${p.name} caíram!`);
      } else {
        pushLog(uiLang === 'en' ? `${workingEnemy.name} used ${bestMove.name}!` : `${workingEnemy.name} usou ${bestMove.name}!`);
      }
      const pivotResult = enemyPivotRetarget();
      if (pivotResult === 'fainted') {
        onDone(false, 1200);
        return;
      }
      onDone(true, 760);
      return;
    }

    if (bestMove.category === 'status' && bestMove.effect?.startsWith('buff_')) {
      const boostMap: Record<string, Partial<{ atk: number; def: number; spa: number; spd: number; spe: number }>> = {
        buff_atk: { atk: 2 },
        buff_def: { def: 1 },
        buff_spe: { spe: 2 },
        buff_dd: { atk: 1, spe: 1 },
        buff_cm: { spa: 1, spd: 1 },
        buff_nasty: { spa: 2 },
        buff_qd: { spa: 1, spd: 1, spe: 1 },
        buff_geomancy: { spa: 2, spd: 2, spe: 2 },
        buff_bulk: { atk: 1, def: 1 },
        buff_smash: { atk: 2, spa: 2, spe: 2, def: -1, spd: -1 },
      };
      const delta = boostMap[bestMove.effect] || { atk: 1 };
      const nextSt = applyStageChange(enemyStagesRef.current, delta);
      enemyStagesRef.current = nextSt;
      setEnemyStages(nextSt);
      sound.playShiny();
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'opp',
        targetSide: 'opp',
        event: { kind: 'buff', side: 'p2', targetSide: 'p2', moveId: bestMove.id, moveName: bestMove.name, moveType: bestMove.type },
      });
      schedule(() => setPveVfx(null), 700);
      pushLog(uiLang === 'en' ? `${workingEnemy.name} used ${bestMove.name}! Stats raised!` : `${workingEnemy.name} usou ${bestMove.name}! Atributos elevados!`);
      onDone(true, 760);
      return;
    }

    // Enemy status moves that inflict status (Will-O-Wisp, Hypnosis, Thunder Wave...)
    if (bestMove.category === 'status' && bestMove.effect && ['burn', 'paralyze', 'sleep', 'poison', 'toxic', 'freeze'].includes(bestMove.effect)) {
      if (playerProtectRef.current && !bestMove.isZMove) {
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'me',
          targetSide: 'me',
          event: { kind: 'protect', side: 'p1', targetSide: 'p1', moveType: 'Normal' },
        });
        schedule(() => setPveVfx(null), 700);
        pushLog(uiLang === 'en' ? `${p.name} blocked ${bestMove.name} with protection!` : `${p.name} bloqueou ${bestMove.name} com proteção!`);
        onDone(true, 780);
        return;
      }
      const pStatusInvuln =
        playerChargingRef.current && playerChargingRef.current.uid === p.uid
          ? playerChargingRef.current.semiInvulnerable
          : null;
      if (!canHitSemiInvulnerable(bestMove, pStatusInvuln, workingEnemy.ability || '', getEffectiveAbility(p, isMegaRef.current))) {
        pushLog(uiLang === 'en' ? `${workingEnemy.name} used ${bestMove.name}, but ${p.name} avoided the move (out of reach)!` : `${workingEnemy.name} usou ${bestMove.name}, mas ${p.name} evitou o golpe fora de alcance!`);
        onDone(true, 760);
        return;
      }
      if (typeof bestMove.accuracy === 'number' && Math.random() * 100 > bestMove.accuracy) {
        pushLog(uiLang === 'en' ? `${workingEnemy.name} used ${bestMove.name}, but the move failed!` : `${workingEnemy.name} usou ${bestMove.name}, mas o golpe falhou!`);
        onDone(true, 700);
        return;
      }
      const appliedStatus = bestMove.effect as StatusCondition;
      if (p.status !== 'none') {
        pushLog(uiLang === 'en' ? `${workingEnemy.name} used ${bestMove.name}, but ${p.name} already has a status condition!` : `${workingEnemy.name} usou ${bestMove.name}, mas ${p.name} já está com status alterado!`);
        onDone(true, 700);
        return;
      }
      const pStatusSp = POKEMON_SPECIES.find((s) => s.id === p.speciesId);
      const pStatusTypes = isMegaRef.current ? (megaTypesFor(p, pStatusSp?.megaTypes) ?? p.types) : p.types;
      if (isStatusImmune(appliedStatus, pStatusTypes)) {
        pushLog(uiLang === 'en' ? `${workingEnemy.name} used ${bestMove.name}, but ${p.name} is immune!` : `${workingEnemy.name} usou ${bestMove.name}, mas ${p.name} é imune!`);
        onDone(true, 700);
        return;
      }
      if (playerSubHpRef.current > 0 && !SOUND_SUB_BYPASS_PVE.has(bestMove.id)) {
        pushLog(uiLang === 'en' ? `🎭 The Substitute of ${p.name} blocked ${bestMove.name}!` : `🎭 O Substitute de ${p.name} bloqueou ${bestMove.name}!`);
        onDone(true, 700);
        return;
      }
      if (playerScreensRef.current.safeguard > 0) {
        pushLog(uiLang === 'en' ? `${p.name} is protected by Safeguard!` : `${p.name} está protegido por Safeguard!`);
        onDone(true, 700);
        return;
      }
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'opp',
        targetSide: 'me',
        event: { kind: 'status', side: 'p2', targetSide: 'p1', moveId: bestMove.id, moveName: bestMove.name, moveType: bestMove.type, moveCategory: 'status', statusAfter: appliedStatus },
      });
      schedule(() => {
        sound.playHit();
        const updatedParty = partyRef.current.map((item, i) =>
          i === pIdx ? { ...item, status: appliedStatus } : item
        );
        partyRef.current = updatedParty;
        onUpdateParty(updatedParty);
        if (appliedStatus === 'sleep') sleepTurnsRef.current[p.uid] = 1 + Math.floor(Math.random() * 3);
        if (appliedStatus === 'toxic') toxicCountersRef.current[p.uid] = 1;
        const statusMsg: Record<string, string> = {
          paralyze: tr('battle.log.statusParalyze', { name: p.name }),
          sleep: tr('battle.log.statusSleep', { name: p.name }),
          poison: tr('battle.log.statusPoison', { name: p.name }),
          toxic: tr('battle.log.statusToxic', { name: p.name }),
          burn: tr('battle.log.statusBurn', { name: p.name }),
          freeze: tr('battle.log.statusFreeze', { name: p.name }),
        };
        pushLog(uiLang === 'en' ? `${workingEnemy.name} used ${bestMove.name}! ${statusMsg[appliedStatus] || ''}` : `${workingEnemy.name} usou ${bestMove.name}! ${statusMsg[appliedStatus] || ''}`);
      }, 280);
      schedule(() => setPveVfx(null), 740);
      onDone(true, 820);
      return;
    }

    // Enemy status moves that confuse (Confuse Ray, Supersonic, Swagger...)
    if (bestMove.category === 'status' && bestMove.effect === 'confusion') {
      if (playerProtectRef.current && !bestMove.isZMove) {
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'me',
          targetSide: 'me',
          event: { kind: 'protect', side: 'p1', targetSide: 'p1', moveType: 'Normal' },
        });
        schedule(() => setPveVfx(null), 700);
        pushLog(uiLang === 'en' ? `${p.name} blocked ${bestMove.name} with protection!` : `${p.name} bloqueou ${bestMove.name} com proteção!`);
        onDone(true, 780);
        return;
      }
      const pConfInvuln =
        playerChargingRef.current && playerChargingRef.current.uid === p.uid
          ? playerChargingRef.current.semiInvulnerable
          : null;
      if (!canHitSemiInvulnerable(bestMove, pConfInvuln, workingEnemy.ability || '', getEffectiveAbility(p, isMegaRef.current))) {
        pushLog(uiLang === 'en' ? `${workingEnemy.name} used ${bestMove.name}, but ${p.name} avoided the move (out of reach)!` : `${workingEnemy.name} usou ${bestMove.name}, mas ${p.name} evitou o golpe fora de alcance!`);
        onDone(true, 760);
        return;
      }
      if (typeof bestMove.accuracy === 'number' && Math.random() * 100 > bestMove.accuracy) {
        pushLog(uiLang === 'en' ? `${workingEnemy.name} used ${bestMove.name}, but the move failed!` : `${workingEnemy.name} usou ${bestMove.name}, mas o golpe falhou!`);
        onDone(true, 700);
        return;
      }
      const confImmune = /own tempo/i.test(getEffectiveAbility(p, isMegaRef.current));
      if (confusionTurnsRef.current[p.uid] || confImmune) {
        pushLog(uiLang === 'en' ? `${workingEnemy.name} used ${bestMove.name}, but ${p.name} ${confImmune ? uiLang === 'en' ? 'cannot become confused!' : 'não pode ficar confuso!' : uiLang === 'en' ? 'is already confused!' : 'já está confuso!'}` : `${workingEnemy.name} usou ${bestMove.name}, mas ${p.name} ${confImmune ? 'não pode ficar confuso!' : 'já está confuso!'}`);
        onDone(true, 700);
        return;
      }
      if (playerScreensRef.current.safeguard > 0) {
        pushLog(uiLang === 'en' ? `${p.name} is protected by Safeguard!` : `${p.name} está protegido por Safeguard!`);
        onDone(true, 700);
        return;
      }
      if (playerSubHpRef.current > 0 && !SOUND_SUB_BYPASS_PVE.has(bestMove.id)) {
        pushLog(uiLang === 'en' ? `🎭 The Substitute of ${p.name} blocked ${bestMove.name}!` : `🎭 O Substitute de ${p.name} bloqueou ${bestMove.name}!`);
        onDone(true, 700);
        return;
      }
      if (bestMove.id === 'swagger' || bestMove.id === 'flatter') {
        const boostStat = bestMove.id === 'swagger' ? 'atk' : 'spa';
        const ns = applyStageChange(playerStagesRef.current, { [boostStat]: 2 });
        playerStagesRef.current = ns;
        setPlayerStages(ns);
        pushLog(uiLang === 'en' ? `${boostStat === 'atk' ? 'Attack' : 'Sp. Attack'} of ${p.name} rose sharply!` : `${boostStat === 'atk' ? 'Ataque' : 'Sp. Ataque'} de ${p.name} subiu muito!`);
      }
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'opp',
        targetSide: 'me',
        event: { kind: 'status', side: 'p2', targetSide: 'p1', moveId: bestMove.id, moveName: bestMove.name, moveType: bestMove.type, moveCategory: 'status' },
      });
      schedule(() => {
        sound.playHit();
        confusionTurnsRef.current[p.uid] = rollConfusionTurns(); tryCureConfusionBerry('me', p.uid);
        pushLog(uiLang === 'en' ? `${workingEnemy.name} used ${bestMove.name}! ${p.name} became confused!` : `${workingEnemy.name} usou ${bestMove.name}! ${p.name} ficou confuso!`);
      }, 280);
      schedule(() => setPveVfx(null), 740);
      onDone(true, 820);
      return;
    }

    // Enemy status moves that lower the player's stats (Growl, Leer, Tail Whip...)
    if (
      bestMove.category === 'status' &&
      bestMove.effect &&
      ['drop_atk', 'drop_def', 'drop_spa', 'drop_spd', 'drop_spe'].includes(bestMove.effect)
    ) {
      const statKey = bestMove.effect.replace('drop_', '') as 'atk' | 'def' | 'spa' | 'spd' | 'spe';
      if (playerProtectRef.current && !bestMove.isZMove) {
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'me',
          targetSide: 'me',
          event: { kind: 'protect', side: 'p1', targetSide: 'p1', moveType: 'Normal' },
        });
        schedule(() => setPveVfx(null), 700);
        pushLog(uiLang === 'en' ? `${p.name} blocked ${bestMove.name} with protection!` : `${p.name} bloqueou ${bestMove.name} com proteção!`);
        onDone(true, 780);
        return;
      }
      if (playerScreensRef.current.mist > 0) {
        pushLog(uiLang === 'en' ? `🌫️ Mist of ${p.name} blocked ${bestMove.name}!` : `🌫️ Mist de ${p.name} bloqueou ${bestMove.name}!`);
        onDone(true, 700);
        return;
      }
      if (playerSubHpRef.current > 0) {
        pushLog(uiLang === 'en' ? `🎭 The Substitute of ${p.name} blocked ${bestMove.name}!` : `🎭 O Substitute de ${p.name} bloqueou ${bestMove.name}!`);
        onDone(true, 700);
        return;
      }
      const pInvuln =
        playerChargingRef.current && playerChargingRef.current.uid === p.uid
          ? playerChargingRef.current.semiInvulnerable
          : null;
      if (!canHitSemiInvulnerable(bestMove, pInvuln, workingEnemy.ability || '', getEffectiveAbility(p, isMegaRef.current))) {
        pushLog(uiLang === 'en' ? `${workingEnemy.name} used ${bestMove.name}, but ${p.name} avoided the move (out of reach)!` : `${workingEnemy.name} usou ${bestMove.name}, mas ${p.name} evitou o golpe fora de alcance!`);
        onDone(true, 760);
        return;
      }
      if (typeof bestMove.accuracy === 'number' && Math.random() * 100 > bestMove.accuracy) {
        pushLog(uiLang === 'en' ? `${workingEnemy.name} used ${bestMove.name}, but the move failed!` : `${workingEnemy.name} usou ${bestMove.name}, mas o golpe falhou!`);
        onDone(true, 700);
        return;
      }
      const delta = getStatusDropDelta(bestMove.id);
      const statLabel: Record<string, string> = {
        atk: uiLang === 'en' ? 'Attack' : 'Ataque',
        def: uiLang === 'en' ? 'Defense' : 'Defesa',
        spa: uiLang === 'en' ? 'Sp. Attack' : 'Sp. Ataque',
        spd: uiLang === 'en' ? 'Sp. Defense' : 'Sp. Defesa',
        spe: uiLang === 'en' ? 'Speed' : 'Velocidade',
      };
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'opp',
        targetSide: 'me',
        event: { kind: 'status', side: 'p2', targetSide: 'p1', moveId: bestMove.id, moveName: bestMove.name, moveType: bestMove.type, moveCategory: 'status' },
      });
      schedule(() => {
        sound.playHit();
        const ns = applyStageChange(playerStagesRef.current, { [statKey]: delta });
        playerStagesRef.current = ns;
        setPlayerStages(ns);
        pushLog(
          uiLang === 'en' ? `${workingEnemy.name} used ${bestMove.name}! ${statLabel[statKey]} of ${p.name} ${delta <= -2 ? uiLang === 'en' ? 'fell sharply!' : 'caiu muito!' : uiLang === 'en' ? 'fell!' : 'caiu!'}` : `${workingEnemy.name} usou ${bestMove.name}! ${statLabel[statKey]} de ${p.name} ${delta <= -2 ? 'caiu muito!' : 'caiu!'}`
        );
      }, 240);
      schedule(() => setPveVfx(null), 700);
      onDone(true, 780);
      return;
    }

    const curPlayerSp = POKEMON_SPECIES.find((s) => s.id === p.speciesId);
    const defTypes = isMegaRef.current ? (megaTypesFor(p, curPlayerSp?.megaTypes) ?? p.types) : p.types;
    const defAbility = getEffectiveAbility(p, isMegaRef.current);
    const atkAbility = workingEnemy.ability || '';
    const graceMult = /serene grace/i.test(atkAbility) ? 2 : 1;

    const playerInvuln =
      playerChargingRef.current && playerChargingRef.current.uid === p.uid
        ? playerChargingRef.current.semiInvulnerable
        : null;
    if (!canHitSemiInvulnerable(bestMove, playerInvuln, atkAbility, defAbility)) {
      pushLog(uiLang === 'en' ? `${workingEnemy.name} used ${bestMove.name}, but ${p.name} avoided the move (out of reach)!` : `${workingEnemy.name} usou ${bestMove.name}, mas ${p.name} evitou o golpe fora de alcance!`);
      if (atkIndex !== -1) {
        setEnemyLungeIdx(atkIndex);
        schedule(() => setEnemyLungeIdx(null), 320);
      }
      if (bestMove.effect === 'crash') {
        const crashDmg = Math.max(1, Math.floor(workingEnemy.stats.maxHp * 0.5));
        schedule(() => {
          const nextHp = Math.max(0, workingEnemy.stats.hp - crashDmg);
          const updatedE = enemiesRef.current.map((en) =>
            en.uid === workingEnemy.uid ? { ...en, stats: { ...en.stats, hp: nextHp } } : en
          );
          enemiesRef.current = updatedE;
          setEnemies(updatedE);
          pushLog(uiLang === 'en' ? `${workingEnemy.name} crashed and took ${crashDmg} damage!` : `${workingEnemy.name} bateu com tudo e sofreu ${crashDmg} de dano!`);
          if (nextHp <= 0 && atkIndex !== -1) {
            handleEnemyFaintTransition(updatedE, atkIndex, workingEnemy.name);
            onDone(false, 1200);
          }
        }, 400);
      }
      onDone(true, 880);
      return;
    }

    // Check player Protect / King's Shield
    if ((playerProtectRef.current && twoTurnCfg?.bypassProtect) || (playerProtectRef.current && bestMove.id === 'hyperspacefury')) {
      playerProtectRef.current = false;
      playerKingsShieldRef.current = false;
      pushLog(uiLang === 'en' ? `👻 ${bestMove.name} broke through the protection of ${p.name}!` : `👻 ${bestMove.name} atravessou a proteção de ${p.name}!`);
    } else if (playerProtectRef.current) {
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'me',
        targetSide: 'me',
        event: { kind: 'protect', side: 'p1', targetSide: 'p1', moveType: 'Normal' },
      });
      schedule(() => setPveVfx(null), 700);
      pushLog(uiLang === 'en' ? `${p.name} blocked ${bestMove.name} with protection!` : `${p.name} bloqueou ${bestMove.name} com proteção!`);
      if (
        playerKingsShieldRef.current &&
        doesMoveMakeContact(bestMove, atkAbility) &&
        !protectsFromContactEffects(atkAbility, workingEnemy.heldItem)
      ) {
        const dropped = applyStageChange(enemyStagesRef.current, { atk: -2 });
        enemyStagesRef.current = dropped;
        setEnemyStages(dropped);
        pushLog(uiLang === 'en' ? `The Attack of ${workingEnemy.name} fell sharply because of King's Shield!` : `O Ataque de ${workingEnemy.name} caiu drasticamente por causa do King's Shield!`);
      }
      if (bestMove.effect === 'crash') {
        const crashDmg = Math.max(1, Math.floor(workingEnemy.stats.maxHp * 0.5));
        schedule(() => {
          const updatedE = enemiesRef.current.map((en) =>
            en.uid === workingEnemy.uid ? { ...en, stats: { ...en.stats, hp: Math.max(0, en.stats.hp - crashDmg) } } : en
          );
          enemiesRef.current = updatedE;
          setEnemies(updatedE);
          pushLog(uiLang === 'en' ? `${workingEnemy.name} crashed and took ${crashDmg} damage!` : `${workingEnemy.name} bateu com tudo e sofreu ${crashDmg} de dano!`);
        }, 360);
      }
      onDone(true, 820);
      return;
    }

    const {
      damage: rawDamage,
      eff,
      crit,
      missed,
      makesContact,
      ignoresAbility,
      sheerForceActive,
      consumedResistBerry,
      moveType: resolvedMoveType,
    } = computeDamage(
      workingEnemy,
      p,
      bestMove,
      enemyStagesRef.current,
      playerStagesRef.current,
      false,
      isMegaRef.current,
      undefined,
      defTypes,
      false,
      playerInvuln
    );

    if (missed) {
      pushLog(tr('battle.log.usedMiss', { name: attackingEnemy.name, move: bestMove.name }));
      if (atkIndex !== -1) {
        setEnemyLungeIdx(atkIndex);
        schedule(() => setEnemyLungeIdx(null), 320);
      }
      const missVfxId = ++pveVfxIdRef.current;
      setPveVfx({
        id: missVfxId,
        attackerSide: 'opp',
        targetSide: 'me',
        event: {
          kind: 'miss',
          side: 'p2',
          targetSide: 'p1',
          moveId: bestMove.id,
          moveName: bestMove.name,
          moveType: resolvedMoveType,
          moveCategory: bestMove.category,
        },
      });
      schedule(() => {
        setPveVfx((prev) => (prev?.id === missVfxId ? null : prev));
      }, 860);
      if (bestMove.effect === 'crash') {
        const crashDmg = Math.max(1, Math.floor(attackingEnemy.stats.maxHp * 0.5));
        schedule(() => {
          const nextHp = Math.max(0, attackingEnemy.stats.hp - crashDmg);
          const updatedE = enemiesRef.current.map((en) =>
            en.uid === attackingEnemy.uid ? { ...en, stats: { ...en.stats, hp: nextHp } } : en
          );
          enemiesRef.current = updatedE;
          setEnemies(updatedE);
          const crashVfxId = ++pveVfxIdRef.current;
          setPveVfx({
            id: crashVfxId,
            attackerSide: 'opp',
            targetSide: 'opp',
            event: { kind: 'status', side: 'p2', targetSide: 'p2', statusAfter: 'none', damage: crashDmg },
          });
          setEnemyHitFlash(true);
          schedule(() => setEnemyHitFlash(false), 320);
          schedule(() => setPveVfx((prev) => (prev?.id === crashVfxId ? null : prev)), 650);
          sound.playHit();
          pushLog(uiLang === 'en' ? `${attackingEnemy.name} missed with a knee strike and took ${crashDmg} damage!` : `${attackingEnemy.name} errou a joelhada e sofreu ${crashDmg} de dano!`);
          if (nextHp <= 0 && atkIndex !== -1) {
            handleEnemyFaintTransition(updatedE, atkIndex, attackingEnemy.name);
            onDone(false, 1200);
          }
        }, 480);
      }
      onDone(true, 960);
      return;
    }

    if (atkIndex !== -1) {
      setEnemyLungeIdx(atkIndex);
      schedule(() => setEnemyLungeIdx(null), 340);
    }

    // Immunity abilities on player defender (Water Absorb / Volt Absorb / Flash Fire / Sap Sipper)
    if (!ignoresAbility && bestMove.category !== 'status' && eff > 0) {
      const absorbHeal =
        (resolvedMoveType === 'Water' && /(water absorb|dry skin)/i.test(defAbility)) ||
        (resolvedMoveType === 'Electric' && /volt absorb/i.test(defAbility));
      const elecBoost =
        resolvedMoveType === 'Electric' && /(lightning rod|motor drive)/i.test(defAbility);
      const fireImmune = resolvedMoveType === 'Fire' && /flash fire/i.test(defAbility);
      const grassBoost = resolvedMoveType === 'Grass' && /sap sipper/i.test(defAbility);
      const primalNullified =
        (resolvedMoveType === 'Water' && /desolate land/i.test(defAbility)) ||
        (resolvedMoveType === 'Fire' && /primordial sea/i.test(defAbility));
      if (absorbHeal || elecBoost || fireImmune || grassBoost || primalNullified) {
        if (absorbHeal) {
          const healAmt = Math.max(1, Math.floor(p.stats.maxHp / 4));
          const nextParty = partyRef.current.map((pk, idx) =>
            idx === pIdx ? { ...pk, stats: { ...pk.stats, hp: Math.min(pk.stats.maxHp, pk.stats.hp + healAmt) } } : pk
          );
          partyRef.current = nextParty;
          onUpdateParty(nextParty);
          sound.playHeal();
          pushLog(uiLang === 'en' ? `${attackingEnemy.name} used ${bestMove.name}, but ${defAbility} of ${p.name} absorbed and recovered ${healAmt} HP!` : `${attackingEnemy.name} usou ${bestMove.name}, mas ${defAbility} de ${p.name} absorveu e recuperou ${healAmt} HP!`);
        } else if (elecBoost || grassBoost) {
          const delta = /motor drive/i.test(defAbility) ? { spe: 1 } : /lightning rod/i.test(defAbility) ? { spa: 1 } : { atk: 1 };
          const ns = applyStageChange(playerStagesRef.current, delta);
          playerStagesRef.current = ns;
          setPlayerStages(ns);
          sound.playShiny();
          pushLog(uiLang === 'en' ? `${attackingEnemy.name} used ${bestMove.name}, but ${defAbility} of ${p.name} nullified the move and raised its stats!` : `${attackingEnemy.name} usou ${bestMove.name}, mas ${defAbility} de ${p.name} anulou o golpe e elevou seus atributos!`);
        } else if (primalNullified) {
          pushLog(uiLang === 'en' ? `${attackingEnemy.name} used ${bestMove.name}, but ${defAbility} of ${p.name} nullified the move!` : `${attackingEnemy.name} usou ${bestMove.name}, mas ${defAbility} de ${p.name} anulou o golpe!`);
        } else {
          pushLog(uiLang === 'en' ? `${attackingEnemy.name} used ${bestMove.name}, but Flash Fire of ${p.name} absorbed the fire!` : `${attackingEnemy.name} usou ${bestMove.name}, mas Flash Fire de ${p.name} absorveu o fogo!`);
        }
        onDone(true, 760);
        return;
      }
    }

    setPveVfx({
      id: ++pveVfxIdRef.current,
      attackerSide: 'opp',
      targetSide: 'me',
      event: {
        kind: bestMove.category === 'status' ? 'status' : 'attack',
        side: 'p2',
        targetSide: 'p1',
        moveId: bestMove.id,
        moveName: bestMove.name,
        moveType: resolvedMoveType,
        moveCategory: bestMove.category,
      },
    });
    schedule(() => setPveVfx(null), 920);

    // Golpe multi-hit canônico (ex.: Water Shuriken 2-5 acertos): soma os acertos e quebra Sturdy/Focus Sash.
    const multiHitCount = rollMultiHitCount(bestMove, workingEnemy, false);
    // Resist berry reduction is already computed by calculateShowdownDamage; consume berry here
    let damage = multiHitCount > 1 ? Math.max(1, rawDamage * multiHitCount) : rawDamage;
    let heldConsumedNote = '';
    let rowapDmgToAttacker = 0;
    let nextHeldItem = p.heldItem;
    if (consumedResistBerry && damage > 0) {
      const heldBerry = BERRY_MAP[consumedResistBerry];
      heldConsumedNote = uiLang === 'en' ? `${p.name} ate ${heldBerry?.name || consumedResistBerry} and reduced the damage!` : `${p.name} comeu ${heldBerry?.name || consumedResistBerry} e reduziu o dano!`;
      playerLastBerryRef.current = heldItemKey(consumedResistBerry);
      nextHeldItem = undefined;
    }

    // Focus Sash / Focus Band / Sturdy check on player (canônico: multi-hit ativa no 1º acerto; os seguintes finalizam)
    let focusSashNote = '';
    const hasSturdy = !ignoresAbility && /sturdy/i.test(defAbility);
    const hasSash = hasHeldItem(nextHeldItem, 'focussash');
    const hasFocusBand = hasHeldItem(nextHeldItem, 'focusband');
    const firstHitKos = rawDamage >= p.stats.hp && p.stats.hp === p.stats.maxHp;
    const bandSavesPlayer = firstHitKos && !hasSturdy && !hasSash && hasFocusBand && multiHitCount <= 1 && Math.random() < 0.1;
    if (bandSavesPlayer) {
      damage = Math.max(0, p.stats.hp - 1);
      focusSashNote = uiLang === 'en' ? `🛡️ ${p.name} held on at 1 HP thanks to Focus Band!` : `🛡️ ${p.name} resistiu por 1 HP graças a Focus Band!`;
    } else if (firstHitKos && (hasSturdy || hasSash)) {
      if (multiHitCount <= 1) {
        damage = Math.max(0, p.stats.hp - 1);
        if (hasSash && !hasSturdy) nextHeldItem = undefined;
        focusSashNote = uiLang === 'en' ? `🛡️ ${p.name} held on at 1 HP thanks to ${hasSturdy ? 'Sturdy' : 'Focus Sash'}!` : `🛡️ ${p.name} resistiu por 1 HP graças a ${hasSturdy ? 'Sturdy' : 'Focus Sash'}!`;
      } else {
        if (hasSash && !hasSturdy) nextHeldItem = undefined;
        focusSashNote = uiLang === 'en' ? `🛡️ ${hasSturdy ? 'Sturdy' : 'Focus Sash'} of ${p.name} activated, but the following hits finished it!` : `🛡️ ${hasSturdy ? 'Sturdy' : 'Focus Sash'} de ${p.name} ativou, mas os acertos seguintes finalizaram!`;
      }
    }

    const actualDamage = Math.min(p.stats.hp, damage);
    const hasRecoil = bestMove.effect === 'recoil' && actualDamage > 0 && !/(rock head|magic guard)/i.test(atkAbility);
    const hasLifeOrbRecoil =
      !bestMove.isZMove &&
      !sheerForceActive &&
      actualDamage > 0 &&
      roomTurnsRef.current.magic <= 0 &&
      hasHeldItem(attackingEnemy.heldItem, 'lifeorb') &&
      !/magic guard/i.test(atkAbility);
    const contactProtected = protectsFromContactEffects(atkAbility, attackingEnemy.heldItem);
    const triggersContact = eff > 0 && makesContact && !contactProtected;
    const roughSkinHit = triggersContact && /rough skin|iron barbs/i.test(defAbility) && !/magic guard/i.test(atkAbility);
    const rockyHelmetHit = triggersContact && hasHeldItem(p.heldItem, 'rockyhelmet') && !/magic guard/i.test(atkAbility);
    const subAbsorbedE = playerSubHpRef.current > 0 && actualDamage > 0 && !SOUND_SUB_BYPASS_PVE.has(bestMove.id);
    if (subAbsorbedE) playerSubHpRef.current = Math.max(0, playerSubHpRef.current - actualDamage);
    if (!subAbsorbedE && actualDamage > 0) {
      if (bestMove.category === 'physical') playerDmgPhysTurnRef.current += actualDamage;
      else if (bestMove.category === 'special') playerDmgSpecTurnRef.current += actualDamage;
    }
    const balloonPopPlayer = !subAbsorbedE && actualDamage > 0 && bestMove.category !== 'status' && hasHeldItem(nextHeldItem, 'airballoon');
    const policyHitPlayer = actualDamage > 0 && eff >= 2 && hasHeldItem(nextHeldItem, 'weaknesspolicy');
    const impactDelay = 350;

    schedule(() => {
      setPlayerHitFlash(true);
      schedule(() => setPlayerHitFlash(false), 380);

      if (eff >= 2) sound.playSuperEffective();
      else sound.playHit();

      if (subAbsorbedE) {
        pushLog(playerSubHpRef.current > 0 ? uiLang === 'en' ? `🎭 The Substitute of ${p.name} absorbed the attack!` : `🎭 O Substitute de ${p.name} absorveu o ataque!` : uiLang === 'en' ? `🎭 The Substitute of ${p.name} shattered!` : `🎭 O Substitute de ${p.name} se despedaçou!`);
      }

      const updatedParty = partyRef.current.map((pk, idx) => {
        if (idx !== pIdx) return pk;
        let nextHp = subAbsorbedE ? pk.stats.hp : Math.max(0, pk.stats.hp - damage);
        if (!subAbsorbedE && playerEndureRef.current && nextHp <= 0) nextHp = 1;
        let nextStatus = pk.status;
        let updatedHeld = nextHeldItem;
        if (!subAbsorbedE && playerScreensRef.current.safeguard <= 0 && !sheerForceActive && !(!ignoresAbility && /shield dust/i.test(defAbility)) && actualDamage > 0) {
          const stChance = getSecondaryStatusChance(bestMove.id) * graceMult;
          if (bestMove.effect === 'burn' && nextStatus === 'none' && !isStatusImmune('burn', defTypes) && Math.random() < stChance) nextStatus = 'burn';
          if (bestMove.effect === 'paralyze' && nextStatus === 'none' && !isStatusImmune('paralyze', defTypes) && Math.random() < stChance) nextStatus = 'paralyze';
          if (bestMove.effect === 'poison' && nextStatus === 'none' && !isStatusImmune('poison', defTypes) && Math.random() < stChance) nextStatus = 'poison';
          if (bestMove.effect === 'freeze' && nextStatus === 'none' && !isStatusImmune('freeze', defTypes) && Math.random() < stChance) nextStatus = 'freeze';
        }
        if (resolvedMoveType === 'Fire' && nextStatus === 'freeze') nextStatus = 'none';
        if (bestMove.effect === 'confusion' && playerScreensRef.current.safeguard <= 0 && !confusionTurnsRef.current[p.uid] && !/own tempo/i.test(defAbility) && Math.random() < getConfusionChance(bestMove.id) * graceMult) {
          confusionTurnsRef.current[p.uid] = rollConfusionTurns(); tryCureConfusionBerry('me', p.uid);
          pushLog(uiLang === 'en' ? `${p.name} became confused!` : `${p.name} ficou confuso!`);
        }

        let nextMoves = pk.moves;
        if (!subAbsorbedE && nextHp > 0 && updatedHeld) {
          const bKey = heldItemKey(updatedHeld);
          const bDef = BERRY_MAP[bKey];
          const curesStatusP = Boolean(bDef) && nextStatus !== 'none' && (bDef!.cureStatus === 'all' || bDef!.cureStatus === nextStatus || (bDef!.cureStatus === 'poison' && nextStatus === 'toxic'));
          const curesConfP = Boolean(bDef) && (bDef!.cureStatus === 'all' || bDef!.cureStatus === 'confusion') && Boolean(confusionTurnsRef.current[p.uid]);
          if (bDef?.cureStatus && (curesStatusP || curesConfP)) {
            if (curesStatusP) nextStatus = 'none';
            if (curesConfP) delete confusionTurnsRef.current[p.uid];
            updatedHeld = undefined;
            playerLastBerryRef.current = bKey;
            heldConsumedNote = uiLang === 'en' ? `${pk.name} ate its ${bDef.name} and recovered!` : `${pk.name} comeu sua ${bDef.name} e se recuperou!`;
          } else if ((bKey === 'sitrusberry' || bKey === 'oranberry') && nextHp <= Math.floor(pk.stats.maxHp * 0.5)) {
            const healAmt = bKey === 'sitrusberry' ? Math.max(20, Math.floor(pk.stats.maxHp * 0.25)) : 20;
            nextHp = Math.min(pk.stats.maxHp, nextHp + healAmt);
            updatedHeld = undefined;
            playerLastBerryRef.current = bKey;
            heldConsumedNote = uiLang === 'en' ? `${pk.name} ate its ${bDef?.name || 'Berry'} and recovered +${healAmt} HP!` : `${pk.name} comeu sua ${bDef?.name || 'Berry'} e recuperou +${healAmt} HP!`;
          } else if (['figyberry', 'iappaberry', 'aguavberry', 'wikiberry', 'magoberry'].includes(bKey) && nextHp <= Math.floor(pk.stats.maxHp * (/gluttony/i.test(defAbility) ? 0.5 : 0.25))) {
            const healAmt = Math.max(1, Math.floor(pk.stats.maxHp * 0.25));
            nextHp = Math.min(pk.stats.maxHp, nextHp + healAmt);
            updatedHeld = undefined;
            playerLastBerryRef.current = bKey;
            heldConsumedNote = uiLang === 'en' ? `🍒 ${pk.name} ate its ${bDef?.name || 'Berry'} and recovered +${healAmt} HP!` : `🍒 ${pk.name} comeu sua ${bDef?.name || 'Berry'} e recuperou +${healAmt} HP!`;
          } else if (['liechiberry', 'ganlonberry', 'salacberry', 'petayaberry', 'apicotberry'].includes(bKey) && nextHp <= Math.floor(pk.stats.maxHp * 0.25)) {
            updatedHeld = undefined;
            playerLastBerryRef.current = bKey;
            const pinchStat = (bKey === 'liechiberry' ? 'atk' : bKey === 'ganlonberry' ? 'def' : bKey === 'salacberry' ? 'spe' : bKey === 'petayaberry' ? 'spa' : 'spd') as 'atk' | 'def' | 'spa' | 'spd' | 'spe';
            const nsPinch = applyStageChange(playerStagesRef.current, { [pinchStat]: 1 });
            playerStagesRef.current = nsPinch;
            setPlayerStages(nsPinch);
            heldConsumedNote = uiLang === 'en' ? `🌶️ ${pk.name} ate ${bDef?.name || 'Berry'}! ${pinchStat.toUpperCase()} rose (+1)!` : `🌶️ ${pk.name} comeu ${bDef?.name || 'Berry'}! ${pinchStat.toUpperCase()} subiu (+1)!`;
          } else if (bKey === 'keeberry' && bestMove.category === 'physical') {
            updatedHeld = undefined;
            playerLastBerryRef.current = bKey;
            const nsKee = applyStageChange(playerStagesRef.current, { def: 1, spd: 1 });
            playerStagesRef.current = nsKee;
            setPlayerStages(nsKee);
            heldConsumedNote = uiLang === 'en' ? `🍒 ${pk.name} ate Kee Berry! Defense and Sp. Defense rose (+1)!` : `🍒 ${pk.name} comeu Kee Berry! Defesa e Sp. Defesa subiram (+1)!`;
          } else if (bKey === 'marangaberry' && bestMove.category === 'special') {
            updatedHeld = undefined;
            playerLastBerryRef.current = bKey;
            const nsMar = applyStageChange(playerStagesRef.current, { def: 1, spd: 1 });
            playerStagesRef.current = nsMar;
            setPlayerStages(nsMar);
            heldConsumedNote = uiLang === 'en' ? `🍓 ${pk.name} ate Maranga Berry! Defense and Sp. Defense rose (+1)!` : `🍓 ${pk.name} comeu Maranga Berry! Defesa e Sp. Defesa subiram (+1)!`;
          } else if (bKey === 'rowapberry' && bestMove.category === 'special') {
            updatedHeld = undefined;
            playerLastBerryRef.current = bKey;
            rowapDmgToAttacker = Math.max(1, Math.floor(pk.stats.maxHp / 8));
            heldConsumedNote = uiLang === 'en' ? `🍇 ${pk.name} ate Rowap Berry!` : `🍇 ${pk.name} comeu Rowap Berry!`;
          } else if (bKey === 'absorbbulb' && resolvedMoveType === 'Water') {
            updatedHeld = undefined;
            const nsBulb = applyStageChange(playerStagesRef.current, { spa: 1 });
            playerStagesRef.current = nsBulb;
            setPlayerStages(nsBulb);
            heldConsumedNote = uiLang === 'en' ? `💡 Absorb Bulb of ${pk.name} raised Sp. Atk (+1)!` : `💡 Absorb Bulb de ${pk.name} elevou o Sp. Atk (+1)!`;
          } else if (bKey === 'luminousmoss' && resolvedMoveType === 'Bug') {
            updatedHeld = undefined;
            const nsMoss = applyStageChange(playerStagesRef.current, { spd: 1 });
            playerStagesRef.current = nsMoss;
            setPlayerStages(nsMoss);
            heldConsumedNote = uiLang === 'en' ? `✨ Luminous Moss of ${pk.name} raised Sp. Defense (+1)!` : `✨ Luminous Moss de ${pk.name} elevou a Sp. Defesa (+1)!`;
          } else if (bKey === 'starfberry' && nextHp <= Math.floor(pk.stats.maxHp * 0.25)) {
            updatedHeld = undefined;
            playerLastBerryRef.current = bKey;
            const starStats = ['atk', 'def', 'spa', 'spd', 'spe'] as const;
            const pick = starStats[Math.floor(Math.random() * starStats.length)];
            const nsStar = applyStageChange(playerStagesRef.current, { [pick]: 2 });
            playerStagesRef.current = nsStar;
            setPlayerStages(nsStar);
            heldConsumedNote = uiLang === 'en' ? `⭐ ${pk.name} ate Starf Berry! ${pick.toUpperCase()} rose sharply (+2)!` : `⭐ ${pk.name} comeu Starf Berry! ${pick.toUpperCase()} subiu muito (+2)!`;
          } else if (bKey === 'leppaberry' && pk.moves.some((m) => m.pp <= 0)) {
            updatedHeld = undefined;
            playerLastBerryRef.current = bKey;
            nextMoves = pk.moves.map((m) => (m.pp <= 0 ? { ...m, pp: Math.min(m.maxPp, m.pp + 10) } : m));
            heldConsumedNote = uiLang === 'en' ? `🍒 ${pk.name} ate Leppa Berry and restored PP!` : `🍒 ${pk.name} comeu Leppa Berry e restaurou PP!`;
          } else if (bKey === 'enigmaberry' && eff >= 2) {
            const healAmt = Math.max(1, Math.floor(pk.stats.maxHp * 0.25));
            nextHp = Math.min(pk.stats.maxHp, nextHp + healAmt);
            updatedHeld = undefined;
            playerLastBerryRef.current = bKey;
            heldConsumedNote = uiLang === 'en' ? `🍒 ${pk.name} ate Enigma Berry and recovered +${healAmt} HP!` : `🍒 ${pk.name} comeu Enigma Berry e recuperou +${healAmt} HP!`;
          }
          if (balloonPopPlayer) {
            updatedHeld = undefined;
            heldConsumedNote = uiLang === 'en' ? `🎈 O Air Balloon of ${pk.name} popped!` : `🎈 O Air Balloon de ${pk.name} estourou!`;
          }
        }
        return { ...pk, stats: { ...pk.stats, hp: nextHp }, status: nextStatus, heldItem: updatedHeld, moves: nextMoves };
      });

      partyRef.current = updatedParty;
      onUpdateParty(updatedParty);

      if (!subAbsorbedE && policyHitPlayer && updatedParty[pIdx].stats.hp > 0) {
        const nsPol = applyStageChange(playerStagesRef.current, { atk: 2, spa: 2 });
        playerStagesRef.current = nsPol;
        setPlayerStages(nsPol);
        const noPolicy = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, heldItem: undefined } : pk));
        partyRef.current = noPolicy;
        onUpdateParty(noPolicy);
        pushLog(uiLang === 'en' ? `📜 ${updatedParty[pIdx].name} activated Weakness Policy! Attack and Sp. Atk rose sharply (+2)!` : `📜 ${updatedParty[pIdx].name} ativou a Weakness Policy! Ataque e Sp. Atk subiram muito (+2)!`);
      }

      // Rowap Berry: devolve 1/8 do HP do defensor ao atacante (pode desmaiá-lo)
      if (rowapDmgToAttacker > 0) {
        const nextEnemiesRowap = enemiesRef.current.map((en) => (en.uid === attackingEnemy.uid ? { ...en, stats: { ...en.stats, hp: Math.max(0, en.stats.hp - rowapDmgToAttacker) } } : en));
        enemiesRef.current = nextEnemiesRowap;
        setEnemies(nextEnemiesRowap);
        pushLog(uiLang === 'en' ? `🍇 Rowap Berry of ${p.name} hurt ${attackingEnemy.name} (-${rowapDmgToAttacker} HP)!` : `🍇 Rowap Berry de ${p.name} feriu ${attackingEnemy.name} (-${rowapDmgToAttacker} HP)!`);
        const rowapTarget = nextEnemiesRowap.find((en) => en.uid === attackingEnemy.uid);
        if (rowapTarget && rowapTarget.stats.hp <= 0 && atkIndex !== -1) {
          handleEnemyFaintTransition(nextEnemiesRowap, atkIndex, attackingEnemy.name);
          onDone(false, 1200);
          return;
        }
      }

      const kingsFlinchP = !subAbsorbedE && !sheerForceActive && !/inner focus/i.test(defAbility) && updatedParty[pIdx].stats.hp > 0 && actualDamage > 0 && roomTurnsRef.current.magic <= 0 && hasHeldItem(attackingEnemy.heldItem, 'kingsrock', 'razorfang') && Math.random() < 0.1 * graceMult;
      if (kingsFlinchP || (!subAbsorbedE && bestMove.effect === 'flinch' && !sheerForceActive && !/inner focus/i.test(defAbility) && updatedParty[pIdx].stats.hp > 0 && Math.random() < getFlinchChance(bestMove.id) * graceMult)) {
        playerFlinchRef.current = true;
      }
      const _bfid = (bestMove.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if ((_bfid === 'firefang' || _bfid === 'icefang' || _bfid === 'thunderfang') && !sheerForceActive && !/inner focus/i.test(defAbility) && updatedParty[pIdx].stats.hp > 0 && Math.random() < 0.1 * graceMult) {
        playerFlinchRef.current = true;
      }

      // Secondary stat drops / stat-up chance (enemy attacker → player target)
      if (!subAbsorbedE && !sheerForceActive && !(!ignoresAbility && /shield dust/i.test(defAbility)) && actualDamage > 0 && updatedParty[pIdx].stats.hp > 0) {
        const statLabel: Record<string, string> = {
          atk: uiLang === 'en' ? 'Attack' : 'Ataque',
          def: uiLang === 'en' ? 'Defense' : 'Defesa',
          spa: uiLang === 'en' ? 'Sp. Attack' : 'Sp. Ataque',
          spd: uiLang === 'en' ? 'Sp. Defense' : 'Sp. Defesa',
          spe: uiLang === 'en' ? 'Speed' : 'Velocidade',
        };
        if (
          bestMove.effect &&
          playerScreensRef.current.mist <= 0 &&
          ['drop_atk', 'drop_def', 'drop_spa', 'drop_spd', 'drop_spe'].includes(bestMove.effect) &&
          Math.random() < getSecondaryDropChance(bestMove.id, bestMove.effect) * graceMult
        ) {
          const statKey = bestMove.effect.replace('drop_', '') as 'atk' | 'def' | 'spa' | 'spd' | 'spe';
          const ns = applyStageChange(playerStagesRef.current, { [statKey]: -1 });
          playerStagesRef.current = ns;
          setPlayerStages(ns);
          pushLog(uiLang === 'en' ? `${statLabel[statKey]} of ${p.name} fell from ${bestMove.name}!` : `${statLabel[statKey]} de ${p.name} caiu por ${bestMove.name}!`);
        }
        if (bestMove.effect === 'buff_atk_chance' && Math.random() < getAtkBuffChance(bestMove.id) * graceMult) {
          const ns = applyStageChange(playerStagesRef.current, { atk: 1 });
          playerStagesRef.current = ns;
          setPlayerStages(ns);
        }
      }
      // Self stat drops on the attacker (Close Combat, Superpower...)
      if (actualDamage > 0) {
        if (bestMove.effect === 'drop_self_spa') {
          const ns = applyStageChange(enemyStagesRef.current, { spa: -2 });
          enemyStagesRef.current = ns;
          setEnemyStages(ns);
        }
        if (bestMove.effect === 'drop_self_atk') {
          const ns = applyStageChange(enemyStagesRef.current, { atk: -1, def: -1 });
          enemyStagesRef.current = ns;
          setEnemyStages(ns);
        }
        if (bestMove.effect === 'drop_self_def_spd') {
          const ns = applyStageChange(enemyStagesRef.current, { def: -1, spd: -1 });
          enemyStagesRef.current = ns;
          setEnemyStages(ns);
        }
        if (bestMove.effect === 'drop_self_def_spd_spe') {
          const ns = applyStageChange(enemyStagesRef.current, { def: -1, spd: -1, spe: -1 });
          enemyStagesRef.current = ns;
          setEnemyStages(ns);
        }
        if (bestMove.effect === 'drop_self_spe') {
          const ns = applyStageChange(enemyStagesRef.current, { spe: -1 });
          enemyStagesRef.current = ns;
          setEnemyStages(ns);
        }
      }

      if (bestMove.effect === 'drain' && actualDamage > 0) {
        const rootMultE = heldItemKey(attackingEnemy.heldItem) === 'bigroot' ? 1.3 : 1;
        const healAmt = Math.max(1, Math.floor(actualDamage * (bestMove.id === 'oblivionwing' ? 0.75 : 0.5) * rootMultE));
        const drainedE = enemiesRef.current.map((en) =>
          en.uid === attackingEnemy.uid ? { ...en, stats: { ...en.stats, hp: Math.min(en.stats.maxHp, en.stats.hp + healAmt) } } : en
        );
        enemiesRef.current = drainedE;
        setEnemies(drainedE);
      }
      if (bestMove.category !== 'status' && actualDamage > 0 && heldItemKey(attackingEnemy.heldItem) === 'shellbell') {
        const sbHealE = Math.max(1, Math.floor(actualDamage / 8));
        const sbE = enemiesRef.current.map((en) =>
          en.uid === attackingEnemy.uid ? { ...en, stats: { ...en.stats, hp: Math.min(en.stats.maxHp, en.stats.hp + sbHealE) } } : en
        );
        enemiesRef.current = sbE;
        setEnemies(sbE);
        pushLog(uiLang === 'en' ? `🔔 ${attackingEnemy.name} recovered ${sbHealE} HP with Shell Bell!` : `🔔 ${attackingEnemy.name} recuperou ${sbHealE} HP com Shell Bell!`);
      }

      const effNote = eff >= 2 ? tr('battle.log.effSuper') : eff > 0 && eff < 1 ? tr('battle.log.effResist') : eff === 0 ? tr('battle.log.effNone') : '';
      pushLog(`${tr('battle.log.dealtDamage', { name: attackingEnemy.name, move: bestMove.name, dmg: actualDamage })}${crit ? tr('battle.log.crit') : ''}${effNote}${multiHitCount > 1 ? tr('battle.log.multiHit', { n: multiHitCount }) : ''}`);
      if (focusSashNote) pushLog(focusSashNote);
      if (heldConsumedNote) {
        sound.playHeal();
        pushLog(`🍒 ${heldConsumedNote}`);
      }

      // Apply contact ability / Rocky Helmet damage & secondary contact statuses on attackingEnemy
      if (triggersContact && eff > 0) {
        let eHp = enemiesRef.current.find((en) => en.uid === attackingEnemy.uid)?.stats.hp ?? 0;
        let eSt = attackingEnemy.status;
        if (eHp > 0 && roughSkinHit) {
          const chip = Math.max(1, Math.floor(attackingEnemy.stats.maxHp / 8));
          eHp = Math.max(0, eHp - chip);
          pushLog(uiLang === 'en' ? `${attackingEnemy.name} took ${chip} damage from ${defAbility}!` : `${attackingEnemy.name} sofreu ${chip} de dano por ${defAbility}!`);
        }
        if (eHp > 0 && rockyHelmetHit) {
          const chip = Math.max(1, Math.floor(attackingEnemy.stats.maxHp / 6));
          eHp = Math.max(0, eHp - chip);
          pushLog(uiLang === 'en' ? `${attackingEnemy.name} took ${chip} damage from Rocky Helmet!` : `${attackingEnemy.name} sofreu ${chip} de dano pelo Rocky Helmet!`);
        }
        if (eHp > 0 && eSt === 'none') {
          if (/static/i.test(defAbility) && !isStatusImmune('paralyze', attackingEnemy.types) && Math.random() < 0.3) {
            eSt = 'paralyze';
            pushLog(uiLang === 'en' ? `⚡ Static of ${p.name} paralyzed ${attackingEnemy.name}!` : `⚡ Static de ${p.name} paralisou ${attackingEnemy.name}!`);
          } else if (/flame body/i.test(defAbility) && !isStatusImmune('burn', attackingEnemy.types) && Math.random() < 0.3) {
            eSt = 'burn';
            pushLog(uiLang === 'en' ? `🔥 Flame Body of ${p.name} burned ${attackingEnemy.name}!` : `🔥 Flame Body de ${p.name} queimou ${attackingEnemy.name}!`);
          } else if (/effect spore/i.test(defAbility) && !attackingEnemy.types.includes('Grass') && !/overcoat/i.test(atkAbility) && Math.random() < 0.3) {
            const roll = Math.random();
            const chosen: StatusCondition = roll < 0.34 ? 'sleep' : roll < 0.67 ? 'paralyze' : 'poison';
            if (!isStatusImmune(chosen, attackingEnemy.types)) {
              eSt = chosen;
              if (chosen === 'sleep') sleepTurnsRef.current[attackingEnemy.uid] = 1 + Math.floor(Math.random() * 3);
              pushLog(uiLang === 'en' ? `🍄 Effect Spore applied ${chosen} on ${attackingEnemy.name}!` : `🍄 Effect Spore aplicou ${chosen} em ${attackingEnemy.name}!`);
            }
          } else if (/poison point/i.test(defAbility) && !isStatusImmune('poison', attackingEnemy.types) && Math.random() < 0.3) {
            eSt = 'poison';
            pushLog(uiLang === 'en' ? `☠️ Poison Point of ${p.name} poisoned ${attackingEnemy.name}!` : `☠️ Poison Point de ${p.name} envenenou ${attackingEnemy.name}!`);
          }
        }
        if (eHp > 0 && /gooey/i.test(defAbility)) {
          const ns = applyStageChange(enemyStagesRef.current, { spe: -1 });
          enemyStagesRef.current = ns;
          setEnemyStages(ns);
          pushLog(uiLang === 'en' ? `💧 Gooey lowered the Speed of ${attackingEnemy.name}!` : `💧 Gooey reduziu a Velocidade de ${attackingEnemy.name}!`);
        }
        if (eHp > 0 && /cursed body/i.test(defAbility) && Math.random() < 0.3) {
          enemyDisabledRef.current = { moveId: bestMove.id, turns: 4 };
          pushLog(uiLang === 'en' ? `👻 Cursed Body of ${p.name} disabled ${bestMove.name} of ${attackingEnemy.name} for 4 turns!` : `👻 Cursed Body de ${p.name} desabilitou ${bestMove.name} de ${attackingEnemy.name} por 4 turnos!`);
        }
        if (/perish body/i.test(defAbility)) {
          if (perishPlayerRef.current === 0) perishPlayerRef.current = 3;
          if (perishEnemyRef.current === 0) perishEnemyRef.current = 3;
          pushLog(uiLang === 'en' ? `🎵 Perish Body cursed ${attackingEnemy.name} e ${p.name} (3 turns)!` : `🎵 Perish Body amaldiçoou ${attackingEnemy.name} e ${p.name} (3 turnos)!`);
        }
        const contactUpdatedE = enemiesRef.current.map((en) =>
          en.uid === attackingEnemy.uid ? { ...en, stats: { ...en.stats, hp: eHp }, status: eSt } : en
        );
        enemiesRef.current = contactUpdatedE;
        setEnemies(contactUpdatedE);
      }

      // Aprisionamento parcial do jogador (espelho PvP)
      if (
        (bestMove.effect === 'trap' || TRAP_MOVE_IDS_PVE.has(bestMove.id)) &&
        updatedParty[pIdx].stats.hp > 0 &&
        playerSubHpRef.current <= 0
      ) {
        const trapTurnsE = bestMove.id === 'thousandwaves' ? 3 : heldItemKey(attackingEnemy.heldItem) === 'gripclaw' ? 5 : 4 + Math.floor(Math.random() * 2);
        playerTrapRef.current = { turns: trapTurnsE, sourceItem: attackingEnemy.heldItem };
        pushLog(uiLang === 'en' ? `🌀 ${p.name} became trapped for ${trapTurnsE} turns!` : `🌀 ${p.name} ficou preso por ${trapTurnsE} turnos!`);
      }

      // Emergency Exit / Wimp Out do jogador (espelho PvP): abre troca forçada e encerra a ação do inimigo
      if (
        updatedParty[pIdx].stats.hp > 0 &&
        updatedParty[pIdx].stats.hp + actualDamage > p.stats.maxHp / 2 &&
        updatedParty[pIdx].stats.hp <= p.stats.maxHp / 2 &&
        /emergency exit|wimp out/i.test(defAbility) &&
        partyRef.current.some((pk, i) => i !== pIdx && pk.stats.hp > 0 && !pk.isEgg)
      ) {
        pushLog(uiLang === 'en' ? `🚨 ${defAbility} of ${p.name} forced a switch!` : `🚨 ${defAbility} de ${p.name} forçou a troca!`);
        setForcedSwitch(true);
        setShowSwitch(true);
        setBusy(false);
        onDone(false, 900);
        return;
      }

      // Battle Bond do inimigo (espelho PvP): Ash-Greninja ao derrubar o jogador
      if (attackingEnemy.speciesId === 658 && /battle bond/i.test(atkAbility) && attackingEnemy.formId !== 10117 && updatedParty[pIdx].stats.hp <= 0 && actualDamage > 0) {
        const sp658E = POKEMON_SPECIES.find((s) => s.id === 658);
        if (sp658E) {
          const boostedE = calculateStats(sp658E, attackingEnemy.level, attackingEnemy.ivs, attackingEnemy.evs, attackingEnemy.nature, { atk: 50, spa: 50, spe: 10 });
          const lostHpBBE = Math.max(0, attackingEnemy.stats.maxHp - attackingEnemy.stats.hp);
          const curE = enemiesRef.current.find((en) => en.uid === attackingEnemy.uid);
          if (curE) {
            const transformedBBE = { ...curE, formId: 10117, battleBondActive: true, stats: { ...boostedE, hp: Math.max(1, boostedE.maxHp - lostHpBBE) } } as PokemonInstance;
            const neBB = enemiesRef.current.map((en) => (en.uid === attackingEnemy.uid ? transformedBBE : en));
            enemiesRef.current = neBB;
            setEnemies(neBB);
            pushLog(uiLang === 'en' ? `💧🔥 Battle Bond activated! ${attackingEnemy.name} synced and became Ash-Greninja!` : `💧🔥 Battle Bond ativado! ${attackingEnemy.name} sincronizou e virou Ash-Greninja!`);
          }
        }
      }

      // Eject Button / Red Card do defensor jogador (espelho PvP)
      if (!subAbsorbedE && updatedParty[pIdx].stats.hp > 0 && actualDamage > 0 && roomTurnsRef.current.magic <= 0) {
        if (hasHeldItem(updatedParty[pIdx].heldItem, 'ejectbutton') && partyRef.current.some((pk, i) => i !== pIdx && pk.stats.hp > 0 && !pk.isEgg)) {
          const noEjectP = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, heldItem: undefined } : pk));
          partyRef.current = noEjectP;
          onUpdateParty(noEjectP);
          pushLog(uiLang === 'en' ? `🔘 Eject Button of ${p.name} forced a switch!` : `🔘 Eject Button de ${p.name} forçou a troca!`);
          setForcedSwitch(true);
          setShowSwitch(true);
          setBusy(false);
          onDone(false, 900);
          return;
        }
        if (hasHeldItem(updatedParty[pIdx].heldItem, 'redcard') && enemiesRef.current.some((en, i) => i !== atkIndex && en.stats.hp > 0)) {
          const noRedP = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, heldItem: undefined } : pk));
          partyRef.current = noRedP;
          onUpdateParty(noRedP);
          pushLog(uiLang === 'en' ? `🟥 Red Card of ${p.name} forced out ${attackingEnemy.name}!` : `🟥 Red Card de ${p.name} expulsou ${attackingEnemy.name}!`);
          const piv = enemyPivotRetarget();
          if (piv === 'fainted') { onDone(false, 1200); return; }
        }
      }

      if (updatedParty[pIdx].stats.hp <= 0) {
        handlePlayerFaintTransition(updatedParty, p.name);
        onDone(false, 1200);
        return;
      }

      const curEnemyAfterContact = enemiesRef.current.find((en) => en.uid === attackingEnemy.uid);
      if (curEnemyAfterContact && curEnemyAfterContact.stats.hp <= 0 && atkIndex !== -1) {
        handleEnemyFaintTransition(enemiesRef.current, atkIndex, attackingEnemy.name);
        onDone(false, 1200);
        return;
      }

      if (hasRecoil || hasLifeOrbRecoil) {
        schedule(() => {
          const curE = enemiesRef.current.find((en) => en.uid === attackingEnemy.uid);
          if (!curE || curE.stats.hp <= 0) return;
          const recoilDmg = hasRecoil ? Math.max(1, Math.floor(actualDamage * 0.33)) : 0;
          const orbDmg = hasLifeOrbRecoil ? Math.max(1, Math.floor(curE.stats.maxHp / 10)) : 0;
          const totalSelf = recoilDmg + orbDmg;
          const nextEHp = Math.max(0, curE.stats.hp - totalSelf);
          const nextEnemies = enemiesRef.current.map((en) =>
            en.uid === attackingEnemy.uid ? { ...en, stats: { ...en.stats, hp: nextEHp } } : en
          );
          enemiesRef.current = nextEnemies;
          setEnemies(nextEnemies);
          setPveVfx({
            id: ++pveVfxIdRef.current,
            attackerSide: 'opp',
            targetSide: 'opp',
            event: { kind: 'status', side: 'p2', targetSide: 'p2', statusAfter: 'none', damage: totalSelf },
          });
          setEnemyHitFlash(true);
          schedule(() => setEnemyHitFlash(false), 320);
          schedule(() => setPveVfx(null), 650);
          sound.playHit();
          if (recoilDmg > 0) pushLog(uiLang === 'en' ? `${attackingEnemy.name} took ${recoilDmg} recoil damage!` : `${attackingEnemy.name} sofreu ${recoilDmg} de dano de recuo!`);
          if (orbDmg > 0) pushLog(uiLang === 'en' ? `${attackingEnemy.name} lost ${orbDmg} HP from Life Orb!` : `${attackingEnemy.name} perdeu ${orbDmg} HP pelo Life Orb!`);
          if (nextEHp <= 0 && atkIndex !== -1) {
            handleEnemyFaintTransition(nextEnemies, atkIndex, attackingEnemy.name);
            onDone(false, 1200);
          }
        }, 430);
      }

      // Golpes suicidas (Final Gambit/Explosion) desmaiam o usuário no PvE
      const selfKoE = bestMove.id === 'finalgambit' || bestMove.id === 'explosion' || bestMove.id === 'selfdestruct' || bestMove.id === 'mistyexplosion';
      if (selfKoE && atkIndex !== -1) {
        const nextEko = enemiesRef.current.map((en) => (en.uid === attackingEnemy.uid ? { ...en, stats: { ...en.stats, hp: 0 } } : en));
        enemiesRef.current = nextEko;
        setEnemies(nextEko);
        pushLog(uiLang === 'en' ? `💥 ${attackingEnemy.name} sacrificed itself with ${bestMove.name} and fainted!` : `💥 ${attackingEnemy.name} se sacrificou com ${bestMove.name} e desmaiou!`);
        handleEnemyFaintTransition(nextEko, atkIndex, attackingEnemy.name);
        onDone(false, 1200);
        return;
      }
    }, impactDelay);

    // Notify turn orchestrator cleanly when player survival is settled
    const totalWait = (hasRecoil || hasLifeOrbRecoil) ? 1340 : 1080;
    schedule(() => {
      const aliveAfter = (partyRef.current[pIdx]?.stats.hp || 0) > 0 && enemiesRef.current.some((en) => en.stats.hp > 0);
      const attackerAlive = (enemiesRef.current.find((en) => en.uid === attackingEnemy.uid)?.stats.hp || 0) > 0;
      if (aliveAfter && attackerAlive && bestMove.effect === 'pivot') {
        const pivotResult = enemyPivotRetarget();
        if (pivotResult === 'fainted') {
          onDone(false, 1200);
          return;
        }
        onDone(true, 0);
        return;
      }
      if (aliveAfter) onDone(true, 0);
    }, totalWait);
  };

  const executePlayerAttack = (
    move: Move,
    onDone: (enemySurvived: boolean, delayNextMs?: number) => void,
    baseMoveId?: string,
    opts?: { dancerCopy?: boolean }
  ) => {
    const curParty = partyRef.current;
    const pIdx = activeIdxRef.current;
    let p = curParty[pIdx];
    const eIdx = enemyIdxRef.current;
    const e = enemiesRef.current[eIdx];

    if (!p || p.stats.hp <= 0 || !e || e.stats.hp <= 0) {
      setPlayerCharging(null);
      onDone(true, 0);
      return;
    }

    if (!opts?.dancerCopy && hasHeldItem(p.heldItem, 'assaultvest') && move.category === 'status') {
      pushLog(uiLang === 'en' ? `Assault Vest prevents ${p.name} from using Status moves!` : `Assault Vest impede ${p.name} de usar golpes de Status!`);
      onDone(true, 620);
      return;
    }

    // Infatuation (Attract): 50% de não conseguir atacar
    if (infatuatedRef.current[p.uid] && Math.random() < 0.5) {
      pushLog(uiLang === 'en' ? `💘 ${p.name} is infatuated and could not attack!` : `💘 ${p.name} está apaixonado e não conseguiu atacar!`);
      onDone(true, 650);
      return;
    }
    // Custap Berry armada na ordem: consome ao disparar com prioridade
    if (playerCustapArmedRef.current) {
      playerCustapArmedRef.current = false;
      if (hasHeldItem(p.heldItem, 'custapberry')) {
        const noCustap = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, heldItem: undefined } : pk));
        partyRef.current = noCustap;
        onUpdateParty(noCustap);
        p = noCustap[pIdx];
        playerLastBerryRef.current = 'custapberry';
        pushLog(uiLang === 'en' ? `🍇 Custap Berry of ${p.name} activated priority!` : `🍇 Custap Berry de ${p.name} ativou a prioridade!`);
      }
    }
    const rageP = rampageRef.current[p.uid];
    let forcedIdP = '';
    if (rageP && rageP.turnsLeft > 0) {
      forcedIdP = rageP.moveId;
    } else if (hasHeldItem(p.heldItem, 'choiceband', 'choicespecs', 'choicescarf') && choiceLockRef.current[p.uid]) {
      forcedIdP = choiceLockRef.current[p.uid];
    }
    if (!opts?.dancerCopy && forcedIdP && forcedIdP !== (baseMoveId || move.id) && ALL_MOVES[forcedIdP] && p.moves.some((m) => m.id === forcedIdP && m.pp > 0)) {
      move = ALL_MOVES[forcedIdP];
      baseMoveId = forcedIdP;
      pushLog(uiLang === 'en' ? `${rageP && rageP.turnsLeft > 0 ? uiLang === 'en' ? `😵 ${p.name} is enraged` : `😵 ${p.name} está em fúria` : uiLang === 'en' ? `🔒 ${p.name} is locked by the Choice item` : `🔒 ${p.name} está travado pelo item Choice`} and repeats ${move.name}!` : `${rageP && rageP.turnsLeft > 0 ? `😵 ${p.name} está em fúria` : `🔒 ${p.name} está travado pelo item Choice`} e repete ${move.name}!`);
    }
    // Encore força a repetição; Taunt impede golpes de status
    if (!rageP && !opts?.dancerCopy) {
      const encP = encoredRef.current[p.uid];
      if (encP && encP.turns > 0) {
        const encMove = p.moves.find((m) => m.id === encP.moveId && m.pp > 0);
        if (encMove && encMove.id !== move.id) {
          move = encMove;
          baseMoveId = encMove.id;
          pushLog(uiLang === 'en' ? `🎶 ${p.name} was forced to repeat ${move.name} (Encore)!` : `🎶 ${p.name} foi forçado a repetir ${move.name} (Encore)!`);
        }
      }
    }
    if (!opts?.dancerCopy && tauntPlayerRef.current > 0 && move.category === 'status') {
      pushLog(uiLang === 'en' ? `😤 ${p.name} cannot use ${move.name} because of Taunt!` : `😤 ${p.name} não pode usar ${move.name} por causa do Taunt!`);
      onDone(true, 620);
      return;
    }
    playerLastMoveRef.current = move.id;
    if (move.effect === 'rampage') {
      const r = rampageRef.current[p.uid];
      if (!r || r.moveId !== move.id) {
        rampageRef.current[p.uid] = { moveId: move.id, turnsLeft: 2 + Math.floor(Math.random() * 2) };
      }
      const rr = rampageRef.current[p.uid];
      rr.turnsLeft -= 1;
      if (rr.turnsLeft <= 0) {
        delete rampageRef.current[p.uid];
        rageConfuseRef.current.add(p.uid);
      }
    }
    if (hasHeldItem(p.heldItem, 'choiceband', 'choicespecs', 'choicescarf')) {
      choiceLockRef.current[p.uid] = baseMoveId || move.id;
    }

    const isResolvingChargeTurn = Boolean(playerChargingRef.current && playerChargingRef.current.uid === p.uid);

    if (playerFlinchRef.current) {
      playerFlinchRef.current = false;
      if (isResolvingChargeTurn) setPlayerCharging(null);
      pushLog(uiLang === 'en' ? `${p.name} withdrew and could not attack!` : `${p.name} recuou e não conseguiu atacar!`);
      onDone(true, 620);
      return;
    }

    if (p.status === 'sleep') {
      const earlyBirdSleep = /early bird/i.test(getEffectiveAbility(p, isMegaRef.current));
      const turnsLeft = (sleepTurnsRef.current[p.uid] ?? 1) - (earlyBirdSleep ? 2 : 1);
      if (turnsLeft <= 0) {
        delete sleepTurnsRef.current[p.uid];
        const woke = curParty.map((pk, i) => (i === pIdx ? { ...pk, status: 'none' as const } : pk));
        partyRef.current = woke;
        onUpdateParty(woke);
        p = woke[pIdx];
        pushLog(uiLang === 'en' ? `${p.name} woke up!` : `${p.name} acordou!`);
      } else {
        sleepTurnsRef.current[p.uid] = turnsLeft;
        if (isResolvingChargeTurn) setPlayerCharging(null);
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'me',
          targetSide: 'me',
          event: { kind: 'status', side: 'p1', targetSide: 'p1', statusAfter: 'sleep' },
        });
        schedule(() => setPveVfx(null), 650);
        pushLog(uiLang === 'en' ? `${p.name} is asleep!` : `${p.name} está dormindo!`);
        onDone(true, 720);
        return;
      }
    }

    if (p.status === 'freeze') {
      if (move.type === 'Fire' || Math.random() < 0.25) {
        const thawed = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, status: 'none' as const } : pk));
        partyRef.current = thawed;
        onUpdateParty(thawed);
        p = thawed[pIdx];
        pushLog(uiLang === 'en' ? `${p.name} has thawed out!` : `${p.name} descongelou!`);
      } else {
        if (isResolvingChargeTurn) setPlayerCharging(null);
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'me',
          targetSide: 'me',
          event: { kind: 'status', side: 'p1', targetSide: 'p1', moveType: 'Ice', statusAfter: 'freeze' },
        });
        schedule(() => setPveVfx(null), 650);
        pushLog(uiLang === 'en' ? `${p.name} is frozen and cannot move!` : `${p.name} está congelado e não pode se mover!`);
        onDone(true, 720);
        return;
      }
    }

    if (confusionTurnsRef.current[p.uid]) {
      const confLeft = confusionTurnsRef.current[p.uid] - 1;
      if (confLeft <= 0) {
        delete confusionTurnsRef.current[p.uid];
        pushLog(uiLang === 'en' ? `${p.name} regained its senses!` : `${p.name} recuperou a sanidade!`);
      } else {
        confusionTurnsRef.current[p.uid] = confLeft;
        if (isResolvingChargeTurn) setPlayerCharging(null);
        if (Math.random() < CONFUSION_SELF_HIT_CHANCE) {
          const confDmg = confusionSelfHitDamage(p.level, p.stats.atk, p.stats.def);
          const confHpAfter = Math.max(0, p.stats.hp - confDmg);
          const confParty = curParty.map((pk, i) => (i === pIdx ? { ...pk, stats: { ...pk.stats, hp: confHpAfter } } : pk));
          partyRef.current = confParty;
          onUpdateParty(confParty);
          setPveVfx({
            id: ++pveVfxIdRef.current,
            attackerSide: 'me',
            targetSide: 'me',
            event: { kind: 'status', side: 'p1', targetSide: 'p1', statusAfter: p.status, damage: confDmg },
          });
          setPlayerHitFlash(true);
          schedule(() => setPlayerHitFlash(false), 320);
          schedule(() => setPveVfx(null), 650);
          sound.playHit();
          pushLog(uiLang === 'en' ? `😵 ${p.name} is confused and hurt itself! (-${confDmg} HP)` : `😵 ${p.name} está confuso e se machucou! (-${confDmg} HP)`);
          if (confHpAfter <= 0) {
            handlePlayerFaintTransition(confParty, p.name);
            onDone(false, 1200);
            return;
          }
          onDone(true, 720);
          return;
        }
        pushLog(uiLang === 'en' ? `${p.name} is confused, but managed to act!` : `${p.name} está confuso, mas conseguiu agir!`);
      }
    }

    if (p.status === 'paralyze' && Math.random() < 0.25) {
      if (isResolvingChargeTurn) setPlayerCharging(null);
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'me',
        targetSide: 'me',
        event: { kind: 'status', side: 'p1', targetSide: 'p1', moveType: 'Electric', statusAfter: 'paralyze' },
      });
      schedule(() => setPveVfx(null), 650);
      pushLog(uiLang === 'en' ? `${p.name} is paralyzed and failed the move!` : `${p.name} está paralisado e falhou o golpe!`);
      onDone(true, 720);
      return;
    }

    if (isResolvingChargeTurn) {
      setPlayerCharging(null);
    }

    const zIntroMs = move.isZMove ? 900 : 0;

    if (move.isZMove) {
      setZUsed(true);
      sound.playZMove();
      pushLog(uiLang === 'en' ? `⚡ ${p.name} awakened Z-Power: ${move.name}!` : `⚡ ${p.name} despertou o Poder Z: ${move.name}!`);
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'me',
        targetSide: 'opp',
        event: {
          kind: 'zmove',
          side: 'p1',
          targetSide: 'p2',
          moveId: move.id,
          moveName: move.name,
          moveType: move.type,
          moveCategory: move.category,
        },
      });
    }

    const ppTargetId = move.isZMove ? baseMoveId : move.id;
    if (!opts?.dancerCopy && !isResolvingChargeTurn && ppTargetId && ppTargetId !== 'struggle') {
      const ppParty = partyRef.current.map((pk, idx) =>
        idx === pIdx
          ? {
              ...pk,
              moves: pk.moves.map((m) => (m.id === ppTargetId ? { ...m, pp: Math.max(0, m.pp - 1) } : m)),
            }
          : pk
      );
      partyRef.current = ppParty;
      onUpdateParty(ppParty);
      p = ppParty[pIdx];
    }

    // 2-Turn Move Check (Turn 1 charging / Weather instant / Power Herb)
    const twoTurnCfg = !move.isZMove ? getTwoTurnMoveConfig(move) : null;
    if (!isResolvingChargeTurn && twoTurnCfg) {
      if (twoTurnCfg.chargeBoost) {
        const nextSt = applyStageChange(playerStagesRef.current, twoTurnCfg.chargeBoost);
        playerStagesRef.current = nextSt;
        setPlayerStages(nextSt);
      }
      const effWeather = getEffectiveWeather();
      const weatherInstant = Boolean(
        (twoTurnCfg.sunInstant && effWeather === 'sun') || (twoTurnCfg.rainInstant && effWeather === 'rain')
      );
      const hasPowerHerb = hasHeldItem(p.heldItem, 'powerherb');
      if (!weatherInstant && !hasPowerHerb) {
        const mIdx = p.moves.findIndex((m) => m.id === move.id);
        setPlayerCharging({
          uid: p.uid,
          move,
          moveIndex: mIdx >= 0 ? mIdx : 0,
          baseMoveId,
          semiInvulnerable: twoTurnCfg.semiInvulnerable,
        });
        setCommandView('fight');
        sound.playShiny();
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'me',
          targetSide: 'me',
          event: { kind: twoTurnCfg.chargeBoost ? 'buff' : 'status', side: 'p1', targetSide: 'p1', moveId: move.id, moveName: move.name, moveType: move.type },
        });
        schedule(() => setPveVfx(null), 700);
        pushLog(`${p.name} ${(uiLang === 'en' ? twoTurnCfg.chargeMsgEn : twoTurnCfg.chargeMsg)}`);
        onDone(true, 780);
        return;
      } else if (hasPowerHerb && !weatherInstant) {
        pushLog(uiLang === 'en' ? `🌿 ${p.name} activated ${move.name} in 1 turn with Power Herb!` : `🌿 ${p.name} ativou ${move.name} em 1 turno com Power Herb!`);
      } else {
        pushLog(uiLang === 'en' ? `${effWeather === 'sun' ? uiLang === 'en' ? '☀️ Intense Sun' : '☀️ O Sol Intenso' : uiLang === 'en' ? '🌧️ Intense Rain' : '🌧️ A Chuva Intensa'} unleashed ${move.name} instantly!` : `${effWeather === 'sun' ? '☀️ O Sol Intenso' : '🌧️ A Chuva Intensa'} liberou ${move.name} instantaneamente!`);
      }
    }

    if (move.effect === 'protect' || move.effect === 'king_shield') {
      const protectOdds = Math.pow(1 / 3, playerProtectCountRef.current);
      if (Math.random() >= protectOdds) {
        playerProtectCountRef.current = 0;
        pushLog(uiLang === 'en' ? `${p.name} used ${move.name}, but failed!` : `${p.name} usou ${move.name}, mas falhou!`);
        onDone(true, 700);
        return;
      }
      playerProtectCountRef.current += 1;
      playerProtectRef.current = true;
      if (move.effect === 'king_shield') playerKingsShieldRef.current = true;
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'me',
        targetSide: 'me',
        event: { kind: 'protect', side: 'p1', targetSide: 'p1', moveId: move.id, moveName: move.name, moveType: move.type },
      });
      schedule(() => setPveVfx(null), 700);
      pushLog(uiLang === 'en' ? `${p.name} activated ${move.name}!` : `${p.name} ativou ${move.name}!`);
      onDone(true, 780);
      return;
    }

    if (move.effect === 'weather_sun' || move.effect === 'weather_rain' || move.effect === 'weather_sand' || move.effect === 'weather_hail') {
      const nextW: BattleWeatherKind = move.effect === 'weather_sun' ? 'sun' : move.effect === 'weather_rain' ? 'rain' : move.effect === 'weather_hail' ? 'hail' : 'sand';
      setWeatherState(nextW, hasHeldItem(p.heldItem, nextW === 'sun' ? 'heatrock' : nextW === 'rain' ? 'damprock' : nextW === 'hail' ? 'icyrock' : 'smoothrock') ? 8 : 5);
      syncHpForms();
      sound.playShiny();
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'me',
        targetSide: 'me',
        event: { kind: 'status', side: 'p1', targetSide: 'p1', moveId: move.id, moveName: move.name, moveType: move.type, moveCategory: 'status' },
      });
      schedule(() => setPveVfx(null), 700);
      pushLog(
        nextW === 'sun'
          ? uiLang === 'en' ? `${p.name} used ${move.name}! ☀️ The sun grew intense!` : `${p.name} usou ${move.name}! ☀️ O Sol ficou intenso!`
          : nextW === 'rain'
          ? uiLang === 'en' ? `${p.name} used ${move.name}! 🌧️ It started raining hard!` : `${p.name} usou ${move.name}! 🌧️ Começou a chover forte!`
          : nextW === 'hail'
            ? uiLang === 'en' ? `${p.name} used ${move.name}! 🌨️ It started hailing!` : `${p.name} usou ${move.name}! 🌨️ Começou a granizar!`
            : uiLang === 'en' ? `${p.name} used ${move.name}! 🏜️ A sandstorm started!` : `${p.name} usou ${move.name}! 🏜️ Uma tempestade de areia começou!`
      );
      onDone(true, 780);
      return;
    }

    if (
      move.effect === 'electric_terrain' ||
      move.effect === 'psychic_terrain' ||
      move.effect === 'grassy_terrain' ||
      move.effect === 'misty_terrain'
    ) {
      const nextT: BattleTerrainKind =
        move.effect === 'electric_terrain'
          ? 'electric'
          : move.effect === 'psychic_terrain'
          ? 'psychic'
          : move.effect === 'grassy_terrain'
          ? 'grassy'
          : 'misty';
      setTerrainState(nextT, hasHeldItem(p.heldItem, 'terrainextender') ? 8 : 5);
      checkTerrainSeeds();
      sound.playShiny();
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'me',
        targetSide: 'me',
        event: { kind: 'status', side: 'p1', targetSide: 'p1', moveId: move.id, moveName: move.name, moveType: move.type, moveCategory: 'status' },
      });
      schedule(() => setPveVfx(null), 700);
      pushLog(uiLang === 'en' ? `${p.name} activated ${move.name}!` : `${p.name} ativou ${move.name}!`);
      onDone(true, 780);
      return;
    }

    // Telas, Tailwind, Substitute, Perish Song, Pain Split, Memento, Healing Wish
    const statusVfx = (targetSide: 'p1' | 'p2') => {
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'me',
        targetSide: targetSide === 'p1' ? 'me' : 'opp',
        event: { kind: 'status', side: 'p1', targetSide, moveId: move.id, moveName: move.name, moveType: move.type, moveCategory: 'status' },
      });
      schedule(() => setPveVfx(null), 700);
    };
    if (move.effect === 'aurora_veil') {
      if (getEffectiveWeather() !== 'hail') {
        pushLog(uiLang === 'en' ? `${move.name} failed (no hail)!` : `${move.name} falhou (sem granizo)!`);
      } else if (playerScreensRef.current.reflect > 0 && playerScreensRef.current.light > 0) {
        pushLog(uiLang === 'en' ? `${move.name} is already active!` : `${move.name} já está ativo!`);
      } else {
        const veilTurns = hasHeldItem(p.heldItem, 'lightclay') ? 8 : 5;
        playerScreensRef.current = { ...playerScreensRef.current, reflect: veilTurns, light: veilTurns };
        pushLog(uiLang === 'en' ? `🌌 ${p.name} raised Aurora Veil!` : `🌌 ${p.name} ergueu Aurora Veil!`);
      }
      statusVfx('p1');
      onDone(true, 780);
      return;
    }
    if (move.effect === 'reflect' || move.effect === 'light_screen' || move.effect === 'safeguard' || move.effect === 'mist') {
      const field = move.effect === 'reflect' ? 'reflect' : move.effect === 'light_screen' ? 'light' : move.effect === 'safeguard' ? 'safeguard' : 'mist';
      if (playerScreensRef.current[field] > 0) {
        pushLog(uiLang === 'en' ? `${move.name} is already active on your side!` : `${move.name} já está ativo no seu lado!`);
      } else {
        const turns = (field === 'reflect' || field === 'light') && hasHeldItem(p.heldItem, 'lightclay') ? 8 : 5;
        playerScreensRef.current = { ...playerScreensRef.current, [field]: turns };
        pushLog(
          field === 'reflect'
            ? uiLang === 'en' ? `🛡️ ${p.name} raised Reflect! The team physical damage is halved for ${turns} turns!` : `🛡️ ${p.name} ergueu Reflect! O dano físico da equipe cai pela metade por ${turns} turnos!`
            : field === 'light'
              ? uiLang === 'en' ? `🔮 ${p.name} raised Light Screen! The team special damage is halved for ${turns} turns!` : `🔮 ${p.name} ergueu Light Screen! O dano especial da equipe cai pela metade por ${turns} turnos!`
              : field === 'safeguard'
                ? uiLang === 'en' ? `🛡️ ${p.name} raised Safeguard! The team is immune to status conditions for ${turns} turns!` : `🛡️ ${p.name} ergueu Safeguard! A equipe está imune a condições de status por ${turns} turnos!`
                : uiLang === 'en' ? `🌫️ ${p.name} wrapped the team in Mist!` : `🌫️ ${p.name} envolveu a equipe em Mist!`
        );
      }
      statusVfx('p1');
      onDone(true, 780);
      return;
    }
    if (move.effect === 'tailwind') {
      if (playerTailwindRef.current > 0) pushLog(uiLang === 'en' ? `${move.name} is already active!` : `${move.name} já está ativo!`);
      else {
        playerTailwindRef.current = 4;
        pushLog(uiLang === 'en' ? `🌪️ ${p.name} raised Tailwind! Speed doubles for 4 turns!` : `🌪️ ${p.name} levantou Tailwind! A Velocidade dobra por 4 turnos!`);
      }
      statusVfx('p1');
      onDone(true, 780);
      return;
    }
    if (move.effect === 'substitute') {
      const cost = Math.floor(p.stats.maxHp / 4);
      if (playerSubHpRef.current > 0) {
        pushLog(uiLang === 'en' ? `${move.name} is already active!` : `${move.name} já está ativo!`);
      } else if (p.stats.hp <= cost) {
        pushLog(uiLang === 'en' ? `${p.name} does not have enough HP for ${move.name}!` : `${p.name} não tem HP suficiente para ${move.name}!`);
      } else {
        const nextPSub = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, stats: { ...pk.stats, hp: pk.stats.hp - cost } } : pk));
        partyRef.current = nextPSub;
        onUpdateParty(nextPSub);
        playerSubHpRef.current = cost;
        pushLog(uiLang === 'en' ? `🎭 ${p.name} created a Substitute!` : `🎭 ${p.name} criou um Substitute!`);
      }
      statusVfx('p1');
      onDone(true, 780);
      return;
    }
    if (move.effect === 'perish_song') {
      perishPlayerRef.current = 3;
      if (e.stats.hp > 0) perishEnemyRef.current = 3;
      pushLog(uiLang === 'en' ? `🎵 ${p.name} sang Perish Song! Everyone faints in 3 turns!` : `🎵 ${p.name} cantou Perish Song! Todos desmaiam em 3 turnos!`);
      statusVfx('p2');
      onDone(true, 780);
      return;
    }
    if (move.effect === 'pain_split') {
      if (enemySubHpRef.current > 0) {
        pushLog(uiLang === 'en' ? `🎭 The Substitute of ${e.name} blocked ${move.name}!` : `🎭 O Substitute de ${e.name} bloqueou ${move.name}!`);
      } else {
        const avg = Math.floor((p.stats.hp + e.stats.hp) / 2);
        const nextPartyPs = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, stats: { ...pk.stats, hp: Math.min(pk.stats.maxHp, avg) } } : pk));
        const nextEnemiesPs = enemiesRef.current.map((en, i) => (i === eIdx ? { ...en, stats: { ...en.stats, hp: Math.min(en.stats.maxHp, avg) } } : en));
        partyRef.current = nextPartyPs;
        onUpdateParty(nextPartyPs);
        enemiesRef.current = nextEnemiesPs;
        setEnemies(nextEnemiesPs);
        pushLog(uiLang === 'en' ? `💔 ${p.name} shared its pain with ${e.name}!` : `💔 ${p.name} dividiu a dor com ${e.name}!`);
      }
      statusVfx('p2');
      onDone(true, 780);
      return;
    }
    if (move.effect === 'memento') {
      if (enemySubHpRef.current > 0) {
        pushLog(uiLang === 'en' ? `🎭 The Substitute of ${e.name} blocked ${move.name}!` : `🎭 O Substitute de ${e.name} bloqueou ${move.name}!`);
        statusVfx('p2');
        onDone(true, 780);
        return;
      }
      const nsMem = applyStageChange(enemyStagesRef.current, { atk: -2, spa: -2 });
      enemyStagesRef.current = nsMem;
      setEnemyStages(nsMem);
      const nextPartyMem = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, stats: { ...pk.stats, hp: 0 } } : pk));
      partyRef.current = nextPartyMem;
      onUpdateParty(nextPartyMem);
      pushLog(uiLang === 'en' ? `🖤 ${p.name} sacrificed itself with ${move.name} and fainted!` : `🖤 ${p.name} se sacrificou com ${move.name} e desmaiou!`);
      handlePlayerFaintTransition(nextPartyMem, p.name);
      return;
    }
    if (move.effect === 'healing_wish') {
      const hasBenchWish = partyRef.current.some((pk, i) => i !== pIdx && pk.stats.hp > 0 && !pk.isEgg);
      if (!hasBenchWish) {
        pushLog(uiLang === 'en' ? `${move.name} failed (no Pokémon in reserve)!` : `${move.name} falhou (não há Pokémon no banco)!`);
        statusVfx('p1');
        onDone(true, 780);
        return;
      }
      pendingWishPlayerRef.current = true;
      const nextPartyWish = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, stats: { ...pk.stats, hp: 0 } } : pk));
      partyRef.current = nextPartyWish;
      onUpdateParty(nextPartyWish);
      pushLog(uiLang === 'en' ? `✨ ${p.name} used ${move.name} and fainted to heal the substitute!` : `✨ ${p.name} usou ${move.name} e desmaiou para curar o substituto!`);
      handlePlayerFaintTransition(nextPartyWish, p.name);
      return;
    }
    if (move.effect === 'baton_pass') {
      const hasBenchBp = partyRef.current.some((pk, i) => i !== pIdx && pk.stats.hp > 0 && !pk.isEgg);
      if (!hasBenchBp) {
        pushLog(uiLang === 'en' ? `${move.name} failed (no Pokémon in reserve)!` : `${move.name} falhou (não há Pokémon no banco)!`);
        statusVfx('p1');
        onDone(true, 780);
        return;
      }
      pendingBatonPassPlayerRef.current = { stages: { ...playerStagesRef.current }, sub: playerSubHpRef.current, perish: perishPlayerRef.current };
      pushLog(uiLang === 'en' ? `🏃 ${p.name} used Baton Pass!` : `🏃 ${p.name} passou o bastão!`);
      statusVfx('p1');
      onDone(true, 780);
      return;
    }

    if (move.effect === 'encore') {
      const lastE = enemyLastMoveRef.current[e.uid];
      if (!lastE || lastE === 'encore') {
        pushLog(uiLang === 'en' ? `${move.name} failed!` : `${move.name} falhou!`);
      } else {
        encoredRef.current[e.uid] = { moveId: lastE, turns: 3 };
        pushLog(uiLang === 'en' ? `🎶 ${e.name} was forced to repeat ${ALL_MOVES[lastE]?.name || lastE}!` : `🎶 ${e.name} foi forçado a repetir ${ALL_MOVES[lastE]?.name || lastE}!`);
      }
      statusVfx('p2');
      onDone(true, 780);
      return;
    }
    if (move.effect === 'taunt') {
      if (enemySubHpRef.current > 0) pushLog(uiLang === 'en' ? `🎭 The Substitute of ${e.name} blocked ${move.name}!` : `🎭 O Substitute de ${e.name} bloqueou ${move.name}!`);
      else {
        tauntEnemyRef.current = 3;
        pushLog(uiLang === 'en' ? `😤 ${p.name} taunted ${e.name} with Taunt!` : `😤 ${p.name} provocou ${e.name} com Taunt!`);
      }
      statusVfx('p2');
      onDone(true, 780);
      return;
    }
    if (move.effect === 'disable') {
      const lastE = enemyLastMoveRef.current[e.uid];
      if (!lastE || lastE === 'disable') {
        pushLog(uiLang === 'en' ? `${move.name} failed!` : `${move.name} falhou!`);
      } else {
        enemyDisabledRef.current = { moveId: lastE, turns: 4 };
        pushLog(uiLang === 'en' ? `🚫 ${move.name} disabled ${ALL_MOVES[lastE]?.name || lastE} of ${e.name} for 4 turns!` : `🚫 ${move.name} desabilitou ${ALL_MOVES[lastE]?.name || lastE} de ${e.name} por 4 turnos!`);
      }
      statusVfx('p2');
      onDone(true, 780);
      return;
    }
    if (move.effect === 'attract') {
      if (enemySubHpRef.current > 0) {
        pushLog(uiLang === 'en' ? `🎭 The Substitute of ${e.name} blocked ${move.name}!` : `🎭 O Substitute de ${e.name} bloqueou ${move.name}!`);
      } else if (infatuatedRef.current[e.uid] || !gendersDiffer(p, e)) {
        pushLog(uiLang === 'en' ? `${move.name} failed!` : `${move.name} falhou!`);
      } else {
        infatuatedRef.current[e.uid] = true;
        pushLog(uiLang === 'en' ? `💘 ${e.name} became infatuated with ${p.name}!` : `💘 ${e.name} ficou apaixonado por ${p.name}!`);
        if (hasHeldItem(e.heldItem, 'destinyknot')) {
          infatuatedRef.current[p.uid] = true;
          pushLog(uiLang === 'en' ? `💘 Destiny Knot of ${e.name} maof ${p.name} fall in love too!` : `💘 Destiny Knot de ${e.name} fez ${p.name} se apaixonar também!`);
        }
      }
      statusVfx('p2');
      onDone(true, 780);
      return;
    }
    if (move.effect === 'trick_room' || move.effect === 'wonder_room' || move.effect === 'magic_room' || move.effect === 'gravity') {
      const roomField = move.effect === 'trick_room' ? 'trick' : move.effect === 'wonder_room' ? 'wonder' : move.effect === 'magic_room' ? 'magic' : 'gravity';
      const roomLabel = move.effect === 'trick_room' ? 'Trick Room' : move.effect === 'wonder_room' ? 'Wonder Room' : move.effect === 'magic_room' ? 'Magic Room' : 'Gravity';
      if (roomTurnsRef.current[roomField] > 0) {
        roomTurnsRef.current[roomField] = 0;
        pushLog(uiLang === 'en' ? `🌌 ${p.name} turned off ${roomLabel}!` : `🌌 ${p.name} desligou ${roomLabel}!`);
      } else {
        roomTurnsRef.current[roomField] = 5;
        pushLog(uiLang === 'en' ? `🌌 ${p.name} activated ${roomLabel} for 5 turns!` : `🌌 ${p.name} ativou ${roomLabel} por 5 turnos!`);
        if (move.effect === 'trick_room') {
          // Room Service: consome e sobe +2 Spe (jogador e inimigo ativos)
          if (heldItemKey(p.heldItem) === 'roomservice') {
            const nsP = applyStageChange(playerStagesRef.current, { spe: 2 });
            playerStagesRef.current = nsP;
            setPlayerStages(nsP);
            const npRoomSvc = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, heldItem: undefined } : pk));
            partyRef.current = npRoomSvc;
            onUpdateParty(npRoomSvc);
            pushLog(uiLang === 'en' ? `🛎️ Room Service of ${p.name} raised its Speed!` : `🛎️ Room Service de ${p.name} elevou sua Velocidade!`);
          }
          if (heldItemKey(e.heldItem) === 'roomservice') {
            const nsE = applyStageChange(enemyStagesRef.current, { spe: 2 });
            enemyStagesRef.current = nsE;
            setEnemyStages(nsE);
            const neRoomSvc = enemiesRef.current.map((en, i) => (i === eIdx ? { ...en, heldItem: undefined } : en));
            enemiesRef.current = neRoomSvc;
            setEnemies(neRoomSvc);
            pushLog(uiLang === 'en' ? `🛎️ Room Service of ${e.name} raised its Speed!` : `🛎️ Room Service de ${e.name} elevou sua Velocidade!`);
          }
        }
      }
      statusVfx('p2');
      onDone(true, 780);
      return;
    }
    if (move.effect === 'trick') {
      const unswappableP = (it?: string) => Boolean(it && (isMegaStoneItem(it) || isZCrystalItem(it)));
      if (unswappableP(p.heldItem) || unswappableP(e.heldItem)) {
        pushLog(uiLang === 'en' ? `${move.name} failed (item cannot be switched)!` : `${move.name} falhou (item não pode ser trocado)!`);
      } else {
        const tmpItemP = p.heldItem;
        const nextPartyTrick = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, heldItem: e.heldItem } : pk));
        const nextEnemiesTrick = enemiesRef.current.map((en, i) => (i === eIdx ? { ...en, heldItem: tmpItemP } : en));
        partyRef.current = nextPartyTrick;
        onUpdateParty(nextPartyTrick);
        enemiesRef.current = nextEnemiesTrick;
        setEnemies(nextEnemiesTrick);
        delete choiceLockRef.current[p.uid];
        delete choiceLockRef.current[e.uid];
        pushLog(uiLang === 'en' ? `🎩 ${p.name} swapped items with ${e.name}!` : `🎩 ${p.name} trocou de item com ${e.name}!`);
      }
      statusVfx('p2');
      onDone(true, 780);
      return;
    }
    if (move.effect === 'roar' || move.id === 'whirlwind') {
      const benchAliveE = enemiesRef.current.some((en, i) => i !== eIdx && en.stats.hp > 0);
      if (!benchAliveE) {
        pushLog(uiLang === 'en' ? `${move.name} failed (${e.name} has nowhere to switch)!` : `${move.name} falhou (${e.name} não tem para onde trocar)!`);
      } else {
        pushLog(uiLang === 'en' ? `🌪️ ${p.name} used ${move.name} and forced out ${e.name}!` : `🌪️ ${p.name} usou ${move.name} e expulsou ${e.name}!`);
        enemyPivotRetarget();
      }
      statusVfx('p2');
      onDone(true, 780);
      return;
    }
    if (move.effect === 'haze') {
      const zeroStH = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
      playerStagesRef.current = zeroStH;
      setPlayerStages(zeroStH);
      enemyStagesRef.current = zeroStH;
      setEnemyStages(zeroStH);
      pushLog(uiLang === 'en' ? `🌫️ ${p.name} used ${move.name}! Stats returned to normal!` : `🌫️ ${p.name} usou ${move.name}! Os atributos voltaram ao normal!`);
      statusVfx('p2');
      onDone(true, 780);
      return;
    }
    if (move.effect === 'endure') {
      playerEndureRef.current = true;
      pushLog(uiLang === 'en' ? `🛡️ ${p.name} prepares to endure everything this turn!` : `🛡️ ${p.name} se prepara para aguentar tudo neste turno!`);
      statusVfx('p1');
      onDone(true, 780);
      return;
    }

    if (
      move.effect === 'stealth_rock' ||
      move.effect === 'spikes' ||
      move.effect === 'toxic_spikes' ||
      move.effect === 'sticky_web' ||
      move.effect === 'defog' ||
      move.effect === 'rapid_spin' ||
      move.effect === 'leech_seed'
    ) {
      if (enemyProtectRef.current && !move.isZMove) {
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'opp',
          targetSide: 'opp',
          event: { kind: 'protect', side: 'p2', targetSide: 'p2', moveType: 'Normal' },
        });
        schedule(() => setPveVfx(null), 700);
        pushLog(uiLang === 'en' ? `${e.name} blocked ${move.name} with protection!` : `${e.name} bloqueou ${move.name} com proteção!`);
        onDone(true, 780);
        return;
      }
      const hz = enemyHazardsRef.current;
      if (move.effect === 'stealth_rock') {
        if (hz.rocks) pushLog(uiLang === 'en' ? 'There are already Stealth Rocks scattered on the field!' : 'Já há Stealth Rock espalhadas pelo campo!');
        else {
          enemyHazardsRef.current = { ...hz, rocks: true };
          pushLog(uiLang === 'en' ? `🪨 ${p.name} scattered sharp rocks on the opponent field!` : `🪨 ${p.name} espalhou pedras afiadas pelo campo do oponente!`);
        }
      } else if (move.effect === 'spikes') {
        if (hz.spikes >= 3) pushLog(uiLang === 'en' ? 'Spikes are already at max layers!' : 'Já há o máximo de camadas de Spikes!');
        else {
          enemyHazardsRef.current = { ...hz, spikes: hz.spikes + 1 };
          pushLog(uiLang === 'en' ? `⛰️ ${p.name} scattered Spikes! (layer ${hz.spikes + 1}/3)` : `⛰️ ${p.name} espalhou Spikes! (camada ${hz.spikes + 1}/3)`);
        }
      } else if (move.effect === 'toxic_spikes') {
        if (hz.toxicSpikes >= 2) pushLog(uiLang === 'en' ? 'Toxic Spikes are already at max!' : 'Já há o máximo de Toxic Spikes!');
        else {
          enemyHazardsRef.current = { ...hz, toxicSpikes: hz.toxicSpikes + 1 };
          pushLog(uiLang === 'en' ? `☠️ ${p.name} scattered Toxic Spikes! (layer ${hz.toxicSpikes + 1}/2)` : `☠️ ${p.name} espalhou Toxic Spikes! (camada ${hz.toxicSpikes + 1}/2)`);
        }
      } else if (move.effect === 'sticky_web') {
        if (hz.web) pushLog(uiLang === 'en' ? 'A Sticky Web is already on the field!' : 'Já há uma Sticky Web no campo!');
        else {
          enemyHazardsRef.current = { ...hz, web: true };
          pushLog(uiLang === 'en' ? `🕸️ ${p.name} laid a Sticky Web on the opponent field!` : `🕸️ ${p.name} esticou uma Sticky Web no campo do oponente!`);
        }
      } else if (move.effect === 'defog') {
        playerHazardsRef.current = emptyHazards();
        enemyHazardsRef.current = emptyHazards();
        setTerrainState('none', 0);
        pushLog(uiLang === 'en' ? `💨 ${p.name} used ${move.name}! A strong wind blew away all hazards!` : `💨 ${p.name} usou ${move.name}! Um vento forte levou todas as armadilhas!`);
      } else if (move.effect === 'leech_seed') {
        if (Math.random() * 100 > move.accuracy) {
          pushLog(tr('battle.log.usedMiss', { name: p.name, move: move.name }));
        } else if ((e.types || []).includes('Grass')) {
          pushLog(uiLang === 'en' ? `Did not affect ${e.name} (Grass type is immune to Leech Seed)!` : `Não afetou ${e.name} (tipo Planta é imune a Leech Seed)!`);
        } else if (leechSeedRef.current[e.uid]) {
          pushLog(uiLang === 'en' ? `${e.name} is already seeded by Leech Seed!` : `${e.name} já está semeado por Leech Seed!`);
        } else {
          leechSeedRef.current[e.uid] = 'me';
          pushLog(uiLang === 'en' ? `🌱 ${e.name} was seeded by Leech Seed!` : `🌱 ${e.name} foi semeado por Leech Seed!`);
        }
      } else {
        const playerHadHazards =
          playerHazardsRef.current.rocks ||
          playerHazardsRef.current.spikes > 0 ||
          playerHazardsRef.current.toxicSpikes > 0 ||
          playerHazardsRef.current.web;
        playerHazardsRef.current = emptyHazards();
        pushLog(
          playerHadHazards
            ? uiLang === 'en' ? `🌀 ${p.name} spun and removed hazards from its side!` : `🌀 ${p.name} girou e removeu as armadilhas do seu lado!`
            : uiLang === 'en' ? `🌀 ${p.name} used ${move.name}, but there were no hazards!` : `🌀 ${p.name} usou ${move.name}, mas não havia armadilhas!`
        );
      }
      sound.playShiny();
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'me',
        targetSide: 'opp',
        event: { kind: 'status', side: 'p1', targetSide: 'p2', moveId: move.id, moveName: move.name, moveType: move.type, moveCategory: 'status' },
      });
      schedule(() => setPveVfx(null), 700);
      onDone(true, 780);
      return;
    }

    if (move.effect === 'heal') {
      sound.playHeal();
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'me',
        targetSide: 'me',
        event: { kind: 'heal', side: 'p1', targetSide: 'p1', moveId: move.id, moveName: move.name, moveType: move.type, moveCategory: 'status' },
      });
      const healAmt = Math.floor(p.stats.maxHp * 0.5);
      schedule(() => {
        const updated = partyRef.current.map((pk, idx) =>
          idx === pIdx ? { ...pk, stats: { ...pk.stats, hp: Math.min(pk.stats.maxHp, pk.stats.hp + healAmt) } } : pk
        );
        partyRef.current = updated;
        onUpdateParty(updated);
        pushLog(uiLang === 'en' ? `${p.name} used ${move.name} e recovered ${healAmt} HP!` : `${p.name} usou ${move.name} e recuperou ${healAmt} HP!`);
      }, 280);
      schedule(() => setPveVfx(null), 700);
      onDone(true, 820);
      return;
    }

    if (move.category === 'status' && move.effect?.startsWith('buff_')) {
      const boostMap: Record<string, { delta: Partial<{ atk: number; def: number; spa: number; spd: number; spe: number }>; msg: string }> = {
        buff_atk: { delta: { atk: 2 }, msg: uiLang === 'en' ? 'Attack rose sharply!' : 'Ataque aumentou muito!' },
        buff_def: { delta: { def: 1 }, msg: uiLang === 'en' ? 'Defense rose!' : 'Defesa aumentou!' },
        buff_spe: { delta: { spe: 2 }, msg: uiLang === 'en' ? 'Speed rose sharply!' : 'Velocidade aumentou muito!' },
        buff_dd: { delta: { atk: 1, spe: 1 }, msg: uiLang === 'en' ? 'Attack and Speed rose!' : 'Ataque e Velocidade aumentaram!' },
        buff_cm: { delta: { spa: 1, spd: 1 }, msg: uiLang === 'en' ? 'Sp. Atk and Sp. Def rose!' : 'Sp. Atk e Sp. Def aumentaram!' },
        buff_nasty: { delta: { spa: 2 }, msg: uiLang === 'en' ? 'Sp. Atk rose sharply!' : 'Sp. Atk aumentou muito!' },
        buff_qd: { delta: { spa: 1, spd: 1, spe: 1 }, msg: uiLang === 'en' ? 'Sp. Atk, Sp. Def and Speed rose!' : 'Sp. Atk, Sp. Def e Velocidade aumentaram!' },
        buff_geomancy: { delta: { spa: 2, spd: 2, spe: 2 }, msg: uiLang === 'en' ? 'Sp. Atk, Sp. Def and Speed soared!' : 'Sp. Atk, Sp. Def e Velocidade dispararam!' },
        buff_bulk: { delta: { atk: 1, def: 1 }, msg: uiLang === 'en' ? 'Attack and Defense rose!' : 'Ataque e Defesa aumentaram!' },
        buff_smash: { delta: { atk: 2, spa: 2, spe: 2, def: -1, spd: -1 }, msg: uiLang === 'en' ? 'Broke the shell: offense and speed soared!' : 'Quebrou a casca: ofensiva e velocidade dispararam!' },
      };
      const cfg = boostMap[move.effect] || { delta: { atk: 1 }, msg: uiLang === 'en' ? 'Stats rose!' : 'Atributos aumentaram!' };
      const nextSt = applyStageChange(playerStagesRef.current, cfg.delta);
      playerStagesRef.current = nextSt;
      setPlayerStages(nextSt);
      sound.playShiny();
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'me',
        targetSide: 'me',
        event: { kind: 'buff', side: 'p1', targetSide: 'p1', moveId: move.id, moveName: move.name, moveType: move.type, moveCategory: 'status' },
      });
      schedule(() => setPveVfx(null), 700);
      pushLog(uiLang === 'en' ? `${p.name} used ${move.name}! ${cfg.msg}` : `${p.name} usou ${move.name}! ${cfg.msg}`);
      onDone(true, 820);
      return;
    }

    if (move.category === 'status' && move.effect === 'pivot') {
      if (enemyProtectRef.current && !move.isZMove) {
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'opp',
          targetSide: 'opp',
          event: { kind: 'protect', side: 'p2', targetSide: 'p2', moveType: 'Normal' },
        });
        schedule(() => setPveVfx(null), 700);
        pushLog(uiLang === 'en' ? `${e.name} blocked ${move.name} with protection!` : `${e.name} bloqueou ${move.name} com proteção!`);
        onDone(true, 780);
        return;
      }
      if (move.id === 'partingshot') {
        const nextSt = applyStageChange(enemyStagesRef.current, { atk: -1, spa: -1 });
        enemyStagesRef.current = nextSt;
        setEnemyStages(nextSt);
        pushLog(uiLang === 'en' ? `🎤 ${p.name} used ${move.name}! Attack and Sp. Atk of ${e.name} fell!` : `🎤 ${p.name} usou ${move.name}! Ataque e Sp. Atk de ${e.name} caíram!`);
      } else {
        pushLog(uiLang === 'en' ? `${p.name} used ${move.name}!` : `${p.name} usou ${move.name}!`);
      }
      onDone(true, 780);
      return;
    }

    const curPlayerSp = POKEMON_SPECIES.find((s) => s.id === p.speciesId);
    const atkTypes = isMegaRef.current ? (megaTypesFor(p, curPlayerSp?.megaTypes) ?? p.types) : p.types;
    const atkAbility = getEffectiveAbility(p, isMegaRef.current);
    const graceMult = /serene grace/i.test(atkAbility) ? 2 : 1;

    // Player status moves that confuse (Confuse Ray, Supersonic, Swagger...)
    if (move.category === 'status' && move.effect === 'confusion') {
      if (enemyProtectRef.current && !move.isZMove) {
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'opp',
          targetSide: 'opp',
          event: { kind: 'protect', side: 'p2', targetSide: 'p2', moveType: 'Normal' },
        });
        schedule(() => setPveVfx(null), 700);
        pushLog(uiLang === 'en' ? `${e.name} blocked ${move.name} with protection!` : `${e.name} bloqueou ${move.name} com proteção!`);
        onDone(true, 780);
        return;
      }
      const targetConfInvuln =
        enemyChargingRef.current && enemyChargingRef.current.uid === e.uid
          ? enemyChargingRef.current.semiInvulnerable
          : null;
      if (!canHitSemiInvulnerable(move, targetConfInvuln, atkAbility, e.ability)) {
        pushLog(uiLang === 'en' ? `${p.name} used ${move.name}, but ${e.name} avoided the move (out of reach)!` : `${p.name} usou ${move.name}, mas ${e.name} evitou o golpe fora de alcance!`);
        onDone(true, 760);
        return;
      }
      if (Math.random() * 100 > move.accuracy) {
        pushLog(uiLang === 'en' ? `${p.name} used ${move.name}, but the move failed!` : `${p.name} usou ${move.name}, mas o golpe falhou!`);
        onDone(true, 700);
        return;
      }
      const confImmune = /own tempo/i.test(e.ability);
      if (confusionTurnsRef.current[e.uid] || confImmune) {
        pushLog(uiLang === 'en' ? `${p.name} used ${move.name}, but ${e.name} ${confImmune ? uiLang === 'en' ? 'cannot become confused!' : 'não pode ficar confuso!' : uiLang === 'en' ? 'is already confused!' : 'já está confuso!'}` : `${p.name} usou ${move.name}, mas ${e.name} ${confImmune ? 'não pode ficar confuso!' : 'já está confuso!'}`);
        onDone(true, 700);
        return;
      }
      if (enemyScreensRef.current.safeguard > 0) {
        pushLog(uiLang === 'en' ? `${e.name} is protected by Safeguard!` : `${e.name} está protegido por Safeguard!`);
        onDone(true, 700);
        return;
      }
      if (enemySubHpRef.current > 0 && !SOUND_SUB_BYPASS_PVE.has(move.id)) {
        pushLog(uiLang === 'en' ? `🎭 The Substitute of ${e.name} blocked ${move.name}!` : `🎭 O Substitute de ${e.name} bloqueou ${move.name}!`);
        onDone(true, 700);
        return;
      }
      if (move.id === 'swagger' || move.id === 'flatter') {
        const boostStat = move.id === 'swagger' ? 'atk' : 'spa';
        const ns = applyStageChange(enemyStagesRef.current, { [boostStat]: 2 });
        enemyStagesRef.current = ns;
        setEnemyStages(ns);
        pushLog(uiLang === 'en' ? `${boostStat === 'atk' ? 'Attack' : 'Sp. Attack'} of ${e.name} rose sharply!` : `${boostStat === 'atk' ? 'Ataque' : 'Sp. Ataque'} de ${e.name} subiu muito!`);
      }
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'me',
        targetSide: 'opp',
        event: { kind: 'status', side: 'p1', targetSide: 'p2', moveId: move.id, moveName: move.name, moveType: move.type, moveCategory: 'status' },
      });
      schedule(() => {
        sound.playHit();
        confusionTurnsRef.current[e.uid] = rollConfusionTurns(); tryCureConfusionBerry('opp', e.uid);
        pushLog(uiLang === 'en' ? `${p.name} used ${move.name}! ${e.name} became confused!` : `${p.name} usou ${move.name}! ${e.name} ficou confuso!`);
      }, 280);
      schedule(() => setPveVfx(null), 740);
      onDone(true, 820);
      return;
    }

    if (move.category === 'status' && move.effect && ['burn', 'paralyze', 'sleep', 'poison', 'toxic', 'freeze'].includes(move.effect)) {
      if (enemyProtectRef.current && !move.isZMove) {
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'opp',
          targetSide: 'opp',
          event: { kind: 'protect', side: 'p2', targetSide: 'p2', moveType: 'Normal' },
        });
        schedule(() => setPveVfx(null), 700);
        pushLog(uiLang === 'en' ? `${e.name} blocked ${move.name} with protection!` : `${e.name} bloqueou ${move.name} com proteção!`);
        onDone(true, 780);
        return;
      }
      const targetInvuln =
        enemyChargingRef.current && enemyChargingRef.current.uid === e.uid
          ? enemyChargingRef.current.semiInvulnerable
          : null;
      if (!canHitSemiInvulnerable(move, targetInvuln, atkAbility, e.ability)) {
        pushLog(uiLang === 'en' ? `${p.name} used ${move.name}, but ${e.name} avoided the move (out of reach)!` : `${p.name} usou ${move.name}, mas ${e.name} evitou o golpe fora de alcance!`);
        onDone(true, 760);
        return;
      }
      if (Math.random() * 100 > move.accuracy) {
        pushLog(uiLang === 'en' ? `${p.name} used ${move.name}, but the move failed!` : `${p.name} usou ${move.name}, mas o golpe falhou!`);
        onDone(true, 700);
        return;
      }
      const appliedStatus = move.effect as StatusCondition;
      if (e.status !== 'none') {
        pushLog(uiLang === 'en' ? `${p.name} used ${move.name}, but ${e.name} already has a status condition!` : `${p.name} usou ${move.name}, mas ${e.name} já está com status alterado!`);
        onDone(true, 700);
        return;
      }
      if (isStatusImmune(appliedStatus, e.types)) {
        pushLog(uiLang === 'en' ? `${p.name} used ${move.name}, but ${e.name} is immune!` : `${p.name} usou ${move.name}, mas ${e.name} é imune!`);
        onDone(true, 700);
        return;
      }
      if (enemySubHpRef.current > 0 && !SOUND_SUB_BYPASS_PVE.has(move.id)) {
        pushLog(uiLang === 'en' ? `🎭 The Substitute of ${e.name} blocked ${move.name}!` : `🎭 O Substitute de ${e.name} bloqueou ${move.name}!`);
        onDone(true, 700);
        return;
      }
      if (enemyScreensRef.current.safeguard > 0) {
        pushLog(uiLang === 'en' ? `${e.name} is protected by Safeguard!` : `${e.name} está protegido por Safeguard!`);
        onDone(true, 700);
        return;
      }
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'me',
        targetSide: 'opp',
        event: { kind: 'status', side: 'p1', targetSide: 'p2', moveId: move.id, moveName: move.name, moveType: move.type, moveCategory: 'status', statusAfter: appliedStatus },
      });
      schedule(() => {
        sound.playHit();
        const updatedEnemies = enemiesRef.current.map((item, i) =>
          i === eIdx ? { ...item, status: appliedStatus } : item
        );
        enemiesRef.current = updatedEnemies;
        setEnemies(updatedEnemies);
        if (appliedStatus === 'sleep') sleepTurnsRef.current[e.uid] = 1 + Math.floor(Math.random() * 3);
        if (appliedStatus === 'toxic') toxicCountersRef.current[e.uid] = 1;
        const statusMsg: Record<string, string> = {
          paralyze: tr('battle.log.statusParalyze', { name: e.name }),
          sleep: tr('battle.log.statusSleep', { name: e.name }),
          poison: tr('battle.log.statusPoison', { name: e.name }),
          toxic: tr('battle.log.statusToxic', { name: e.name }),
          burn: tr('battle.log.statusBurn', { name: e.name }),
          freeze: tr('battle.log.statusFreeze', { name: e.name }),
        };
        pushLog(uiLang === 'en' ? `${p.name} used ${move.name}! ${statusMsg[appliedStatus] || ''}` : `${p.name} usou ${move.name}! ${statusMsg[appliedStatus] || ''}`);
      }, 280);
      schedule(() => setPveVfx(null), 740);
      onDone(true, 820);
      return;
    }

    // Status moves that lower the target's stats (Growl, Leer, Tail Whip, Screech...)
    if (
      move.category === 'status' &&
      move.effect &&
      ['drop_atk', 'drop_def', 'drop_spa', 'drop_spd', 'drop_spe'].includes(move.effect)
    ) {
      const statKey = move.effect.replace('drop_', '') as 'atk' | 'def' | 'spa' | 'spd' | 'spe';
      if (enemyProtectRef.current && !move.isZMove) {
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'opp',
          targetSide: 'opp',
          event: { kind: 'protect', side: 'p2', targetSide: 'p2', moveType: 'Normal' },
        });
        schedule(() => setPveVfx(null), 700);
        pushLog(uiLang === 'en' ? `${e.name} blocked ${move.name} with protection!` : `${e.name} bloqueou ${move.name} com proteção!`);
        onDone(true, 780);
        return;
      }
      if (enemyScreensRef.current.mist > 0) {
        pushLog(uiLang === 'en' ? `🌫️ Mist of ${e.name} blocked ${move.name}!` : `🌫️ Mist de ${e.name} bloqueou ${move.name}!`);
        onDone(true, 700);
        return;
      }
      if (enemySubHpRef.current > 0) {
        pushLog(uiLang === 'en' ? `🎭 The Substitute of ${e.name} blocked ${move.name}!` : `🎭 O Substitute de ${e.name} bloqueou ${move.name}!`);
        onDone(true, 700);
        return;
      }
      const targetInvuln =
        enemyChargingRef.current && enemyChargingRef.current.uid === e.uid
          ? enemyChargingRef.current.semiInvulnerable
          : null;
      if (!canHitSemiInvulnerable(move, targetInvuln, atkAbility, e.ability)) {
        pushLog(uiLang === 'en' ? `${p.name} used ${move.name}, but ${e.name} avoided the move (out of reach)!` : `${p.name} usou ${move.name}, mas ${e.name} evitou o golpe fora de alcance!`);
        onDone(true, 760);
        return;
      }
      if (typeof move.accuracy === 'number' && Math.random() * 100 > move.accuracy) {
        pushLog(uiLang === 'en' ? `${p.name} used ${move.name}, but the move failed!` : `${p.name} usou ${move.name}, mas o golpe falhou!`);
        onDone(true, 700);
        return;
      }
      const delta = getStatusDropDelta(move.id);
      const statLabel: Record<string, string> = {
        atk: uiLang === 'en' ? 'Attack' : 'Ataque',
        def: uiLang === 'en' ? 'Defense' : 'Defesa',
        spa: uiLang === 'en' ? 'Sp. Attack' : 'Sp. Ataque',
        spd: uiLang === 'en' ? 'Sp. Defense' : 'Sp. Defesa',
        spe: uiLang === 'en' ? 'Speed' : 'Velocidade',
      };
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'me',
        targetSide: 'opp',
        event: { kind: 'status', side: 'p1', targetSide: 'p2', moveId: move.id, moveName: move.name, moveType: move.type, moveCategory: 'status' },
      });
      schedule(() => {
        sound.playHit();
        const ns = applyStageChange(enemyStagesRef.current, { [statKey]: delta });
        enemyStagesRef.current = ns;
        setEnemyStages(ns);
        pushLog(
          uiLang === 'en' ? `${p.name} used ${move.name}! ${statLabel[statKey]} of ${e.name} ${delta <= -2 ? uiLang === 'en' ? 'fell sharply!' : 'caiu muito!' : uiLang === 'en' ? 'fell!' : 'caiu!'}` : `${p.name} usou ${move.name}! ${statLabel[statKey]} de ${e.name} ${delta <= -2 ? 'caiu muito!' : 'caiu!'}`
        );
      }, 240);
      schedule(() => setPveVfx(null), 700);
      onDone(true, 780);
      return;
    }

    const livingEnemiesCount = enemiesRef.current.filter((en) => en.stats.hp > 0).length;
    // Canon: spread hits multiple targets only when >1 is actually on the field
    // (horde/double). In a single battle `enemies` still holds the trainer's whole
    // team on the bench — those must NOT be hit (Gen IV+: >1 target at execution).
    const isMultiOnFieldForAoE = battle.mode === 'horde' || Boolean(battle.isDouble);
    const isAoE = Boolean(move.isSpread && livingEnemiesCount > 1 && isMultiOnFieldForAoE);
    const impactDelay = move.isZMove ? 500 : 350;

    if (isAoE) {
      schedule(() => {
        setPlayerLunge(true);
        schedule(() => setPlayerLunge(false), move.isZMove ? 440 : 340);
        setPveVfx({
          id: ++pveVfxIdRef.current,
          attackerSide: 'me',
          targetSide: 'opp',
          event: {
            kind: 'attack',
            side: 'p1',
            targetSide: 'p2',
            moveId: move.id,
            moveName: move.name,
            moveType: move.type,
            moveCategory: move.category,
          },
        });
        schedule(() => setPveVfx(null), move.isZMove ? 1320 : 920);

        schedule(() => {
          if (move.isZMove) {
            setScreenShake(true);
            schedule(() => setScreenShake(false), 500);
          }
          setEnemyHitFlashAll(true);
          schedule(() => setEnemyHitFlashAll(false), move.isZMove ? 440 : 380);

          let totalDmg = 0;
          let anySuper = false;
          let knockedCount = 0;
          let aoeSheerForce = false;

          const updatedEnemies = enemiesRef.current.map((item) => {
            if (item.stats.hp <= 0) return item;
            const itemInvuln =
              enemyChargingRef.current && enemyChargingRef.current.uid === item.uid
                ? enemyChargingRef.current.semiInvulnerable
                : null;
            if (!canHitSemiInvulnerable(move, itemInvuln, atkAbility, item.ability)) {
              return item;
            }
            const res = computeDamage(
              p,
              item,
              move,
              playerStagesRef.current,
              enemyStagesRef.current,
              isMegaRef.current,
              false,
              atkTypes,
              undefined,
              true,
              itemInvuln
            );
            if (res.missed) return item;
            if (res.sheerForceActive) aoeSheerForce = true;
            const actual = Math.min(item.stats.hp, res.damage);
            totalDmg += actual;
            if (res.eff >= 2) anySuper = true;
            const nextHp = Math.max(0, item.stats.hp - actual);
            let nextSt = item.status;
            if (!res.sheerForceActive && actual > 0) {
              const stChance = getSecondaryStatusChance(move.id) * graceMult;
              if (move.effect === 'burn' && nextSt === 'none' && !isStatusImmune('burn', item.types) && Math.random() < stChance) nextSt = 'burn';
              if (move.effect === 'paralyze' && nextSt === 'none' && !isStatusImmune('paralyze', item.types) && Math.random() < stChance) nextSt = 'paralyze';
              if (move.effect === 'poison' && nextSt === 'none' && !isStatusImmune('poison', item.types) && Math.random() < stChance) nextSt = 'poison';
              if (move.effect === 'freeze' && nextSt === 'none' && !isStatusImmune('freeze', item.types) && Math.random() < stChance) nextSt = 'freeze';
            }
            if (nextHp === 0) knockedCount += 1;
            return { ...item, stats: { ...item.stats, hp: nextHp }, status: nextSt };
          });

          if (move.isZMove || anySuper) sound.playSuperEffective();
          else sound.playHit();

          enemiesRef.current = updatedEnemies;
          setEnemies(updatedEnemies);
          pushLog(
            uiLang === 'en' ? `💥 ${p.name} used ${move.name} in a SPREAD! ${totalDmg} total damage across ${livingEnemiesCount} targets!${knockedCount > 0 ? uiLang === 'en' ? ` (${knockedCount} knocked out${knockedCount > 1 ? 's' : ''}!)` : ` (${knockedCount} nocauteado${knockedCount > 1 ? 's' : ''}!)` : ''}` : `💥 ${p.name} usou ${move.name} em ÁREA! ${totalDmg} de dano total nos ${livingEnemiesCount} alvos!${knockedCount > 0 ? ` (${knockedCount} nocauteado${knockedCount > 1 ? 's' : ''}!)` : ''}`
          );

          // Spread secondaries: flinch / stat drop (stages are shared across the
          // field, so one canon roll for the whole spread).
          if (totalDmg > 0 && !aoeSheerForce && updatedEnemies.some((en) => en.stats.hp > 0)) {
            if (move.effect === 'flinch' && Math.random() < getFlinchChance(move.id) * graceMult) {
              enemyFlinchRef.current = true;
            }
            const _sfid = (move.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            if ((_sfid === 'firefang' || _sfid === 'icefang' || _sfid === 'thunderfang') && Math.random() < 0.1 * graceMult) {
              enemyFlinchRef.current = true;
            }
            if (
              move.effect &&
              enemyScreensRef.current.mist <= 0 &&
              ['drop_atk', 'drop_def', 'drop_spa', 'drop_spd', 'drop_spe'].includes(move.effect) &&
              Math.random() < getSecondaryDropChance(move.id, move.effect) * graceMult
            ) {
              const statKey = move.effect.replace('drop_', '') as 'atk' | 'def' | 'spa' | 'spd' | 'spe';
              const ns = applyStageChange(enemyStagesRef.current, { [statKey]: -1 });
              enemyStagesRef.current = ns;
              setEnemyStages(ns);
            }
          }

          const allDefeated = updatedEnemies.every((en) => en.stats.hp <= 0);
          if (allDefeated) {
            setEnemyCharging(null);
            sound.playBadge();
            pushLog(uiLang === 'en' ? 'Victory! The entire horof was defeated!' : 'Vitória! Toda a horda foi derrotada!');
            const defeatDelay = isQuickWildVictory ? 650 : 1150;
            schedule(() => {
              setPveVfx(null);
              const summary = onBattleVictory(battle, updatedEnemies, Boolean(onCloseVictory), [...participatedRef.current]);
              if (summary && onCloseVictory) {
                const rewardParts = [
                  `+${summary.totalExp.toLocaleString()} EXP`,
                  `+$${summary.rewardMoney.toLocaleString()}`,
                ];
                if (summary.droppedItems && summary.droppedItems.length > 0) {
                  rewardParts.push(
                    `🎁 ${summary.droppedItems.map((d) => `${d.qty}× ${d.itemName}`).join(', ')}`
                  );
                }
                pushLog(uiLang === 'en' ? `🏆 Victory! ${rewardParts.join(' · ')}` : `🏆 Vitória! ${rewardParts.join(' · ')}`);
                summary.notifications.forEach((n) => pushLog(n));
                setVictorySummary(summary);
                scheduleVictoryAutoClose(isQuickWildVictory ? 1200 : 1800);
                setBusy(false);
              }
            }, defeatDelay);
            onDone(false, defeatDelay);
            return;
          }
          if (updatedEnemies[eIdx]?.stats.hp <= 0) {
            handleEnemyFaintTransition(updatedEnemies, eIdx, e.name);
          }
        }, impactDelay);
      }, zIntroMs);

      schedule(() => {
        if (!enemiesRef.current.every((en) => en.stats.hp <= 0)) {
          onDone(true, 0);
        }
      }, zIntroMs + (move.isZMove ? 1340 : 1100));
      return;
    }

    // Single target Semi-Invulnerable check
    const enemyInvuln =
      enemyChargingRef.current && enemyChargingRef.current.uid === e.uid
        ? enemyChargingRef.current.semiInvulnerable
        : null;
    if (!canHitSemiInvulnerable(move, enemyInvuln, atkAbility, e.ability)) {
      pushLog(uiLang === 'en' ? `${p.name} used ${move.name}, but ${e.name} avoided the move (out of reach)!` : `${p.name} usou ${move.name}, mas ${e.name} evitou o golpe fora de alcance!`);
      setPlayerLunge(true);
      schedule(() => setPlayerLunge(false), 320);
      if (move.effect === 'crash') {
        const crashDmg = Math.max(1, Math.floor(p.stats.maxHp * 0.5));
        schedule(() => {
          const nextHp = Math.max(0, p.stats.hp - crashDmg);
          const nextP = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, stats: { ...pk.stats, hp: nextHp } } : pk));
          partyRef.current = nextP;
          onUpdateParty(nextP);
          sound.playHit();
          pushLog(uiLang === 'en' ? `${p.name} missed the move and took ${crashDmg} damage!` : `${p.name} errou o golpe e sofreu ${crashDmg} de dano!`);
          if (nextHp <= 0) handlePlayerFaintTransition(nextP, p.name);
        }, 400);
      }
      onDone(true, 880);
      return;
    }

    // Single target Protect check (Phantom Force / Shadow Force & Z-Moves break Protect)
    if (enemyProtectRef.current && !move.isZMove && (twoTurnCfg?.bypassProtect || move.id === 'hyperspacefury')) {
      enemyProtectRef.current = false;
      enemyKingsShieldRef.current = false;
      pushLog(uiLang === 'en' ? `👻 ${move.name} broke through the protection of ${e.name}!` : `👻 ${move.name} atravessou a proteção de ${e.name}!`);
    } else if (enemyProtectRef.current) {
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'opp',
        targetSide: 'opp',
        event: { kind: 'protect', side: 'p2', targetSide: 'p2', moveType: 'Normal' },
      });
      schedule(() => setPveVfx(null), 700);
      pushLog(uiLang === 'en' ? `${e.name} blocked ${move.name} with protection!` : `${e.name} bloqueou ${move.name} com proteção!`);
      if (
        enemyKingsShieldRef.current &&
        doesMoveMakeContact(move, atkAbility) &&
        !protectsFromContactEffects(atkAbility, p.heldItem)
      ) {
        const dropped = applyStageChange(playerStagesRef.current, { atk: -2 });
        playerStagesRef.current = dropped;
        setPlayerStages(dropped);
        pushLog(uiLang === 'en' ? `The Attack of ${p.name} fell sharply because of King's Shield!` : `O Ataque de ${p.name} caiu drasticamente por causa do King's Shield!`);
      }
      if (move.effect === 'crash') {
        const crashDmg = Math.max(1, Math.floor(p.stats.maxHp * 0.5));
        schedule(() => {
          const nextHp = Math.max(0, p.stats.hp - crashDmg);
          const nextP = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, stats: { ...pk.stats, hp: nextHp } } : pk));
          partyRef.current = nextP;
          onUpdateParty(nextP);
          sound.playHit();
          pushLog(uiLang === 'en' ? `${p.name} crashed and took ${crashDmg} damage!` : `${p.name} bateu com tudo e sofreu ${crashDmg} de dano!`);
          if (nextHp <= 0) handlePlayerFaintTransition(nextP, p.name);
        }, 360);
      }
      onDone(true, 820);
      return;
    }

    const {
      damage: rawDmg,
      eff,
      crit,
      missed,
      makesContact,
      ignoresAbility,
      sheerForceActive,
      consumedResistBerry,
      moveType: resolvedMoveType,
    } = computeDamage(
      p,
      e,
      move,
      playerStagesRef.current,
      enemyStagesRef.current,
      isMegaRef.current,
      false,
      atkTypes,
      undefined,
      false,
      enemyInvuln
    );

    if (missed) {
      pushLog(uiLang === 'en' ? `${p.name} used ${move.name}, but the move missed!` : `${p.name} usou ${move.name}, mas o golpe errou!`);
      setPlayerLunge(true);
      schedule(() => setPlayerLunge(false), 320);
      const missVfxId = ++pveVfxIdRef.current;
      setPveVfx({
        id: missVfxId,
        attackerSide: 'me',
        targetSide: 'opp',
        event: {
          kind: 'miss',
          side: 'p1',
          targetSide: 'p2',
          moveId: move.id,
          moveName: move.name,
          moveType: resolvedMoveType,
          moveCategory: move.category,
        },
      });
      schedule(() => {
        setPveVfx((prev) => (prev?.id === missVfxId ? null : prev));
      }, 860);
      if (move.effect === 'crash') {
        const crashDmg = Math.max(1, Math.floor(p.stats.maxHp * 0.5));
        schedule(() => {
          const nextHp = Math.max(0, p.stats.hp - crashDmg);
          const nextP = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, stats: { ...pk.stats, hp: nextHp } } : pk));
          partyRef.current = nextP;
          onUpdateParty(nextP);
          const crashVfxId = ++pveVfxIdRef.current;
          setPveVfx({
            id: crashVfxId,
            attackerSide: 'me',
            targetSide: 'me',
            event: { kind: 'status', side: 'p1', targetSide: 'p1', statusAfter: 'none', damage: crashDmg },
          });
          setPlayerHitFlash(true);
          schedule(() => setPlayerHitFlash(false), 320);
          schedule(() => setPveVfx((prev) => (prev?.id === crashVfxId ? null : prev)), 650);
          sound.playHit();
          pushLog(uiLang === 'en' ? `${p.name} missed with a knee strike and took ${crashDmg} damage!` : `${p.name} errou a joelhada e sofreu ${crashDmg} de dano!`);
          if (nextHp <= 0) handlePlayerFaintTransition(nextP, p.name);
        }, 480);
      }
      onDone(true, 960);
      return;
    }

    // Immunity abilities on enemy target (Water Absorb / Volt Absorb / Flash Fire / Sap Sipper)
    const defAbility = e.ability || '';
    if (!ignoresAbility && move.category !== 'status' && eff > 0) {
      const absorbHeal =
        (resolvedMoveType === 'Water' && /(water absorb|dry skin)/i.test(defAbility)) ||
        (resolvedMoveType === 'Electric' && /volt absorb/i.test(defAbility));
      const elecBoost =
        resolvedMoveType === 'Electric' && /(lightning rod|motor drive)/i.test(defAbility);
      const fireImmune = resolvedMoveType === 'Fire' && /flash fire/i.test(defAbility);
      const grassBoost = resolvedMoveType === 'Grass' && /sap sipper/i.test(defAbility);
      const primalNullified =
        (resolvedMoveType === 'Water' && /desolate land/i.test(defAbility)) ||
        (resolvedMoveType === 'Fire' && /primordial sea/i.test(defAbility));
      if (absorbHeal || elecBoost || fireImmune || grassBoost || primalNullified) {
        revealEnemyAbility(e.uid);
        if (absorbHeal) {
          const healAmt = Math.max(1, Math.floor(e.stats.maxHp / 4));
          const updatedE = enemiesRef.current.map((en, i) =>
            i === eIdx ? { ...en, stats: { ...en.stats, hp: Math.min(en.stats.maxHp, en.stats.hp + healAmt) } } : en
          );
          enemiesRef.current = updatedE;
          setEnemies(updatedE);
          sound.playHeal();
          pushLog(uiLang === 'en' ? `${p.name} used ${move.name}, but ${defAbility} of ${e.name} absorbed and recovered ${healAmt} HP!` : `${p.name} usou ${move.name}, mas ${defAbility} de ${e.name} absorveu e recuperou ${healAmt} HP!`);
        } else if (elecBoost || grassBoost) {
          const delta = /motor drive/i.test(defAbility) ? { spe: 1 } : /lightning rod/i.test(defAbility) ? { spa: 1 } : { atk: 1 };
          const ns = applyStageChange(enemyStagesRef.current, delta);
          enemyStagesRef.current = ns;
          setEnemyStages(ns);
          sound.playShiny();
          pushLog(uiLang === 'en' ? `${p.name} used ${move.name}, but ${defAbility} of ${e.name} nullified the move and raised its stats!` : `${p.name} usou ${move.name}, mas ${defAbility} de ${e.name} anulou o golpe e elevou seus atributos!`);
        } else if (primalNullified) {
          pushLog(uiLang === 'en' ? `${p.name} used ${move.name}, but ${defAbility} of ${e.name} nullified the move!` : `${p.name} usou ${move.name}, mas ${defAbility} de ${e.name} anulou o golpe!`);
        } else {
          pushLog(uiLang === 'en' ? `${p.name} used ${move.name}, but Flash Fire of ${e.name} absorbed the fire!` : `${p.name} usou ${move.name}, mas Flash Fire de ${e.name} absorveu o fogo!`);
        }
        onDone(true, 760);
        return;
      }
    }

    // Golpe multi-hit canônico (ex.: Water Shuriken 2-5 acertos): soma os acertos e quebra Sturdy/Focus Sash.
    const multiHitCount = rollMultiHitCount(move, p, isMegaRef.current);
    // Focus Sash / Sturdy check on enemy target (canônico: multi-hit ativa no 1º acerto; os seguintes finalizam)
    let damage = multiHitCount > 1 ? Math.max(1, rawDmg * multiHitCount) : rawDmg;
    let enemySashConsumed = false;
    let enemySashNote = '';
    const eHasSturdy = !ignoresAbility && /sturdy/i.test(defAbility);
    const eHasSash = hasHeldItem(e.heldItem, 'focussash');
    const eHasBand = hasHeldItem(e.heldItem, 'focusband');
    const eFirstHitKos = rawDmg >= e.stats.hp && e.stats.hp === e.stats.maxHp;
    const eBandSaves = eFirstHitKos && !eHasSturdy && !eHasSash && eHasBand && multiHitCount <= 1 && Math.random() < 0.1;
    if (eBandSaves) {
      damage = Math.max(0, e.stats.hp - 1);
      enemySashNote = uiLang === 'en' ? `🛡️ ${e.name} held on at 1 HP thanks to Focus Band!` : `🛡️ ${e.name} resistiu por 1 HP graças a Focus Band!`;
    } else if (eFirstHitKos && (eHasSturdy || eHasSash)) {
      if (eHasSturdy) revealEnemyAbility(e.uid);
      if (eHasSash) revealEnemyItem(e.uid);
      if (multiHitCount <= 1) {
        damage = Math.max(0, e.stats.hp - 1);
        if (eHasSash && !eHasSturdy) enemySashConsumed = true;
        enemySashNote = uiLang === 'en' ? `🛡️ ${e.name} held on at 1 HP thanks to ${eHasSturdy ? 'Sturdy' : 'Focus Sash'}!` : `🛡️ ${e.name} resistiu por 1 HP graças a ${eHasSturdy ? 'Sturdy' : 'Focus Sash'}!`;
      } else {
        if (eHasSash && !eHasSturdy) enemySashConsumed = true;
        enemySashNote = uiLang === 'en' ? `🛡️ ${eHasSturdy ? 'Sturdy' : 'Focus Sash'} of ${e.name} activated, but the following hits finished it!` : `🛡️ ${eHasSturdy ? 'Sturdy' : 'Focus Sash'} de ${e.name} ativou, mas os acertos seguintes finalizaram!`;
      }
    }

    const actualDamage = Math.min(e.stats.hp, damage);
    const hasRecoil = move.effect === 'recoil' && actualDamage > 0 && !/(rock head|magic guard)/i.test(atkAbility);
    const hasLifeOrbRecoil =
      !move.isZMove &&
      !sheerForceActive &&
      actualDamage > 0 &&
      roomTurnsRef.current.magic <= 0 &&
      hasHeldItem(p.heldItem, 'lifeorb') &&
      !/magic guard/i.test(atkAbility);
    const contactProtected = protectsFromContactEffects(atkAbility, p.heldItem);
    const triggersContact = eff > 0 && makesContact && !contactProtected;
    const roughSkinHit = triggersContact && /rough skin|iron barbs/i.test(defAbility) && !/magic guard/i.test(atkAbility);
    const rockyHelmetHit = triggersContact && hasHeldItem(e.heldItem, 'rockyhelmet') && !/magic guard/i.test(atkAbility);
    const balloonPopEnemy = actualDamage > 0 && move.category !== 'status' && hasHeldItem(e.heldItem, 'airballoon');
    const policyHitEnemy = actualDamage > 0 && eff >= 2 && hasHeldItem(e.heldItem, 'weaknesspolicy');
    const isCrashImmune = move.effect === 'crash' && eff === 0;

    schedule(() => {
      setPlayerLunge(true);
      schedule(() => setPlayerLunge(false), move.isZMove ? 440 : 340);
      setPveVfx({
        id: ++pveVfxIdRef.current,
        attackerSide: 'me',
        targetSide: 'opp',
        event: {
          kind: 'attack',
          side: 'p1',
          targetSide: 'p2',
          moveId: move.id,
          moveName: move.name,
          moveType: resolvedMoveType,
          moveCategory: move.category,
        },
      });
      schedule(() => setPveVfx(null), move.isZMove ? 1320 : 920);

      schedule(() => {
        if (move.isZMove && eff > 0) {
          setScreenShake(true);
          schedule(() => setScreenShake(false), 500);
        }
        setEnemyHitFlash(true);
        schedule(() => setEnemyHitFlash(false), move.isZMove ? 440 : 380);

        if (move.isZMove || eff >= 2) sound.playSuperEffective();
        else sound.playHit();

        let nextEnemyHp = Math.max(0, e.stats.hp - actualDamage);
        let nextEnemyStatus = e.status;
        let nextEnemyItem = (consumedResistBerry || enemySashConsumed || balloonPopEnemy) ? undefined : e.heldItem;
        let nextEnemyMoves = e.moves;
        let enemyBerryNote = '';
        let rowapDmgToPlayer = 0;
        // Substitute absorve o dano (exceto sons)
        let subAbsorbedP = false;
        if (enemySubHpRef.current > 0 && actualDamage > 0 && !SOUND_SUB_BYPASS_PVE.has(move.id)) {
          subAbsorbedP = true;
          enemySubHpRef.current = Math.max(0, enemySubHpRef.current - actualDamage);
          nextEnemyHp = e.stats.hp;
          nextEnemyItem = e.heldItem;
          pushLog(enemySubHpRef.current > 0 ? uiLang === 'en' ? `🎭 The Substitute of ${e.name} absorbed the attack!` : `🎭 O Substitute de ${e.name} absorveu o ataque!` : uiLang === 'en' ? `🎭 The Substitute of ${e.name} shattered!` : `🎭 O Substitute de ${e.name} se despedaçou!`);
        }
        if (!subAbsorbedP && consumedResistBerry) enemyLastBerryRef.current = heldItemKey(consumedResistBerry);
        if (!subAbsorbedP && enemyEndureRef.current && nextEnemyHp <= 0) {
          nextEnemyHp = 1;
          pushLog(uiLang === 'en' ? `🛡️ ${e.name} endured the hit thanks to Endure and held on with 1 HP!` : `🛡️ ${e.name} aguentou o golpe graças a Endure e ficou com 1 HP!`);
        }
        if (!subAbsorbedP && actualDamage > 0) {
          if (move.category === 'physical') enemyDmgPhysTurnRef.current += actualDamage;
          else if (move.category === 'special') enemyDmgSpecTurnRef.current += actualDamage;
        }
        if (actualDamage > 0 && !subAbsorbedP) {
          if (!sheerForceActive && !(!ignoresAbility && /shield dust/i.test(defAbility))) {
            if (move.effect === 'burn' && nextEnemyStatus === 'none' && enemyScreensRef.current.safeguard <= 0 && !isStatusImmune('burn', e.types) && Math.random() < getSecondaryStatusChance(move.id) * graceMult) nextEnemyStatus = 'burn';
            if (move.effect === 'paralyze' && nextEnemyStatus === 'none' && enemyScreensRef.current.safeguard <= 0 && !isStatusImmune('paralyze', e.types) && Math.random() < getSecondaryStatusChance(move.id) * graceMult) nextEnemyStatus = 'paralyze';
            if (move.effect === 'poison' && nextEnemyStatus === 'none' && enemyScreensRef.current.safeguard <= 0 && !isStatusImmune('poison', e.types) && Math.random() < getSecondaryStatusChance(move.id) * graceMult) nextEnemyStatus = 'poison';
            if (move.effect === 'freeze' && nextEnemyStatus === 'none' && enemyScreensRef.current.safeguard <= 0 && !isStatusImmune('freeze', e.types) && Math.random() < getSecondaryStatusChance(move.id) * graceMult) nextEnemyStatus = 'freeze';
          }
          if (resolvedMoveType === 'Fire' && nextEnemyStatus === 'freeze') nextEnemyStatus = 'none';
          if (move.effect === 'confusion' && enemyScreensRef.current.safeguard <= 0 && !confusionTurnsRef.current[e.uid] && !/own tempo/i.test(defAbility) && Math.random() < getConfusionChance(move.id) * graceMult) {
            confusionTurnsRef.current[e.uid] = rollConfusionTurns(); tryCureConfusionBerry('opp', e.uid);
            pushLog(uiLang === 'en' ? `${e.name} became confused!` : `${e.name} ficou confuso!`);
          }
          if (move.effect === 'knock_off' && isRemovableItem(nextEnemyItem)) nextEnemyItem = undefined;
          // Magician: golpe de contato rouba o item do alvo (se o usuário estiver sem item)
          if (
            /magician/i.test(atkAbility) &&
            doesMoveMakeContact(move, atkAbility) &&
            nextEnemyHp > 0 &&
            !p.heldItem &&
            isRemovableItem(nextEnemyItem)
          ) {
            const stolenItem = nextEnemyItem;
            nextEnemyItem = undefined;
            const nextPartyMag = partyRef.current.map((pk, i) => (i === activeIdxRef.current ? { ...pk, heldItem: stolenItem } : pk));
            partyRef.current = nextPartyMag;
            onUpdateParty(nextPartyMag);
            pushLog(uiLang === 'en' ? `🎩 Magician of ${p.name} stole ${stolenItem} of ${e.name}!` : `🎩 Magician de ${p.name} roubou ${stolenItem} de ${e.name}!`);
          }
        }

        if (!subAbsorbedP && nextEnemyHp > 0 && nextEnemyItem) {
          const eBKey = heldItemKey(nextEnemyItem);
          const bDefE = BERRY_MAP[eBKey];
          const curesStatusE = Boolean(bDefE) && nextEnemyStatus !== 'none' && (bDefE!.cureStatus === 'all' || bDefE!.cureStatus === nextEnemyStatus || (bDefE!.cureStatus === 'poison' && nextEnemyStatus === 'toxic'));
          const curesConfE = Boolean(bDefE) && (bDefE!.cureStatus === 'all' || bDefE!.cureStatus === 'confusion') && Boolean(confusionTurnsRef.current[e.uid]);
          if (bDefE?.cureStatus && (curesStatusE || curesConfE)) {
            if (curesStatusE) nextEnemyStatus = 'none';
            if (curesConfE) delete confusionTurnsRef.current[e.uid];
            nextEnemyItem = undefined;
            enemyLastBerryRef.current = eBKey;
            enemyBerryNote = uiLang === 'en' ? `🍒 ${e.name} ate ${bDefE.name} and recovered!` : `🍒 ${e.name} comeu ${bDefE.name} e se recuperou!`;
          } else if ((eBKey === 'sitrusberry' || eBKey === 'oranberry') && nextEnemyHp <= Math.floor(e.stats.maxHp * 0.5)) {
            const healAmt = eBKey === 'sitrusberry' ? Math.max(20, Math.floor(e.stats.maxHp * 0.25)) : 20;
            nextEnemyHp = Math.min(e.stats.maxHp, nextEnemyHp + healAmt);
            nextEnemyItem = undefined;
            enemyLastBerryRef.current = eBKey;
            enemyBerryNote = uiLang === 'en' ? `🍒 ${e.name} ate ${bDefE?.name || 'Berry'} and recovered +${healAmt} HP!` : `🍒 ${e.name} comeu ${bDefE?.name || 'Berry'} e recuperou +${healAmt} HP!`;
          } else if (['figyberry', 'iappaberry', 'aguavberry', 'wikiberry', 'magoberry'].includes(eBKey) && nextEnemyHp <= Math.floor(e.stats.maxHp * (/gluttony/i.test(defAbility) ? 0.5 : 0.25))) {
            const healAmt = Math.max(1, Math.floor(e.stats.maxHp * 0.25));
            nextEnemyHp = Math.min(e.stats.maxHp, nextEnemyHp + healAmt);
            nextEnemyItem = undefined;
            enemyLastBerryRef.current = eBKey;
            enemyBerryNote = uiLang === 'en' ? `🍒 ${e.name} ate ${bDefE?.name || 'Berry'} and recovered +${healAmt} HP!` : `🍒 ${e.name} comeu ${bDefE?.name || 'Berry'} e recuperou +${healAmt} HP!`;
          } else if (['liechiberry', 'ganlonberry', 'salacberry', 'petayaberry', 'apicotberry'].includes(eBKey) && nextEnemyHp <= Math.floor(e.stats.maxHp * 0.25)) {
            nextEnemyItem = undefined;
            enemyLastBerryRef.current = eBKey;
            const pinchStatE = (eBKey === 'liechiberry' ? 'atk' : eBKey === 'ganlonberry' ? 'def' : eBKey === 'salacberry' ? 'spe' : eBKey === 'petayaberry' ? 'spa' : 'spd') as 'atk' | 'def' | 'spa' | 'spd' | 'spe';
            const nsPinchE = applyStageChange(enemyStagesRef.current, { [pinchStatE]: 1 });
            enemyStagesRef.current = nsPinchE;
            setEnemyStages(nsPinchE);
            enemyBerryNote = uiLang === 'en' ? `🌶️ ${e.name} ate ${bDefE?.name || 'Berry'}! ${pinchStatE.toUpperCase()} rose (+1)!` : `🌶️ ${e.name} comeu ${bDefE?.name || 'Berry'}! ${pinchStatE.toUpperCase()} subiu (+1)!`;
          } else if (eBKey === 'keeberry' && move.category === 'physical') {
            nextEnemyItem = undefined;
            enemyLastBerryRef.current = eBKey;
            const nsKeeE = applyStageChange(enemyStagesRef.current, { def: 1, spd: 1 });
            enemyStagesRef.current = nsKeeE;
            setEnemyStages(nsKeeE);
            enemyBerryNote = uiLang === 'en' ? `🍒 ${e.name} ate Kee Berry! Defense and Sp. Defense rose (+1)!` : `🍒 ${e.name} comeu Kee Berry! Defesa e Sp. Defesa subiram (+1)!`;
          } else if (eBKey === 'marangaberry' && move.category === 'special') {
            nextEnemyItem = undefined;
            enemyLastBerryRef.current = eBKey;
            const nsMarE = applyStageChange(enemyStagesRef.current, { def: 1, spd: 1 });
            enemyStagesRef.current = nsMarE;
            setEnemyStages(nsMarE);
            enemyBerryNote = uiLang === 'en' ? `🍓 ${e.name} ate Maranga Berry! Defense and Sp. Defense rose (+1)!` : `🍓 ${e.name} comeu Maranga Berry! Defesa e Sp. Defesa subiram (+1)!`;
          } else if (eBKey === 'rowapberry' && move.category === 'special') {
            nextEnemyItem = undefined;
            enemyLastBerryRef.current = eBKey;
            rowapDmgToPlayer = Math.max(1, Math.floor(e.stats.maxHp / 8));
            enemyBerryNote = uiLang === 'en' ? `🍇 ${e.name} ate Rowap Berry!` : `🍇 ${e.name} comeu Rowap Berry!`;
          } else if (eBKey === 'absorbbulb' && resolvedMoveType === 'Water') {
            nextEnemyItem = undefined;
            const nsBulbE = applyStageChange(enemyStagesRef.current, { spa: 1 });
            enemyStagesRef.current = nsBulbE;
            setEnemyStages(nsBulbE);
            enemyBerryNote = uiLang === 'en' ? `💡 Absorb Bulb of ${e.name} raised Sp. Atk (+1)!` : `💡 Absorb Bulb de ${e.name} elevou o Sp. Atk (+1)!`;
          } else if (eBKey === 'luminousmoss' && resolvedMoveType === 'Bug') {
            nextEnemyItem = undefined;
            const nsMossE = applyStageChange(enemyStagesRef.current, { spd: 1 });
            enemyStagesRef.current = nsMossE;
            setEnemyStages(nsMossE);
            enemyBerryNote = uiLang === 'en' ? `✨ Luminous Moss of ${e.name} raised Sp. Defense (+1)!` : `✨ Luminous Moss de ${e.name} elevou a Sp. Defesa (+1)!`;
          } else if (eBKey === 'starfberry' && nextEnemyHp <= Math.floor(e.stats.maxHp * 0.25)) {
            nextEnemyItem = undefined;
            enemyLastBerryRef.current = eBKey;
            const starStatsE = ['atk', 'def', 'spa', 'spd', 'spe'] as const;
            const pickE = starStatsE[Math.floor(Math.random() * starStatsE.length)];
            const nsStarE = applyStageChange(enemyStagesRef.current, { [pickE]: 2 });
            enemyStagesRef.current = nsStarE;
            setEnemyStages(nsStarE);
            enemyBerryNote = uiLang === 'en' ? `⭐ ${e.name} ate Starf Berry! ${pickE.toUpperCase()} rose sharply (+2)!` : `⭐ ${e.name} comeu Starf Berry! ${pickE.toUpperCase()} subiu muito (+2)!`;
          } else if (eBKey === 'leppaberry' && e.moves.some((m) => m.pp <= 0)) {
            nextEnemyItem = undefined;
            enemyLastBerryRef.current = eBKey;
            nextEnemyMoves = e.moves.map((m) => (m.pp <= 0 ? { ...m, pp: Math.min(m.maxPp, m.pp + 10) } : m));
            enemyBerryNote = uiLang === 'en' ? `🍒 ${e.name} ate Leppa Berry and restored PP!` : `🍒 ${e.name} comeu Leppa Berry e restaurou PP!`;
          } else if (eBKey === 'enigmaberry' && eff >= 2) {
            const healAmt = Math.max(1, Math.floor(e.stats.maxHp * 0.25));
            nextEnemyHp = Math.min(e.stats.maxHp, nextEnemyHp + healAmt);
            nextEnemyItem = undefined;
            enemyLastBerryRef.current = eBKey;
            enemyBerryNote = uiLang === 'en' ? `🍒 ${e.name} ate Enigma Berry and recovered +${healAmt} HP!` : `🍒 ${e.name} comeu Enigma Berry e recuperou +${healAmt} HP!`;
          }
        }

        const updatedEnemies = enemiesRef.current.map((item, i) =>
          i === eIdx ? { ...item, stats: { ...item.stats, hp: nextEnemyHp }, status: nextEnemyStatus, heldItem: nextEnemyItem, moves: nextEnemyMoves } : item
        );
        enemiesRef.current = updatedEnemies;
        setEnemies(updatedEnemies);

        if (enemyBerryNote) pushLog(enemyBerryNote);
        if (!subAbsorbedP && balloonPopEnemy) pushLog(uiLang === 'en' ? `🎈 O Air Balloon of ${e.name} popped!` : `🎈 O Air Balloon de ${e.name} estourou!`);
        if (!subAbsorbedP && policyHitEnemy && nextEnemyHp > 0) {
          const nsPolE = applyStageChange(enemyStagesRef.current, { atk: 2, spa: 2 });
          enemyStagesRef.current = nsPolE;
          setEnemyStages(nsPolE);
          const noPolicyE = enemiesRef.current.map((en, i) => (i === eIdx ? { ...en, heldItem: undefined } : en));
          enemiesRef.current = noPolicyE;
          setEnemies(noPolicyE);
          pushLog(uiLang === 'en' ? `📜 ${e.name} activated Weakness Policy! Attack and Sp. Atk rose sharply (+2)!` : `📜 ${e.name} ativou a Weakness Policy! Ataque e Sp. Atk subiram muito (+2)!`);
        }

        // Battle Bond do jogador (espelho PvP, sem tocar no motor PvP): Ash-Greninja ao derrubar
        if (p.speciesId === 658 && /battle bond/i.test(atkAbility) && p.formId !== 10117 && nextEnemyHp <= 0 && actualDamage > 0) {
          const sp658 = POKEMON_SPECIES.find((s) => s.id === 658);
          if (sp658) {
            const boosted = calculateStats(sp658, p.level, p.ivs, p.evs, p.nature, { atk: 50, spa: 50, spe: 10 });
            const lostHpBB = Math.max(0, p.stats.maxHp - p.stats.hp);
            const curP = partyRef.current[pIdx];
            const transformedBB = { ...curP, formId: 10117, battleBondActive: true, stats: { ...boosted, hp: Math.max(1, boosted.maxHp - lostHpBB) } } as PokemonInstance;
            const npBB = partyRef.current.map((pk, i) => (i === pIdx ? transformedBB : pk));
            partyRef.current = npBB;
            onUpdateParty(npBB);
            pushLog(uiLang === 'en' ? `💧🔥 Battle Bond activated! ${p.name} synced and became Ash-Greninja!` : `💧🔥 Battle Bond ativado! ${p.name} sincronizou e virou Ash-Greninja!`);
          }
        }

        // Rowap Berry do defensor: devolve 1/8 do HP dele ao jogador atacante
        if (rowapDmgToPlayer > 0) {
          const nextPartyRowap = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, stats: { ...pk.stats, hp: Math.max(0, pk.stats.hp - rowapDmgToPlayer) } } : pk));
          partyRef.current = nextPartyRowap;
          onUpdateParty(nextPartyRowap);
          pushLog(uiLang === 'en' ? `🍇 Rowap Berry of ${e.name} hurt ${p.name} (-${rowapDmgToPlayer} HP)!` : `🍇 Rowap Berry de ${e.name} feriu ${p.name} (-${rowapDmgToPlayer} HP)!`);
          if (nextPartyRowap[pIdx].stats.hp <= 0) {
            handlePlayerFaintTransition(nextPartyRowap, p.name);
            onDone(false, 1200);
            return;
          }
        }

        // Eject Button / Red Card do defensor inimigo (espelho PvP; selvagem sem banco = não dispara)
        if (!subAbsorbedP && nextEnemyHp > 0 && actualDamage > 0 && roomTurnsRef.current.magic <= 0) {
          if (hasHeldItem(nextEnemyItem, 'ejectbutton') && enemiesRef.current.some((en, i) => i !== eIdx && en.stats.hp > 0)) {
            const noEjectE = enemiesRef.current.map((en, i) => (i === eIdx ? { ...en, heldItem: undefined } : en));
            enemiesRef.current = noEjectE;
            setEnemies(noEjectE);
            pushLog(uiLang === 'en' ? `🔘 Eject Button of ${e.name} forced a switch!` : `🔘 Eject Button de ${e.name} forçou a troca!`);
            const piv = enemyPivotRetarget();
            if (piv === 'fainted') { onDone(false, 900); return; }
          } else if (hasHeldItem(nextEnemyItem, 'redcard') && partyRef.current.some((pk, i) => i !== pIdx && pk.stats.hp > 0 && !pk.isEgg)) {
            const noRedE = enemiesRef.current.map((en, i) => (i === eIdx ? { ...en, heldItem: undefined } : en));
            enemiesRef.current = noRedE;
            setEnemies(noRedE);
            pushLog(uiLang === 'en' ? `🟥 Red Card of ${e.name} forced out ${p.name}!` : `🟥 Red Card de ${e.name} expulsou ${p.name}!`);
            setForcedSwitch(true);
            setShowSwitch(true);
            setBusy(false);
            onDone(false, 900);
            return;
          }
        }

        // Apply secondary stage / drain / flinch effects
        if (actualDamage > 0) {
          if (!sheerForceActive && !(!ignoresAbility && /shield dust/i.test(defAbility))) {
            if (move.effect === 'flinch' && !/inner focus/i.test(defAbility) && nextEnemyHp > 0 && Math.random() < getFlinchChance(move.id) * graceMult) {
              enemyFlinchRef.current = true;
            }
            if (!sheerForceActive && !/inner focus/i.test(defAbility) && nextEnemyHp > 0 && actualDamage > 0 && roomTurnsRef.current.magic <= 0 && hasHeldItem(p.heldItem, 'kingsrock', 'razorfang') && Math.random() < 0.1 * graceMult) {
              enemyFlinchRef.current = true;
            }
            const _pfid = (move.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            if ((_pfid === 'firefang' || _pfid === 'icefang' || _pfid === 'thunderfang') && !sheerForceActive && !/inner focus/i.test(defAbility) && nextEnemyHp > 0 && Math.random() < 0.1 * graceMult) {
              enemyFlinchRef.current = true;
            }
            if (move.effect === 'drop_atk' && nextEnemyHp > 0 && Math.random() < getSecondaryDropChance(move.id, move.effect) * graceMult) {
              const ns = applyStageChange(enemyStagesRef.current, { atk: -1 });
              enemyStagesRef.current = ns;
              setEnemyStages(ns);
            }
            if (move.effect === 'drop_def' && nextEnemyHp > 0 && Math.random() < getSecondaryDropChance(move.id, move.effect) * graceMult) {
              const ns = applyStageChange(enemyStagesRef.current, { def: -1 });
              enemyStagesRef.current = ns;
              setEnemyStages(ns);
            }
            if (move.effect === 'drop_spd' && nextEnemyHp > 0 && Math.random() < getSecondaryDropChance(move.id, move.effect) * graceMult) {
              const ns = applyStageChange(enemyStagesRef.current, { spd: -1 });
              enemyStagesRef.current = ns;
              setEnemyStages(ns);
            }
            if (move.effect === 'drop_spa' && nextEnemyHp > 0 && Math.random() < getSecondaryDropChance(move.id, move.effect) * graceMult) {
              const ns = applyStageChange(enemyStagesRef.current, { spa: -1 });
              enemyStagesRef.current = ns;
              setEnemyStages(ns);
            }
            if (move.effect === 'drop_spe' && nextEnemyHp > 0 && Math.random() < getSecondaryDropChance(move.id, move.effect) * graceMult) {
              const ns = applyStageChange(enemyStagesRef.current, { spe: -1 });
              enemyStagesRef.current = ns;
              setEnemyStages(ns);
            }
            if (move.effect === 'buff_atk_chance' && Math.random() < getAtkBuffChance(move.id) * graceMult) {
              const ns = applyStageChange(playerStagesRef.current, { atk: 1 });
              playerStagesRef.current = ns;
              setPlayerStages(ns);
            }
          }
          if (move.effect === 'drop_self_spa') {
            const ns = applyStageChange(playerStagesRef.current, { spa: -2 });
            playerStagesRef.current = ns;
            setPlayerStages(ns);
          }
          if (move.effect === 'drop_self_atk') {
            const ns = applyStageChange(playerStagesRef.current, { atk: -1, def: -1 });
            playerStagesRef.current = ns;
            setPlayerStages(ns);
          }
          if (move.effect === 'drop_self_def_spd') {
            const ns = applyStageChange(playerStagesRef.current, { def: -1, spd: -1 });
            playerStagesRef.current = ns;
            setPlayerStages(ns);
          }
          if (move.effect === 'drop_self_def_spd_spe') {
            const ns = applyStageChange(playerStagesRef.current, { def: -1, spd: -1, spe: -1 });
            playerStagesRef.current = ns;
            setPlayerStages(ns);
          }
          if (move.effect === 'drop_self_spe') {
            const ns = applyStageChange(playerStagesRef.current, { spe: -1 });
            playerStagesRef.current = ns;
            setPlayerStages(ns);
          }
          if (move.effect === 'drain') {
            const rootMult = heldItemKey(p.heldItem) === 'bigroot' ? 1.3 : 1;
            const drainAmt = Math.max(1, Math.floor(actualDamage * (move.id === 'oblivionwing' ? 0.75 : 0.5) * rootMult));
            const drainedParty = partyRef.current.map((pk, idx) =>
              idx === pIdx ? { ...pk, stats: { ...pk.stats, hp: Math.min(pk.stats.maxHp, pk.stats.hp + drainAmt) } } : pk
            );
            partyRef.current = drainedParty;
            onUpdateParty(drainedParty);
          }
          if (move.category !== 'status' && actualDamage > 0 && heldItemKey(p.heldItem) === 'shellbell') {
            const sbHeal = Math.max(1, Math.floor(actualDamage / 8));
            const sbParty = partyRef.current.map((pk, idx) =>
              idx === pIdx ? { ...pk, stats: { ...pk.stats, hp: Math.min(pk.stats.maxHp, pk.stats.hp + sbHeal) } } : pk
            );
            partyRef.current = sbParty;
            onUpdateParty(sbParty);
            pushLog(uiLang === 'en' ? `🔔 ${p.name} recovered ${sbHeal} HP with Shell Bell!` : `🔔 ${p.name} recuperou ${sbHeal} HP com Shell Bell!`);
          }
        }

        const effNote = eff >= 2 ? tr('battle.log.effSuper') : eff > 0 && eff < 1 ? tr('battle.log.effResist') : eff === 0 ? tr('battle.log.effNone') : '';
        if (eff === 0 && /levitate/i.test(defAbility) && !ignoresAbility) revealEnemyAbility(e.uid);
        if (eff === 0 && hasHeldItem(e.heldItem, 'airballoon')) revealEnemyItem(e.uid);
        pushLog(`${tr('battle.log.dealtDamage', { name: p.name, move: move.name, dmg: actualDamage })}${crit ? tr('battle.log.crit') : ''}${effNote}${multiHitCount > 1 ? tr('battle.log.multiHit', { n: multiHitCount }) : ''}`);
        if (consumedResistBerry) pushLog(uiLang === 'en' ? `🍒 ${e.name} ate ${consumedResistBerry} and reduced the damage!` : `🍒 ${e.name} comeu ${consumedResistBerry} e reduziu o dano!`);
        if (enemySashNote) pushLog(enemySashNote);

        // Apply contact effects against player (Rough Skin / Iron Barbs / Rocky Helmet / Static / Flame Body / Effect Spore / Gooey)
        if (triggersContact) {
          let pHp = partyRef.current[pIdx]?.stats.hp ?? 0;
          let pSt = partyRef.current[pIdx]?.status ?? 'none';
          if (pHp > 0 && roughSkinHit) {
            revealEnemyAbility(e.uid);
            const chip = Math.max(1, Math.floor(p.stats.maxHp / 8));
            pHp = Math.max(0, pHp - chip);
            pushLog(uiLang === 'en' ? `${p.name} took ${chip} damage from ${defAbility}!` : `${p.name} sofreu ${chip} de dano por ${defAbility}!`);
          }
          if (pHp > 0 && rockyHelmetHit) {
            revealEnemyItem(e.uid);
            const chip = Math.max(1, Math.floor(p.stats.maxHp / 6));
            pHp = Math.max(0, pHp - chip);
            pushLog(uiLang === 'en' ? `${p.name} took ${chip} damage from Rocky Helmet!` : `${p.name} sofreu ${chip} de dano pelo Rocky Helmet!`);
          }
          if (pHp > 0 && pSt === 'none') {
            if (/static/i.test(defAbility) && !isStatusImmune('paralyze', atkTypes) && Math.random() < 0.3) {
              revealEnemyAbility(e.uid);
              pSt = 'paralyze';
              pushLog(uiLang === 'en' ? `⚡ Static of ${e.name} paralyzed ${p.name}!` : `⚡ Static de ${e.name} paralisou ${p.name}!`);
            } else if (/flame body/i.test(defAbility) && !isStatusImmune('burn', atkTypes) && Math.random() < 0.3) {
              revealEnemyAbility(e.uid);
              pSt = 'burn';
              pushLog(uiLang === 'en' ? `🔥 Flame Body of ${e.name} burned ${p.name}!` : `🔥 Flame Body de ${e.name} queimou ${p.name}!`);
            } else if (/effect spore/i.test(defAbility) && !atkTypes.includes('Grass') && !/overcoat/i.test(atkAbility) && Math.random() < 0.3) {
              const roll = Math.random();
              const chosen: StatusCondition = roll < 0.34 ? 'sleep' : roll < 0.67 ? 'paralyze' : 'poison';
              if (!isStatusImmune(chosen, atkTypes)) {
                revealEnemyAbility(e.uid);
                pSt = chosen;
                if (chosen === 'sleep') sleepTurnsRef.current[p.uid] = 1 + Math.floor(Math.random() * 3);
                pushLog(uiLang === 'en' ? `🍄 Effect Spore applied ${chosen} on ${p.name}!` : `🍄 Effect Spore aplicou ${chosen} em ${p.name}!`);
              }
            } else if (/poison point/i.test(defAbility) && !isStatusImmune('poison', atkTypes) && Math.random() < 0.3) {
              revealEnemyAbility(e.uid);
              pSt = 'poison';
              pushLog(uiLang === 'en' ? `☠️ Poison Point of ${e.name} poisoned ${p.name}!` : `☠️ Poison Point de ${e.name} envenenou ${p.name}!`);
            }
          }
          if (pHp > 0 && /gooey/i.test(defAbility)) {
            revealEnemyAbility(e.uid);
            const ns = applyStageChange(playerStagesRef.current, { spe: -1 });
            playerStagesRef.current = ns;
            setPlayerStages(ns);
            pushLog(uiLang === 'en' ? `💧 Gooey lowered the Speed of ${p.name}!` : `💧 Gooey reduziu a Velocidade de ${p.name}!`);
          }
          if (pHp > 0 && /cursed body/i.test(defAbility) && Math.random() < 0.3) {
            revealEnemyAbility(e.uid);
            playerDisabledRef.current = { moveId: move.id, turns: 4 };
            pushLog(uiLang === 'en' ? `👻 Cursed Body of ${e.name} disabled ${move.name} of ${p.name} for 4 turns!` : `👻 Cursed Body de ${e.name} desabilitou ${move.name} de ${p.name} por 4 turnos!`);
          }
          if (/perish body/i.test(defAbility)) {
            revealEnemyAbility(e.uid);
            if (perishPlayerRef.current === 0) perishPlayerRef.current = 3;
            if (perishEnemyRef.current === 0) perishEnemyRef.current = 3;
            pushLog(uiLang === 'en' ? `🎵 Perish Body cursed ${p.name} e ${e.name} (3 turns)!` : `🎵 Perish Body amaldiçoou ${p.name} e ${e.name} (3 turnos)!`);
          }
          if (pHp !== (partyRef.current[pIdx]?.stats.hp ?? pHp) || pSt !== (partyRef.current[pIdx]?.status ?? pSt)) {
            const contactP = partyRef.current.map((pk, idx) =>
              idx === pIdx ? { ...pk, stats: { ...pk.stats, hp: pHp }, status: pSt } : pk
            );
            partyRef.current = contactP;
            onUpdateParty(contactP);
          }
        }

        // Aprisionamento parcial (espelho PvP): Wrap/Fire Spin/Whirlpool/Sand Tomb/Infestation/Bind/Thousand Waves
        if ((move.effect === 'trap' || TRAP_MOVE_IDS_PVE.has(move.id)) && nextEnemyHp > 0 && enemySubHpRef.current <= 0) {
          const trapTurnsP = move.id === 'thousandwaves' ? 3 : heldItemKey(p.heldItem) === 'gripclaw' ? 5 : 4 + Math.floor(Math.random() * 2);
          enemyTrapRef.current = { turns: trapTurnsP, sourceItem: p.heldItem };
          pushLog(uiLang === 'en' ? `🌀 ${e.name} became trapped for ${trapTurnsP} turns!` : `🌀 ${e.name} ficou preso por ${trapTurnsP} turnos!`);
        }

        // Emergency Exit / Wimp Out do inimigo (espelho PvP): troca forçada ao cruzar 50% HP
        if (
          nextEnemyHp > 0 &&
          nextEnemyHp + actualDamage > e.stats.maxHp / 2 &&
          nextEnemyHp <= e.stats.maxHp / 2 &&
          /emergency exit|wimp out/i.test(defAbility) &&
          enemiesRef.current.some((en, i) => i !== eIdx && en.stats.hp > 0)
        ) {
          pushLog(uiLang === 'en' ? `🚨 ${defAbility} of ${e.name} forced a switch!` : `🚨 ${defAbility} de ${e.name} forçou a troca!`);
          enemyPivotRetarget();
        }

        if (isCrashImmune) {
          const crashDmg = Math.max(1, Math.floor(p.stats.maxHp * 0.5));
          const nextHp = Math.max(0, partyRef.current[pIdx].stats.hp - crashDmg);
          const nextP = partyRef.current.map((pk, i) => (i === pIdx ? { ...pk, stats: { ...pk.stats, hp: nextHp } } : pk));
          partyRef.current = nextP;
          onUpdateParty(nextP);
          pushLog(uiLang === 'en' ? `${p.name} crashed with no effect and took ${crashDmg} damage!` : `${p.name} bateu sem efeito e sofreu ${crashDmg} de dano!`);
          if (nextHp <= 0) {
            handlePlayerFaintTransition(nextP, p.name);
            return;
          }
        }

        if (nextEnemyHp <= 0) {
          handleEnemyFaintTransition(updatedEnemies, eIdx, e.name);
          return;
        }

        if (partyRef.current[pIdx]?.stats.hp <= 0) {
          handlePlayerFaintTransition(partyRef.current, p.name);
          return;
        }

        if (hasRecoil || hasLifeOrbRecoil) {
          schedule(() => {
            const latestP = partyRef.current[pIdx];
            if (latestP && latestP.stats.hp > 0) {
              const recoilDmg = hasRecoil
                ? Math.max(
                    1,
                    move.id === 'struggle'
                      ? Math.floor(latestP.stats.maxHp / 4)
                      : Math.floor(actualDamage * 0.33)
                  )
                : 0;
              const orbDmg = hasLifeOrbRecoil ? Math.max(1, Math.floor(latestP.stats.maxHp / 10)) : 0;
              const totalSelf = recoilDmg + orbDmg;
              const nextPHp = Math.max(0, latestP.stats.hp - totalSelf);
              const nextP = partyRef.current.map((pk, idx) =>
                idx === pIdx ? { ...pk, stats: { ...pk.stats, hp: nextPHp } } : pk
              );
              partyRef.current = nextP;
              onUpdateParty(nextP);
              setPveVfx({
                id: ++pveVfxIdRef.current,
                attackerSide: 'me',
                targetSide: 'me',
                event: { kind: 'status', side: 'p1', targetSide: 'p1', statusAfter: 'none', damage: totalSelf },
              });
              setPlayerHitFlash(true);
              schedule(() => setPlayerHitFlash(false), 320);
              schedule(() => setPveVfx(null), 650);
              sound.playHit();
              if (recoilDmg > 0) pushLog(uiLang === 'en' ? `${p.name} took ${recoilDmg} recoil damage!` : `${p.name} sofreu ${recoilDmg} de dano de recuo!`);
              if (orbDmg > 0) pushLog(uiLang === 'en' ? `${p.name} lost ${orbDmg} HP from Life Orb!` : `${p.name} perdeu ${orbDmg} HP pelo Life Orb!`);
              if (nextPHp <= 0) {
                handlePlayerFaintTransition(nextP, p.name);
              }
            }
          }, 420);
        }

        // Golpes suicidas (Final Gambit/Explosion) desmaiam o usuário no PvE
        const selfKoP = move.id === 'finalgambit' || move.id === 'explosion' || move.id === 'selfdestruct' || move.id === 'mistyexplosion';
        if (selfKoP) {
          const nextPko = partyRef.current.map((pk, idx) => (idx === pIdx ? { ...pk, stats: { ...pk.stats, hp: 0 } } : pk));
          partyRef.current = nextPko;
          onUpdateParty(nextPko);
          pushLog(uiLang === 'en' ? `💥 ${p.name} sacrificed itself with ${move.name} and fainted!` : `💥 ${p.name} se sacrificou com ${move.name} e desmaiou!`);
          handlePlayerFaintTransition(nextPko, p.name);
          return;
        }
      }, impactDelay);
    }, zIntroMs);

    const totalWait = zIntroMs + (move.isZMove ? 1340 : 1080) + ((hasRecoil || hasLifeOrbRecoil) ? 280 : 0);
    schedule(() => {
      const targetAlive = (enemiesRef.current[eIdx]?.stats.hp || 0) > 0;
      const playerAlive = (partyRef.current[pIdx]?.stats.hp || 0) > 0;
      if (targetAlive && playerAlive) {
        onDone(true, 0);
      }
    }, totalWait);
  };

  const handleUseMove = (move: Move, baseMoveId?: string) => {
    if (busy || victorySummary || enemy.stats.hp <= 0 || player.stats.hp <= 0) return;
    const isPlayerTurn2 = Boolean(playerChargingRef.current && playerChargingRef.current.uid === player.uid);
    if (isPlayerTurn2 && move.id !== playerChargingRef.current!.move.id) {
      pushLog(uiLang === 'en' ? `${player.name} must finish ${playerChargingRef.current!.move.name}!` : `${player.name} precisa finalizar ${playerChargingRef.current!.move.name}!`);
      return;
    }
    if (!isPlayerTurn2 && !move.isZMove && move.id !== 'struggle' && move.pp <= 0) {
      pushLog(uiLang === 'en' ? `${move.name} is out of PP!` : `${move.name} está sem PP!`);
      return;
    }
    playerDmgPhysTurnRef.current = 0;
    playerDmgSpecTurnRef.current = 0;
    enemyDmgPhysTurnRef.current = 0;
    enemyDmgSpecTurnRef.current = 0;
    if (move.id === 'fakeout' && playerTurnsOnFieldRef.current > 0) {
      pushLog(uiLang === 'en' ? `${player.name} used Fake Out, but failed!` : `${player.name} usou Fake Out, mas falhou!`);
      return;
    }
    if (!isPlayerTurn2 && !move.isZMove && move.id !== 'struggle' && playerDisabledRef.current?.moveId === move.id) {
      pushLog(uiLang === 'en' ? `🚫 ${move.name} is disabled for ${player.name}! Choose another move.` : `🚫 ${move.name} está desabilitado para ${player.name}! Escolha outro golpe.`);
      return;
    }
    setZArmed(false);
    if (!isPlayerTurn2 && battle.mode !== 'pvp') setCommandView('root');
    setBusy(true);
    playerProtectRef.current = false;
    playerKingsShieldRef.current = false;
    enemyProtectRef.current = false;
    enemyKingsShieldRef.current = false;
    playerFlinchRef.current = false;
    enemyFlinchRef.current = false;
    if (move.effect !== 'protect' && move.effect !== 'king_shield') playerProtectCountRef.current = 0;

    const effPlayerStats = getEffectiveStats(player, isMegaRef.current);
    const effEnemyStats = getEffectiveStats(enemy, false);
    const pAb = getEffectiveAbility(player, isMegaRef.current);
    const eAb = getEffectiveAbility(enemy, false);
    const weatherNow = getEffectiveWeather();
    const weatherSpeedMult = (ab: string) =>
      (/chlorophyll/i.test(ab) && weatherNow === 'sun') ||
      (/swift swim/i.test(ab) && weatherNow === 'rain') ||
      (/sand rush/i.test(ab) && weatherNow === 'sand')
        ? 2
        : 1;
    const quickFeetOn = (mon: PokemonInstance, ab: string) => /quick feet/i.test(ab) && mon.status !== 'none';
    const pSpe = Math.floor(
      effPlayerStats.spe *
        stageMult(playerStagesRef.current.spe) *
        (player.status === 'paralyze' && !quickFeetOn(player, pAb) ? 0.5 : 1) *
        weatherSpeedMult(pAb) *
        (quickFeetOn(player, pAb) ? 1.5 : 1) *
        (playerTailwindRef.current > 0 ? 2 : 1)
    );
    const eSpe = Math.floor(
      effEnemyStats.spe *
        stageMult(enemyStagesRef.current.spe) *
        (enemy.status === 'paralyze' && !quickFeetOn(enemy, eAb) ? 0.5 : 1) *
        weatherSpeedMult(eAb) *
        (quickFeetOn(enemy, eAb) ? 1.5 : 1) *
        (enemyTailwindRef.current > 0 ? 2 : 1)
    );
    const enemyBest = pickBestEnemyMove(enemy, player);
    const orderPriority = (m: Move, atkAb: string, atk: PokemonInstance) => {
      const heldWorks = roomTurnsRef.current.magic <= 0 && !/klutz/i.test(atkAb);
      // Lagging Tail / Full Incense: sempre por último (prioridade -6)
      if (heldWorks && hasHeldItem(atk.heldItem, 'laggingtail', 'fullincense')) return -6;
      let pr = m.priority || 0;
      if (/prankster/i.test(atkAb) && m.category === 'status') pr += 1;
      if (/gale wings/i.test(atkAb) && m.type === 'Flying' && atk.stats.hp >= atk.stats.maxHp) pr += 1;
      // Custap Berry: +1 de prioridade ao cair para ≤25% HP (consumida ao disparar)
      if (heldWorks && hasHeldItem(atk.heldItem, 'custapberry') && atk.stats.hp <= atk.stats.maxHp * 0.25) {
        pr += 1;
        if (atk.uid === player.uid) playerCustapArmedRef.current = true;
        else if (atk.uid === enemy.uid) enemyCustapArmedRef.current = true;
      }
      // Quick Claw: 20% de agir antes (golpe que causa dano)
      if (heldWorks && m.category !== 'status' && hasHeldItem(atk.heldItem, 'quickclaw') && Math.random() < 0.2) pr += 0.1;
      return pr;
    };
    const pPriority = orderPriority(move, pAb, player);
    const ePriority = enemyBest ? orderPriority(enemyBest, eAb, enemy) : 0;
    const playerFirst =
      pPriority !== ePriority
        ? pPriority > ePriority
        : roomTurnsRef.current.trick > 0
        ? pSpe !== eSpe
          ? pSpe < eSpe
          : Math.random() < 0.5
        : pSpe !== eSpe
        ? pSpe > eSpe
        : Math.random() < 0.5;

    const finishTurnWithDoT = () => {
      playerTurnsOnFieldRef.current += 1;
      enemyTurnsOnFieldRef.current += 1;
      runEndOfTurnStatus((bothAlive) => {
        if (bothAlive && !enemiesRef.current.every((en) => en.stats.hp <= 0)) {
          setBusy(false);
        }
      });
    };

    if (playerRechargeRef.current === player.uid) {
      playerRechargeRef.current = null;
      pushLog(uiLang === 'en' ? `😵 ${player.name} is recharging!` : `😵 ${player.name} está recarregando!`);
      schedule(() => {
        executeEnemyAttack((playerAlive, delayNext = 0) => {
          if (!playerAlive) return;
          schedule(finishTurnWithDoT, delayNext);
        });
      }, 650);
      return;
    }

    // Truant (espelho PvP): vadio a cada dois turnos em campo
    if (!isPlayerTurn2 && /truant/i.test(pAb) && playerTurnsOnFieldRef.current % 2 === 1) {
      pushLog(uiLang === 'en' ? `🥱 ${player.name} is loafing (Truant) and did not attack!` : `🥱 ${player.name} está vadiando (Truant) e não atacou!`);
      schedule(() => {
        executeEnemyAttack((playerAlive, delayNext = 0) => {
          if (!playerAlive) return;
          schedule(finishTurnWithDoT, delayNext);
        });
      }, 650);
      return;
    }

    if (move.recharge && !move.isZMove) playerRechargeRef.current = player.uid;

    const tryPivotSwitch = (enemyAlreadyAttacked: boolean) => {
      const hasBench = partyRef.current.some((pk, i) => pk.stats.hp > 0 && !pk.isEgg && i !== activeIdxRef.current);
      if (!hasBench) return false;
      pushLog(uiLang === 'en' ? `${player.name} withdrew to switch Pokémon!` : `${player.name} recuou para trocar de Pokémon!`);
      pivotPendingRef.current = enemyAlreadyAttacked ? 'after' : 'before';
      setForcedSwitch(true);
      setShowSwitch(true);
      setBusy(false);
      return true;
    };

    if (playerFirst) {
      executePlayerAttack(
        move,
        (enemyAlive, delayNext = 0) => {
          if (!enemyAlive) return;
          // Dancer do inimigo copia a dança do jogador antes do ataque dele (espelho PvP)
          if (DANCE_MOVE_IDS_PVE.has(move.id) && /dancer/i.test(eAb) && (enemiesRef.current[enemyIdxRef.current]?.stats.hp || 0) > 0) {
            pushLog(uiLang === 'en' ? `💃 Dancer of ${enemy.name} copied ${move.name}!` : `💃 Dancer de ${enemy.name} copiou ${move.name}!`);
            schedule(() => {
              executeEnemyAttack((copyPlayerAlive, copyDelay = 0) => {
                if (!copyPlayerAlive) return;
                schedule(() => {
                  executeEnemyAttack((playerAlive, delayAfter = 0) => {
                    if (!playerAlive) return;
                    schedule(finishTurnWithDoT, delayAfter);
                  });
                }, copyDelay);
              }, ALL_MOVES[move.id], true);
            }, delayNext);
            return;
          }
          if (move.effect === 'pivot' || move.effect === 'baton_pass') {
            schedule(() => {
              if (!tryPivotSwitch(false)) schedule(finishTurnWithDoT, 0);
            }, delayNext);
            return;
          }
          schedule(() => {
            executeEnemyAttack((playerAlive, delayAfter = 0) => {
              if (!playerAlive) return;
              schedule(finishTurnWithDoT, delayAfter);
            });
          }, delayNext);
        },
        baseMoveId
      );
    } else {
      executeEnemyAttack((playerAlive, delayNext = 0) => {
        if (!playerAlive) return;
        // Dancer do jogador copia a dança do inimigo antes do próprio golpe (espelho PvP)
        if (enemyBest && DANCE_MOVE_IDS_PVE.has(enemyBest.id) && /dancer/i.test(pAb)) {
          pushLog(uiLang === 'en' ? `💃 Dancer of ${player.name} copied ${enemyBest.name}!` : `💃 Dancer de ${player.name} copiou ${enemyBest.name}!`);
          schedule(() => {
            executePlayerAttack(ALL_MOVES[enemyBest.id], (copyEnemyAlive, copyDelay = 0) => {
              if (!copyEnemyAlive) return;
              schedule(() => {
                executePlayerAttack(
                  move,
                  (enemyAlive, delayAfter = 0) => {
                    if (!enemyAlive) return;
                    if (move.effect === 'pivot' || move.effect === 'baton_pass') {
                      schedule(() => {
                        if (!tryPivotSwitch(true)) schedule(finishTurnWithDoT, 0);
                      }, delayAfter);
                      return;
                    }
                    schedule(finishTurnWithDoT, delayAfter);
                  },
                  baseMoveId
                );
              }, copyDelay);
            }, undefined, { dancerCopy: true });
          }, delayNext);
          return;
        }
        schedule(() => {
          executePlayerAttack(
            move,
            (enemyAlive, delayAfter = 0) => {
              if (!enemyAlive) return;
              if (move.effect === 'pivot' || move.effect === 'baton_pass') {
                schedule(() => {
                  if (!tryPivotSwitch(true)) schedule(finishTurnWithDoT, 0);
                }, delayAfter);
                return;
              }
              schedule(finishTurnWithDoT, delayAfter);
            },
            baseMoveId
          );
        }, delayNext);
      });
    }
  };

  const handleMega = () => {
    if (!canMega || busy || playerChargingRef.current) return;
    setBusy(true);
    sound.playShiny();
    setPlayerMegaMorph(true);
    setPveVfx({
      id: ++pveVfxIdRef.current,
      attackerSide: 'me',
      targetSide: 'me',
      event: {
        kind: 'mega',
        side: 'p1',
        targetSide: 'p1',
        moveName: playerSpecies?.megaName || (uiLang === 'en' ? 'Mega Evolution' : 'Mega Evolução'),
        moveType: activePlayerTypes[0] || 'Normal',
      },
    });
    pushLog(uiLang === 'en' ? `⚡ ${player.name} is Mega Evolving into ${playerSpecies?.megaName || 'Mega Form'}!` : `⚡ ${player.name} está Mega Evoluindo para ${playerSpecies?.megaName || 'Mega Forma'}!`);
    schedule(() => {
      setIsMega(true);
      isMegaRef.current = true;
      applyEntryAbility(partyRef.current[activeIdxRef.current], true);
    }, 520);
    schedule(() => {
      setPlayerMegaMorph(false);
      setPveVfx(null);
      setBusy(false);
    }, 1280);
  };

  const [captureStage, setCaptureStage] = useState<
    'idle' | 'throwing' | 'absorbed' | 'wobble1' | 'wobble2' | 'wobble3' | 'success' | 'escaped'
  >('idle');

  // Turno de item/Poké Bola/berry também é turno: conta tempo em campo e roda o fim de turno
  // (ticks de veneno/queimadura, clima, Leftovers etc. — não só em turnos de golpe)
  const finishItemTurn = () => {
    playerTurnsOnFieldRef.current += 1;
    enemyTurnsOnFieldRef.current += 1;
    runEndOfTurnStatus((bothAlive) => {
      if (bothAlive && !enemiesRef.current.every((en) => en.stats.hp <= 0)) {
        setBusy(false);
      }
    });
  };

  const handleUseBall = (ballId: string) => {
    if (busy || battle.mode === 'trainer' || battle.mode === 'gym' || battle.mode === 'pvp') return;
    setShowBag(false);
    setCommandView('root');
    setBusy(true);
    onConsumeItem(ballId);
    setPokeballThrown(ballId);
    sound.playBallThrow();

    const sp = POKEMON_SPECIES.find((s) => s.id === enemy.speciesId);
    const spTypes = sp?.types ?? [];
    const ULTRA_BEAST_IDS = new Set([793, 795, 796, 798, 803, 804, 805]);
    let mult = 1;
    if (ballId === 'masterball') mult = 100;
    else if (ballId === 'ultraball') mult = 2.0;
    else if (ballId === 'greatball') mult = 1.5;
    else if (ballId === 'diveball') mult = battle.terrain === 'water' ? 3.5 : 1;
    else if (ballId === 'netball') mult = spTypes.some((t) => t === 'Water' || t === 'Bug') ? 3.5 : 1;
    else if (ballId === 'nestball') mult = Math.max(1, (41 - enemy.level) / 10);
    else if (ballId === 'quickball') mult = playerTurnsOnFieldRef.current === 0 ? 5 : 1;
    else if (ballId === 'timerball') mult = Math.min(4, 1 + playerTurnsOnFieldRef.current * 0.3);
    else if (ballId === 'repeatball') mult = caughtSpeciesIds.includes(enemy.speciesId) ? 3.5 : 1;
    else if (ballId === 'duskball') { const ph = getDayPhase(); mult = ph === 'night' || ph === 'dusk' ? 3 : 1; }
    else if (ballId === 'beastball') mult = ULTRA_BEAST_IDS.has(enemy.speciesId) ? 5 : 0.1;
    const statusMult =
      enemy.status === 'sleep' || enemy.status === 'freeze'
        ? 1.4
        : enemy.status !== 'none'
        ? 1.2
        : 1;
    const hasCatchingCharm = (inventory.find((i) => i.id === 'catchingcharm')?.count || 0) > 0;
    const charmMult = hasCatchingCharm ? 1.15 : 1;
    const baseRate = sp?.catchRate || 45;
    const hpFactor = (3 * enemy.stats.maxHp - 2 * enemy.stats.hp) / (3 * enemy.stats.maxHp);
    const chance =
      ballId === 'masterball'
        ? 1
        : Math.min(0.92, Math.max(0.015, (hpFactor * baseRate * mult * statusMult * charmMult) / 255));

    const ballName = inventory.find((i) => i.id === ballId)?.name || 'Poké Ball';
    pushLog(uiLang === 'en' ? `You threw a ${ballName}!` : `Você arremessou uma ${ballName}!`);
    setCaptureStage('throwing');

    // Sync with 60fps TrainerThrowCanvas: 0-230ms windup, 230-330ms whip release, 330-780ms parabolic flight
    schedule(() => {
      setCaptureStage('absorbed');
      sound.playHit();

      schedule(() => {
        setCaptureStage('wobble1');
        sound.playBallWobble();

        schedule(() => {
          setCaptureStage('wobble2');
          sound.playBallWobble();

          schedule(() => {
            setCaptureStage('wobble3');
            sound.playBallWobble();

            schedule(() => {
              const success = ballId === 'masterball' || Math.random() <= chance;
              if (success) {
                setCaptureStage('success');
                sound.playCatchSuccess();
                pushLog(uiLang === 'en' ? `Success! ${enemy.name} was caught!` : `Sucesso! ${enemy.name} foi capturado!`);
                schedule(() => {
                  setPokeballThrown(null);
                  setCaptureStage('idle');
                  const defeatedOthers = enemiesRef.current.filter(
                    (en, idx) => idx !== enemyIdxRef.current && en.stats.hp <= 0
                  );
                  const caughtMon = ballId === 'healball' || ballId === 'luxuryball'
                    ? {
                        ...enemy,
                        ...(ballId === 'healball' ? { stats: { ...enemy.stats, hp: enemy.stats.maxHp }, status: 'none' as const } : {}),
                        ...(ballId === 'luxuryball' ? { friendship: 220 } : {}),
                      }
                    : enemy;
                  onCatchPokemon(caughtMon, defeatedOthers, [...participatedRef.current]);
                }, 900);
              } else {
                setCaptureStage('escaped');
                sound.playHit();
                pushLog(tr('battle.log.catchEscape', { name: enemy.name }));
                schedule(() => {
                  setPokeballThrown(null);
                  setCaptureStage('idle');
                  executeEnemyAttack((alive) => {
                    if (!alive) return; finishItemTurn();
                  });
                }, 800);
              }
            }, 600);
          }, 550);
        }, 550);
      }, 450);
    }, 780);
  };

  const handleUsePotion = (itemId: string) => {
    if (busy) return;
    const pot = POTION_HEAL_MAP[itemId];
    const activePk = partyRef.current[activeIdxRef.current];
    const itemName = inventory.find((i) => i.id === itemId)?.name || itemId;
    if (!pot || !activePk) return;
    // Guardas canônicas: sem efeito = não consome nem gasta o turno
    if (pot.revivePct) {
      if (activePk.stats.hp > 0) { pushLog(uiLang === 'en' ? `${itemName} has no effect: ${activePk.name} is not fainted.` : `${itemName} não tem efeito: ${activePk.name} não está desmaiado.`); return; }
    } else if (activePk.stats.hp <= 0) {
      pushLog(uiLang === 'en' ? `${activePk.name} is fainted! Use a Revive or switch Pokémon.` : `${activePk.name} está desmaiado! Use um Revive ou troque de Pokémon.`);
      return;
    } else if (pot.cure) {
      const matches = pot.cure === 'all' ? activePk.status !== 'none' : activePk.status === pot.cure || (pot.cure === 'poison' && activePk.status === 'toxic');
      if (!matches) { pushLog(uiLang === 'en' ? `${itemName} has no effect on ${activePk.name}.` : `${itemName} não tem efeito em ${activePk.name}.`); return; }
    } else if (pot.ppOne || pot.ppUpStages) {
      if (!activePk.moves.some((m) => movePpEligible(pot, m))) { pushLog(uiLang === 'en' ? `No move of ${activePk.name} needs ${itemName}.` : `Nenhum golpe de ${activePk.name} precisa de ${itemName}.`); return; }
    } else if (pot.ppAll) {
      if (!activePk.moves.some((m) => movePpEligible(pot, m))) { pushLog(uiLang === 'en' ? `The PP of ${activePk.name} are already full.` : `Os PP de ${activePk.name} já estão cheios.`); return; }
    } else if (pot.full || pot.fullHpOnly) {
      if (activePk.stats.hp >= activePk.stats.maxHp && (pot.fullHpOnly || activePk.status === 'none')) {
        pushLog(uiLang === 'en' ? `${activePk.name} is already perfect.` : `${activePk.name} já está perfeito.`);
        return;
      }
    } else if (activePk.stats.hp >= activePk.stats.maxHp) {
      pushLog(uiLang === 'en' ? `${activePk.name} already has full HP.` : `${activePk.name} já está com o HP cheio.`);
      return;
    }
    setShowBag(false);
    if (battle.mode !== 'pvp') setCommandView('root');
    setBusy(true);
    onConsumeItem(itemId);
    sound.playHeal();
    const updated = partyRef.current.map((pk, idx) => {
      if (idx !== activeIdxRef.current) return pk;
      if (pot.revivePct) {
        return { ...pk, status: 'none' as const, stats: { ...pk.stats, hp: Math.max(1, Math.floor(pk.stats.maxHp * (pot.revivePct / 100))) } };
      }
      if (pot.cure) {
        delete toxicCountersRef.current[pk.uid];
        delete sleepTurnsRef.current[pk.uid];
        return { ...pk, status: 'none' as const };
      }
      if (pot.ppAll) {
        return { ...pk, moves: pk.moves.map((m) => ({ ...m, pp: pot.ppAll === 'full' ? m.maxPp : Math.min(m.maxPp, m.pp + (pot.ppAll as number)) })) };
      }
      if (pot.ppOne || pot.ppUpStages) {
        // Em batalha o alvo é o golpe mais gasto (PP Up: o primeiro golpe que ainda aceita estágio)
        let targetIdx = pk.moves.findIndex((m) => movePpEligible(pot, m));
        if (pot.ppOne) {
          let worst = Infinity;
          pk.moves.forEach((m, i) => {
            if (!movePpEligible(pot, m)) return;
            const frac = m.maxPp > 0 ? m.pp / m.maxPp : 0;
            if (frac < worst) { worst = frac; targetIdx = i; }
          });
        }
        return {
          ...pk,
          moves: pk.moves.map((m, i) => {
            if (i !== targetIdx) return m;
            if (pot.ppUpStages) {
              const base = moveBaseMaxPp(m);
              const delta = Math.min(Math.floor(base * 0.2) * pot.ppUpStages, Math.floor(base * 1.6) - m.maxPp);
              return { ...m, maxPp: m.maxPp + delta, pp: Math.min(m.maxPp + delta, m.pp + delta) };
            }
            return { ...m, pp: pot.ppOne === 'full' ? m.maxPp : Math.min(m.maxPp, m.pp + (pot.ppOne as number)) };
          }),
        };
      }
      if (pot.full) {
        delete toxicCountersRef.current[pk.uid];
        delete sleepTurnsRef.current[pk.uid];
        return { ...pk, status: 'none' as const, stats: { ...pk.stats, hp: pk.stats.maxHp } };
      }
      if (pot.fullHpOnly) {
        return { ...pk, stats: { ...pk.stats, hp: pk.stats.maxHp } };
      }
      const heal = pot.hp ?? 0;
      return { ...pk, stats: { ...pk.stats, hp: Math.min(pk.stats.maxHp, pk.stats.hp + heal) } };
    });
    partyRef.current = updated;
    onUpdateParty(updated);
    pushLog(uiLang === 'en' ? `You used ${itemName} on ${player.name}!` : `Você usou ${itemName} em ${player.name}!`);
    schedule(() => {
      executeEnemyAttack((alive) => {
        if (!alive) return; finishItemTurn();
      });
    }, 680);
  };

  const handleUseBerryInBattle = (berryId: string) => {
    const def = BERRY_MAP[berryId];
    if (busy || !def) return;
    const activePkBerry = partyRef.current[activeIdxRef.current];
    if (!activePkBerry || activePkBerry.stats.hp <= 0) {
      pushLog(uiLang === 'en' ? 'There is no active Pokémon to use the berry on.' : 'Não há Pokémon ativo para usar a berry.');
      return;
    }
    const hpFracBerry = activePkBerry.stats.hp / Math.max(1, activePkBerry.stats.maxHp);
    const pinchStatByBerry: Record<string, 'atk' | 'def' | 'spa' | 'spd' | 'spe'> = {
      liechiberry: 'atk', ganlonberry: 'def', salacberry: 'spe', petayaberry: 'spa', apicotberry: 'spd',
    };
    if (berryId === 'persimberry') {
      if (!confusionTurnsRef.current[activePkBerry.uid]) {
        pushLog(uiLang === 'en' ? `${activePkBerry.name} is not confused.` : `${activePkBerry.name} não está confuso.`);
        return;
      }
      setShowBag(false);
      if (battle.mode !== 'pvp') setCommandView('root');
      setBusy(true);
      onConsumeItem(berryId);
      sound.playHeal();
      delete confusionTurnsRef.current[activePkBerry.uid];
      pushLog(uiLang === 'en' ? `🍒 ${activePkBerry.name} ate Persim Berry and cured the confusion!` : `🍒 ${activePkBerry.name} comeu Persim Berry e curou a confusão!`);
      schedule(() => {
        executeEnemyAttack((alive) => {
          if (!alive) return; finishItemTurn();
        });
      }, 680);
      return;
    }
    if (berryId in pinchStatByBerry) {
      if (hpFracBerry > 0.25) {
        pushLog(uiLang === 'en' ? `${def.name} only works at low HP (≤25%).` : `${def.name} só faz efeito com HP baixo (≤25%).`);
        return;
      }
    } else if (berryId === 'keeberry' || berryId === 'marangaberry' || berryId === 'rowapberry') {
      pushLog(uiLang === 'en' ? `${def.name} only works when held in battle.` : `${def.name} só funciona segurada em batalha.`);
      return;
    } else if ((def.healPct || def.healHp) && activePkBerry.stats.hp >= activePkBerry.stats.maxHp) {
      pushLog(uiLang === 'en' ? `${activePkBerry.name} already has full HP.` : `${activePkBerry.name} já está com o HP cheio.`);
      return;
    } else if (def.cureStatus && def.cureStatus !== 'confusion') {
      const cureMatches = def.cureStatus === 'all' ? activePkBerry.status !== 'none' : activePkBerry.status === def.cureStatus || (def.cureStatus === 'poison' && activePkBerry.status === 'toxic');
      if (!cureMatches) {
        pushLog(uiLang === 'en' ? `${def.name} has no effect on ${activePkBerry.name}.` : `${def.name} não tem efeito em ${activePkBerry.name}.`);
        return;
      }
    } else if (def.restorePp && !activePkBerry.moves.some((m) => m.pp < m.maxPp)) {
      pushLog(uiLang === 'en' ? `The PP of ${activePkBerry.name} are already full.` : `Os PP de ${activePkBerry.name} já estão cheios.`);
      return;
    }
    setShowBag(false);
    if (battle.mode !== 'pvp') setCommandView('root');
    setBusy(true);
    onConsumeItem(berryId);
    sound.playHeal();

    let note = uiLang === 'en' ? `${player.name} ate ${def.name}!` : `${player.name} comeu ${def.name}!`;
    const updated = partyRef.current.map((pk, idx) => {
      if (idx !== activeIdxRef.current) return pk;
      let nextHp = pk.stats.hp;
      let nextStatus = pk.status;
      let nextMoves = pk.moves;
      if (def.healPct) {
        const healAmt = Math.max(15, Math.floor(pk.stats.maxHp * def.healPct));
        nextHp = Math.min(pk.stats.maxHp, pk.stats.hp + healAmt);
        note += ` +${healAmt} HP.`;
      } else if (def.healHp) {
        nextHp = Math.min(pk.stats.maxHp, pk.stats.hp + def.healHp);
        note += ` +${def.healHp} HP.`;
      }
      if (def.cureStatus === 'all' && pk.status !== 'none') {
        nextStatus = 'none';
        delete toxicCountersRef.current[pk.uid];
        delete sleepTurnsRef.current[pk.uid];
        note += uiLang === 'en' ? ' Status cured!' : ' Status curado!';
      } else if (def.cureStatus && (pk.status === def.cureStatus || (def.cureStatus === 'poison' && pk.status === 'toxic'))) {
        nextStatus = 'none';
        delete toxicCountersRef.current[pk.uid];
        delete sleepTurnsRef.current[pk.uid];
        note += uiLang === 'en' ? ' Status cured!' : ' Status curado!';
      }
      if (def.restorePp) {
        nextMoves = pk.moves.map((m) => ({ ...m, pp: Math.min(m.maxPp, m.pp + def.restorePp!) }));
        note += uiLang === 'en' ? ` +${def.restorePp} PP on its moves!` : ` +${def.restorePp} PP nos golpes!`;
      }
      return { ...pk, stats: { ...pk.stats, hp: nextHp }, status: nextStatus, moves: nextMoves };
    });

    if (berryId === 'starfberry') {
      const nextSt = applyStageChange(playerStagesRef.current, { atk: 2 });
      playerStagesRef.current = nextSt;
      setPlayerStages(nextSt);
      note += uiLang === 'en' ? ' Ataque rose sharply!' : ' Ataque subiu drasticamente!';
    }

    const pinchStatManual = pinchStatByBerry[berryId];
    if (pinchStatManual && hpFracBerry <= 0.25) {
      const nsPinchManual = applyStageChange(playerStagesRef.current, { [pinchStatManual]: 1 });
      playerStagesRef.current = nsPinchManual;
      setPlayerStages(nsPinchManual);
      note += uiLang === 'en' ? ` ${pinchStatManual.toUpperCase()} rose (+1)!` : ` ${pinchStatManual.toUpperCase()} subiu (+1)!`;
    }

    partyRef.current = updated;
    onUpdateParty(updated);
    pushLog(`🍒 ${note}`);
    schedule(() => {
      executeEnemyAttack((alive) => {
        if (!alive) return; finishItemTurn();
      });
    }, 760);
  };

  const effPlayerStats = getEffectiveStats(player, isMega);
  const zMove = resolveZMoveForSet(player.heldItem, activePlayerTypes, player.moves, effPlayerStats.atk > effPlayerStats.spa);
  const isArenaPvP = battle.mode === 'pvp' || battle.mode === 'gym';
  const stageVisualReady = arenaBgLoaded || arenaImgError;

  const isChargingTurn2 = Boolean(playerChargingState && playerChargingState.uid === player.uid && player.stats.hp > 0);
  const allMovesOutOfPp = player.moves.length === 0 || player.moves.every((m) => m.pp <= 0);
  const alivePartyCount = party.filter((p) => p.stats.hp > 0 && !p.isEgg).length;
  const playerHpPct = Math.round((player.stats.hp / Math.max(1, player.stats.maxHp)) * 100);
  const isMultiOnField = battle.mode === 'horde' || Boolean(battle.isDouble);
  const enemySpeciesMeta = POKEMON_SPECIES.find((s) => s.id === enemy.speciesId);
  const playerStatusUi = getStatusUi(player.status);
  const canFleeBattle = (battle.mode === 'wild' || battle.mode === 'horde') && !isChargingTurn2;

  /**
   * Fuga PvE (Gen 7): Smoke Ball equipado ou Run Away garantem a fuga.
   * Senão, chance pela Velocidade efetiva + bônus por tentativa falha;
   * falhar consome o turno (o inimigo ataca). Shadow Tag/Arena Trap/Magnet Pull
   * prendem quem não tiver imunidade de tipo/Levitate (Exceto garantias acima).
   */
  const attemptFlee = () => {
    if (!canFleeBattle || busy) return;
    const p = partyRef.current[activeIdxRef.current] || player;
    const eList = enemiesRef.current.filter((en) => en.stats.hp > 0);
    const e = enemiesRef.current[enemyIdxRef.current] || enemy;
    if (!p || !e) return;
    sound.playClick();
    const pAbility = getEffectiveAbility(p, isMegaRef.current);
    const guaranteed = /run away/i.test(pAbility) || hasHeldItem(p.heldItem, 'smokeball');
    if (!guaranteed) {
      const pTypes = p.types || [];
      const pFlyingOrLevitate = pTypes.includes('Flying') || /levitate/i.test(pAbility);
      const trapped = eList.some((en) => {
        const ea = en.ability || '';
        if (/shadow tag/i.test(ea)) return !pTypes.includes('Ghost');
        if (/arena trap/i.test(ea)) return !pTypes.includes('Ghost') && !pFlyingOrLevitate;
        if (/magnet pull/i.test(ea)) return pTypes.includes('Steel');
        return false;
      });
      if (trapped) {
        pushLog(uiLang === 'en' ? 'Cannot flee — the enemy captured your Pokémon!' : 'Não consegue fugir — o inimigo capturou seu Pokémon!');
        setBusy(true);
        schedule(() => {
          executeEnemyAttack((alive) => {
            if (!alive) return; finishItemTurn();
          });
        }, 760);
        return;
      }
      const pSpe = Math.max(
        1,
        Math.floor(getEffectiveStats(p, isMegaRef.current).spe * stageMult(playerStagesRef.current.spe))
      );
      const eSpe = Math.max(
        1,
        ...eList.map((en) =>
          Math.floor(getEffectiveStats(en, false).spe * stageMult(enemyStagesRef.current.spe))
        )
      );
      const rawChance = Math.floor((pSpe * 128) / eSpe) + 30 * fleeAttemptsRef.current;
      const success = rawChance >= 256 || Math.random() * 256 < rawChance;
      if (!success) {
        fleeAttemptsRef.current += 1;
        pushLog(uiLang === 'en' ? 'Could not flee!' : 'Não conseguiu fugir!');
        setBusy(true);
        schedule(() => {
          executeEnemyAttack((alive) => {
            if (!alive) return; finishItemTurn();
          });
        }, 760);
        return;
      }
    }
    fleeAttemptsRef.current = 0;
    onFlee();
  };

  const bagBallItems = (battle.mode === 'wild' || battle.mode === 'horde' || battle.mode === 'boss') && !battle.noCatch
    ? inventory.filter((i) => i.category === 'ball' && i.count > 0)
    : [];
  const bagPotionItems = inventory.filter((i) => i.category === 'potion' && i.count > 0);
  const bagBerryItems = inventory.filter(
    (i) => i.category === 'berry' && i.count > 0 && BERRY_MAP[i.id] && !BERRY_MAP[i.id].evStat && !BERRY_MAP[i.id].resistType
  );
  const bagFlatEntries: { kind: 'ball' | 'potion' | 'berry'; item: Item }[] = [
    ...bagBallItems.map((item) => ({ kind: 'ball' as const, item })),
    ...bagPotionItems.map((item) => ({ kind: 'potion' as const, item })),
    ...bagBerryItems.map((item) => ({ kind: 'berry' as const, item })),
  ];

  const handleSwitchToIndex = (idx: number) => {
    const pk = party[idx];
    if (!pk || pk.isEgg || pk.stats.hp <= 0 || idx === activeIdx) return;
    // Trapping (espelho PvP): troca voluntária bloqueada (pivot/faint forçado escapam)
    if (!pivotPendingRef.current) {
      if (playerTrapRef.current && playerTrapRef.current.turns > 0) {
        pushLog(uiLang === 'en' ? `🌀 ${party[activeIdx]?.name || 'Your Pokémon'} is trapped and cannot switch!` : `🌀 ${party[activeIdx]?.name || 'Seu Pokémon'} está preso e não pode trocar!`);
        return;
      }
      const curMon = party[activeIdx];
      const trapper = enemiesRef.current.find((en) => {
        if (en.stats.hp <= 0 || !curMon) return false;
        const ea = en.ability || '';
        if (/shadow tag/i.test(ea)) return !curMon.types.includes('Ghost');
        if (/arena trap/i.test(ea)) return isMonGrounded(curMon, isMegaRef.current) && !curMon.types.includes('Ghost');
        if (/magnet pull/i.test(ea)) return isMonGrounded(curMon, isMegaRef.current) && curMon.types.includes('Steel');
        return false;
      });
      if (trapper) {
        pushLog(uiLang === 'en' ? `🚫 ${trapper.ability} of ${trapper.name} prevents switching!` : `🚫 ${trapper.ability} de ${trapper.name} impede a troca!`);
        return;
      }
    }
    const outgoingIdxPursuit = activeIdx;
    const outgoingSubHpBefore = playerSubHpRef.current;
    sound.playClick();
    setPveVfx(null);
    setPlayerCharging(null);
    fleeAttemptsRef.current = 0;
    setActiveIdx(idx);
    activeIdxRef.current = idx;
    setIsMega(false);
    isMegaRef.current = false;
    setZArmed(false);
    const zeroStages = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
    setPlayerStages(zeroStages);
    playerStagesRef.current = zeroStages;
    playerProtectRef.current = false;
    playerKingsShieldRef.current = false;
    playerFlinchRef.current = false;
    playerProtectCountRef.current = 0;
    playerDisabledRef.current = null;
    playerTrapRef.current = null;
    playerLastBerryRef.current = null;
    if (pendingBatonPassPlayerRef.current) {
      const bpSnap = pendingBatonPassPlayerRef.current;
      pendingBatonPassPlayerRef.current = null;
      playerStagesRef.current = { ...bpSnap.stages };
      setPlayerStages({ ...bpSnap.stages });
      playerSubHpRef.current = bpSnap.sub;
      perishPlayerRef.current = bpSnap.perish;
    }
    const outgoing = party[activeIdx];
    if (outgoing) {
      delete toxicCountersRef.current[outgoing.uid];
      delete sleepTurnsRef.current[outgoing.uid];
      delete confusionTurnsRef.current[outgoing.uid];
      delete leechSeedRef.current[outgoing.uid];
      delete rampageRef.current[outgoing.uid];
      delete choiceLockRef.current[outgoing.uid];
      rageConfuseRef.current.delete(outgoing.uid);
      delete infatuatedRef.current[outgoing.uid];
      perishPlayerRef.current = 0;
      playerSubHpRef.current = 0;
      if (playerRechargeRef.current === outgoing.uid) playerRechargeRef.current = null;
    }
    setShowSwitch(false);
    if (battle.mode !== 'pvp') setCommandView('root');
    pushLog(tr('battle.log.switchIn', { name: pk.name }));
    const entryHaz = resolveEntryHazards(pk, enemyHazardsRef.current);
    if (entryHaz.absorbedToxicSpikes) enemyHazardsRef.current = { ...enemyHazardsRef.current, toxicSpikes: 0 };
    entryHaz.logs.forEach((line) => pushLog(line));
    let entryMon = entryHaz.mon;
    if (pendingWishPlayerRef.current && !entryHaz.fainted) {
      pendingWishPlayerRef.current = false;
      entryMon = { ...entryHaz.mon, stats: { ...entryHaz.mon.stats, hp: entryHaz.mon.stats.maxHp }, status: 'none' as const };
      delete toxicCountersRef.current[pk.uid];
      delete sleepTurnsRef.current[pk.uid];
      pushLog(uiLang === 'en' ? `✨ Healing Wish healed ${pk.name} completely!` : `✨ Healing Wish curou ${pk.name} completamente!`);
    }
    if (entryMon.stats.hp !== pk.stats.hp || entryMon.status !== pk.status) {
      const hazParty = partyRef.current.map((it, i) => (i === idx ? entryMon : it));
      partyRef.current = hazParty;
      onUpdateParty(hazParty);
    }
    if (entryHaz.fainted) {
      handlePlayerFaintTransition(partyRef.current, pk.name);
      return;
    }
    if (entryHaz.speDrop) {
      const nextSt = applyStageChange(playerStagesRef.current, { spe: -1 });
      playerStagesRef.current = nextSt;
      setPlayerStages(nextSt);
    }
    // Pursuit: o Pokémon inimigo ativo acerta quem está saindo, com poder dobrado
    const pursuitAllowed = !forcedSwitch || pivotPendingRef.current === 'before';
    const enemyActiveForPursuit = enemiesRef.current[enemyIdxRef.current];
    const pursuitMovePve = enemyActiveForPursuit?.moves.find((m) => m.id === 'pursuit' && m.pp > 0);
    if (pursuitAllowed && enemyActiveForPursuit && pursuitMovePve && outgoingIdxPursuit !== idx) {
      const outgoingMon = partyRef.current[outgoingIdxPursuit];
      if (outgoingMon && outgoingMon.stats.hp > 0) {
        const pursuitCalc = computeDamage(enemyActiveForPursuit, outgoingMon, { ...pursuitMovePve, power: 80 }, enemyStagesRef.current, zeroStages, false, false);
        enemyPursuitConsumedRef.current = true;
        const nextEnemiesPursuit = enemiesRef.current.map((en, i) =>
          i === enemyIdxRef.current ? { ...en, moves: en.moves.map((m) => (m.id === 'pursuit' ? { ...m, pp: Math.max(0, m.pp - 1) } : m)) } : en
        );
        enemiesRef.current = nextEnemiesPursuit;
        setEnemies(nextEnemiesPursuit);
        if (outgoingSubHpBefore > 0) {
          pushLog(uiLang === 'en' ? `🎭 The Substitute of ${outgoingMon.name} absorbed o Pursuit of ${enemyActiveForPursuit.name}!` : `🎭 O Substitute de ${outgoingMon.name} absorveu o Pursuit de ${enemyActiveForPursuit.name}!`);
        } else {
          const nextPartyPursuit = partyRef.current.map((pk2, i) =>
            i === outgoingIdxPursuit ? { ...pk2, stats: { ...pk2.stats, hp: Math.max(0, pk2.stats.hp - pursuitCalc.damage) } } : pk2
          );
          partyRef.current = nextPartyPursuit;
          onUpdateParty(nextPartyPursuit);
          pushLog(uiLang === 'en' ? `🎯 ${enemyActiveForPursuit.name} used Pursuit on ${outgoingMon.name} switching out! ${pursuitCalc.damage} damage.` : `🎯 ${enemyActiveForPursuit.name} usou Pursuit em ${outgoingMon.name} que saía! ${pursuitCalc.damage} de dano.`);
        }
      }
    }
    applyEntryAbility(entryHaz.mon, false);
    const pivotBefore = pivotPendingRef.current === 'before';
    pivotPendingRef.current = null;
    if (!forcedSwitch || pivotBefore) {
      setBusy(true);
      schedule(() => {
        executeEnemyAttack((alive) => {
          if (!alive) return; finishItemTurn();
        });
      }, 760);
    }
    setForcedSwitch(false);
  };

  useEffect(() => {
    if (showSwitch) {
      const firstValid = party.findIndex((p, idx) => p.stats.hp > 0 && !p.isEgg && idx !== activeIdx);
      setSwitchCursor(firstValid >= 0 ? firstValid : 0);
    }
  }, [showSwitch, activeIdx, party]);

  useEffect(() => {
    if (showBag) {
      setBagCursor(0);
    }
  }, [showBag]);

  const battleKeyHandlerRef = useRef<(e: KeyboardEvent) => void>(() => {});
  battleKeyHandlerRef.current = (e: KeyboardEvent) => {
    if (e.repeat || optionsOpen) return;
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement ||
      e.target instanceof HTMLSelectElement
    ) {
      return;
    }

    const hk = settings.battleHotkeys;

    if (victorySummary && onCloseVictory) {
      if (
        e.key === 'Enter' ||
        e.key === ' ' ||
        matchesHotkey(e.key, hk.back) ||
        matchesHotkey(e.key, hk.slot1)
      ) {
        e.preventDefault();
        sound.playClick();
        cancelVictoryAutoClose();
        onCloseVictory();
      }
      return;
    }

    if (showBag) {
      if (matchesHotkey(e.key, hk.back) || e.key === 'Escape') {
        e.preventDefault();
        sound.playClick();
        setShowBag(false);
        return;
      }
      if (bagFlatEntries.length > 0) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
          e.preventDefault();
          setBagCursor((c) => (c + 1) % bagFlatEntries.length);
          return;
        }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          e.preventDefault();
          setBagCursor((c) => (c - 1 + bagFlatEntries.length) % bagFlatEntries.length);
          return;
        }
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const entry = bagFlatEntries[Math.min(bagCursor, bagFlatEntries.length - 1)];
          if (entry) {
            if (entry.kind === 'ball') handleUseBall(entry.item.id);
            else if (entry.kind === 'potion') handleUsePotion(entry.item.id);
            else handleUseBerryInBattle(entry.item.id);
          }
          return;
        }
      }
      return;
    }

    if (showSwitch) {
      if (!forcedSwitch && (matchesHotkey(e.key, hk.back) || e.key === 'Escape')) {
        e.preventDefault();
        sound.playClick();
        setShowSwitch(false);
        return;
      }
      if (party.length > 0) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
          e.preventDefault();
          setSwitchCursor((c) => (c + 1) % party.length);
          return;
        }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          e.preventDefault();
          setSwitchCursor((c) => (c - 1 + party.length) % party.length);
          return;
        }
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const target = party[switchCursor];
          if (target && !target.isEgg && target.stats.hp > 0 && switchCursor !== activeIdx) {
            handleSwitchToIndex(switchCursor);
          }
          return;
        }
      }
      return;
    }

    if (busy || player.stats.hp <= 0 || enemiesRef.current.every((en) => en.stats.hp <= 0)) {
      return;
    }

    if (commandView === 'root' && !isChargingTurn2) {
      if (matchesHotkey(e.key, hk.slot1)) {
        e.preventDefault();
        sound.playClick();
        setCommandView('fight');
      } else if (matchesHotkey(e.key, hk.slot2)) {
        e.preventDefault();
        if (party.length < 2) {
          sound.playHit();
          pushLog(uiLang === 'en' ? 'You only have 1 Pokémon on your team!' : 'Você só possui 1 Pokémon na equipe!');
        } else {
          sound.playClick();
          setZArmed(false);
          setForcedSwitch(false);
          setShowSwitch(true);
        }
      } else if (matchesHotkey(e.key, hk.slot3)) {
        e.preventDefault();
        sound.playClick();
        setZArmed(false);
        setShowBag(true);
      } else if (matchesHotkey(e.key, hk.slot4)) {
        e.preventDefault();
        if (canFleeBattle) {
          attemptFlee();
        } else {
          sound.playHit();
          pushLog(uiLang === 'en' ? 'You cannot flee from this official battle!' : 'Não é possível fugir desta batalha oficial!');
        }
      } else if (matchesHotkey(e.key, hk.zMove) && canZMove) {
        e.preventDefault();
        sound.playClick();
        setZArmed(true);
        setCommandView('fight');
      } else if (matchesHotkey(e.key, hk.mega) && canMega) {
        e.preventDefault();
        handleMega();
      }
      return;
    }

    // Fight submenu
    const triggerMoveSlot = (slotIdx: number) => {
      if (isChargingTurn2) {
        const charged = playerChargingRef.current!;
        if (slotIdx !== charged.moveIndex) return;
        sound.playClick();
        handleUseMove(charged.move, charged.baseMoveId);
        return;
      }
      if (allMovesOutOfPp && slotIdx === 0) {
        sound.playClick();
        handleUseMove(ALL_MOVES.struggle);
        return;
      }
      const mv = player.moves[slotIdx];
      if (!mv || mv.pp <= 0) {
        if (mv) {
          sound.playHit();
          pushLog(uiLang === 'en' ? `${mv.name} is out of PP!` : `${mv.name} está sem PP!`);
        }
        return;
      }
      const isZMode = Boolean(zArmed && canZMove);
      if (isZMode) {
        const zCompat = isMoveCompatibleWithZCrystal(player.heldItem, mv, player.moves);
        if (!zCompat) {
          sound.playHit();
          pushLog(uiLang === 'en' ? `${mv.name} is not compatible with ${player.heldItem}!` : `${mv.name} não é compatível com ${player.heldItem}!`);
          return;
        }
        const zCardMove = resolveZMoveForMove(
          player.heldItem,
          mv,
          activePlayerTypes,
          mv.category === 'physical'
            ? true
            : mv.category === 'special'
            ? false
            : effPlayerStats.atk >= effPlayerStats.spa
        );
        sound.playClick();
        handleUseMove(zCardMove, mv.id);
      } else {
        sound.playClick();
        handleUseMove(mv);
      }
    };

    if (matchesHotkey(e.key, hk.slot1)) {
      e.preventDefault();
      triggerMoveSlot(0);
    } else if (matchesHotkey(e.key, hk.slot2)) {
      e.preventDefault();
      triggerMoveSlot(1);
    } else if (matchesHotkey(e.key, hk.slot3)) {
      e.preventDefault();
      triggerMoveSlot(2);
    } else if (matchesHotkey(e.key, hk.slot4)) {
      e.preventDefault();
      triggerMoveSlot(3);
    } else if (matchesHotkey(e.key, hk.back)) {
      if (isChargingTurn2) return;
      e.preventDefault();
      sound.playClick();
      if (zArmed) {
        setZArmed(false);
      } else if (battle.mode !== 'pvp') {
        setCommandView('root');
      }
    } else if (matchesHotkey(e.key, hk.zMove) && canZMove && !isChargingTurn2) {
      e.preventDefault();
      sound.playClick();
      setZArmed((v) => !v);
    } else if (matchesHotkey(e.key, hk.mega) && canMega && !isChargingTurn2) {
      e.preventDefault();
      handleMega();
    }
  };

  useEffect(() => {
    const listener = (e: KeyboardEvent) => battleKeyHandlerRef.current(e);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  // Perspective sprite sizing: foreground player is larger than distant opponents
  const enemyBoxSize = Math.round(
    Math.max(70, Math.min(isMultiOnField ? 98 : 134, stageSize.height * (isMultiOnField ? 0.22 : 0.31), stageSize.width * (isMultiOnField ? 0.14 : 0.20)))
  );
  const playerBoxSize = Math.round(
    Math.max(98, Math.min(168, stageSize.height * 0.40, stageSize.width * 0.26))
  );

  // Staggered 2.5D V-formation far-ground slots for horde battles (kept clear below top-right grid-cols-3 strip)
  const hordeSlotPositions = [
    { right: '32%', bottom: '29%', scale: 0.88 },
    { right: '17%', bottom: '18%', scale: 0.96 },
    { right: '3%', bottom: '25%', scale: 0.9 },
  ];

  const playerFormOpts = {
    isMega,
    megaName: playerSpecies?.megaName,
    heldItem: player.heldItem,
    formId: isMega ? undefined : player.formId,
  };
  const playerSpriteSrc = getPokemonSpriteUrl(player.speciesId, {
    mode: spriteMode,
    shiny: player.shiny,
    side: 'back',
    ...playerFormOpts,
  });
  const playerFallbackSrc = getPokemonFallbackUrl(player.speciesId, player.shiny, playerFormOpts);

  return (
    <div className={`h-dvh w-screen bg-slate-950 text-slate-100 flex flex-col p-2.5 sm:p-4 overflow-y-auto ${screenShake ? 'animate-shake' : ''}`}>
      <div className="max-w-5xl w-full mx-auto flex flex-col gap-2 sm:gap-3 flex-1 min-h-0">
        {/* Compact Top Battle Header */}
        <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-900/90 border border-slate-700/80 rounded-xl shrink-0 shadow-lg">
          <div className="flex items-center gap-2.5 min-w-0">
            {battle.mode === 'wild' || battle.mode === 'horde' ? (
              <button
                onClick={() => { sound.playClick(); onFlee(); }}
                disabled={busy}
                className="hidden sm:flex min-h-11 px-3 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 border border-slate-600/80 rounded-lg text-xs font-bold items-center gap-1 shrink-0 cursor-pointer transition whitespace-nowrap"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> {tr('battle.flee')}
              </button>
            ) : (
              <span className="px-2.5 py-1 bg-rose-600/25 border border-rose-500/50 rounded-lg text-[11px] font-bold text-rose-300 flex items-center gap-1 shrink-0 whitespace-nowrap">
                <Swords className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Official' : 'Oficial'}
              </span>
            )}
            <div className="min-w-0">
              <div className="font-display font-bold text-sm sm:text-base text-white truncate">
                {battle.title}{battle.pvpOpponentName ? ` · vs ${battle.pvpOpponentName}` : ''}
              </div>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 shrink-0">
            {isMega && (
              <span className="px-2 py-0.5 bg-amber-500/20 border border-amber-400 rounded-md text-[11px] font-mono font-bold text-amber-300 whitespace-nowrap">
                MEGA
              </span>
            )}
            {playerStages.atk > 0 && (
              <span className="px-2 py-0.5 bg-rose-500/20 border border-rose-400 rounded-md text-[11px] font-mono font-bold text-rose-300 whitespace-nowrap tabular-nums">
                +{playerStages.atk} ATK
              </span>
            )}
            {playerStages.spa > 0 && (
              <span className="px-2 py-0.5 bg-sky-500/20 border border-sky-400 rounded-md text-[11px] font-mono font-bold text-sky-300 whitespace-nowrap tabular-nums">
                +{playerStages.spa} SPA
              </span>
            )}
            {playerStages.spe > 0 && (
              <span className="px-2 py-0.5 bg-emerald-500/20 border border-emerald-400 rounded-md text-[11px] font-mono font-bold text-emerald-300 whitespace-nowrap tabular-nums">
                +{playerStages.spe} SPE
              </span>
            )}
            <div className="hidden sm:flex items-center gap-1.5 bg-slate-950/90 border border-slate-800 px-2.5 py-1 rounded-lg text-[11px] font-mono text-slate-300 tabular-nums whitespace-nowrap">
              <span>{uiLang === 'en' ? 'Opponents:' : 'Oponentes:'}</span>
              <span className="font-bold text-white">
                {enemies.filter((eItem) => eItem.stats.hp > 0).length}/{enemies.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setOptionsOpen(true);
              }}
              title={uiLang === 'en' ? 'Options and Hotkeys' : 'Opções e Hotkeys'}
              className="hidden sm:flex min-h-11 min-w-11 px-3 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/80 text-xs font-bold text-slate-200 items-center justify-center gap-1.5 cursor-pointer transition shrink-0"
            >
              <Settings className="w-3.5 h-3.5 text-amber-300" />
              <span>{uiLang === 'en' ? 'Options' : 'Opções'}</span>
            </button>
            <span className="hidden sm:contents">
              <AudioControlButton placement="down" align="right" />
            </span>
          </div>
        </div>

        {/* Dedicated Battle Status Header Bar (Player & Enemy HP cards 100% outside arena stage, zero sprite collision) */}
        <div className="grid grid-cols-2 gap-1.5 sm:gap-2.5 shrink-0 z-20">
          {/* Player HP Card */}
          <div
            className={`bg-slate-900/92 backdrop-blur-sm border rounded-lg sm:rounded-xl px-2 py-1.5 sm:px-3 sm:py-2 shadow-md transition-colors ${
              playerStatusUi?.cardAccentClass || 'border-emerald-400/40'
            }`}
          >
            <div className="flex items-center justify-between gap-1.5 mb-1">
              <span className="font-display font-bold text-xs text-white truncate flex items-center gap-1.5">
                <span className="truncate flex items-center">
                  {player.shiny ? <span className="inline-flex items-center justify-center px-1 py-0.2 text-[10px] font-black text-amber-300 bg-amber-500/20 border border-amber-400/40 rounded mr-1">S</span> : ''}
                  {isMega ? playerSpecies?.megaName || `Mega ${player.name}` : player.name}
                </span>
                {playerStatusUi && (
                  <span
                    title={playerStatusUi.label}
                    className={`inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded border text-[9px] font-mono font-bold shrink-0 ${playerStatusUi.badgeClass}`}
                  >
                    {player.status === 'freeze' && <Snowflake className="w-2.5 h-2.5 text-cyan-200" />}
                    {playerStatusUi.code}
                  </span>
                )}
              </span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-[1px] rounded bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 tabular-nums shrink-0">
                {uiLang === 'en' ? 'Lv.' : 'Nv.'}{player.level}
              </span>
            </div>

            <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-mono mb-1 flex-wrap">
              <span className="px-1.5 py-[1px] rounded bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 truncate" title={uiLang === 'en' ? 'Ability' : 'Habilidade'}>✦ {getEffectiveAbility(player, isMega) || '—'}</span>
              <span className="px-1.5 py-[1px] rounded bg-amber-500/15 border border-amber-400/30 text-amber-200 truncate" title={uiLang === 'en' ? 'Equipped item' : 'Item equipado'}>🎒 {player.heldItem || (uiLang === 'en' ? 'no item' : 'sem item')}</span>
            </div>

            {Object.values(playerStages).some((v) => v !== 0) && (
              <div className="flex items-center gap-1 flex-wrap mb-1">
                {(Object.keys(playerStages) as (keyof typeof playerStages)[]).map((k) => {
                  const v = playerStages[k];
                  if (!v) return null;
                  const up = v > 0;
                  return (
                    <span
                      key={k}
                      className={`px-1.5 py-[1px] rounded border text-[9px] font-black font-mono ${up ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200' : 'bg-rose-500/25 border-rose-400/60 text-rose-200'}`}
                    >
                      {up ? '▲' : '▼'} {k.toUpperCase()} {up ? `+${v}` : v}
                    </span>
                  );
                })}
              </div>
            )}

            <div className="flex items-center gap-1.5">
              {player.status === 'freeze' && (
                <Snowflake
                  className="w-3.5 h-3.5 text-cyan-300 shrink-0 drop-shadow-[0_0_6px_rgba(56,189,248,0.85)]"
                  aria-label={uiLang === 'en' ? 'Frozen' : 'Congelado'}
                />
              )}
              <div
                className={`flex-1 h-1.5 sm:h-2 rounded-full overflow-hidden border ${
                  playerStatusUi?.hpTrackClass || 'bg-slate-950/80 border-white/10'
                }`}
              >
                <div
                  className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ease-out ${getHpBarGradient(
                    player.stats.hp,
                    player.stats.maxHp,
                    player.status
                  )}`}
                  style={{ width: `${(player.stats.hp / Math.max(1, player.stats.maxHp)) * 100}%` }}
                />
              </div>
            </div>

            <div className="hidden sm:flex items-center justify-between text-[10px] font-mono text-slate-200/90 mt-1 tabular-nums gap-1">
              <span className="text-slate-300/80 truncate">{activePlayerTypes.join('/')}</span>
              <span
                className={`font-semibold shrink-0 ${
                  player.status === 'freeze' ? 'text-cyan-200' : 'text-emerald-300'
                }`}
              >
                {player.stats.hp}/{player.stats.maxHp} ({playerHpPct}%)
              </span>
            </div>

            {settings.showExpBar && (
              <div className="mt-1.5 hidden sm:flex flex-col gap-0.5">
                <div className="flex items-center justify-between text-[9px] font-mono tabular-nums">
                  <span className="text-sky-300 font-bold tracking-wider flex items-center gap-1.5">
                    <span>EXP</span>
                    {victorySummary && victorySummary.totalExp > 0 && (
                      <span className="px-1.5 py-[0.5px] rounded bg-cyan-500/25 border border-cyan-300/60 text-cyan-200 font-extrabold animate-pulse">
                        +{victorySummary.totalExp} EXP
                      </span>
                    )}
                    {victorySummary && victorySummary.leveledCount > 0 && (
                      <span className="px-1.5 py-[0.5px] rounded bg-amber-500/25 border border-amber-300/60 text-amber-200 font-extrabold">
                        LEVEL UP!
                      </span>
                    )}
                  </span>
                  <span className="text-slate-300/90">
                    {player.level >= 100
                      ? (uiLang === 'en' ? 'MAX LEVEL' : 'NÍVEL MÁX.')
                      : `${player.exp.toLocaleString()} / ${Math.max(1, player.expToNext).toLocaleString()} (${Math.min(
                          100,
                          Math.floor((player.exp / Math.max(1, player.expToNext)) * 100)
                        )}%)`}
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-950/90 rounded-full overflow-hidden border border-sky-500/30">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 via-cyan-400 to-teal-300 transition-all duration-700 ease-out shadow-[0_0_8px_rgba(34,211,238,0.55)]"
                    style={{
                      width: `${
                        player.level >= 100
                          ? 100
                          : Math.min(100, Math.max(2, Math.floor((player.exp / Math.max(1, player.expToNext)) * 100)))
                      }%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Enemy HP Card(s) */}
          {(() => {
            const singleEnemyStatusUi = !isMultiOnField ? getStatusUi(enemy.status) : null;
            return (
              <div
                className={`bg-slate-900/92 backdrop-blur-sm border rounded-xl px-3 py-2 shadow-md transition-colors ${
                  singleEnemyStatusUi?.cardAccentClass || 'border-rose-400/40'
                } ${isMultiOnField ? 'grid grid-cols-3 gap-1.5' : 'flex flex-col justify-center'}`}
              >
                {(isMultiOnField ? enemies : [enemy]).map((eItem, vi) => {
                  const i = isMultiOnField ? vi : enemyIdx;
                  const isSelected = i === enemyIdx;
                  const isDead = eItem.stats.hp <= 0;
                  const eHpPct = Math.round((eItem.stats.hp / Math.max(1, eItem.stats.maxHp)) * 100);
                  const eSp = POKEMON_SPECIES.find((s) => s.id === eItem.speciesId);
                  const rarityMeta = eSp ? POKEMON_RARITY_META[eSp.rarity] : undefined;
                  const eStatusUi = getStatusUi(eItem.status);

                  if (isMultiOnField) {
                    return (
                      <button
                        key={eItem.uid}
                        type="button"
                        onClick={() => {
                          if (!isDead && !busy) {
                            sound.playClick();
                            setEnemyIdx(i);
                          }
                        }}
                        disabled={isDead}
                        className={`text-left bg-slate-950/70 border rounded-lg px-2 py-1.5 transition cursor-pointer shadow-sm min-w-0 ${
                          isDead
                            ? 'opacity-30 grayscale border-slate-700/40 cursor-not-allowed'
                            : eItem.status === 'freeze'
                            ? 'border-cyan-300/80 ring-1 ring-cyan-400/40'
                            : isSelected
                            ? 'border-amber-400 ring-1 ring-amber-400/50'
                            : 'border-rose-400/35 hover:border-rose-400/70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <span className="font-display font-bold text-[10px] text-white truncate flex items-center">
                            {isSelected && !isDead ? '🎯' : ''}{eItem.shiny ? <span className="text-amber-300 font-black mr-0.5">S</span> : ''}{eItem.natureSynced ? <span title={uiLang === 'en' ? 'Synchronize: nature synced in this encounter' : 'Synchronize: natureza sincronizada neste encontro'} className="text-white font-black mr-0.5">S</span> : ''}{eItem.name}
                          </span>
                          <span className="text-[8px] font-mono font-bold text-rose-200 shrink-0 tabular-nums">
                            {uiLang === 'en' ? 'Lv.' : 'Nv.'}{eItem.level}
                          </span>
                        </div>
                        <div className="text-[8px] font-mono text-cyan-200/90 truncate" title={`${isEnemyAbilityKnown(eItem) ? eItem.ability || '' : '???'} · ${isEnemyItemKnown(eItem) ? eItem.heldItem || (uiLang === 'en' ? 'no item' : 'sem item') : '???'}`}>
                          ✦ {isEnemyAbilityKnown(eItem) ? eItem.ability || '—' : '???'} · 🎒 {isEnemyItemKnown(eItem) ? eItem.heldItem || (uiLang === 'en' ? 'no item' : 'sem item') : '???'}
                        </div>
                        <div className="flex items-center gap-1">
                          {eItem.status === 'freeze' && (
                            <Snowflake className="w-2.5 h-2.5 text-cyan-300 shrink-0" />
                          )}
                          <div
                            className={`flex-1 h-1.5 rounded-full overflow-hidden border ${
                              eStatusUi?.hpTrackClass || 'bg-slate-950/80 border-white/10'
                            }`}
                          >
                            <div
                              className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ease-out ${getHpBarGradient(
                                eItem.stats.hp,
                                eItem.stats.maxHp,
                                eItem.status
                              )}`}
                              style={{ width: `${(eItem.stats.hp / Math.max(1, eItem.stats.maxHp)) * 100}%` }}
                            />
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-[8px] font-mono text-slate-300 mt-0.5 tabular-nums">
                          <span className="truncate">{eStatusUi ? eStatusUi.code : isSelected && !isDead ? (uiLang === 'en' ? 'TARGET' : 'ALVO') : `#${i + 1}`}</span>
                          <span className={eItem.status === 'freeze' ? 'text-cyan-200 font-semibold' : 'text-rose-200 font-semibold'}>
                            {eHpPct}%
                          </span>
                        </div>
                      </button>
                    );
                  }

                  return (
                    <div key={eItem.uid} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-display font-bold text-xs text-white truncate flex items-center gap-1.5">
                          <span className="truncate flex items-center">{eItem.shiny ? <span className="inline-flex items-center justify-center px-1 py-0.2 text-[10px] font-black text-amber-300 bg-amber-500/20 border border-amber-400/40 rounded mr-1">S</span> : ''}{eItem.natureSynced ? <span title={uiLang === 'en' ? 'Synchronize: nature synced in this encounter' : 'Synchronize: natureza sincronizada neste encontro'} className="inline-flex items-center justify-center px-1 py-0.2 text-[10px] font-black text-white bg-white/15 border border-white/50 rounded mr-1">S</span> : ''}{eItem.name}</span>
                          {eStatusUi && (
                            <span
                              title={eStatusUi.label}
                              className={`inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded border text-[9px] font-mono font-bold shrink-0 ${eStatusUi.badgeClass}`}
                            >
                              {eItem.status === 'freeze' && <Snowflake className="w-2.5 h-2.5 text-cyan-200" />}
                              {eStatusUi.code}
                            </span>
                          )}
                        </span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-[1px] rounded bg-rose-500/20 border border-rose-400/35 text-rose-200 tabular-nums shrink-0">
                          {uiLang === 'en' ? 'Lv.' : 'Nv.'}{eItem.level}
                        </span>
                      </div>

                      <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-mono mb-0.5 flex-wrap">
                        <span className="px-1.5 py-[1px] rounded bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 truncate" title={isEnemyAbilityKnown(eItem) ? (uiLang === 'en' ? 'Ability' : 'Habilidade') : uiLang === 'en' ? 'Unknown ability' : 'Habilidade desconhecida'}>✦ {isEnemyAbilityKnown(eItem) ? eItem.ability || '—' : '???'}</span>
                        <span className="px-1.5 py-[1px] rounded bg-amber-500/15 border border-amber-400/30 text-amber-200 truncate" title={isEnemyItemKnown(eItem) ? (uiLang === 'en' ? 'Equipped item' : 'Item equipado') : uiLang === 'en' ? 'Unknown item' : 'Item desconhecido'}>🎒 {isEnemyItemKnown(eItem) ? eItem.heldItem || (uiLang === 'en' ? 'no item' : 'sem item') : '???'}</span>
                      </div>

                      {Object.values(enemyStages).some((v) => v !== 0) && (
                        <div className="flex items-center gap-1 flex-wrap mb-0.5">
                          {(Object.keys(enemyStages) as (keyof typeof enemyStages)[]).map((k) => {
                            const v = enemyStages[k];
                            if (!v) return null;
                            const up = v > 0;
                            return (
                              <span
                                key={k}
                                className={`px-1.5 py-[1px] rounded border text-[8px] font-black font-mono ${up ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200' : 'bg-rose-500/25 border-rose-400/60 text-rose-200'}`}
                              >
                                {up ? '▲' : '▼'} {k.toUpperCase()} {up ? `+${v}` : v}
                              </span>
                            );
                          })}
                        </div>
                      )}

                      <div className="flex items-center gap-1.5">
                        {eItem.status === 'freeze' && (
                          <Snowflake
                            className="w-3.5 h-3.5 text-cyan-300 shrink-0 drop-shadow-[0_0_6px_rgba(56,189,248,0.85)]"
                            aria-label={uiLang === 'en' ? 'Frozen' : 'Congelado'}
                          />
                        )}
                        <div
                          className={`flex-1 h-1.5 sm:h-2 rounded-full overflow-hidden border ${
                            eStatusUi?.hpTrackClass || 'bg-slate-950/80 border-white/10'
                          }`}
                        >
                          <div
                            className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ease-out ${getHpBarGradient(
                              eItem.stats.hp,
                              eItem.stats.maxHp,
                              eItem.status
                            )}`}
                            style={{ width: `${(eItem.stats.hp / Math.max(1, eItem.stats.maxHp)) * 100}%` }}
                          />
                        </div>
                      </div>

                      <div className="hidden sm:flex items-center justify-between text-[10px] font-mono text-slate-200/90 mt-0.5 tabular-nums gap-1">
                        <span className="truncate text-slate-300/80">
                          {eItem.types.join('/')}
                          {rarityMeta ? ` · ${pokemonRarityLabel(eSp!.rarity, uiLang === 'en')}` : ''}
                        </span>
                        <span className={`font-semibold shrink-0 ${eItem.status === 'freeze' ? 'text-cyan-200' : 'text-rose-200'}`}>
                          {eItem.stats.hp}/{eItem.stats.maxHp} ({eHpPct}%)
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>

        {/* 2.5D Perspective Battle Stage */}
        <div
          ref={stageRef}
          className={`relative flex-1 min-h-[clamp(110px,26dvh,260px)] rounded-2xl border border-slate-700/80 overflow-hidden shadow-2xl ${
            isArenaPvP
              ? 'bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-950'
              : 'bg-gradient-to-b from-sky-900/80 via-emerald-950/75 to-slate-950'
          }`}
        >
          {/* Illustrated Scenic Battleground aligned to floor perspective */}
          {!arenaImgError && (
            <img
              src={arenaBgUrl}
              alt={uiLang === 'en' ? 'Battle scenery' : 'Cenário de batalha'}
              loading="eager"
              decoding="sync"
              fetchPriority="high"
              referrerPolicy="no-referrer"
              onLoad={() => {
                markBattleBackgroundReady(arenaBgUrl);
                setArenaBgLoaded(true);
              }}
              onError={() => {
                setArenaImgError(true);
                setArenaBgLoaded(true);
              }}
              className={`absolute inset-0 w-full h-full object-cover object-[50%_62%] pointer-events-none select-none transition-opacity duration-200 ${
                arenaBgLoaded ? 'opacity-90' : 'opacity-0'
              }`}
            />
          )}

          {/* Atmospheric Horizon & Ground Depth Vignette */}
          <div
            className="absolute inset-0 bg-gradient-to-b from-slate-950/30 via-transparent to-slate-950/55 pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute inset-x-0 top-[48%] bottom-0 bg-gradient-to-b from-transparent via-slate-950/15 to-slate-950/45 pointer-events-none"
            aria-hidden="true"
          />

          {!stageVisualReady && (
            <div className="absolute inset-0 z-30 bg-slate-950/90 flex flex-col items-center justify-center gap-2.5 pointer-events-none">
              <PokeballSvg className="w-10 h-10 animate-spin" />
              <span className="text-xs font-display font-bold tracking-wider uppercase text-slate-300">
                {uiLang === 'en' ? 'Loading battle scenery...' : 'Carregando cenário da batalha...'}
              </span>
            </div>
          )}

          {/* Weather & Terrain Field Badges */}
          {(pveWeather !== 'none' || pveTerrain !== 'none') && (
            <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5 pointer-events-none">
              {pveWeather !== 'none' && (
                <span
                  className={`px-2 py-1 rounded-lg border text-[10px] font-mono font-bold flex items-center gap-1 shadow backdrop-blur-sm ${
                    pveWeather === 'sun'
                      ? 'bg-amber-500/25 border-amber-300/70 text-amber-200'
                      : pveWeather === 'rain'
                      ? 'bg-sky-500/25 border-sky-300/70 text-sky-200'
                      : 'bg-yellow-700/35 border-amber-500/60 text-amber-100'
                  }`}
                >
                  {pveWeather === 'sun' ? (
                    <Sun className="w-3 h-3" />
                  ) : pveWeather === 'rain' ? (
                    <CloudRain className="w-3 h-3" />
                  ) : (
                    <Wind className="w-3 h-3" />
                  )}
                  <span>
                    {pveWeather === 'sun' ? (uiLang === 'en' ? 'SUN' : 'SOL') : pveWeather === 'rain' ? (uiLang === 'en' ? 'RAIN' : 'CHUVA') : (uiLang === 'en' ? 'SAND' : 'AREIA')} ({pveWeatherTurns}t)
                  </span>
                </span>
              )}
              {pveTerrain !== 'none' && (
                <span className="px-2 py-1 rounded-lg border bg-emerald-500/20 border-emerald-300/60 text-emerald-200 text-[10px] font-mono font-bold flex items-center gap-1 shadow backdrop-blur-sm">
                  <Sparkles className="w-3 h-3" />
                  <span>
                    {pveTerrain === 'electric'
                      ? 'ELECTRIC TERRAIN'
                      : pveTerrain === 'psychic'
                      ? 'PSYCHIC TERRAIN'
                      : pveTerrain === 'grassy'
                      ? 'GRASSY TERRAIN'
                      : 'MISTY TERRAIN'}{' '}
                    ({pveTerrainTurns}t)
                  </span>
                </span>
              )}
            </div>
          )}

          {/* FAR-RIGHT ARENA GROUND: Opponent Pokémon on 3D Perspective Platforms */}
          {(isMultiOnField ? enemies : [enemy]).map((eItem, vi) => {
            const i = isMultiOnField ? vi : enemyIdx;
            const isSelected = i === enemyIdx;
            const isDead = eItem.stats.hp <= 0;
            const slotPos = isMultiOnField
              ? hordeSlotPositions[i] || hordeSlotPositions[0]
              : { right: '10%', bottom: '28%', scale: 1 };
            const scaledBox = Math.round(enemyBoxSize * slotPos.scale);
            const platformW = getBattlePlatformWidth(scaledBox, eItem.speciesId);
            const enemySrc = getPokemonSpriteUrl(eItem.speciesId, {
              mode: spriteMode,
              shiny: eItem.shiny,
              side: 'front',
              formId: eItem.formId,
            });
            const enemyFallback = getPokemonFallbackUrl(eItem.speciesId, eItem.shiny, { formId: eItem.formId });

            return (
              <div
                key={eItem.uid}
                onClick={() => {
                  if (!isDead && !busy) {
                    sound.playClick();
                    setEnemyIdx(i);
                  }
                }}
                style={{ right: slotPos.right, bottom: slotPos.bottom }}
                className={`absolute z-10 flex flex-col items-center justify-end transition-opacity duration-200 ${
                  !stageVisualReady
                    ? 'opacity-0 pointer-events-none'
                    : isDead
                    ? 'opacity-25 grayscale pointer-events-none'
                    : 'opacity-100 cursor-pointer'
                }`}
              >
                {/* Grounded Sprite or Capture Poké Ball standing directly on top of the 3D Platform */}
                <div className="relative flex items-end justify-center" style={{ marginBottom: `${-Math.round(platformW * 0.175)}px`, zIndex: 2 }}>

                  {captureStage !== 'idle' && captureStage !== 'throwing' && enemyIdx === i ? (
                    <div
                      style={{ width: `${scaledBox}px`, height: `${scaledBox}px` }}
                      className="relative flex items-end justify-center pb-2 z-10"
                    >
                      {captureStage === 'absorbed' && (
                        <div className="relative flex items-center justify-center">
                          <div className="w-24 h-24 bg-rose-400/75 rounded-full blur-xl animate-ping" />
                          <div className="absolute animate-bounce">
                            <PokeballSvg ballId={pokeballThrown || 'pokeball'} className="w-12 h-12 sm:w-14 sm:h-14 drop-shadow-2xl" />
                          </div>
                        </div>
                      )}
                      {(captureStage === 'wobble1' || captureStage === 'wobble2' || captureStage === 'wobble3') && (
                        <div
                          className={`transition-transform duration-200 ${
                            captureStage === 'wobble1'
                              ? '-rotate-18 translate-y-1'
                              : captureStage === 'wobble2'
                              ? 'rotate-18 translate-y-1'
                              : '-rotate-10 translate-y-1'
                          }`}
                        >
                          <PokeballSvg ballId={pokeballThrown || 'pokeball'} className="w-12 h-12 sm:w-14 sm:h-14 drop-shadow-xl" />
                        </div>
                      )}
                      {captureStage === 'success' && (
                        <div className="relative flex items-center justify-center">
                          <div className="animate-bounce">
                            <PokeballSvg ballId={pokeballThrown || 'pokeball'} className="w-12 h-12 sm:w-14 sm:h-14 drop-shadow-2xl" />
                          </div>
                          <div className="absolute inset-0 bg-amber-400/60 rounded-full blur-xl animate-ping" />
                        </div>
                      )}
                      {captureStage === 'escaped' && <div className="text-4xl animate-ping">💥</div>}
                    </div>
                  ) : pokeballThrown && captureStage !== 'throwing' && enemyIdx === i ? (
                    <div
                      style={{ width: `${scaledBox}px`, height: `${scaledBox}px` }}
                      className="flex items-end justify-center pb-2 z-10 animate-bounce"
                    >
                      <PokeballSvg ballId={pokeballThrown} className="w-12 h-12 sm:w-14 sm:h-14" />
                    </div>
                  ) : (
                    <GroundedBattleSprite
                      src={enemySrc}
                      fallbackSrc={enemyFallback}
                      alt={eItem.name}
                      boxSize={scaledBox}
                      speciesId={eItem.speciesId}
                      types={eItem.types}
                      shiny={eItem.shiny}
                      status={eItem.status}
                      hitFlash={!isDead && ((enemyHitFlash && enemyIdx === i) || enemyHitFlashAll)}
                      lunge={enemyLungeIdx === i ? 'enemy' : null}
                      faintAnim={faintingEnemyIdx === i}
                      semiInvulnerable={enemyChargingUid === eItem.uid ? enemyChargingSemi : null}
                    />
                  )}
                </div>

                {/* 3D Perspective Ground Platform */}
                <BattlePlatform
                  biome={biome}
                  width={platformW}
                  selected={isMultiOnField && isSelected && !isDead}
                  uid={`enemy-${i}`}
                />
              </div>
            );
          })}

          {/* FOREGROUND-LEFT ARENA GROUND: Player Pokémon on 3D Perspective Platform */}
          <div
            style={{ left: '9%', bottom: '5%' }}
            className={`absolute z-10 flex flex-col items-center justify-end pointer-events-none transition-all duration-200 ${
              !stageVisualReady
                ? 'opacity-0'
                : captureStage === 'throwing'
                ? 'opacity-30 scale-90 -translate-x-4'
                : 'opacity-100 scale-100'
            }`}
          >
            {(() => {
              const playerPlatformW = getBattlePlatformWidth(playerBoxSize, player.speciesId, isMega);
              return (
                <>
                  <div
                    className="relative flex items-end justify-center"
                    style={{ marginBottom: `${-Math.round(playerPlatformW * 0.175)}px`, zIndex: 2 }}
                  >
                    <GroundedBattleSprite
                      src={playerSpriteSrc}
                      fallbackSrc={playerFallbackSrc}
                      alt={player.name}
                      boxSize={playerBoxSize}
                      speciesId={player.speciesId}
                      types={activePlayerTypes}
                      flipX={shouldFlipPlayerSprite(spriteMode)}
                      shiny={player.shiny}
                      status={player.status}
                      hitFlash={playerHitFlash}
                      mega={isMega}
                      morphFlash={playerMegaMorph}
                      lunge={playerLunge ? 'player' : null}
                      faintAnim={playerFainting}
                      semiInvulnerable={isChargingTurn2 ? playerChargingState?.semiInvulnerable : null}
                    />
                  </div>

                  <BattlePlatform
                    biome={biome}
                    width={playerPlatformW}
                    isPlayer
                    uid="player"
                  />
                </>
              );
            })()}
          </div>

          {/* Smooth 18-Type Canvas Move VFX Overlay */}
          {(() => {
            const activeSlot = isMultiOnField
              ? hordeSlotPositions[enemyIdx] || hordeSlotPositions[0]
              : { right: '10%', bottom: '28%' };
            const rightFrac = parseFloat(activeSlot.right) / 100 || 0.1;
            const bottomFrac = parseFloat(activeSlot.bottom) / 100 || 0.28;
            const myAnchor = { x: stageSize.width * 0.18, y: stageSize.height * 0.72 };
            const oppAnchor = {
              x: stageSize.width * (1 - rightFrac - 0.08),
              y: stageSize.height * (1 - bottomFrac - 0.16),
            };
            return (
              <PvpMoveVfx
                activeVfx={pveVfx}
                width={stageSize.width}
                height={stageSize.height}
                myAnchor={myAnchor}
                oppAnchor={oppAnchor}
              />
            );
          })()}

          {/* 60fps Animated Trainer Windup + Pokéball Parabolic Throw */}
          {(() => {
            const activeSlot = isMultiOnField
              ? hordeSlotPositions[enemyIdx] || hordeSlotPositions[0]
              : { right: '10%', bottom: '28%' };
            const rightFrac = parseFloat(activeSlot.right) / 100 || 0.1;
            const bottomFrac = parseFloat(activeSlot.bottom) / 100 || 0.28;
            return (
              <TrainerThrowCanvas
                active={captureStage === 'throwing'}
                ballId={pokeballThrown || 'pokeball'}
                stageWidth={stageSize.width}
                stageHeight={stageSize.height}
                targetRightFrac={rightFrac}
                targetBottomFrac={bottomFrac}
                customization={customization}
              />
            );
          })()}
        </div>

        {/* Live RPG Battle Narration Strip */}
        <div className="bg-slate-900/95 border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-100 shrink-0 flex items-center justify-between gap-3 shadow-md">
          <span className="truncate">{logs[0]}</span>
          {logs[1] && <span className="hidden md:inline text-[11px] font-mono text-slate-500 truncate max-w-xs">{logs[1]}</span>}
        </div>

        {/* Compact Tactical Command Deck */}
        <div className="flex flex-col gap-1.5 shrink-0">
          {victorySummary && onCloseVictory ? (
            <div className="bg-slate-900/95 border border-emerald-400/50 rounded-2xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xl">
              <div className="flex flex-col gap-0.5 min-w-0 text-center sm:text-left">
                <div className="font-display font-bold text-sm text-emerald-300 flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                  <span>{uiLang === 'en' ? 'Victory!' : 'Vitória!'}</span>
                  <span className="px-2 py-0.5 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-xs font-mono">
                    +{victorySummary.totalExp} EXP
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-mono">
                    +${victorySummary.rewardMoney.toLocaleString()}
                  </span>
                  {victorySummary.rewardGems ? (
                    <span className="px-2 py-0.5 rounded-lg bg-fuchsia-500/20 border border-fuchsia-400/50 text-fuchsia-200 text-xs font-mono">
                      +{victorySummary.rewardGems} {uiLang === 'en' ? 'Gems' : 'Gemas'}
                    </span>
                  ) : null}
                  {victorySummary.droppedItems && victorySummary.droppedItems.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {victorySummary.droppedItems.map((drop) => (
                        <span
                          key={drop.itemId}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-mono"
                        >
                          <ItemIcon itemId={drop.itemId} className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            +{drop.qty}× {drop.itemName}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                {victorySummary.notifications.length > 0 && (
                  <div className="text-xs text-slate-200 leading-snug">
                    {victorySummary.notifications.join(' · ')}
                  </div>
                )}
                <div className="text-[11px] text-emerald-300/80 font-mono">{uiLang === 'en' ? '↻ Closing automatically…' : '↻ Fechando automaticamente…'}</div>
              </div>

            </div>
          ) : commandView === 'root' && battle.mode !== 'pvp' && !isChargingTurn2 ? (
            <div className="flex flex-col gap-1.5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {/* [1] Battle / Lutar */}
                <button
                  type="button"
                  disabled={busy || player.stats.hp <= 0}
                  onClick={() => {
                    sound.playClick();
                    setCommandView('fight');
                  }}
                  className="px-3.5 py-3 bg-gradient-to-br from-rose-600 to-red-700 hover:brightness-110 disabled:opacity-45 border-2 border-rose-300/60 rounded-xl font-display font-bold text-sm text-white flex items-center justify-between gap-2 cursor-pointer transition shadow-lg"
                >
                  <span className="flex items-center gap-2 truncate">
                    <Swords className="w-4 h-4 shrink-0" />
                    <span>{tr('battle.fight')}</span>
                  </span>
                  {settings.showHotkeyHints && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-950/70 border border-white/25 text-[11px] font-mono font-black text-amber-200 shrink-0">
                      {formatKeyLabel(settings.battleHotkeys.slot1)}
                    </span>
                  )}
                </button>

                {/* [2] Pokémon */}
                <button
                  type="button"
                  disabled={busy || party.length < 2}
                  onClick={() => {
                    sound.playClick();
                    setZArmed(false);
                    setForcedSwitch(false);
                    setShowSwitch(true);
                  }}
                  className="px-3.5 py-3 bg-gradient-to-br from-emerald-600 to-teal-700 hover:brightness-110 disabled:opacity-40 border-2 border-emerald-300/50 rounded-xl font-display font-bold text-sm text-white flex items-center justify-between gap-2 cursor-pointer transition shadow-lg"
                >
                  <span className="flex items-center gap-2 truncate">
                    <RefreshCw className="w-4 h-4 shrink-0" />
                    <span>{tr('battle.pokemon')} ({alivePartyCount})</span>
                  </span>
                  {settings.showHotkeyHints && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-950/70 border border-white/25 text-[11px] font-mono font-black text-amber-200 shrink-0">
                      {formatKeyLabel(settings.battleHotkeys.slot2)}
                    </span>
                  )}
                </button>

                {/* [3] Bag / Mochila */}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    sound.playClick();
                    setZArmed(false);
                    setShowBag(true);
                  }}
                  className="px-3.5 py-3 bg-gradient-to-br from-sky-600 to-cyan-700 hover:brightness-110 disabled:opacity-45 border-2 border-cyan-300/50 rounded-xl font-display font-bold text-sm text-white flex items-center justify-between gap-2 cursor-pointer transition shadow-lg"
                >
                  <span className="flex items-center gap-2 truncate">
                    <Backpack className="w-4 h-4 shrink-0" />
                    <span>{tr('battle.bag')}</span>
                  </span>
                  {settings.showHotkeyHints && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-950/70 border border-white/25 text-[11px] font-mono font-black text-amber-200 shrink-0">
                      {formatKeyLabel(settings.battleHotkeys.slot3)}
                    </span>
                  )}
                </button>

                {/* [4] Run / Fugir */}
                <button
                  type="button"
                  disabled={busy || !canFleeBattle}
                  title={canFleeBattle ? (uiLang === 'en' ? 'Flee the wild battle' : 'Fugir da batalha selvagem') : (uiLang === 'en' ? 'Cannot flee official battles' : 'Não é possível fugir de batalha oficial')}
                  onClick={() => {
                    if (!canFleeBattle) return;
                    attemptFlee();
                  }}
                  className={`px-3.5 py-3 rounded-xl font-display font-bold text-sm flex items-center justify-between gap-2 border-2 transition shadow-lg ${
                    canFleeBattle
                      ? 'bg-gradient-to-br from-slate-700 to-slate-800 hover:brightness-115 border-slate-400/50 text-white cursor-pointer disabled:opacity-45'
                      : 'bg-slate-900/70 border-slate-800 text-slate-500 opacity-45 cursor-not-allowed'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Footprints className="w-4 h-4 shrink-0" />
                    <span>{canFleeBattle ? tr('battle.flee') : tr('battle.blocked')}</span>
                  </span>
                  {settings.showHotkeyHints && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-950/70 border border-white/25 text-[11px] font-mono font-black text-amber-200 shrink-0">
                      {formatKeyLabel(settings.battleHotkeys.slot4)}
                    </span>
                  )}
                </button>
              </div>
              {(canZMove || canMega) && (
                <div className="flex items-center justify-end gap-2">
                  {canZMove && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        sound.playClick();
                        setZArmed(true);
                        setCommandView('fight');
                      }}
                      style={getMoveButtonStyle(zMove.type)}
                      className="px-3 py-1 rounded-lg border border-white/30 text-[11px] font-bold text-white flex items-center gap-1.5 cursor-pointer hover:brightness-110 transition shadow"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>Z: {zMove.name.replace(/\s*\(Z\)$/i, '')}</span>
                      {settings.showHotkeyHints && (
                        <span className="px-1 rounded bg-slate-950/70 border border-white/25 text-[10px] font-mono text-amber-200">
                          {formatKeyLabel(settings.battleHotkeys.zMove)}
                        </span>
                      )}
                    </button>
                  )}
                  {canMega && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleMega}
                      className="px-3 py-1 rounded-lg bg-gradient-to-r from-amber-500 to-orange-600 border border-amber-300 text-[11px] font-bold text-slate-950 flex items-center gap-1.5 cursor-pointer hover:brightness-110 transition shadow"
                    >
                      <Flame className="w-3.5 h-3.5" />
                      <span>{uiLang === 'en' ? 'Mega Evolve' : 'Mega Evoluir'}</span>
                      {settings.showHotkeyHints && (
                        <span className="px-1 rounded bg-slate-950/80 border border-amber-200/40 text-[10px] font-mono text-amber-200">
                          {formatKeyLabel(settings.battleHotkeys.mega)}
                        </span>
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {isChargingTurn2 && playerChargingState && (
                <div className="px-3 py-1 rounded-xl bg-sky-500/15 border border-sky-400/60 text-xs font-semibold text-sky-200 flex items-center justify-between gap-2">
                  <span className="truncate flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    {uiLang === 'en' ? 'Turn 2: click on' : 'Turno 2: clique em'} <strong className="text-amber-300">{playerChargingState.move.name}</strong> {uiLang === 'en' ? 'to fire!' : 'para disparar!'}
                  </span>
                </div>
              )}
              {zArmed && canZMove && !isChargingTurn2 && (
                <div className="px-3 py-1 rounded-xl bg-amber-500/15 border border-amber-400/50 text-xs font-semibold text-amber-200 flex items-center justify-between gap-2">
                  <span className="truncate flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    {uiLang === 'en' ? 'Z-Power charged! Choose which move to turn into a Z-Move:' : 'Poder Z armado! Escolha qual golpe transformar em Z-Move:'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setZArmed(false);
                    }}
                    className="min-h-11 text-[10px] font-bold uppercase px-3 py-2 rounded bg-slate-900/90 hover:bg-slate-800 text-amber-200 border border-amber-400/40 shrink-0 cursor-pointer flex items-center gap-1"
                  >
                    <span>{uiLang === 'en' ? 'Cancel Z' : 'Cancelar Z'}</span>
                    {settings.showHotkeyHints && (
                      <span className="font-mono">[{formatKeyLabel(settings.battleHotkeys.back)}]</span>
                    )}
                  </button>
                </div>
              )}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
                <div className="lg:col-span-9 grid grid-cols-2 gap-2">
                  {!isChargingTurn2 && allMovesOutOfPp ? (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        handleUseMove(ALL_MOVES.struggle);
                      }}
                      disabled={busy || player.stats.hp <= 0}
                      style={getMoveButtonStyle('Normal')}
                      className="col-span-2 px-3 py-2.5 border-2 border-rose-300/70 rounded-xl text-left transition flex items-center justify-between gap-2 shadow-md hover:brightness-110 disabled:opacity-45 cursor-pointer"
                    >
                      <div className="flex flex-col">
                        <span className="font-display font-bold text-sm text-white">{uiLang === 'en' ? 'Struggle (No PP)' : 'Struggle (Sem PP)'}</span>
                        <span className="text-[11px] font-mono text-white/85">
                          {uiLang === 'en' ? 'Power 50 · Deals 25% of max HP as recoil' : 'Poder 50 · Causa 25% do HP máx. de recuo'}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-rose-600/80 border border-white/30 text-[10px] font-mono font-bold text-white">
                        {uiLang === 'en' ? 'FIRE' : 'DISPARAR'}
                      </span>
                    </button>
                  ) : (
                    player.moves.map((move, idx) => {
                      const isZMode = Boolean(zArmed && canZMove && !isChargingTurn2);
                      const isLockedOutByCharge = Boolean(isChargingTurn2 && playerChargingState?.moveIndex !== idx);
                      const isThisTurn2Move = Boolean(isChargingTurn2 && playerChargingState?.moveIndex === idx);
                      const rageLockUI = rampageRef.current[player.uid];
                      const isRageLocked = Boolean(rageLockUI && rageLockUI.turnsLeft > 0 && rageLockUI.moveId !== move.id);
                      const isChoiceLockedMove = Boolean(
                        choiceLockRef.current[player.uid] &&
                        choiceLockRef.current[player.uid] !== move.id &&
                        hasHeldItem(player.heldItem, 'choiceband', 'choicespecs', 'choicescarf')
                      );
                      const isAvBlocked = hasHeldItem(player.heldItem, 'assaultvest') && move.category === 'status';
                      const zCompat = isZMode
                        ? isMoveCompatibleWithZCrystal(player.heldItem, move, player.moves)
                        : true;
                      const zCardMove = isZMode
                        ? resolveZMoveForMove(
                            player.heldItem,
                            move,
                            activePlayerTypes,
                            move.category === 'physical'
                              ? true
                              : move.category === 'special'
                              ? false
                              : effPlayerStats.atk >= effPlayerStats.spa
                          )
                        : move;
                      const shownMove = isZMode && zCompat ? zCardMove : move;
                      const eff = shownMove.category === 'status' ? 1 : getTypeEffectiveness(shownMove.type, enemy.types);
                      const effLabel = !settings.showTypeEffectiveness
                        ? ''
                        : eff >= 2
                        ? `${eff}x SUPER`
                        : eff > 0 && eff < 1
                        ? (uiLang === 'en' ? `${eff}x RESISTS` : `${eff}x RESISTE`)
                        : eff === 0
                        ? (uiLang === 'en' ? '0x IMMUNE' : '0x IMUNE')
                        : '';
                      const typeColor = TYPE_COLORS[shownMove.type] || '#64748b';
                      const isZIncompatible = isZMode && !zCompat;
                      const slotHotkeys = [
                        settings.battleHotkeys.slot1,
                        settings.battleHotkeys.slot2,
                        settings.battleHotkeys.slot3,
                        settings.battleHotkeys.slot4,
                      ];
                      const boundKey = slotHotkeys[idx];
                      return (
                        <button
                          key={move.id}
                          onClick={() => {
                            sound.playClick();
                            if (isThisTurn2Move) {
                              handleUseMove(playerChargingState!.move, playerChargingState!.baseMoveId);
                            } else if (isZMode && zCompat) {
                              handleUseMove(zCardMove, move.id);
                            } else if (!isZMode && !isChargingTurn2) {
                              handleUseMove(move);
                            }
                          }}
                          disabled={
                            busy ||
                            player.stats.hp <= 0 ||
                            (!isThisTurn2Move && move.pp <= 0) ||
                            isZIncompatible ||
                            isLockedOutByCharge ||
                            isRageLocked ||
                            isChoiceLockedMove ||
                            isAvBlocked
                          }
                          title={
                            isRageLocked
                              ? (uiLang === 'en' ? `${player.name} is enraged and must repeat ${ALL_MOVES[rageLockUI!.moveId]?.name ?? 'the move'}!` : `${player.name} está em fúria e precisa repetir ${ALL_MOVES[rageLockUI!.moveId]?.name ?? 'o golpe'}!`)
                              : isChoiceLockedMove
                              ? (uiLang === 'en' ? `Item Choice locks you into ${ALL_MOVES[choiceLockRef.current[player.uid]]?.name ?? 'the chosen move'}!` : `Item Choice trava o uso em ${ALL_MOVES[choiceLockRef.current[player.uid]]?.name ?? 'o golpe escolhido'}!`)
                              : isAvBlocked
                              ? (uiLang === 'en' ? 'Assault Vest prevents using Status moves!' : 'Assault Vest impede o uso de golpes de Status!')
                              : isLockedOutByCharge
                              ? (uiLang === 'en' ? `Charging ${playerChargingState?.move.name} — select it to finish!` : `Carregando ${playerChargingState?.move.name} — selecione ele para concluir!`)
                              : isZIncompatible
                              ? (uiLang === 'en' ? `Incompatible with ${player.heldItem}` : `Incompatível com ${player.heldItem}`)
                              : isZMode
                              ? (uiLang === 'en' ? `${zCardMove.name} (via ${move.name}) · Power ${zCardMove.power}` : `${zCardMove.name} (via ${move.name}) · Poder ${zCardMove.power}`)
                              : undefined
                          }
                          style={getMoveButtonStyle(shownMove.type)}
                          className={`px-2.5 py-1.5 border-2 rounded-xl text-left transition flex flex-col gap-0.5 shadow-md ${
                            isThisTurn2Move
                              ? 'hover:brightness-110 cursor-pointer ring-2 ring-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.55)]'
                              : isLockedOutByCharge || isZIncompatible
                              ? 'opacity-30 grayscale cursor-not-allowed'
                              : isZMode && zCompat
                              ? 'hover:brightness-110 cursor-pointer ring-2 ring-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                              : 'hover:brightness-110 disabled:opacity-45 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="font-display font-bold text-xs sm:text-sm text-white truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] flex items-center gap-1.5">
                              {settings.showHotkeyHints && boundKey && (
                                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded bg-slate-950/80 border border-white/30 text-[10px] font-mono font-black text-amber-200 shrink-0">
                                  {formatKeyLabel(boundKey)}
                                </span>
                              )}
                              {isZMode && zCompat && <Zap className="w-3 h-3 text-amber-200 shrink-0" />}
                              <span className="truncate">{shownMove.name}</span>
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              {isThisTurn2Move && (
                                <span className="text-[8px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-400/90 text-slate-950">
                                  {uiLang === 'en' ? 'TURN 2' : 'TURNO 2'}
                                </span>
                              )}
                              {isMultiOnField && !isZMode && move.isSpread && (
                                <span className="text-[8px] font-mono font-bold px-1 py-0.5 rounded bg-emerald-500/35 border border-emerald-300/60 text-emerald-100">
                                  {uiLang === 'en' ? 'SPREAD' : 'ÁREA'}
                                </span>
                              )}
                              <span className="text-[9px] font-mono text-white/90 uppercase flex items-center gap-0.5 drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
                                {shownMove.category === 'physical' ? (
                                  <Swords className="w-2.5 h-2.5 text-orange-300" />
                                ) : shownMove.category === 'special' ? (
                                  <Flame className="w-2.5 h-2.5 text-sky-300" />
                                ) : (
                                  <Shield className="w-2.5 h-2.5 text-emerald-300" />
                                )}
                                {shownMove.category === 'physical' ? (uiLang === 'en' ? 'PHY' : 'FÍS') : shownMove.category === 'special' ? (uiLang === 'en' ? 'SPE' : 'ESP') : (uiLang === 'en' ? 'STS' : 'EST')}
                              </span>
                              <span
                                className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded text-white border border-white/25 shadow"
                                style={{ backgroundColor: typeColor }}
                              >
                                {shownMove.type}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-mono text-white/90 tabular-nums drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
                            <span className="truncate">
                              {isThisTurn2Move
                                ? (uiLang === 'en' ? 'Ready to fire on turn 2!' : 'Pronto para disparar no 2º turno!')
                                : isZMode && zCompat
                                ? (uiLang === 'en' ? `Power ${shownMove.power} · via ${move.name}` : `Poder ${shownMove.power} · via ${move.name}`)
                                : (uiLang === 'en' ? `Power ${move.power || '—'} · PP ${move.pp}/${move.maxPp}` : `Poder ${move.power || '—'} · PP ${move.pp}/${move.maxPp}`)}
                            </span>
                            {isZIncompatible ? (
                              <span className="font-bold text-rose-200 shrink-0">{uiLang === 'en' ? 'INCOMPATIBLE' : 'INCOMPATÍVEL'}</span>
                            ) : (
                              effLabel && (
                                <span
                                  className={`font-bold shrink-0 ${
                                    eff >= 2 ? 'text-emerald-200' : eff === 0 ? 'text-rose-200' : 'text-amber-200'
                                  }`}
                                >
                                  {effLabel}
                                </span>
                              )
                            )}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Right Tactical Column: Z-Move [6], Mega [7], Back [5] */}
                <div className="lg:col-span-3 flex flex-col gap-1.5">
                  <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5 flex-1">
                    {canZMove && (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setZArmed((v) => !v);
                        }}
                        disabled={busy || isChargingTurn2}
                        title={(uiLang === 'en' ? `${zMove.name} — Click or press [${formatKeyLabel(settings.battleHotkeys.zMove)}] to arm Z-Move` : `${zMove.name} — Clique ou pressione [${formatKeyLabel(settings.battleHotkeys.zMove)}] para armar Z-Move`)}
                        style={zArmed ? undefined : getMoveButtonStyle(zMove.type)}
                        className={`px-2.5 py-2 rounded-xl font-bold text-xs flex items-center justify-between gap-1.5 border-2 transition cursor-pointer shadow-lg min-w-0 disabled:opacity-40 ${
                          zArmed
                            ? 'bg-amber-300 text-slate-950 border-white ring-2 ring-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.65)]'
                            : 'text-white hover:brightness-110 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <Zap className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {zArmed ? (uiLang === 'en' ? 'Cancel Z' : 'Cancelar Z') : `Z: ${zMove.name.replace(/\s*\(Z\)$/i, '')}`}
                          </span>
                        </span>
                        {settings.showHotkeyHints && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-950/75 border border-white/25 text-[10px] font-mono font-black text-amber-200 shrink-0">
                            {formatKeyLabel(settings.battleHotkeys.zMove)}
                          </span>
                        )}
                      </button>
                    )}
                    {canMega && (
                      <button
                        type="button"
                        onClick={handleMega}
                        disabled={busy || isChargingTurn2}
                        title={(uiLang === 'en' ? `Mega Evolve — Shortcut [${formatKeyLabel(settings.battleHotkeys.mega)}]` : `Mega Evoluir — Atalho [${formatKeyLabel(settings.battleHotkeys.mega)}]`)}
                        className="px-2.5 py-2 rounded-xl font-bold text-xs flex items-center justify-between gap-1.5 border transition cursor-pointer bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 border-amber-300 hover:brightness-110 shadow-lg disabled:opacity-40"
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <Flame className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{uiLang === 'en' ? 'Mega Evolve' : 'Mega Evoluir'}</span>
                        </span>
                        {settings.showHotkeyHints && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-950/80 border border-amber-200/40 text-[10px] font-mono font-black text-amber-200 shrink-0">
                            {formatKeyLabel(settings.battleHotkeys.mega)}
                          </span>
                        )}
                      </button>
                    )}
                    {battle.mode !== 'pvp' && (
                      <button
                        type="button"
                        disabled={busy || isChargingTurn2}
                        onClick={() => {
                          sound.playClick();
                          if (zArmed) {
                            setZArmed(false);
                          } else {
                            setCommandView('root');
                          }
                        }}
                        className={`px-2.5 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-45 border border-slate-600 rounded-xl font-bold text-xs text-slate-100 flex items-center justify-between gap-1.5 cursor-pointer transition shadow-md ${
                          !canZMove && !canMega ? 'col-span-2 lg:col-span-1 h-full' : ''
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <ArrowLeft className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          <span>{uiLang === 'en' ? 'Back' : 'Voltar'}</span>
                        </span>
                        {settings.showHotkeyHints && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-950/85 border border-white/20 text-[10px] font-mono font-black text-amber-200 shrink-0">
                            {formatKeyLabel(settings.battleHotkeys.back)}
                          </span>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bag Modal */}
      {showBag && (
        <div className="fixed inset-0 bg-slate-950/85 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 max-w-md w-full max-h-[85dvh] overflow-y-auto shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-lg text-white">{uiLang === 'en' ? 'Battle Bag' : 'Mochila de Batalha'}</h3>
              <span className="text-[10px] font-mono text-slate-400">
                ↑↓ Enter · [{formatKeyLabel(settings.battleHotkeys.back)}] {uiLang === 'en' ? 'Back' : 'Voltar'}
              </span>
            </div>
            {bagFlatEntries.length === 0 ? (
              <div className="text-xs text-slate-400 py-4 text-center">
                {uiLang === 'en' ? 'No usable battle item available.' : 'Nenhum item utilizável em batalha disponível.'}
              </div>
            ) : (
              <>
                {bagBallItems.length > 0 && (
                  <div>
                    <div className="text-xs font-semibold text-slate-400 mb-2">{uiLang === 'en' ? 'Poké Balls (Capture)' : 'Poké Balls (Capturar)'}</div>
                    <div className="grid grid-cols-2 gap-2">
                      {bagBallItems.map((b) => {
                        const flatIdx = bagFlatEntries.findIndex((e) => e.kind === 'ball' && e.item.id === b.id);
                        const isCursor = flatIdx === bagCursor;
                        return (
                          <button
                            key={b.id}
                            onClick={() => handleUseBall(b.id)}
                            className={`p-2.5 rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer border transition ${
                              isCursor
                                ? 'bg-slate-700 border-amber-400 ring-1 ring-amber-400/50'
                                : 'bg-slate-800 hover:bg-slate-700 border-transparent'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <PokeballSvg ballId={b.id} className="w-5 h-5 shrink-0" />
                              <span className="truncate">{b.name}</span>
                            </span>
                            <span className="font-mono text-amber-300 shrink-0 ml-1">x{b.count}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {bagPotionItems.length > 0 && (
                  <div>
                    <div className="text-xs font-semibold text-slate-400 mb-2">{uiLang === 'en' ? 'Potions & Healing' : 'Poções & Cura'}</div>
                    <div className="grid grid-cols-2 gap-2">
                      {bagPotionItems.map((p) => {
                        const flatIdx = bagFlatEntries.findIndex((e) => e.kind === 'potion' && e.item.id === p.id);
                        const isCursor = flatIdx === bagCursor;
                        return (
                          <button
                            key={p.id}
                            onClick={() => handleUsePotion(p.id)}
                            className={`p-2.5 rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer border transition ${
                              isCursor
                                ? 'bg-slate-700 border-amber-400 ring-1 ring-amber-400/50'
                                : 'bg-slate-800 hover:bg-slate-700 border-transparent'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <ItemIcon itemId={p.id} className="w-5 h-5 shrink-0" />
                              <span className="truncate">{p.name}</span>
                            </span>
                            <span className="font-mono text-emerald-300 shrink-0 ml-1">x{p.count}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {bagBerryItems.length > 0 && (
                  <div>
                    <div className="text-xs font-semibold text-emerald-400 mb-2">{uiLang === 'en' ? 'Battle Berries' : 'Berries de Combate'}</div>
                    <div className="grid grid-cols-2 gap-2">
                      {bagBerryItems.map((b) => {
                        const flatIdx = bagFlatEntries.findIndex((e) => e.kind === 'berry' && e.item.id === b.id);
                        const isCursor = flatIdx === bagCursor;
                        return (
                          <button
                            key={b.id}
                            onClick={() => handleUseBerryInBattle(b.id)}
                            className={`p-2.5 rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer border transition ${
                              isCursor
                                ? 'bg-slate-700 border-amber-400 ring-1 ring-amber-400/50'
                                : 'bg-slate-800 hover:bg-slate-700 border-transparent'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <ItemIcon itemId={b.id} className="w-5 h-5 shrink-0" />
                              <span className="truncate">{b.name}</span>
                            </span>
                            <span className="font-mono text-amber-300 shrink-0 ml-1">x{b.count}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
            <button
              onClick={() => {
                sound.playClick();
                setShowBag(false);
              }}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 rounded-xl text-xs font-bold cursor-pointer flex items-center justify-center gap-2"
            >
              <span>{uiLang === 'en' ? 'Back' : 'Voltar'}</span>
              {settings.showHotkeyHints && (
                <span className="px-1.5 py-0.5 rounded bg-slate-950/75 border border-white/20 text-[10px] font-mono text-amber-200">
                  {formatKeyLabel(settings.battleHotkeys.back)}
                </span>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Switch Modal */}
      {showSwitch && (
        <div className="fixed inset-0 bg-slate-950/85 z-[90] flex items-center justify-center p-3 sm:p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4 sm:p-6 max-w-lg w-full max-h-[92dvh] overflow-y-auto shadow-2xl flex flex-col gap-3 sm:gap-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-lg text-white">{uiLang === 'en' ? 'Choose Team Pokémon' : 'Escolher Pokémon da Equipe'}</h3>
              <span className="text-[10px] font-mono text-slate-400">
                ↑↓ Enter{!forcedSwitch ? uiLang === 'en' ? ` · [${formatKeyLabel(settings.battleHotkeys.back)}] Back` : ` · [${formatKeyLabel(settings.battleHotkeys.back)}] Voltar` : ''}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {party.map((pk, idx) => {
                const isCursor = idx === switchCursor;
                const expPct =
                  pk.level >= 100
                    ? 100
                    : Math.min(100, Math.floor((pk.exp / Math.max(1, pk.expToNext)) * 100));
                return (
                  <button
                    key={pk.uid}
                    disabled={pk.isEgg || pk.stats.hp <= 0 || idx === activeIdx}
                    onClick={() => handleSwitchToIndex(idx)}
                    className={`p-2.5 sm:p-3 rounded-xl flex items-center gap-2.5 sm:gap-3 text-left cursor-pointer border transition disabled:opacity-40 ${
                      isCursor
                        ? 'bg-slate-700/90 border-amber-400 ring-1 ring-amber-400/50'
                        : 'bg-slate-800 hover:bg-slate-700 border-transparent'
                    }`}
                  >
                    <img src={pk.sprite} alt={pk.name} referrerPolicy="no-referrer" className="w-10 h-10 sm:w-12 sm:h-12 object-contain shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-white truncate">
                        {pk.isEgg ? uiLang === 'en' ? `🥚 ${pk.name} (hatching…)` : `🥚 ${pk.name} (chocando…)` : uiLang === 'en' ? `${pk.name} (Lv.${pk.level})` : `${pk.name} (Nv.${pk.level})`} {idx === activeIdx ? (uiLang === 'en' ? '· In battle' : '· Em campo') : ''}
                      </div>
                      <div className="text-[11px] font-mono text-emerald-400 tabular-nums">
                        {pk.stats.hp}/{pk.stats.maxHp} HP
                      </div>
                      {settings.showExpBar && (
                        <div className="mt-1 flex items-center gap-1.5">
                          <div className="flex-1 h-1.5 bg-slate-950 rounded-full overflow-hidden border border-sky-500/25">
                            <div
                              className="h-full bg-gradient-to-r from-sky-500 to-cyan-300"
                              style={{ width: `${expPct}%` }}
                            />
                          </div>
                          <span className="text-[9px] font-mono text-sky-300 tabular-nums shrink-0">
                            {pk.level >= 100 ? 'MAX' : `${expPct}%`}
                          </span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
            {!forcedSwitch && (
              <button
                onClick={() => {
                  sound.playClick();
                  setShowSwitch(false);
                }}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 rounded-xl text-xs font-bold cursor-pointer flex items-center justify-center gap-2"
              >
                <span>{uiLang === 'en' ? 'Back' : 'Voltar'}</span>
                {settings.showHotkeyHints && (
                  <span className="px-1.5 py-0.5 rounded bg-slate-950/75 border border-white/20 text-[10px] font-mono text-amber-200">
                    {formatKeyLabel(settings.battleHotkeys.back)}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>
      )}

      {optionsOpen && <OptionsModal onClose={() => setOptionsOpen(false)} />}
    </div>
  );
};
