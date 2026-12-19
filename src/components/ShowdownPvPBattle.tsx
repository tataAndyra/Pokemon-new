import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  isMoveCompatibleWithZCrystal,
  resolveZMoveForMove,
  resolveZMoveForSet,
} from '../data/pokemonData';
import { canPokemonMegaEvolve, getTypeEffectiveness, isZCrystalItem, TYPE_COLORS } from '../data/typeChart';
import type { ElementType, SpriteMode, TrainerCustomization } from '../types/game';
import type {
  PvpBattleAction,
  PvpBattleLogEntry,
  PvpPokemonView,
  PvpRoomStateView,
  PvpSideView,
  PvpStatStages,
  PvpTurnAnimationEvent,
} from '../types/pvp';
import { sound } from '../utils/audio';
import { getHpBarGradient, getMoveButtonStyle, getStatusUi } from '../utils/battleUi';
import {
  getArenaBgUrl,
  isBattleBackgroundReady,
  markBattleBackgroundReady,
  preloadBattleBackground,
} from '../utils/battleBackgrounds';
import { getBattlePlatformWidth } from '../utils/pokemonScale';
import { getPokemonFallbackUrl, getPokemonSpriteUrl, shouldFlipPlayerSprite } from '../utils/sprites';
import { loadSpriteMetrics } from '../utils/spriteBounds';
import { BattlePlatform, GroundedBattleSprite } from './BattleScreen';
import { type ActiveEntryThrow, PvpEntryCanvas } from './PvpEntryCanvas';
import { type ActiveVfxEffect, PvpMoveVfx } from './PvpMoveVfx';
import { PvpFieldHazards } from './PvpFieldHazards';
import { PvpWeatherOverlay } from './PvpWeatherOverlay';
import {
  Clock,
  Cloud,
  CloudRain,
  Eye,
  Flag,
  Flame,
  Languages,
  Leaf,
  Lock,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Send,
  Settings,
  Shield,
  Snowflake,
  Sparkles,
  Sun,
  Swords,
  Trophy,
  Wind,
  Zap,
} from 'lucide-react';
import { AudioControlButton } from './AudioControlButton';
import { OptionsModal } from './OptionsModal';
import {
  CHAT_LANGUAGES,
  ChatLanguageCode,
  formatKeyLabel,
  matchesHotkey,
  updateGameSettings,
  useGameSettings,
} from '../utils/settings';
import { useAutoTranslatedTexts } from '../utils/chatTranslation';
import { useUiLanguage } from '../utils/i18n';

interface Props {
  room: PvpRoomStateView;
  spriteMode?: SpriteMode;
  customization?: TrainerCustomization;
  onAction: (action: PvpBattleAction) => void;
  onChat: (text: string) => void;
  onRematch: () => void;
  onLeave: () => void;
}

const FORMAT_LABELS: Record<PvpRoomStateView['format'], string> = {
  ou: 'OU Competitivo Nv.100',
  ubers: 'Ubers Nv.100',
  uu: 'UU Competitivo Nv.100',
  ru: 'RU Competitivo Nv.100',
  nu: 'NU Competitivo Nv.100',
  lc: 'Little Cup (LC) Nv.5',
  doubles: 'Doubles 6v6 Nv.100',
  random: 'Random Battle Nv.100',
};

const FORMAT_LABELS_EN: Record<PvpRoomStateView['format'], string> = {
  ou: 'OU Competitive Lv.100',
  ubers: 'Ubers Lv.100',
  uu: 'UU Competitive Lv.100',
  ru: 'RU Competitive Lv.100',
  nu: 'NU Competitive Lv.100',
  lc: 'Little Cup (LC) Lv.5',
  doubles: 'Doubles 6v6 Lv.100',
  random: 'Random Battle Lv.100',
};

const spriteUrlFor = (
  mon: PvpPokemonView,
  mode: SpriteMode = '3d_showdown',
  side: 'front' | 'back' = 'front'
) =>
  getPokemonSpriteUrl(mon.speciesId, {
    mode,
    shiny: mon.shiny,
    side,
    formId: mon.formId,
    isMega: mon.isMega,
    megaName: mon.megaName,
    heldItem: mon.heldItem,
  });

const fallbackUrlFor = (mon: PvpPokemonView) =>
  getPokemonFallbackUrl(mon.speciesId, mon.shiny, {
    formId: mon.formId,
    isMega: mon.isMega,
    megaName: mon.megaName,
    heldItem: mon.heldItem,
  });

const cloneSideView = (s: PvpSideView): PvpSideView => ({
  ...s,
  team: s.team.map((m) => ({
    ...m,
    types: [...m.types] as [ElementType, ElementType?],
    megaTypes: m.megaTypes ? ([...m.megaTypes] as [ElementType, ElementType?]) : undefined,
    stages: m.stages ? { ...m.stages } : undefined,
    moves: m.moves ? m.moves.map((mv) => ({ ...mv })) : undefined,
    revealedMoves: m.revealedMoves ? [...m.revealedMoves] : undefined,
  })),
});

const cloneRoomView = (r: PvpRoomStateView): PvpRoomStateView => ({
  ...r,
  p1: cloneSideView(r.p1),
  p2: cloneSideView(r.p2),
  logs: [...r.logs],
  chat: [...r.chat],
  events: [...r.events],
  rematchRequested: { ...r.rematchRequested },
  eloChange: r.eloChange ? { ...r.eloChange } : undefined,
});

const formatStageBadges = (mon?: PvpPokemonView, lang: 'pt' | 'en' = 'pt'): { label: string; positive: boolean }[] => {
  if (!mon) return [];
  const stages: PvpStatStages = mon.stages || {
    atk: mon.atkStage || 0,
    def: 0,
    spa: 0,
    spd: 0,
    spe: 0,
  };
  const keys: { key: keyof PvpStatStages; label: string }[] = [
    { key: 'atk', label: 'ATK' },
    { key: 'def', label: 'DEF' },
    { key: 'spa', label: 'SPA' },
    { key: 'spd', label: 'SPD' },
    { key: 'spe', label: 'SPE' },
  ];
  const badges = keys
    .filter(({ key }) => stages[key] !== 0)
    .map(({ key, label }) => {
      const val = stages[key] || 0;
      return {
        label: `${val > 0 ? `+${val}` : val} ${label}`,
        positive: val > 0,
      };
    });
  if (mon.confusedTurns) badges.push({ label: (lang === 'en' ? 'CONFUSION' : 'CONFUSÃO'), positive: false });
  if (mon.seededBySide) badges.push({ label: (lang === 'en' ? 'SEEDED' : 'SEMENTE'), positive: false });
  if (mon.rampageMoveId) badges.push({ label: (lang === 'en' ? 'RAMPAGE' : 'FÚRIA'), positive: false });
  return badges;
};

const eventDurationMs = (ev: PvpTurnAnimationEvent, isOpening = false): number => {
  switch (ev.kind) {
    case 'switch':
      return isOpening ? 660 : 940;
    case 'mega':
      return 1520;
    case 'transform':
      return 1160;
    case 'zmove':
      return 1080;
    case 'hazard':
      return 820;
    case 'attack':
      return ev.moveId?.startsWith('z_') || /\(Z\)/i.test(ev.moveName || '') ? 1360 : 1040;
    case 'status':
      return ev.damage ? 860 : 760;
    case 'heal':
      return 780;
    case 'buff':
      return 780;
    case 'protect':
      return 760;
    case 'faint':
      return 880;
    case 'miss':
      return ev.moveName && ev.side !== ev.targetSide ? 880 : 680;
    default:
      return 760;
  }
};

const TeamPips: React.FC<{ team: PvpPokemonView[]; activeIdx: number; alignRight?: boolean }> = ({
  team,
  activeIdx,
  alignRight,
}) => (
  <div className={`flex items-center gap-1 ${alignRight ? 'justify-end' : 'justify-start'}`}>
    {team.map((mon, idx) => {
      const alive = mon.hp > 0;
      const isCurrent = idx === activeIdx;
      return (
        <span
          key={mon.uid}
          title={`${mon.name} (${mon.hp}/${mon.maxHp} HP)`}
          className={`w-2.5 h-2.5 rounded-full border transition ${
            !alive
              ? 'bg-slate-800 border-slate-600 opacity-45'
              : mon.status === 'freeze'
              ? 'bg-cyan-300 border-cyan-100'
              : mon.status !== 'none'
              ? 'bg-amber-400 border-amber-200'
              : isCurrent
              ? 'bg-emerald-400 border-white ring-1 ring-emerald-300'
              : 'bg-rose-500 border-rose-200/80'
          }`}
        />
      );
    })}
  </div>
);

export const ShowdownPvPBattle: React.FC<Props> = ({
  room,
  spriteMode = '3d_showdown',
  customization: _customization,
  onAction,
  onChat,
  onRematch,
  onLeave,
}) => {
  const [displayRoom, setDisplayRoom] = useState<PvpRoomStateView>(() => cloneRoomView(room));
  const [isPlayingEvents, setIsPlayingEvents] = useState(false);
  const [activeBanner, setActiveBanner] = useState<string | null>(null);
  const [activeVfx, setActiveVfx] = useState<ActiveVfxEffect | null>(null);
  const [switchAnimSide, setSwitchAnimSide] = useState<'me' | 'opp' | null>(null);
  const [myOnField, setMyOnField] = useState<boolean>(() => room.phase !== 'team_preview');
  const [oppOnField, setOppOnField] = useState<boolean>(() => room.phase !== 'team_preview');
  const [selectedSlot, setSelectedSlot] = useState<0 | 1>(0);
  const [submittedSlots, setSubmittedSlots] = useState<boolean[]>([false, false]);
  const [pendingTargetPick, setPendingTargetPick] = useState<{ moveIndex: number; useZ: boolean; mega: boolean } | null>(null);
  const [bringSel, setBringSel] = useState<number[]>([]);
  const [mySpawnPop, setMySpawnPop] = useState(false);
  const [oppSpawnPop, setOppSpawnPop] = useState(false);
  const [entryThrow, setEntryThrow] = useState<ActiveEntryThrow | null>(null);

  const isSpectator = displayRoom.mySide === 'spectator';
  const mySideKey: 'p1' | 'p2' = displayRoom.mySide === 'p2' ? 'p2' : 'p1';
  const oppSideKey: 'p1' | 'p2' = mySideKey === 'p1' ? 'p2' : 'p1';

  const me: PvpSideView = displayRoom[mySideKey];
  const opp: PvpSideView = displayRoom[oppSideKey];

  const isDoublesRoom = displayRoom.format === 'doubles';
  const myActiveBase = me.team[me.activeIdx] || me.team[0];
  const myActive2Mon = isDoublesRoom && me.active2Idx != null && me.active2Idx >= 0 ? me.team[me.active2Idx] : undefined;
  const myActive = isDoublesRoom && selectedSlot === 1 && myActive2Mon ? myActive2Mon : myActiveBase;
  const mySecondMon = isDoublesRoom ? (selectedSlot === 1 ? myActiveBase : myActive2Mon) : undefined;
  const oppActive = opp.team[opp.activeIdx] || opp.team[0];
  const oppActive2Mon = isDoublesRoom && opp.active2Idx != null && opp.active2Idx >= 0 ? opp.team[opp.active2Idx] : undefined;

  // Reset de submissões por turno / fase de reposição (dobles)
  useEffect(() => {
    if (!isDoublesRoom) return;
    setSubmittedSlots([false, false]);
    setPendingTargetPick(null);
    if (displayRoom.phase === 'forced_switch') {
      const needed = me.needsSwitchSlots ?? [];
      setSelectedSlot((needed[0] as 0 | 1) ?? 0);
    } else {
      setSelectedSlot(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayRoom.turn, displayRoom.phase, isDoublesRoom]);

  const myIsMega = Boolean(myActive?.isMega ?? me.isMega);
  const oppIsMega = Boolean(oppActive?.isMega ?? opp.isMega);

  const myActiveTypes: [ElementType, ElementType?] =
    myIsMega && myActive?.megaTypes ? myActive.megaTypes : myActive?.types || ['Normal'];
  const oppActiveTypes: [ElementType, ElementType?] =
    oppIsMega && oppActive?.megaTypes ? oppActive.megaTypes : oppActive?.types || ['Normal'];
  const oppActive2 = isDoublesRoom && opp.active2Idx != null && opp.active2Idx >= 0 ? opp.team[opp.active2Idx] : undefined;
  const oppActive2Types: [ElementType, ElementType?] | null =
    oppActive2 && oppActive2.hp > 0 ? (oppActive2.isMega && oppActive2.megaTypes ? oppActive2.megaTypes : oppActive2.types || ['Normal']) : null;

  const settings = useGameSettings();
  const uiLang = useUiLanguage();
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [megaArmed, setMegaArmed] = useState(false);
  const [zArmed, setZArmed] = useState(false);
  const [confirmForfeit, setConfirmForfeit] = useState(false);
  const [chatText, setChatText] = useState('');
  const [rightTab, setRightTab] = useState<'log' | 'intel' | 'chat'>('log');
  const [showOriginalChatMap, setShowOriginalChatMap] = useState<Record<string, boolean>>({});
  const pvpChatTexts = useMemo(() => displayRoom.chat.map((c) => c.text), [displayRoom.chat]);
  const {
    getTranslation: getPvpChatTranslation,
    translating: pvpChatTranslating,
    translatorWarning: pvpTranslatorWarning,
    retryPending: retryPvpTranslation,
  } = useAutoTranslatedTexts(
    pvpChatTexts,
    settings.chatLanguage,
    settings.chatAutoTranslate && rightTab === 'chat'
  );
  const [now, setNow] = useState(() => Date.now());
  const pvpArenaBgUrl = getArenaBgUrl('arena');
  const [arenaImgError, setArenaImgError] = useState(false);
  const [arenaBgLoaded, setArenaBgLoaded] = useState<boolean>(() => isBattleBackgroundReady(pvpArenaBgUrl));

  useEffect(() => {
    setArenaImgError(false);
    if (isBattleBackgroundReady(pvpArenaBgUrl)) {
      setArenaBgLoaded(true);
      return;
    }
    setArenaBgLoaded(false);
    let active = true;
    preloadBattleBackground(pvpArenaBgUrl).then((ok) => {
      if (active && ok) setArenaBgLoaded(true);
    });
    const fallbackTimer = window.setTimeout(() => {
      if (active) setArenaBgLoaded(true);
    }, 2500);
    return () => {
      active = false;
      window.clearTimeout(fallbackTimer);
    };
  }, [pvpArenaBgUrl]);

  const stageVisualReady = arenaBgLoaded || arenaImgError;

  const [myHitFlash, setMyHitFlash] = useState(false);
  const [oppHitFlash, setOppHitFlash] = useState(false);
  const [myMorphFlash, setMyMorphFlash] = useState(false);
  const [oppMorphFlash, setOppMorphFlash] = useState(false);
  const [myLunge, setMyLunge] = useState(false);
  const [oppLunge, setOppLunge] = useState(false);
  const [myFaintAnim, setMyFaintAnim] = useState(false);
  const [oppFaintAnim, setOppFaintAnim] = useState(false);
  const [screenShake, setScreenShake] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const mySpriteRef = useRef<HTMLDivElement | null>(null);
  const oppSpriteRef = useRef<HTMLDivElement | null>(null);
  const logBottomRef = useRef<HTMLDivElement | null>(null);
  const initializedRef = useRef(false);
  const prevRoomRef = useRef<PvpRoomStateView>(cloneRoomView(room));
  const latestRoomRef = useRef<PvpRoomStateView>(room);
  latestRoomRef.current = room;
  const isPlayingEventsRef = useRef(false);
  const lastBatchKeyRef = useRef<string>('');
  const queuedRoomsRef = useRef<PvpRoomStateView[]>([]);
  const vfxIdRef = useRef(0);
  const playbackTimeoutsRef = useRef<number[]>([]);
  const [stageSize, setStageSize] = useState({ width: 820, height: 390 });
  const [spriteAnchors, setSpriteAnchors] = useState({
    my: { x: 170, y: 270 },
    opp: { x: 590, y: 215 },
  });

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

  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const stageRect = stageEl.getBoundingClientRect();
    if (stageRect.width <= 0 || stageRect.height <= 0) return;

    const myRect = mySpriteRef.current?.getBoundingClientRect();
    const oppRect = oppSpriteRef.current?.getBoundingClientRect();

    setSpriteAnchors({
      my: myRect && myRect.width > 0
        ? {
            x: myRect.left - stageRect.left + myRect.width * 0.5,
            y: myRect.top - stageRect.top + myRect.height * 0.52,
          }
        : { x: stageRect.width * 0.21, y: stageRect.height * 0.69 },
      opp: oppRect && oppRect.width > 0
        ? {
            x: oppRect.left - stageRect.left + oppRect.width * 0.5,
            y: oppRect.top - stageRect.top + oppRect.height * 0.52,
          }
        : { x: stageRect.width * 0.72, y: stageRect.height * 0.56 },
    });
  }, [stageSize, myActive?.speciesId, myActive?.formId, myIsMega, oppActive?.speciesId, oppActive?.formId, oppIsMega, activeVfx?.id]);

  // Preload Mega & alternate form sprites so transformations swap with zero flicker
  useEffect(() => {
    const preloadOne = (url: string) => {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.src = url;
      void loadSpriteMetrics(url);
    };
    const preloadTeam = (team: PvpPokemonView[], side: 'front' | 'back') => {
      team.forEach((m) => {
        if (m.megaAvailable || /(ite|orb)\b/i.test(m.heldItem || '')) {
          preloadOne(
            getPokemonSpriteUrl(m.speciesId, {
              mode: spriteMode,
              shiny: m.shiny,
              side,
              isMega: true,
              megaName: m.megaName,
              heldItem: m.heldItem,
            })
          );
        }
        if (m.formId) {
          preloadOne(getPokemonSpriteUrl(m.speciesId, { mode: spriteMode, shiny: m.shiny, side, formId: m.formId }));
        }
        if (m.speciesId === 658) {
          preloadOne(getPokemonSpriteUrl(658, { mode: spriteMode, shiny: m.shiny, side, formId: 10117 }));
        }
        if (m.speciesId === 681) {
          preloadOne(getPokemonSpriteUrl(681, { mode: spriteMode, shiny: m.shiny, side, formId: 10026 }));
        }
      });
    };
    const myKey: 'p1' | 'p2' = room.mySide === 'p2' ? 'p2' : 'p1';
    const oppKey: 'p1' | 'p2' = myKey === 'p1' ? 'p2' : 'p1';
    preloadTeam(room[myKey].team, 'back');
    preloadTeam(room[oppKey].team, 'front');
  }, [room.roomId, room.p1.team, room.p2.team, room.mySide, spriteMode]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);

  // Reset mega arm on turn advance or forced switch
  useEffect(() => {
    setMegaArmed(false);
    setConfirmForfeit(false);
  }, [room.turn, room.phase]);

  // Smooth auto-scroll battle log
  useEffect(() => {
    logBottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [displayRoom.logs.length]);

  // Sequential turn-by-turn event playback with FIFO batch queue & live non-combat metadata sync
  useEffect(() => {
    const clearPlaybackTimers = () => {
      playbackTimeoutsRef.current.forEach((id) => clearTimeout(id));
      playbackTimeoutsRef.current = [];
    };

    const syncLiveMetadataOnly = (srcRoom: PvpRoomStateView) => {
      setDisplayRoom((prev) => ({
        ...prev,
        turnDeadline: srcRoom.turnDeadline,
        spectatorCount: srcRoom.spectatorCount,
        chat: [...srcRoom.chat],
        rematchRequested: { ...srcRoom.rematchRequested },
        p1: {
          ...prev.p1,
          readyAction: srcRoom.p1.readyAction,
          connected: srcRoom.p1.connected,
        },
        p2: {
          ...prev.p2,
          readyAction: srcRoom.p2.readyAction,
          connected: srcRoom.p2.connected,
        },
      }));
    };

    const startBatchPlayback = (startSnapshot: PvpRoomStateView, targetRoom: PvpRoomStateView) => {
      clearPlaybackTimers();
      const events = targetRoom.events || [];
      const resolvedMySide: 'p1' | 'p2' = targetRoom.mySide === 'p2' ? 'p2' : 'p1';
      const resolvedOppSide: 'p1' | 'p2' = resolvedMySide === 'p1' ? 'p2' : 'p1';

      if (events.length === 0) {
        if (queuedRoomsRef.current.length > 0) {
          const nextQueued = queuedRoomsRef.current.shift()!;
          startBatchPlayback(cloneRoomView(targetRoom), nextQueued);
          return;
        }
        isPlayingEventsRef.current = false;
        const latest = latestRoomRef.current;
        const inBattleNow = latest.phase !== 'team_preview';
        setDisplayRoom(cloneRoomView(latest));
        setIsPlayingEvents(false);
        setActiveBanner(null);
        setActiveVfx(null);
        setEntryThrow(null);
        setSwitchAnimSide(null);
        setMyMorphFlash(false);
        setOppMorphFlash(false);
        setMyFaintAnim(false);
        setOppFaintAnim(false);
        setMyOnField(inBattleNow);
        setOppOnField(inBattleNow);
        return;
      }

      const isOpeningSeq = startSnapshot.phase === 'team_preview' && targetRoom.phase !== 'team_preview';
      if (isOpeningSeq) {
        startSnapshot.p1.activeIdx = targetRoom.p1.activeIdx;
        startSnapshot.p2.activeIdx = targetRoom.p2.activeIdx;
        startSnapshot.weather = 'none';
        startSnapshot.terrain = 'none';
        setMyOnField(false);
        setOppOnField(false);
        setMySpawnPop(false);
        setOppSpawnPop(false);
        setMyFaintAnim(false);
        setOppFaintAnim(false);
        setEntryThrow(null);
      } else {
        const myCur = startSnapshot[resolvedMySide].team[startSnapshot[resolvedMySide].activeIdx];
        const oppCur = startSnapshot[resolvedOppSide].team[startSnapshot[resolvedOppSide].activeIdx];
        setMyFaintAnim(Boolean(myCur && myCur.hp <= 0));
        setOppFaintAnim(Boolean(oppCur && oppCur.hp <= 0));
      }

      const latestMeta = latestRoomRef.current;
      setDisplayRoom({
        ...startSnapshot,
        phase: isOpeningSeq ? 'battle' : startSnapshot.phase,
        turn: targetRoom.turn,
        turnDeadline: latestMeta.turnDeadline,
        spectatorCount: latestMeta.spectatorCount,
        chat: [...latestMeta.chat],
        rematchRequested: { ...latestMeta.rematchRequested },
        p1: { ...startSnapshot.p1, readyAction: latestMeta.p1.readyAction, connected: latestMeta.p1.connected },
        p2: { ...startSnapshot.p2, readyAction: latestMeta.p2.readyAction, connected: latestMeta.p2.connected },
      });
      isPlayingEventsRef.current = true;
      setIsPlayingEvents(true);

      const timeouts: number[] = [];
      let cursorMs = 50;

      events.forEach((ev) => {
        const stepDur = eventDurationMs(ev, isOpeningSeq);
        const t = window.setTimeout(() => {
          const attackerRel: 'me' | 'opp' = ev.side === resolvedMySide ? 'me' : 'opp';
          const targetKey: 'p1' | 'p2' = ev.targetSide || (ev.side === 'p1' ? 'p2' : 'p1');
          const targetRel: 'me' | 'opp' = targetKey === resolvedMySide ? 'me' : 'opp';

          if (ev.label) setActiveBanner(ev.label);

          if (ev.kind === 'switch') {
            setActiveVfx(null);
            const throwMode: 'opening' | 'switch' = isOpeningSeq ? 'opening' : 'switch';
            const impactDelay = isOpeningSeq ? 440 : 460;

            if (!isOpeningSeq) {
              setSwitchAnimSide(attackerRel);
            }
            if (attackerRel === 'me') setMyFaintAnim(false);
            else setOppFaintAnim(false);

            setEntryThrow({
              id: ++vfxIdRef.current,
              side: attackerRel,
              mode: throwMode,
            });

            timeouts.push(
              window.setTimeout(() => {
                sound.playBallThrow();
                setSwitchAnimSide(null);
                if (attackerRel === 'me') {
                  setMyFaintAnim(false);
                  setMyOnField(true);
                  setMySpawnPop(true);
                  timeouts.push(window.setTimeout(() => setMySpawnPop(false), 360));
                } else {
                  setOppFaintAnim(false);
                  setOppOnField(true);
                  setOppSpawnPop(true);
                  timeouts.push(window.setTimeout(() => setOppSpawnPop(false), 360));
                }
                setDisplayRoom((prev) => {
                  const next = cloneRoomView(prev);
                  const sideObj = next[ev.side];
                  const nextIdx = ev.activeIdxAfter ?? sideObj.activeIdx;
                  sideObj.activeIdx = nextIdx;
                  sideObj.needsSwitch = false;
                  const mon = sideObj.team[nextIdx];
                  if (mon) {
                    if (ev.hpAfter !== undefined) mon.hp = ev.hpAfter;
                    if (ev.statusAfter !== undefined) mon.status = ev.statusAfter;
                    if (ev.isMegaAfter !== undefined) mon.isMega = ev.isMegaAfter;
                    if (ev.formIdAfter !== undefined) mon.formId = ev.formIdAfter;
                    if (ev.formNameAfter !== undefined) mon.formName = ev.formNameAfter;
                    if (ev.typesAfter !== undefined) mon.types = [...ev.typesAfter];
                    mon.stages = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
                    mon.atkStage = 0;
                  }
                  sideObj.isMega = Boolean(ev.isMegaAfter ?? mon?.isMega);
                  if (ev.weatherAfter !== undefined) next.weather = ev.weatherAfter;
                  if (ev.terrainAfter !== undefined) next.terrain = ev.terrainAfter;
                  return next;
                });
              }, impactDelay)
            );
          } else if (ev.kind === 'mega') {
            sound.playShiny();
            if (attackerRel === 'me') {
              setMyMorphFlash(true);
              timeouts.push(window.setTimeout(() => setMyMorphFlash(false), 1160));
            } else {
              setOppMorphFlash(true);
              timeouts.push(window.setTimeout(() => setOppMorphFlash(false), 1160));
            }
            setActiveVfx({
              id: ++vfxIdRef.current,
              event: ev,
              attackerSide: attackerRel,
              targetSide: attackerRel,
            });
            timeouts.push(
              window.setTimeout(() => {
                setDisplayRoom((prev) => {
                  const next = cloneRoomView(prev);
                  const sideObj = next[ev.side];
                  sideObj.isMega = true;
                  sideObj.megaUsed = true;
                  const mon = sideObj.team[sideObj.activeIdx];
                  if (mon) {
                    mon.isMega = true;
                    if (ev.formIdAfter !== undefined) mon.formId = ev.formIdAfter;
                    if (ev.formNameAfter !== undefined) mon.formName = ev.formNameAfter;
                    if (ev.typesAfter !== undefined) mon.types = [...ev.typesAfter];
                  }
                  if (ev.weatherAfter !== undefined) next.weather = ev.weatherAfter;
                  if (ev.terrainAfter !== undefined) next.terrain = ev.terrainAfter;
                  return next;
                });
              }, 520)
            );
          } else if (ev.kind === 'transform') {
            sound.playShiny();
            if (attackerRel === 'me') {
              setMyMorphFlash(true);
              timeouts.push(window.setTimeout(() => setMyMorphFlash(false), 960));
            } else {
              setOppMorphFlash(true);
              timeouts.push(window.setTimeout(() => setOppMorphFlash(false), 960));
            }
            setActiveVfx({
              id: ++vfxIdRef.current,
              event: ev,
              attackerSide: attackerRel,
              targetSide: attackerRel,
            });
            timeouts.push(
              window.setTimeout(() => {
                setDisplayRoom((prev) => {
                  const next = cloneRoomView(prev);
                  const sideObj = next[ev.side];
                  const mon = sideObj.team[sideObj.activeIdx];
                  if (mon) {
                    if (ev.formIdAfter !== undefined) mon.formId = ev.formIdAfter;
                    if (ev.formNameAfter !== undefined) mon.formName = ev.formNameAfter;
                    if (ev.typesAfter !== undefined) mon.types = [...ev.typesAfter];
                  }
                  if (ev.weatherAfter !== undefined) next.weather = ev.weatherAfter;
                  if (ev.terrainAfter !== undefined) next.terrain = ev.terrainAfter;
                  return next;
                });
              }, 440)
            );
          } else if (ev.kind === 'zmove') {
            sound.playZMove();
            setActiveVfx({
              id: ++vfxIdRef.current,
              event: ev,
              attackerSide: attackerRel,
              targetSide: targetRel,
            });
          } else if (ev.kind === 'attack') {
            const isZAttack = Boolean(ev.moveId?.startsWith('z_') || /\(Z\)/i.test(ev.moveName || ''));
            if (attackerRel === 'me') {
              setMyLunge(true);
              timeouts.push(window.setTimeout(() => setMyLunge(false), isZAttack ? 460 : 360));
            } else {
              setOppLunge(true);
              timeouts.push(window.setTimeout(() => setOppLunge(false), isZAttack ? 460 : 360));
            }

            const curAttackVfxId = ++vfxIdRef.current;
            setActiveVfx({
              id: curAttackVfxId,
              event: ev,
              attackerSide: attackerRel,
              targetSide: targetRel,
            });
            timeouts.push(
              window.setTimeout(() => {
                setActiveVfx((prev) => (prev?.id === curAttackVfxId ? null : prev));
              }, isZAttack ? 1300 : 940)
            );

            const hitDelay = isZAttack ? 520 : ev.moveCategory === 'physical' ? 280 : 380;
            timeouts.push(
              window.setTimeout(() => {
                if ((ev.eff ?? 1) > 0) {
                  if (isZAttack) {
                    setScreenShake(true);
                    timeouts.push(window.setTimeout(() => setScreenShake(false), 520));
                  }
                  if (targetRel === 'me') {
                    setMyHitFlash(true);
                    timeouts.push(window.setTimeout(() => setMyHitFlash(false), isZAttack ? 460 : 360));
                  } else {
                    setOppHitFlash(true);
                    timeouts.push(window.setTimeout(() => setOppHitFlash(false), isZAttack ? 460 : 360));
                  }
                  if (isZAttack || (ev.eff ?? 1) >= 2) sound.playSuperEffective();
                  else sound.playHit();
                } else {
                  sound.playClick();
                }

                setDisplayRoom((prev) => {
                  const next = cloneRoomView(prev);
                  if (ev.hpAfter !== undefined) {
                    const defSideObj = next[targetKey];
                    const defMon = defSideObj.team[defSideObj.activeIdx];
                    if (defMon) defMon.hp = ev.hpAfter!;
                  }
                  if (ev.clearHazardSide === 'both') {
                    next.p1.stealthRock = false;
                    next.p1.spikes = 0;
                    next.p1.toxicSpikes = 0;
                    next.p1.stickyWeb = false;
                    next.p2.stealthRock = false;
                    next.p2.spikes = 0;
                    next.p2.toxicSpikes = 0;
                    next.p2.stickyWeb = false;
                  } else if (ev.clearHazardSide === 'p1') {
                    next.p1.stealthRock = false;
                    next.p1.spikes = 0;
                    next.p1.toxicSpikes = 0;
                    next.p1.stickyWeb = false;
                  } else if (ev.clearHazardSide === 'p2') {
                    next.p2.stealthRock = false;
                    next.p2.spikes = 0;
                    next.p2.toxicSpikes = 0;
                    next.p2.stickyWeb = false;
                  }
                  if (ev.weatherAfter !== undefined) next.weather = ev.weatherAfter;
                  if (ev.terrainAfter !== undefined) next.terrain = ev.terrainAfter;
                  return next;
                });
              }, hitDelay)
            );
          } else if (ev.kind === 'hazard') {
            sound.playHit();
            setActiveVfx({
              id: ++vfxIdRef.current,
              event: ev,
              attackerSide: attackerRel,
              targetSide: targetRel,
            });
            timeouts.push(
              window.setTimeout(() => {
                if (ev.hpAfter !== undefined && ev.damage) {
                  if (targetRel === 'me') {
                    setMyHitFlash(true);
                    timeouts.push(window.setTimeout(() => setMyHitFlash(false), 300));
                  } else {
                    setOppHitFlash(true);
                    timeouts.push(window.setTimeout(() => setOppHitFlash(false), 300));
                  }
                }
                setDisplayRoom((prev) => {
                  const next = cloneRoomView(prev);
                  const tSide = next[targetKey];
                  if (ev.stealthRockTarget) tSide.stealthRock = true;
                  if (ev.spikesLayersTarget !== undefined) tSide.spikes = ev.spikesLayersTarget;
                  if (ev.toxicSpikesLayersTarget !== undefined) tSide.toxicSpikes = ev.toxicSpikesLayersTarget;
                  if (ev.stickyWebTarget) tSide.stickyWeb = true;
                  if (ev.hpAfter !== undefined) {
                    const tMon = tSide.team[tSide.activeIdx];
                    if (tMon) tMon.hp = ev.hpAfter;
                  }
                  if (ev.stagesAfter) {
                    const tMon = tSide.team[tSide.activeIdx];
                    if (tMon) {
                      tMon.stages = { ...ev.stagesAfter };
                      tMon.atkStage = ev.stagesAfter.atk;
                    }
                  }
                  return next;
                });
              }, 260)
            );
          } else if (ev.kind === 'heal') {
            sound.playHeal();
            setActiveVfx({
              id: ++vfxIdRef.current,
              event: ev,
              attackerSide: targetRel,
              targetSide: targetRel,
            });
            timeouts.push(
              window.setTimeout(() => {
                setDisplayRoom((prev) => {
                  const next = cloneRoomView(prev);
                  const tSide = next[targetKey];
                  const tMon = tSide.team[tSide.activeIdx];
                  if (tMon && ev.hpAfter !== undefined) tMon.hp = ev.hpAfter;
                  return next;
                });
              }, 220)
            );
          } else if (ev.kind === 'buff') {
            sound.playClick();
            setActiveVfx({
              id: ++vfxIdRef.current,
              event: ev,
              attackerSide: attackerRel,
              targetSide: targetRel,
            });
            if (ev.stagesAfter || ev.clearHazardSide || ev.moveId === 'defog' || ev.weatherAfter !== undefined || ev.terrainAfter !== undefined) {
              timeouts.push(
                window.setTimeout(() => {
                  setDisplayRoom((prev) => {
                    const next = cloneRoomView(prev);
                    if (ev.stagesAfter) {
                      const tSide = next[targetKey];
                      const tMon = tSide.team[tSide.activeIdx];
                      if (tMon) {
                        tMon.stages = { ...ev.stagesAfter };
                        tMon.atkStage = ev.stagesAfter.atk;
                      }
                    }
                    if (ev.clearToxicSpikesOnly && ev.clearHazardSide) {
                      if (ev.clearHazardSide === 'p1' || ev.clearHazardSide === 'both') next.p1.toxicSpikes = 0;
                      if (ev.clearHazardSide === 'p2' || ev.clearHazardSide === 'both') next.p2.toxicSpikes = 0;
                    } else if (ev.clearHazardSide === 'both' || ev.moveId === 'defog') {
                      next.p1.stealthRock = false;
                      next.p1.spikes = 0;
                      next.p1.toxicSpikes = 0;
                      next.p1.stickyWeb = false;
                      next.p2.stealthRock = false;
                      next.p2.spikes = 0;
                      next.p2.toxicSpikes = 0;
                      next.p2.stickyWeb = false;
                    } else if (ev.clearHazardSide === 'p1') {
                      next.p1.stealthRock = false;
                      next.p1.spikes = 0;
                      next.p1.toxicSpikes = 0;
                      next.p1.stickyWeb = false;
                    } else if (ev.clearHazardSide === 'p2') {
                      next.p2.stealthRock = false;
                      next.p2.spikes = 0;
                      next.p2.toxicSpikes = 0;
                      next.p2.stickyWeb = false;
                    }
                    if (ev.weatherAfter !== undefined) next.weather = ev.weatherAfter;
                    if (ev.terrainAfter !== undefined) next.terrain = ev.terrainAfter;
                    return next;
                  });
                }, 180)
              );
            }
          } else if (ev.kind === 'status') {
            setActiveVfx({
              id: ++vfxIdRef.current,
              event: ev,
              attackerSide: attackerRel,
              targetSide: targetRel,
            });
            const statusDelay = ev.damage ? 240 : 180;
            timeouts.push(
              window.setTimeout(() => {
                if (ev.damage) {
                  sound.playHit();
                  if (targetRel === 'me') {
                    setMyHitFlash(true);
                    timeouts.push(window.setTimeout(() => setMyHitFlash(false), 300));
                  } else {
                    setOppHitFlash(true);
                    timeouts.push(window.setTimeout(() => setOppHitFlash(false), 300));
                  }
                } else {
                  sound.playClick();
                }
                setDisplayRoom((prev) => {
                  const next = cloneRoomView(prev);
                  const tSide = next[targetKey];
                  const tMon = tSide.team[tSide.activeIdx];
                  if (tMon) {
                    if (ev.hpAfter !== undefined) tMon.hp = ev.hpAfter;
                    if (ev.statusAfter !== undefined) tMon.status = ev.statusAfter;
                  }
                  return next;
                });
              }, statusDelay)
            );
          } else if (ev.kind === 'protect') {
            sound.playClick();
            setActiveVfx({
              id: ++vfxIdRef.current,
              event: ev,
              attackerSide: targetRel,
              targetSide: targetRel,
            });
          } else if (ev.kind === 'miss') {
            sound.playClick();
            if (ev.moveName && attackerRel !== targetRel) {
              if (attackerRel === 'me') {
                setMyLunge(true);
                timeouts.push(window.setTimeout(() => setMyLunge(false), 320));
              } else {
                setOppLunge(true);
                timeouts.push(window.setTimeout(() => setOppLunge(false), 320));
              }
            }
            const curMissVfxId = ++vfxIdRef.current;
            setActiveVfx({
              id: curMissVfxId,
              event: ev,
              attackerSide: attackerRel,
              targetSide: targetRel,
            });
            timeouts.push(
              window.setTimeout(() => {
                setActiveVfx((prev) => (prev?.id === curMissVfxId ? null : prev));
              }, ev.moveName && attackerRel !== targetRel ? 860 : 640)
            );
          } else if (ev.kind === 'faint') {
            setActiveVfx(null);
            sound.playClick();
            const faintRel: 'me' | 'opp' = ev.side === resolvedMySide ? 'me' : 'opp';
            if (faintRel === 'me') setMyFaintAnim(true);
            else setOppFaintAnim(true);
            setDisplayRoom((prev) => {
              const next = cloneRoomView(prev);
              const fSide = next[ev.side];
              const fMon = fSide.team[fSide.activeIdx];
              if (fMon) fMon.hp = 0;
              return next;
            });
          }
        }, cursorMs);

        timeouts.push(t);
        cursorMs += stepDur;
      });

      const finalizeTimer = window.setTimeout(() => {
        if (queuedRoomsRef.current.length > 0) {
          const nextQueued = queuedRoomsRef.current.shift()!;
          startBatchPlayback(cloneRoomView(targetRoom), nextQueued);
          return;
        }
        const latest = latestRoomRef.current;
        isPlayingEventsRef.current = false;
        setDisplayRoom(cloneRoomView(latest));
        setIsPlayingEvents(false);
        setActiveBanner(null);
        setActiveVfx(null);
        setEntryThrow(null);
        setSwitchAnimSide(null);
        setMySpawnPop(false);
        setOppSpawnPop(false);
        setMyMorphFlash(false);
        setOppMorphFlash(false);
        setMyFaintAnim(false);
        setOppFaintAnim(false);
        setMyOnField(latest.phase !== 'team_preview');
        setOppOnField(latest.phase !== 'team_preview');
        if (latest.phase === 'finished' && latest.winnerSide === resolvedMySide) {
          sound.playBadge();
        }
      }, cursorMs + 180);
      timeouts.push(finalizeTimer);

      playbackTimeoutsRef.current = timeouts;
    };

    const batchKey = [
      room.roomId,
      room.turn,
      room.phase,
      room.winnerSide || '',
      (room.events || [])
        .map(
          (e) =>
            `${e.kind}:${e.side}:${e.targetSide || ''}:${e.moveName || ''}:${e.hpAfter ?? ''}:${
              e.activeIdxAfter ?? ''
            }:${e.formIdAfter ?? ''}:${e.label || ''}`
        )
        .join(';'),
    ].join('|');

    const resetToTeamPreview =
      initializedRef.current &&
      room.phase === 'team_preview' &&
      prevRoomRef.current.phase !== 'team_preview';

    // Treat a brand new roomId or rematch reset as fresh initialization
    if (prevRoomRef.current.roomId !== room.roomId || resetToTeamPreview) {
      clearPlaybackTimers();
      queuedRoomsRef.current = [];
      initializedRef.current = false;
    }

    if (!initializedRef.current) {
      initializedRef.current = true;
      lastBatchKeyRef.current = batchKey;
      prevRoomRef.current = cloneRoomView(room);
      isPlayingEventsRef.current = false;
      const inBattleNow = room.phase !== 'team_preview';
      setDisplayRoom(cloneRoomView(room));
      setIsPlayingEvents(false);
      setActiveBanner(null);
      setActiveVfx(null);
      setEntryThrow(null);
      setSwitchAnimSide(null);
      setMyOnField(inBattleNow);
      setOppOnField(inBattleNow);
      setMySpawnPop(false);
      setOppSpawnPop(false);
      setMyMorphFlash(false);
      setOppMorphFlash(false);
      setMyFaintAnim(false);
      setOppFaintAnim(false);
      return;
    }

    // Same turn/phase/events (e.g. readyAction toggled by AI/opponent, chat message, timer tick, spectator count)
    if (batchKey === lastBatchKeyRef.current) {
      if (!isPlayingEventsRef.current) {
        prevRoomRef.current = cloneRoomView(room);
        setDisplayRoom(cloneRoomView(room));
        if (room.phase === 'team_preview') {
          setMyOnField(false);
          setOppOnField(false);
        }
      } else {
        syncLiveMetadataOnly(room);
      }
      return;
    }

    lastBatchKeyRef.current = batchKey;

    // CRITICAL FIX: Never abort ongoing Mega/Attack/Faint playback when AI or opponent submits forced-switch or next turn!
    // Enqueue the new batch so every Mega Evolution, hit, recoil, and faint plays to completion in strict sequence.
    if (isPlayingEventsRef.current) {
      queuedRoomsRef.current.push(cloneRoomView(room));
      prevRoomRef.current = cloneRoomView(room);
      syncLiveMetadataOnly(room);
      return;
    }

    const startSnapshot = cloneRoomView(prevRoomRef.current);
    prevRoomRef.current = cloneRoomView(room);
    startBatchPlayback(startSnapshot, cloneRoomView(room));
  }, [room]);

  useEffect(() => {
    return () => {
      playbackTimeoutsRef.current.forEach((id) => clearTimeout(id));
      playbackTimeoutsRef.current = [];
    };
  }, []);

  const secondsLeft = Math.max(0, Math.ceil((displayRoom.turnDeadline - now) / 1000));
  const urgentTimer = !displayRoom.isAi && secondsLeft <= 10 && displayRoom.phase !== 'finished';
  const timerText = displayRoom.isAi ? '∞' : `${secondsLeft}s`;

  const isChargingTurn2 = Boolean(
    displayRoom.phase === 'battle' && myActive?.chargingMoveIndex !== undefined
  );

  const canMega =
    !isSpectator &&
    !isPlayingEvents &&
    !isChargingTurn2 &&
    displayRoom.phase === 'battle' &&
    !me.megaUsed &&
    !myIsMega &&
    Boolean(
      myActive &&
        canPokemonMegaEvolve(myActive.speciesId, myActive.heldItem, myActive.moves, myActive.megaAvailable)
    );

  const canZMove =
    !isSpectator &&
    !isPlayingEvents &&
    !isChargingTurn2 &&
    displayRoom.phase === 'battle' &&
    !me.zUsed &&
    isZCrystalItem(myActive?.heldItem) &&
    Boolean(myActive && myActive.hp > 0);

  const zMove = useMemo(() => {
    const moves = myActive?.moves || [];
    const phys = moves.filter((m) => m.category === 'physical').length;
    const spec = moves.filter((m) => m.category === 'special').length;
    const preferPhysical = phys === spec ? undefined : phys > spec;
    return resolveZMoveForSet(myActive?.heldItem, myActiveTypes, moves, preferPhysical);
  }, [myActive?.heldItem, myActiveTypes, myActive?.moves]);

  useEffect(() => {
    setZArmed(false);
    setMegaArmed(false);
  }, [room.turn, room.phase, me.activeIdx]);

  useEffect(() => {
    if (!canZMove && zArmed) setZArmed(false);
  }, [canZMove, zArmed]);

  const moveOptions = useMemo(() => {
    const allMoves = myActive?.moves || [];
    const hasChoiceItem = /choice\s*(band|specs|scarf)/i.test(myActive?.heldItem || '');
    const hasAssaultVest = /assault\s*vest/i.test(myActive?.heldItem || '');
    const choiceLockedId =
      hasChoiceItem &&
      myActive?.choiceLockedMoveId &&
      allMoves.some((m) => m.id === myActive.choiceLockedMoveId && m.pp > 0)
        ? myActive.choiceLockedMoveId
        : undefined;
    const isZMode = Boolean(zArmed && canZMove);

    return allMoves.map((mv, idx) => {
      const zCompat = isZMode
        ? isMoveCompatibleWithZCrystal(myActive?.heldItem, mv, allMoves)
        : true;
      const zMv = isZMode
        ? resolveZMoveForMove(
            myActive?.heldItem,
            mv,
            myActiveTypes,
            mv.category === 'physical'
              ? true
              : mv.category === 'special'
              ? false
              : zMove.category === 'physical'
          )
        : mv;
      const shownMove = isZMode && zCompat ? zMv : mv;
      const effVs = (types: [ElementType, ElementType?]) =>
        shownMove.category === 'status' ? 1 : getTypeEffectiveness(shownMove.type, types);
      const eff = effVs(oppActiveTypes);
      const eff2 = oppActive2Types ? effVs(oppActive2Types) : eff;
      const effLabel = (e: number) => (e >= 2 ? `${e}x SUPER` : e > 0 && e < 1 ? `${e}x RES` : e === 0 ? (uiLang === 'en' ? 'IMMUNE' : 'IMUNE') : '');
      const effBadge = eff2 !== eff ? `${effLabel(eff) || `${eff}x`}/${effLabel(eff2) || `${eff2}x`}` : effLabel(eff);
      const isChoiceBlocked = Boolean(choiceLockedId && mv.id !== choiceLockedId);
      const isChoiceLockedThis = Boolean(choiceLockedId && mv.id === choiceLockedId);
      const isChargeLockedOther = Boolean(isChargingTurn2 && idx !== myActive?.chargingMoveIndex);
      const isChargeLockedThis = Boolean(isChargingTurn2 && idx === myActive?.chargingMoveIndex);
      const isAssaultBlocked = hasAssaultVest && mv.category === 'status';
      const isZIncompatible = isZMode && !zCompat;
      const moveDisabled =
        isPlayingEvents ||
        isChargeLockedOther ||
        (!isChargeLockedThis && (mv.pp <= 0 || isChoiceBlocked || isAssaultBlocked || isZIncompatible));

      return {
        idx,
        mv,
        shownMove,
        zMv,
        zCompat,
        isZMode,
        eff,
        effBadge,
        isChoiceBlocked,
        isChoiceLockedThis,
        isChargeLockedOther,
        isChargeLockedThis,
        isAssaultBlocked,
        isZIncompatible,
        moveDisabled,
      };
    });
  }, [myActive, myActiveTypes, oppActiveTypes, zArmed, canZMove, zMove.category, isPlayingEvents, isChargingTurn2, uiLang]);

  const needsTargetPick = (mv: { isSpread?: boolean; id: string; effect?: string; category: string }): boolean => {
    if (!isDoublesRoom || mv.isSpread) return false;
    if (mv.id === 'helpinghand' || mv.id === 'spotlight') return false;
    const selfFieldEffects = new Set([
      'heal', 'weather_sun', 'weather_rain', 'weather_sand', 'weather_hail', 'electric_terrain', 'psychic_terrain', 'grassy_terrain', 'misty_terrain',
      'reflect', 'light_screen', 'safeguard', 'mist', 'aurora_veil', 'tailwind', 'substitute', 'endure', 'destiny_bond', 'protect', 'king_shield',
      'wide_guard', 'quick_guard', 'follow_me', 'rage_powder', 'helping_hand', 'stealth_rock', 'spikes', 'toxic_spikes', 'sticky_web',
      'defog', 'rapid_spin', 'haze', 'perish_song', 'baton_pass',
    ]);
    if (mv.effect && (selfFieldEffects.has(mv.effect) || mv.effect.startsWith('buff_'))) return false;
    return true;
  };

  const submitMoveAction = (moveIndex: number, useZ: boolean, mega: boolean, targetSlot?: number) => {
    const mvObj = myActive?.moves?.[moveIndex];
    const ts = isDoublesRoom ? (targetSlot ?? (mvObj?.id === 'helpinghand' || mvObj?.id === 'spotlight' ? 2 : 0)) : undefined;
    onAction({
      type: 'move',
      moveIndex,
      zMove: useZ,
      mega,
      ...(isDoublesRoom ? { slot: selectedSlot, ...(ts != null ? { targetSlot: ts } : {}) } : {}),
    } as never);
    if (isDoublesRoom) {
      const nextSubmitted = [...submittedSlots];
      nextSubmitted[selectedSlot] = true;
      setSubmittedSlots(nextSubmitted);
      const otherSlot: 0 | 1 = selectedSlot === 0 ? 1 : 0;
      const otherMon = otherSlot === 0 ? me.team[me.activeIdx] : me.team[me.active2Idx ?? -1];
      if (otherMon && otherMon.hp > 0 && !nextSubmitted[otherSlot]) setSelectedSlot(otherSlot);
    }
  };

  const pvpKeyHandlerRef = useRef<(e: KeyboardEvent) => void>(() => {});
  pvpKeyHandlerRef.current = (e: KeyboardEvent) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || optionsOpen) return;
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement ||
      e.target instanceof HTMLSelectElement
    ) {
      return;
    }
    if (isSpectator || isPlayingEvents || displayRoom.phase !== 'battle' || (isDoublesRoom ? submittedSlots[selectedSlot] : me.readyAction)) {
      return;
    }

    const hk = settings.battleHotkeys;
    const slotKeys = [hk.slot1, hk.slot2, hk.slot3, hk.slot4];
    for (let i = 0; i < 4; i++) {
      if (matchesHotkey(e.key, slotKeys[i])) {
        const opt = moveOptions[i];
        if (!opt || opt.moveDisabled) return;
        e.preventDefault();
        sound.playClick();
        const useZ = Boolean(zArmed && canZMove && opt.zCompat);
        setZArmed(false);
        const mvPick = myActive?.moves?.[opt.idx];
        if (isDoublesRoom && mvPick && needsTargetPick(mvPick) && oppActive2Mon && oppActive2Mon.hp > 0 && oppActive && oppActive.hp > 0) {
          setPendingTargetPick({ moveIndex: opt.idx, useZ, mega: megaArmed });
        } else {
          submitMoveAction(opt.idx, useZ, megaArmed);
        }
        return;
      }
    }

    if (matchesHotkey(e.key, hk.back)) {
      if (zArmed) {
        e.preventDefault();
        sound.playClick();
        setZArmed(false);
      }
      return;
    }

    if (matchesHotkey(e.key, hk.zMove)) {
      if (canZMove) {
        e.preventDefault();
        sound.playClick();
        setZArmed((v) => !v);
      }
      return;
    }

    if (matchesHotkey(e.key, hk.mega)) {
      if (canMega) {
        e.preventDefault();
        sound.playClick();
        setMegaArmed((v) => !v);
      }
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => pvpKeyHandlerRef.current(e);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const myBoxSize = Math.round(
    Math.max(92, Math.min(156, stageSize.height * 0.39, stageSize.width * 0.25))
  );
  const oppBoxSize = Math.round(
    Math.max(78, Math.min(134, stageSize.height * 0.32, stageSize.width * 0.20))
  );

  const handleSubmitChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed) return;
    onChat(trimmed);
    setChatText('');
  };

  const logEntryColor = (entry: PvpBattleLogEntry) => {
    switch (entry.kind) {
      case 'turn':
        return 'text-amber-300 font-bold border-t border-slate-800/90 pt-2 mt-1';
      case 'effective':
        return 'text-emerald-300 font-semibold';
      case 'damage':
        return 'text-rose-300';
      case 'status':
        return 'text-purple-300';
      case 'switch':
        return 'text-cyan-300';
      case 'system':
        return 'text-slate-300 italic';
      default:
        return 'text-slate-100';
    }
  };

  const didWin = !isSpectator && displayRoom.winnerSide === mySideKey;

  // Fim da luta: sai sozinho pro lobby (sem precisar clicar) — pedir revanche cancela a saída.
  useEffect(() => {
    if (displayRoom.phase !== 'finished' || isSpectator || displayRoom.rematchRequested[mySideKey] || displayRoom.rematchRequested[oppSideKey]) return;
    const t = window.setTimeout(() => onLeave(), 4000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayRoom.phase, isSpectator, mySideKey, displayRoom.rematchRequested[mySideKey], displayRoom.rematchRequested[oppSideKey]]);
  const myEloInfo = displayRoom.eloChange
    ? mySideKey === 'p1'
      ? { delta: displayRoom.eloChange.p1Delta, newElo: displayRoom.eloChange.p1NewElo }
      : { delta: displayRoom.eloChange.p2Delta, newElo: displayRoom.eloChange.p2NewElo }
    : null;

  const myStageBadges = formatStageBadges(myActive, uiLang);
  const oppStageBadges = formatStageBadges(oppActive, uiLang);

  return (
    <div
      className={`min-h-dvh w-screen bg-slate-950 text-slate-100 flex flex-col p-2 sm:p-3 lg:h-dvh lg:overflow-hidden ${
        screenShake ? 'animate-shake' : ''
      }`}
    >
      <div className="max-w-7xl w-full mx-auto flex flex-col gap-2 lg:flex-1 lg:min-h-0">
        {/* Top Match Header Bar */}
        <header className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-900/95 border border-slate-700/80 rounded-xl shrink-0 shadow-lg">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="px-2 py-1 rounded-lg bg-rose-600/20 border border-rose-500/40 text-rose-300 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0">
              <Swords className="w-3.5 h-3.5" />
              {isSpectator ? (uiLang === 'en' ? 'Spectator' : 'Espectador') : (uiLang === 'en' ? 'Live PvP' : 'PvP Ao Vivo')}
            </span>
            <div className="min-w-0">
              <div className="font-display font-bold text-xs sm:text-sm text-white truncate">
                {me.name} ({me.elo}) vs {opp.name} ({opp.elo})
              </div>
              <div className="text-[10px] font-mono text-slate-400 truncate">
                {(uiLang === 'en' ? FORMAT_LABELS_EN[displayRoom.format] : FORMAT_LABELS[displayRoom.format])} ·{' '}
                {displayRoom.tournamentTitle
                  ? displayRoom.tournamentTitle
                  : displayRoom.isAi
                  ? 'Master AI'
                  : displayRoom.ranked
                  ? (uiLang === 'en' ? 'Ranked' : 'Ranqueada')
                  : 'Casual'}{' '}
                · {uiLang === 'en' ? 'Turn' : 'Turno'} {displayRoom.turn}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:contents">
              <AudioControlButton placement="down" align="right" />
            </span>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setOptionsOpen(true);
              }}
              title={uiLang === 'en' ? 'Options & Hotkeys' : 'Opções & Hotkeys'}
              className="hidden sm:flex px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 rounded-lg text-[11px] font-bold items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition"
            >
              <Settings className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">{uiLang === 'en' ? 'Options' : 'Opções'}</span>
            </button>
            {displayRoom.spectatorCount > 0 && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-mono text-slate-300 tabular-nums whitespace-nowrap">
                <Eye className="w-3 h-3 text-sky-400" /> {displayRoom.spectatorCount}
              </span>
            )}

            {displayRoom.phase !== 'finished' && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-mono font-bold tabular-nums whitespace-nowrap ${
                  urgentTimer
                    ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                    : 'bg-slate-950 border-slate-700 text-amber-300'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {timerText}
              </span>
            )}

            {!isSpectator && displayRoom.phase !== 'finished' ? (
              confirmForfeit ? (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      sound.playClick();
                      onAction({ type: 'forfeit' });
                      setConfirmForfeit(false);
                    }}
                    className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {uiLang === 'en' ? 'Confirm' : 'Confirmar'}
                  </button>
                  <button
                    onClick={() => setConfirmForfeit(false)}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {uiLang === 'en' ? 'No' : 'Não'}
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmForfeit(true)}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-rose-900/50 border border-slate-600 hover:border-rose-500/50 text-slate-200 rounded-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition"
                >
                  <Flag className="w-3 h-3" /> {uiLang === 'en' ? 'Forfeit' : 'Render-se'}
                </button>
              )
            ) : (
              <button
                onClick={() => {
                  sound.playClick();
                  onLeave();
                }}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition"
              >
                {uiLang === 'en' ? 'Leave Arena' : 'Sair da Arena'}
              </button>
            )}
          </div>
        </header>

        {/* Dedicated PvP Status Header Bar (Player & Opponent HP cards 100% outside arena stage, zero sprite collision) */}
        <div className="grid grid-cols-2 gap-1.5 sm:gap-2.5 shrink-0 z-20">
          {/* Player HP Card */}
          {myActive && myOnField ? (() => {
            const myStatusUi = getStatusUi(myActive.status);
            const myDisplayName =
              myActive.formName || (myIsMega ? myActive.megaName || `Mega ${myActive.name}` : myActive.name);
            return (
              <div
                className={`bg-slate-900/92 backdrop-blur-sm border rounded-lg sm:rounded-xl px-2 py-1.5 sm:px-3 sm:py-2 shadow-md transition-colors ${
                  myStatusUi?.cardAccentClass || 'border-emerald-400/40'
                }`}
              >
                <div className="hidden sm:flex items-center justify-between gap-1.5 mb-1">
                  <span className="text-[10px] font-mono text-emerald-300/90 truncate flex items-center gap-1 flex-wrap">
                    <span>
                      {me.name} {me.readyAction && displayRoom.phase === 'battle' ? '· ✓' : ''}
                    </span>
                    {me.stealthRock && (
                      <span className="px-1.5 py-[1px] rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[9px] font-bold">
                        SR
                      </span>
                    )}
                    {(me.spikes ?? 0) > 0 && (
                      <span className="px-1.5 py-[1px] rounded bg-slate-500/25 border border-slate-300/45 text-slate-200 text-[9px] font-bold">
                        Spikes ×{me.spikes}
                      </span>
                    )}
                    {(me.toxicSpikes ?? 0) > 0 && (
                      <span className="px-1.5 py-[1px] rounded bg-purple-500/25 border border-purple-400/55 text-purple-200 text-[9px] font-bold">
                        T-Spikes ×{me.toxicSpikes}
                      </span>
                    )}
                    {me.stickyWeb && (
                      <span className="px-1.5 py-[1px] rounded bg-lime-500/20 border border-lime-400/50 text-lime-200 text-[9px] font-bold">
                        Web
                      </span>
                    )}
                  </span>
                  <TeamPips team={me.team} activeIdx={me.activeIdx} />
                </div>

                <div className="flex items-center justify-between gap-1.5 mb-1">
                  <span className="font-display font-bold text-xs text-white truncate flex items-center gap-1.5">
                    <span className="truncate flex items-center">
                      {myActive.shiny ? <span className="inline-flex items-center justify-center px-1 py-0.2 text-[10px] font-black text-amber-300 bg-amber-500/20 border border-amber-400/40 rounded mr-1">S</span> : ''}
                      {myDisplayName}
                    </span>
                    {myStatusUi && (
                      <span
                        title={myStatusUi.label}
                        className={`inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded border text-[9px] font-mono font-bold shrink-0 ${myStatusUi.badgeClass}`}
                      >
                        {myActive.status === 'freeze' && <Snowflake className="w-2.5 h-2.5 text-cyan-200" />}
                        {myStatusUi.code}
                      </span>
                    )}
                  </span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-[1px] rounded bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 tabular-nums shrink-0">
                    Nv.{myActive.level}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {myActive.status === 'freeze' && (
                    <Snowflake
                      className="w-3.5 h-3.5 text-cyan-300 shrink-0 drop-shadow-[0_0_6px_rgba(56,189,248,0.85)]"
                      aria-label={uiLang === 'en' ? 'Frozen' : 'Congelado'}
                    />
                  )}
                  <div
                    className={`flex-1 h-1.5 sm:h-2 rounded-full overflow-hidden border ${
                      myStatusUi?.hpTrackClass || 'bg-slate-950/80 border-white/10'
                    }`}
                  >
                    <div
                      className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ease-out ${getHpBarGradient(
                        myActive.hp,
                        myActive.maxHp,
                        myActive.status
                      )}`}
                      style={{ width: `${(myActive.hp / Math.max(1, myActive.maxHp)) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="hidden sm:flex items-center justify-between text-[10px] font-mono text-slate-200/90 mt-1 tabular-nums gap-1">
                  <div className="flex items-center gap-1 min-w-0 flex-wrap">
                    <span className="text-slate-300/80 truncate">{myActiveTypes.join('/')}</span>
                    {myStageBadges.map((b) => (
                      <span
                        key={b.label}
                        className={`px-1 py-[0.5px] rounded text-[9px] font-bold ${
                          b.positive
                            ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                            : 'bg-rose-500/20 text-rose-200 border border-rose-400/40'
                        }`}
                      >
                        {b.label}
                      </span>
                    ))}
                  </div>
                  <span
                    className={`font-semibold shrink-0 ${
                      myActive.status === 'freeze' ? 'text-cyan-200' : 'text-emerald-300'
                    }`}
                  >
                    {myActive.hp}/{myActive.maxHp} ({Math.round((myActive.hp / Math.max(1, myActive.maxHp)) * 100)}%)
                  </span>
                </div>
              </div>
            );
          })() : (
            <div className="bg-slate-900/75 border border-emerald-400/20 rounded-xl px-3 py-2 flex items-center justify-between">
              <span className="text-xs font-mono text-emerald-300/80">{me.name} · {uiLang === 'en' ? 'Preparing lead...' : 'Preparando titular...'}</span>
              <TeamPips team={me.team} activeIdx={-1} />
            </div>
          )}

          {/* Opponent HP Card */}
          {oppActive && oppOnField ? (() => {
            const oppStatusUi = getStatusUi(oppActive.status);
            const oppDisplayName =
              oppActive.formName || (oppIsMega ? oppActive.megaName || `Mega ${oppActive.name}` : oppActive.name);
            return (
              <div
                className={`bg-slate-900/92 backdrop-blur-sm border rounded-lg sm:rounded-xl px-2 py-1.5 sm:px-3 sm:py-2 shadow-md transition-colors ${
                  oppStatusUi?.cardAccentClass || 'border-rose-400/40'
                }`}
              >
                <div className="hidden sm:flex items-center justify-between gap-1.5 mb-1">
                  <TeamPips team={opp.team} activeIdx={opp.activeIdx} alignRight />
                  <span className="text-[10px] font-mono text-rose-300/90 truncate flex items-center gap-1 flex-wrap justify-end">
                    {opp.stealthRock && (
                      <span className="px-1.5 py-[1px] rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[9px] font-bold">
                        SR
                      </span>
                    )}
                    {(opp.spikes ?? 0) > 0 && (
                      <span className="px-1.5 py-[1px] rounded bg-slate-500/25 border border-slate-300/45 text-slate-200 text-[9px] font-bold">
                        Spikes ×{opp.spikes}
                      </span>
                    )}
                    {(opp.toxicSpikes ?? 0) > 0 && (
                      <span className="px-1.5 py-[1px] rounded bg-purple-500/25 border border-purple-400/55 text-purple-200 text-[9px] font-bold">
                        T-Spikes ×{opp.toxicSpikes}
                      </span>
                    )}
                    {opp.stickyWeb && (
                      <span className="px-1.5 py-[1px] rounded bg-lime-500/20 border border-lime-400/50 text-lime-200 text-[9px] font-bold">
                        Web
                      </span>
                    )}
                    <span>
                      {opp.name} {opp.readyAction && displayRoom.phase === 'battle' ? '· ✓' : ''}
                    </span>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-1.5 mb-1">
                  <span className="font-display font-bold text-xs text-white truncate flex items-center gap-1.5">
                    <span className="truncate flex items-center">
                      {oppActive.shiny ? <span className="inline-flex items-center justify-center px-1 py-0.2 text-[10px] font-black text-amber-300 bg-amber-500/20 border border-amber-400/40 rounded mr-1">S</span> : ''}
                      {oppDisplayName}
                    </span>
                    {oppStatusUi && (
                      <span
                        title={oppStatusUi.label}
                        className={`inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded border text-[9px] font-mono font-bold shrink-0 ${oppStatusUi.badgeClass}`}
                      >
                        {oppActive.status === 'freeze' && <Snowflake className="w-2.5 h-2.5 text-cyan-200" />}
                        {oppStatusUi.code}
                      </span>
                    )}
                  </span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-[1px] rounded bg-rose-500/20 border border-rose-400/35 text-rose-200 tabular-nums shrink-0">
                    Nv.{oppActive.level}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {oppActive.status === 'freeze' && (
                    <Snowflake
                      className="w-3.5 h-3.5 text-cyan-300 shrink-0 drop-shadow-[0_0_6px_rgba(56,189,248,0.85)]"
                      aria-label={uiLang === 'en' ? 'Frozen' : 'Congelado'}
                    />
                  )}
                  <div
                    className={`flex-1 h-1.5 sm:h-2 rounded-full overflow-hidden border ${
                      oppStatusUi?.hpTrackClass || 'bg-slate-950/80 border-white/10'
                    }`}
                  >
                    <div
                      className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ease-out ${getHpBarGradient(
                        oppActive.hp,
                        oppActive.maxHp,
                        oppActive.status
                      )}`}
                      style={{ width: `${(oppActive.hp / Math.max(1, oppActive.maxHp)) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="hidden sm:flex items-center justify-between text-[10px] font-mono text-slate-200/90 mt-1 tabular-nums gap-1">
                  <div className="flex items-center gap-1 min-w-0 flex-wrap">
                    <span className="text-slate-300/80 truncate">{oppActiveTypes.join('/')}</span>
                    {oppStageBadges.map((b) => (
                      <span
                        key={b.label}
                        className={`px-1 py-[0.5px] rounded text-[9px] font-bold ${
                          b.positive
                            ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                            : 'bg-rose-500/20 text-rose-200 border border-rose-400/40'
                        }`}
                      >
                        {b.label}
                      </span>
                    ))}
                  </div>
                  <span
                    className={`font-semibold shrink-0 ${
                      oppActive.status === 'freeze' ? 'text-cyan-200' : 'text-rose-200'
                    }`}
                  >
                    {oppActive.hp}/{oppActive.maxHp} ({Math.round((oppActive.hp / Math.max(1, oppActive.maxHp)) * 100)}%)
                  </span>
                </div>
              </div>
            );
          })() : (
            <div className="bg-slate-900/75 border border-rose-400/20 rounded-xl px-3 py-2 flex items-center justify-between">
              <TeamPips team={opp.team} activeIdx={-1} alignRight />
              <span className="text-xs font-mono text-rose-300/80">{opp.name} · {uiLang === 'en' ? 'Preparing lead...' : 'Preparando titular...'}</span>
            </div>
          )}
        </div>

        {/* Main Split Layout: Arena + Command Deck (Left 8 cols) & Turn Log/Intel/Chat (Right 4 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 lg:flex-1 lg:min-h-0">
          {/* LEFT COLUMN: 2.5D Battle Stage + Controls */}
          <div className="lg:col-span-8 flex flex-col gap-2 lg:min-h-0">
            {/* 2.5D Stadium Stage */}
            <div
              ref={stageRef}
              className="relative aspect-[16/9] sm:aspect-auto sm:flex-1 sm:min-h-[220px] rounded-2xl border border-slate-700/80 overflow-hidden shadow-2xl bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-950"
            >
              {!arenaImgError && (
                <img
                  src={pvpArenaBgUrl}
                  alt={uiLang === 'en' ? 'PvP Stadium' : 'Estádio PvP'}
                  loading="eager"
                  decoding="sync"
                  fetchPriority="high"
                  referrerPolicy="no-referrer"
                  onLoad={() => {
                    markBattleBackgroundReady(pvpArenaBgUrl);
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

              <div
                className="absolute inset-0 bg-gradient-to-b from-slate-950/35 via-transparent to-slate-950/55 pointer-events-none"
                aria-hidden="true"
              />

              {!stageVisualReady && (
                <div className="absolute inset-0 z-20 bg-slate-950/90 flex items-center justify-center pointer-events-none">
                  <span className="text-xs font-display font-bold tracking-wider uppercase text-slate-300">
                    {uiLang === 'en' ? 'Loading stadium...' : 'Carregando estádio...'}
                  </span>
                </div>
              )}

              {/* Weather & Terrain Field Badges */}
              {((displayRoom.weather && displayRoom.weather !== 'none') ||
                (displayRoom.terrain && displayRoom.terrain !== 'none')) && (
                <div className="absolute top-2.5 left-2.5 z-25 flex items-center gap-1.5 pointer-events-none flex-wrap">
                  {displayRoom.weather === 'sun' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500/25 border border-amber-400/60 text-amber-200 text-[10px] font-bold backdrop-blur-sm whitespace-nowrap">
                      <Sun className="w-3 h-3" /> {uiLang === 'en' ? 'Harsh Sunlight' : 'Sol Intenso'}
                    </span>
                  )}
                  {displayRoom.weather === 'rain' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-500/25 border border-sky-400/60 text-sky-200 text-[10px] font-bold backdrop-blur-sm whitespace-nowrap">
                      <CloudRain className="w-3 h-3" /> {uiLang === 'en' ? 'Rain' : 'Chuva'}
                    </span>
                  )}
                  {displayRoom.weather === 'sand' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-yellow-700/35 border border-yellow-500/60 text-yellow-200 text-[10px] font-bold backdrop-blur-sm whitespace-nowrap">
                      <Wind className="w-3 h-3" /> {uiLang === 'en' ? 'Sand' : 'Areia'}
                    </span>
                  )}
                  {displayRoom.terrain === 'electric' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-yellow-400/25 border border-yellow-300/60 text-yellow-100 text-[10px] font-bold backdrop-blur-sm whitespace-nowrap">
                      <Zap className="w-3 h-3" /> {uiLang === 'en' ? 'Electric Terrain' : 'Terreno Elétrico'}
                    </span>
                  )}
                  {displayRoom.terrain === 'psychic' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-fuchsia-500/25 border border-fuchsia-400/60 text-fuchsia-100 text-[10px] font-bold backdrop-blur-sm whitespace-nowrap">
                      <Sparkles className="w-3 h-3" /> {uiLang === 'en' ? 'Psychic Terrain' : 'Terreno Psíquico'}
                    </span>
                  )}
                  {displayRoom.terrain === 'grassy' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-500/25 border border-emerald-400/60 text-emerald-100 text-[10px] font-bold backdrop-blur-sm whitespace-nowrap">
                      <Leaf className="w-3 h-3" /> {uiLang === 'en' ? 'Grassy Terrain' : 'Terreno Gramado'}
                    </span>
                  )}
                  {displayRoom.terrain === 'misty' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-pink-400/25 border border-pink-300/60 text-pink-100 text-[10px] font-bold backdrop-blur-sm whitespace-nowrap">
                      <Cloud className="w-3 h-3" /> {uiLang === 'en' ? 'Misty Terrain' : 'Terreno Nebuloso'}
                    </span>
                  )}
                </div>
              )}

              {/* Live Turn Action Banner */}
              {activeBanner && (
                <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-25 max-w-[90%] px-3.5 py-1.5 rounded-xl bg-slate-950/88 backdrop-blur-md border border-amber-400/45 shadow-xl pointer-events-none">
                  <p className="text-[11px] sm:text-xs font-display font-bold text-amber-100 text-center truncate">
                    {activeBanner}
                  </p>
                </div>
              )}

              {/* Smooth Atmospheric Weather & Terrain Overlay */}
              <PvpWeatherOverlay
                weather={displayRoom.weather}
                terrain={displayRoom.terrain}
                width={stageSize.width}
                height={stageSize.height}
              />

              {/* Canvas Type-Based Move VFX Overlay */}
              <PvpMoveVfx
                activeVfx={activeVfx}
                width={stageSize.width}
                height={stageSize.height}
                myAnchor={spriteAnchors.my}
                oppAnchor={spriteAnchors.opp}
              />

              {/* Pokeball Entry & Switch Burst Overlay */}
              <PvpEntryCanvas
                activeThrow={entryThrow}
                width={stageSize.width}
                height={stageSize.height}
                myAnchor={spriteAnchors.my}
                oppAnchor={spriteAnchors.opp}
              />

              {/* OPPONENT ARENA PLATFORM (brought 2 steps forward onto the court floor in perspective) */}
              {oppActive && (() => {
                const oppPlatformW = getBattlePlatformWidth(oppBoxSize, oppActive.speciesId, oppIsMega);
                const oppSpriteHidden = !oppOnField || switchAnimSide === 'opp';
                return (
                  <div
                    style={{ right: '18%', bottom: '19%' }}
                    className={`absolute z-10 flex flex-col items-center justify-end pointer-events-none transition-opacity duration-200 ${
                      !stageVisualReady ? 'opacity-0' : 'opacity-100'
                    }`}
                  >
                    <PvpFieldHazards
                      platformWidth={oppPlatformW}
                      stealthRock={opp.stealthRock}
                      spikes={opp.spikes}
                      toxicSpikes={opp.toxicSpikes}
                      stickyWeb={opp.stickyWeb}
                      layer="under"
                    />
                    <div
                      ref={oppSpriteRef}
                      className={`relative flex items-end justify-center transition-all duration-300 origin-bottom ${
                        oppSpriteHidden
                          ? 'opacity-0 scale-50'
                          : oppFaintAnim
                          ? 'animate-faint-drop'
                          : !isPlayingEvents && oppActive.hp <= 0
                          ? 'opacity-20 grayscale translate-y-2'
                          : oppActive.semiInvulnerable
                          ? oppActive.semiInvulnerable === 'air'
                            ? 'opacity-45 -translate-y-7 scale-90'
                            : 'opacity-25 translate-y-2 scale-90'
                          : oppSpawnPop
                          ? 'opacity-100 scale-110'
                          : 'opacity-100 scale-100'
                      }`}
                      style={{ marginBottom: `${-Math.round(oppPlatformW * 0.175)}px`, zIndex: 2 }}
                    >
                      <GroundedBattleSprite
                        src={spriteUrlFor(oppActive, spriteMode, 'front')}
                        fallbackSrc={fallbackUrlFor(oppActive)}
                        alt={oppActive.formName || oppActive.name}
                        boxSize={oppBoxSize}
                        speciesId={oppActive.speciesId}
                        types={oppActiveTypes}
                        shiny={oppActive.shiny}
                        status={oppActive.status}
                        hitFlash={oppHitFlash}
                        mega={oppIsMega}
                        morphFlash={oppMorphFlash}
                        lunge={oppLunge ? 'enemy' : null}
                      />
                    </div>
                    <PvpFieldHazards
                      platformWidth={oppPlatformW}
                      stealthRock={opp.stealthRock}
                      spikes={opp.spikes}
                      toxicSpikes={opp.toxicSpikes}
                      stickyWeb={opp.stickyWeb}
                      layer="over"
                    />
                    <BattlePlatform biome="arena" width={oppPlatformW} uid="pvp-opp" />
                  </div>
                );
              })()}

              {/* SECOND OPPONENT (doubles slot 2) */}
              {isDoublesRoom && oppActive2Mon && oppActive2Mon.speciesId !== 0 && (
                <div style={{ right: '36%', bottom: '27%' }} className="absolute z-10 flex flex-col items-center pointer-events-none">
                  <div className={oppActive2Mon.hp <= 0 ? 'opacity-25 grayscale' : ''}>
                    <GroundedBattleSprite
                      src={spriteUrlFor(oppActive2Mon, spriteMode, 'front')}
                      fallbackSrc={fallbackUrlFor(oppActive2Mon)}
                      alt={oppActive2Mon.name}
                      boxSize={Math.round(oppBoxSize * 0.78)}
                      speciesId={oppActive2Mon.speciesId}
                      types={oppActive2Mon.types}
                      shiny={oppActive2Mon.shiny}
                      status={oppActive2Mon.status}
                      hitFlash={false}
                      mega={Boolean(oppActive2Mon.isMega)}
                      morphFlash={false}
                      lunge={null}
                    />
                  </div>
                  <div className="mt-0.5 px-2 py-0.5 rounded-md bg-slate-950/75 border border-slate-700 text-[9px] font-bold text-slate-200 whitespace-nowrap">
                    {oppActive2Mon.name} · {oppActive2Mon.hp}/{oppActive2Mon.maxHp}
                  </div>
                </div>
              )}

              {/* FOREGROUND-LEFT ARENA PLATFORM: Player Pokémon */}
              {myActive && (() => {
                const myPlatformW = getBattlePlatformWidth(myBoxSize, myActive.speciesId, myIsMega);
                const mySpriteHidden = !myOnField || switchAnimSide === 'me';
                return (
                  <div
                    style={{ left: '10%', bottom: '6%' }}
                    className={`absolute z-10 flex flex-col items-center justify-end pointer-events-none transition-opacity duration-200 ${
                      !stageVisualReady ? 'opacity-0' : 'opacity-100'
                    }`}
                  >
                    <PvpFieldHazards
                      platformWidth={myPlatformW}
                      stealthRock={me.stealthRock}
                      spikes={me.spikes}
                      toxicSpikes={me.toxicSpikes}
                      stickyWeb={me.stickyWeb}
                      layer="under"
                    />
                    <div
                      ref={mySpriteRef}
                      className={`relative flex items-end justify-center transition-all duration-300 origin-bottom ${
                        mySpriteHidden
                          ? 'opacity-0 scale-50'
                          : myFaintAnim
                          ? 'animate-faint-drop'
                          : !isPlayingEvents && myActive.hp <= 0
                          ? 'opacity-20 grayscale translate-y-2'
                          : myActive.semiInvulnerable
                          ? myActive.semiInvulnerable === 'air'
                            ? 'opacity-45 -translate-y-7 scale-90'
                            : 'opacity-25 translate-y-2 scale-90'
                          : mySpawnPop
                          ? 'opacity-100 scale-110'
                          : 'opacity-100 scale-100'
                      }`}
                      style={{ marginBottom: `${-Math.round(myPlatformW * 0.175)}px`, zIndex: 2 }}
                    >
                      <GroundedBattleSprite
                        src={spriteUrlFor(myActive, spriteMode, 'back')}
                        fallbackSrc={fallbackUrlFor(myActive)}
                        alt={myActive.formName || myActive.name}
                        boxSize={myBoxSize}
                        speciesId={myActive.speciesId}
                        types={myActiveTypes}
                        flipX={shouldFlipPlayerSprite(spriteMode)}
                        shiny={myActive.shiny}
                        status={myActive.status}
                        hitFlash={myHitFlash}
                        mega={myIsMega}
                        morphFlash={myMorphFlash}
                        lunge={myLunge ? 'player' : null}
                      />
                    </div>
                    <PvpFieldHazards
                      platformWidth={myPlatformW}
                      stealthRock={me.stealthRock}
                      spikes={me.spikes}
                      toxicSpikes={me.toxicSpikes}
                      stickyWeb={me.stickyWeb}
                      layer="over"
                    />
                    <BattlePlatform biome="arena" width={myPlatformW} isPlayer uid="pvp-me" />
                  </div>
                );
              })()}

              {/* SECOND PLAYER MON (doubles slot 2) */}
              {isDoublesRoom && mySecondMon && mySecondMon.speciesId !== 0 && (
                <div style={{ left: '34%', bottom: '13%' }} className="absolute z-10 flex flex-col items-center pointer-events-none">
                  <div className={mySecondMon.hp <= 0 ? 'opacity-25 grayscale' : ''}>
                    <GroundedBattleSprite
                      src={spriteUrlFor(mySecondMon, spriteMode, 'back')}
                      fallbackSrc={fallbackUrlFor(mySecondMon)}
                      alt={mySecondMon.name}
                      boxSize={Math.round(myBoxSize * 0.78)}
                      speciesId={mySecondMon.speciesId}
                      types={mySecondMon.types}
                      flipX={shouldFlipPlayerSprite(spriteMode)}
                      shiny={mySecondMon.shiny}
                      status={mySecondMon.status}
                      hitFlash={false}
                      mega={Boolean(mySecondMon.isMega)}
                      morphFlash={false}
                      lunge={null}
                    />
                  </div>
                  <div className="mt-0.5 px-2 py-0.5 rounded-md bg-slate-950/75 border border-slate-700 text-[9px] font-bold text-slate-200 whitespace-nowrap">
                    {mySecondMon.name} · {mySecondMon.hp}/{mySecondMon.maxHp}
                  </div>
                </div>
              )}

              {/* TARGET PICKER (doubles) */}
              {pendingTargetPick && isDoublesRoom && (
                <div className="absolute inset-0 z-30 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
                  <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4 w-full max-w-sm shadow-2xl flex flex-col gap-2.5">
                    <div className="text-sm font-bold text-white text-center">{uiLang === 'en' ? 'Choose the target' : 'Escolha o alvo'}</div>
                    <div className="text-[11px] text-slate-400 text-center -mt-1">
                      {myActive?.moves?.[pendingTargetPick.moveIndex]?.name} — {myActive?.name} ({uiLang === 'en' ? 'side' : 'lado'} {selectedSlot === 0 ? (uiLang === 'en' ? 'left' : 'esquerdo') : (uiLang === 'en' ? 'right' : 'direito')})
                    </div>
                    {[
                      { slot: 0, mon: oppActive },
                      { slot: 1, mon: oppActive2Mon },
                    ].map(({ slot: tSlot, mon: tMon }) =>
                      tMon && tMon.hp > 0 ? (
                        <button
                          key={tSlot}
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            const pick = pendingTargetPick;
                            setPendingTargetPick(null);
                            submitMoveAction(pick.moveIndex, pick.useZ, pick.mega, tSlot);
                          }}
                          className="min-h-11 px-3 py-2 rounded-xl bg-rose-600/25 hover:bg-rose-600/40 border border-rose-500/50 text-rose-100 text-sm font-bold cursor-pointer"
                        >
                          {tSlot === 0 ? (uiLang === 'en' ? 'Left opponent' : 'Oponente esquerdo') : (uiLang === 'en' ? 'Right opponent' : 'Oponente direito')}: {tMon.name} ({tMon.hp}/{tMon.maxHp})
                        </button>
                      ) : null
                    )}
                    <button
                      type="button"
                      onClick={() => { sound.playClick(); setPendingTargetPick(null); }}
                      className="min-h-11 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-bold cursor-pointer"
                    >
                      {uiLang === 'en' ? 'Cancel' : 'Cancelar'}
                    </button>
                  </div>
                </div>
              )}

              {/* TEAM PREVIEW OVERLAY */}
              {displayRoom.phase === 'team_preview' && (
                <div className="absolute inset-0 z-30 bg-slate-950/82 backdrop-blur-md flex items-start sm:items-center justify-center p-2 sm:p-3 overflow-y-auto">
                  <div className="bg-slate-900/95 border border-slate-700 rounded-2xl p-3 sm:p-4 max-w-2xl w-full shadow-2xl flex flex-col gap-2 sm:gap-3 my-auto">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-display font-bold text-sm sm:text-base text-white">
                          {uiLang === 'en' ? 'Team Preview · Choose Your Lead' : 'Preview de Equipe · Escolha seu Titular (Lead)'}
                        </h3>
                        <p className="text-[11px] text-slate-400">
                          {uiLang === 'en' ? <>Analyze {opp.name}'s team before starting the battle</> : <>Analise a equipe de {opp.name} antes de abrir o combate</>}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-mono font-bold tabular-nums">
                        {timerText}
                      </span>
                    </div>

                    <div className="hidden sm:block bg-slate-950/80 border border-rose-500/30 rounded-xl p-2.5">
                      <div className="text-[10px] font-mono uppercase text-rose-300 mb-1.5">
                        {uiLang === 'en' ? 'Team of' : 'Equipe de'} {opp.name}
                      </div>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                        {opp.team.map((m) => (
                          <div
                            key={m.uid}
                            className="bg-slate-900/90 border border-slate-800 rounded-lg p-1.5 flex flex-col items-center text-center"
                          >
                            <img
                              src={spriteUrlFor(m, spriteMode, 'front')}
                              alt={m.name}
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 object-contain"
                            />
                            <span className="text-[10px] font-bold text-slate-200 truncate w-full">{m.name}</span>
                            <span className="text-[9px] font-mono text-slate-400">Nv.{m.level}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] font-mono uppercase text-emerald-300 mb-1.5">
                        {isSpectator
                          ? (uiLang === 'en' ? `Team of ${me.name}` : `Equipe de ${me.name}`)
                          : me.readyAction
                          ? (uiLang === 'en' ? `Lead confirmed! Waiting for ${opp.name}...` : `Lead confirmado! Aguardando ${opp.name}...`)
                          : isDoublesRoom
                            ? (uiLang === 'en' ? `Choose 4 to bring (the first 2 are the leads): ${bringSel.length}/4` : `Escolha 4 para levar (os 2 primeiros são os titulares): ${bringSel.length}/4`)
                            : (uiLang === 'en' ? 'Click your starting Pokémon:' : 'Clique no seu Pokémon inicial:')}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {me.team.map((m, idx) => (
                          <button
                            key={m.uid}
                            disabled={isSpectator || me.readyAction}
                            onClick={() => {
                              sound.playClick();
                              if (isDoublesRoom) {
                                setBringSel((prev) =>
                                  prev.includes(idx) ? prev.filter((x) => x !== idx) : prev.length >= 4 ? prev : [...prev, idx]
                                );
                              } else {
                                onAction({ type: 'lead', index: idx });
                              }
                            }}
                            className={`p-2 bg-slate-950 hover:bg-emerald-950/40 disabled:opacity-60 border rounded-xl flex items-center gap-2 text-left cursor-pointer transition ${
                              isDoublesRoom && bringSel.includes(idx) ? 'border-violet-400 bg-violet-950/40 ring-1 ring-violet-400/60' : 'border-slate-700 hover:border-emerald-400'
                            }`}
                          >
                            <img
                              src={spriteUrlFor(m, spriteMode, 'front')}
                              alt={m.name}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 object-contain shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white truncate flex items-center">
                                {m.shiny ? <span className="inline-flex items-center justify-center px-1 py-0.2 text-[10px] font-black text-amber-300 bg-amber-500/20 border border-amber-400/40 rounded mr-1">S</span> : ''}
                                {m.name}
                              </div>
                              <div className="text-[10px] font-mono text-slate-400">
                                Nv.{m.level} · {m.types.join('/')}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                    {isDoublesRoom && !isSpectator && !me.readyAction && (
                      <button
                        type="button"
                        disabled={bringSel.length === 0}
                        onClick={() => {
                          sound.playClick();
                          onAction({ type: 'lead', index: bringSel[0] ?? 0, bring: bringSel.length > 0 ? bringSel : undefined });
                        }}
                        className="min-h-11 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white text-sm font-black cursor-pointer"
                      >
                        {uiLang === 'en' ? 'Confirm the' : 'Confirmar os'} {bringSel.length}/4 {uiLang === 'en' ? 'leads' : 'titulares'}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* MATCH FINISHED OVERLAY */}
              {displayRoom.phase === 'finished' && (
                <div className="absolute inset-0 z-30 bg-slate-950/78 backdrop-blur-sm flex items-center justify-center p-4">
                  <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 max-w-md w-full shadow-2xl text-center flex flex-col items-center gap-3">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${
                        isSpectator
                          ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                          : didWin
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                          : 'bg-rose-500/20 border-rose-400 text-rose-300'
                      }`}
                    >
                      <Trophy className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-xl text-white">
                        {isSpectator
                          ? uiLang === 'en' ? `${displayRoom[displayRoom.winnerSide || 'p1'].name} won!` : `${displayRoom[displayRoom.winnerSide || 'p1'].name} Venceu!`
                          : didWin
                          ? uiLang === 'en' ? 'Victory in the Online Arena!' : 'Vitória na Arena Online!'
                          : uiLang === 'en' ? 'Defeat in the Arena' : 'Derrota na Arena'}
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">{displayRoom.winReason}</p>
                    </div>

                    {myEloInfo && (
                      <div className="px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs tabular-nums">
                        Rating:{' '}
                        <span className="font-bold text-white">{myEloInfo.newElo} ELO</span>{' '}
                        <span
                          className={`font-bold ${
                            myEloInfo.delta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          ({myEloInfo.delta >= 0 ? `+${myEloInfo.delta}` : myEloInfo.delta})
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 w-full pt-1">
                      {!isSpectator && (
                        <button
                          onClick={() => {
                            sound.playClick();
                            onRematch();
                          }}
                          disabled={displayRoom.rematchRequested[mySideKey]}
                          className="flex-1 py-2.5 px-3 bg-gradient-to-r from-emerald-600 to-cyan-600 hover:brightness-110 disabled:opacity-55 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          {displayRoom.rematchRequested[mySideKey]
                            ? displayRoom.rematchRequested[oppSideKey]
                              ? uiLang === 'en' ? 'Starting...' : 'Iniciando...'
                              : uiLang === 'en' ? 'Rematch Sent' : 'Revanche Enviada'
                            : displayRoom.rematchRequested[oppSideKey]
                            ? uiLang === 'en' ? 'Accept Rematch!' : 'Aceitar Revanche!'
                            : uiLang === 'en' ? 'Request Rematch' : 'Pedir Revanche'}
                        </button>
                      )}
                      <button
                        onClick={() => {
                          sound.playClick();
                          onLeave();
                        }}
                        className="flex-1 py-2.5 px-3 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold rounded-xl text-xs whitespace-nowrap cursor-pointer"
                      >
                        {uiLang === 'en' ? 'Back to Lobby' : 'Voltar ao Lobby'}
                      </button>
                    </div>
                    {!isSpectator && !displayRoom.rematchRequested[mySideKey] && (
                      <div className="text-[11px] text-slate-400 font-mono">{uiLang === 'en' ? '↻ Returning to the lobby automatically…' : '↻ Voltando ao lobby automaticamente…'}</div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* COMMAND DECK (Moves + Mega/Z + Inline Switch Bench) */}
            {!isSpectator && displayRoom.phase !== 'finished' && displayRoom.phase !== 'team_preview' && (
              <div className="bg-slate-900/95 border border-slate-700/80 rounded-2xl p-2.5 flex flex-col gap-2 shrink-0 shadow-xl">
                {isPlayingEvents ? (
                  <div className="py-3 px-3 rounded-xl bg-slate-950/90 border border-amber-500/35 flex items-center justify-between text-xs">
                    <span className="text-amber-200 font-semibold truncate">
                      {(activeBanner || (uiLang === 'en' ? 'Resolving turn in progress...' : 'Resolvendo turno em andamento...'))}
                    </span>
                    <span className="font-mono font-bold text-amber-300 tabular-nums shrink-0 ml-2">
                      {uiLang === 'en' ? 'Turn' : 'Turno'} {displayRoom.turn}
                    </span>
                  </div>
                ) : displayRoom.phase === 'forced_switch' ? (
                  me.needsSwitch ? (
                    <div className="text-xs font-bold text-amber-300 flex items-center justify-between">
                      <span>
                        {me.switchReason === 'pivot'
                          ? uiLang === 'en' ? 'Your tactical move opened a chance to switch! Choose who comes in:' : 'Seu golpe tático abriu espaço para troca! Escolha quem entra em campo:'
                          : uiLang === 'en' ? 'Your Pokémon fainted! Choose a replacement in the bar below:' : 'Seu Pokémon desmaiou! Escolha o substituto na barra abaixo:'}
                      </span>
                      <span className="font-mono tabular-nums">{timerText}</span>
                    </div>
                  ) : (
                    <div className="text-xs font-mono text-slate-300 py-2 text-center">
                      {uiLang === 'en' ? 'Waiting for' : 'Aguardando'} {opp.name}{uiLang === 'en' ? ' to send the next Pokémon...' : ' enviar o próximo Pokémon...'}
                    </div>
                  )
                ) : (isDoublesRoom ? submittedSlots[selectedSlot] : me.readyAction) ? (
                  <div className="py-2.5 px-3 rounded-xl bg-slate-950/90 border border-emerald-500/35 flex items-center justify-between text-xs">
                    <span className="text-emerald-300 font-semibold">
                      {uiLang === 'en' ? 'Move registered! Waiting for' : 'Jogada registrada! Aguardando decisão de'} {opp.name}...
                    </span>
                    <span className="font-mono font-bold text-amber-300 tabular-nums">{timerText}</span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {isDoublesRoom && (
                      <div className="flex items-center gap-1.5">
                        {(([0, 1] as const).map((sl) => {
                          const monSl = sl === 0 ? me.team[me.activeIdx] : me.team[me.active2Idx ?? -1];
                          if (!monSl) return null;
                          const doneSl = submittedSlots[sl];
                          const deadSl = monSl.hp <= 0;
                          return (
                            <button
                              key={sl}
                              type="button"
                              disabled={deadSl || doneSl}
                              onClick={() => { sound.playClick(); setSelectedSlot(sl); }}
                              className={`flex-1 min-h-11 px-2 py-1 rounded-lg border text-[11px] font-bold truncate cursor-pointer transition ${
                                selectedSlot === sl
                                  ? 'bg-violet-600/35 border-violet-400/70 text-violet-100'
                                  : deadSl
                                    ? 'bg-slate-950/60 border-slate-800 text-slate-600 cursor-not-allowed'
                                    : doneSl
                                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300 cursor-default'
                                      : 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-750'
                              }`}
                            >
                              {sl === 0 ? (uiLang === 'en' ? 'Left side' : 'Lado esquerdo') : (uiLang === 'en' ? 'Right side' : 'Lado direito')}: {monSl.name}{doneSl ? ' ✓' : ''}
                            </button>
                          );
                        }))}
                      </div>
                    )}
                    {zArmed && canZMove && (
                      <div className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/50 text-[11px] font-semibold text-amber-200 flex items-center justify-between gap-2">
                        <span className="truncate flex items-center gap-1.5">
                          <Zap className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          {uiLang === 'en' ? 'Z-Power armed! Choose which move to turn into a Z-Move:' : 'Poder Z armado! Escolha qual golpe transformar em Z-Move:'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setZArmed(false);
                          }}
                          className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-900/90 hover:bg-slate-800 text-amber-200 border border-amber-400/40 shrink-0 cursor-pointer flex items-center gap-1"
                        >
                          {settings.showHotkeyHints && (
                            <span className="px-1 rounded bg-slate-800 text-amber-300 font-mono text-[9px]">
                              {formatKeyLabel(settings.battleHotkeys.back)}
                            </span>
                          )}
                          {uiLang === 'en' ? 'Back' : 'Voltar'}
                        </button>
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      {/* 4 Competitive Moves (transform into Z-Moves when zArmed is active) */}
                      <div className="sm:col-span-9 grid grid-cols-2 gap-1.5">
                        {moveOptions.map((opt) => {
                          const {
                            idx,
                            mv,
                            shownMove,
                            zMv,
                            zCompat,
                            isZMode,
                            eff,
                            effBadge,
                            isChoiceBlocked,
                            isChoiceLockedThis,
                            isChargeLockedOther,
                            isChargeLockedThis,
                            isAssaultBlocked,
                            isZIncompatible,
                            moveDisabled,
                          } = opt;
                          const typeColor = TYPE_COLORS[shownMove.type] || '#64748b';
                          const slotHotkeys = [
                            settings.battleHotkeys.slot1,
                            settings.battleHotkeys.slot2,
                            settings.battleHotkeys.slot3,
                            settings.battleHotkeys.slot4,
                          ];
                          const slotKeyLabel = formatKeyLabel(slotHotkeys[idx] || String(idx + 1));

                          return (
                            <button
                              key={mv.id}
                              disabled={moveDisabled}
                              title={
                                isChargeLockedThis
                                  ? uiLang === 'en' ? `Turn 2: finish ${mv.name}!` : `Turno 2: finalize ${mv.name}!`
                                  : isChargeLockedOther
                                  ? uiLang === 'en' ? `Waiting to finish ${myActive?.chargingMoveName || 'charging move'}.` : `Aguardando finalizar ${myActive?.chargingMoveName || 'golpe em carregamento'}.`
                                  : isZIncompatible
                                  ? uiLang === 'en' ? `Incompatible with ${myActive?.heldItem}.` : `Incompatível com ${myActive?.heldItem}.`
                                  : isZMode
                                  ? uiLang === 'en' ? `${zMv.name} (via ${mv.name}) · Power ${zMv.power}` : `${zMv.name} (via ${mv.name}) · Poder ${zMv.power}`
                                  : isChoiceBlocked
                                  ? uiLang === 'en' ? `Locked by ${myActive?.heldItem}: switch Pokémon to unlock other moves.` : `Bloqueado por ${myActive?.heldItem}: troque de Pokémon para liberar outros golpes.`
                                  : isAssaultBlocked
                                  ? uiLang === 'en' ? 'Blocked by Assault Vest.' : 'Bloqueado por Assault Vest.'
                                  : undefined
                              }
                              onClick={() => {
                                sound.playClick();
                                const useZ = Boolean(zArmed && canZMove && zCompat);
                                setZArmed(false);
                                if (isDoublesRoom && needsTargetPick(mv) && oppActive2Mon && oppActive2Mon.hp > 0 && oppActive && oppActive.hp > 0) {
                                  setPendingTargetPick({ moveIndex: idx, useZ, mega: megaArmed });
                                } else {
                                  submitMoveAction(idx, useZ, megaArmed);
                                }
                              }}
                              style={getMoveButtonStyle(shownMove.type)}
                              className={`px-2.5 py-1.5 min-h-11 border-2 rounded-xl text-left flex flex-col gap-0.5 transition shadow-md ${
                                isChargeLockedOther || isChoiceBlocked || isAssaultBlocked || isZIncompatible
                                  ? 'opacity-35 grayscale cursor-not-allowed'
                                  : isChargeLockedThis
                                  ? 'hover:brightness-110 cursor-pointer ring-2 ring-emerald-300 shadow-[0_0_16px_rgba(52,211,153,0.5)]'
                                  : isZMode && zCompat
                                  ? 'hover:brightness-110 cursor-pointer ring-2 ring-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                                  : isChoiceLockedThis
                                  ? 'hover:brightness-110 cursor-pointer ring-2 ring-amber-300/80'
                                  : 'hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-display font-bold text-xs text-white truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] flex items-center gap-1">
                                  {settings.showHotkeyHints && (
                                    <span className="px-1 py-[0.5px] rounded bg-slate-950/75 border border-white/25 text-[9px] font-mono font-bold text-amber-200 shrink-0">
                                      {slotKeyLabel}
                                    </span>
                                  )}
                                  {(isChargeLockedOther || isChoiceBlocked || isAssaultBlocked || isZIncompatible) && (
                                    <Lock className="w-3 h-3 text-slate-200 shrink-0" />
                                  )}
                                  {isZMode && zCompat && <Zap className="w-3 h-3 text-amber-200 shrink-0" />}
                                  <span className="truncate">{shownMove.name}</span>
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  {isChargeLockedThis && (
                                    <span className="text-[8px] font-mono font-bold uppercase px-1 py-[1px] rounded bg-emerald-400 text-slate-950">
                                      {uiLang === 'en' ? 'Turn 2' : 'Turno 2'}
                                    </span>
                                  )}
                                  {isChoiceLockedThis && !isZMode && !isChargeLockedThis && (
                                    <span className="text-[8px] font-mono font-bold uppercase px-1 py-[1px] rounded bg-amber-400 text-slate-950">
                                      Choice
                                    </span>
                                  )}
                                  {shownMove.category === 'physical' ? (
                                    <Swords className="w-2.5 h-2.5 text-orange-300 drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]" />
                                  ) : shownMove.category === 'special' ? (
                                    <Flame className="w-2.5 h-2.5 text-sky-300 drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]" />
                                  ) : (
                                    <Shield className="w-2.5 h-2.5 text-emerald-300 drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]" />
                                  )}
                                  <span
                                    className="text-[9px] font-bold uppercase px-1.5 py-[1px] rounded text-white border border-white/25 shadow"
                                    style={{ backgroundColor: typeColor }}
                                  >
                                    {shownMove.type}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center justify-between text-[10px] font-mono text-white/90 tabular-nums drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
                                <span className="truncate">
                                  {isZMode && zCompat
                                    ? `Pwr ${shownMove.power} · via ${mv.name}`
                                    : `Pwr ${mv.power || '—'} · PP ${mv.pp}/${mv.maxPp}`}
                                </span>
                                {isChargeLockedThis ? (
                                  <span className="font-bold text-emerald-200 shrink-0">{uiLang === 'en' ? 'UNLEASH!' : 'DISPARAR!'}</span>
                                ) : isChargeLockedOther ? (
                                  <span className="font-bold text-slate-300 shrink-0">{uiLang === 'en' ? 'CHARGING' : 'CARREGANDO'}</span>
                                ) : isZIncompatible ? (
                                  <span className="font-bold text-rose-200 shrink-0">{uiLang === 'en' ? 'INCOMPATIBLE' : 'INCOMPATÍVEL'}</span>
                                ) : isChoiceBlocked ? (
                                  <span className="font-bold text-amber-200 shrink-0">{uiLang === 'en' ? 'LOCKED' : 'TRAVADO'}</span>
                                ) : isAssaultBlocked ? (
                                  <span className="font-bold text-rose-200 shrink-0">ASSAULT VEST</span>
                                ) : (
                                  settings.showTypeEffectiveness &&
                                  effBadge && (
                                    <span
                                      className={`font-bold shrink-0 ${
                                        eff >= 2
                                          ? 'text-emerald-200'
                                          : eff === 0
                                          ? 'text-rose-200'
                                          : 'text-amber-200'
                                      }`}
                                    >
                                      {effBadge}
                                    </span>
                                  )
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Mega Toggle + Z-Power Toggle Column */}
                      <div className="sm:col-span-3 flex sm:flex-col gap-1.5">
                        <button
                          disabled={!canMega}
                          onClick={() => {
                            sound.playClick();
                            setMegaArmed((v) => !v);
                          }}
                          title={
                            canMega
                              ? uiLang === 'en' ? 'Click to arm Mega Evolution this turn' : 'Clique para armar a Mega Evolução neste turno'
                              : uiLang === 'en' ? 'Mega unavailable: use this species Mega Stone (or Dragon Ascent on Rayquaza)' : 'Mega indisponível: use a pedra mega desta espécie (ou Dragon Ascent no Rayquaza)'
                          }
                          className={`flex-1 min-h-11 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition ${
                            !canMega
                              ? 'bg-slate-950/60 border-slate-800 text-slate-500 opacity-50 cursor-not-allowed'
                              : megaArmed
                              ? 'bg-amber-500 text-slate-950 border-amber-200 shadow-lg'
                              : 'bg-slate-950 hover:bg-amber-500/20 border-amber-500/50 text-amber-300'
                          }`}
                        >
                          {settings.showHotkeyHints && (
                            <span className="px-1 py-[0.5px] rounded bg-slate-900/90 border border-white/20 text-[9px] font-mono text-amber-200 shrink-0">
                              {formatKeyLabel(settings.battleHotkeys.mega)}
                            </span>
                          )}
                          <Flame className="w-3.5 h-3.5 shrink-0" />
                          {megaArmed ? (uiLang === 'en' ? 'Mega Armed' : 'Mega Armado') : (uiLang === 'en' ? 'Mega Evolve' : 'Mega Evoluir')}
                        </button>

                        <button
                          disabled={!canZMove}
                          onClick={() => {
                            sound.playClick();
                            setZArmed((v) => !v);
                          }}
                          title={
                            canZMove
                              ? uiLang === 'en' ? `${zMove.name} — Click to arm and select which move to turn into a Z-Move` : `${zMove.name} — Clique para armar e selecionar qual golpe transformar em Z-Move`
                              : uiLang === 'en' ? 'No Z-Crystal available' : 'Sem Z-Crystal disponível'
                          }
                          style={canZMove ? getMoveButtonStyle(zMove.type) : undefined}
                          className={`flex-1 min-h-11 px-2.5 py-1.5 rounded-xl border-2 text-[11px] font-bold flex items-center justify-center gap-1 min-w-0 cursor-pointer transition ${
                            !canZMove
                              ? 'bg-slate-950/60 border-slate-800 text-slate-500 opacity-50 cursor-not-allowed'
                              : zArmed
                              ? 'text-slate-950 bg-amber-300 border-white ring-2 ring-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.65)]'
                              : 'text-white hover:brightness-110 shadow-lg drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]'
                          }`}
                        >
                          {settings.showHotkeyHints && (
                            <span className="px-1 py-[0.5px] rounded bg-slate-950/75 border border-white/25 text-[9px] font-mono text-amber-200 shrink-0">
                              {formatKeyLabel(settings.battleHotkeys.zMove)}
                            </span>
                          )}
                          <Zap className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {zArmed
                              ? uiLang === 'en' ? 'Cancel Z' : 'Cancelar Z'
                              : canZMove
                              ? `Z: ${zMove.name.replace(/\s*\(Z\)$/i, '')}`
                              : 'Z-Move'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Inline Bench Switch Strip */}
                <div className="pt-1 border-t border-slate-800/90">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1 shrink-0 mr-1">
                      <RefreshCw className="w-3 h-3" /> {uiLang === 'en' ? 'Switch:' : 'Trocar:'}
                    </span>
                    {me.team.map((mon, idx) => {
                      const isCurrent = idx === me.activeIdx || (isDoublesRoom && idx === me.active2Idx);
                      const dead = mon.hp <= 0;
                      const canSwitchHere =
                        !isPlayingEvents &&
                        !isChargingTurn2 &&
                        !dead &&
                        !isCurrent &&
                        !(isDoublesRoom ? submittedSlots[selectedSlot] : me.readyAction) &&
                        (displayRoom.phase === 'battle' ||
                          (displayRoom.phase === 'forced_switch' && me.needsSwitch));
                      return (
                        <button
                          key={mon.uid}
                          disabled={!canSwitchHere}
                          onClick={() => {
                            sound.playClick();
                            onAction({ type: 'switch', index: idx, ...(isDoublesRoom ? { slot: selectedSlot } : {}) } as never);
                          }}
                          className={`px-2 py-1 min-h-11 rounded-lg border flex items-center gap-1.5 shrink-0 transition ${
                            isCurrent
                              ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200'
                              : dead
                              ? 'bg-slate-950/50 border-slate-800 text-slate-500 opacity-40 cursor-not-allowed'
                              : canSwitchHere
                              ? 'bg-slate-950 hover:bg-slate-800 border-slate-700 hover:border-cyan-400 text-white cursor-pointer'
                              : 'bg-slate-950/70 border-slate-800 text-slate-400 opacity-65'
                          }`}
                        >
                          <img
                            src={spriteUrlFor(mon, spriteMode, 'front')}
                            alt={mon.name}
                            referrerPolicy="no-referrer"
                            className="w-6 h-6 object-contain shrink-0"
                          />
                          <div className="text-left">
                            <div className="text-[10px] font-bold leading-tight whitespace-nowrap">
                              {mon.name}
                            </div>
                            <div className="text-[9px] font-mono text-slate-400 tabular-nums whitespace-nowrap">
                              {Math.round((mon.hp / Math.max(1, mon.maxHp)) * 100)}%
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Turn Log + Opponent Intel + Multiplayer Chat */}
          <aside className="lg:col-span-4 bg-slate-900/95 border border-slate-700/80 rounded-2xl flex flex-col h-[250px] lg:h-auto lg:min-h-[190px] lg:max-h-none overflow-hidden shadow-xl order-last">
            <div className="grid grid-cols-3 border-b border-slate-800 shrink-0">
              <button
                onClick={() => setRightTab('log')}
                className={`py-2 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition ${
                  rightTab === 'log'
                    ? 'bg-slate-800 text-amber-300 border-b-2 border-amber-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Swords className="w-3.5 h-3.5" /> Log
              </button>
              <button
                onClick={() => setRightTab('intel')}
                className={`py-2 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition ${
                  rightTab === 'intel'
                    ? 'bg-slate-800 text-sky-300 border-b-2 border-sky-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Eye className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Moves' : 'Golpes'}
              </button>
              <button
                onClick={() => setRightTab('chat')}
                className={`py-2 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition ${
                  rightTab === 'chat'
                    ? 'bg-slate-800 text-emerald-300 border-b-2 border-emerald-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" /> Chat ({displayRoom.chat.length})
              </button>
            </div>

            {rightTab === 'log' && (
              <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-1 text-xs font-mono">
                {displayRoom.logs.map((entry) => (
                  <div key={entry.id} className={logEntryColor(entry)}>
                    {entry.text}
                  </div>
                ))}
                <div ref={logBottomRef} />
              </div>
            )}

            {rightTab === 'intel' && (
              <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
                <div className="text-[10px] font-mono uppercase text-slate-400">
                  {uiLang === 'en' ? 'Revealed moves of' : 'Golpes revelados de'} {opp.name}
                </div>
                {opp.team.map((m) => (
                  <div
                    key={m.uid}
                    className={`p-2 rounded-xl border bg-slate-950/80 ${
                      m.hp <= 0 ? 'border-slate-800 opacity-50' : 'border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={spriteUrlFor(m, spriteMode, 'front')}
                          alt={m.name}
                          referrerPolicy="no-referrer"
                          className="w-7 h-7 object-contain shrink-0"
                        />
                        <span className="text-xs font-bold text-white truncate">{m.name}</span>
                      </div>
                      <span className="text-[10px] font-mono text-rose-300 tabular-nums shrink-0">
                        {Math.round((m.hp / Math.max(1, m.maxHp)) * 100)}%
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {m.revealedMoves && m.revealedMoves.length > 0 ? (
                        m.revealedMoves.map((mv) => (
                          <span
                            key={mv}
                            className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-mono text-slate-200"
                          >
                            {mv}
                          </span>
                        ))
                      ) : (
                        <span className="text-[10px] text-slate-500 italic">{uiLang === 'en' ? 'No revealed moves' : 'Nenhum golpe revelado'}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {rightTab === 'chat' && (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="px-2.5 py-1.5 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between gap-1.5 shrink-0">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-sky-300">
                    <Languages className="w-3.5 h-3.5" />
                    <span>{uiLang === 'en' ? 'Translator' : 'Tradutor'}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <select
                      value={settings.chatLanguage}
                      onChange={(e) => {
                        sound.playClick();
                        updateGameSettings((p) => ({
                          ...p,
                          chatLanguage: e.target.value as ChatLanguageCode,
                        }));
                      }}
                      aria-label={uiLang === 'en' ? 'PvP chat language' : 'Idioma do chat PvP'}
                      className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] font-semibold text-slate-100 cursor-pointer focus:outline-none focus:border-sky-400"
                    >
                      {CHAT_LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.flag} {l.short}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        updateGameSettings((p) => ({
                          ...p,
                          chatAutoTranslate: !p.chatAutoTranslate,
                        }));
                      }}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer transition ${
                        settings.chatAutoTranslate
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                          : 'bg-slate-800 border-slate-700 text-slate-400'
                      }`}
                    >
                      {settings.chatAutoTranslate ? 'Auto ON' : 'Auto OFF'}
                    </button>
                  </div>
                </div>

                {pvpTranslatorWarning && (
                  <div className="px-2.5 py-1 bg-amber-500/10 border-b border-amber-500/30 text-[10px] text-amber-200 flex items-center justify-between gap-1.5 shrink-0">
                    <span className="truncate">{pvpTranslatorWarning}</span>
                    <button
                      type="button"
                      onClick={retryPvpTranslation}
                      className="px-1.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-2.5 h-2.5" /> {uiLang === 'en' ? 'Retry' : 'Tentar'}
                    </button>
                  </div>
                )}

                <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-1.5 text-xs">
                  {displayRoom.chat.length === 0 ? (
                    <div className="text-slate-500 text-center py-6 text-[11px]">
                      {uiLang === 'en' ? 'Chat live with your opponent or spectators!' : 'Converse ao vivo com seu oponente ou espectadores!'}
                    </div>
                  ) : (
                    displayRoom.chat.map((c) => {
                      const tr = getPvpChatTranslation(c.text);
                      const isTranslated = Boolean(
                        tr && !tr.sameLanguage && tr.translated && tr.translated !== c.text
                      );
                      const showingOriginal = Boolean(showOriginalChatMap[c.id]);
                      const displayedText = isTranslated && !showingOriginal ? tr!.translated : c.text;
                      return (
                        <div key={c.id} className="bg-slate-950/75 border border-slate-800/80 rounded-lg px-2.5 py-1.5">
                          <div>
                            <span className="font-bold text-amber-300">{c.sender}: </span>
                            <span className="text-slate-200 break-words">{displayedText}</span>
                          </div>
                          {isTranslated && (
                            <button
                              type="button"
                              onClick={() =>
                                setShowOriginalChatMap((prev) => ({ ...prev, [c.id]: !prev[c.id] }))
                              }
                              className="mt-0.5 flex items-center gap-1 text-[9px] font-mono text-sky-300/80 hover:text-sky-200 cursor-pointer"
                            >
                              <Languages className="w-2.5 h-2.5" />
                              <span>
                                {showingOriginal
                                  ? uiLang === 'en' ? 'Show translation' : 'Ver traduzido'
                                  : uiLang === 'en' ? `Translated from ${tr!.detectedLang} · Show original` : `Traduzido de ${tr!.detectedLang} · Ver original`}
                              </span>
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {pvpChatTranslating && (
                  <div className="px-2.5 py-0.5 text-[10px] text-sky-300 bg-slate-950 border-t border-slate-800 shrink-0">
                    {uiLang === 'en' ? 'Translating chat...' : 'Traduzindo chat...'}
                  </div>
                )}

                <form
                  onSubmit={handleSubmitChat}
                  className="p-2 border-t border-slate-800 flex items-center gap-1.5 shrink-0"
                >
                  <input
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    placeholder={uiLang === 'en' ? 'Send a message...' : 'Enviar mensagem...'}
                    maxLength={180}
                    className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-400"
                  />
                  <button
                    type="submit"
                    className="p-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            )}
          </aside>
        </div>
      </div>

      {optionsOpen && <OptionsModal onClose={() => setOptionsOpen(false)} />}
    </div>
  );
};
