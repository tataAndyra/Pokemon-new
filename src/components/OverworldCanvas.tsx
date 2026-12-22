import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  WorldMapZone,
  TrainerCustomization,
  Direction,
  MapNpc,
  MapSign,
  MapBuilding,
  TileType,
  ActiveModal,
  PokemonInstance,
  ActiveHordeOutbreak,
  SpriteMode,
  GymThemeId,
} from '../types/game';
import { sound } from '../utils/audio';
import { getOverworldFieldEffects } from '../utils/fieldAbilities';
import { getRealtimePresences } from '../utils/realtime';
import { getPokemonFallbackUrl, getPokemonSpriteUrl } from '../utils/sprites';
import {
  drawCharacter,
  styleFromCustomization,
  styleFromNpc,
  drawBuilding,
  resolveGymTheme,
  type CharacterRenderStyle,
} from '../utils/worldArt';
import {
  getCachedSpriteMetrics,
  loadSpriteMetrics,
  SpriteTrimMetrics,
  isAirborneSpecies,
} from '../utils/spriteBounds';
import { getOverworldFollowerSizePx } from '../utils/pokemonScale';
import { getDayPhase, resolveZoneWeather, type DayPhase, type WeatherKind } from '../utils/environment';
import { WORLD_ZONES, usesFloorEncounters, isFloorTriggerTile } from '../data/worldMaps';
import { getActiveSeasonalEvent, seasonalEventDaysRemaining } from '../data/seasonalEvents';
import {
  Backpack,
  Users,
  Globe,
  BookOpen,
  Swords,
  Flame,
  User,
  Map as MapIcon,
  Zap,
  Settings,
  Hammer,
} from 'lucide-react';
import { AudioControlButton } from './AudioControlButton';
import { formatKeyLabel, matchesHotkey, useGameSettings } from '../utils/settings';
import { sendRealtimePresence } from '../utils/realtime';
import { useTranslate, useUiLanguage, seasonalEventName } from '../utils/i18n';
import { translateDataLine } from '../data/dialogueEn';
import { DIVE_SPOTS, type HmFieldAccess } from '../utils/hmField';
import {
  getOreTierForNode,
  ORE_RESPAWN_MS,
  PICKAXE_TIERS,
  ROD_TIERS,
} from '../data/craftingRecipes';

interface Props {
  zone: WorldMapZone;
  playerPos: { x: number; y: number };
  setPlayerPos: (pos: { x: number; y: number }) => void;
  customization: TrainerCustomization;
  party: PokemonInstance[];
  leadPokemon?: PokemonInstance;
  badges: string[];
  onlinePlayers?: { uid: string; username: string; x: number; y: number; style?: Record<string, string> }[];
  useLiveRealtimePresences?: boolean;
  selfUid?: string;
  onPlayerClick?: (op: { uid: string; username: string; x: number; y: number }) => void;
  onOpenSocialPanel?: () => void;
  defeatedNpcs: string[];
  mountMode: 'walk' | 'bike' | 'surf';
  setMountMode: React.Dispatch<React.SetStateAction<'walk' | 'bike' | 'surf'>>;
  hasPickaxe: boolean;
  hasRod: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onStepGrass: (terrain: 'grass' | 'horde' | 'water', isOutbreakSpot?: boolean) => void;
  onInteractNpc: (npc: MapNpc) => void;
  onReadSign: (sign: MapSign) => void;
  onEnterBuilding: (b: MapBuilding) => void;
  onStepHealPad: () => void;
  onStepTaken?: () => void;
  onMineOre: (x: number, y: number) => void;
  onPickBerry: (x: number, y: number) => void;
  onFishWater: () => void;
  onPortalEnter: (targetZoneId: string, x: number, y: number, requiredBadges?: number, requiresItemId?: string) => void;
  onOpenModal: (modal: ActiveModal) => void;
  dialogue: { speaker: string; lines: string[]; index: number; onComplete?: () => void } | null;
  onAdvanceDialogue: () => void;
  minedNodes: string[];
  oreCooldowns: Record<string, number>;
  specialOreNodes: Record<string, 'golden' | 'diamond'>;
  goldRushEndsAt?: number;
  miningLevel: number;
  bestPickaxeId: string;
  bestRodId: string;
  pickedBerries: string[];
  hmAccess?: HmFieldAccess;
  clearedTiles?: string[];
  boulderPositions?: Record<string, { x: number; y: number }>;
  ownedItemIds?: string[];
  onClearTile?: (x: number, y: number) => void;
  onPushBoulder?: (fromX: number, fromY: number, toX: number, toY: number) => void;
  activeHordeOutbreaks: ActiveHordeOutbreak[];
  /** Objetivo atual da questline (story) — exibido no canto superior esquerdo. */
  questObjective?: string | null;
  /** Zona de destino do objetivo (para o botão "Ver no mapa"). */
  questTargetZoneId?: string | null;
  pendingToolUse: 'rod' | 'pickaxe' | null;
  onClearPendingToolUse: () => void;
  onToolFeedback?: (msg: string) => void;
  onEmptyPartyWarning?: () => void;
  modalOpen?: boolean;
  spriteMode?: SpriteMode;
}

const TILE_SIZE = 44;
// Zoom só do mundo (UI fica intacta): o mapa aparece ~40% maior, como no zoom 140% do navegador.
// Zoom adaptativo: em ponteiro coarse devolve ~9 tiles de largura (não ~6)
const WORLD_ZOOM =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches
    ? Math.max(1, Math.min(1.4, window.innerWidth / (44 * 9)))
    : 1.4;

export type OverworldTreeKind = 'oak' | 'pine' | 'sakura' | 'autumn' | 'palm';

/** Clareia/escurece uma cor hex simples (usado para dar volume à copa). */
const shadeHex = (hex: string, amt: number): string => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(((n >> 16) & 255) + amt);
  const g = clamp(((n >> 8) & 255) + amt);
  const b = clamp((n & 255) + amt);
  return `rgb(${r},${g},${b})`;
};

/**
 * Árvore de overworld no estilo do exemplo do usuário (copa em camadas, tronco com
 * raízes, sombra projetada e balanço de vento). Desenhada ancorada no "chão" do tile
 * e estourando para cima — o Y-sort já garante que o jogador passe por trás.
 */
const drawOverworldTree = (
  ctx: CanvasRenderingContext2D,
  kind: OverworldTreeKind,
  cx: number,
  groundY: number,
  timeSec: number,
  seed: number,
  treeColor: string,
  treeDark: string
) => {
  const S = 0.56;
  const wind = 0.55 + seed * 0.6;
  const sway = Math.sin(timeSec * 2.1 + cx * 0.05 + seed * 5.7) * 4.4 * wind;

  ctx.save();
  ctx.translate(cx, groundY);
  ctx.scale(S, S);

  // 1. Sombra projetada no solo
  ctx.fillStyle = 'rgba(10, 20, 15, 0.26)';
  ctx.beginPath();
  ctx.ellipse(4, 2, 40, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  if (kind === 'pine') {
    // Tronco
    ctx.fillStyle = '#3f2413';
    ctx.beginPath();
    ctx.roundRect(-8, -48, 16, 48, 3);
    ctx.fill();
    ctx.fillStyle = '#5c3718';
    ctx.fillRect(-5, -46, 4, 44);
    // Camadas de folhas (pinheiro)
    const tiers = [
      { y: -30, w: 50, h: 46, s: 0.35 },
      { y: -60, w: 42, h: 42, s: 0.55 },
      { y: -88, w: 33, h: 38, s: 0.8 },
      { y: -114, w: 23, h: 34, s: 1 },
    ];
    const pineDark = shadeHex(treeDark, -8);
    const pineMid = shadeHex(treeColor, -20);
    tiers.forEach((t, i) => {
      ctx.fillStyle = i % 2 === 0 ? pineDark : pineMid;
      ctx.beginPath();
      ctx.moveTo(sway * t.s, t.y - t.h);
      ctx.lineTo(-t.w, t.y);
      ctx.quadraticCurveTo(0, t.y + 6, t.w, t.y);
      ctx.closePath();
      ctx.fill();
      // Neve acumulada nas pontas em zonas geladas
      if (seed > 0.7) {
        ctx.fillStyle = 'rgba(241,245,249,0.75)';
        ctx.beginPath();
        ctx.moveTo(sway * t.s, t.y - t.h);
        ctx.lineTo(sway * t.s - t.w * 0.5, t.y - t.h * 0.5);
        ctx.lineTo(sway * t.s + t.w * 0.5, t.y - t.h * 0.5);
        ctx.closePath();
        ctx.fill();
      }
    });
  } else if (kind === 'palm') {
    const topX = 12 + sway;
    const topY = -112;
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4, -56, topX, topY);
    ctx.stroke();
    ctx.strokeStyle = '#8a5a2e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(1, -2);
    ctx.quadraticCurveTo(3, -56, topX, topY);
    ctx.stroke();
    // Coco
    ctx.fillStyle = '#5b3a1a';
    ctx.beginPath();
    ctx.arc(topX - 4, topY + 4, 4.5, 0, Math.PI * 2);
    ctx.arc(topX + 5, topY + 6, 4, 0, Math.PI * 2);
    ctx.fill();
    // Folhas em leque
    const leafDark = shadeHex(treeDark, -6);
    const leafMid = shadeHex(treeColor, -14);
    [-2.75, -2.25, -1.75, -1.25, -0.75, -0.3].forEach((ang, i) => {
      const endX = topX + Math.cos(ang) * 56;
      const endY = topY + Math.sin(ang) * 56 + 22;
      ctx.fillStyle = i % 2 === 0 ? leafDark : leafMid;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo((topX + endX) / 2, topY - 24, endX, endY);
      ctx.quadraticCurveTo((topX + endX) / 2 + 4, topY - 2, topX, topY);
      ctx.fill();
    });
  } else {
    // Carvalho / Sakura / Outono: mesma estrutura de copa em 3 camadas
    const palettes: Record<string, [string, string, string]> = {
      oak: [shadeHex(treeDark, -6), treeColor, shadeHex(treeColor, 34)],
      sakura: ['#be185d', '#f472b6', '#fbcfe8'],
      autumn: ['#9a3412', '#ea580c', '#fbbf24'],
    };
    const [dark, mid, light] = palettes[kind] || palettes.oak;

    // Tronco com raízes
    ctx.fillStyle = '#4a2e1b';
    ctx.beginPath();
    ctx.moveTo(-11, 0);
    ctx.quadraticCurveTo(-8, -22, -7, -66);
    ctx.lineTo(7, -66);
    ctx.quadraticCurveTo(8, -22, 11, 0);
    ctx.quadraticCurveTo(4, 3, 0, 1);
    ctx.quadraticCurveTo(-4, 3, -11, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#61391f';
    ctx.beginPath();
    ctx.moveTo(-2, -64);
    ctx.quadraticCurveTo(-1, -30, -4, -1);
    ctx.lineTo(1, -1);
    ctx.quadraticCurveTo(2, -30, 1, -64);
    ctx.closePath();
    ctx.fill();

    // Copa (balança em torno do tronco)
    ctx.translate(sway, 0);
    const blobs: [number, number, number][] = [
      [-30, -74, 26],
      [30, -74, 26],
      [0, -68, 28],
      [-20, -102, 27],
      [20, -102, 27],
      [0, -120, 31],
    ];
    // Camada escura (contorno)
    blobs.forEach(([bx, by, r]) => {
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.arc(bx, by + 5, r, 0, Math.PI * 2);
      ctx.fill();
    });
    // Camada média
    blobs.forEach(([bx, by, r]) => {
      ctx.fillStyle = mid;
      ctx.beginPath();
      ctx.arc(bx, by, r * 0.94, 0, Math.PI * 2);
      ctx.fill();
    });
    // Luz no topo-esquerda
    blobs.forEach(([bx, by, r]) => {
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.arc(bx - r * 0.24, by - r * 0.26, r * 0.58, 0, Math.PI * 2);
      ctx.fill();
    });
    // Textura: pontinhos de folha
    for (let i = 0; i < 10; i++) {
      const ang = i * 2.399;
      const rad = 10 + (i % 5) * 7;
      const lx = Math.cos(ang) * rad;
      const ly = -96 + Math.sin(ang) * rad * 0.8;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.14)';
      ctx.beginPath();
      ctx.arc(lx, ly, 1.6 + (i % 3) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
};

const SOLID_TILES = new Set<TileType>([
  'tree',
  'berry_tree',
  'rock',
  'ore',
  'wall',
  'roof_red',
  'roof_blue',
  'roof_gold',
  'mart_counter',
  'badge_gate',
  'interior_wall',
  'counter',
  'table',
  'slot_machine',
  'pc_desk',
  'cut_tree',
  'smash_rock',
  'boulder',
]);

/**
 * Encontro selvagem no piso (cavernas/túneis e interiores sem grama).
 * Ver `usesFloorEncounters` em data/worldMaps.ts — cache por zona porque
 * varrer 32×20 tiles a cada passo seria desperdício.
 */
const floorEncounterCache = new Map<string, boolean>();
const zoneUsesFloorEncounters = (z: WorldMapZone): boolean => {
  const hit = floorEncounterCache.get(z.id);
  if (hit !== undefined) return hit;
  const value = usesFloorEncounters(z);
  floorEncounterCache.set(z.id, value);
  return value;
};

/**
 * Props desenhados FORA do footprint do prédio (worldArt.drawBuilding):
 * banco do PokéCenter e cavalete/poste do PokéMart ocupam o tile à esquerda
 * da base. Sem isto, jogador/NPC atravessavam o banco visualmente.
 */
const isBuildingPropSolidTile = (z: WorldMapZone, x: number, y: number): boolean =>
  (z.buildings || []).some(
    (b) =>
      (b.kind === 'pokecenter' || b.kind === 'pokemart') &&
      x === b.x - 1 &&
      y === b.y + b.h - 1
  );

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  ambient?: boolean;
}

export const OverworldCanvas: React.FC<Props> = ({
  zone,
  playerPos,
  setPlayerPos,
  customization,
  party,
  leadPokemon,
  badges,
  onlinePlayers = [],
  useLiveRealtimePresences = false,
  selfUid,
  onPlayerClick,
  onOpenSocialPanel,
  defeatedNpcs,
  mountMode,
  setMountMode,
  hasPickaxe,
  hasRod,
  soundEnabled: _soundEnabled,
  onToggleSound: _onToggleSound,
  onStepGrass,
  onInteractNpc,
  onReadSign,
  onEnterBuilding,
  onStepHealPad,
  onStepTaken,
  onMineOre,
  onPickBerry,
  onFishWater,
  onPortalEnter,
  onOpenModal,
  dialogue,
  onAdvanceDialogue,
  minedNodes,
  oreCooldowns,
  specialOreNodes,
  goldRushEndsAt = 0,
  miningLevel,
  bestPickaxeId,
  bestRodId,
  pickedBerries,
  hmAccess,
  clearedTiles = [],
  boulderPositions = {},
  ownedItemIds = [],
  onClearTile,
  onPushBoulder,
  activeHordeOutbreaks,
  questObjective,
  questTargetZoneId,
  pendingToolUse,
  onClearPendingToolUse,
  onToolFeedback,
  onEmptyPartyWarning,
  modalOpen = false,
  spriteMode = '3d_showdown',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const followerWrapRef = useRef<HTMLDivElement | null>(null);
  const followerElRef = useRef<HTMLImageElement | null>(null);
  const followerMetaRef = useRef<{
    url: string;
    speciesId: number;
    shiny: boolean;
    loaded: boolean;
    metrics: SpriteTrimMetrics | null;
  } | null>(null);

  const [contextHint, setContextHint] = useState<string | null>(null);
  // Controles touch recolhíveis (mobile): lingueta ▶ abre, ◀ fecha a barra toda.
  const [touchUiOpen, setTouchUiOpen] = useState<boolean>(() => {
    try {
      const v = localStorage.getItem('pkm_touch_ui_open');
      return v === null ? true : v === '1';
    } catch {
      return true;
    }
  });
  const [coarsePointer, setCoarsePointer] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false
  );
  const forceTouchUi = (() => {
    try {
      return localStorage.getItem('pkm_touch_ui_force') === '1';
    } catch {
      return false;
    }
  })();
  const showTouchControls = coarsePointer || forceTouchUi;
  const setMobileUiOpen = (v: boolean) => {
    setTouchUiOpen(v);
    try {
      localStorage.setItem('pkm_touch_ui_open', v ? '1' : '0');
    } catch {
      /* ignora */
    }
  };
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(pointer: coarse)');
    const fn = () => setCoarsePointer(mq.matches);
    fn();
    mq.addEventListener?.('change', fn);
    window.addEventListener('resize', fn);
    return () => {
      mq.removeEventListener?.('change', fn);
      window.removeEventListener('resize', fn);
    };
  }, []);
  const touchSwipeRef = useRef<{ x: number; t: number } | null>(null);
  // Posições suavizadas dos outros jogadores online (presença por zona)
  // Estado visual dos outros jogadores online: posição suavizada + direção
  // e fase de passos (o boneco ANDA de verdade, não desliza parado).
  const onlineSmoothRef = useRef<
    Map<
      string,
      {
        x: number;
        y: number;
        tx: number; // alvo do último snapshot
        ty: number;
        px: number; // início do segmento de interpolação
        py: number;
        segStart: number; // performance.now() do início do segmento
        segDur: number; // duração do segmento (ms)
        vx: number; // velocidade do segmento (tiles/ms)
        vy: number;
        lastTargetAt: number; // quando o alvo mudou pela última vez
        walkPhase: number;
        dir: Direction;
        moving: boolean;
      }
    >
  >(new Map());
  // O loop de desenho vive em useEffect(..., []) e capturava a prop
  // onlinePlayers do PRIMEIRO render (ainda vazia — a presença chega depois):
  // por isso o chip DOM aparecia mas o sprite/nome nunca desenhavam. Ref
  // atualizado a cada render, mesmo padrão de simRef/callbacksRef.
  const onlinePlayersRef = useRef<
    { uid: string; username: string; x: number; y: number; style?: Record<string, string> }[]
  >([]);
  onlinePlayersRef.current = onlinePlayers;
  const liveRealtimeRef = useRef({ enabled: useLiveRealtimePresences, selfUid, zoneId: zone.id });
  liveRealtimeRef.current = { enabled: useLiveRealtimePresences, selfUid, zoneId: zone.id };
  const [followerUseFallback, setFollowerUseFallback] = useState(false);
  const [followerSide, setFollowerSide] = useState<'front' | 'back'>('front');
  const followerSideRef = useRef<'front' | 'back'>('front');
  const [hudNowMs, setHudNowMs] = useState(() => Date.now());
  const seasonalActive = getActiveSeasonalEvent(new Date(hudNowMs));
  const settings = useGameSettings();
  const tr = useTranslate();
  const uiLang = useUiLanguage();

  useEffect(() => {
    if (!goldRushEndsAt || goldRushEndsAt <= Date.now()) return;
    setHudNowMs(Date.now());
    const t = window.setInterval(() => setHudNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [goldRushEndsAt]);

  // A bike é um ITEM (como nos jogos): basta ter a Bicycle, não precisa de insígnia.
  // Mantemos a insígnia como fallback legado para saves antigos.
  const hasBike = ownedItemIds.includes('bicycle') || badges.length >= 1;
  const hasSurf = ownedItemIds.includes('surfboard') || badges.includes('cascade') || badges.length >= 2;
  const hasFly = badges.length >= 4; // HM02 Fly

  const getSafeTile = (z: WorldMapZone, x: number, y: number): TileType => {
    return z.tiles[y]?.[x] ?? 'grass';
  };

  const clampZonePos = (z: WorldMapZone, x: number, y: number) => ({
    x: Math.max(0, Math.min(Math.max(0, z.width - 1), Math.floor(Number.isFinite(x) ? x : 0))),
    y: Math.max(0, Math.min(Math.max(0, z.height - 1), Math.floor(Number.isFinite(y) ? y : 0))),
  });

  // --- Passeio de NPCs de cidade (guide): máquina de estados passo-a-passo ---
  // Para um tempo, vira, anda UM tile com as pernas sincronizadas, para de novo.
  // Posição lógica (conversa/colisão) = posição visual, sempre a <=1 tile do ponto original.
  type NpcWanderState = {
    tx: number; ty: number; rx: number; ry: number; dir: Direction;
    mode: 'idle' | 'walk'; startAt: number; until: number;
    fromX: number; fromY: number; toX: number; toY: number; phaseSeed: number;
  };
  const npcWanderRef = useRef<Map<string, NpcWanderState>>(new Map());
  const isWanderingNpc = (npc: MapNpc) => npc.role === 'guide' && !npc.healsParty && !npc.giftItemId;
  const getNpcLogicalTile = (z: WorldMapZone, npc: MapNpc) => {
    const st = npcWanderRef.current.get(`${z.id}:${npc.id}`);
    return st ? { x: st.tx, y: st.ty } : { x: npc.x, y: npc.y };
  };
  const updateNpcWander = (z: WorldMapZone, npc: MapNpc, timeSec: number): NpcWanderState => {
    const key = `${z.id}:${npc.id}`;
    const seed = npc.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    let st = npcWanderRef.current.get(key);
    if (!st) {
      st = {
        tx: npc.x, ty: npc.y, rx: npc.x, ry: npc.y, dir: npc.dir, mode: 'idle',
        startAt: 0, until: timeSec + 0.6 + (seed % 40) / 10,
        fromX: npc.x, fromY: npc.y, toX: npc.x, toY: npc.y, phaseSeed: seed,
      };
      npcWanderRef.current.set(key, st);
    }
    if (st.mode === 'walk') {
      const p = Math.min(1, Math.max(0, (timeSec - st.startAt) / 0.5));
      const e = p * p * (3 - 2 * p); // smoothstep: acelera no meio, pousa suave no destino
      st.rx = st.fromX + (st.toX - st.fromX) * e;
      st.ry = st.fromY + (st.toY - st.fromY) * e;
      if (p >= 1) {
        st.mode = 'idle';
        st.rx = st.tx;
        st.ry = st.ty;
        const atHome = st.tx === npc.x && st.ty === npc.y;
        st.until = timeSec + (atHome ? 1.4 + Math.random() * 2.6 : 0.9 + Math.random() * 1.6);
      }
      return st;
    }
    if (timeSec >= st.until) {
      const sim = simRef.current;
      const tileFree = (tx: number, ty: number) => {
        if (tx < 0 || ty < 0 || tx >= z.width || ty >= z.height) return false;
        if (sim.gridX === tx && sim.gridY === ty) return false;
        const tt = getSafeTile(z, tx, ty);
        if (SOLID_TILES.has(tt) || tt === 'water' || tt === 'deep_water' || tt === 'waterfall') return false;
        // Cercas/arbustos/tocos/pedras são sólidos também para NPCs (antes atravessavam)
        if (isDecorSolidTile(z, tx, ty)) return false;
        if (isBuildingPropSolidTile(z, tx, ty)) return false;
        if ((z.buildings || []).some((b) => tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h)) return false;
        if ((z.portals || []).some((p) => p.x === tx && p.y === ty)) return false;
        if ((z.signs || []).some((sg) => sg.x === tx && sg.y === ty)) return false;
        if ((z.npcs || []).some((o) => {
          if (o.id === npc.id) return false;
          const ot = getNpcLogicalTile(z, o);
          return ot.x === tx && ot.y === ty;
        })) return false;
        return true;
      };
      const dirs: { dx: number; dy: number; dir: Direction }[] = [
        { dx: 1, dy: 0, dir: 'right' },
        { dx: -1, dy: 0, dir: 'left' },
        { dx: 0, dy: 1, dir: 'down' },
        { dx: 0, dy: -1, dir: 'up' },
      ];
      const candidates = dirs
        .map((d) => ({ x: st!.tx + d.dx, y: st!.ty + d.dy, dir: d.dir }))
        .filter((c) => Math.abs(c.x - npc.x) + Math.abs(c.y - npc.y) <= 1 && tileFree(c.x, c.y));
      const atHome = st.tx === npc.x && st.ty === npc.y;
      const faceRandom = () => {
        const all: Direction[] = ['up', 'down', 'left', 'right'];
        st!.dir = all[Math.floor(Math.random() * 4)];
      };
      if (candidates.length === 0) {
        faceRandom();
        st.until = timeSec + 1.5 + Math.random() * 2;
      } else if (!atHome && Math.random() < 0.35) {
        // Fica mais um pouco no tile vizinho, olhando em volta
        faceRandom();
        st.until = timeSec + 1 + Math.random() * 1.5;
      } else {
        const c = candidates[Math.floor(Math.random() * candidates.length)];
        st.mode = 'walk';
        st.startAt = timeSec;
        st.fromX = st.tx;
        st.fromY = st.ty;
        st.toX = c.x;
        st.toY = c.y;
        st.tx = c.x;
        st.ty = c.y;
        st.dir = c.dir;
      }
    }
    return st;
  };

  // Decorações sólidas do mundo aberto (mesma lógica do passe 6.5): cerca/arbusto/toco/pedra/placa bloqueiam; cogumelo é pisável.
  const getDecorSolidKind = (z: WorldMapZone, x: number, y: number): string | null => {
    if (z.isInterior) return null;
    const t = getSafeTile(z, x, y);
    const zoneHash = z.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    // Mesma fórmula do tileHash do drawScene (escopo diferente): mantém colisão == desenho
    const decorHash = (hx: number, hy: number, salt: number): number => {
      let hh = Math.imul(hx + 37, 374761393) ^ Math.imul(hy + 91, 668265263) ^ Math.imul(salt + 13, 2147483647);
      hh = Math.imul(hh ^ (hh >>> 13), 1274126177);
      return ((hh ^ (hh >>> 16)) >>> 0) / 4294967296;
    };
    const h1 = decorHash(x, y, 311 + zoneHash);
    const blocked =
      (z.buildings || []).some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) ||
      isBuildingPropSolidTile(z, x, y) ||
      (z.portals || []).some((p) => p.x === x && p.y === y) ||
      (z.npcs || []).some((n) => { const t = getNpcLogicalTile(z, n); return t.x === x && t.y === y; }) ||
      (z.signs || []).some((sg) => sg.x === x && sg.y === y) ||
      (z.buildings || []).some(
        (b) => y === b.y + b.h && x >= b.x + Math.floor((b.w - 1) / 2) && x <= b.x + Math.floor(b.w / 2)
      );
    if (blocked) return null;
    if (t === 'grass') {
      const adjPath = z.tiles[y]?.[x + 1] === 'path' || z.tiles[y]?.[x - 1] === 'path';
      if (adjPath && h1 > 0.93) return 'fence';
      if (h1 > 0.972) return 'bush';
      if (h1 > 0.95) return 'stump';
      if (h1 > 0.93) return null; // cogumelo: pisável
      if (h1 > 0.915) return 'rockpile';
      return null;
    }
    return null;
  };
  const isDecorSolidTile = (z: WorldMapZone, x: number, y: number) => getDecorSolidKind(z, x, y) !== null;

  /** Cavernas/túneis onde Zubat e companhia fazem sentido. */
  const isBatCave = (z: WorldMapZone): boolean => {
    if (!z.isInterior) return false;
    const id = z.id;
    const label = `${z.name} ${z.subtitle}`.toLowerCase();
    return (
      id.includes('cave') ||
      id.includes('tunnel') ||
      id.includes('whirl') ||
      id.includes('ice_path') ||
      id.includes('dark_cave') ||
      id.includes('mt_moon') ||
      id.includes('mt_mortar') ||
      id.includes('rock_tunnel') ||
      id.includes('slowpoke_well') ||
      label.includes('caverna') ||
      label.includes('cave') ||
      label.includes('túnel') ||
      label.includes('tunnel') ||
      label.includes('mina')
    );
  };

  const isFollowerTileSafe = (z: WorldMapZone, x: number, y: number) => {
    if (x < 0 || y < 0 || x >= z.width || y >= z.height) return false;
    const t = getSafeTile(z, x, y);
    const cleared = clearedTiles.includes(`${z.id}:${x},${y}`);
    const prefix = `${z.id}:`;
    let boulderHere = false;
    for (const k of Object.keys(boulderPositions)) {
      if (!k.startsWith(prefix)) continue;
      const v = boulderPositions[k];
      if (v && v.x === x && v.y === y) {
        boulderHere = true;
        break;
      }
    }
    if (boulderHere) return false;
    if (t === 'cut_tree' || t === 'smash_rock') {
      if (!cleared) return false;
    } else if (t === 'boulder') {
      // Occupancy already checked above; a vacated origin is walkable.
    } else if (SOLID_TILES.has(t)) {
      return false;
    }
    if (t === 'water' || t === 'deep_water' || t === 'waterfall') return false;
    if (z.buildings.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)) return false;
    if (isBuildingPropSolidTile(z, x, y)) return false;
    if (isDecorSolidTile(z, x, y)) return false;
    return true;
  };

  const findSafeFollowerPos = (z: WorldMapZone, px: number, py: number) => {
    const candidates = [
      { x: px, y: py + 1 },
      { x: px - 1, y: py },
      { x: px + 1, y: py },
      { x: px, y: py - 1 },
    ];
    for (const c of candidates) {
      if (isFollowerTileSafe(z, c.x, c.y)) return c;
    }
    return { x: px, y: py };
  };

  const initialFollower = findSafeFollowerPos(zone, playerPos.x, playerPos.y);

  const waterSpriteCacheRef = useRef<Map<number, HTMLImageElement>>(new Map());

  const simRef = useRef({
    zoneId: zone.id,
    gridX: playerPos.x,
    gridY: playerPos.y,
    renderX: playerPos.x,
    renderY: playerPos.y,
    camX: 0,
    camY: 0,
    camReady: false,
    followerX: initialFollower.x,
    followerY: initialFollower.y,
    followerDir: 'down' as Direction,
    prevX: initialFollower.x,
    prevY: initialFollower.y,
    dir: 'down' as Direction,
    moving: false,
    moveProgress: 0,
    fromX: playerPos.x,
    fromY: playerPos.y,
    toX: playerPos.x,
    toY: playerPos.y,
    walkPhase: 0,
    heldKeys: new Set<string>(),
    stepCooldown: 0,
    healCooldown: 0,
    mountMode: 'walk' as 'walk' | 'bike' | 'surf',
    graceSteps: 3,
    drySteps: 0,
    particles: [] as Particle[],
    ambientParticles: [] as Particle[],
    grassRustles: new Map<string, number>(),
    waterJumpers: [] as { x: number; y: number; speciesId: number; progress: number; duration: number }[],
    fishing: null as null | {
      phase: 'cast' | 'wait' | 'bite';
      elapsed: number;
      waitDuration: number;
      targetX: number;
      targetY: number;
      nibbleAt: number;
      nibbled: boolean;
    },
    mining: null as null | {
      phase: 'windup' | 'strike1' | 'strike2' | 'shatter';
      elapsed: number;
      targetX: number;
      targetY: number;
      didHit1: boolean;
      didHit2: boolean;
    },
    trainerAggro: null as null | {
      npc: MapNpc;
      elapsed: number;
      duration: number;
    },
    // Diglett espiando de tocos/pedras (decorações sólidas) — vida ambiente
    diglett: null as null | { x: number; y: number; elapsed: number },
    diglettCooldown: 14,
  });

  const followerSpriteMode: SpriteMode =
    spriteMode === '2d' && followerSide === 'back' ? '3d_showdown' : spriteMode;

  const followerPrimaryUrl = leadPokemon
    ? getPokemonSpriteUrl(leadPokemon.speciesId, {
        mode: followerSpriteMode,
        shiny: leadPokemon.shiny,
        side: followerSide,
        formId: leadPokemon.formId,
      })
    : '';

  const followerFallbackUrl = leadPokemon
    ? followerSide === 'back'
      ? getPokemonSpriteUrl(leadPokemon.speciesId, {
          mode: spriteMode,
          shiny: leadPokemon.shiny,
          side: 'front',
          formId: leadPokemon.formId,
        })
      : getPokemonFallbackUrl(leadPokemon.speciesId, leadPokemon.shiny, {
          formId: leadPokemon.formId,
        })
    : '';

  const followerArtFallbackUrl = leadPokemon
    ? getPokemonFallbackUrl(leadPokemon.speciesId, leadPokemon.shiny, {
        formId: leadPokemon.formId,
      })
    : '';

  const activeFollowerUrl = followerUseFallback ? followerFallbackUrl : followerPrimaryUrl;

  if (leadPokemon && activeFollowerUrl) {
    if (followerMetaRef.current?.url !== activeFollowerUrl) {
      const cached = getCachedSpriteMetrics(activeFollowerUrl) ?? null;
      const sameSpeciesMetrics =
        followerMetaRef.current?.speciesId === leadPokemon.speciesId &&
        followerMetaRef.current?.shiny === leadPokemon.shiny
          ? followerMetaRef.current?.metrics ?? null
          : null;
      followerMetaRef.current = {
        url: activeFollowerUrl,
        speciesId: leadPokemon.speciesId,
        shiny: leadPokemon.shiny,
        loaded: Boolean(cached) || Boolean(sameSpeciesMetrics),
        metrics: cached || sameSpeciesMetrics,
      };
    }
  } else {
    followerMetaRef.current = null;
  }

  useEffect(() => {
    setFollowerUseFallback(false);
  }, [leadPokemon?.speciesId, leadPokemon?.formId, leadPokemon?.shiny, spriteMode, followerSide]);

  useEffect(() => {
    if (!leadPokemon) return;
    const frontUrl = getPokemonSpriteUrl(leadPokemon.speciesId, {
      mode: spriteMode,
      shiny: leadPokemon.shiny,
      side: 'front',
      formId: leadPokemon.formId,
    });
    const backUrl = getPokemonSpriteUrl(leadPokemon.speciesId, {
      mode: spriteMode === '2d' ? '3d_showdown' : spriteMode,
      shiny: leadPokemon.shiny,
      side: 'back',
      formId: leadPokemon.formId,
    });
    loadSpriteMetrics(frontUrl).catch(() => {});
    loadSpriteMetrics(backUrl).catch(() => {});
  }, [leadPokemon?.speciesId, leadPokemon?.formId, leadPokemon?.shiny, spriteMode]);

  useEffect(() => {
    if (!activeFollowerUrl || !leadPokemon) return;
    let cancelled = false;
    loadSpriteMetrics(activeFollowerUrl).then((m) => {
      if (cancelled) return;
      if (followerMetaRef.current && followerMetaRef.current.url === activeFollowerUrl) {
        followerMetaRef.current.metrics = m;
        followerMetaRef.current.loaded = true;
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeFollowerUrl, leadPokemon?.speciesId, leadPokemon?.shiny]);

  useLayoutEffect(() => {
    const s = simRef.current;
    const clamped = clampZonePos(zone, playerPos.x, playerPos.y);
    if (s.zoneId !== zone.id || (!s.moving && (s.gridX !== clamped.x || s.gridY !== clamped.y))) {
      const safeFollower = findSafeFollowerPos(zone, clamped.x, clamped.y);
      if (s.zoneId !== zone.id) {
        s.camReady = false;
      }
      s.zoneId = zone.id;
      s.gridX = clamped.x;
      s.gridY = clamped.y;
      s.renderX = clamped.x;
      s.renderY = clamped.y;
      s.fromX = clamped.x;
      s.fromY = clamped.y;
      s.toX = clamped.x;
      s.toY = clamped.y;
      s.followerX = safeFollower.x;
      s.followerY = safeFollower.y;
      s.followerDir = 'down';
      if (followerSideRef.current !== 'front') {
        followerSideRef.current = 'front';
        setFollowerSide('front');
      }
      s.prevX = safeFollower.x;
      s.prevY = safeFollower.y;
      s.moving = false;
      s.moveProgress = 0;
      s.drySteps = 0;
      s.graceSteps = 2;
      s.ambientParticles = [];
      s.grassRustles.clear();
      s.waterJumpers = [];
      s.fishing = null;
      s.mining = null;
      s.trainerAggro = null;
      s.diglett = null;
      s.diglettCooldown = 10 + Math.random() * 12;
      if (zone.isInterior && s.mountMode === 'bike') {
        s.mountMode = 'walk';
        setMountMode('walk');
      }
    }
  }, [zone, zone.id, zone.isInterior, playerPos.x, playerPos.y, setMountMode]);

  useEffect(() => {
    simRef.current.mountMode = mountMode;
  }, [mountMode]);

  const callbacksRef = useRef({
    zone,
    badges,
    defeatedNpcs,
    customization,
    leadPokemon,
    dialogue,
    minedNodes,
    oreCooldowns,
    specialOreNodes,
    miningLevel,
    bestPickaxeId,
    bestRodId,
    pickedBerries,
    hmAccess,
    clearedTiles,
    boulderPositions,
    ownedItemIds,
    onClearTile,
    onPushBoulder,
    activeHordeOutbreaks,
    hasBike,
    hasSurf,
    hasFly,
    hasPickaxe,
    hasRod,
    hasPokemon: party.length > 0,
    setPlayerPos,
    onStepGrass,
    onInteractNpc,
    onReadSign,
    onEnterBuilding,
    onStepHealPad,
    onStepTaken,
    onMineOre,
    onPickBerry,
    onFishWater,
    onPortalEnter,
    onAdvanceDialogue,
    onOpenModal,
    setMountMode,
    setContextHint,
    onToolFeedback,
    onEmptyPartyWarning,
    modalOpen,
    settings,
    uiLang,
  });
  callbacksRef.current = {
    zone,
    badges,
    defeatedNpcs,
    customization,
    leadPokemon,
    dialogue,
    minedNodes,
    oreCooldowns,
    specialOreNodes,
    miningLevel,
    bestPickaxeId,
    bestRodId,
    pickedBerries,
    hmAccess,
    clearedTiles,
    boulderPositions,
    ownedItemIds,
    onClearTile,
    onPushBoulder,
    activeHordeOutbreaks,
    hasBike,
    hasSurf,
    hasFly,
    hasPickaxe,
    hasRod,
    hasPokemon: party.length > 0,
    setPlayerPos,
    onStepGrass,
    onInteractNpc,
    onReadSign,
    onEnterBuilding,
    onStepHealPad,
    onStepTaken,
    onMineOre,
    onPickBerry,
    onFishWater,
    onPortalEnter,
    onAdvanceDialogue,
    onOpenModal,
    setMountMode,
    setContextHint,
    onToolFeedback,
    onEmptyPartyWarning,
    modalOpen,
    settings,
    uiLang,
  };

  useEffect(() => {
    if (modalOpen) {
      simRef.current.heldKeys.clear();
    }
  }, [modalOpen]);

  const getFacingTile = (x: number, y: number, dir: Direction) => {
    const dx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
    const dy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
    return { fx: x + dx, fy: y + dy, dx, dy };
  };

  const findBuildingAtDoor = (z: WorldMapZone, tx: number, ty: number): MapBuilding | undefined => {
    return z.buildings.find((b) => {
      const doorMinX = b.x + Math.floor((b.w - 1) / 2);
      const doorMaxX = b.x + Math.floor(b.w / 2);
      return ty === b.y + b.h - 1 && tx >= doorMinX && tx <= doorMaxX;
    });
  };

  const isOreOnCooldown = (key: string) => {
    const cb = callbacksRef.current;
    const expiresAt = cb.oreCooldowns[key] || 0;
    return expiresAt > Date.now() || cb.minedNodes.includes(key);
  };

  const startFishing = (targetX: number, targetY: number) => {
    const s = simRef.current;
    const cb = callbacksRef.current;
    if (s.moving || s.fishing || s.mining || cb.dialogue) return;
    if (!cb.hasPokemon) {
      s.heldKeys.clear();
      cb.onEmptyPartyWarning?.();
      return;
    }
    const fieldFx = getOverworldFieldEffects(cb.leadPokemon);
    const rodTier = ROD_TIERS.find((r) => r.id === cb.bestRodId) || ROD_TIERS[0];
    const totalSpeedMult = fieldFx.fishingSpeedMult * rodTier.speedMult;
    s.heldKeys.clear();
    sound.playCast();
    s.fishing = {
      phase: 'cast',
      elapsed: 0,
      waitDuration: (1.05 + Math.random() * 0.7) * totalSpeedMult,
      targetX,
      targetY,
      nibbleAt: (0.45 + Math.random() * 0.3) * totalSpeedMult,
      nibbled: false,
    };
  };

  const startMining = (targetX: number, targetY: number) => {
    const s = simRef.current;
    const cb = callbacksRef.current;
    if (s.moving || s.fishing || s.mining || cb.dialogue) return;
    const key = `${cb.zone.id}:${targetX},${targetY}`;
    if (isOreOnCooldown(key)) return;
    s.heldKeys.clear();
    sound.playClick();
    s.mining = {
      phase: 'windup',
      elapsed: 0,
      targetX,
      targetY,
      didHit1: false,
      didHit2: false,
    };
  };

  const handleActionPress = () => {
    const cb = callbacksRef.current;
    const uiLang = cb.uiLang;
    if (simRef.current.fishing || simRef.current.mining || simRef.current.trainerAggro) return;
    if (cb.dialogue) {
      sound.playClick();
      cb.onAdvanceDialogue();
      return;
    }
    const s = simRef.current;
    const { fx, fy, dx, dy } = getFacingTile(s.gridX, s.gridY, s.dir);

    // HM08 Dive: mergulhar a partir do tile atual ou do tile à frente (spots de água profunda)
    if (cb.hmAccess?.dive) {
      const spots = DIVE_SPOTS[cb.zone.id] ?? [];
      const spot = spots.find((sp) => (sp.x === s.gridX && sp.y === s.gridY) || (sp.x === fx && sp.y === fy));
      if (spot) {
        sound.playClick();
        cb.onPortalEnter(spot.targetZoneId, spot.targetX, spot.targetY);
        return;
      }
    }

    // Building door entry
    if (s.dir === 'up') {
      const doorBuilding = findBuildingAtDoor(cb.zone, fx, fy);
      if (doorBuilding) {
        sound.playStep();
        cb.onEnterBuilding(doorBuilding);
        return;
      }
    }

    if (fx >= 0 && fy >= 0 && fx < cb.zone.width && fy < cb.zone.height && getSafeTile(cb.zone, fx, fy) === 'pc_desk') {
      sound.playClick();
      cb.onOpenModal('pc');
      return;
    }

    if (fx >= 0 && fy >= 0 && fx < cb.zone.width && fy < cb.zone.height && getSafeTile(cb.zone, fx, fy) === 'slot_machine') {
      sound.playClick();
      cb.onOpenModal('casino_slots');
      return;
    }

    // Direct or over-the-counter NPC interaction (posição lógica = onde ele está passeando)
    const npcAt = (x: number, y: number) =>
      cb.zone.npcs.find((n) => { const t = getNpcLogicalTile(cb.zone, n); return t.x === x && t.y === y; });
    let npc =
      npcAt(fx, fy) ||
      cb.zone.npcs.find((n) => { const t = getNpcLogicalTile(cb.zone, n); return Math.abs(t.x - s.gridX) + Math.abs(t.y - s.gridY) === 1; });
    if (!npc && fx >= 0 && fy >= 0 && fx < cb.zone.width && fy < cb.zone.height && getSafeTile(cb.zone, fx, fy) === 'counter') {
      npc =
        npcAt(fx + dx, fy + dy) ||
        cb.zone.npcs.find((n) => { const t = getNpcLogicalTile(cb.zone, n); return t.y === fy + dy && Math.abs(t.x - fx) <= 1; });
    }
    if (npc) {
      sound.playClick();
      cb.onInteractNpc(npc);
      return;
    }

    const sign =
      cb.zone.signs.find((sg) => sg.x === fx && sg.y === fy) ||
      cb.zone.signs.find((sg) => Math.abs(sg.x - s.gridX) + Math.abs(sg.y - s.gridY) === 1);
    if (sign) {
      sound.playClick();
      cb.onReadSign(sign);
      return;
    }

    if (fx >= 0 && fy >= 0 && fx < cb.zone.width && fy < cb.zone.height) {
      const tile = getSafeTile(cb.zone, fx, fy);
      if (tile === 'berry_tree') {
        const key = `${cb.zone.id}:${fx},${fy}`;
        if (!cb.pickedBerries.includes(key)) {
          const berryColors = ['#f43f5e', '#fb923c', '#facc15', '#38bdf8', '#4ade80'];
          for (let i = 0; i < 12; i++) {
            s.particles.push({
              x: fx * TILE_SIZE + 22,
              y: fy * TILE_SIZE + 16,
              vx: (Math.random() - 0.5) * 115,
              vy: -40 - Math.random() * 65,
              life: 0.62,
              maxLife: 0.62,
              color: berryColors[i % berryColors.length],
              size: 4.5,
            });
          }
          sound.playHeal();
          cb.onPickBerry(fx, fy);
          cb.setContextHint(null);
        }
        return;
      }
      if (tile === 'ore' && cb.hasPickaxe) {
        const key = `${cb.zone.id}:${fx},${fy}`;
        if (!isOreOnCooldown(key)) {
          startMining(fx, fy);
          cb.setContextHint(null);
        } else {
          const secsLeft = Math.max(1, Math.ceil(((cb.oreCooldowns[key] || 0) - Date.now()) / 1000));
          cb.onToolFeedback?.(uiLang === 'en' ? `⏳ This mineral vein regenerates in ${secsLeft}s.` : `⏳ Este veio mineral se regenera em ${secsLeft}s.`);
        }
        return;
      }
      if (tile === 'cut_tree') {
        const key = `${cb.zone.id}:${fx},${fy}`;
        if ((cb.clearedTiles || []).includes(key)) return;
        if (cb.hmAccess?.cut) {
          for (let i = 0; i < 10; i++) {
            s.particles.push({
              x: fx * TILE_SIZE + 22,
              y: fy * TILE_SIZE + 16,
              vx: (Math.random() - 0.5) * 130,
              vy: -30 - Math.random() * 70,
              life: 0.55,
              maxLife: 0.55,
              color: i % 2 === 0 ? '#4ade80' : '#166534',
              size: 4,
            });
          }
          sound.playClick();
          cb.onClearTile?.(fx, fy);
          cb.setContextHint(null);
        } else {
          cb.onToolFeedback?.(uiLang === 'en' ? '🌳 A dense bush blocks the way… You need Cut (HM01)!' : '🌳 Um arbusto denso bloqueia o caminho… Você precisa de Cut (HM01)!');
        }
        return;
      }
      if (tile === 'smash_rock') {
        const key = `${cb.zone.id}:${fx},${fy}`;
        if ((cb.clearedTiles || []).includes(key)) return;
        if (cb.hmAccess?.rockSmash) {
          for (let i = 0; i < 12; i++) {
            s.particles.push({
              x: fx * TILE_SIZE + 22,
              y: fy * TILE_SIZE + 20,
              vx: (Math.random() - 0.5) * 150,
              vy: -40 - Math.random() * 80,
              life: 0.6,
              maxLife: 0.6,
              color: i % 2 === 0 ? '#a8a29e' : '#57534e',
              size: 4.5,
            });
          }
          sound.playClick();
          cb.onClearTile?.(fx, fy);
          cb.setContextHint(null);
        } else {
          cb.onToolFeedback?.(uiLang === 'en' ? '🪨 A fragile rock blocks the way… You need Rock Smash (HM06)!' : '🪨 Uma pedra frágil bloqueia o caminho… Você precisa de Rock Smash (HM06)!');
        }
        return;
      }
      if (tile === 'boulder') {
        if (!cb.hmAccess?.strength) {
          cb.onToolFeedback?.(uiLang === 'en' ? '⬜ A heavy rock lies on the ground… You need Strength (HM04) to push it!' : '⬜ Uma pedra pesada está no chão… Você precisa de Strength (HM04) para empurrá-la!');
          return;
        }
        const bp = cb.boulderPositions || {};
        const prefix = `${cb.zone.id}:`;
        let originKey = `${prefix}${fx},${fy}`;
        let curX = fx;
        let curY = fy;
        for (const k of Object.keys(bp)) {
          if (!k.startsWith(prefix)) continue;
          const v = bp[k];
          if (v && v.x === fx && v.y === fy) {
            originKey = k;
            curX = v.x;
            curY = v.y;
            break;
          }
        }
        const occupied = new Set<string>();
        for (const k of Object.keys(bp)) {
          if (!k.startsWith(prefix)) continue;
          const v = bp[k];
          if (v) occupied.add(`${v.x},${v.y}`);
        }
        let tx = curX;
        let ty = curY;
        if (s.dir === 'up') ty -= 1;
        else if (s.dir === 'down') ty += 1;
        else if (s.dir === 'left') tx -= 1;
        else if (s.dir === 'right') tx += 1;
        if ((tx === curX && ty === curY) || tx < 0 || ty < 0 || tx >= cb.zone.width || ty >= cb.zone.height) return;
        const destTile = getSafeTile(cb.zone, tx, ty);
        if (destTile === 'water' || destTile === 'deep_water') {
          cb.onToolFeedback?.(uiLang === 'en' ? '💧 The rock would fall into the water!' : '💧 A pedra cairia na água!');
          return;
        }
        if ((SOLID_TILES.has(destTile) || isDecorSolidTile(cb.zone, tx, ty)) && destTile !== 'boulder' && destTile !== 'cut_tree' && destTile !== 'smash_rock') {
          cb.onToolFeedback?.(uiLang === 'en' ? '🧱 Not enough room to push the rock!' : '🧱 Não há espaço para empurrar a pedra!');
          return;
        }
        if (occupied.has(`${tx},${ty}`)) {
          cb.onToolFeedback?.(uiLang === 'en' ? '🧱 Another rock is in the way!' : '🧱 Outra pedra está no caminho!');
          return;
        }
        const destCleared = (cb.clearedTiles || []).includes(`${cb.zone.id}:${tx},${ty}`);
        if ((destTile === 'cut_tree' || destTile === 'smash_rock') && !destCleared) {
          cb.onToolFeedback?.(uiLang === 'en' ? '🧱 The obstacle blocks the rock!' : '🧱 O obstáculo bloqueia a pedra!');
          return;
        }
        const destIsEntity =
          cb.zone.buildings.some((b) => tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h) ||
          isBuildingPropSolidTile(cb.zone, tx, ty) ||
          cb.zone.signs.some((sg) => sg.x === tx && sg.y === ty) ||
          cb.zone.npcs.some((n) => { const t = getNpcLogicalTile(cb.zone, n); return t.x === tx && t.y === ty; });
        if (destIsEntity) {
          cb.onToolFeedback?.(uiLang === 'en' ? '🧱 Not enough room to push the rock!' : '🧱 Não há espaço para empurrar a pedra!');
          return;
        }
        if (originKey !== `${prefix}${tx},${ty}`) {
          sound.playClick();
          cb.onPushBoulder?.(fx, fy, tx, ty);
          cb.setContextHint(null);
        }
        return;
      }
      if ((tile === 'water' || tile === 'deep_water') && !cb.zone.isInterior) {
        if (s.mountMode === 'surf') {
          if (cb.hasRod) startFishing(fx, fy);
        } else if (cb.hasSurf) {
          const blockedByEntity =
            cb.zone.buildings.some((b) => fx >= b.x && fx < b.x + b.w && fy >= b.y && fy < b.y + b.h) ||
            cb.zone.signs.some((sg) => sg.x === fx && sg.y === fy) ||
            cb.zone.npcs.some((n) => { const t = getNpcLogicalTile(cb.zone, n); return t.x === fx && t.y === fy; });
          if (!s.moving && !blockedByEntity) {
            s.heldKeys.clear();
            s.mountMode = 'surf';
            cb.setMountMode('surf');
            s.moving = true;
            s.moveProgress = 0;
            s.fromX = s.gridX;
            s.fromY = s.gridY;
            s.toX = fx;
            s.toY = fy;
            for (let i = 0; i < 10; i++) {
              const ang = (Math.PI * 2 * i) / 10;
              s.particles.push({
                x: fx * TILE_SIZE + 22,
                y: fy * TILE_SIZE + 26,
                vx: Math.cos(ang) * (40 + Math.random() * 28),
                vy: -28 - Math.random() * 34,
                life: 0.45,
                maxLife: 0.45,
                color: i % 2 === 0 ? '#e0f2fe' : '#38bdf8',
                size: 3.6,
              });
            }
            sound.playStep();
          }
        } else if (cb.hasRod) {
          startFishing(fx, fy);
        }
        return;
      }
    }

    const curTile = getSafeTile(cb.zone, s.gridX, s.gridY);
    if ((curTile === 'water' || curTile === 'deep_water') && !cb.zone.isInterior && cb.hasRod) {
      startFishing(s.gridX, s.gridY);
    }
  };

  const tryFishFacingOrCurrent = (notifyIfUnavailable = false): boolean => {
    const s = simRef.current;
    const cb = callbacksRef.current;
    const uiLang = cb.uiLang;
    if (!cb.hasRod || s.moving || s.fishing || s.mining || cb.dialogue) return false;
    const { fx, fy } = getFacingTile(s.gridX, s.gridY, s.dir);
    if (fx >= 0 && fy >= 0 && fx < cb.zone.width && fy < cb.zone.height) {
      const facingTile = getSafeTile(cb.zone, fx, fy);
      if (facingTile === 'water' || facingTile === 'deep_water') {
        startFishing(fx, fy);
        return true;
      }
    }
    const curTile = getSafeTile(cb.zone, s.gridX, s.gridY);
    if (curTile === 'water' || curTile === 'deep_water') {
      startFishing(s.gridX, s.gridY);
      return true;
    }
    if (notifyIfUnavailable && cb.onToolFeedback) {
      cb.onToolFeedback(uiLang === 'en' ? '🎣 Face the water to cast your Fishing Rod!' : '🎣 Fique de frente para a água para lançar a Vara de Pescar!');
    }
    return false;
  };

  useEffect(() => {
    if (!pendingToolUse) return;
    const s = simRef.current;
    const cb = callbacksRef.current;
    const uiLang = cb.uiLang;
    const { fx, fy } = getFacingTile(s.gridX, s.gridY, s.dir);
    let used = false;
    if (pendingToolUse === 'rod') {
      used = tryFishFacingOrCurrent(true);
    } else if (fx >= 0 && fy >= 0 && fx < cb.zone.width && fy < cb.zone.height) {
      const tile = getSafeTile(cb.zone, fx, fy);
      const key = `${cb.zone.id}:${fx},${fy}`;
      if (pendingToolUse === 'pickaxe' && tile === 'ore' && !isOreOnCooldown(key)) {
        startMining(fx, fy);
        used = true;
      }
    }
    if (!used && pendingToolUse !== 'rod' && cb.onToolFeedback) {
      cb.onToolFeedback(uiLang === 'en' ? '⛏️ Face an available ore rock to mine it!' : '⛏️ Fique de frente para uma rocha mineral disponível para minerar!');
    }
    onClearPendingToolUse();
  }, [pendingToolUse, onClearPendingToolUse]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const cb = callbacksRef.current;
      const uiLang = cb.uiLang;
      if (cb.modalOpen || simRef.current.fishing || simRef.current.mining || simRef.current.trainerAggro) return;
      const key = e.key.toLowerCase();
      const ow = cb.settings.overworldHotkeys;
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        e.preventDefault();
      }

      if (key === 'escape') {
        if (cb.dialogue) cb.onAdvanceDialogue();
        else cb.onOpenModal('pause');
        return;
      }
      if (key === ' ' || key === 'enter' || matchesHotkey(e.key, ow.interact)) {
        if (!e.repeat) handleActionPress();
        return;
      }
      if (matchesHotkey(e.key, ow.bike) && !e.repeat && !cb.dialogue) {
        if (cb.hasBike && !cb.zone.isInterior) {
          sound.playClick();
          cb.setMountMode((prev) => (prev === 'bike' ? 'walk' : 'bike'));
        }
        return;
      }
      if (matchesHotkey(e.key, ow.fish) && !e.repeat && !cb.dialogue && cb.hasRod) {
        tryFishFacingOrCurrent(true);
        return;
      }
      if (matchesHotkey(e.key, ow.map) && !e.repeat && !cb.dialogue) {
        if (cb.hasFly) {
          sound.playClick();
          cb.onOpenModal('fly_map');
        } else {
          sound.playClick();
          cb.onToolFeedback?.(uiLang === 'en' ? 'You need HM02 Fly (4 badges) to use Fly.' : 'Voce precisa da HM02 Fly (4 insignias) para usar Fly.');
        }
        return;
      }
      if (matchesHotkey(e.key, ow.bag) && !e.repeat && !cb.dialogue) {
        sound.playClick();
        cb.onOpenModal('bag');
        return;
      }
      if (matchesHotkey(e.key, ow.pc) && !e.repeat && !cb.dialogue) {
        sound.playClick();
        cb.onOpenModal('pc');
        return;
      }

      simRef.current.heldKeys.add(key);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      simRef.current.heldKeys.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      simRef.current.heldKeys.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const resizeCanvas = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nextW = Math.max(1, Math.floor(rect.width * dpr));
      const nextH = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    const containerEl = containerRef.current;
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' && containerEl
        ? new ResizeObserver(() => resizeCanvas())
        : null;
    if (resizeObserver && containerEl) {
      resizeObserver.observe(containerEl);
    }

    const getBoulderOccupancy = (z: WorldMapZone) => {
      const cb = callbacksRef.current;
      const bp = cb.boulderPositions || {};
      const prefix = `${z.id}:`;
      const occupied = new Set<string>();
      const vacated = new Set<string>();
      for (const key of Object.keys(bp)) {
        if (!key.startsWith(prefix)) continue;
        const val = bp[key];
        if (!val || typeof val.x !== 'number' || typeof val.y !== 'number') continue;
        const origin = key.slice(prefix.length);
        occupied.add(`${val.x},${val.y}`);
        if (origin !== `${val.x},${val.y}`) vacated.add(origin);
      }
      return { occupied, vacated };
    };

    const canWalkTile = (x: number, y: number): boolean => {
      const cb = callbacksRef.current;
      const z = cb.zone;
      if (x < 0 || y < 0 || x >= z.width || y >= z.height) return false;
      const tile = getSafeTile(z, x, y);
      const tileKey = `${x},${y}`;
      const zoneTileKey = `${z.id}:${x},${y}`;
      const cleared = (cb.clearedTiles || []).includes(zoneTileKey);
      const boulderOcc = getBoulderOccupancy(z);

      if (tile === 'cut_tree' || tile === 'smash_rock') {
        if (!cleared) return false;
      } else if (tile === 'boulder') {
        if (boulderOcc.occupied.has(tileKey)) return false;
        if (!boulderOcc.vacated.has(tileKey)) return false;
      } else {
        if (SOLID_TILES.has(tile)) return false;
        if (boulderOcc.occupied.has(tileKey)) return false;
      }

      // Cachoeira (HM07): entra/sobe/desce só na vertical da coluna
      const curX = simRef.current.gridX;
      const curY = simRef.current.gridY;
      const curTile = getSafeTile(z, curX, curY);
      const verticalStep = x === curX && Math.abs(y - curY) === 1;
      if (tile === 'waterfall') {
        if (!cb.hmAccess?.waterfall) return false;
        return verticalStep;
      }
      if (curTile === 'waterfall' && !verticalStep) return false;

      if (
        (tile === 'water' || tile === 'deep_water') &&
        (z.isInterior || !cb.hasSurf || simRef.current.mountMode !== 'surf')
      ) {
        return false;
      }
      if (z.buildings.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)) return false;
      if (isBuildingPropSolidTile(z, x, y)) return false;
      if (z.signs.some((sg) => sg.x === x && sg.y === y)) return false;
      if (z.npcs.some((n) => { const t = getNpcLogicalTile(z, n); return t.x === x && t.y === y; })) return false;
      if (isDecorSolidTile(z, x, y)) return false;
      return true;
    };

    const findLineOfSightTrainer = (
      z: WorldMapZone,
      gx: number,
      gy: number,
      defeatedNpcsList: string[]
    ): MapNpc | null => {
      for (const npc of z.npcs) {
        if (npc.role !== 'trainer' || !npc.team || npc.team.length === 0) continue;
        if (defeatedNpcsList.includes(npc.id)) continue;
        const range = npc.sightRange ?? (z.isInterior ? 4 : 3);
        const dx = npc.dir === 'left' ? -1 : npc.dir === 'right' ? 1 : 0;
        const dy = npc.dir === 'up' ? -1 : npc.dir === 'down' ? 1 : 0;
        for (let step = 1; step <= range; step++) {
          const cx = npc.x + dx * step;
          const cy = npc.y + dy * step;
          if (cx < 0 || cy < 0 || cx >= z.width || cy >= z.height) break;
          if (cx === gx && cy === gy) return npc;
          const tile = getSafeTile(z, cx, cy);
          if (SOLID_TILES.has(tile) || tile === 'water' || tile === 'deep_water') break;
          if (z.buildings.some((b) => cx >= b.x && cx < b.x + b.w && cy >= b.y && cy < b.y + b.h)) break;
          if (isBuildingPropSolidTile(z, cx, cy)) break;
          if (z.signs.some((sg) => sg.x === cx && sg.y === cy)) break;
          if (z.npcs.some((other) => { if (other.id === npc.id) return false; const ot = getNpcLogicalTile(z, other); return ot.x === cx && ot.y === cy; })) break;
        }
      }
      return null;
    };

    const updateContextHint = () => {
      const cb = callbacksRef.current;
      const uiLang = cb.uiLang;
      const s = simRef.current;
      const { fx, fy, dx, dy } = getFacingTile(s.gridX, s.gridY, s.dir);

      if (s.dir === 'up') {
        const doorB = findBuildingAtDoor(cb.zone, fx, fy);
        if (doorB) {
          cb.setContextHint(uiLang === 'en' ? `[↑ / E] Enter · ${doorB.label || 'Building'}` : `[↑ / E] Entrar · ${doorB.label || 'Prédio'}`);
          return;
        }
      }

      if (fx >= 0 && fy >= 0 && fx < cb.zone.width && fy < cb.zone.height && getSafeTile(cb.zone, fx, fy) === 'pc_desk') {
        cb.setContextHint(uiLang === 'en' ? `[E / Space] Access PC (Captured Pokémon)` : `[E / Espaço] Acessar PC (Pokémon Capturados)`);
        return;
      }
      if (fx >= 0 && fy >= 0 && fx < cb.zone.width && fy < cb.zone.height && getSafeTile(cb.zone, fx, fy) === 'slot_machine') {
        cb.setContextHint(uiLang === 'en' ? `[E / Space] Play Slots` : `[E / Espaço] Jogar Caça-Níqueis`);
        return;
      }
      if (fx >= 0 && fy >= 0 && fx < cb.zone.width && fy < cb.zone.height && getSafeTile(cb.zone, fx, fy) === 'portal') {
        const facingPortal = cb.zone.portals.find((p) => p.x === fx && p.y === fy);
        if (facingPortal) {
          cb.setContextHint(uiLang === 'en' ? `→ ${facingPortal.label || 'Proceed'}` : `→ ${facingPortal.label || 'Avançar'}`);
          return;
        }
      }

      const npcAtHint = (x: number, y: number) =>
        cb.zone.npcs.find((n) => { const t = getNpcLogicalTile(cb.zone, n); return t.x === x && t.y === y; });
      let npc =
        npcAtHint(fx, fy) ||
        cb.zone.npcs.find((n) => { const t = getNpcLogicalTile(cb.zone, n); return Math.abs(t.x - s.gridX) + Math.abs(t.y - s.gridY) === 1; });
      if (!npc && fx >= 0 && fy >= 0 && fx < cb.zone.width && fy < cb.zone.height && getSafeTile(cb.zone, fx, fy) === 'counter') {
        npc =
          npcAtHint(fx + dx, fy + dy) ||
          cb.zone.npcs.find((n) => { const t = getNpcLogicalTile(cb.zone, n); return t.y === fy + dy && Math.abs(t.x - fx) <= 1; });
      }
      const interactKeyLabel = formatKeyLabel(cb.settings.overworldHotkeys.interact);
      const fishKeyLabel = formatKeyLabel(cb.settings.overworldHotkeys.fish);
      if (npc) {
        cb.setContextHint(uiLang === 'en' ? `[${interactKeyLabel} / Space] Talk · ${npc.name}` : `[${interactKeyLabel} / Espaço] Falar · ${npc.name}`);
        return;
      }
      const sign =
        cb.zone.signs.find((sg) => sg.x === fx && sg.y === fy) ||
        cb.zone.signs.find((sg) => Math.abs(sg.x - s.gridX) + Math.abs(sg.y - s.gridY) === 1);
      if (sign) {
        cb.setContextHint(uiLang === 'en' ? `[${interactKeyLabel} / Space] Read Sign · ${sign.title}` : `[${interactKeyLabel} / Espaço] Ler Placa · ${sign.title}`);
        return;
      }
      if (fx >= 0 && fy >= 0 && fx < cb.zone.width && fy < cb.zone.height) {
        const tile = getSafeTile(cb.zone, fx, fy);
        if (tile === 'berry_tree') {
          const picked = cb.pickedBerries.includes(`${cb.zone.id}:${fx},${fy}`);
          cb.setContextHint(
            picked
              ? uiLang === 'en'
                ? 'Berry Tree · Regrowing'
                : 'Árvore de Berries · Recrescendo'
              : uiLang === 'en'
              ? `[${interactKeyLabel} / Space] Pick Ripe Berries`
              : `[${interactKeyLabel} / Espaço] Colher Berries Maduras`
          );
          return;
        }
        if (tile === 'ore') {
          const key = `${cb.zone.id}:${fx},${fy}`;
          const expiresAt = cb.oreCooldowns[key] || 0;
          const nowMs = Date.now();
          if (expiresAt > nowMs) {
            const secs = Math.max(1, Math.ceil((expiresAt - nowMs) / 1000));
            cb.setContextHint(uiLang === 'en' ? `⏳ Regenerating Ore · ${secs}s` : `⏳ Minério Regenerando · ${secs}s`);
          } else {
            const specialKind = cb.specialOreNodes[key] || null;
            const tier = getOreTierForNode(cb.zone.id, fx, fy, cb.miningLevel, specialKind);
            cb.setContextHint(
              specialKind === 'diamond'
                ? uiLang === 'en'
                  ? `💎 [${interactKeyLabel} / Space] Mine the DIAMOND ROCK!`
                  : `💎 [${interactKeyLabel} / Espaço] Minerar PEDRA DE DIAMANTE!`
                : specialKind === 'golden'
                ? uiLang === 'en'
                  ? `✨ [${interactKeyLabel} / Space] Mine the GOLDEN ROCK!`
                  : `✨ [${interactKeyLabel} / Espaço] Minerar PEDRA DOURADA!`
                : uiLang === 'en'
                ? `[${interactKeyLabel} / Space] Mine · ${tier.name}`
                : `[${interactKeyLabel} / Espaço] Minerar · ${tier.name}`
            );
          }
          return;
        }
        if (tile === 'water' || tile === 'deep_water') {
          if (s.mountMode === 'surf') {
            cb.setContextHint(
              cb.hasRod
                ? uiLang === 'en'
                  ? `[${fishKeyLabel} / Space] Fish While Surfing`
                  : `[${fishKeyLabel} / Espaço] Pescar Surfando`
                : uiLang === 'en'
                ? 'Surfing on the Waters'
                : 'Surfando nas Águas'
            );
          } else {
            const surfKeyLabel =
              uiLang === 'en'
                ? interactKeyLabel.toLowerCase() === 'espaço' || interactKeyLabel.toLowerCase() === 'space'
                  ? 'Space'
                  : `${interactKeyLabel} / Space`
                : interactKeyLabel.toLowerCase() === 'espaço'
                ? 'Espaço'
                : `${interactKeyLabel} / Espaço`;
            cb.setContextHint(
              cb.hasSurf
                ? uiLang === 'en'
                  ? `[${surfKeyLabel}] Surf · [${fishKeyLabel}] Fish`
                  : `[${surfKeyLabel}] Surfar · [${fishKeyLabel}] Pescar`
                : uiLang === 'en'
                ? `[${fishKeyLabel} / Space] Fish in the Water`
                : `[${fishKeyLabel} / Espaço] Pescar na Água`
            );
          }
          return;
        }
        if (tile === 'badge_gate') {
          cb.setContextHint(uiLang === 'en' ? `Locked Gate · Defeat the Gym Leader` : `Portão Bloqueado · Derrote o Líder de Ginásio`);
          return;
        }
        if (tile === 'cut_tree') {
          const cleared = (cb.clearedTiles || []).includes(`${cb.zone.id}:${fx},${fy}`);
          if (!cleared) {
            cb.setContextHint(
              cb.hmAccess?.cut
                ? uiLang === 'en'
                  ? `[${interactKeyLabel} / Space] Cut Bush · Cut`
                  : `[${interactKeyLabel} / Espaço] Cortar Arbusto · Cut`
                : uiLang === 'en'
                ? 'Dense Bush · Requires Cut (HM01)'
                : 'Arbusto Denso · Requer Cut (HM01)'
            );
            return;
          }
        }
        if (tile === 'smash_rock') {
          const cleared = (cb.clearedTiles || []).includes(`${cb.zone.id}:${fx},${fy}`);
          if (!cleared) {
            cb.setContextHint(
              cb.hmAccess?.rockSmash
                ? uiLang === 'en'
                  ? `[${interactKeyLabel} / Space] Smash Rock · Rock Smash`
                  : `[${interactKeyLabel} / Espaço] Quebrar Pedra · Rock Smash`
                : uiLang === 'en'
                ? 'Fragile Rock · Requires Rock Smash (HM06)'
                : 'Pedra Frágil · Requer Rock Smash (HM06)'
            );
            return;
          }
        }
        if (tile === 'boulder') {
          cb.setContextHint(
            cb.hmAccess?.strength
              ? uiLang === 'en'
                ? `[${interactKeyLabel} / Space] Push Rock · Strength`
                : `[${interactKeyLabel} / Espaço] Empurrar Pedra · Strength`
              : uiLang === 'en'
              ? 'Heavy Rock · Requires Strength (HM04)'
              : 'Pedra Pesada · Requer Strength (HM04)'
          );
          return;
        }
        if (tile === 'waterfall') {
          cb.setContextHint(
            cb.hmAccess?.waterfall
              ? uiLang === 'en'
                ? 'Waterfall · Climb with ↑ (Waterfall)'
                : 'Cachoeira · Suba com ↑ (Waterfall)'
              : uiLang === 'en'
              ? 'Waterfall · Requires Waterfall (HM07)'
              : 'Cachoeira · Requer Waterfall (HM07)'
          );
          return;
        }
        if (tile === 'dark_floor') {
          cb.setContextHint(
            cb.hmAccess?.flash
              ? uiLang === 'en'
                ? 'Dark Cave · Flash Illuminating'
                : 'Caverna Escura · Flash Iluminando'
              : uiLang === 'en'
              ? 'Too Dark… Requires Flash (HM05)'
              : 'Escuro demais… Requer Flash (HM05)'
          );
          return;
        }
      }
      const curTile = getSafeTile(cb.zone, s.gridX, s.gridY);
      if ((curTile === 'water' || curTile === 'deep_water') && !cb.zone.isInterior && cb.hasRod) {
        cb.setContextHint(uiLang === 'en' ? `[${fishKeyLabel} / Space] Fish While Surfing` : `[${fishKeyLabel} / Espaço] Pescar Surfando`);
        return;
      }
      cb.setContextHint(null);
    };

    const spawnGrassParticles = (gx: number, gy: number, isDark = false) => {
      const s = simRef.current;
      const cols = isDark
        ? ['#059669', '#10b981', '#6ee7b7']
        : ['#16a34a', '#4ade80', '#bef264'];
      for (let i = 0; i < 5; i++) {
        s.particles.push({
          x: gx * TILE_SIZE + 11 + Math.random() * 22,
          y: gy * TILE_SIZE + 26 + Math.random() * 6,
          vx: (Math.random() - 0.5) * 58,
          vy: -24 - Math.random() * 42,
          life: 0.48,
          maxLife: 0.48,
          color: cols[i % cols.length],
          size: 3.6 + Math.random() * 1.4,
        });
      }
    };

    const triggerGrassRustle = (gx: number, gy: number, isDark = false, withParticles = true) => {
      const s = simRef.current;
      s.grassRustles.set(`${gx},${gy}`, 0.52);
      if (withParticles) spawnGrassParticles(gx, gy, isDark);
    };

    const spawnAmbientParticles = (z: WorldMapZone, dt: number) => {
      const s = simRef.current;
      if (s.ambientParticles.length < 28 && Math.random() < dt * 10) {
        const mode = z.palette.ambient;
        const mapW = z.width * TILE_SIZE;
        const mapH = z.height * TILE_SIZE;
        let color = '#86efac';
        let vx = 18 + Math.random() * 16;
        let vy = 14 + Math.random() * 18;
        let size = 4;
        if (mode === 'autumn') {
          color = Math.random() < 0.5 ? '#fb923c' : '#facc15';
        } else if (mode === 'snow') {
          color = '#ffffff';
          vx = -12 + Math.random() * 24;
          vy = 24 + Math.random() * 20;
          size = 3.5;
        } else if (mode === 'petals') {
          color = Math.random() < 0.5 ? '#f9a8d4' : '#e879f9';
          vx = 20 + Math.random() * 15;
          vy = 16 + Math.random() * 12;
        } else if (mode === 'sparks') {
          color = Math.random() < 0.5 ? '#fde047' : '#38bdf8';
          vx = (Math.random() - 0.5) * 14;
          vy = -22 - Math.random() * 18;
          size = 3;
        } else if (mode === 'mist') {
          color = 'rgba(224, 242, 254, 0.6)';
          vx = 26 + Math.random() * 16;
          vy = 4;
          size = 5;
        } else if (mode === 'sunlight') {
          color = '#fef08a';
          vx = 10 + Math.random() * 10;
          vy = 10 + Math.random() * 10;
          size = 3.5;
        }

        s.ambientParticles.push({
          x: Math.random() * mapW,
          y: mode === 'sparks' ? Math.random() * mapH : -10 + Math.random() * mapH * 0.6,
          vx,
          vy,
          life: 4.5,
          maxLife: 4.5,
          color,
          size,
          ambient: true,
        });
      }

      for (let i = s.ambientParticles.length - 1; i >= 0; i--) {
        const p = s.ambientParticles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) s.ambientParticles.splice(i, 1);
      }
    };

    const findDiglettHole = (z: WorldMapZone, px: number, py: number): { x: number; y: number } | null => {
      // Caverna: escolhe um piso perto do jogador (a caverna Diglett é feita de 'grass' no mapa).
      if (z.isInterior) {
        if (!isBatCave(z)) return null;
        const floors: { x: number; y: number }[] = [];
        for (let r = 1; r <= 6; r++) {
          for (let dy = -r; dy <= r; dy++) {
            for (let dx = -r; dx <= r; dx++) {
              if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
              const x = px + dx;
              const y = py + dy;
              if (x < 1 || y < 1 || x >= z.width - 1 || y >= z.height - 1) continue;
              const t = getSafeTile(z, x, y);
              if (t !== 'grass' && t !== 'path' && t !== 'sand' && t !== 'dark_floor') continue;
              floors.push({ x, y });
            }
          }
          if (floors.length >= 8) break;
        }
        return floors.length ? floors[Math.floor(Math.random() * floors.length)] : null;
      }
      // Mundo aberto: tocos e pilhas de pedra já são sólidos (colisão), então o Diglett
      // sai de um "buraquinho" que o jogador não atravessa.
      const candidates: { x: number; y: number }[] = [];
      for (let r = 2; r <= 9; r++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            const x = px + dx;
            const y = py + dy;
            if (x < 0 || y < 0 || x >= z.width || y >= z.height) continue;
            const kind = getDecorSolidKind(z, x, y);
            if (kind === 'stump' || kind === 'rockpile') candidates.push({ x, y });
          }
        }
        if (candidates.length >= 4) break;
      }
      return candidates.length ? candidates[Math.floor(Math.random() * candidates.length)] : null;
    };

    const stepDiglett = (dt: number) => {
      const cb = callbacksRef.current;
      const z = cb.zone;
      const s = simRef.current;
      if (s.diglett) {
        s.diglett.elapsed += dt;
        if (s.diglett.elapsed >= 3.4) {
          s.diglett = null;
          s.diglettCooldown = 52 + Math.random() * 18; // ~1 minuto até o próximo
        }
        return;
      }
      if (z.isInterior && !isBatCave(z)) return;
      s.diglettCooldown -= dt;
      if (s.diglettCooldown > 0) return;
      const hole = findDiglettHole(z, s.gridX, s.gridY);
      if (hole) {
        s.diglett = { x: hole.x, y: hole.y, elapsed: 0 };
      } else {
        s.diglettCooldown = 6;
      }
    };

    const stepSimulation = (dt: number) => {
      const cb = callbacksRef.current;
      const s = simRef.current;

      stepDiglett(dt);

      if (!cb.zone.isInterior) {
        spawnAmbientParticles(cb.zone, dt);

        if (Math.random() < dt * 0.55) {
          const waterPool = cb.zone.wildPool.filter((w) => w.terrain === 'water');
          if (waterPool.length > 0 && s.waterJumpers.length < 3) {
            // Só água aberta perto do jogador: tile e os 4 vizinhos de água.
            // (Antes nascia em qualquer poça encostada em árvore e o pulo
            // parecia sair da copa.)
            const waterTiles: { x: number; y: number }[] = [];
            const isWaterKind = (t: TileType) => t === 'water' || t === 'deep_water';
            const gy0 = Math.max(0, s.gridY - 11);
            const gy1 = Math.min(cb.zone.height - 1, s.gridY + 11);
            const gx0 = Math.max(0, s.gridX - 11);
            const gx1 = Math.min(cb.zone.width - 1, s.gridX + 11);
            for (let gy = gy0; gy <= gy1; gy++) {
              for (let gx = gx0; gx <= gx1; gx++) {
                if (!isWaterKind(getSafeTile(cb.zone, gx, gy))) continue;
                if (
                  isWaterKind(getSafeTile(cb.zone, gx, gy - 1)) &&
                  isWaterKind(getSafeTile(cb.zone, gx, gy + 1)) &&
                  isWaterKind(getSafeTile(cb.zone, gx - 1, gy)) &&
                  isWaterKind(getSafeTile(cb.zone, gx + 1, gy))
                ) {
                  waterTiles.push({ x: gx, y: gy });
                }
              }
            }
            if (waterTiles.length > 0) {
              const tile = waterTiles[Math.floor(Math.random() * waterTiles.length)];
              const totalW = waterPool.reduce((sum, w) => sum + w.weight, 0);
              let roll = Math.random() * totalW;
              let entry = waterPool[0];
              for (const w of waterPool) {
                roll -= w.weight;
                if (roll <= 0) {
                  entry = w;
                  break;
                }
              }
              s.waterJumpers.push({
                x: tile.x * TILE_SIZE + 22,
                y: tile.y * TILE_SIZE + 24,
                speciesId: entry.speciesId,
                progress: 0,
                duration: 1.0 + Math.random() * 0.5,
              });
            }
          }
        }
      }

      for (let i = s.waterJumpers.length - 1; i >= 0; i--) {
        const wj = s.waterJumpers[i];
        wj.progress += dt / wj.duration;
        if (wj.progress >= 1) s.waterJumpers.splice(i, 1);
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        p.life -= dt;
        if (p.life <= 0) s.particles.splice(i, 1);
      }

      if (s.healCooldown > 0) s.healCooldown = Math.max(0, s.healCooldown - dt);

      if (s.grassRustles.size > 0) {
        for (const [k, rem] of s.grassRustles.entries()) {
          const next = rem - dt;
          if (next <= 0) s.grassRustles.delete(k);
          else s.grassRustles.set(k, next);
        }
      }

      if (s.fishing) {
        s.heldKeys.clear();
        const f = s.fishing;
        f.elapsed += dt;
        const splashX = f.targetX * TILE_SIZE + 22;
        const splashY = f.targetY * TILE_SIZE + 24;

        if (f.phase === 'cast' && f.elapsed >= 0.36) {
          f.phase = 'wait';
          f.elapsed = 0;
          for (let i = 0; i < 8; i++) {
            const ang = (Math.PI * 2 * i) / 8;
            s.particles.push({
              x: splashX,
              y: splashY,
              vx: Math.cos(ang) * (35 + Math.random() * 25),
              vy: -35 - Math.random() * 35,
              life: 0.45,
              maxLife: 0.45,
              color: '#bae6fd',
              size: 3.5,
            });
          }
        } else if (f.phase === 'wait') {
          if (!f.nibbled && f.elapsed >= f.nibbleAt) {
            f.nibbled = true;
            sound.playNibble();
            for (let i = 0; i < 5; i++) {
              s.particles.push({
                x: splashX,
                y: splashY,
                vx: (Math.random() - 0.5) * 45,
                vy: -25 - Math.random() * 25,
                life: 0.35,
                maxLife: 0.35,
                color: '#e0f2fe',
                size: 3,
              });
            }
          }
          if (f.elapsed >= f.waitDuration) {
            f.phase = 'bite';
            f.elapsed = 0;
            sound.playBite();
            for (let i = 0; i < 14; i++) {
              const ang = Math.random() * Math.PI * 2;
              s.particles.push({
                x: splashX,
                y: splashY,
                vx: Math.cos(ang) * (40 + Math.random() * 55),
                vy: -55 - Math.random() * 55,
                life: 0.55,
                maxLife: 0.55,
                color: i % 2 === 0 ? '#ffffff' : '#38bdf8',
                size: 4.5,
              });
            }
          }
        } else if (f.phase === 'bite' && f.elapsed >= 0.72) {
          s.fishing = null;
          sound.playEncounter();
          cb.onFishWater();
        }
        return;
      }

      if (s.mining) {
        s.heldKeys.clear();
        const m = s.mining;
        m.elapsed += dt;
        const oreCx = m.targetX * TILE_SIZE + 22;
        const oreCy = m.targetY * TILE_SIZE + 20;

        if (m.phase === 'windup' && m.elapsed >= 0.22) {
          m.phase = 'strike1';
          m.elapsed = 0;
        } else if (m.phase === 'strike1') {
          if (!m.didHit1 && m.elapsed >= 0.11) {
            m.didHit1 = true;
            sound.playMineStrike(1);
            for (let i = 0; i < 8; i++) {
              const ang = Math.random() * Math.PI * 2;
              s.particles.push({
                x: oreCx,
                y: oreCy,
                vx: Math.cos(ang) * (48 + Math.random() * 55),
                vy: -42 - Math.random() * 52,
                life: 0.42,
                maxLife: 0.42,
                color: i % 2 === 0 ? '#facc15' : '#94a3b8',
                size: 3.5,
              });
            }
          }
          if (m.elapsed >= 0.34) {
            m.phase = 'strike2';
            m.elapsed = 0;
          }
        } else if (m.phase === 'strike2') {
          if (!m.didHit2 && m.elapsed >= 0.11) {
            m.didHit2 = true;
            sound.playMineStrike(2);
            for (let i = 0; i < 12; i++) {
              const ang = Math.random() * Math.PI * 2;
              s.particles.push({
                x: oreCx,
                y: oreCy,
                vx: Math.cos(ang) * (62 + Math.random() * 68),
                vy: -55 - Math.random() * 65,
                life: 0.48,
                maxLife: 0.48,
                color: i % 3 === 0 ? '#38bdf8' : i % 2 === 0 ? '#fde047' : '#cbd5e1',
                size: 4,
              });
            }
          }
          if (m.elapsed >= 0.36) {
            m.phase = 'shatter';
            m.elapsed = 0;
            for (let i = 0; i < 18; i++) {
              const ang = (Math.PI * 2 * i) / 18 + Math.random() * 0.25;
              s.particles.push({
                x: oreCx,
                y: oreCy,
                vx: Math.cos(ang) * (72 + Math.random() * 72),
                vy: -65 - Math.random() * 75,
                life: 0.68,
                maxLife: 0.68,
                color: i % 3 === 0 ? '#38bdf8' : i % 2 === 0 ? '#facc15' : '#fef08a',
                size: 4.5,
              });
            }
            cb.onMineOre(m.targetX, m.targetY);
          }
        } else if (m.phase === 'shatter' && m.elapsed >= 0.44) {
          s.mining = null;
        }
        return;
      }

      if (s.trainerAggro) {
        s.heldKeys.clear();
        s.trainerAggro.elapsed += dt;
        if (s.trainerAggro.elapsed >= s.trainerAggro.duration) {
          const aggroNpc = s.trainerAggro.npc;
          s.trainerAggro = null;
          cb.onInteractNpc(aggroNpc);
        }
        return;
      }

      if (cb.dialogue) {
        s.heldKeys.clear();
        return;
      }

      if (s.stepCooldown > 0) s.stepCooldown = Math.max(0, s.stepCooldown - dt);

      const speedTilesPerSec =
        s.mountMode === 'bike' && cb.hasBike && !cb.zone.isInterior
          ? 8.5
          : s.mountMode === 'surf'
          ? 6.8
          : s.heldKeys.has('shift')
          ? 6.6
          : 5.0;

      if (s.moving) {
        s.moveProgress += dt * speedTilesPerSec;
        s.walkPhase += dt * speedTilesPerSec * Math.PI;
        if (s.mountMode === 'surf' && Math.random() < dt * 22) {
          const wakeX = s.dir === 'left' ? 1 : s.dir === 'right' ? -1 : 0;
          const wakeY = s.dir === 'up' ? 1 : s.dir === 'down' ? -1 : 0;
          s.particles.push({
            x: s.renderX * TILE_SIZE + 22 + wakeX * 8 + (Math.random() - 0.5) * 14,
            y: s.renderY * TILE_SIZE + 36 + wakeY * 6 + (Math.random() - 0.5) * 6,
            vx: wakeX * 26 + (Math.random() - 0.5) * 24,
            vy: wakeY * 18 - 10 - Math.random() * 14,
            life: 0.34,
            maxLife: 0.34,
            color: Math.random() < 0.5 ? '#bae6fd' : '#ffffff',
            size: 3 + Math.random() * 1.4,
          });
        }
        if (s.moveProgress >= 1) {
          s.moving = false;
          s.moveProgress = 0;
          s.prevX = s.fromX;
          s.prevY = s.fromY;
          s.followerX = s.fromX;
          s.followerY = s.fromY;
          s.followerDir = s.dir;
          const nextSide = s.followerDir === 'up' ? 'back' : 'front';
          if (nextSide !== followerSideRef.current) {
            followerSideRef.current = nextSide;
            setFollowerSide(nextSide);
          }
          s.gridX = s.toX;
          s.gridY = s.toY;
          s.renderX = s.gridX;
          s.renderY = s.gridY;
          cb.setPlayerPos({ x: s.gridX, y: s.gridY });
          cb.onStepTaken?.();

          const landedTile = getSafeTile(cb.zone, s.gridX, s.gridY);
          if (landedTile !== 'water' && landedTile !== 'deep_water' && s.mountMode === 'surf') {
            s.mountMode = 'walk';
            cb.setMountMode('walk');
            s.followerX = s.gridX;
            s.followerY = s.gridY;
            s.prevX = s.gridX;
            s.prevY = s.gridY;
          } else if (landedTile === 'water' || landedTile === 'deep_water') {
            s.mountMode = 'surf';
            cb.setMountMode('surf');
          } else if (!isFollowerTileSafe(cb.zone, Math.round(s.followerX), Math.round(s.followerY))) {
            s.followerX = s.gridX;
            s.followerY = s.gridY;
            s.prevX = s.gridX;
            s.prevY = s.gridY;
          }

          if (landedTile === 'heal_pad' && s.healCooldown <= 0) {
            s.healCooldown = 2.0;
            cb.onStepHealPad();
            for (let i = 0; i < 8; i++) {
              s.particles.push({
                x: s.gridX * TILE_SIZE + 12 + Math.random() * 20,
                y: s.gridY * TILE_SIZE + 26,
                vx: (Math.random() - 0.5) * 40,
                vy: -40 - Math.random() * 30,
                life: 0.65,
                maxLife: 0.65,
                color: '#fb7185',
                size: 4,
              });
            }
          }

          const portal = cb.zone.portals.find((p) => p.x === s.gridX && p.y === s.gridY);
          if (portal) {
            cb.onPortalEnter(portal.targetZoneId, portal.targetX, portal.targetY, portal.requiredBadges, portal.requiresItemId);
            return;
          }

          if (cb.hasPokemon && !cb.dialogue && !cb.modalOpen) {
            const spottedBy = findLineOfSightTrainer(cb.zone, s.gridX, s.gridY, cb.defeatedNpcs);
            if (spottedBy) {
              s.heldKeys.clear();
              if (spottedBy.x < s.gridX) s.dir = 'left';
              else if (spottedBy.x > s.gridX) s.dir = 'right';
              else if (spottedBy.y < s.gridY) s.dir = 'up';
              else if (spottedBy.y > s.gridY) s.dir = 'down';
              sound.playBite();
              s.trainerAggro = { npc: spottedBy, elapsed: 0, duration: 0.62 };
              updateContextHint();
              return;
            }
          }

          if (landedTile === 'water' || landedTile === 'deep_water') {
            for (let i = 0; i < 3; i++) {
              s.particles.push({
                x: s.gridX * TILE_SIZE + 16 + Math.random() * 12,
                y: s.gridY * TILE_SIZE + 34,
                vx: (Math.random() - 0.5) * 34,
                vy: -10 - Math.random() * 16,
                life: 0.36,
                maxLife: 0.36,
                color: '#e0f2fe',
                size: 3.5,
              });
            }
          } else if (s.mountMode === 'bike' && (landedTile === 'path' || landedTile === 'sand')) {
            s.particles.push({
              x: s.gridX * TILE_SIZE + 18 + Math.random() * 8,
              y: s.gridY * TILE_SIZE + 38,
              vx: (Math.random() - 0.5) * 26,
              vy: -14 - Math.random() * 14,
              life: 0.3,
              maxLife: 0.3,
              color: landedTile === 'sand' ? '#fde68a' : '#d6b47c',
              size: 3.5,
            });
          }

          // Piso de caverna/interior sem grama: encontro batia igual nos GBA.
          const isFloorEncounter =
            isFloorTriggerTile(landedTile) && zoneUsesFloorEncounters(cb.zone);

          if (
            landedTile === 'tall_grass' ||
            landedTile === 'dark_grass' ||
            landedTile === 'water' ||
            landedTile === 'deep_water' ||
            isFloorEncounter
          ) {
            if (landedTile === 'tall_grass') triggerGrassRustle(s.gridX, s.gridY, false, true);
            else if (landedTile === 'dark_grass') triggerGrassRustle(s.gridX, s.gridY, true, true);

            const fTile = getSafeTile(cb.zone, Math.round(s.followerX), Math.round(s.followerY));
            if (fTile === 'tall_grass' || fTile === 'dark_grass') {
              triggerGrassRustle(Math.round(s.followerX), Math.round(s.followerY), fTile === 'dark_grass', false);
            }

            const zoneOutbreak = cb.activeHordeOutbreaks.find((o) => o.zoneId === cb.zone.id);
            const onOutbreakTile = Boolean(
              landedTile === 'dark_grass' &&
              zoneOutbreak?.tileSpots.some((sp) => sp.x === s.gridX && sp.y === s.gridY)
            );

            if (!cb.hasPokemon) {
              if (s.graceSteps <= 0) {
                s.graceSteps = 3;
                s.heldKeys.clear();
                cb.onEmptyPartyWarning?.();
              } else {
                s.graceSteps -= 1;
              }
            } else if (s.graceSteps > 0 && !onOutbreakTile) {
              s.graceSteps -= 1;
            } else if (cb.zone.wildPool.length > 0) {
              s.drySteps += 1;
              const isHorde = landedTile === 'dark_grass';
              const isWater = landedTile === 'water' || landedTile === 'deep_water';
              const baseRate = isHorde ? 0.085 : isWater ? 0.04 : 0.065;
              const ramp = isWater ? 0.014 : 0.022;
              const maxRate = isHorde ? 0.28 : isWater ? 0.16 : 0.24;
              const fieldFx = getOverworldFieldEffects(cb.leadPokemon);
              const baseEncounter = onOutbreakTile
                ? Math.max(0.75, zoneOutbreak?.encounterChance || 0.75)
                : isHorde && zoneOutbreak
                ? Math.max(baseRate, zoneOutbreak.encounterChance)
                : Math.min(maxRate, baseRate + (s.drySteps - 1) * ramp);
              const encounterChance = onOutbreakTile
                ? baseEncounter
                : Math.min(0.42, baseEncounter * fieldFx.encounterRateMult);

              if (Math.random() < encounterChance) {
                s.drySteps = 0;
                s.graceSteps = 3;
                sound.playEncounter();
                cb.onStepGrass(isHorde ? 'horde' : isWater ? 'water' : 'grass', onOutbreakTile);
                s.heldKeys.clear();
              }
            }
          }
          updateContextHint();
        } else {
          s.renderX = s.fromX + (s.toX - s.fromX) * s.moveProgress;
          s.renderY = s.fromY + (s.toY - s.fromY) * s.moveProgress;
          s.followerX = s.prevX + (s.fromX - s.prevX) * s.moveProgress;
          s.followerY = s.prevY + (s.fromY - s.prevY) * s.moveProgress;
          const stepDx = s.fromX - s.prevX;
          const stepDy = s.fromY - s.prevY;
          const fdx = stepDx !== 0 || stepDy !== 0 ? stepDx : s.toX - s.fromX;
          const fdy = stepDx !== 0 || stepDy !== 0 ? stepDy : s.toY - s.fromY;
          if (Math.abs(fdx) > Math.abs(fdy)) {
            s.followerDir = fdx > 0 ? 'right' : 'left';
          } else if (Math.abs(fdy) > 0) {
            s.followerDir = fdy > 0 ? 'down' : 'up';
          }
          const nextSide = s.followerDir === 'up' ? 'back' : 'front';
          if (nextSide !== followerSideRef.current) {
            followerSideRef.current = nextSide;
            setFollowerSide(nextSide);
          }
        }
      }

      // Parado: o companion encosta exatamente um tile atrás da direção que o jogador encara
      if (!s.moving) {
        const behindX = s.gridX + (s.dir === 'left' ? 1 : s.dir === 'right' ? -1 : 0);
        const behindY = s.gridY + (s.dir === 'up' ? 1 : s.dir === 'down' ? -1 : 0);
        if (isFollowerTileSafe(cb.zone, behindX, behindY)) {
          const ease = Math.min(1, dt * 10);
          s.followerX += (behindX - s.followerX) * ease;
          s.followerY += (behindY - s.followerY) * ease;
          if (Math.abs(behindX - s.followerX) < 0.02) s.followerX = behindX;
          if (Math.abs(behindY - s.followerY) < 0.02) s.followerY = behindY;
        }
      }

      if (!s.moving && s.stepCooldown <= 0) {
        let dx = 0;
        let dy = 0;
        let newDir: Direction | null = null;
        if (s.heldKeys.has('w') || s.heldKeys.has('arrowup')) {
          dy = -1;
          newDir = 'up';
        } else if (s.heldKeys.has('s') || s.heldKeys.has('arrowdown')) {
          dy = 1;
          newDir = 'down';
        } else if (s.heldKeys.has('a') || s.heldKeys.has('arrowleft')) {
          dx = -1;
          newDir = 'left';
        } else if (s.heldKeys.has('d') || s.heldKeys.has('arrowright')) {
          dx = 1;
          newDir = 'right';
        }

        if (newDir) {
          s.dir = newDir;
          s.followerDir = newDir;
          const nextSide = s.followerDir === 'up' ? 'back' : 'front';
          if (nextSide !== followerSideRef.current) {
            followerSideRef.current = nextSide;
            setFollowerSide(nextSide);
          }

          const nx = s.gridX + dx;
          const ny = s.gridY + dy;

          // Walk into building entrance door!
          if (newDir === 'up') {
            const doorBuilding = findBuildingAtDoor(cb.zone, nx, ny);
            if (doorBuilding) {
              sound.playStep();
              cb.onEnterBuilding(doorBuilding);
              return;
            }
          }

          if (canWalkTile(nx, ny)) {
            s.moving = true;
            s.moveProgress = 0;
            s.fromX = s.gridX;
            s.fromY = s.gridY;
            s.toX = nx;
            s.toY = ny;
            const nextTile = getSafeTile(cb.zone, nx, ny);
            if (nextTile === 'tall_grass' || nextTile === 'dark_grass') {
              triggerGrassRustle(nx, ny, nextTile === 'dark_grass', false);
            }
            // Subir/descendo cachoeira vai surfando (sobe/desce a queda)
            const curTileWf = getSafeTile(cb.zone, s.gridX, s.gridY);
            if ((nextTile === 'waterfall' || curTileWf === 'waterfall') && cb.hasSurf && s.mountMode !== 'surf') {
              s.mountMode = 'surf';
              cb.setMountMode('surf');
            }
            const stepDx = s.fromX - s.prevX;
            const stepDy = s.fromY - s.prevY;
            if (Math.abs(stepDx) > Math.abs(stepDy)) {
              s.followerDir = stepDx > 0 ? 'right' : 'left';
            } else if (Math.abs(stepDy) > 0) {
              s.followerDir = stepDy > 0 ? 'down' : 'up';
            } else {
              s.followerDir = newDir;
            }
            const moveSide = s.followerDir === 'up' ? 'back' : 'front';
            if (moveSide !== followerSideRef.current) {
              followerSideRef.current = moveSide;
              setFollowerSide(moveSide);
            }
            sound.playStep();
          } else {
            s.stepCooldown = 0.1;
            updateContextHint();
          }
        }
      }
    };

    const isWaterTile = (z: WorldMapZone, x: number, y: number) => {
      if (x < 0 || y < 0 || x >= z.width || y >= z.height) return false;
      const t = getSafeTile(z, x, y);
      return t === 'water' || t === 'deep_water' || t === 'bridge';
    };

    const isPathTile = (z: WorldMapZone, x: number, y: number) => {
      if (x < 0 || y < 0 || x >= z.width || y >= z.height) return false;
      const t = getSafeTile(z, x, y);
      return t === 'path' || t === 'portal' || t === 'heal_pad' || t === 'bridge';
    };

    const isRoadTile = (z: WorldMapZone, x: number, y: number) => {
      if (x < 0 || y < 0 || x >= z.width || y >= z.height) return false;
      const t = getSafeTile(z, x, y);
      return t === 'path' || t === 'portal' || t === 'heal_pad';
    };

    const isTallGrassFamily = (z: WorldMapZone, x: number, y: number, kind: 'tall_grass' | 'dark_grass') => {
      if (x < 0 || y < 0 || x >= z.width || y >= z.height) return false;
      return getSafeTile(z, x, y) === kind;
    };

    const tileHash = (x: number, y: number, salt = 0): number => {
      let h = Math.imul(x + 37, 374761393) ^ Math.imul(y + 91, 668265263) ^ Math.imul(salt + 13, 2147483647);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };

    const fillAutoTileRegion = (
      ctx: CanvasRenderingContext2D,
      z: WorldMapZone,
      pred: (x: number, y: number) => boolean,
      inset: number,
      outerRadius: number,
      filletRadius: number
    ) => {
      for (let y = 0; y < z.height; y++) {
        for (let x = 0; x < z.width; x++) {
          if (!pred(x, y)) continue;
          const px = x * TILE_SIZE;
          const py = y * TILE_SIZE;
          const n = pred(x, y - 1);
          const s = pred(x, y + 1);
          const w = pred(x - 1, y);
          const e = pred(x + 1, y);
          const x0 = w ? px - 0.3 : px + inset;
          const y0 = n ? py - 0.3 : py + inset;
          const x1 = e ? px + TILE_SIZE + 0.3 : px + TILE_SIZE - inset;
          const y1 = s ? py + TILE_SIZE + 0.3 : py + TILE_SIZE - inset;
          const rNW = !n && !w ? outerRadius : 0;
          const rNE = !n && !e ? outerRadius : 0;
          const rSE = !s && !e ? outerRadius : 0;
          const rSW = !s && !w ? outerRadius : 0;
          ctx.beginPath();
          ctx.roundRect(x0, y0, x1 - x0, y1 - y0, [rNW, rNE, rSE, rSW]);
          ctx.fill();

          if (filletRadius > 0) {
            const fr = filletRadius;
            if (n && w && !pred(x - 1, y - 1)) {
              ctx.beginPath();
              ctx.moveTo(px, py);
              ctx.lineTo(px - fr, py);
              ctx.arc(px - fr, py - fr, fr, Math.PI * 0.5, 0, true);
              ctx.closePath();
              ctx.fill();
            }
            if (n && e && !pred(x + 1, y - 1)) {
              ctx.beginPath();
              ctx.moveTo(px + TILE_SIZE, py);
              ctx.lineTo(px + TILE_SIZE, py - fr);
              ctx.arc(px + TILE_SIZE + fr, py - fr, fr, Math.PI, Math.PI * 0.5, true);
              ctx.closePath();
              ctx.fill();
            }
            if (s && e && !pred(x + 1, y + 1)) {
              ctx.beginPath();
              ctx.moveTo(px + TILE_SIZE, py + TILE_SIZE);
              ctx.lineTo(px + TILE_SIZE + fr, py + TILE_SIZE);
              ctx.arc(px + TILE_SIZE + fr, py + TILE_SIZE + fr, fr, -Math.PI * 0.5, Math.PI, true);
              ctx.closePath();
              ctx.fill();
            }
            if (s && w && !pred(x - 1, y + 1)) {
              ctx.beginPath();
              ctx.moveTo(px, py + TILE_SIZE);
              ctx.lineTo(px, py + TILE_SIZE + fr);
              ctx.arc(px - fr, py + TILE_SIZE + fr, fr, 0, -Math.PI * 0.5, true);
              ctx.closePath();
              ctx.fill();
            }
          }
        }
      }
    };

    let cachedGroundKey = '';
    let cachedGroundCanvas: HTMLCanvasElement | null = null;

    const getStaticGroundCanvas = (z: WorldMapZone): HTMLCanvasElement => {
      const scale = Math.min(2, window.devicePixelRatio || 1);
      const gymTheme: GymThemeId | null =
        z.gymTheme ||
        (z.id.includes('_gym') || z.id.includes('_league') || z.id.includes('tournament')
          ? resolveGymTheme(z)
          : null);
      const key = `${z.id}:${z.isInterior ? 'int' : 'ext'}:${gymTheme || 'std'}:${z.width}x${z.height}:${z.palette.grass}:${z.palette.path}:${z.palette.water}:${scale}`;
      if (cachedGroundCanvas && cachedGroundKey === key) {
        return cachedGroundCanvas;
      }

      const mapW = Math.max(TILE_SIZE, z.width * TILE_SIZE);
      const mapH = Math.max(TILE_SIZE, z.height * TILE_SIZE);
      const off = document.createElement('canvas');
      off.width = Math.max(1, Math.round(mapW * scale));
      off.height = Math.max(1, Math.round(mapH * scale));
      const g = off.getContext('2d');
      if (!g) return off;

      g.save();
      g.scale(scale, scale);

      if (z.isInterior) {
        const isCenter = z.id.includes('_center');
        const isMart = (z.id.includes('_mart') || z.id.includes('_dept_'));
        const isLab =
          z.id.includes('_lab') ||
          z.id.includes('tower') ||
          z.id.includes('silph') ||
          z.id.includes('museum') ||
          z.id.includes('power_plant') ||
          Boolean(z.subtitle?.startsWith('Pesquisa & Pokédex'));
        const isCasino = z.id.includes('_casino');
        const isHouse = !isCenter && !isMart && !isLab && !isCasino && !gymTheme && (z.id.includes('_house') || z.palette.grass === '#fef3c7');

        // 1. Continuous seamless interior flooring (zero tile grid)
        g.fillStyle = isHouse ? '#f8d98c' : z.palette.grass;
        g.fillRect(0, 0, mapW, mapH);

        if (gymTheme) {
          // Thematic Gym & League Arena Floor Design
          if (gymTheme === 'grass') {
            // Botanical conservatory sunlit parquet & stone mosaic
            const plankH = 18;
            for (let py = 0; py < mapH; py += plankH) {
              const rowIdx = Math.floor(py / plankH);
              g.fillStyle = rowIdx % 2 === 0 ? 'rgba(22, 163, 74, 0.08)' : 'rgba(255, 255, 255, 0.16)';
              g.fillRect(0, py, mapW, plankH);
              g.fillStyle = 'rgba(21, 128, 61, 0.12)';
              g.fillRect(0, py + plankH - 1, mapW, 1);
            }
          } else if (gymTheme === 'electric') {
            // Conductive steel tech grid
            g.strokeStyle = 'rgba(250, 204, 21, 0.14)';
            g.lineWidth = 1.2;
            for (let gx = TILE_SIZE; gx < mapW; gx += TILE_SIZE) {
              g.beginPath();
              g.moveTo(gx, 0);
              g.lineTo(gx, mapH);
              g.stroke();
            }
            for (let gy = TILE_SIZE; gy < mapH; gy += TILE_SIZE) {
              g.beginPath();
              g.moveTo(0, gy);
              g.lineTo(mapW, gy);
              g.stroke();
            }
          } else if (gymTheme === 'poison') {
            // Tatami Dojo weave lines
            g.strokeStyle = 'rgba(192, 132, 252, 0.12)';
            g.lineWidth = 1.4;
            for (let gy = TILE_SIZE; gy < mapH; gy += TILE_SIZE * 2) {
              g.beginPath();
              g.moveTo(0, gy);
              g.lineTo(mapW, gy);
              g.stroke();
            }
            for (let gx = TILE_SIZE * 2; gx < mapW; gx += TILE_SIZE * 2) {
              g.beginPath();
              g.moveTo(gx, 0);
              g.lineTo(gx, mapH);
              g.stroke();
            }
          } else if (gymTheme === 'ghost') {
            // Haunted creaky indigo floorboards
            const plankH = 16;
            for (let py = 0; py < mapH; py += plankH) {
              const rowIdx = Math.floor(py / plankH);
              g.fillStyle = rowIdx % 2 === 0 ? 'rgba(139, 92, 246, 0.07)' : 'rgba(15, 23, 42, 0.2)';
              g.fillRect(0, py, mapW, plankH);
            }
          } else if (gymTheme === 'rock' || gymTheme === 'ground' || gymTheme === 'fire') {
            // Chiseled natural cavern/stone flagstones
            for (let y = 0; y < z.height; y++) {
              for (let x = 0; x < z.width; x++) {
                const h = tileHash(x, y, 71);
                if (h > 0.55) {
                  g.fillStyle = gymTheme === 'fire' ? 'rgba(249, 115, 22, 0.07)' : 'rgba(255, 255, 255, 0.04)';
                  g.beginPath();
                  g.roundRect(x * TILE_SIZE + 4, y * TILE_SIZE + 4, TILE_SIZE - 8, TILE_SIZE - 8, 6);
                  g.fill();
                }
              }
            }
          }

          // Center Battle Arena Emblem Ring in Gyms & Leagues
          const arenaCx = mapW / 2;
          const arenaCy = mapH * 0.52;
          g.save();
          g.strokeStyle = z.palette.pathBorder;
          g.globalAlpha = 0.28;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(arenaCx, arenaCy, TILE_SIZE * 2.1, 0, Math.PI * 2);
          g.stroke();
          g.beginPath();
          g.arc(arenaCx, arenaCy, TILE_SIZE * 0.65, 0, Math.PI * 2);
          g.stroke();
          g.beginPath();
          g.moveTo(arenaCx - TILE_SIZE * 2.1, arenaCy);
          g.lineTo(arenaCx - TILE_SIZE * 0.65, arenaCy);
          g.moveTo(arenaCx + TILE_SIZE * 0.65, arenaCy);
          g.lineTo(arenaCx + TILE_SIZE * 2.1, arenaCy);
          g.stroke();
          g.restore();
        } else if (isHouse) {
          const plankH = 14;
          for (let py = 0; py < mapH; py += plankH) {
            const rowIdx = Math.floor(py / plankH);
            g.fillStyle = rowIdx % 2 === 0 ? 'rgba(245, 158, 11, 0.14)' : 'rgba(255, 251, 235, 0.22)';
            g.fillRect(0, py, mapW, plankH);
            g.fillStyle = 'rgba(146, 64, 14, 0.18)';
            g.fillRect(0, py + plankH - 1, mapW, 1.2);
            const offset = (rowIdx % 3) * 34;
            for (let px = offset; px < mapW; px += 92) {
              g.fillRect(px, py, 1.2, plankH);
            }
          }
          // Soft warm sunlight beams from windows
          const beamGrad = g.createLinearGradient(0, 88, 0, 260);
          beamGrad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
          beamGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          g.fillStyle = beamGrad;
          for (let x = 2; x < z.width; x += 4) {
            g.beginPath();
            g.moveTo(x * TILE_SIZE + 8, 88);
            g.lineTo(x * TILE_SIZE + TILE_SIZE - 8, 88);
            g.lineTo(x * TILE_SIZE + TILE_SIZE + 26, 250);
            g.lineTo(x * TILE_SIZE - 10, 250);
            g.closePath();
            g.fill();
          }
        } else {
          // Polished clinic / showroom / arena marble sheen
          const sheen = g.createLinearGradient(0, 0, mapW, mapH);
          sheen.addColorStop(0, 'rgba(255,255,255,0.08)');
          sheen.addColorStop(0.5, z.palette.grassAlt);
          sheen.addColorStop(1, 'rgba(0,0,0,0.06)');
          g.globalAlpha = isCasino ? 0.22 : 0.35;
          g.fillStyle = sheen;
          g.fillRect(0, 0, mapW, mapH);
          g.globalAlpha = 1;

          // Gentle polished marble stone bands
          g.fillStyle = isCenter || isMart || isLab ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.05)';
          for (let py = 0; py < mapH; py += TILE_SIZE * 2) {
            g.fillRect(0, py, mapW, 3);
          }
        }

        // 2. Plush continuous carpet runner for interior 'path' tiles
        g.fillStyle = z.palette.pathBorder;
        fillAutoTileRegion(g, z, (tx, ty) => z.tiles[ty]?.[tx] === 'path', 2, 10, 8);
        g.fillStyle = z.palette.path;
        fillAutoTileRegion(g, z, (tx, ty) => z.tiles[ty]?.[tx] === 'path', 5, 8, 6);

        // 2.5 Textura de piso de caverna (ardósia: manchas, rachaduras, minerais)
        // e cascalho nas trilhas internas — só em zonas de caverna/túnel.
        const isCaveLike =
          !gymTheme &&
          /cave|caverna|tunnel|túnel|mt_moon|whirl|ice_path|dark_cave|slowpoke|seafoam|diglett|victory_road|dragons_den/.test(
            z.id
          );
        if (isCaveLike) {
          for (let y = 0; y < z.height; y++) {
            for (let x = 0; x < z.width; x++) {
              const t = getSafeTile(z, x, y);
              const px = x * TILE_SIZE;
              const py = y * TILE_SIZE;
              if (t === 'grass' || t === 'interior_floor' || t === 'dark_floor') {
                const h1 = tileHash(x, y, 1701);
                const h2 = tileHash(x, y, 1702);
                // Lajotas/manchas minerais (tons derivados da paleta)
                for (let i = 0; i < 2; i++) {
                  const mh = tileHash(x + i * 9, y + i * 4, 1710 + i);
                  g.fillStyle = shadeHex(z.palette.grass, i === 0 ? -18 : 16);
                  g.globalAlpha = 0.22;
                  g.beginPath();
                  g.ellipse(
                    px + 8 + mh * 28,
                    py + 8 + tileHash(x + i * 3, y, 1720 + i) * 28,
                    9 + mh * 7,
                    6 + mh * 5,
                    mh * Math.PI,
                    0,
                    Math.PI * 2
                  );
                  g.fill();
                }
                g.globalAlpha = 1;
                // Rachadura fina
                if (h1 > 0.5) {
                  const cx0 = px + 10 + h2 * 20;
                  const cy0 = py + 10 + h1 * 18;
                  g.strokeStyle = 'rgba(30, 32, 40, 0.5)';
                  g.lineWidth = 1.3;
                  g.beginPath();
                  g.moveTo(cx0, cy0);
                  g.lineTo(cx0 + 7, cy0 + 4);
                  g.lineTo(cx0 + 11, cy0 + 1);
                  g.stroke();
                }
                // Pedrinhas minerais
                g.fillStyle = shadeHex(z.palette.grass, -30);
                g.beginPath();
                g.arc(px + 9 + h1 * 24, py + 26 + h2 * 10, 1.8, 0, Math.PI * 2);
                g.fill();
                g.fillStyle = shadeHex(z.palette.grass, 34);
                g.beginPath();
                g.arc(px + 10 + h1 * 24, py + 25 + h2 * 10, 1.5, 0, Math.PI * 2);
                g.fill();
              } else if (t === 'path') {
                // Cascalho da trilha interna sobre o tapete/carpet base
                for (let p = 0; p < 3; p++) {
                  const ph1 = tileHash(x + p * 4, y, 1730 + p);
                  const ph2 = tileHash(x, y + p * 6, 1740 + p);
                  g.fillStyle = shadeHex(z.palette.path, -26);
                  g.beginPath();
                  g.ellipse(px + 8 + ph1 * 28, py + 9 + ph2 * 26, 2.2 + ph1 * 1.6, 1.6 + ph2, ph1 * 2, 0, Math.PI * 2);
                  g.fill();
                }
              }
            }
          }
        }

        // 3. Indoor Water Pools / Magma Basins / Cosmic Void
        const hasIndoorFluid = (tx: number, ty: number) => {
          const t = z.tiles[ty]?.[tx];
          return t === 'water' || t === 'deep_water' || t === 'bridge';
        };
        if (gymTheme === 'fire') {
          g.fillStyle = '#450a0a';
          fillAutoTileRegion(g, z, hasIndoorFluid, 0, 12, 10);
          g.fillStyle = '#b91c1c';
          fillAutoTileRegion(g, z, hasIndoorFluid, 4, 10, 8);
          g.fillStyle = '#ea580c';
          fillAutoTileRegion(g, z, (tx, ty) => z.tiles[ty]?.[tx] === 'deep_water', 7, 8, 6);
        } else if (gymTheme === 'psychic') {
          g.fillStyle = '#1e1b4b';
          fillAutoTileRegion(g, z, hasIndoorFluid, 0, 12, 10);
          g.fillStyle = '#090418';
          fillAutoTileRegion(g, z, hasIndoorFluid, 4, 10, 8);
        } else {
          g.fillStyle = '#bae6fd';
          fillAutoTileRegion(g, z, hasIndoorFluid, 0, 12, 10);
          g.fillStyle = z.palette.water || '#0284c7';
          fillAutoTileRegion(g, z, hasIndoorFluid, 4, 10, 8);
          g.fillStyle = '#0369a1';
          fillAutoTileRegion(g, z, (tx, ty) => z.tiles[ty]?.[tx] === 'deep_water', 7, 8, 6);
        }

        // 4. Indoor Bridges / Catwalks
        for (let y = 0; y < z.height; y++) {
          for (let x = 0; x < z.width; x++) {
            if (getSafeTile(z, x, y) !== 'bridge') continue;
            const px = x * TILE_SIZE;
            const py = y * TILE_SIZE;
            g.fillStyle = 'rgba(0,0,0,0.34)';
            g.fillRect(px + 2, py + 3, TILE_SIZE - 4, TILE_SIZE);
            if (gymTheme === 'psychic') {
              g.fillStyle = '#4c1d95';
              g.fillRect(px + 2, py, TILE_SIZE - 4, TILE_SIZE);
              g.fillStyle = '#a855f7';
              g.fillRect(px + 5, py + 3, TILE_SIZE - 10, TILE_SIZE - 6);
              g.fillStyle = '#f0abfc';
              g.fillRect(px + 2, py, 3, TILE_SIZE);
              g.fillRect(px + TILE_SIZE - 5, py, 3, TILE_SIZE);
            } else if (gymTheme === 'fire') {
              g.fillStyle = '#292524';
              g.fillRect(px + 2, py, TILE_SIZE - 4, TILE_SIZE);
              g.fillStyle = '#57534e';
              g.fillRect(px + 5, py + 2, TILE_SIZE - 10, TILE_SIZE - 4);
              g.fillStyle = '#f97316';
              g.fillRect(px + 2, py, 3, TILE_SIZE);
              g.fillRect(px + TILE_SIZE - 5, py, 3, TILE_SIZE);
            } else {
              g.fillStyle = '#78350f';
              g.fillRect(px + 2, py, TILE_SIZE - 4, TILE_SIZE);
              for (let b = 2; b < TILE_SIZE; b += 11) {
                g.fillStyle = b % 22 === 2 ? '#b45309' : '#d97706';
                g.beginPath();
                g.roundRect(px + 5, py + b, TILE_SIZE - 10, 8.5, 2.5);
                g.fill();
                g.fillStyle = 'rgba(74, 37, 17, 0.35)';
                g.fillRect(px + 11, py + b + 4, TILE_SIZE - 22, 1.2);
                g.fillStyle = '#334155';
                g.fillRect(px + 8, py + b + 3, 2.2, 2.2);
                g.fillRect(px + TILE_SIZE - 10.2, py + b + 3, 2.2, 2.2);
              }
              g.fillStyle = '#fde047';
              g.fillRect(px + 3, py, 3, TILE_SIZE);
              g.fillRect(px + TILE_SIZE - 6, py, 3, TILE_SIZE);
            }
          }
        }

        // 5. Indoor: pedra 'rock' é PAREDE sólida em todo interior não-ginásio (caverna/torre/prédio/casa).
        // Só ginásios de pedra/terra/fogo usam boulders decorativos. Antes torre/caverna renderizavam
        // a borda inteira como bolhas de pedra soltas num salão vazio.
        const isSolidWallZone = !gymTheme;
        for (let y = 0; y < z.height; y++) {
          for (let x = 0; x < z.width; x++) {
            if (getSafeTile(z, x, y) !== 'rock') continue;
            const px = x * TILE_SIZE;
            const py = y * TILE_SIZE;
            if (isSolidWallZone) {
              // Parede de caverna 2.5D estratificada (platô + face + fissuras + AO)
              const wallBase = z.palette.treeDark || '#292524';
              const wallTop = z.palette.tree || '#57534e';
              g.fillStyle = wallBase;
              g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
              // Topo do platô elevado
              g.fillStyle = wallTop;
              g.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE * 0.34);
              // Borda chanfrada iluminada
              g.fillStyle = shadeHex(wallTop, 26);
              g.fillRect(px + 2, py + TILE_SIZE * 0.34, TILE_SIZE - 4, 3);
              // Face frontal da rocha
              g.fillStyle = shadeHex(wallTop, -22);
              g.fillRect(px + 2, py + TILE_SIZE * 0.4, TILE_SIZE - 4, TILE_SIZE * 0.5);
              // Estratos horizontais + fissuras verticais determinísticas
              g.strokeStyle = 'rgba(12, 14, 20, 0.55)';
              g.lineWidth = 1.8;
              g.beginPath();
              g.moveTo(px + 2, py + TILE_SIZE * 0.4);
              g.lineTo(px + TILE_SIZE - 2, py + TILE_SIZE * 0.4);
              g.moveTo(px + 2, py + TILE_SIZE * 0.9);
              g.lineTo(px + TILE_SIZE - 2, py + TILE_SIZE * 0.9);
              for (let i = 0; i < 3; i++) {
                const sx = px + 8 + i * 13 + tileHash(x + i, y, 1800) * 6;
                g.moveTo(sx, py + TILE_SIZE * 0.4);
                g.lineTo(sx + (tileHash(x, y + i, 1810) - 0.5) * 6, py + TILE_SIZE * 0.9);
              }
              g.stroke();
              // Oclusão ambiente no rodapé + topo
              g.fillStyle = 'rgba(0,0,0,0.35)';
              g.fillRect(px, py + TILE_SIZE - 4, TILE_SIZE, 4);
              g.fillRect(px, py, TILE_SIZE, 3);
              continue;
            }
            g.fillStyle = 'rgba(0,0,0,0.3)';
            g.beginPath();
            g.ellipse(px + 22, py + 36, 17, 6.5, 0, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#44403c';
            g.beginPath();
            g.arc(px + 18, py + 25, 13, 0, Math.PI * 2);
            g.arc(px + 28, py + 26, 11, 0, Math.PI * 2);
            g.arc(px + 22, py + 17, 12, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#78716c';
            g.beginPath();
            g.arc(px + 18, py + 24, 10.5, 0, Math.PI * 2);
            g.arc(px + 27, py + 25, 8.5, 0, Math.PI * 2);
            g.arc(px + 22, py + 16, 9.5, 0, Math.PI * 2);
            g.fill();
          }
        }
      } else {
        // OUTDOOR ANIME PAINTERLY TERRAIN
        // 1. Seamless Meadow Base
        g.fillStyle = z.palette.grass;
        g.fillRect(0, 0, mapW, mapH);

        // Multi-tile watercolor sunlit & shaded meadow washes spanning across tile boundaries
        for (let gy = -1; gy <= Math.ceil(z.height / 2); gy++) {
          for (let gx = -1; gx <= Math.ceil(z.width / 2); gx++) {
            const h1 = tileHash(gx, gy, 101);
            const h2 = tileHash(gx, gy, 202);
            const cx = (gx * 2 + 0.5 + (h1 - 0.5) * 1.1) * TILE_SIZE;
            const cy = (gy * 2 + 0.5 + (h2 - 0.5) * 1.1) * TILE_SIZE;
            const rx = TILE_SIZE * (1.25 + h1 * 1.15);
            const ry = TILE_SIZE * (0.95 + h2 * 0.9);

            g.save();
            g.translate(cx, cy);
            g.rotate((h1 - 0.5) * 0.7);
            const grad = g.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
            if (h2 > 0.42) {
              grad.addColorStop(0, z.palette.grassAlt);
              grad.addColorStop(1, 'rgba(0,0,0,0)');
              g.globalAlpha = 0.52;
            } else {
              grad.addColorStop(0, 'rgba(254, 249, 195, 0.24)');
              grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
              g.globalAlpha = 0.85;
            }
            g.fillStyle = grad;
            g.scale(1, ry / rx);
            g.beginPath();
            g.arc(0, 0, rx, 0, Math.PI * 2);
            g.fill();
            g.restore();
          }
        }

        // Delicate scattered anime grass tufts, tree shade, clovers & wildflowers on open grass
        for (let y = 0; y < z.height; y++) {
          for (let x = 0; x < z.width; x++) {
            const tile = getSafeTile(z, x, y);
            if (tile !== 'grass' && tile !== 'tree' && tile !== 'flowers') continue;
            const r1 = tileHash(x, y, 303);
            const r2 = tileHash(x, y, 404);
            const r3 = tileHash(x, y, 517);
            const px = x * TILE_SIZE;
            const py = y * TILE_SIZE;

            if (tile === 'tree' || getSafeTile(z, x, y - 1) === 'tree') {
              const shade = g.createRadialGradient(px + 22, py + 24, 3, px + 22, py + 24, 24);
              shade.addColorStop(0, 'rgba(15, 23, 42, 0.12)');
              shade.addColorStop(1, 'rgba(15, 23, 42, 0)');
              g.fillStyle = shade;
              g.beginPath();
              g.arc(px + 22, py + 24, 24, 0, Math.PI * 2);
              g.fill();
            }

            // Manchas orgânicas de luz/sombra da relva (3 por tile, como no exemplo)
            if (tile === 'grass') {
              for (let i = 0; i < 3; i++) {
                const mx = px + tileHash(x + i * 7, y, 1900 + i) * TILE_SIZE;
                const my = py + tileHash(x, y + i * 7, 1910 + i) * TILE_SIZE;
                const mr = TILE_SIZE * (0.24 + tileHash(x + i, y + i, 1920 + i) * 0.22);
                g.fillStyle = shadeHex(z.palette.grass, i % 2 === 0 ? -22 : 26);
                g.globalAlpha = i % 2 === 0 ? 0.3 : 0.24;
                g.beginPath();
                g.ellipse(mx, my, mr, mr * 0.72, tileHash(x + i * 3, y, 1930 + i) * 1.2, 0, Math.PI * 2);
                g.fill();
              }
              g.globalAlpha = 1;
            }

            if (r1 > 0.2) {
              const tx = px + 7 + r1 * 27;
              const ty = py + 11 + r2 * 24;
              g.strokeStyle = 'rgba(20, 83, 45, 0.42)';
              g.lineWidth = 1.7;
              g.lineCap = 'round';
              g.beginPath();
              g.moveTo(tx - 3.5, ty + 2);
              g.quadraticCurveTo(tx - 4.5, ty - 3, tx - 5.5, ty - 5.5);
              g.moveTo(tx, ty + 2);
              g.quadraticCurveTo(tx + 1, ty - 4.5, tx + 1, ty - 6.8);
              g.moveTo(tx + 3.5, ty + 2);
              g.quadraticCurveTo(tx + 5.2, ty - 2.5, tx + 6.5, ty - 4.5);
              g.stroke();
              // Segundo tufo em V com pontinha clara (textura de relva do exemplo)
              if (r2 > 0.45) {
                const tx2 = px + 30 - r1 * 20;
                const ty2 = py + 32 - r2 * 16;
                g.strokeStyle = 'rgba(20, 83, 45, 0.3)';
                g.lineWidth = 1.4;
                g.beginPath();
                g.moveTo(tx2 - 3, ty2 + 2);
                g.lineTo(tx2 - 5, ty2 - 4);
                g.moveTo(tx2, ty2 + 2);
                g.lineTo(tx2, ty2 - 6);
                g.moveTo(tx2 + 3, ty2 + 2);
                g.lineTo(tx2 + 5, ty2 - 4);
                g.stroke();
                g.fillStyle = 'rgba(155, 227, 125, 0.55)';
                g.fillRect(tx2 - 1, ty2 - 7.5, 2, 2);
              }
            }
            // Micro-flores silvestres (miudinhas, como no exemplo)
            if (tile === 'grass' && tileHash(x, y, 1951) > 0.62) {
              const flowerCount = 1 + Math.floor(tileHash(x, y, 1952) * 2);
              const flowerCols = ['#fde047', '#ffffff', '#fb7185'];
              for (let f = 0; f < flowerCount; f++) {
                const fx = px + (0.2 + tileHash(x + f * 3, y, 1961 + f) * 0.6) * TILE_SIZE;
                const fy = py + (0.2 + tileHash(x, y + f * 3, 1967 + f) * 0.6) * TILE_SIZE;
                g.strokeStyle = 'rgba(21, 101, 52, 0.55)';
                g.lineWidth = 1.1;
                g.beginPath();
                g.moveTo(fx, fy + 2.5);
                g.lineTo(fx, fy + 0.5);
                g.stroke();
                g.fillStyle = flowerCols[(x + y + f) % flowerCols.length];
                g.globalAlpha = 0.85;
                g.beginPath();
                g.arc(fx, fy, 1.4, 0, Math.PI * 2);
                g.fill();
                g.globalAlpha = 1;
              }
            }
          }
        }

        // 2. Curved Sand Beaches & Dunes
        g.fillStyle = '#e7be63';
        fillAutoTileRegion(g, z, (tx, ty) => z.tiles[ty]?.[tx] === 'sand', -1.5, 15, 13);
        g.fillStyle = '#f5d076';
        fillAutoTileRegion(g, z, (tx, ty) => z.tiles[ty]?.[tx] === 'sand', 0.5, 13, 11);
        g.fillStyle = '#fde68a';
        fillAutoTileRegion(g, z, (tx, ty) => z.tiles[ty]?.[tx] === 'sand', 3, 11, 10);
        for (let y = 0; y < z.height; y++) {
          for (let x = 0; x < z.width; x++) {
            if (getSafeTile(z, x, y) !== 'sand') continue;
            const px = x * TILE_SIZE;
            const py = y * TILE_SIZE;
            const h = tileHash(x, y, 505);
            const h2 = tileHash(x, y, 509);
            g.strokeStyle = 'rgba(217, 119, 6, 0.22)';
            g.lineWidth = 1.6;
            g.lineCap = 'round';
            g.beginPath();
            g.moveTo(px + 8, py + 15 + h * 12);
            g.quadraticCurveTo(px + 22, py + 11 + h * 12, px + 36, py + 16 + h * 10);
            g.stroke();
            // Grãozinhos/conchinhas da areia
            for (let p = 0; p < 3; p++) {
              const ph = tileHash(x + p * 7, y + p * 3, 1200 + p);
              g.fillStyle = p % 2 === 0 ? 'rgba(180, 120, 50, 0.35)' : 'rgba(255, 251, 235, 0.6)';
              g.beginPath();
              g.arc(px + 7 + ph * 30, py + 8 + ((p * 13) % 26), p === 1 ? 1.9 : 1.3, 0, Math.PI * 2);
              g.fill();
            }
            if (h2 > 0.45) {
              g.fillStyle = 'rgba(255, 251, 235, 0.52)';
              g.beginPath();
              g.arc(px + 12 + h2 * 18, py + 28 + h * 8, 1.5, 0, Math.PI * 2);
              g.fill();
              g.fillStyle = 'rgba(180, 83, 9, 0.2)';
              g.beginPath();
              g.arc(px + 26 - h * 12, py + 12 + h2 * 10, 1.8, 0, Math.PI * 2);
              g.fill();
            }
          }
        }

        // 3. Curved Snowdrifts
        g.fillStyle = '#bae6fd';
        fillAutoTileRegion(g, z, (tx, ty) => z.tiles[ty]?.[tx] === 'snow', -1, 14, 12);
        g.fillStyle = '#eff8ff';
        fillAutoTileRegion(g, z, (tx, ty) => z.tiles[ty]?.[tx] === 'snow', 2.5, 11, 10);
        for (let y = 0; y < z.height; y++) {
          for (let x = 0; x < z.width; x++) {
            if (getSafeTile(z, x, y) !== 'snow') continue;
            const h = tileHash(x, y, 606);
            g.fillStyle = 'rgba(125, 211, 252, 0.3)';
            g.beginPath();
            g.ellipse(x * TILE_SIZE + 14 + h * 16, y * TILE_SIZE + 16 + h * 14, 7.5, 3.2, -0.2, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = 'rgba(255, 255, 255, 0.72)';
            g.beginPath();
            g.arc(x * TILE_SIZE + 10 + h * 22, y * TILE_SIZE + 11 + h * 18, 1.3, 0, Math.PI * 2);
            g.fill();
            // Brilhos de neve
            if (h > 0.4) {
              g.strokeStyle = 'rgba(255, 255, 255, 0.8)';
              g.lineWidth = 1.1;
              const sx = x * TILE_SIZE + 12 + h * 20;
              const sy = y * TILE_SIZE + 14 + h * 16;
              g.beginPath();
              g.moveTo(sx - 2.5, sy);
              g.lineTo(sx + 2.5, sy);
              g.moveTo(sx, sy - 2.5);
              g.lineTo(sx, sy + 2.5);
              g.stroke();
            }
          }
        }

        // 4. Organic Curved Dirt & Cobblestone Roads (zero square tile lines)
        g.fillStyle = 'rgba(15, 23, 42, 0.14)';
        fillAutoTileRegion(g, z, (tx, ty) => isRoadTile(z, tx, ty), -0.5, 16, 15);
        g.fillStyle = z.palette.pathBorder;
        fillAutoTileRegion(g, z, (tx, ty) => isRoadTile(z, tx, ty), 1, 15, 14);
        g.fillStyle = z.palette.path;
        fillAutoTileRegion(g, z, (tx, ty) => isRoadTile(z, tx, ty), 4.5, 12, 11);

        // Soft warm sunlit center wash + textured cobblestones & grassy road edge tufts
        for (let y = 0; y < z.height; y++) {
          for (let x = 0; x < z.width; x++) {
            if (!isRoadTile(z, x, y)) continue;
            const px = x * TILE_SIZE;
            const py = y * TILE_SIZE;
            const h1 = tileHash(x, y, 707);
            const h2 = tileHash(x, y, 808);
            const h3 = tileHash(x, y, 819);

            // Soft center wear wash
            const roadGlow = g.createRadialGradient(px + 22, py + 22, 3, px + 22, py + 22, 24);
            roadGlow.addColorStop(0, 'rgba(255, 252, 235, 0.28)');
            roadGlow.addColorStop(1, 'rgba(255, 252, 235, 0)');
            g.fillStyle = roadGlow;
            g.beginPath();
            g.arc(px + 22, py + 22, 24, 0, Math.PI * 2);
            g.fill();

            // Multi-tone rounded cobblestone / gravel clusters
            if (h1 > 0.18) {
              const sx = px + 9 + h1 * 24;
              const sy = py + 10 + h2 * 22;
              const rx = 4.6 + h2 * 3.4;
              const ry = 2.9 + h1 * 1.8;
              g.fillStyle = 'rgba(92, 45, 16, 0.18)';
              g.beginPath();
              g.ellipse(sx + 0.6, sy + 1, rx + 0.4, ry + 0.4, h1 * 1.4, 0, Math.PI * 2);
              g.fill();
              g.fillStyle = 'rgba(180, 125, 68, 0.18)';
              g.beginPath();
              g.ellipse(sx, sy, rx, ry, h1 * 1.4, 0, Math.PI * 2);
              g.fill();
              g.fillStyle = 'rgba(255, 250, 235, 0.24)';
              g.beginPath();
              g.ellipse(sx - 1, sy - 0.9, rx * 0.55, ry * 0.45, h1 * 1.4, 0, Math.PI * 2);
              g.fill();
            }
            // Pedrinhas ovais da trilha (sombra + brilho), tons da paleta do caminho
            for (let p = 0; p < 3; p++) {
              const ph1 = tileHash(x + p * 3, y, 1300 + p);
              const ph2 = tileHash(x, y + p * 5, 1400 + p);
              const rx2 = px + 8 + ph1 * 28;
              const ry2 = py + 8 + ph2 * 28;
              const rw2 = 1.8 + ph1 * 1.6;
              g.fillStyle = 'rgba(92, 64, 32, 0.35)';
              g.beginPath();
              g.ellipse(rx2, ry2 + 1.2, rw2 * 1.1, rw2 * 0.7, 0, 0, Math.PI * 2);
              g.fill();
              g.fillStyle = shadeHex(z.palette.path, p % 2 === 0 ? -20 : -10);
              g.beginPath();
              g.ellipse(rx2, ry2, rw2, rw2 * 0.68, ph2, 0, Math.PI * 2);
              g.fill();
              g.fillStyle = 'rgba(255, 248, 235, 0.35)';
              g.beginPath();
              g.ellipse(rx2 - rw2 * 0.25, ry2 - rw2 * 0.25, rw2 * 0.45, rw2 * 0.3, ph2, 0, Math.PI * 2);
              g.fill();
            }
            if (h3 > 0.46) {
              const sx2 = px + 11 + h3 * 22;
              const sy2 = py + 12 + h1 * 20;
              g.fillStyle = 'rgba(120, 53, 15, 0.15)';
              g.beginPath();
              g.arc(sx2, sy2, 2.2 + h2 * 1.4, 0, Math.PI * 2);
              g.fill();
            }

            // (Borda grama→terra refeita abaixo como fileira contínua, sem bolinhas)
          }
        }

        // 4.4 Variação de tom da grama por tile (hash determinístico) +
        // tufos esparsos: quebra o verde chapado sem mudar a paleta.
        for (let y = 0; y < z.height; y++) {
          for (let x = 0; x < z.width; x++) {
            if (getSafeTile(z, x, y) !== 'grass') continue;
            const px = x * TILE_SIZE;
            const py = y * TILE_SIZE;
            const hv = tileHash(x, y, 4101);
            if (hv > 0.62) {
              g.fillStyle = shadeHex(z.palette.grass, hv > 0.85 ? 12 : -12);
              g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            }
            if (hv > 0.78) {
              const tx = px + 8 + tileHash(x, y, 4102) * 26;
              const ty = py + 14 + tileHash(x, y, 4103) * 22;
              g.strokeStyle = shadeHex(z.palette.grass, -26);
              g.lineWidth = 1.4;
              g.beginPath();
              g.moveTo(tx - 3, ty + 4);
              g.lineTo(tx - 4, ty - 3);
              g.moveTo(tx, ty + 4);
              g.lineTo(tx, ty - 5);
              g.moveTo(tx + 3, ty + 4);
              g.lineTo(tx + 4, ty - 3);
              g.stroke();
            }
          }
        }

        // 4.5 Borda orgânica grama→terra (autotile do exemplo): fileira contínua
        // de semicírculos sobrepostos na divisa, sem pontinhos separados.
        for (let y = 0; y < z.height; y++) {
          for (let x = 0; x < z.width; x++) {
            if (getSafeTile(z, x, y) !== 'grass') continue;
            const px = x * TILE_SIZE;
            const py = y * TILE_SIZE;
            const sides: { on: boolean; vertical: boolean; edge: number; intoGrass: number; seed: number }[] = [
              { on: isRoadTile(z, x - 1, y), vertical: true, edge: px, intoGrass: 1, seed: 2101 },
              { on: isRoadTile(z, x + 1, y), vertical: true, edge: px + TILE_SIZE, intoGrass: -1, seed: 2102 },
              { on: isRoadTile(z, x, y - 1), vertical: false, edge: py, intoGrass: 1, seed: 2103 },
              { on: isRoadTile(z, x, y + 1), vertical: false, edge: py + TILE_SIZE, intoGrass: -1, seed: 2104 },
            ];
            for (const side of sides) {
              if (!side.on) continue;
              const lobes = 6;
              const step = TILE_SIZE / lobes;
              for (let k = 0; k < lobes; k++) {
                const jitter = (tileHash(x + k * 7, y + k * 3, side.seed + k) - 0.5) * 3;
                const along = (k + 0.5) * step + jitter;
                const rad = step * (0.62 + tileHash(x + k, y + k, side.seed + 20 + k) * 0.18);
                const ex = side.vertical ? side.edge : (side.edge === py ? px : px) + along;
                const ey = side.vertical ? py + along : side.edge;
                const cxp = side.vertical ? ex + side.intoGrass * 1.5 : ex;
                const cyp = side.vertical ? ey : ey + side.intoGrass * 1.5;
                // Oclusão suave na terra
                g.fillStyle = 'rgba(92, 74, 48, 0.2)';
                g.beginPath();
                g.arc(
                  side.vertical ? ex - side.intoGrass * 2 : cxp,
                  side.vertical ? cyp : ey - side.intoGrass * 2,
                  rad,
                  0,
                  Math.PI * 2
                );
                g.fill();
                // Borda verde-escura da relva
                g.fillStyle = shadeHex(z.palette.grass, -20);
                g.beginPath();
                g.arc(cxp, cyp, rad, 0, Math.PI * 2);
                g.fill();
                // Preenchimento interno da grama
                g.fillStyle = shadeHex(z.palette.grass, 4);
                g.beginPath();
                g.arc(
                  side.vertical ? cxp + side.intoGrass * 1.5 : cxp,
                  side.vertical ? cyp : cyp + side.intoGrass * 1.5,
                  rad * 0.84,
                  0,
                  Math.PI * 2
                );
                g.fill();
              }
            }
          }
        }

        // 5. Água limpa por tile (cornerRadius 0): quadrados contíguos se
        // encontram perfeitamente nos cantos — sem raios desencontrados,
        // sem anel de margem. Fundo profundo só nos tiles cercados de água.
        for (let y = 0; y < z.height; y++) {
          for (let x = 0; x < z.width; x++) {
            if (!isWaterTile(z, x, y)) continue;
            const px = x * TILE_SIZE;
            const py = y * TILE_SIZE;
            // Face de margem (profundidade): faixa sul mais escura embaixo
            // da água + brilho claro na borda norte, como penhasco baixo.
            g.fillStyle = 'rgba(84, 62, 32, 0.30)';
            g.fillRect(px - 1, py + TILE_SIZE - 3, TILE_SIZE + 2, 4);
            g.fillStyle = 'rgba(255, 255, 255, 0.18)';
            g.fillRect(px - 1, py - 1, TILE_SIZE + 2, 2);
          }
        }
        for (let y = 0; y < z.height; y++) {
          for (let x = 0; x < z.width; x++) {
            const wt = getSafeTile(z, x, y);
            if (wt !== 'water' && wt !== 'deep_water') continue;
            const px = x * TILE_SIZE;
            const py = y * TILE_SIZE;
            g.fillStyle = z.palette.water;
            g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            if (wt === 'deep_water') {
              g.fillStyle = '#075985';
              g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
              const surrounded =
                getSafeTile(z, x, y - 1) === 'deep_water' &&
                getSafeTile(z, x, y + 1) === 'deep_water' &&
                getSafeTile(z, x - 1, y) === 'deep_water' &&
                getSafeTile(z, x + 1, y) === 'deep_water';
              if (surrounded) {
                g.fillStyle = '#0c4a6e';
                g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
              }
            }
          }
        }

        // Submerged seabed pebbles & reef tones for organic underwater texture
        for (let y = 0; y < z.height; y++) {
          for (let x = 0; x < z.width; x++) {
            const wt = getSafeTile(z, x, y);
            if (wt !== 'water' && wt !== 'deep_water') continue;
            const h1 = tileHash(x, y, 951);
            const h2 = tileHash(x, y, 977);
            const px = x * TILE_SIZE;
            const py = y * TILE_SIZE;
            g.save();
            g.beginPath();
            g.rect(px, py, TILE_SIZE, TILE_SIZE);
            g.clip();
            if (h1 > 0.42) {
              g.fillStyle = wt === 'deep_water' ? 'rgba(2, 132, 199, 0.16)' : 'rgba(186, 230, 253, 0.22)';
              g.beginPath();
              g.ellipse(px + 12 + h1 * 18, py + 14 + h2 * 16, 7 + h2 * 5, 4 + h1 * 3, h1, 0, Math.PI * 2);
              g.fill();
            }
            if (h2 > 0.64) {
              g.fillStyle = wt === 'deep_water' ? 'rgba(15, 23, 42, 0.22)' : 'rgba(14, 116, 144, 0.18)';
              g.beginPath();
              g.arc(px + 10 + h2 * 22, py + 11 + h1 * 20, 2.8, 0, Math.PI * 2);
              g.fill();
            }
            // (Espuma da margem é animada na camada dinâmica — sem linhas retas aqui)
            g.restore();
          }
        }

        // 6. Wooden Bridges over water
        for (let y = 0; y < z.height; y++) {
          for (let x = 0; x < z.width; x++) {
            if (getSafeTile(z, x, y) !== 'bridge') continue;
            const px = x * TILE_SIZE;
            const py = y * TILE_SIZE;
            // Water shadow beneath bridge
            g.fillStyle = 'rgba(15, 23, 42, 0.28)';
            g.fillRect(px + 2, py + 3, TILE_SIZE - 2, TILE_SIZE);
            // Bridge frame
            g.fillStyle = '#6b3416';
            g.beginPath();
            g.roundRect(px + 2, py - 0.5, TILE_SIZE - 4, TILE_SIZE + 1, 3);
            g.fill();
            for (let b = 2; b < TILE_SIZE; b += 11) {
              g.fillStyle = b % 22 === 2 ? '#b45309' : '#c26d1f';
              g.beginPath();
              g.roundRect(px + 5, py + b, TILE_SIZE - 10, 8.5, 2.5);
              g.fill();
              g.fillStyle = 'rgba(254, 243, 199, 0.25)';
              g.fillRect(px + 7, py + b + 1, TILE_SIZE - 14, 2);
              // Veio da madeira + pregos nas pontas da tábua
              g.fillStyle = 'rgba(74, 37, 17, 0.35)';
              g.fillRect(px + 11, py + b + 4.5, TILE_SIZE - 22, 1.2);
              g.fillStyle = '#334155';
              g.fillRect(px + 8, py + b + 3.2, 2.2, 2.2);
              g.fillRect(px + TILE_SIZE - 10.2, py + b + 3.2, 2.2, 2.2);
            }
            // Side rails
            g.fillStyle = '#f59e0b';
            g.fillRect(px + 3, py, 3, TILE_SIZE);
            g.fillRect(px + TILE_SIZE - 6, py, 3, TILE_SIZE);
          }
        }

        // 6.5 Decorações de rota/cidade (determinísticas por tile): cachoeiras, cercas, arbustos, postes, bancos, placas
        if (!z.isInterior) {
          const zoneHash = z.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
          const buildingTiles = new Set<string>();
          for (const b of z.buildings || []) {
            for (let byy = b.y; byy < b.y + b.h; byy++) for (let bxx = b.x; bxx < b.x + b.w; bxx++) buildingTiles.add(bxx + ',' + byy);
          }
          const portalTiles = new Set((z.portals || []).map((p) => p.x + ',' + p.y));
          const npcTiles = new Set((z.npcs || []).map((n) => { const t = getNpcLogicalTile(z, n); return t.x + ',' + t.y; }));
          const signTiles = new Set((z.signs || []).map((sg) => sg.x + ',' + sg.y));
          const doorTiles = new Set<string>();
          for (const b of z.buildings || []) {
            for (let dx = b.x + Math.floor((b.w - 1) / 2); dx <= b.x + Math.floor(b.w / 2); dx++) doorTiles.add(dx + ',' + (b.y + b.h));
          }
          const decorBlocked = (x: number, y: number) =>
            buildingTiles.has(x + ',' + y) || portalTiles.has(x + ',' + y) || npcTiles.has(x + ',' + y) || signTiles.has(x + ',' + y) || doorTiles.has(x + ',' + y) || isBuildingPropSolidTile(z, x, y);
          for (let y = 0; y < z.height; y++) {
            for (let x = 0; x < z.width; x++) {
              const t = getSafeTile(z, x, y);
              const px = x * TILE_SIZE;
              const py = y * TILE_SIZE;
              const h1 = tileHash(x, y, 311 + zoneHash);
              const h2 = tileHash(x, y, 719 + zoneHash);
              // Cachoeira/espuma: água com terra logo ao sul
              if (t === 'water' && !isWaterTile(z, x, y + 1)) {
                g.fillStyle = 'rgba(255,255,255,0.85)';
                g.beginPath();
                g.ellipse(px + 10 + h1 * 8, py + TILE_SIZE - 4, 7, 3, 0, 0, Math.PI * 2);
                g.ellipse(px + 24 + h2 * 8, py + TILE_SIZE - 3, 9, 3.4, 0, 0, Math.PI * 2);
                g.fill();
                g.fillStyle = 'rgba(224,242,254,0.7)';
                g.beginPath();
                g.ellipse(px + 16 + h2 * 10, py + TILE_SIZE - 8, 5, 2.4, 0, 0, Math.PI * 2);
                g.fill();
                continue;
              }
              if (decorBlocked(x, y)) continue;
              if (t === 'grass') {
                const eastPath = z.tiles[y]?.[x + 1] === 'path';
                const westPath = z.tiles[y]?.[x - 1] === 'path';
                const adjPath = eastPath || westPath;
                // Sem banco/poste aleatório: detalhe discreto (cerca, arbusto, toco, cogumelo, pedra)
                if (adjPath && h1 > 0.93) {
                  // Cerca de madeira ao longo do caminho
                  g.fillStyle = '#78350f';
                  g.fillRect(px + 3, py + 24, 4, 14);
                  g.fillRect(px + TILE_SIZE - 7, py + 24, 4, 14);
                  g.fillStyle = '#b45309';
                  g.fillRect(px + 2, py + 27, TILE_SIZE - 4, 3);
                  g.fillRect(px + 2, py + 33, TILE_SIZE - 4, 3);
                } else if (h1 > 0.972) {
                  // Arbusto com frutinhas
                  g.fillStyle = '#15803d';
                  g.beginPath();
                  g.arc(px + 12 + h2 * 6, py + 30, 8, 0, Math.PI * 2);
                  g.arc(px + 24 + h1 * 6, py + 28, 7, 0, Math.PI * 2);
                  g.fill();
                  g.fillStyle = '#dc2626';
                  g.beginPath();
                  g.arc(px + 14 + h2 * 10, py + 26, 1.8, 0, Math.PI * 2);
                  g.arc(px + 26 + h1 * 6, py + 30, 1.8, 0, Math.PI * 2);
                  g.fill();
                } else if (h1 > 0.95) {
                  // Toco de árvore com anéis
                  g.fillStyle = '#92400e';
                  g.beginPath();
                  g.ellipse(px + 22, py + 32, 9, 5, 0, 0, Math.PI * 2);
                  g.fill();
                  g.strokeStyle = '#78350f';
                  g.lineWidth = 1.2;
                  g.beginPath();
                  g.ellipse(px + 22, py + 32, 5, 2.6, 0, 0, Math.PI * 2);
                  g.stroke();
                } else if (h1 > 0.93) {
                  // Cogumelos
                  g.fillStyle = '#f8fafc';
                  g.fillRect(px + 16, py + 30, 3, 6);
                  g.fillStyle = '#dc2626';
                  g.beginPath();
                  g.arc(px + 17.5, py + 30, 5, Math.PI, 0);
                  g.fill();
                  g.fillStyle = '#ffffff';
                  g.beginPath();
                  g.arc(px + 15, py + 27, 1.1, 0, Math.PI * 2);
                  g.arc(px + 20, py + 28, 1.1, 0, Math.PI * 2);
                  g.fill();
                } else if (h1 > 0.915) {
                  // Pilha de pedras
                  g.fillStyle = '#78716c';
                  g.beginPath();
                  g.ellipse(px + 20, py + 33, 10, 5, 0, 0, Math.PI * 2);
                  g.fill();
                  g.fillStyle = '#a8a29e';
                  g.beginPath();
                  g.ellipse(px + 17, py + 28, 6, 4, 0, 0, Math.PI * 2);
                  g.fill();
                }
              } else if (t === 'path') {
                // Sem placa decorativa no meio do caminho (só placas de dados reais, com texto).
              }
            }
          }
        }

        // 7. Organic Painterly Rocks
        for (let y = 0; y < z.height; y++) {
          for (let x = 0; x < z.width; x++) {
            const t = getSafeTile(z, x, y);
            if (t !== 'rock' && t !== 'ore') continue;
            const px = x * TILE_SIZE;
            const py = y * TILE_SIZE;
            const h = tileHash(x, y, 909);
            // Soft cast shadow
            g.fillStyle = 'rgba(15, 23, 42, 0.28)';
            g.beginPath();
            g.ellipse(px + 23, py + 36, 17, 6.5, 0, 0, Math.PI * 2);
            g.fill();
            // Outer boulíder silhouette (multi-lobed natural stone)
            g.fillStyle = '#0f172a';
            g.beginPath();
            g.arc(px + 18, py + 25, 13.5, 0, Math.PI * 2);
            g.arc(px + 28, py + 26, 11.5, 0, Math.PI * 2);
            g.arc(px + 22, py + 17 + h * 2, 12.5, 0, Math.PI * 2);
            g.fill();
            // Midtone boulíder
            g.fillStyle = t === 'ore' ? '#334155' : '#475569';
            g.beginPath();
            g.arc(px + 18, py + 24, 11.5, 0, Math.PI * 2);
            g.arc(px + 28, py + 25, 9.5, 0, Math.PI * 2);
            g.arc(px + 22, py + 16 + h * 2, 10.5, 0, Math.PI * 2);
            g.fill();
            // Cel highlight
            g.fillStyle = t === 'ore' ? '#64748b' : '#94a3b8';
            g.beginPath();
            g.ellipse(px + 18, py + 14 + h * 2, 7.5, 4, -0.35, 0, Math.PI * 2);
            g.fill();
          }
        }
      }

      g.restore();
      cachedGroundKey = key;
      cachedGroundCanvas = off;
      return off;
    };

    const drawBerryTreeTile = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      timeSec: number,
      picked: boolean
    ) => {
      const px = x * TILE_SIZE;
      const py = y * TILE_SIZE;
      const sway = Math.sin(timeSec * 2.2 + x * 0.9 + y * 0.7) * 1.4;
      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(px + 22, py + 39, 15, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Trunk
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.roundRect(px + 18, py + 26, 8, 13, 3);
      ctx.fill();
      // Lush orchard canopy
      ctx.fillStyle = '#14532d';
      ctx.beginPath();
      ctx.arc(px + 22 + sway * 0.4, py + 20, 15.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(px + 17 + sway * 0.6, py + 17, 10.5, 0, Math.PI * 2);
      ctx.arc(px + 27 + sway * 0.6, py + 18, 10, 0, Math.PI * 2);
      ctx.arc(px + 22 + sway, py + 12, 9.5, 0, Math.PI * 2);
      ctx.fill();

      if (!picked) {
        const berryPalette = ['#f43f5e', '#fb923c', '#facc15', '#38bdf8', '#a855f7'];
        const c1 = berryPalette[(x * 3 + y) % berryPalette.length];
        const c2 = berryPalette[(x * 5 + y + 2) % berryPalette.length];
        const spots = [
          { bx: px + 14 + sway, by: py + 17, col: c1 },
          { bx: px + 23 + sway, by: py + 11, col: c2 },
          { bx: px + 29 + sway, by: py + 20, col: c1 },
          { bx: px + 19 + sway, by: py + 23, col: c2 },
        ];
        for (const sp of spots) {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(sp.bx, sp.by, 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = sp.col;
          ctx.beginPath();
          ctx.arc(sp.bx, sp.by, 2.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.beginPath();
          ctx.arc(sp.bx - 0.9, sp.by - 0.9, 1, 0, Math.PI * 2);
          ctx.fill();
        }
        // Subtle ripe fruit shimmer
        if (Math.sin(timeSec * 4 + x * 2 + y) > 0.5) {
          ctx.fillStyle = '#fef9c3';
          ctx.beginPath();
          ctx.arc(px + 24 + sway, py + 8, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const pickTreeKind = (z: WorldMapZone, x: number, y: number, h: number): OverworldTreeKind => {
      const id = z.id;
      const amb = z.palette.ambient;
      if (amb === 'autumn') return 'autumn';
      if (amb === 'petals') return 'sakura';
      if (amb === 'snow') return 'pine';
      if (z.region === 'alola') return 'palm';
      if (/safari|beach|island|lilycove|slateport|cape|desert|pyramid|_sand|_resort/.test(id)) return 'palm';
      if (/forest|ilex|eterna|petalburg|viridian/.test(id)) return h > 0.8 ? 'pine' : 'oak';
      // Variedade leve: 8% vira pinheiro em rotas normais.
      return h > 0.92 ? 'pine' : 'oak';
    };

    const drawTreeTile = (ctx: CanvasRenderingContext2D, z: WorldMapZone, x: number, y: number, timeSec: number) => {
      const baseX = x * TILE_SIZE + TILE_SIZE * 0.5;
      const groundY = y * TILE_SIZE + TILE_SIZE * 0.92;
      const h = tileHash(x, y, 42);
      const h2 = tileHash(x, y, 77);
      const kind = pickTreeKind(z, x, y, h2);
      const seed = h;
      // Pequena variação de posição para o bosque não parecer tabuleiro de xadrez.
      const jitterX = (h - 0.5) * 5;
      drawOverworldTree(
        ctx,
        kind,
        baseX + jitterX,
        groundY + (h2 - 0.5) * 2,
        timeSec,
        seed,
        z.palette.tree,
        z.palette.treeDark
      );
    };

    const drawSignpost = (ctx: CanvasRenderingContext2D, sign: MapSign) => {
      const px = sign.x * TILE_SIZE;
      const py = sign.y * TILE_SIZE;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(px + 22, py + 38, 10, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      // Post
      ctx.fillStyle = '#5c2d16';
      ctx.fillRect(px + 19, py + 24, 6, 14);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 19, py + 24, 6, 14);
      // Board
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.roundRect(px + 7, py + 8, 30, 19, 4);
      ctx.fill();
      ctx.stroke();
      // Board text lines
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(px + 11, py + 13, 22, 2.5);
      ctx.fillRect(px + 11, py + 19, 16, 2.5);
      ctx.restore();
    };

    const drawDiglettPeek = (
      ctx: CanvasRenderingContext2D,
      d: { x: number; y: number; elapsed: number },
      timeSec: number
    ) => {
      const px = d.x * TILE_SIZE;
      const py = d.y * TILE_SIZE;
      const baseX = px + TILE_SIZE * 0.5;
      const baseY = py + TILE_SIZE * 0.74;
      const t = d.elapsed;
      let rise = 0;
      if (t >= 0.15 && t < 0.5) rise = (t - 0.15) / 0.35;
      else if (t >= 0.5 && t < 2.75) rise = 1;
      else if (t >= 2.75 && t < 3.2) rise = 1 - (t - 2.75) / 0.45;
      const ease = rise >= 1 ? 1 : 1 - Math.pow(1 - Math.max(0, rise), 3);
      const look = t > 0.7 && t < 2.7 ? Math.sin((t - 0.7) * 3.4) * 0.16 : 0;

      // Poeirinha saindo do buraco (discreta, do tamanho do buraquinho)
      if (t < 0.8) {
        const p = Math.min(1, t / 0.8);
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + 0.4;
          const dist = p * 10 * (0.6 + ((i * 37) % 10) / 10);
          ctx.fillStyle = `rgba(120, 83, 45, ${(1 - p) * 0.7})`;
          ctx.beginPath();
          ctx.arc(baseX + Math.cos(ang) * dist, baseY + Math.sin(ang) * dist * 0.4 - p * 4, 1 + (1 - p) * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (ease <= 0.01) return;

      const size = 24;
      const bottom = baseY + size - ease * size * 1.05;
      const y = bottom - size;

      ctx.save();
      // Só aparece a parte acima da boca do buraco
      ctx.beginPath();
      ctx.rect(px - 28, py - 64, TILE_SIZE + 56, baseY - (py - 64) - 2);
      ctx.clip();
      ctx.translate(baseX, baseY);
      ctx.rotate(look);
      ctx.translate(-baseX, -baseY);

      let img = waterSpriteCacheRef.current.get(50);
      if (!img) {
        img = new Image();
        img.referrerPolicy = 'no-referrer';
        const fallbackUrl = getPokemonFallbackUrl(50, false);
        img.onerror = () => {
          if (img && img.src !== fallbackUrl) img.src = fallbackUrl;
        };
        img.src = getPokemonSpriteUrl(50, { mode: spriteMode, shiny: false, side: 'front' });
        waterSpriteCacheRef.current.set(50, img);
      }

      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, baseX - size / 2, y, size, size);
      } else {
        // Fallback desenhado: cabeça de Diglett
        ctx.fillStyle = '#7c4a24';
        ctx.beginPath();
        ctx.ellipse(baseX, y + size * 0.55, size * 0.26, size * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#b06a35';
        ctx.beginPath();
        ctx.ellipse(baseX, y + size * 0.52, size * 0.2, size * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f9a8d4';
        ctx.beginPath();
        ctx.ellipse(baseX, y + size * 0.58, size * 0.11, size * 0.08, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(baseX - size * 0.1, y + size * 0.44, size * 0.035, 0, Math.PI * 2);
        ctx.arc(baseX + size * 0.1, y + size * 0.44, size * 0.035, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Poeira forte na saída
      if (t > 0.4 && t < 1) {
        const p = (t - 0.4) / 0.6;
        ctx.fillStyle = `rgba(146, 100, 54, ${(1 - p) * 0.45})`;
        ctx.beginPath();
        ctx.ellipse(baseX, baseY + 1, 4 + p * 7, 1.8 + p * 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    // Zubat pequenininho e discreto (poses do ciclo de 4 quadros do usuário,
    // reduzidas pra silhueta de ~20px: sem contorno/boca, alpha baixo).
    const drawBatShape = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      scale: number,
      frame: number,
      flipX: boolean,
      alpha: number
    ) => {
      const f = ((Math.floor(frame) % 4) + 4) % 4;
      const poses = [
        { bodyY: 4, tipX: 28, tipY: -34, midX: 18, midY: -24, botY: -6, tail: 5 },
        { bodyY: 0, tipX: 44, tipY: -8, midX: 24, midY: -12, botY: 12, tail: 8 },
        { bodyY: -5, tipX: 30, tipY: 28, midX: 20, midY: 8, botY: 24, tail: 10 },
        { bodyY: 0, tipX: 36, tipY: -16, midX: 20, midY: -14, botY: 6, tail: 6 },
      ][f];
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy + poses.bodyY * scale);
      ctx.scale(scale * (flipX ? -1 : 1), scale);
      ctx.strokeStyle = '#161926';
      ctx.lineWidth = 2.4;
      // Caudinhas finas
      ctx.fillStyle = '#4a6fa5';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 4, 12);
        ctx.quadraticCurveTo(side * (poses.tail + 3), 24, side * (poses.tail + 6), 34);
        ctx.quadraticCurveTo(side * (poses.tail - 1), 25, side * 1, 13);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Asas (membrana roxa)
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.fillStyle = '#8b5cf6';
        ctx.beginPath();
        ctx.moveTo(10, -2);
        ctx.quadraticCurveTo(poses.midX, poses.midY, poses.tipX, poses.tipY);
        ctx.quadraticCurveTo(poses.tipX * 0.72, poses.botY + 4, poses.midX * 0.85, poses.botY - 3);
        ctx.quadraticCurveTo(14, poses.botY + 2, 9, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // Orelhinhas
      ctx.fillStyle = '#4a6fa5';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 4, -12);
        ctx.quadraticCurveTo(side * 12, -24, side * 15, -28);
        ctx.quadraticCurveTo(side * 16, -18, side * 12, -8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Corpo
      ctx.fillStyle = '#5f86b8';
      ctx.beginPath();
      ctx.ellipse(0, 0, 13.5, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const drawBats = (
      ctx: CanvasRenderingContext2D,
      z: WorldMapZone,
      timeSec: number,
      camX: number,
      camY: number,
      viewW: number,
      viewH: number
    ) => {
      if (!isBatCave(z)) return;
      // Ancorados no MUNDO (centros fixos por zona): antes ficavam presos à
      // câmera e andavam junto com ela. Só desenha quem está na tela.
      const fract = (v: number) => v - Math.floor(v);
      const worldW = z.width * TILE_SIZE;
      const worldH = z.height * TILE_SIZE;
      const zoneSeed = z.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
      for (let i = 0; i < 4; i++) {
        const seed = i * 1.37 + 0.31 + zoneSeed * 0.013;
        const centerX = TILE_SIZE + fract(seed * 2.3) * Math.max(1, worldW - TILE_SIZE * 2);
        const centerY = TILE_SIZE * 1.2 + fract(seed * 3.7) * Math.max(1, worldH - TILE_SIZE * 2.4);
        const ampX = 60 + fract(seed * 5.1) * 90;
        const ampY = 22 + fract(seed * 7.3) * 30;
        const ph = i * 1.7;
        const cx = centerX + Math.sin(timeSec * 0.5 + ph) * ampX;
        const cy = centerY + Math.cos(timeSec * 0.7 + ph * 1.3) * ampY;
        if (cx < camX - 50 || cx > camX + viewW + 50 || cy < camY - 50 || cy > camY + viewH + 50) continue;
        const scale = 0.24 + (i % 3) * 0.04;
        const frame = Math.floor(timeSec * 8 + i * 1.7) % 4;
        const flipX = Math.cos(timeSec * 0.5 + ph) < 0;
        drawBatShape(ctx, cx, cy, scale, frame, flipX, 0.8 + (i % 3) * 0.07);
      }
    };

    const drawDayNightOverlay = (
      ctx: CanvasRenderingContext2D,
      phase: DayPhase,
      viewW: number,
      viewH: number,
      camX: number,
      camY: number
    ) => {
      const x = camX - 8;
      const y = camY - 8;
      const w = viewW + 16;
      const h = viewH + 16;
      ctx.save();
      if (phase === 'night') {
        // Noite: azul profundo + vinheta + luar suave
        const grad = ctx.createLinearGradient(x, y, x, y + h);
        grad.addColorStop(0, 'rgba(7, 12, 38, 0.62)');
        grad.addColorStop(0.55, 'rgba(12, 20, 52, 0.52)');
        grad.addColorStop(1, 'rgba(18, 28, 64, 0.44)');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, w, h);
        const moon = ctx.createRadialGradient(x + w * 0.78, y + h * 0.16, 0, x + w * 0.78, y + h * 0.16, viewW * 0.55);
        moon.addColorStop(0, 'rgba(191, 219, 254, 0.20)');
        moon.addColorStop(1, 'rgba(191, 219, 254, 0)');
        ctx.fillStyle = moon;
        ctx.fillRect(x, y, w, h);
      } else if (phase === 'dusk') {
        const grad = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
        grad.addColorStop(0, 'rgba(251, 146, 60, 0.22)');
        grad.addColorStop(0.45, 'rgba(244, 114, 182, 0.10)');
        grad.addColorStop(1, 'rgba(30, 41, 88, 0.18)');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, w, h);
      } else if (phase === 'dawn') {
        const grad = ctx.createLinearGradient(x, y + h, x + w * 0.5, y);
        grad.addColorStop(0, 'rgba(244, 114, 182, 0.16)');
        grad.addColorStop(0.5, 'rgba(253, 224, 171, 0.12)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0.08)');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, w, h);
      }
      ctx.restore();
    };

    const drawWeatherOverlay = (
      ctx: CanvasRenderingContext2D,
      weather: WeatherKind,
      timeSec: number,
      viewW: number,
      viewH: number,
      camX: number,
      camY: number
    ) => {
      const rand = (n: number) => {
        const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
        return v - Math.floor(v);
      };
      const x0 = camX - 10;
      const y0 = camY - 10;
      const w = viewW + 20;
      const h = viewH + 20;
      ctx.save();

      if (weather === 'rain') {
        // véu azul-acinzentado suave
        const wash = ctx.createLinearGradient(x0, y0, x0, y0 + h);
        wash.addColorStop(0, 'rgba(38, 62, 110, 0.16)');
        wash.addColorStop(1, 'rgba(24, 45, 92, 0.08)');
        ctx.fillStyle = wash;
        ctx.fillRect(x0, y0, w, h);
        // camada distante (gotas curtas/fracas)
        ctx.strokeStyle = 'rgba(186, 220, 255, 0.20)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < 70; i++) {
          const rx = rand(i * 1.7);
          const ry = rand(i * 3.1 + 9);
          const y = ((ry * viewH + timeSec * 720) % (viewH + 120)) - 60 + camY;
          const x = ((rx * viewW - timeSec * 60) % (viewW + 120)) - 60 + camX;
          ctx.moveTo(x, y);
          ctx.lineTo(x - 3, y + 13);
        }
        ctx.stroke();
        // camada próxima (gotas longas/brilhantes)
        ctx.strokeStyle = 'rgba(205, 232, 255, 0.48)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let i = 0; i < 55; i++) {
          const rx = rand(i * 2.9 + 40);
          const ry = rand(i * 4.7 + 3);
          const speed = 980 + rx * 420;
          const y = ((ry * viewH + timeSec * speed) % (viewH + 140)) - 70 + camY;
          const x = ((rx * viewW - timeSec * 110 + Math.sin(timeSec * 0.8 + i) * 10) % (viewW + 140)) - 70 + camX;
          ctx.moveTo(x, y);
          ctx.lineTo(x - 6, y + 24);
        }
        ctx.stroke();
        // ondinhas de respingo no chão (expandem e somem)
        for (let i = 0; i < 16; i++) {
          const rx = rand(i * 9.3);
          const ry = rand(i * 5.7 + 3);
          const ph = (timeSec * 1.3 + rand(i * 3.3) * 7) % 1;
          const x = camX + rx * viewW;
          const y = camY + ry * viewH;
          const r = 2 + ph * 8;
          ctx.strokeStyle = `rgba(219, 234, 254, ${(1 - ph) * 0.32})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(x, y, r, r * 0.35, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (weather === 'snow') {
        ctx.fillStyle = 'rgba(219, 234, 254, 0.07)';
        ctx.fillRect(x0, y0, w, h);
        // flocos grandes desfocados ao fundo
        for (let i = 0; i < 8; i++) {
          const rx = rand(i * 3.9 + 21);
          const ry = rand(i * 6.3 + 2);
          const speed = 14 + rx * 16;
          const y = ((ry * viewH + timeSec * speed) % (viewH + 80)) - 40 + camY;
          const x = ((rx * viewW + Math.sin(timeSec * 0.5 + i * 1.7) * 30 + timeSec * 8) % (viewW + 80)) - 40 + camX;
          const r = 9 + rand(i * 4.1) * 12;
          const g = ctx.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
          g.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
        // flocos normais com profundidade
        for (let i = 0; i < 95; i++) {
          const rx = rand(i * 2.7);
          const ry = rand(i * 4.3 + 7);
          const depth = rand(i * 5.9);
          const speed = 22 + depth * 52;
          const y = ((ry * viewH + timeSec * speed) % (viewH + 60)) - 30 + camY;
          const x = ((rx * viewW + Math.sin(timeSec * (0.6 + depth * 0.5) + i * 0.8) * (14 + depth * 22) + timeSec * 12) % (viewW + 60)) - 30 + camX;
          const r = 0.9 + depth * 2.4;
          ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + depth * 0.5})`;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (weather === 'fog') {
        ctx.fillStyle = 'rgba(203, 213, 225, 0.13)';
        ctx.fillRect(x0, y0, w, h);
        // faixas horizontais de neblina deslizando
        for (let i = 0; i < 3; i++) {
          const bandY = camY + viewH * (0.18 + i * 0.3) + Math.sin(timeSec * 0.22 + i * 1.9) * 14;
          const bandH = viewH * 0.16;
          const driftX = Math.sin(timeSec * 0.12 + i * 2.4) * viewW * 0.12;
          const grad = ctx.createLinearGradient(x0 + driftX, bandY, x0 + driftX, bandY + bandH);
          grad.addColorStop(0, 'rgba(226, 232, 240, 0)');
          grad.addColorStop(0.5, `rgba(226, 232, 240, ${0.16 - i * 0.03})`);
          grad.addColorStop(1, 'rgba(226, 232, 240, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(x0, bandY, w, bandH);
        }
        // bolsões de névoa à deriva
        for (let i = 0; i < 4; i++) {
          const drift = Math.sin(timeSec * 0.16 + i * 2.1) * viewW * 0.2;
          const cx = camX + viewW * (0.12 + i * 0.28) + drift;
          const cy = camY + viewH * (0.3 + (i % 2) * 0.36) + Math.sin(timeSec * 0.26 + i) * 12;
          const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, viewW * 0.5);
          grad.addColorStop(0, 'rgba(232, 238, 245, 0.18)');
          grad.addColorStop(0.65, 'rgba(203, 213, 225, 0.08)');
          grad.addColorStop(1, 'rgba(203, 213, 225, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(x0, y0, w, h);
        }
      } else if (weather === 'sandstorm') {
        ctx.fillStyle = 'rgba(160, 124, 68, 0.15)';
        ctx.fillRect(x0, y0, w, h);
        // rajadas diagonais translúcidas
        for (let i = 0; i < 3; i++) {
          const gx = camX + ((timeSec * (140 + i * 50) + i * viewW * 0.45) % (viewW * 1.6)) - viewW * 0.3;
          const grad = ctx.createLinearGradient(gx, camY, gx + viewW * 0.5, camY + viewH);
          grad.addColorStop(0, 'rgba(236, 201, 138, 0)');
          grad.addColorStop(0.5, `rgba(236, 201, 138, ${0.10 - i * 0.02})`);
          grad.addColorStop(1, 'rgba(236, 201, 138, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(x0, y0, w, h);
        }
        // estrias distantes
        ctx.strokeStyle = 'rgba(236, 201, 138, 0.20)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let i = 0; i < 40; i++) {
          const rx = rand(i * 2.3);
          const ry = rand(i * 7.1 + 5);
          const x = ((rx * viewW + timeSec * (260 + rx * 200)) % (viewW + 160)) - 80 + camX;
          const y = camY + ry * viewH + Math.sin(timeSec * 2 + i) * 6;
          ctx.moveTo(x, y);
          ctx.lineTo(x + 16 + rx * 16, y + 2);
        }
        ctx.stroke();
        // estrias próximas
        ctx.strokeStyle = 'rgba(245, 222, 179, 0.42)';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        for (let i = 0; i < 35; i++) {
          const rx = rand(i * 3.4 + 31);
          const ry = rand(i * 6.1 + 8);
          const speed = 480 + rx * 360;
          const x = ((rx * viewW + timeSec * speed) % (viewW + 200)) - 100 + camX;
          const y = camY + ry * viewH + Math.sin(timeSec * 2.4 + i) * 7;
          ctx.moveTo(x, y);
          ctx.lineTo(x + 30 + rx * 30, y + 4);
        }
        ctx.stroke();
        // poeira suspensa
        ctx.fillStyle = 'rgba(245, 222, 179, 0.26)';
        for (let i = 0; i < 26; i++) {
          const rx = rand(i * 4.9);
          const ry = rand(i * 3.7 + 11);
          const x = ((rx * viewW + timeSec * 130) % (viewW + 80)) - 40 + camX;
          const y = camY + ry * viewH + Math.sin(timeSec * 1.4 + i) * 9;
          ctx.beginPath();
          ctx.arc(x, y, 1.2 + rand(i * 2.1) * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (weather === 'sun') {
        // luz quente suave vindo do topo (sem lavar a tela de laranja)
        const wash = ctx.createLinearGradient(x0, y0, x0, y0 + h);
        wash.addColorStop(0, 'rgba(255, 214, 120, 0.10)');
        wash.addColorStop(0.55, 'rgba(255, 196, 110, 0.03)');
        wash.addColorStop(1, 'rgba(255, 180, 90, 0)');
        ctx.fillStyle = wash;
        ctx.fillRect(x0, y0, w, h);
        // halo do sol no canto superior direito
        const gx = camX + viewW * 0.82;
        const gy = camY + viewH * 0.08;
        const haloR = viewW * 0.45;
        const halo = ctx.createRadialGradient(gx, gy, 0, gx, gy, haloR);
        halo.addColorStop(0, 'rgba(255, 244, 190, 0.30)');
        halo.addColorStop(0.35, 'rgba(255, 226, 140, 0.12)');
        halo.addColorStop(1, 'rgba(255, 226, 140, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(x0, y0, w, h);
        // núcleo pequeno e pálido do disco solar
        const coreR = viewW * 0.075;
        const core = ctx.createRadialGradient(gx, gy, 0, gx, gy, coreR);
        core.addColorStop(0, 'rgba(255, 252, 235, 0.55)');
        core.addColorStop(0.7, 'rgba(255, 248, 210, 0.28)');
        core.addColorStop(1, 'rgba(255, 248, 210, 0)');
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(gx, gy, coreR, 0, Math.PI * 2);
        ctx.fill();
        // raios de luz inclinados pulsando devagar
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(-0.62 + Math.sin(timeSec * 0.06) * 0.03);
        const rayLen = viewW * 1.05;
        const rayAngles = [-0.16, -0.05, 0.06, 0.18];
        for (let i = 0; i < rayAngles.length; i++) {
          const pulse = 0.028 + 0.014 * (0.5 + 0.5 * Math.sin(timeSec * 0.35 + i * 1.7));
          ctx.fillStyle = `rgba(255, 236, 170, ${pulse})`;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(rayLen, Math.tan(rayAngles[i]) * rayLen - viewH * 0.045);
          ctx.lineTo(rayLen, Math.tan(rayAngles[i]) * rayLen + viewH * 0.045);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        // poeira dourada flutuando no ar
        for (let i = 0; i < 26; i++) {
          const rx = rand(i * 3.3 + 51);
          const ry = rand(i * 5.1 + 4);
          const y = camY + ((ry * viewH - timeSec * (6 + rx * 10)) % (viewH + 40) + viewH + 40) % (viewH + 40) - 20;
          const x = camX + ((rx * viewW + timeSec * 14 + Math.sin(timeSec * 0.7 + i * 1.3) * 16) % (viewW + 40)) - 20;
          ctx.fillStyle = `rgba(255, 240, 200, ${0.10 + rand(i * 7.7) * 0.20})`;
          ctx.beginPath();
          ctx.arc(x, y, 0.8 + rand(i * 2.9) * 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
        // ondulação de calor discreta perto do chão
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
          const baseY = camY + viewH * (0.8 + i * 0.04);
          ctx.beginPath();
          for (let x = 0; x <= viewW; x += 22) {
            const yy = baseY + Math.sin(x * 0.045 + timeSec * 2.2 + i * 1.4) * 1.8;
            if (x === 0) ctx.moveTo(camX + x, yy);
            else ctx.lineTo(camX + x, yy);
          }
          ctx.stroke();
        }
      }

      // vinheta cinematográfica leve unificando os climas
      const cx = camX + viewW / 2;
      const cy = camY + viewH / 2;
      const maxR = Math.sqrt(viewW * viewW + viewH * viewH) / 2;
      const vig = ctx.createRadialGradient(cx, cy, maxR * 0.55, cx, cy, maxR);
      vig.addColorStop(0, 'rgba(8, 10, 18, 0)');
      vig.addColorStop(1, weather === 'sun' ? 'rgba(30, 18, 4, 0.10)' : 'rgba(8, 10, 18, 0.13)');
      ctx.fillStyle = vig;
      ctx.fillRect(x0, y0, w, h);

      ctx.restore();
    };

    const drawScene = (nowMs: number, dt: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      if (canvas.width <= 0 || canvas.height <= 0) {
        resizeCanvas();
      }
      if (canvas.width <= 0 || canvas.height <= 0) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const viewW = canvas.width / dpr / WORLD_ZOOM;
      const viewH = canvas.height / dpr / WORLD_ZOOM;
      if (viewW <= 0 || viewH <= 0) return;
      const cb = callbacksRef.current;
      const z = cb.zone;
      const s = simRef.current;
      const timeSec = nowMs / 1000;
      const zoneOutbreak = cb.activeHordeOutbreaks.find((o) => o.zoneId === z.id);

      ctx.save();
      ctx.scale(dpr * WORLD_ZOOM, dpr * WORLD_ZOOM);
      ctx.imageSmoothingEnabled = true;
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, viewW, viewH);

      const mapPixelW = z.width * TILE_SIZE;
      const mapPixelH = z.height * TILE_SIZE;
      let targetCamX = s.renderX * TILE_SIZE + TILE_SIZE / 2 - viewW / 2;
      let targetCamY = s.renderY * TILE_SIZE + TILE_SIZE / 2 - viewH / 2;

      targetCamX =
        mapPixelW <= viewW ? -(viewW - mapPixelW) / 2 : Math.max(0, Math.min(mapPixelW - viewW, targetCamX));
      targetCamY =
        mapPixelH <= viewH ? -(viewH - mapPixelH) / 2 : Math.max(0, Math.min(mapPixelH - viewH, targetCamY));

      if (!s.camReady) {
        s.camX = targetCamX;
        s.camY = targetCamY;
        s.camReady = true;
      } else {
        const camSmooth = Math.min(1, dt * 12);
        s.camX += (targetCamX - s.camX) * camSmooth;
        s.camY += (targetCamY - s.camY) * camSmooth;
      }

      ctx.translate(-Math.round(s.camX), -Math.round(s.camY));

      // 1A. Blit Cached Painterly Static Ground Layer (Zero Checkerboard)
      const staticGround = getStaticGroundCanvas(z);
      if (staticGround.width > 0 && staticGround.height > 0) {
        ctx.drawImage(staticGround, 0, 0, mapPixelW, mapPixelH);
      }

      const startCol = Math.max(0, Math.floor(s.camX / TILE_SIZE) - 1);
      const endCol = Math.min(z.width - 1, Math.ceil((s.camX + viewW) / TILE_SIZE) + 1);
      const startRow = Math.max(0, Math.floor(s.camY / TILE_SIZE) - 1);
      const endRow = Math.min(z.height - 1, Math.ceil((s.camY + viewH) / TILE_SIZE) + 1);

      // 1B. Connected Lush Bush Beds for Tall Grass & Dark Grass (outside)
      if (!z.isInterior) {
        ctx.fillStyle = '#14532d';
        fillAutoTileRegion(ctx, z, (tx, ty) => isTallGrassFamily(z, tx, ty, 'tall_grass'), 0.5, 13, 10);
        ctx.fillStyle = z.palette.tallGrass;
        fillAutoTileRegion(ctx, z, (tx, ty) => isTallGrassFamily(z, tx, ty, 'tall_grass'), 2.8, 11, 8);
        ctx.fillStyle = '#064e3b';
        fillAutoTileRegion(ctx, z, (tx, ty) => isTallGrassFamily(z, tx, ty, 'dark_grass'), 0.5, 13, 10);
        ctx.fillStyle = z.palette.darkGrass;
        fillAutoTileRegion(ctx, z, (tx, ty) => isTallGrassFamily(z, tx, ty, 'dark_grass'), 2.8, 11, 8);
      }

      const drawBushBlade = (
        bx: number,
        by: number,
        h: number,
        width: number,
        lean: number,
        baseCol: string,
        tipCol: string
      ) => {
        ctx.fillStyle = baseCol;
        ctx.beginPath();
        ctx.moveTo(bx - width, by);
        ctx.quadraticCurveTo(bx - width * 0.45 + lean * 0.3, by - h * 0.58, bx + lean, by - h);
        ctx.quadraticCurveTo(bx + width * 0.7 + lean * 0.35, by - h * 0.52, bx + width, by);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = tipCol;
        ctx.beginPath();
        ctx.moveTo(bx - width * 0.45, by - h * 0.34);
        ctx.quadraticCurveTo(bx + lean * 0.4, by - h * 0.72, bx + lean, by - h);
        ctx.quadraticCurveTo(bx + width * 0.45 + lean * 0.35, by - h * 0.58, bx + width * 0.35, by - h * 0.3);
        ctx.closePath();
        ctx.fill();
      };

      const computeBushSway = (gx: number, gy: number, isDark: boolean) => {
        const wind = Math.sin(timeSec * (isDark ? 3.2 : 2.7) + gx * 0.72 + gy * 0.48) * 2.5;
        const rustleRem = s.grassRustles.get(`${gx},${gy}`) ?? 0;
        const rustleWave = rustleRem > 0 ? Math.sin(rustleRem * 30) * (rustleRem / 0.52) * 5.2 : 0;
        const playerNear = !s.moving
          ? s.gridX === gx && s.gridY === gy
          : Math.hypot(s.renderX - gx, s.renderY - gy) < 0.72;
        const followerNear =
          Boolean(cb.leadPokemon) &&
          s.mountMode === 'walk' &&
          Math.hypot(s.followerX - gx, s.followerY - gy) < 0.68;
        const partingSpread = playerNear ? 4.4 : followerNear ? 3.0 : rustleRem > 0 ? (rustleRem / 0.52) * 2.8 : 0;
        return { wind, rustleWave, partingSpread };
      };

      // 1C. Animated Water Caustics/Waves, Back-Layer Bush Foliage, Interactive Tiles & Indoor Props
      for (let y = startRow; y <= endRow; y++) {
        for (let x = startCol; x <= endCol; x++) {
          const tile = getSafeTile(z, x, y);
          const px = x * TILE_SIZE;
          const py = y * TILE_SIZE;

          if (tile === 'waterfall') {
            // Cachoeira HM07 (PokeEeveeWaterClean adaptado): fluxo vertical
            // contínuo entre tiles, recortado na célula, lábio no topo e
            // espuma na base — temas route/cave.
            const wc = z.isInterior
              ? { deep: '#145982', mid: '#1f7aa8', streak: 'rgba(175,228,255,0.34)', hi: 'rgba(220,248,255,0.5)', lip: 'rgba(8,45,72,0.55)', lipTop: '#bfe5fa', foam: '#bfe4f7', foamB: '#eefaff' }
              : { deep: '#1b85c2', mid: '#2ea6df', streak: 'rgba(214,246,255,0.42)', hi: 'rgba(255,255,255,0.62)', lip: 'rgba(13,74,115,0.45)', lipTop: '#e6f8ff', foam: '#dff5ff', foamB: '#ffffff' };
            ctx.save();
            ctx.beginPath();
            ctx.rect(px, py, TILE_SIZE, TILE_SIZE);
            ctx.clip();
            const wgrad = ctx.createLinearGradient(0, py, 0, py + TILE_SIZE);
            wgrad.addColorStop(0, wc.mid);
            wgrad.addColorStop(0.65, wc.deep);
            wgrad.addColorStop(1, wc.mid);
            ctx.fillStyle = wgrad;
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            const wcols = 3;
            const wcolW = TILE_SIZE / wcols;
            ctx.lineCap = 'round';
            for (let i = 0; i < wcols; i++) {
              const wcx = Math.round(px + (i + 0.5) * wcolW);
              const sway = Math.round(Math.sin(timeSec * 2.2 + (x * 3 + i) * 1.7) * 1.2);
              const stripeW = Math.max(2, Math.round(wcolW * 0.28));
              ctx.fillStyle = wc.streak;
              ctx.fillRect(wcx + sway - Math.floor(stripeW / 2), py, stripeW, TILE_SIZE);
              const segPeriod = 48;
              const segLen = 10;
              const phase = (((timeSec * 95 + i * 17) % segPeriod) + segPeriod) % segPeriod;
              let sy = py - ((((py - phase) % segPeriod) + segPeriod) % segPeriod);
              ctx.strokeStyle = wc.hi;
              ctx.lineWidth = 2;
              ctx.beginPath();
              for (; sy < py + TILE_SIZE + segLen; sy += segPeriod) {
                ctx.moveTo(wcx + sway, sy);
                ctx.lineTo(wcx + sway, sy + segLen);
              }
              ctx.stroke();
            }
            if (getSafeTile(z, x, y - 1) !== 'waterfall') {
              ctx.fillStyle = wc.lip;
              ctx.fillRect(px, py, TILE_SIZE, 5);
              ctx.fillStyle = wc.lipTop;
              ctx.fillRect(px, py, TILE_SIZE, 2);
            }
            if (getSafeTile(z, x, y + 1) !== 'waterfall') {
              ctx.fillStyle = wc.foam;
              ctx.fillRect(px, py + TILE_SIZE - 9, TILE_SIZE, 9);
              ctx.fillStyle = wc.foamB;
              for (let j = 0; j < 4; j++) {
                const bounce = Math.abs(Math.sin(timeSec * 5.2 + j * 1.3 + x));
                ctx.beginPath();
                ctx.arc(px + 6 + j * 11, py + TILE_SIZE - 3 - bounce * 3.5, 3 + bounce * 1.5, 0, Math.PI * 2);
                ctx.fill();
              }
            }
            ctx.restore();
          } else if (tile === 'water' || tile === 'deep_water') {
            const isDeep = tile === 'deep_water';
            const interiorTheme = z.isInterior ? resolveGymTheme(z) : null;
            if (interiorTheme === 'fire') {
              const lavaPulse = 0.65 + 0.35 * Math.sin(timeSec * 3.1 + x * 1.1 + y * 0.9);
              ctx.fillStyle = `rgba(251, 146, 60, ${0.42 * lavaPulse})`;
              ctx.beginPath();
              ctx.ellipse(px + 22, py + 22, 14, 7, 0.2, 0, Math.PI * 2);
              ctx.fill();
              if (Math.sin(timeSec * 4.5 + x * 2.7 + y) > 0.55) {
                ctx.fillStyle = '#fef08a';
                ctx.beginPath();
                ctx.arc(px + 16 + Math.sin(timeSec + x) * 6, py + 18, 2.5, 0, Math.PI * 2);
                ctx.fill();
              }
            } else if (interiorTheme === 'psychic') {
              const starPulse = 0.55 + 0.45 * Math.sin(timeSec * 3.4 + x * 2 + y * 1.3);
              ctx.fillStyle = `rgba(240, 171, 252, ${starPulse})`;
              ctx.beginPath();
              ctx.arc(px + 12 + (x % 3) * 7, py + 14 + (y % 2) * 11, 2, 0, Math.PI * 2);
              ctx.arc(px + 30 - (y % 3) * 5, py + 28 - (x % 2) * 7, 1.5, 0, Math.PI * 2);
              ctx.fill();
            } else {
              // Água limpa (PokeEeveeWaterClean): só ondinhas discretas
              // recortadas dentro do tile — sem faixa, espuma ou borda extra.
              const wTheme = z.isInterior ? 'cave' : 'route';
              const wWave = wTheme === 'cave' ? 'rgba(185, 232, 255, 0.34)' : 'rgba(225, 248, 255, 0.42)';
              const wHighlight = wTheme === 'cave' ? 'rgba(215, 245, 255, 0.22)' : 'rgba(255, 255, 255, 0.28)';
              ctx.save();
              ctx.beginPath();
              ctx.rect(px, py, TILE_SIZE, TILE_SIZE);
              ctx.clip();
              const seed = y * 13 + x * 7;
              const offsetX = Math.round(Math.sin(timeSec * 1.5 + seed) * 3);
              const offsetY = Math.round(Math.cos(timeSec * 1.2 + seed) * 1.5);
              const wcx = px + TILE_SIZE / 2 + (tileHash(x, y, 2201) - 0.5) * 10 + offsetX;
              const wcy = py + TILE_SIZE / 2 + (tileHash(x, y, 2202) - 0.5) * 12 + offsetY;
              ctx.lineCap = 'round';
              ctx.lineWidth = 2;
              ctx.strokeStyle = wWave;
              ctx.beginPath();
              ctx.moveTo(wcx - 7, wcy);
              ctx.quadraticCurveTo(wcx, wcy - 2, wcx + 7, wcy);
              ctx.stroke();
              ctx.strokeStyle = wHighlight;
              ctx.beginPath();
              ctx.moveTo(wcx - 4, wcy - 4);
              ctx.lineTo(wcx + 4, wcy - 4);
              ctx.stroke();
              ctx.restore();

              // (sem espuma/faixa/borda — versão limpa)

              // (sem ondulações extras/brilho — versão limpa)
            }
          } else if (tile === 'tall_grass') {
            const { wind, rustleWave, partingSpread } = computeBushSway(x, y, false);
            // Soft recessed interior bush shadow
            ctx.fillStyle = 'rgba(20, 83, 45, 0.28)';
            ctx.beginPath();
            ctx.ellipse(px + 22, py + 26, 17, 10, 0, 0, Math.PI * 2);
            ctx.fill();

            // Back-row overlapping lush blades (drawn behind characters)
            const backBlades = [
              { ox: 7, oy: 25, h: 15, w: 3.1, dir: -1, base: '#15803d', tip: '#4ade80' },
              { ox: 15, oy: 22, h: 17, w: 3.3, dir: -0.6, base: '#166534', tip: '#86efac' },
              { ox: 22, oy: 24, h: 16, w: 3.4, dir: 0, base: '#15803d', tip: '#4ade80' },
              { ox: 29, oy: 22, h: 17, w: 3.2, dir: 0.6, base: '#16a34a', tip: '#86efac' },
              { ox: 36, oy: 25, h: 14, w: 3.0, dir: 1, base: '#15803d', tip: '#4ade80' },
            ];
            for (const b of backBlades) {
              const lean = wind + b.dir * (partingSpread + 2.2) + rustleWave * (b.dir || 0.6);
              drawBushBlade(px + b.ox, py + b.oy, b.h, b.w, lean, b.base, b.tip);
            }
          } else if (tile === 'dark_grass') {
            const { wind, rustleWave, partingSpread } = computeBushSway(x, y, true);
            ctx.fillStyle = 'rgba(2, 44, 34, 0.36)';
            ctx.beginPath();
            ctx.ellipse(px + 22, py + 26, 17.5, 10.5, 0, 0, Math.PI * 2);
            ctx.fill();

            const backBlades = [
              { ox: 7, oy: 26, h: 17, w: 3.2, dir: -1, base: '#065f46', tip: '#34d399' },
              { ox: 15, oy: 22, h: 19, w: 3.5, dir: -0.6, base: '#047857', tip: '#6ee7b7' },
              { ox: 22, oy: 24, h: 18, w: 3.5, dir: 0, base: '#065f46', tip: '#10b981' },
              { ox: 29, oy: 22, h: 19, w: 3.4, dir: 0.6, base: '#047857', tip: '#6ee7b7' },
              { ox: 36, oy: 26, h: 16, w: 3.2, dir: 1, base: '#065f46', tip: '#34d399' },
            ];
            for (const b of backBlades) {
              const lean = wind + b.dir * (partingSpread + 2.5) + rustleWave * (b.dir || 0.6);
              drawBushBlade(px + b.ox, py + b.oy, b.h, b.w, lean, b.base, b.tip);
            }

            if (Math.sin(timeSec * 4 + x * 3 + y) > 0.62) {
              ctx.fillStyle = '#fde047';
              ctx.beginPath();
              ctx.arc(px + 22 + Math.sin(timeSec * 2 + x) * 5, py + 11, 2, 0, Math.PI * 2);
              ctx.fill();
            }
            if (zoneOutbreak?.tileSpots.some((sp) => sp.x === x && sp.y === y)) {
              const pulse = 0.55 + 0.45 * Math.sin(timeSec * 4.5 + x);
              ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.ellipse(px + 22, py + 25, 15 + pulse * 2, 11 + pulse * 1.5, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.fillStyle = `rgba(253, 224, 71, ${0.22 * pulse})`;
              ctx.fill();
            }
          } else if (tile === 'flowers') {
            const cols = ['#fb7185', '#facc15', '#ffffff'];
            const fSway = Math.sin(timeSec * 2.4 + x + y) * 1.1;
            for (let i = 0; i < 4; i++) {
              const jx = (tileHash(x, y, i * 17 + 1) - 0.5) * 6;
              const jy = (tileHash(x, y, i * 29 + 2) - 0.5) * 5;
              const fx = px + 11 + (i % 2) * 20 + jx + fSway;
              const fy = py + 13 + Math.floor(i / 2) * 18 + jy;
              ctx.fillStyle = '#15803d';
              ctx.fillRect(fx - 1, fy + 2, 2.5, 6);
              ctx.fillStyle = cols[(x + y + i) % 3];
              ctx.beginPath();
              ctx.arc(fx - 3, fy, 2.3, 0, Math.PI * 2);
              ctx.arc(fx + 3, fy, 2.3, 0, Math.PI * 2);
              ctx.arc(fx, fy - 3, 2.3, 0, Math.PI * 2);
              ctx.arc(fx, fy + 3, 2.3, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#fef08a';
              ctx.beginPath();
              ctx.arc(fx, fy, 2, 0, Math.PI * 2);
              ctx.fill();
            }
            if ((x + y) % 2 === 0) {
              const bfx = px + 22 + Math.cos(timeSec * 2.2 + x) * 9;
              const bfy = py + 16 + Math.sin(timeSec * 3.1 + y) * 6;
              const wing = 2.5 + Math.abs(Math.sin(timeSec * 14 + x)) * 2.2;
              ctx.fillStyle = (x + y) % 4 === 0 ? '#fde047' : '#f472b6';
              ctx.beginPath();
              ctx.ellipse(bfx - 2, bfy, wing, 2, -0.3, 0, Math.PI * 2);
              ctx.ellipse(bfx + 2, bfy, wing, 2, 0.3, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (tile === 'ore') {
            const key = `${z.id}:${x},${y}`;
            const nowMs = Date.now();
            const expiresAt = cb.oreCooldowns[key] || 0;
            const onCooldown = expiresAt > nowMs || cb.minedNodes.includes(key);
            if (onCooldown) {
              // Depleted rocky base with circular 1-minute regeneration progress ring
              const remaining = Math.max(0, expiresAt - nowMs);
              const progress = Math.max(0.05, Math.min(1, 1 - remaining / ORE_RESPAWN_MS));
              ctx.fillStyle = '#334155';
              ctx.beginPath();
              ctx.ellipse(px + 22, py + 26, 13, 8, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#1e293b';
              ctx.lineWidth = 1.5;
              ctx.stroke();
              ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.arc(px + 22, py + 22, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
              ctx.stroke();
            } else {
              const specialKind = cb.specialOreNodes[key] || null;
              const isSpecial = specialKind !== null;
              const isDiamond = specialKind === 'diamond';
              const tier = getOreTierForNode(z.id, x, y, cb.miningLevel, specialKind);
              const isMiningTarget = s.mining && s.mining.targetX === x && s.mining.targetY === y;
              let shakeX = 0;
              let shakeY = 0;
              if (isMiningTarget && s.mining && (s.mining.phase === 'strike1' || s.mining.phase === 'strike2') && s.mining.elapsed >= 0.09 && s.mining.elapsed < 0.24) {
                shakeX = Math.sin(s.mining.elapsed * 95) * 2.4;
                shakeY = Math.cos(s.mining.elapsed * 75) * 1.4;
              }
              const pulse = 0.78 + 0.22 * Math.sin(timeSec * (isSpecial ? 7 : 4.5) + x + y);

              if (isDiamond) {
                // Gleaming Diamond Ore Aura
                ctx.fillStyle = `rgba(34, 211, 238, ${0.35 * pulse})`;
                ctx.beginPath();
                ctx.arc(px + 22 + shakeX, py + 21 + shakeY, 17 + pulse * 3, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = `rgba(207, 250, 254, ${0.88 * pulse})`;
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.arc(px + 22 + shakeX, py + 21 + shakeY, 15, 0, Math.PI * 2);
                ctx.stroke();
              } else if (specialKind === 'golden') {
                // Gleaming Golden Ore Aura
                ctx.fillStyle = `rgba(250, 204, 21, ${0.32 * pulse})`;
                ctx.beginPath();
                ctx.arc(px + 22 + shakeX, py + 21 + shakeY, 17 + pulse * 3, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = `rgba(254, 240, 138, ${0.8 * pulse})`;
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.arc(px + 22 + shakeX, py + 21 + shakeY, 15, 0, Math.PI * 2);
                ctx.stroke();
              } else {
                ctx.fillStyle = tier.glowColor;
                ctx.beginPath();
                ctx.ellipse(px + 22 + shakeX, py + 25 + shakeY, 13, 8, 0, 0, Math.PI * 2);
                ctx.fill();
              }

              // Faceted Ore Crystal Boulíder
              ctx.fillStyle = tier.baseColor;
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(px + 22 + shakeX, py + 7 + shakeY);
              ctx.lineTo(px + 34 + shakeX, py + 19 + shakeY);
              ctx.lineTo(px + 29 + shakeX, py + 33 + shakeY);
              ctx.lineTo(px + 15 + shakeX, py + 33 + shakeY);
              ctx.lineTo(px + 10 + shakeX, py + 19 + shakeY);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();

              ctx.fillStyle = tier.facetColor;
              ctx.beginPath();
              ctx.moveTo(px + 22 + shakeX, py + 8 + shakeY);
              ctx.lineTo(px + 32 + shakeX, py + 19 + shakeY);
              ctx.lineTo(px + 22 + shakeX, py + 27 + shakeY);
              ctx.lineTo(px + 12 + shakeX, py + 19 + shakeY);
              ctx.closePath();
              ctx.fill();

              ctx.fillStyle = tier.highlightColor;
              ctx.beginPath();
              ctx.arc(px + 20 + shakeX, py + 16 + shakeY, isSpecial ? 3.5 : 2.5, 0, Math.PI * 2);
              ctx.fill();

              if (isSpecial) {
                const sparkAng = timeSec * 2.5 + x;
                ctx.fillStyle = isDiamond ? '#ecfeff' : '#fef9c3';
                ctx.beginPath();
                ctx.arc(px + 22 + Math.cos(sparkAng) * 14, py + 20 + Math.sin(sparkAng) * 11, 2.2, 0, Math.PI * 2);
                ctx.arc(px + 22 - Math.cos(sparkAng) * 13, py + 20 - Math.sin(sparkAng) * 10, 1.8, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          } else if (tile === 'heal_pad') {
            const glow = 0.75 + 0.25 * Math.sin(timeSec * 3.5);
            if (z.id.includes('_center')) {
              ctx.fillStyle = `rgba(244, 63, 94, ${glow * 0.3})`;
              ctx.beginPath();
              ctx.arc(px + 22, py + 22, 20, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#fecdd3';
              ctx.beginPath();
              ctx.roundRect(px + 4, py + 5, TILE_SIZE - 8, TILE_SIZE - 10, 9);
              ctx.fill();
              ctx.strokeStyle = '#e11d48';
              ctx.lineWidth = 2;
              ctx.stroke();
              for (let row = 0; row < 2; row++) {
                for (let col = 0; col < 3; col++) {
                  const bx = px + 11 + col * 11;
                  const by = py + 15 + row * 12;
                  ctx.fillStyle = '#ffffff';
                  ctx.beginPath();
                  ctx.arc(bx, by, 3.6, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.fillStyle = glow > 0.85 ? '#fb7185' : '#ef4444';
                  ctx.beginPath();
                  ctx.arc(bx, by, 3.6, Math.PI, Math.PI * 2);
                  ctx.fill();
                }
              }
            } else {
              ctx.fillStyle = `rgba(251, 113, 133, ${glow * 0.28})`;
              ctx.beginPath();
              ctx.arc(px + 22, py + 22, 18, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#ffe4e6';
              ctx.beginPath();
              ctx.roundRect(px + 6, py + 6, TILE_SIZE - 12, TILE_SIZE - 12, 8);
              ctx.fill();
              ctx.fillStyle = '#e11d48';
              ctx.beginPath();
              ctx.roundRect(px + 18, py + 10, 8, 24, 2);
              ctx.roundRect(px + 10, py + 18, 24, 8, 2);
              ctx.fill();
            }
          } else if (tile === 'portal') {
            const portalObj = z.portals.find((p) => p.x === x && p.y === y);
            const locked =
              (portalObj?.requiredBadges !== undefined && cb.badges.length < portalObj.requiredBadges) ||
              (!!portalObj?.requiresItemId && !(cb.ownedItemIds || []).includes(portalObj.requiresItemId));
            const targetZone = portalObj ? WORLD_ZONES[portalObj.targetZoneId] : undefined;
            const isCaveEntrance = !!targetZone?.isInterior && !z.isInterior;
            if (isCaveEntrance) {
              // Boca de caverna: monte de rochas com arco escuro (não é só um brilho)
              ctx.fillStyle = '#44403c';
              ctx.beginPath();
              ctx.roundRect(px - 3, py - 7, TILE_SIZE + 6, TILE_SIZE + 5, [20, 20, 5, 5]);
              ctx.fill();
              ctx.fillStyle = '#57534e';
              ctx.beginPath();
              ctx.roundRect(px + 1, py - 3, TILE_SIZE - 2, TILE_SIZE - 2, [16, 16, 4, 4]);
              ctx.fill();
              ctx.strokeStyle = '#292524';
              ctx.lineWidth = 2;
              ctx.stroke();
              // Destaques de rocha + rachaduras
              ctx.fillStyle = '#78716c';
              ctx.beginPath();
              ctx.arc(px + 9, py + 6, 6, 0, Math.PI * 2);
              ctx.arc(px + TILE_SIZE - 8, py + 9, 5, 0, Math.PI * 2);
              ctx.arc(px + TILE_SIZE - 12, py + 3, 4, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = 'rgba(41,37,36,0.6)';
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.moveTo(px + 5, py + 12);
              ctx.lineTo(px + 11, py + 20);
              ctx.moveTo(px + TILE_SIZE - 6, py + 14);
              ctx.lineTo(px + TILE_SIZE - 11, py + 22);
              ctx.stroke();
              // Abertura em arco (trevas lá dentro) — cor sólida (antes era
              // um gradiente novo por tile por frame)
              ctx.fillStyle = '#141110';
              ctx.beginPath();
              ctx.roundRect(px + 11, py + 10, TILE_SIZE - 22, TILE_SIZE - 8, [12, 12, 2, 2]);
              ctx.fill();
              ctx.strokeStyle = '#292524';
              ctx.lineWidth = 1.6;
              ctx.stroke();
              // Cristais minerais na boca
              ctx.fillStyle = '#67e8f9';
              ctx.beginPath();
              ctx.moveTo(px + 6, py + 34);
              ctx.lineTo(px + 10, py + 24);
              ctx.lineTo(px + 13, py + 34);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = '#a5f3fc';
              ctx.beginPath();
              ctx.moveTo(px + TILE_SIZE - 12, py + 36);
              ctx.lineTo(px + TILE_SIZE - 8, py + 28);
              ctx.lineTo(px + TILE_SIZE - 5, py + 36);
              ctx.closePath();
              ctx.fill();
              if (locked) {
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 13px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('🔒', px + 22, py + 2);
              }
            } else {
              ctx.fillStyle = locked ? 'rgba(239, 68, 68, 0.38)' : 'rgba(56, 189, 248, 0.45)';
              ctx.beginPath();
              ctx.arc(px + 22, py + 22, 15 + Math.sin(timeSec * 4) * 2, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#ffffff';
              ctx.font = 'bold 14px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(locked ? '🔒' : '✦', px + 22, py + 27);
            }
          } else if (tile === 'badge_gate') {
            ctx.fillStyle = '#334155';
            ctx.beginPath();
            ctx.roundRect(px + 2, py + 4, TILE_SIZE - 4, TILE_SIZE - 8, 6);
            ctx.fill();
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(px + 4, py + 17, TILE_SIZE - 8, 10);
          } else if (tile === 'interior_wall') {
            const isCenter = z.id.includes('_center');
            const isMart = (z.id.includes('_mart') || z.id.includes('_dept_'));
            const isLab =
              z.id.includes('_lab') ||
              z.id.includes('tower') ||
              z.id.includes('silph') ||
              z.id.includes('museum') ||
              z.id.includes('power_plant') ||
              Boolean(z.subtitle?.startsWith('Pesquisa & Pokédex'));
            const isCasino = z.id.includes('_casino');
            const gymTheme: GymThemeId | null =
              z.gymTheme ||
              (z.id.includes('_gym') || z.id.includes('_league') || z.id.includes('tournament')
                ? resolveGymTheme(z)
                : null);
            const isHouse =
              !isCenter &&
              !isMart &&
              !isLab &&
              !isCasino &&
              !gymTheme &&
              (z.id.includes('_house') || z.palette.grass === '#fef3c7');

            const gymWallColors: Record<GymThemeId, [string, string, string]> = {
              rock: ['#78350f', '#a8a29e', '#fbbf24'],
              water: ['#0369a1', '#38bdf8', '#e0f2fe'],
              electric: ['#1e293b', '#475569', '#fde047'],
              grass: ['#14532d', '#4ade80', '#f472b6'],
              poison: ['#2e1065', '#6b21a8', '#c084fc'],
              psychic: ['#1e1b4b', '#6d28d9', '#f0abfc'],
              fire: ['#450a0a', '#991b1b', '#fb923c'],
              ground: ['#18181b', '#3f3f46', '#f59e0b'],
              ghost: ['#0f0720', '#4c1d95', '#a78bfa'],
              dragon: ['#450a0a', '#9f1239', '#fda4af'],
              steel: ['#334155', '#64748b', '#f8fafc'],
              ice: ['#0c4a6e', '#38bdf8', '#e0f2fe'],
              bug: ['#365314', '#65a30d', '#bef264'],
              flying: ['#0369a1', '#0ea5e9', '#e0f2fe'],
              normal: ['#78350f', '#d97706', '#fef9c3'],
              fighting: ['#7c2d12', '#c2410c', '#fdba74'],
              dark: ['#1c1917', '#44403c', '#a8a29e'],
              fairy: ['#9d174d', '#ec4899', '#fbcfe8'],
              tournament: ['#7f1d1d', '#dc2626', '#fde047'],
              league: ['#312e81', '#b91c1c', '#fde047'],
            };

            if (gymTheme) {
              const [topCol, midCol, emblemCol] = gymWallColors[gymTheme];
              ctx.fillStyle = topCol;
              ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
              ctx.fillStyle = midCol;
              ctx.fillRect(px, py + 6, TILE_SIZE, TILE_SIZE - 14);
              ctx.fillStyle = '#090d16';
              ctx.fillRect(px, py + TILE_SIZE - 6, TILE_SIZE, 6);
              if (y === 1 && x > 0 && x < z.width - 1) {
                if (x % 4 === 2) {
                  // Grand Elemental Banner on Gym Wall
                  ctx.fillStyle = topCol;
                  ctx.fillRect(px + 9, py + 7, TILE_SIZE - 18, 25);
                  ctx.strokeStyle = emblemCol;
                  ctx.lineWidth = 1.6;
                  ctx.strokeRect(px + 9, py + 7, TILE_SIZE - 18, 25);
                  ctx.fillStyle = emblemCol;
                  ctx.beginPath();
                  ctx.arc(px + 22, py + 19, 5, 0, Math.PI * 2);
                  ctx.fill();
                } else if (x % 4 === 0) {
                  // Sconce / Stained Window
                  ctx.fillStyle = emblemCol;
                  ctx.beginPath();
                  ctx.roundRect(px + 14, py + 10, 16, 18, [8, 8, 2, 2]);
                  ctx.fill();
                }
              }
            } else {
              ctx.fillStyle = isHouse ? '#78350f' : isCenter ? '#be123c' : isMart ? '#1d4ed8' : isCasino ? '#2e1065' : '#1e293b';
              ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
              ctx.fillStyle = isHouse ? '#b45309' : isCenter ? '#fda4af' : isMart ? '#93c5fd' : isLab ? '#e2e8f0' : isCasino ? '#581c87' : '#334155';
              ctx.fillRect(px, py + 6, TILE_SIZE, TILE_SIZE - 14);
              ctx.fillStyle = isHouse ? '#451a03' : '#0f172a';
              ctx.fillRect(px, py + TILE_SIZE - 6, TILE_SIZE, 6);
              if (y === 1) {
                if (x % 4 === 2) {
                  ctx.fillStyle = isCasino ? '#facc15' : '#bae6fd';
                  ctx.fillRect(px + 8, py + 8, TILE_SIZE - 16, 20);
                  ctx.strokeStyle = isHouse ? '#451a03' : '#475569';
                  ctx.lineWidth = 1.6;
                  ctx.strokeRect(px + 8, py + 8, TILE_SIZE - 16, 20);
                  if (!isCasino) {
                    ctx.beginPath();
                    ctx.moveTo(px + 22, py + 8);
                    ctx.lineTo(px + 22, py + 28);
                    ctx.stroke();
                  }
                } else if (x % 4 === 0 && x > 0 && x < z.width - 1) {
                  if (isMart) {
                    ctx.fillStyle = '#1e3a8a';
                    ctx.fillRect(px + 6, py + 10, TILE_SIZE - 12, 18);
                    ctx.fillStyle = '#ef4444';
                    ctx.fillRect(px + 9, py + 12, 6, 6);
                    ctx.fillStyle = '#facc15';
                    ctx.fillRect(px + 18, py + 12, 6, 6);
                    ctx.fillStyle = '#38bdf8';
                    ctx.fillRect(px + 27, py + 12, 6, 6);
                  } else if (isHouse || isLab) {
                    ctx.fillStyle = '#451a03';
                    ctx.fillRect(px + 7, py + 9, TILE_SIZE - 14, 20);
                    ctx.fillStyle = '#ef4444';
                    ctx.fillRect(px + 10, py + 12, 5, 13);
                    ctx.fillStyle = '#22c55e';
                    ctx.fillRect(px + 17, py + 12, 5, 13);
                    ctx.fillStyle = '#38bdf8';
                    ctx.fillRect(px + 24, py + 12, 6, 13);
                  } else if (isCenter) {
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath();
                    ctx.roundRect(px + 12, py + 10, 20, 18, 4);
                    ctx.fill();
                    ctx.fillStyle = '#e11d48';
                    ctx.fillRect(px + 20, py + 13, 4, 12);
                    ctx.fillRect(px + 16, py + 17, 12, 4);
                  }
                }
              }
            }
          } else if (tile === 'counter') {
            const isCenter = z.id.includes('_center');
            const isMart = (z.id.includes('_mart') || z.id.includes('_dept_'));
            ctx.fillStyle = isCenter ? '#be123c' : isMart ? '#1e40af' : '#78350f';
            ctx.beginPath();
            ctx.roundRect(px + 1, py + 8, TILE_SIZE - 2, TILE_SIZE - 12, 4);
            ctx.fill();
            ctx.fillStyle = isCenter ? '#fda4af' : isMart ? '#60a5fa' : '#d97706';
            ctx.fillRect(px + 2, py + 8, TILE_SIZE - 4, 10);
            if (isCenter || isMart) {
              ctx.fillStyle = '#0f172a';
              ctx.fillRect(px + 15, py + 10, 14, 7);
              ctx.fillStyle = '#38bdf8';
              ctx.fillRect(px + 17, py + 11, 10, 5);
            }
          } else if (tile === 'table') {
            const isMart = (z.id.includes('_mart') || z.id.includes('_dept_'));
            const isCenter = z.id.includes('_center');
            const isLab =
              z.id.includes('_lab') ||
              z.id.includes('tower') ||
              z.id.includes('silph') ||
              z.id.includes('museum') ||
              z.id.includes('power_plant') ||
              Boolean(z.subtitle?.startsWith('Pesquisa & Pokédex'));
            const isCasino = z.id.includes('_casino');
            const gymTheme: GymThemeId | null =
              z.gymTheme ||
              (z.id.includes('_gym') || z.id.includes('_league') || z.id.includes('tournament')
                ? resolveGymTheme(z)
                : null);
            const isHouse =
              !isCenter &&
              !isMart &&
              !isLab &&
              !isCasino &&
              !gymTheme &&
              (z.id.includes('_house') || z.palette.grass === '#fef3c7');
            if (isMart) {
              ctx.fillStyle = '#1e3a8a';
              ctx.beginPath();
              ctx.roundRect(px + 4, py + 5, TILE_SIZE - 8, TILE_SIZE - 8, 5);
              ctx.fill();
              ctx.fillStyle = '#eff6ff';
              ctx.fillRect(px + 6, py + 9, TILE_SIZE - 12, 10);
              ctx.fillRect(px + 6, py + 23, TILE_SIZE - 12, 10);
              ctx.fillStyle = '#ef4444';
              ctx.beginPath();
              ctx.arc(px + 12, py + 14, 3.2, 0, Math.PI * 2);
              ctx.arc(px + 22, py + 14, 3.2, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#3b82f6';
              ctx.beginPath();
              ctx.arc(px + 32, py + 14, 3.2, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#a855f7';
              ctx.fillRect(px + 10, py + 25, 6, 7);
              ctx.fillStyle = '#10b981';
              ctx.fillRect(px + 19, py + 25, 6, 7);
              ctx.fillStyle = '#facc15';
              ctx.fillRect(px + 28, py + 25, 6, 7);
            } else if (isHouse || isCenter) {
              ctx.fillStyle = isHouse ? '#78350f' : '#9f1239';
              ctx.beginPath();
              ctx.roundRect(px + 5, py + 7, TILE_SIZE - 10, TILE_SIZE - 11, 7);
              ctx.fill();
              ctx.fillStyle = isHouse ? '#d97706' : '#f43f5e';
              ctx.beginPath();
              ctx.roundRect(px + 8, py + 9, TILE_SIZE - 16, TILE_SIZE - 18, 5);
              ctx.fill();
              ctx.strokeStyle = 'rgba(120,72,20,0.55)';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(px + 10, py + 20);
              ctx.lineTo(px + TILE_SIZE - 10, py + 20);
              ctx.moveTo(px + 10, py + 27);
              ctx.lineTo(px + TILE_SIZE - 10, py + 27);
              ctx.stroke();
              ctx.fillStyle = '#92400e';
              ctx.beginPath();
              ctx.arc(px + 22, py + 30, 1.8, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = 'rgba(120,72,20,0.55)';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(px + 10, py + 20);
              ctx.lineTo(px + TILE_SIZE - 10, py + 20);
              ctx.moveTo(px + 10, py + 27);
              ctx.lineTo(px + TILE_SIZE - 10, py + 27);
              ctx.stroke();
              ctx.fillStyle = '#92400e';
              ctx.beginPath();
              ctx.arc(px + 22, py + 30, 1.8, 0, Math.PI * 2);
              ctx.fill();
              if ((x + y) % 2 === 0) {
                ctx.fillStyle = '#f8fafc';
                ctx.beginPath();
                ctx.arc(px + 22, py + 20, 4, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#92400e';
                ctx.beginPath();
                ctx.arc(px + 22, py + 20, 2.2, 0, Math.PI * 2);
                ctx.fill();
              } else {
                ctx.fillStyle = '#16a34a';
                ctx.beginPath();
                ctx.arc(px + 22, py + 19, 6, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#4ade80';
                ctx.beginPath();
                ctx.arc(px + 20, py + 17, 3, 0, Math.PI * 2);
                ctx.fill();
              }
            } else if (isLab) {
              ctx.fillStyle = '#334155';
              ctx.beginPath();
              ctx.roundRect(px + 4, py + 6, TILE_SIZE - 8, TILE_SIZE - 10, 6);
              ctx.fill();
              ctx.fillStyle = '#e2e8f0';
              ctx.beginPath();
              ctx.roundRect(px + 7, py + 8, TILE_SIZE - 14, TILE_SIZE - 16, 4);
              ctx.fill();
              ctx.fillStyle = '#38bdf8';
              ctx.fillRect(px + 12, py + 14, 6, 10);
              ctx.fillStyle = '#ef4444';
              ctx.beginPath();
              ctx.arc(px + 28, py + 19, 4.5, 0, Math.PI * 2);
              ctx.fill();
            } else if (gymTheme === 'electric') {
              // Crackling Tesla Coil Pylon
              ctx.fillStyle = '#1e293b';
              ctx.beginPath();
              ctx.roundRect(px + 8, py + 10, TILE_SIZE - 16, TILE_SIZE - 14, 6);
              ctx.fill();
              ctx.fillStyle = '#facc15';
              ctx.fillRect(px + 12, py + 16, TILE_SIZE - 24, 5);
              ctx.fillStyle = Math.sin(timeSec * 14 + x) > 0 ? '#fef08a' : '#38bdf8';
              ctx.beginPath();
              ctx.arc(px + 22, py + 11, 7, 0, Math.PI * 2);
              ctx.fill();
            } else if (gymTheme === 'grass') {
              // Lush Conservatory Planter Tree / Blossom Bush
              ctx.fillStyle = '#78350f';
              ctx.beginPath();
              ctx.roundRect(px + 9, py + 22, TILE_SIZE - 18, 15, 4);
              ctx.fill();
              ctx.fillStyle = '#15803d';
              ctx.beginPath();
              ctx.arc(px + 22, py + 16, 12, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = (x + y) % 2 === 0 ? '#f472b6' : '#fde047';
              ctx.beginPath();
              ctx.arc(px + 18, py + 14, 3, 0, Math.PI * 2);
              ctx.arc(px + 26, py + 17, 2.8, 0, Math.PI * 2);
              ctx.fill();
            } else if (gymTheme === 'fire') {
              // Blazing Volcanic Stone Brazier
              ctx.fillStyle = '#292524';
              ctx.beginPath();
              ctx.roundRect(px + 8, py + 18, TILE_SIZE - 16, 20, 5);
              ctx.fill();
              const fl = Math.sin(timeSec * 12 + x) * 2.5;
              ctx.fillStyle = '#ea580c';
              ctx.beginPath();
              ctx.moveTo(px + 13, py + 20);
              ctx.quadraticCurveTo(px + 22 + fl, py + 2, px + 31, py + 20);
              ctx.fill();
              ctx.fillStyle = '#fde047';
              ctx.beginPath();
              ctx.arc(px + 22, py + 16, 4.5, 0, Math.PI * 2);
              ctx.fill();
            } else if (gymTheme === 'psychic') {
              // Levitating Arcane Crystal
              const fl = Math.sin(timeSec * 3.2 + x + y) * 3;
              ctx.fillStyle = 'rgba(0,0,0,0.4)';
              ctx.beginPath();
              ctx.ellipse(px + 22, py + 36, 10, 4, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#e879f9';
              ctx.beginPath();
              ctx.moveTo(px + 22, py + 6 + fl);
              ctx.lineTo(px + 32, py + 20 + fl);
              ctx.lineTo(px + 22, py + 32 + fl);
              ctx.lineTo(px + 12, py + 20 + fl);
              ctx.closePath();
              ctx.fill();
            } else if (gymTheme === 'water') {
              // Marble Pool Fountain Pillar
              ctx.fillStyle = '#0369a1';
              ctx.beginPath();
              ctx.arc(px + 22, py + 22, 14, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#bae6fd';
              ctx.beginPath();
              ctx.arc(px + 22, py + 20, 9, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.arc(px + 22, py + 17 + Math.sin(timeSec * 5 + x) * 1.5, 4, 0, Math.PI * 2);
              ctx.fill();
            } else if (gymTheme === 'poison' || gymTheme === 'ghost') {
              // Ninja Dojo Barrier / Spectral Lantern Pedestal
              ctx.fillStyle = '#2e1065';
              ctx.beginPath();
              ctx.roundRect(px + 7, py + 8, TILE_SIZE - 14, TILE_SIZE - 12, 6);
              ctx.fill();
              ctx.fillStyle = gymTheme === 'poison' ? '#c084fc' : '#a78bfa';
              ctx.beginPath();
              ctx.arc(px + 22, py + 20, 6 + Math.sin(timeSec * 4 + x) * 1.2, 0, Math.PI * 2);
              ctx.fill();
            } else if (gymTheme === 'dragon') {
              // Crimson Dragon Statue Pillar
              ctx.fillStyle = '#881337';
              ctx.beginPath();
              ctx.roundRect(px + 6, py + 6, TILE_SIZE - 12, TILE_SIZE - 10, 6);
              ctx.fill();
              ctx.fillStyle = '#fda4af';
              ctx.beginPath();
              ctx.moveTo(px + 13, py + 13);
              ctx.lineTo(px + 22, py + 29);
              ctx.lineTo(px + 31, py + 13);
              ctx.fill();
            } else if (gymTheme === 'rock' || gymTheme === 'ground') {
              // Golden / Obsidian Fossil Monolith Statue
              ctx.fillStyle = gymTheme === 'rock' ? '#78716c' : '#27272a';
              ctx.beginPath();
              ctx.roundRect(px + 7, py + 6, TILE_SIZE - 14, TILE_SIZE - 10, 5);
              ctx.fill();
              ctx.fillStyle = '#f59e0b';
              ctx.beginPath();
              ctx.arc(px + 22, py + 20, 6, 0, Math.PI * 2);
              ctx.fill();
            } else {
              // Championship / League Golden Poké Ball Pedestal
              ctx.fillStyle = '#334155';
              ctx.beginPath();
              ctx.roundRect(px + 5, py + 6, TILE_SIZE - 10, TILE_SIZE - 10, 6);
              ctx.fill();
              ctx.fillStyle = '#94a3b8';
              ctx.beginPath();
              ctx.roundRect(px + 8, py + 8, TILE_SIZE - 16, TILE_SIZE - 18, 4);
              ctx.fill();
              ctx.fillStyle = '#facc15';
              ctx.beginPath();
              ctx.arc(px + 22, py + 19, 5.5, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (tile === 'slot_machine') {
            ctx.fillStyle = '#1e1b4b';
            ctx.beginPath();
            ctx.roundRect(px + 6, py + 4, TILE_SIZE - 14, TILE_SIZE - 6, 5);
            ctx.fill();
            const blink = Math.sin(timeSec * 5 + x * 1.4 + y) > 0;
            ctx.fillStyle = blink ? '#facc15' : '#f59e0b';
            ctx.fillRect(px + 9, py + 7, TILE_SIZE - 20, 6);
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(px + 9, py + 15, TILE_SIZE - 20, 12);
            ctx.fillStyle = '#dc2626';
            ctx.font = 'bold 9px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('777', px + 21, py + 24);
            ctx.fillStyle = '#64748b';
            ctx.fillRect(px + 10, py + 30, TILE_SIZE - 22, 6);
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(px + TILE_SIZE - 8, py + 24);
            ctx.lineTo(px + TILE_SIZE - 4, py + 15);
            ctx.stroke();
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(px + TILE_SIZE - 4, py + 14, 3, 0, Math.PI * 2);
            ctx.fill();
          } else if (tile === 'pc_desk') {
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.roundRect(px + 5, py + 4, TILE_SIZE - 10, TILE_SIZE - 8, 5);
            ctx.fill();
            const pcPulse = 0.8 + 0.2 * Math.sin(timeSec * 4);
            ctx.fillStyle = `rgba(56, 189, 248, ${pcPulse})`;
            ctx.fillRect(px + 9, py + 8, TILE_SIZE - 18, 17);
            ctx.fillStyle = '#0c4a6e';
            ctx.font = 'bold 9px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('PC', px + 22, py + 20);
            ctx.fillStyle = '#475569';
            ctx.fillRect(px + 11, py + 28, TILE_SIZE - 22, 5);
          } else if (tile === 'rug_exit') {
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.roundRect(px + 3, py + 8, TILE_SIZE - 6, TILE_SIZE - 10, 5);
            ctx.fill();
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = 'bold 10px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('▼', px + 22, py + 28);
          } else if (tile === 'cut_tree') {
            const cleared = (cb.clearedTiles || []).includes(`${z.id}:${x},${y}`);
            if (!cleared) {
              ctx.fillStyle = '#0f5132';
              ctx.beginPath();
              ctx.ellipse(px + 22, py + 26, 15, 13, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#1a7a44';
              ctx.beginPath();
              ctx.ellipse(px + 17, py + 21, 9, 8, 0, 0, Math.PI * 2);
              ctx.ellipse(px + 27, py + 23, 8, 7, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#2ea86a';
              ctx.beginPath();
              ctx.ellipse(px + 22, py + 17, 8, 7, 0, 0, Math.PI * 2);
              ctx.fill();
              if (cb.hmAccess?.cut) {
                ctx.strokeStyle = 'rgba(255,255,255,0.55)';
                ctx.lineWidth = 1.5;
                ctx.stroke();
              }
            }
          } else if (tile === 'smash_rock') {
            const cleared = (cb.clearedTiles || []).includes(`${z.id}:${x},${y}`);
            if (!cleared) {
              ctx.fillStyle = '#6b7280';
              ctx.beginPath();
              ctx.moveTo(px + 8, py + 34);
              ctx.lineTo(px + 12, py + 17);
              ctx.lineTo(px + 21, py + 12);
              ctx.lineTo(px + 32, py + 17);
              ctx.lineTo(px + 36, py + 34);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = '#9ca3af';
              ctx.beginPath();
              ctx.moveTo(px + 14, py + 32);
              ctx.lineTo(px + 17, py + 19);
              ctx.lineTo(px + 24, py + 15);
              ctx.lineTo(px + 27, py + 32);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = 'rgba(17,24,39,0.55)';
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.moveTo(px + 19, py + 16);
              ctx.lineTo(px + 23, py + 24);
              ctx.lineTo(px + 19, py + 33);
              ctx.stroke();
              if (cb.hmAccess?.rockSmash) {
                ctx.strokeStyle = 'rgba(255,255,255,0.55)';
                ctx.lineWidth = 1.5;
                ctx.strokeRect(px + 8, py + 12, 28, 22);
              }
            }
          } else if (tile === 'boulder') {
            const bp = cb.boulderPositions || {};
            const prefix = `${z.id}:`;
            const selfKey = `${prefix}${x},${y}`;
            const selfEntry = bp[selfKey];
            // O tile de origem só fica vazio se a entrada DESTE tile foi movida
            // e nenhuma outra pedra repousa aqui agora.
            const movedAway = Boolean(selfEntry && (selfEntry.x !== x || selfEntry.y !== y));
            let occupiedHere = false;
            for (const k of Object.keys(bp)) {
              if (!k.startsWith(prefix)) continue;
              const v = bp[k];
              if (v && v.x === x && v.y === y) {
                occupiedHere = true;
                break;
              }
            }
            if (!movedAway || occupiedHere) {
              ctx.fillStyle = '#78716c';
              ctx.beginPath();
              ctx.arc(px + 22, py + 24, 15, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#a8a29e';
              ctx.beginPath();
              ctx.arc(px + 18, py + 20, 6, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = 'rgba(41,37,36,0.6)';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(px + 13, py + 30);
              ctx.lineTo(px + 24, py + 27);
              ctx.lineTo(px + 31, py + 33);
              ctx.stroke();
              if (cb.hmAccess?.strength) {
                ctx.strokeStyle = 'rgba(255,255,255,0.5)';
                ctx.lineWidth = 1.5;
                ctx.stroke();
              }
            }
          } else if (tile === 'dark_floor') {
            const lit = cb.hmAccess?.flash;
            ctx.fillStyle = lit ? 'rgba(30, 41, 59, 0.35)' : 'rgba(2, 6, 23, 0.86)';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            if (!lit) {
              ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
              for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.arc(px + 10 + i * 12, py + 14 + ((x + y + i) % 3) * 8, 1.6, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }
      }

      // Marcadores visíveis de escada/saída em interiores (portais internos ficam em tile comum):
      // sem isso, pisar num tile comum teleportava o jogador sem nenhum aviso visual.
      if (z.isInterior) {
        for (const portalObj of z.portals || []) {
          const px = portalObj.x * TILE_SIZE;
          const py = portalObj.y * TILE_SIZE;
          if (portalObj.x < startCol || portalObj.x > endCol || portalObj.y < startRow || portalObj.y > endRow) continue;
          if (getSafeTile(z, portalObj.x, portalObj.y) === 'portal') continue;
          const lbl = portalObj.label || '';
          const isUp = /subir/i.test(lbl);
          const isDown = /descer/i.test(lbl);
          const TS = TILE_SIZE;
          const sideStairs = (isUp || isDown) && (portalObj.x >= z.width - 2 || portalObj.x <= 1);
          if (sideStairs) {
            // Escada de perfil: silhueta recortada em degraus encostada na parede lateral.
            const eastSide = portalObj.x >= z.width - 2;
            const X = (v: number) => (eastSide ? px + v : px + TS - v);
            const Y = (v: number) => py + v;
            ctx.fillStyle = 'rgba(15,23,42,0.35)';
            ctx.beginPath();
            ctx.ellipse(px + TS / 2, py + TS - 4, 16, 4, 0, 0, Math.PI * 2);
            ctx.fill();
            // corpo da escada (polígono em degraus)
            const prof: [number, number][] = [
              [3, 41], [10, 41], [10, 34], [17, 34], [17, 27], [24, 27],
              [24, 20], [31, 20], [31, 13], [38, 13], [38, 6], [41, 6], [41, 41],
            ];
            ctx.fillStyle = '#7a5a34';
            ctx.beginPath();
            prof.forEach(([vx, vy], i) => {
              if (i === 0) ctx.moveTo(X(vx), Y(vy));
              else ctx.lineTo(X(vx), Y(vy));
            });
            ctx.closePath();
            ctx.fill();
            // pisos claros em cada degrau + sombra nos espelhos
            ctx.strokeStyle = '#d3a86a';
            ctx.lineWidth = 2.4;
            for (let i = 0; i < prof.length - 1; i += 2) {
              const [axv, ayv] = prof[i];
              const [bxv, byv] = prof[i + 1];
              if (ayv === byv) {
                ctx.beginPath();
                ctx.moveTo(X(axv), Y(ayv));
                ctx.lineTo(X(bxv), Y(byv));
                ctx.stroke();
              }
            }
            ctx.fillStyle = 'rgba(40,26,12,0.45)';
            for (let i = 1; i < prof.length - 2; i += 2) {
              const [axv, ayv] = prof[i];
              const [bxv, byv] = prof[i + 1];
              if (axv === bxv) ctx.fillRect(Math.min(X(axv), X(bxv)) - 1.2, Math.min(Y(ayv), Y(byv)), 2.4, Math.abs(Y(byv) - Y(ayv)));
            }
            // corrimão diagonal + balaústres
            ctx.strokeStyle = '#4a3421';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(X(6), Y(34));
            ctx.lineTo(X(38), Y(7));
            ctx.stroke();
            ctx.lineWidth = 1.8;
            for (const bxv of [14, 24, 34]) {
              const treadY = bxv <= 17 ? 34 : bxv <= 27 ? 27 : 13;
              // topo ancorado no corrimão diagonal (6,34)→(38,7) — não atravessa a barra
              const railY = 34 - ((bxv - 1 - 6) * 27) / 32;
              ctx.beginPath();
              ctx.moveTo(X(bxv), Y(treadY));
              ctx.lineTo(X(bxv - 1), Y(railY));
              ctx.stroke();
            }
            // abertura escura no topo, junto à parede
            ctx.fillStyle = '#17110b';
            ctx.fillRect(eastSide ? px + TS - 6 : px + 1, py + 3, 5, 14);
            // setinha de direção no degrau baixo
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            const ax2 = X(13);
            const ay2 = isUp ? py + TS - 16 : py + 9;
            ctx.moveTo(ax2, isUp ? ay2 : ay2 + 7);
            ctx.lineTo(ax2 - 5, isUp ? ay2 + 7 : ay2);
            ctx.lineTo(ax2 + 5, isUp ? ay2 + 7 : ay2);
            ctx.closePath();
            ctx.fill();
          } else if (isUp || isDown) {
            // Escada de frente: vão com paredes convergindo, degraus recuando e corrimãos dos dois lados.
            ctx.fillStyle = 'rgba(15,23,42,0.35)';
            ctx.beginPath();
            ctx.ellipse(px + TS / 2, py + TS - 3, 17, 4, 0, 0, Math.PI * 2);
            ctx.fill();
            if (isUp) {
              // paredes laterais do vão (trapézios convergindo pro fundo)
              ctx.fillStyle = '#8a6a44';
              ctx.beginPath();
              ctx.moveTo(px + 3, py + TS); ctx.lineTo(px + 11, py + 7); ctx.lineTo(px + 17, py + 7); ctx.lineTo(px + 14, py + TS); ctx.closePath(); ctx.fill();
              ctx.fillStyle = '#77592f';
              ctx.beginPath();
              ctx.moveTo(px + TS - 3, py + TS); ctx.lineTo(px + TS - 11, py + 7); ctx.lineTo(px + TS - 17, py + 7); ctx.lineTo(px + TS - 14, py + TS); ctx.closePath(); ctx.fill();
              // abertura/patamar escuro no topo
              ctx.fillStyle = '#17110b';
              ctx.fillRect(px + 17, py + 2, TS - 34, 8);
              // degraus recuando e estreitando
              const riserCols = ['#6e4f2b', '#75552e', '#7d5b31', '#856234', '#8d693c'];
              for (let i = 0; i < 5; i++) {
                const t = i / 4;
                const w = TS - 14 - t * 9;
                const x0 = px + (TS - w) / 2 + t * 2;
                const yRiser = py + TS - 7 - i * 7;
                ctx.fillStyle = riserCols[i];
                ctx.fillRect(x0, yRiser, w, 7);
                ctx.fillStyle = '#d3a86a';
                ctx.beginPath();
                ctx.moveTo(x0, yRiser);
                ctx.lineTo(x0 + 3, yRiser - 3);
                ctx.lineTo(x0 + w + 3, yRiser - 3);
                ctx.lineTo(x0 + w, yRiser);
                ctx.closePath(); ctx.fill();
                ctx.fillStyle = 'rgba(255,240,210,0.6)';
                ctx.fillRect(x0 + 3, yRiser - 3, w, 1.3);
                ctx.fillStyle = 'rgba(40,26,12,0.5)';
                ctx.fillRect(x0, yRiser + 5, w, 1.6);
              }
              // corrimãos convergindo + balaústres
              ctx.strokeStyle = '#4a3421';
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.moveTo(px + 7, py + TS - 6); ctx.lineTo(px + 14, py + 10);
              ctx.moveTo(px + TS - 7, py + TS - 6); ctx.lineTo(px + TS - 14, py + 10);
              ctx.stroke();
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(px + 9, py + TS - 16); ctx.lineTo(px + 9, py + TS - 7);
              ctx.moveTo(px + TS - 9, py + TS - 16); ctx.lineTo(px + TS - 9, py + TS - 7);
              ctx.stroke();
              // setinha subindo no degrau de baixo
              ctx.fillStyle = '#fde047';
              ctx.beginPath();
              const axf = px + TS / 2;
              const ayf = py + TS - 12;
              ctx.moveTo(axf, ayf); ctx.lineTo(axf - 5, ayf + 7); ctx.lineTo(axf + 5, ayf + 7); ctx.closePath(); ctx.fill();
            } else {
              // DESCER: paredes convergindo, degraus alargando pra baixo e boca escura no piso
              ctx.fillStyle = '#8a6a44';
              ctx.beginPath();
              ctx.moveTo(px + 11, py + 2); ctx.lineTo(px + 17, py + 9); ctx.lineTo(px + 14, py + TS); ctx.lineTo(px + 3, py + TS); ctx.closePath(); ctx.fill();
              ctx.fillStyle = '#77592f';
              ctx.beginPath();
              ctx.moveTo(px + TS - 11, py + 2); ctx.lineTo(px + TS - 17, py + 9); ctx.lineTo(px + TS - 14, py + TS); ctx.lineTo(px + TS - 3, py + TS); ctx.closePath(); ctx.fill();
              const riserColsD = ['#8d693c', '#856234', '#7d5b31', '#75552e', '#6e4f2b'];
              for (let i = 0; i < 5; i++) {
                const t = i / 4;
                const w = TS - 23 + t * 9;
                const x0 = px + (TS - w) / 2 - t * 2;
                const yRiser = py + 10 + i * 7;
                ctx.fillStyle = riserColsD[i];
                // altura limitada ao tile: último degrau não transborda 1px pra fora (TS=44)
                ctx.fillRect(x0, yRiser, w, Math.min(7, py + TS - yRiser));
                ctx.fillStyle = '#d3a86a';
                ctx.beginPath();
                ctx.moveTo(x0, yRiser);
                ctx.lineTo(x0 + 3, yRiser - 3);
                ctx.lineTo(x0 + w + 3, yRiser - 3);
                ctx.lineTo(x0 + w, yRiser);
                ctx.closePath(); ctx.fill();
                ctx.fillStyle = 'rgba(255,240,210,0.6)';
                ctx.fillRect(x0 + 3, yRiser - 3, w, 1.3);
              }
              ctx.fillStyle = '#17110b';
              ctx.beginPath();
              ctx.roundRect(px + 13, py + TS - 11, TS - 26, 9, 2);
              ctx.fill();
              ctx.strokeStyle = '#4a3421';
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.moveTo(px + 14, py + 6); ctx.lineTo(px + 7, py + TS - 6);
              ctx.moveTo(px + TS - 14, py + 6); ctx.lineTo(px + TS - 7, py + TS - 6);
              ctx.stroke();
              ctx.fillStyle = '#fde047';
              ctx.beginPath();
              const axd = px + TS / 2;
              const ayd = py + TS - 16;
              ctx.moveTo(axd, ayd + 7); ctx.lineTo(axd - 5, ayd); ctx.lineTo(axd + 5, ayd); ctx.closePath(); ctx.fill();
            }
          } else {
            // Saída: porta embutida na parede sul do tile (batentes + verga + vão escuro) + capacho na soleira
            ctx.fillStyle = 'rgba(15,23,42,0.35)';
            ctx.beginPath();
            ctx.ellipse(px + TS / 2, py + TS - 3, 15, 3.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#6b4a2b';
            ctx.fillRect(px + 11, py + 18, 4, TS - 18);
            ctx.fillRect(px + TS - 15, py + 18, 4, TS - 18);
            ctx.fillStyle = '#7d5c36';
            ctx.fillRect(px + 9, py + 13, TS - 18, 5);
            ctx.fillStyle = '#17110b';
            ctx.fillRect(px + 15, py + 18, TS - 30, TS - 18);
            ctx.fillStyle = 'rgba(255,214,140,0.20)';
            ctx.fillRect(px + 17, py + 20, TS - 34, 4);
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(px + TS - 19, py + 29, 2.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#991b1b';
            ctx.beginPath();
            ctx.roundRect(px + 8, py + TS - 8, TS - 16, 6, 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.35)';
            ctx.lineWidth = 1;
            ctx.strokeRect(px + 11, py + TS - 7, TS - 22, 4);
          }
        }
      }

      // Boulders pushed onto non-boulder tiles (Strength)
      {
        const bp = cb.boulderPositions || {};
        const prefix = `${z.id}:`;
        for (const k of Object.keys(bp)) {
          if (!k.startsWith(prefix)) continue;
          const v = bp[k];
          if (!v || typeof v.x !== 'number' || typeof v.y !== 'number') continue;
          if (v.x < startCol || v.x > endCol || v.y < startRow || v.y > endRow) continue;
          if (getSafeTile(z, v.x, v.y) === 'boulder') continue;
          const bpx = v.x * TILE_SIZE;
          const bpy = v.y * TILE_SIZE;
          ctx.fillStyle = '#78716c';
          ctx.beginPath();
          ctx.arc(bpx + 22, bpy + 24, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#a8a29e';
          ctx.beginPath();
          ctx.arc(bpx + 18, bpy + 20, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(41,37,36,0.6)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(bpx + 13, bpy + 30);
          ctx.lineTo(bpx + 24, bpy + 27);
          ctx.lineTo(bpx + 31, bpy + 33);
          ctx.stroke();
        }
      }

      // Um único capacho de boas-vindas por prédio, centralizado na porta
      for (const b of z.buildings) {
        const dy = (b.y + b.h) * TILE_SIZE;
        const matCx = (b.x + b.w / 2) * TILE_SIZE;
        ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
        ctx.beginPath();
        ctx.roundRect(matCx - 14, dy + 2, 28, 12, 4);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('▲', matCx, dy + 11);
      }

      // 2. Collect Y-Sorted Drawables (Trees, Signs, Buildings, NPCs, Follower, Player)
      type Drawable = { sortY: number; draw: () => void };
      const drawables: Drawable[] = [];

      for (let y = startRow; y <= endRow; y++) {
        for (let x = startCol; x <= endCol; x++) {
          const t = getSafeTile(z, x, y);
          if (t === 'tree') {
            drawables.push({
              sortY: (y + 0.9) * TILE_SIZE,
              draw: () => drawTreeTile(ctx, z, x, y, timeSec),
            });
          } else if (t === 'berry_tree') {
            const picked = cb.pickedBerries.includes(`${z.id}:${x},${y}`);
            drawables.push({
              sortY: (y + 0.9) * TILE_SIZE,
              draw: () => drawBerryTreeTile(ctx, x, y, timeSec, picked),
            });
          } else if (t === 'tall_grass' || t === 'dark_grass') {
            const isDark = t === 'dark_grass';
            drawables.push({
              sortY: (y + 0.99) * TILE_SIZE,
              draw: () => {
                const bx0 = x * TILE_SIZE;
                const by0 = y * TILE_SIZE;
                const { wind, rustleWave, partingSpread } = computeBushSway(x, y, isDark);
                const frontBlades = isDark
                  ? [
                      { ox: 6, oy: 40, h: 17, w: 3.3, dir: -1.1, base: '#064e3b', tip: '#10b981' },
                      { ox: 13, oy: 38, h: 19, w: 3.4, dir: -0.7, base: '#065f46', tip: '#34d399' },
                      { ox: 20, oy: 41, h: 18, w: 3.6, dir: -0.25, base: '#047857', tip: '#6ee7b7' },
                      { ox: 27, oy: 39, h: 19, w: 3.5, dir: 0.35, base: '#065f46', tip: '#34d399' },
                      { ox: 34, oy: 40, h: 18, w: 3.3, dir: 0.85, base: '#064e3b', tip: '#10b981' },
                      { ox: 39, oy: 37, h: 15, w: 2.9, dir: 1.15, base: '#047857', tip: '#34d399' },
                    ]
                  : [
                      { ox: 6, oy: 40, h: 16, w: 3.2, dir: -1.1, base: '#15803d', tip: '#4ade80' },
                      { ox: 13, oy: 38, h: 18, w: 3.4, dir: -0.7, base: '#16a34a', tip: '#86efac' },
                      { ox: 20, oy: 41, h: 17, w: 3.5, dir: -0.25, base: '#15803d', tip: '#4ade80' },
                      { ox: 27, oy: 39, h: 18, w: 3.4, dir: 0.35, base: '#16a34a', tip: '#86efac' },
                      { ox: 34, oy: 40, h: 16, w: 3.2, dir: 0.85, base: '#15803d', tip: '#4ade80' },
                      { ox: 39, oy: 37, h: 14, w: 2.8, dir: 1.15, base: '#22c55e', tip: '#bbf7d0' },
                    ];
                for (const b of frontBlades) {
                  const shift = b.dir * partingSpread;
                  const lean = wind + b.dir * (partingSpread * 1.15 + 1.5) + rustleWave * (b.dir || 0.7);
                  drawBushBlade(bx0 + b.ox + shift, by0 + b.oy, b.h, b.w, lean, b.base, b.tip);
                }
              },
            });
          }
        }
      }

      for (const sign of z.signs) {
        drawables.push({
          sortY: (sign.y + 0.9) * TILE_SIZE,
          draw: () => {
            if (!z.isInterior) {
              drawSignpost(ctx, sign);
              return;
            }
            // Interior: plaquinha plana no chão/parede — nada de poste de rua em cima de prateleira.
            const px = sign.x * TILE_SIZE;
            const py = sign.y * TILE_SIZE;
            ctx.fillStyle = 'rgba(15,23,42,0.28)';
            ctx.beginPath();
            ctx.ellipse(px + 22, py + 34, 14, 4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#92400e';
            ctx.beginPath();
            ctx.roundRect(px + 8, py + 10, 28, 18, 3);
            ctx.fill();
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.strokeStyle = '#f8fafc';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(px + 12, py + 16);
            ctx.lineTo(px + 32, py + 16);
            ctx.moveTo(px + 12, py + 21.5);
            ctx.lineTo(px + 28, py + 21.5);
            ctx.stroke();
          },
        });
      }

      for (const b of z.buildings) {
        drawables.push({
          sortY: (b.y + b.h) * TILE_SIZE,
          draw: () => drawBuilding(ctx, b, TILE_SIZE, timeSec),
        });
      }

      let followerFrame: {
        screenGroundX: number;
        screenGroundY: number;
        drawW: number;
        drawH: number;
        centerXFrac: number;
        bottomFrac: number;
        flipX: boolean;
        dirScaleY: number;
        breatheScaleX: number;
        breatheScaleY: number;
        walkTiltDeg: number;
        shiny: boolean;
      } | null = null;

      const fMeta = followerMetaRef.current;
      if (cb.leadPokemon && s.mountMode === 'walk' && fMeta?.loaded && fMeta.metrics) {
        const fx = s.followerX * TILE_SIZE;
        const fy = s.followerY * TILE_SIZE;
        const metrics = fMeta.metrics;
        const airborne = isAirborneSpecies(cb.leadPokemon.speciesId, cb.leadPokemon.types);
        const isAnimatedGif = fMeta.url.endsWith('.gif');

        // Grounded Pokémon stay firmly planted on their shadow when idle and hop smoothly while walking.
        // Airborne Pokémon float above their shadow with subtle wing/hover bobbing.
        const walkHop = s.moving ? Math.abs(Math.sin(s.walkPhase * 1.15)) * 3.4 : 0;
        const hoverOffset = airborne ? 5 + Math.sin(timeSec * 3.4) * 2.2 : 0;
        const breatheScaleY = !s.moving && !airborne && !isAnimatedGif ? 1 + Math.sin(timeSec * 3.4) * 0.025 : 1;
        const breatheScaleX = !s.moving && !airborne && !isAnimatedGif ? 1 / breatheScaleY : 1;

        const flipX = s.followerDir === 'right';
        const dirScaleY = 1;
        const walkTiltDeg = s.moving ? Math.sin(s.walkPhase * 1.15) * (flipX ? -2.6 : 2.6) : 0;

        // Apply strict canonical species sizing relative to the 38px tall trainer on the 44px tile grid
        const targetSpanPx = getOverworldFollowerSizePx(cb.leadPokemon.speciesId);
        const visualMeasure = Math.max(1, metrics.trimHeight, metrics.trimWidth * 0.72);
        let pixelRatio = targetSpanPx / visualMeasure;
        const maxWidthPx = Math.max(22, targetSpanPx * 1.38);
        if (metrics.trimWidth * pixelRatio > maxWidthPx) {
          pixelRatio = maxWidthPx / Math.max(1, metrics.trimWidth);
        }

        const drawW = Math.max(16, metrics.naturalWidth * pixelRatio);
        const drawH = Math.max(16, metrics.naturalHeight * pixelRatio);
        const renderedOpaqueW = Math.max(12, metrics.trimWidth * pixelRatio);
        const groundY = fy + 38;
        const shadowScale = airborne ? 0.8 : Math.max(0.78, 1 - walkHop * 0.04);

        drawables.push({
          sortY: (s.followerY + 0.95) * TILE_SIZE,
          draw: () => {
            ctx.save();
            ctx.fillStyle = airborne ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.34)';
            ctx.beginPath();
            ctx.ellipse(
              fx + 22,
              groundY,
              Math.max(7, renderedOpaqueW * 0.36) * shadowScale,
              Math.max(2.8, Math.min(5.2, renderedOpaqueW * 0.12)) * shadowScale,
              0,
              0,
              Math.PI * 2
            );
            ctx.fill();
            ctx.restore();
          },
        });

        followerFrame = {
          // O follower é um <img> HTML: posição e tamanho precisam do mesmo WORLD_ZOOM do canvas
          screenGroundX: (fx + 22 - Math.round(s.camX)) * WORLD_ZOOM,
          screenGroundY: (groundY - Math.round(s.camY) - walkHop - hoverOffset) * WORLD_ZOOM,
          drawW: drawW * WORLD_ZOOM,
          drawH: drawH * WORLD_ZOOM,
          centerXFrac: metrics.centerXFrac,
          bottomFrac: metrics.bottomFrac,
          flipX,
          dirScaleY,
          breatheScaleX,
          breatheScaleY,
          walkTiltDeg,
          shiny: Boolean(cb.leadPokemon.shiny),
        };
      }

      for (const npc of z.npcs) {
        // NPCs de cidade (guide) passeiam passo a passo ao redor; os de batalha/serviço ficam parados (só respiram/piscam)
        let renderX = npc.x;
        let renderY = npc.y;
        let renderDir = npc.dir;
        let npcWalkPhase = 0;
        let npcMoving = false;
        if (isWanderingNpc(npc)) {
          // Com diálogo aberto o passeio congela (ninguém anda pra longe no meio da conversa)
          const wst = cb.dialogue
            ? npcWanderRef.current.get(`${z.id}:${npc.id}`)
            : updateNpcWander(z, npc, timeSec);
          if (wst) {
            renderX = wst.rx;
            renderY = wst.ry;
            renderDir = wst.dir;
            if (wst.mode === 'walk') {
              npcMoving = true;
              const p = Math.min(1, Math.max(0, (timeSec - wst.startAt) / 0.5));
              npcWalkPhase = p * Math.PI * 4 + wst.phaseSeed;
            }
          }
        }
        const nx = renderX * TILE_SIZE;
        const ny = renderY * TILE_SIZE;
        const defeated = cb.defeatedNpcs.includes(npc.id);
        drawables.push({
          sortY: (renderY + 0.95) * TILE_SIZE,
          draw: () => {
            drawCharacter(
              ctx,
              nx,
              ny,
              renderDir,
              npcWalkPhase,
              npcMoving,
              styleFromNpc(npc.role, npc.jacketColor, npc.hairColor, npc),
              'walk',
              timeSec
            );

            let tag = '';
            let tagColor = '#f8fafc';
            if (npc.role === 'champion') {
              tag = defeated ? `✓ ♛ ${npc.name}` : `♛ ${npc.name}`;
              tagColor = defeated ? '#34d399' : '#fde047';
            } else if (npc.role === 'elite_four') {
              const e4Label = npc.name.replace(/^Elite\s*4\s+/i, '');
              tag = defeated ? `✓ E4 ${e4Label}` : `⚔️ E4 ${e4Label}`;
              tagColor = defeated ? '#34d399' : '#c084fc';
            } else if (npc.role === 'gym_leader') {
              tag = defeated ? `✓ ${npc.name}` : `★ ${npc.name}`;
              tagColor = defeated ? '#34d399' : '#facc15';
            } else if (npc.role === 'rival') {
              const rivalLabel = npc.name.startsWith('Rival') ? npc.name : `Rival ${npc.name}`;
              tag = defeated ? rivalLabel : `! ${rivalLabel}`;
              tagColor = defeated ? '#94a3b8' : '#f87171';
            } else if (npc.role === 'nurse') {
              tag = `+ ${npc.name}`;
              tagColor = '#fda4af';
            } else if (npc.healsParty) {
              tag = `♥ ${npc.name}`;
              tagColor = '#fda4af';
            } else if (npc.role === 'mart' || npc.role === 'market') {
              tag = `$ ${npc.name}`;
              tagColor = '#6ee7b7';
            } else if (npc.role === 'casino') {
              tag = `♣ ${npc.name}`;
              tagColor = '#d8b4fe';
            } else if (npc.role === 'event') {
              tag = npc.id === 'santa_event' ? `🎅 ${npc.name}` : `🎁 ${npc.name}`;
              tagColor = '#fda4af';
            } else if (npc.role === 'event_warden') {
              tag = `⚡ ${npc.name}`;
              tagColor = '#fdba74';
            } else if (npc.role === 'move_tutor') {
              tag = `🎓 ${npc.name}`;
              tagColor = '#fbbf24';
            } else if (npc.role === 'egg_tutor') {
              tag = `🥚 ${npc.name}`;
              tagColor = '#f472b6';
            } else if (npc.role === 'move_relearner') {
              tag = `📘 ${npc.name}`;
              tagColor = '#38bdf8';
            } else if (npc.role === 'move_deleter') {
              tag = `🧹 ${npc.name}`;
              tagColor = '#fb7185';
            } else if (npc.role === 'nature_expert') {
              tag = `🌿 ${npc.name}`;
              tagColor = '#34d399';
            } else if (npc.role === 'travel_boat') {
              tag = `⚓ ${npc.name}`;
              tagColor = '#7dd3fc';
            } else if (npc.role === 'travel_train') {
              tag = `🚆 ${npc.name}`;
              tagColor = '#fcd34d';
            } else if (npc.role === 'daycare') {
              tag = `🐣 ${npc.name}`;
              tagColor = '#f9a8d4';
            } else if (npc.role === 'fossil_reviver') {
              tag = `🦴 ${npc.name}`;
              tagColor = '#fdba74';
            } else if (npc.role === 'relic_buyer') {
              tag = `💎 ${npc.name}`;
              tagColor = '#67e8f9';
            } else if (npc.role === 'trainer' && !defeated) {
              tag = `! ${npc.name}`;
              tagColor = '#fca5a5';
            } else if (npc.role === 'professor') {
              tag = npc.name;
              tagColor = '#fde68a';
            }

            if (tag) {
              ctx.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
              const tw = ctx.measureText(tag).width + 10;
              ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
              ctx.beginPath();
              ctx.roundRect(nx + 22 - tw / 2, ny - 15, tw, 15, 5);
              ctx.fill();
              ctx.fillStyle = tagColor;
              ctx.textAlign = 'center';
              ctx.fillText(tag, nx + 22, ny - 4);
            }
          },
        });
      }

      // Outros jogadores online na mesma zona (presença em tempo real)
      const onlineTagsTop: { name: string; x: number; y: number }[] = [];
      {
        const smoothMap = onlineSmoothRef.current;
        const seenOnline = new Set<string>();
        const jacketPalette = ['#dc2626', '#2563eb', '#059669', '#d97706', '#7c3aed', '#ec4899', '#0ea5e9'];
        const livePlayers = liveRealtimeRef.current.enabled
          ? getRealtimePresences().filter(
              (p) => p.zoneId === liveRealtimeRef.current.zoneId && p.uid !== liveRealtimeRef.current.selfUid
            )
          : onlinePlayersRef.current;
        for (const op of livePlayers) {
          seenOnline.add(op.uid);
          const nowMs = performance.now();
          let sp = smoothMap.get(op.uid);
          if (!sp) {
            sp = {
              x: op.x,
              y: op.y,
              tx: op.x,
              ty: op.y,
              px: op.x,
              py: op.y,
              segStart: nowMs,
              segDur: 0,
              vx: 0,
              vy: 0,
              lastTargetAt: nowMs,
              walkPhase: 0,
              dir: 'down' as Direction,
              moving: false,
            };
            smoothMap.set(op.uid, sp);
          } else {
            if (op.x !== sp.tx || op.y !== sp.ty) {
              const jumpDist = Math.hypot(op.x - sp.tx, op.y - sp.ty);
              if (jumpDist > 4) {
                // Teleporte/troca de zona: não atravessa o mapa deslizando.
                sp.x = op.x;
                sp.y = op.y;
                sp.px = op.x;
                sp.py = op.y;
                sp.vx = 0;
                sp.vy = 0;
                sp.segDur = 0;
                sp.moving = false;
              } else {
                // Novo segmento: da posição RENDERIZADA agora até o alvo novo,
                // com duração ≈ intervalo entre snapshots. Velocidade constante
                // entre amostras (sem o acelera/freia da perseguição exponencial
                // antiga, que fazia o boneco "engasgar" a cada update).
                const interval = sp.lastTargetAt > 0 ? nowMs - sp.lastTargetAt : 120;
                sp.segDur = Math.max(60, Math.min(300, interval));
                sp.px = sp.x;
                sp.py = sp.y;
                sp.segStart = nowMs;
                sp.vx = (op.x - sp.px) / sp.segDur;
                sp.vy = (op.y - sp.py) / sp.segDur;
              }
              sp.tx = op.x;
              sp.ty = op.y;
              sp.lastTargetAt = nowMs;
            }
            // Posição renderizada: interpola o segmento; se o próximo snapshot
            // atrasar, extrapola com decaimento suave da velocidade até parar.
            let cvx = 0;
            let cvy = 0;
            if (sp.segDur > 0) {
              const elapsed = nowMs - sp.segStart;
              if (elapsed < sp.segDur) {
                const t01 = Math.max(0, elapsed / sp.segDur);
                sp.x = sp.px + (sp.tx - sp.px) * t01;
                sp.y = sp.py + (sp.ty - sp.py) * t01;
                cvx = sp.vx;
                cvy = sp.vy;
              } else {
                const extra = elapsed - sp.segDur;
                const tau = 90; // ms p/ a velocidade morrer após o alvo
                const reach = tau * (1 - Math.exp(-extra / tau));
                let offX = sp.vx * reach;
                let offY = sp.vy * reach;
                // Tetos: nunca passar 0,3 tile do alvo — ao parar, o boneco
                // assenta no lugar em vez de estourar pro tile seguinte.
                const offMag = Math.hypot(offX, offY);
                if (offMag > 0.3) {
                  offX *= 0.3 / offMag;
                  offY *= 0.3 / offMag;
                }
                sp.x = sp.tx + offX;
                sp.y = sp.ty + offY;
                const decay = Math.exp(-extra / tau);
                cvx = sp.vx * decay;
                cvy = sp.vy * decay;
              }
            } else {
              sp.x = sp.tx;
              sp.y = sp.ty;
            }
            const speed = Math.hypot(cvx, cvy) * 1000; // tiles/s
            const wasMoving = sp.moving;
            sp.moving = wasMoving ? speed > 0.25 : speed > 0.6;
            if (sp.moving) {
              // Mesma cadência do jogador local: fase avança pela velocidade
              // do segmento — perninha mexe na velocidade certa, sem flicker.
              sp.walkPhase += speed * dt * Math.PI;
              if (Math.abs(cvx) > Math.abs(cvy)) sp.dir = cvx > 0 ? 'right' : 'left';
              else sp.dir = cvy > 0 ? 'down' : 'up';
            }
          }
          if (sp.x < startCol - 1 || sp.x > endCol + 1 || sp.y < startRow - 1 || sp.y > endRow + 1) continue;
          const hash = op.uid.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
          const ox = sp.x * TILE_SIZE;
          const oy = sp.y * TILE_SIZE;
          onlineTagsTop.push({ name: op.username, x: ox + 22, y: oy });
          // Visual: usa a customização REAL que veio na presença (a pessoa
          // desenhada igual o personagem dela). Sem style (cliente antigo),
          // cai no fallback de cor sorteada por uid.
          const opStyle: CharacterRenderStyle = op.style
            ? {
                ...styleFromNpc('guide', '#2563eb', '#1e293b'),
                ...op.style,
                role: undefined,
              }
            : {
                ...styleFromNpc(
                  'guide',
                  jacketPalette[hash % jacketPalette.length],
                  ['#1e293b', '#0f172a', '#78350f', '#3f3f46'][hash % 4]
                ),
              };
          const opDir = sp.dir;
          const opWalkPhase = sp.walkPhase;
          const opMoving = sp.moving;
          drawables.push({
            sortY: (sp.y + 0.95) * TILE_SIZE,
            draw: () => {
              ctx.save();
              ctx.strokeStyle = 'rgba(56,189,248,0.9)';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.ellipse(ox + 22, oy + 40, 13, 5, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
              drawCharacter(
                ctx,
                ox,
                oy,
                opDir,
                opWalkPhase,
                opMoving,
                opStyle,
                'walk',
                timeSec
              );
            },
          });
        }
        for (const key of [...smoothMap.keys()]) if (!seenOnline.has(key)) smoothMap.delete(key);
      }

      const px = s.renderX * TILE_SIZE;
      const py = s.renderY * TILE_SIZE;
      drawables.push({
        sortY: (s.renderY + 0.96) * TILE_SIZE,
        draw: () => {
          drawCharacter(
            ctx,
            px,
            py,
            s.dir,
            s.walkPhase,
            s.moving,
            styleFromCustomization(cb.customization),
            s.mountMode,
            timeSec
          );
        },
      });

      // Diglett espiando do buraco (vida ambiente do mapa)
      if (s.diglett) {
        const d = s.diglett;
        drawables.push({
          sortY: (d.y + 0.95) * TILE_SIZE,
          draw: () => drawDiglettPeek(ctx, d, timeSec),
        });
      }

      drawables.sort((a, b) => a.sortY - b.sortY);
      for (const item of drawables) {
        item.draw();
      }
      // Nomes dos jogadores online por cima de tudo (nunca atrás do balcão/props)
      for (const tag of onlineTagsTop) {
        ctx.font = 'bold 9px sans-serif';
        const tw = ctx.measureText(tag.name).width + 12;
        ctx.fillStyle = 'rgba(9,13,22,0.85)';
        ctx.beginPath();
        ctx.roundRect(tag.x - tw / 2, tag.y - 14, tw, 14, 5);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.fillText(tag.name, tag.x, tag.y - 4);
      }

      // Zubat/morcegos voando nas cavernas (silhueta com asas batendo)
      drawBats(ctx, z, timeSec, s.camX, s.camY, viewW, viewH);

      // 2.4 Classic Trainer Line-of-Sight Aggro Exclamation Bubble ('!')
      if (s.trainerAggro) {
        const { npc, elapsed } = s.trainerAggro;
        const ax = npc.x * TILE_SIZE + 22;
        const ay = npc.y * TILE_SIZE - 26;
        const bounce = elapsed < 0.18 ? 0.65 + (elapsed / 0.18) * 0.55 : 1.05 + Math.sin(elapsed * 18) * 0.05;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.scale(bounce, bounce);
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.roundRect(-14, -18, 28, 24, 7);
        ctx.fill();
        ctx.stroke();
        // Speech pointer
        ctx.beginPath();
        ctx.moveTo(-4, 6);
        ctx.lineTo(0, 11);
        ctx.lineTo(4, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#b91c1c';
        ctx.font = '900 17px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', 0, 1);
        ctx.restore();
      }

      // 2.5 Classic Pokemon Fishing Rod, Bobber, Water Ripples & '...' / '!' Bubble
      if (s.fishing) {
        const f = s.fishing;
        const handX = px + (s.dir === 'left' ? 12 : s.dir === 'right' ? 32 : 26);
        const handY = py + 22;
        const fishingSameTile = f.targetX === s.gridX && f.targetY === s.gridY;
        const { dx: fishDx, dy: fishDy } = getFacingTile(0, 0, s.dir);
        const waterX = f.targetX * TILE_SIZE + 22 + (fishingSameTile ? fishDx * 26 : 0);
        const waterY = f.targetY * TILE_SIZE + 24 + (fishingSameTile ? fishDy * 22 : 0);

        let rodTipX = handX + (s.dir === 'left' ? -20 : s.dir === 'right' ? 20 : 8);
        let rodTipY = handY - 18;
        if (s.dir === 'down') {
          rodTipX = handX + 4;
          rodTipY = handY + 12;
        } else if (s.dir === 'up') {
          rodTipX = handX + 4;
          rodTipY = handY - 26;
        }
        if (f.phase === 'bite') {
          rodTipY -= Math.sin(f.elapsed * 28) * 5 + 6;
        }

        const activeRodTier = ROD_TIERS.find((r) => r.id === cb.bestRodId) || ROD_TIERS[0];

        // Tiered fishing rod
        ctx.save();
        ctx.strokeStyle = activeRodTier.shaftColor;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(handX, handY);
        ctx.lineTo(rodTipX, rodTipY);
        ctx.stroke();
        ctx.strokeStyle = activeRodTier.tipColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo((handX + rodTipX) * 0.5, (handY + rodTipY) * 0.5);
        ctx.lineTo(rodTipX, rodTipY);
        ctx.stroke();

        // Bobber position (parabolic cast -> floating bob -> bite plunge)
        let bobX = waterX;
        let bobY = waterY;
        if (f.phase === 'cast') {
          const t = Math.min(1, f.elapsed / 0.36);
          bobX = rodTipX + (waterX - rodTipX) * t;
          bobY = rodTipY + (waterY - rodTipY) * t - Math.sin(t * Math.PI) * 28;
        } else if (f.phase === 'wait') {
          const nibbleDip =
            f.nibbled && f.elapsed - f.nibbleAt < 0.25
              ? Math.sin(((f.elapsed - f.nibbleAt) / 0.25) * Math.PI) * 4
              : 0;
          bobY = waterY + Math.sin(timeSec * 5) * 1.8 + nibbleDip;
        } else if (f.phase === 'bite') {
          bobY = waterY + 4 + Math.sin(f.elapsed * 32) * 3;
        }

        // Water ripple rings
        if (f.phase !== 'cast') {
          const r1 = ((timeSec * 18) % 16) + 4;
          ctx.strokeStyle =
            f.phase === 'bite'
              ? 'rgba(255, 255, 255, 0.78)'
              : `rgba(224, 242, 254, ${Math.max(0.15, 1 - r1 / 20)})`;
          ctx.lineWidth = f.phase === 'bite' ? 2 : 1.3;
          ctx.beginPath();
          ctx.ellipse(waterX, waterY + 2, r1, r1 * 0.55, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Thin taut fishing line
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rodTipX, rodTipY);
        ctx.quadraticCurveTo(
          (rodTipX + bobX) * 0.5,
          Math.max(rodTipY, bobY) + (f.phase === 'wait' ? 6 : 2),
          bobX,
          bobY - 3
        );
        ctx.stroke();

        // Tiered Poke-bobber
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bobX, bobY, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = activeRodTier.bobberTopColor;
        ctx.beginPath();
        ctx.arc(bobX, bobY, 5, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(bobX, bobY, 5, 0, Math.PI * 2);
        ctx.stroke();

        // Classic speech prompt above trainer ('...' while waiting, '!' when hooked)
        if (f.phase === 'wait') {
          const dotsCount = (Math.floor(f.elapsed * 3.2) % 3) + 1;
          const label = '.'.repeat(dotsCount);
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(px + 6, py - 24, 32, 18, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 13px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(label, px + 22, py - 11);
        } else if (f.phase === 'bite') {
          const popScale = Math.min(1.18, 0.8 + f.elapsed * 2.5);
          ctx.translate(px + 22, py - 18);
          ctx.scale(popScale, popScale);
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(-13, -15, 26, 22, 7);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#b91c1c';
          ctx.font = '900 16px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('!', 0, 2);
        }
        ctx.restore();
      }

      // 2.6 Multi-Swing Pickaxe Mining Sequence (Fracture Cracks, Sparks, Shatter & Pop Badge)
      if (s.mining) {
        const m = s.mining;
        const orePx = m.targetX * TILE_SIZE;
        const orePy = m.targetY * TILE_SIZE;
        const oreCx = orePx + 22;
        const oreCy = orePy + 20;

        ctx.save();

        // Glowing fracture cracks on the ore boulíder after Strike 1 & Strike 2
        const showCrack1 = m.phase === 'strike1' ? m.didHit1 : m.phase === 'strike2' || m.phase === 'shatter';
        const showCrack2 = m.phase === 'strike2' ? m.didHit2 : m.phase === 'shatter';
        if (showCrack1 && m.phase !== 'shatter') {
          ctx.strokeStyle = showCrack2 ? '#38bdf8' : '#fef08a';
          ctx.lineWidth = showCrack2 ? 2.2 : 1.7;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(oreCx - 2, oreCy - 8);
          ctx.lineTo(oreCx + 3, oreCy);
          ctx.lineTo(oreCx - 4, oreCy + 7);
          if (showCrack2) {
            ctx.moveTo(oreCx + 3, oreCy);
            ctx.lineTo(oreCx + 9, oreCy + 4);
            ctx.moveTo(oreCx - 7, oreCy - 2);
            ctx.lineTo(oreCx + 1, oreCy + 2);
          }
          ctx.stroke();
        }

        // Expanding impact shockwave ring when the pickaxe lands
        if ((m.phase === 'strike1' || m.phase === 'strike2') && m.elapsed >= 0.09 && m.elapsed < 0.3) {
          const ringP = (m.elapsed - 0.09) / 0.21;
          ctx.strokeStyle = m.phase === 'strike2'
            ? `rgba(56, 189, 248, ${(1 - ringP) * 0.85})`
            : `rgba(253, 224, 71, ${(1 - ringP) * 0.8})`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(oreCx, oreCy + 3, 8 + ringP * 18, 5 + ringP * 11, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Articulated Trainer Pickaxe Swing (grounded across all 4 facing directions)
        const pickTier = PICKAXE_TIERS.find((p) => p.id === cb.bestPickaxeId) || PICKAXE_TIERS[0];
        let swingFrac = 0.85; // 1 = windup overhead, 0 = impact onto ore crystal
        if (m.phase === 'windup') {
          const p = Math.min(1, m.elapsed / 0.22);
          swingFrac = 0.25 + p * 0.75;
        } else if (m.phase === 'strike1' || m.phase === 'strike2') {
          const dur = m.phase === 'strike1' ? 0.34 : 0.36;
          if (m.elapsed < 0.13) {
            const p = m.elapsed / 0.13;
            swingFrac = 1.0 - p;
          } else {
            const p = Math.min(1, (m.elapsed - 0.13) / (dur - 0.13));
            swingFrac = p * 0.85;
          }
        }

        let pivotX = px + 29;
        let pivotY = py + 23;
        let windupAngle = -0.75;
        let impactAngle = 1.42;
        if (s.dir === 'left') {
          pivotX = px + 15;
          pivotY = py + 23;
          windupAngle = 0.75;
          impactAngle = -1.42;
        } else if (s.dir === 'down') {
          pivotX = px + 27;
          pivotY = py + 24;
          windupAngle = 0.55;
          impactAngle = 2.86;
        } else if (s.dir === 'up') {
          pivotX = px + 27;
          pivotY = py + 15;
          windupAngle = 1.05;
          impactAngle = -0.18;
        }
        const rotAngle = impactAngle + (windupAngle - impactAngle) * swingFrac;

        if (m.phase !== 'shatter') {
          // Directional slash arc when pickaxe slams toward the ore
          if ((m.phase === 'strike1' || m.phase === 'strike2') && m.elapsed < 0.17) {
            const alpha = Math.max(0, 1 - m.elapsed / 0.17) * 0.7;
            ctx.strokeStyle =
              m.phase === 'strike2'
                ? `rgba(56, 189, 248, ${alpha})`
                : pickTier.slashColor.replace('ALPHA', alpha.toFixed(2));
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            if (s.dir === 'left') {
              ctx.arc(pivotX, pivotY, 24, -Math.PI * 0.96, -Math.PI * 0.28);
            } else if (s.dir === 'right') {
              ctx.arc(pivotX, pivotY, 24, -Math.PI * 0.72, -Math.PI * 0.04);
            } else if (s.dir === 'up') {
              ctx.arc(px + 22, py + 12, 22, -Math.PI * 0.8, -Math.PI * 0.18);
            } else {
              ctx.arc(px + 22, py + 26, 22, -Math.PI * 0.05, Math.PI * 0.62);
            }
            ctx.stroke();
          }

          ctx.save();
          ctx.translate(pivotX, pivotY);
          ctx.rotate(rotAngle);

          // Pickaxe shaft
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, 2);
          ctx.lineTo(0, -21);
          ctx.stroke();

          ctx.strokeStyle = pickTier.handleColor;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(0, 2);
          ctx.lineTo(0, -21);
          ctx.stroke();

          // Symmetrical dual-tip hardened pickaxe head
          ctx.fillStyle = pickTier.headFill;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-12, -15);
          ctx.quadraticCurveTo(0, -24, 12, -15);
          ctx.lineTo(9, -13);
          ctx.quadraticCurveTo(0, -18, -9, -13);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Gleaming tips on both ends
          ctx.fillStyle = pickTier.tipAccent;
          ctx.beginPath();
          ctx.arc(10, -15, 2, 0, Math.PI * 2);
          ctx.arc(-10, -15, 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Shatter flash + floating crystal gem + crisp pop badge above trainer
        if (m.phase === 'shatter') {
          const sp = Math.min(1, m.elapsed / 0.44);
          const burstAlpha = Math.max(0, 1 - sp);
          ctx.fillStyle = `rgba(254, 240, 138, ${burstAlpha * 0.7})`;
          ctx.beginPath();
          ctx.arc(oreCx, oreCy, 8 + sp * 20, 0, Math.PI * 2);
          ctx.fill();

          // Rising treasure diamond from the cracked rock
          const liftY = oreCy - 6 - sp * 22;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (sp - 0.55) / 0.45));
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(oreCx, liftY - 8);
          ctx.lineTo(oreCx + 7, liftY);
          ctx.lineTo(oreCx, liftY + 8);
          ctx.lineTo(oreCx - 7, liftY);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          // Celebratory gold pop badge matching fishing polish
          const popScale = Math.min(1.16, 0.78 + m.elapsed * 2.8);
          ctx.save();
          ctx.translate(px + 22, py - 18);
          ctx.scale(popScale, popScale);
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.roundRect(-14, -15, 28, 22, 7);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.font = '900 14px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('★', 0, 1);
          ctx.restore();
        }

        ctx.restore();
      }

      // Water leaping Pokémon animation
      for (const wj of s.waterJumpers) {
        const t = wj.progress;
        const jumpH = Math.sin(t * Math.PI) * 20;
        const jX = wj.x;
        const jY = wj.y - jumpH;
        const r = (t * 22) + 3;
        ctx.strokeStyle = `rgba(224, 242, 254, ${Math.max(0, 1 - t)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(wj.x, wj.y + 2, r, r * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        let img = waterSpriteCacheRef.current.get(wj.speciesId);
        if (!img) {
          img = new Image();
          img.referrerPolicy = 'no-referrer';
          const fallbackUrl = getPokemonFallbackUrl(wj.speciesId, false);
          img.onerror = () => {
            if (img && img.src !== fallbackUrl) {
              img.src = fallbackUrl;
            }
          };
          img.src = getPokemonSpriteUrl(wj.speciesId, { mode: spriteMode, shiny: false, side: 'front' });
          waterSpriteCacheRef.current.set(wj.speciesId, img);
        }
        if (img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, jX - 15, jY - 15, 30, 30);
        } else {
          ctx.fillStyle = '#38bdf8';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(jX, jY, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Render overworld particles & ambient atmosphere
      for (const p of s.ambientParticles) {
        const alpha = Math.max(0, Math.min(1, p.life / Math.max(0.01, p.maxLife)));
        ctx.save();
        ctx.globalAlpha = alpha * 0.72;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (const p of s.particles) {
        const alpha = Math.max(0, Math.min(1, p.life / Math.max(0.01, p.maxLife)));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Dia/noite + clima por zona (chuva, neblina, areia, neve, sol quente)
      if (!z.isInterior) {
        drawDayNightOverlay(ctx, getDayPhase(), viewW, viewH, s.camX, s.camY);
        const weather = resolveZoneWeather(z);
        if (weather !== 'none') {
          drawWeatherOverlay(ctx, weather, timeSec, viewW, viewH, s.camX, s.camY);
        }
      }

      // Dark cave overlay (ex.: Túnel da Rocha) — Flash (HM05) ilumina o caminho
      if (z.isDarkCave) {
        const pcx = s.renderX * TILE_SIZE + TILE_SIZE / 2;
        const pcy = s.renderY * TILE_SIZE + TILE_SIZE / 2;
        const hasFlash = Boolean(cb.hmAccess?.flash);
        const radius = hasFlash ? Math.max(viewW, viewH) * 0.9 : 134;
        const inner = hasFlash ? radius * 0.42 : radius * 0.4;
        const grad = ctx.createRadialGradient(pcx, pcy, Math.max(1, inner), pcx, pcy, radius);
        grad.addColorStop(0, 'rgba(2, 6, 23, 0)');
        grad.addColorStop(1, 'rgba(2, 6, 23, 0.97)');
        ctx.fillStyle = grad;
        ctx.fillRect(s.camX - 6, s.camY - 6, viewW + 12, viewH + 12);
      }

      ctx.restore();

      const wrapEl = followerWrapRef.current;
      const imgEl = followerElRef.current;
      if (wrapEl && imgEl) {
        if (followerFrame) {
          wrapEl.style.display = 'block';
          wrapEl.style.transform = `translate3d(${followerFrame.screenGroundX.toFixed(1)}px, ${followerFrame.screenGroundY.toFixed(1)}px, 0)`;
          imgEl.style.width = `${followerFrame.drawW.toFixed(1)}px`;
          imgEl.style.height = `${followerFrame.drawH.toFixed(1)}px`;
          imgEl.style.transform = `rotate(${followerFrame.walkTiltDeg.toFixed(2)}deg) scale(${((followerFrame.flipX ? -1 : 1) * followerFrame.breatheScaleX).toFixed(3)}, ${(followerFrame.dirScaleY * followerFrame.breatheScaleY).toFixed(3)}) translate(${(-followerFrame.centerXFrac * followerFrame.drawW).toFixed(1)}px, ${(-followerFrame.bottomFrac * followerFrame.drawH).toFixed(1)}px)`;
          imgEl.style.filter = followerFrame.shiny
            ? 'drop-shadow(0 0 6px rgba(250,204,21,0.55)) drop-shadow(0 3px 3px rgba(0,0,0,0.45))'
            : 'drop-shadow(0 3px 3px rgba(0,0,0,0.45))';
        } else {
          wrapEl.style.display = 'none';
        }
      }
    };

    let lastErrorKey = '';
    let lastPubPos = { x: Number.NaN, y: Number.NaN };
    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);
      try {
        stepSimulation(dt);
        // Presença fracionária contínua: publica a posição de RENDER (meio do
        // passo inclusive) enquanto anda — o canvas do outro interpola entre
        // amostras e o boneco desliza liso em vez de pular tile a tile.
        // Parado, quem publica é o tile pousado (App) + heartbeat.
        {
          const s = simRef.current;
          if (
            s.moving &&
            (Math.abs(s.renderX - lastPubPos.x) > 0.02 || Math.abs(s.renderY - lastPubPos.y) > 0.02)
          ) {
            lastPubPos = { x: s.renderX, y: s.renderY };
            const cbp = callbacksRef.current;
            const c = cbp.customization;
            sendRealtimePresence(s.renderX, s.renderY, cbp.zone.id, cbp.zone.region || 'kanto', {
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
            });
          }
        }
        drawScene(now, dt);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        const errKey = `${callbacksRef.current.zone.id}:${msg}`;
        if (lastErrorKey !== errKey) {
          lastErrorKey = errKey;
          console.error('Overworld loop error:', err);
        }
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
      resizeObserver?.disconnect();
    };
  }, []);

  const holdDpad = (key: string, down: boolean) => {
    if (down) simRef.current.heldKeys.add(key);
    else simRef.current.heldKeys.delete(key);
  };

  // Arrastar o dedo em qualquer lugar do mapa (fora chat/menus) anda o boneco:
  // joystick flutuante — direção pelo arrasto, âncora recentra ao passar de 64px.
  const touchMoveRef = useRef<{ id: number; anchorX: number; anchorY: number; key: string | null } | null>(null);
  const setTouchDir = (key: string | null) => {
    const t = touchMoveRef.current;
    if (!t) return;
    if (t.key && t.key !== key) simRef.current.heldKeys.delete(t.key);
    if (key) simRef.current.heldKeys.add(key);
    t.key = key;
  };
  const updateTouchDir = (clientX: number, clientY: number) => {
    const t = touchMoveRef.current;
    if (!t) return;
    const dx = clientX - t.anchorX;
    const dy = clientY - t.anchorY;
    const adx = Math.abs(dx);
    const ady = Math.abs(dy);
    if (Math.max(adx, ady) < 16) {
      if (t.key) setTouchDir(null);
      return;
    }
    if (adx > 64 || ady > 64) {
      t.anchorX = clientX;
      t.anchorY = clientY;
    }
    setTouchDir(adx > ady ? (dx > 0 ? 'arrowright' : 'arrowleft') : dy > 0 ? 'arrowdown' : 'arrowup');
  };
  const onCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
    if (touchMoveRef.current) return;
    touchMoveRef.current = { id: e.pointerId, anchorX: e.clientX, anchorY: e.clientY, key: null };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* sem captura: segue sem */
    }
    updateTouchDir(e.clientX, e.clientY);
  };
  const onCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const t = touchMoveRef.current;
    if (!t || t.id !== e.pointerId) return;
    updateTouchDir(e.clientX, e.clientY);
  };
  const endTouchMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const t = touchMoveRef.current;
    if (!t || t.id !== e.pointerId) return;
    if (t.key) simRef.current.heldKeys.delete(t.key);
    touchMoveRef.current = null;
  };

  return (
    <div ref={containerRef} className="relative h-[100dvh] w-screen overflow-hidden bg-slate-950 touch-none lg:h-full">
      <canvas
        ref={canvasRef}
        className="block w-full h-full"
        onClick={(e) => {
          // Toque/clique no boneco de um amigo online abre a troca
          const canvas = canvasRef.current;
          if (!canvas || !onPlayerClick) return;
          const rect = canvas.getBoundingClientRect();
          const dpr = Math.min(2, window.devicePixelRatio || 1);
          const viewW = canvas.width / dpr / WORLD_ZOOM;
          const viewH = canvas.height / dpr / WORLD_ZOOM;
          const wx = simRef.current.camX + ((e.clientX - rect.left) / rect.width) * viewW;
          const wy = simRef.current.camY + ((e.clientY - rect.top) / rect.height) * viewH;
          const tx = Math.floor(wx / TILE_SIZE);
          const ty = Math.floor(wy / TILE_SIZE);
          const list = liveRealtimeRef.current.enabled
            ? getRealtimePresences().filter(
                (p) => p.zoneId === liveRealtimeRef.current.zoneId && p.uid !== liveRealtimeRef.current.selfUid
              )
            : onlinePlayers;
          const op = list.find((p) => Math.round(p.x) === tx && Math.round(p.y) === ty);
          if (op) onPlayerClick(op);
        }}
        onPointerDown={onCanvasPointerDown}
        onPointerMove={onCanvasPointerMove}
        onPointerUp={endTouchMove}
        onPointerCancel={endTouchMove}
      />

      {/* Live Animated 3D / 2D Overworld Follower Layer (GPU-synced to tile camera & ground shadow) */}
      <div
        ref={followerWrapRef}
        style={{ display: 'none' }}
        className="pointer-events-none select-none absolute top-0 left-0 w-0 h-0 overflow-visible z-[12] will-change-transform"
        aria-hidden="true"
      >
        {leadPokemon && activeFollowerUrl && (
          <img
            ref={followerElRef}
            src={activeFollowerUrl}
            alt={leadPokemon.name}
            referrerPolicy="no-referrer"
            onLoad={() => {
              if (followerMetaRef.current && followerMetaRef.current.url === activeFollowerUrl) {
                followerMetaRef.current.loaded = true;
              }
            }}
            onError={(e) => {
              if (!followerUseFallback && followerFallbackUrl && activeFollowerUrl !== followerFallbackUrl) {
                setFollowerUseFallback(true);
              } else if (followerArtFallbackUrl && e.currentTarget.src !== followerArtFallbackUrl) {
                e.currentTarget.src = followerArtFallbackUrl;
              }
            }}
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              maxWidth: 'none',
              maxHeight: 'none',
              transformOrigin: '0 0',
              imageRendering: 'auto',
            }}
          />
        )}
      </div>

      {/* Objetivo da história (questline) — abaixo do strip do time */}
      {questObjective && (
        <div className="absolute top-[64px] sm:top-[76px] left-2 sm:left-3 z-20 max-w-[62vw] sm:max-w-[320px]">
          <div className="bg-slate-950/80 backdrop-blur-sm border border-amber-400/50 rounded-lg px-2.5 py-1.5 shadow-lg pointer-events-none">
            <div className="text-[9px] font-bold uppercase tracking-widest text-amber-300">🎯 {uiLang === 'en' ? 'Objective' : 'Objetivo'}</div>
            <div className="text-[11px] sm:text-xs font-semibold text-white leading-snug">{questObjective}</div>
          </div>
          {questTargetZoneId && (
            <button
              type="button"
              onClick={() => { sound.playClick(); onOpenModal('fly_map'); }}
              className="pointer-events-auto mt-1 min-h-9 px-2.5 py-1 rounded-lg bg-sky-600/85 hover:bg-sky-500 border border-sky-300/60 text-[11px] font-bold text-white shadow-lg cursor-pointer"
            >
              🧭 {uiLang === 'en' ? 'Show on map' : 'Ver no mapa'}
            </button>
          )}
        </div>
      )}

      {/* Top-Left: Compact Live Party Health Strip only */}
      {party.length > 0 && (
        <div className="pointer-events-none absolute top-2 left-2 sm:top-3 sm:left-3 z-20">
          <button
            onClick={() => { sound.playClick(); onOpenModal('team'); }}
            title={uiLang === 'en' ? 'Open Team & PC' : 'Abrir Equipe & PC'}
            className="pointer-events-auto bg-slate-950/88 hover:bg-slate-900 border border-slate-700/80 rounded-lg sm:rounded-xl min-h-9 sm:min-w-11 sm:min-h-11 px-2 sm:px-3 shadow-lg flex items-center gap-1 sm:gap-2 cursor-pointer transition"
          >
            {party.map((pk) => {
              const hpPct = Math.max(0, Math.min(100, (pk.stats.hp / Math.max(1, pk.stats.maxHp)) * 100));
              const expPct = pk.level >= 100 ? 100 : Math.max(0, Math.min(100, (pk.exp / Math.max(1, pk.expToNext)) * 100));
              return (
                <div key={pk.uid} className="flex flex-col items-center gap-0.5 w-6 sm:w-8">
                  <img
                    src={getPokemonSpriteUrl(pk.speciesId, { mode: spriteMode, shiny: pk.shiny, side: 'front' })}
                    alt={pk.name}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const img = e.currentTarget;
                      const fb = getPokemonFallbackUrl(pk.speciesId, pk.shiny);
                      if (img.src !== fb) img.src = fb;
                    }}
                    className={`w-5 h-5 sm:w-7 sm:h-7 object-contain ${
                      pk.stats.hp <= 0 ? 'grayscale opacity-40' : ''
                    } ${
                      pk.shiny
                        ? 'drop-shadow-[0_2px_6px_rgba(250,204,21,0.65)]'
                        : 'drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]'
                    }`}
                  />
                  <div className="w-5 sm:w-7 h-1 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${hpPct > 50 ? 'bg-emerald-400' : hpPct > 22 ? 'bg-amber-400' : 'bg-rose-500'}`}
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                  {settings.showExpBar && (
                    <div className="hidden sm:block w-7 h-[2px] bg-slate-900 rounded-full overflow-hidden" title={`EXP: ${pk.exp}/${pk.expToNext}`}>
                      <div
                        className="h-full bg-cyan-400 transition-all duration-300"
                        style={{ width: `${expPct}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </button>
        </div>
      )}

      {/* Top-Right: Gold Rush active chip + 3h Horde Outbreak Radar Chip */}
      <div className="pointer-events-none absolute top-2 right-2 sm:top-3 sm:right-3 z-20 flex flex-wrap justify-end items-center gap-1 sm:gap-2 max-w-[58vw]">
        {goldRushEndsAt > hudNowMs && (
          <button
            onClick={() => { sound.playClick(); onOpenModal('profile'); }}
            title={uiLang === 'en' ? 'Active Gold Rush: 1/100 chance of a Golden Rock or Diamond!' : 'Gold Rush ativo: 1/100 chance de Pedra Dourada ou Diamante!'}
            className="pointer-events-auto rounded-lg sm:rounded-xl px-2 py-1 sm:px-3 sm:py-1.5 text-[10px] sm:text-xs font-bold flex items-center gap-1 sm:gap-1.5 border border-amber-300/70 bg-amber-500/25 hover:bg-amber-500/35 text-amber-100 shadow-lg backdrop-blur-md cursor-pointer"
          >
            <span>🪙</span>
            <span className="whitespace-nowrap font-mono tabular-nums">
              Gold Rush 1/100 · {Math.floor((goldRushEndsAt - hudNowMs) / 60000)}:
              {String(Math.floor(((goldRushEndsAt - hudNowMs) % 60000) / 1000)).padStart(2, '0')}
            </span>
          </button>
        )}
        {activeHordeOutbreaks.length > 0 && (
          <button
            onClick={() => { sound.playClick(); onOpenModal('horde_radar'); }}
            title={tr('dock.hordeTitle')}
            className={`pointer-events-auto rounded-lg sm:rounded-xl px-2 py-1 sm:px-3 sm:py-1.5 text-[10px] sm:text-xs font-bold flex items-center gap-1 sm:gap-1.5 border shadow-lg transition cursor-pointer backdrop-blur-md ${
              activeHordeOutbreaks.some((o) => o.zoneId === zone.id)
                ? 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/60 text-amber-200'
                : 'bg-slate-950/85 hover:bg-slate-900 border-slate-700/80 text-emerald-300'
            }`}
          >
            <Zap className="w-3.5 h-3.5 shrink-0" />
            <span className="whitespace-nowrap">
              {activeHordeOutbreaks.some((o) => o.zoneId === zone.id)
                ? `${tr('dock.hordeHere')} ${activeHordeOutbreaks.find((o) => o.zoneId === zone.id)?.speciesName}`
                : `${tr('dock.hordes')} (${activeHordeOutbreaks.length})`}
            </span>
          </button>
        )}
        {seasonalActive && (
          <button
            onClick={() => { sound.playClick(); onOpenModal('events'); }}
            title={`${seasonalEventName(seasonalActive.id, seasonalActive.name, uiLang)} (${uiLang === 'en' && seasonalActive.windowLabelEn ? seasonalActive.windowLabelEn : seasonalActive.windowLabel})`}
            className="pointer-events-auto rounded-lg sm:rounded-xl px-2 py-1 sm:px-3 sm:py-1.5 text-[10px] sm:text-xs font-bold flex items-center gap-1 sm:gap-1.5 border shadow-lg transition cursor-pointer backdrop-blur-md bg-rose-950/85 hover:bg-rose-900 border-rose-700/70 text-rose-200"
          >
            <span>{seasonalActive.icon}</span>
            <span className="whitespace-nowrap">
              {seasonalEventName(seasonalActive.id, seasonalActive.shortName, uiLang)} · {seasonalEventDaysRemaining(seasonalActive, new Date(hudNowMs))}d
            </span>
          </button>
        )}
      </div>

      {/* Placa do local: topo-direita, abaixo dos chips (longe do botão do chat) */}
      <div className="pointer-events-none absolute top-[52px] right-3 z-20 hidden sm:block">
        <div className="bg-slate-950/55 backdrop-blur-sm border border-slate-800/60 rounded-lg px-2.5 py-1 text-right">
          <div className="text-[11px] font-medium text-slate-200/90 leading-tight">{zone.name}</div>
          <div className="text-[9px] text-slate-400/80 uppercase tracking-wider">{zone.region}</div>
        </div>
      </div>

      {/* Bottom Bar: RPG Navigation Dock (bottom-left) */}
      <div className="pointer-events-none absolute bottom-[max(12px,env(safe-area-inset-bottom))] left-3 right-3 flex items-end justify-between gap-3 z-20">
        <div className="pointer-events-auto flex flex-col gap-2">
          {/* Controles touch recolhíveis: lingueta ▶ (toca ou desliza o dedo) */}
          {showTouchControls && (
          <div className="pointer-events-auto">
            {touchUiOpen ? (
              <div className="flex items-end gap-2 rounded-2xl bg-slate-950/75 border border-slate-700/70 p-2 backdrop-blur-md shadow-xl">
                <div className="grid grid-cols-3 gap-1.5 w-36 touch-none select-none">
                  <div />
                  <button
                    onPointerDown={() => holdDpad('arrowup', true)}
                    onPointerUp={() => holdDpad('arrowup', false)}
                    onPointerLeave={() => holdDpad('arrowup', false)}
                    onPointerCancel={() => holdDpad('arrowup', false)}
                    className="h-11 bg-slate-900/90 active:bg-slate-700 border border-slate-600 rounded-xl text-base font-bold touch-none"
                  >
                    ▲
                  </button>
                  <div />
                  <button
                    onPointerDown={() => holdDpad('arrowleft', true)}
                    onPointerUp={() => holdDpad('arrowleft', false)}
                    onPointerLeave={() => holdDpad('arrowleft', false)}
                    onPointerCancel={() => holdDpad('arrowleft', false)}
                    className="h-11 bg-slate-900/90 active:bg-slate-700 border border-slate-600 rounded-xl text-base font-bold touch-none"
                  >
                    ◀
                  </button>
                  <button
                    onPointerDown={() => holdDpad('arrowdown', true)}
                    onPointerUp={() => holdDpad('arrowdown', false)}
                    onPointerLeave={() => holdDpad('arrowdown', false)}
                    onPointerCancel={() => holdDpad('arrowdown', false)}
                    className="h-11 bg-slate-900/90 active:bg-slate-700 border border-slate-600 rounded-xl text-base font-bold touch-none"
                  >
                    ▼
                  </button>
                  <button
                    onPointerDown={() => holdDpad('arrowright', true)}
                    onPointerUp={() => holdDpad('arrowright', false)}
                    onPointerLeave={() => holdDpad('arrowright', false)}
                    onPointerCancel={() => holdDpad('arrowright', false)}
                    className="h-11 bg-slate-900/90 active:bg-slate-700 border border-slate-600 rounded-xl text-base font-bold touch-none"
                  >
                    ▶
                  </button>
                </div>
                <div className="flex flex-col gap-2">
                  <button onClick={handleActionPress} className="px-4 py-3 bg-amber-500 text-slate-950 font-bold rounded-xl text-xs">
                    {tr('dock.action')}
                  </button>
                  {hasBike && !zone.isInterior && (
                    <button
                      onClick={() => {
                        sound.playClick();
                        setMountMode((prev) => (prev === 'bike' ? 'walk' : 'bike'));
                      }}
                      className="px-4 py-2.5 bg-slate-800 border border-slate-600 text-slate-100 font-bold rounded-xl text-xs"
                    >
                      🚲 Bike
                    </button>
                  )}
                  <button
                    onClick={() => {
                      holdDpad('arrowup', false);
                      holdDpad('arrowdown', false);
                      holdDpad('arrowleft', false);
                      holdDpad('arrowright', false);
                      setMobileUiOpen(false);
                    }}
                    className="px-3 py-2 bg-slate-900/90 border border-slate-600 text-slate-300 font-bold rounded-xl text-xs"
                    aria-label={uiLang === 'en' ? 'Collapse controls' : 'Recolher controles'}
                  >
                    ▶◀ {tr('dock.collapse')}
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => {
                  // Deslize (arrastar o dedo) já abriu: ignora o clique em seguida
                  const sw = touchSwipeRef.current;
                  if (sw && Date.now() - sw.t < 350) return;
                  setMobileUiOpen(true);
                }}
                onPointerDown={(e) => {
                  touchSwipeRef.current = { x: e.clientX, t: Date.now() };
                }}
                onPointerUp={(e) => {
                  const sw = touchSwipeRef.current;
                  if (sw && e.clientX - sw.x > 24) {
                    setMobileUiOpen(true);
                    touchSwipeRef.current = { x: e.clientX, t: Date.now() };
                  }
                }}
                className="h-12 w-9 rounded-r-2xl bg-slate-950/85 border border-l-0 border-slate-600/80 text-amber-300 font-black shadow-xl backdrop-blur-md active:bg-slate-800 touch-none select-none"
                aria-label={uiLang === 'en' ? 'Show touch controls' : 'Mostrar controles touch'}
                title={uiLang === 'en' ? 'Touch controls — tap or swipe' : 'Controles touch — toque ou deslize'}
              >
                ▶
              </button>
            )}
          </div>
          )}

          <div
            className={`flex items-center gap-1 bg-slate-950/92 border border-slate-700/80 rounded-xl p-1.5 shadow-xl flex-wrap ${showTouchControls && !touchUiOpen ? 'hidden' : ''}`}
          >
            <button
              onClick={() => { sound.playClick(); onOpenModal('fly_map'); }}
              title={uiLang === 'en' ? `Regional Map [${formatKeyLabel(settings.overworldHotkeys.map)}]` : `Mapa Regional [${formatKeyLabel(settings.overworldHotkeys.map)}]`}
              className="min-w-11 min-h-11 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/60 text-xs font-semibold text-sky-300 flex items-center gap-1.5 transition cursor-pointer"
            >
              <MapIcon className="w-3.5 h-3.5" /> <span className="hidden xl:inline">{tr('dock.map')} [{formatKeyLabel(settings.overworldHotkeys.map)}]</span>
            </button>
            <button
              onClick={() => { sound.playClick(); onOpenModal('team'); }}
              title={uiLang === 'en' ? 'Active Team (use the PC at the Pokémon Center to store/retrieve Pokémon)' : 'Equipe Ativa (use o PC no Centro Pokémon para guardar/retirar Pokémon)'}
              className="min-w-11 min-h-11 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/60 text-xs font-semibold text-white flex items-center gap-1.5 transition cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-amber-400" /> <span className="hidden xl:inline">{tr('dock.team')}</span>
            </button>
            <button
              onClick={() => { sound.playClick(); onOpenSocialPanel?.(); }}
              title={uiLang === 'en' ? 'Social: online players and friends (Trading)' : 'Social: jogadores online e amigos (Trading)'}
              className="min-w-11 min-h-11 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/60 text-xs font-semibold text-white flex items-center gap-1.5 transition cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-400" /> <span className="hidden xl:inline">{tr('dock.social')}</span>
            </button>
            <button
              onClick={() => { sound.playClick(); onOpenModal('bag'); }}
              title={uiLang === 'en' ? `Inventory [${formatKeyLabel(settings.overworldHotkeys.bag)}]` : `Inventário [${formatKeyLabel(settings.overworldHotkeys.bag)}]`}
              className="min-w-11 min-h-11 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/60 text-xs font-semibold text-white flex items-center gap-1.5 transition cursor-pointer"
            >
              <Backpack className="w-3.5 h-3.5 text-cyan-400" /> <span className="hidden xl:inline">{tr('dock.bag')} [{formatKeyLabel(settings.overworldHotkeys.bag)}]</span>
            </button>
            <button
              onClick={() => { sound.playClick(); onOpenModal('crafting'); }}
              title={uiLang === 'en' ? 'Forge & Upgrade Rods, Pickaxes and Materials' : 'Forja & Upgrade de Varas, Picaretas e Materiais'}
              className="min-w-11 min-h-11 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/60 text-xs font-semibold text-amber-300 flex items-center gap-1.5 transition cursor-pointer"
            >
              <Hammer className="w-3.5 h-3.5" /> <span className="hidden xl:inline">{tr('dock.forge')}</span>
            </button>
            <button
              onClick={() => { sound.playClick(); onOpenModal('pokedex'); }}
              title={uiLang === 'en' ? 'Pokédex' : 'Pokédex'}
              className="min-w-11 min-h-11 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/60 text-xs font-semibold text-white flex items-center gap-1.5 transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-rose-400" /> <span className="hidden xl:inline">Dex</span>
            </button>
            <button
              onClick={() => { sound.playClick(); onOpenModal('pvp'); }}
              title={uiLang === 'en' ? 'Ranked PvP Arena' : 'Arena PvP Ranqueada'}
              className="min-w-11 min-h-11 px-3 rounded-lg bg-gradient-to-r from-red-600 to-rose-600 hover:brightness-110 text-xs font-bold text-white flex items-center gap-1.5 transition cursor-pointer shadow"
            >
              <Swords className="w-3.5 h-3.5" /> <span>PvP</span>
            </button>
            <button
              onClick={() => { sound.playClick(); onOpenModal('events'); }}
              title={uiLang === 'en' ? 'Seasonal Events & Raids' : 'Eventos & Raids Sazonais'}
              className="min-w-11 min-h-11 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/60 text-xs font-semibold text-orange-300 flex items-center gap-1.5 transition cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5" /> <span className="hidden xl:inline">{tr('dock.events')}</span>
            </button>
            <button
              onClick={() => { sound.playClick(); onOpenModal('profile'); }}
              title={uiLang === 'en' ? 'Profile & Badges' : 'Perfil & Insígnias'}
              className="min-w-11 min-h-11 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/60 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition cursor-pointer"
            >
              <User className="w-3.5 h-3.5" /> <span className="hidden xl:inline">{tr('dock.profile')}</span>
            </button>
            <button
              onClick={() => { sound.playClick(); onOpenModal('options'); }}
              title={uiLang === 'en' ? 'Options & Hotkeys' : 'Opções & Hotkeys'}
              className="min-w-11 min-h-11 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/60 text-xs font-semibold text-amber-300 flex items-center gap-1.5 transition cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" /> <span className="hidden xl:inline">{tr('dock.options')}</span>
            </button>
            <AudioControlButton placement="up" align="right" />
          </div>
        </div>

        {contextHint && !dialogue && (
          <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
            <button
              onClick={handleActionPress}
              className="px-4 py-2 bg-slate-950/92 border border-amber-400/70 rounded-xl text-xs font-semibold text-amber-300 shadow-2xl cursor-pointer hover:bg-slate-900"
            >
              {contextHint}
            </button>
            {hasRod && hasSurf && (contextHint.includes('Pescar') || contextHint.includes('Fish')) && (
              <button
                onClick={() => tryFishFacingOrCurrent(true)}
                className="px-3 py-2 bg-sky-600 hover:bg-sky-500 border border-sky-300/60 rounded-xl text-xs font-bold text-white shadow-2xl cursor-pointer"
              >
                {uiLang === 'en' ? `🎣 Fish [${formatKeyLabel(settings.overworldHotkeys.fish)}]` : `🎣 Pescar [${formatKeyLabel(settings.overworldHotkeys.fish)}]`}
              </button>
            )}
          </div>
        )}

        {/* Espaço reservado à direita (nome do lugar foi pro topo; aqui fica livre pro botão do chat) */}
        <div className="pointer-events-none hidden md:block w-44 shrink-0" aria-hidden="true" />
      </div>

      {dialogue && (
        <div
          onClick={() => { sound.playClick(); onAdvanceDialogue(); }}
          className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 max-w-2xl w-[92%] bg-slate-950/95 border-2 border-amber-400 rounded-2xl p-5 shadow-2xl cursor-pointer"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-display font-bold text-amber-400">{uiLang === 'en' ? translateDataLine(dialogue.speaker) : dialogue.speaker}</span>
            <span className="text-[11px] font-mono text-slate-400">
              {dialogue.index + 1} / {dialogue.lines.length} · {uiLang === 'en' ? 'Tap or [Space]' : 'Toque ou [Espaço]'}
            </span>
          </div>
          <p className="text-sm sm:text-base text-slate-100 leading-relaxed">{uiLang === 'en' ? translateDataLine(dialogue.lines[dialogue.index]) : dialogue.lines[dialogue.index]}</p>
        </div>
      )}
    </div>
  );
};
