import { useEffect, useState } from 'react';
import type { SpriteMode } from '../types/game';

export interface BattleHotkeys {
  slot1: string; // Root: Lutar | Fight: Golpe 1
  slot2: string; // Root: Pokémon | Fight: Golpe 2
  slot3: string; // Root: Mochila | Fight: Golpe 3
  slot4: string; // Root: Fugir | Fight: Golpe 4
  back: string;  // Voltar / Cancelar
  zMove: string; // Z-Move
  mega: string;  // Mega Evolução
}

export interface OverworldHotkeys {
  interact: string;
  bike: string;
  fish: string;
  map: string;
  bag: string;
  pc: string;
}

export type ChatLanguageCode = 'pt' | 'en' | 'es' | 'fr' | 'de' | 'ja' | 'ko' | 'zh';

export const CHAT_LANGUAGES: {
  code: ChatLanguageCode;
  short: string;
  label: string;
  flag: string;
}[] = [
  { code: 'pt', short: 'PT', label: 'Português', flag: '🇧🇷' },
  { code: 'en', short: 'EN', label: 'English', flag: '🇺🇸' },
  { code: 'es', short: 'ES', label: 'Español', flag: '🇪🇸' },
  { code: 'fr', short: 'FR', label: 'Français', flag: '🇫🇷' },
  { code: 'de', short: 'DE', label: 'Deutsch', flag: '🇩🇪' },
  { code: 'ja', short: 'JA', label: '日本語', flag: '🇯🇵' },
  { code: 'ko', short: 'KO', label: '한국어', flag: '🇰🇷' },
  { code: 'zh', short: 'ZH', label: '中文', flag: '🇨🇳' },
];

const CHAT_LANG_SET = new Set<string>(CHAT_LANGUAGES.map((l) => l.code));

export interface GameSettings {
  battleHotkeys: BattleHotkeys;
  overworldHotkeys: OverworldHotkeys;
  battleSpeed: 'normal' | 'fast';
  showHotkeyHints: boolean;
  showTypeEffectiveness: boolean;
  showExpBar: boolean;
  autoConfirmVictory: boolean;
  spriteMode: SpriteMode;
  chatLanguage: ChatLanguageCode;
  chatAutoTranslate: boolean;
  /** Idioma da interface (menus/telas). Narração de batalha permanece em PT nesta versão. */
  uiLanguage: 'pt' | 'en';
}

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  battleHotkeys: {
    slot1: '1',
    slot2: '2',
    slot3: '3',
    slot4: '4',
    back: '5',
    zMove: '6',
    mega: '7',
  },
  overworldHotkeys: {
    interact: 'e',
    bike: 'b',
    fish: 'f',
    map: 'm',
    bag: 'i',
    pc: 'p',
  },
  battleSpeed: 'normal',
  showHotkeyHints: true,
  showTypeEffectiveness: true,
  showExpBar: true,
  autoConfirmVictory: true,
  spriteMode: '3d_showdown',
  chatLanguage: 'pt',
  chatAutoTranslate: true,
  uiLanguage: 'pt',
};

const STORAGE_KEY = 'pkm_game_settings_v1';

export function normalizeHotkey(key: string): string {
  const k = key.toLowerCase();
  if (k === ' ') return 'space';
  return k;
}

export function matchesHotkey(eventKey: string, boundKey: string): boolean {
  return normalizeHotkey(eventKey) === normalizeHotkey(boundKey);
}

export function formatKeyLabel(key: string): string {
  const norm = normalizeHotkey(key);
  if (!norm) return '—';
  if (norm === 'space' || norm === ' ') return getGameSettings().uiLanguage === 'en' ? 'SPACE' : 'ESPAÇO';
  if (norm === 'escape') return 'ESC';
  if (norm === 'enter') return 'ENTER';
  if (norm === 'backspace') return 'BACK';
  if (norm === 'tab') return 'TAB';
  if (norm === 'shift') return 'SHIFT';
  if (norm === 'control') return 'CTRL';
  if (norm === 'alt') return 'ALT';
  if (norm === 'arrowup') return '↑';
  if (norm === 'arrowdown') return '↓';
  if (norm === 'arrowleft') return '←';
  if (norm === 'arrowright') return '→';
  return norm.toUpperCase();
}

function sanitizeSettings(raw: Partial<GameSettings> | null | undefined): GameSettings {
  const base = DEFAULT_GAME_SETTINGS;
  if (!raw || typeof raw !== 'object') {
    return {
      ...base,
      battleHotkeys: { ...base.battleHotkeys },
      overworldHotkeys: { ...base.overworldHotkeys },
    };
  }
  return {
    battleHotkeys: {
      slot1: typeof raw.battleHotkeys?.slot1 === 'string' && raw.battleHotkeys.slot1 ? normalizeHotkey(raw.battleHotkeys.slot1) : base.battleHotkeys.slot1,
      slot2: typeof raw.battleHotkeys?.slot2 === 'string' && raw.battleHotkeys.slot2 ? normalizeHotkey(raw.battleHotkeys.slot2) : base.battleHotkeys.slot2,
      slot3: typeof raw.battleHotkeys?.slot3 === 'string' && raw.battleHotkeys.slot3 ? normalizeHotkey(raw.battleHotkeys.slot3) : base.battleHotkeys.slot3,
      slot4: typeof raw.battleHotkeys?.slot4 === 'string' && raw.battleHotkeys.slot4 ? normalizeHotkey(raw.battleHotkeys.slot4) : base.battleHotkeys.slot4,
      back: typeof raw.battleHotkeys?.back === 'string' && raw.battleHotkeys.back ? normalizeHotkey(raw.battleHotkeys.back) : base.battleHotkeys.back,
      zMove: typeof raw.battleHotkeys?.zMove === 'string' && raw.battleHotkeys.zMove ? normalizeHotkey(raw.battleHotkeys.zMove) : base.battleHotkeys.zMove,
      mega: typeof raw.battleHotkeys?.mega === 'string' && raw.battleHotkeys.mega ? normalizeHotkey(raw.battleHotkeys.mega) : base.battleHotkeys.mega,
    },
    overworldHotkeys: {
      interact: typeof raw.overworldHotkeys?.interact === 'string' && raw.overworldHotkeys.interact ? normalizeHotkey(raw.overworldHotkeys.interact) : base.overworldHotkeys.interact,
      bike: typeof raw.overworldHotkeys?.bike === 'string' && raw.overworldHotkeys.bike ? normalizeHotkey(raw.overworldHotkeys.bike) : base.overworldHotkeys.bike,
      fish: typeof raw.overworldHotkeys?.fish === 'string' && raw.overworldHotkeys.fish ? normalizeHotkey(raw.overworldHotkeys.fish) : base.overworldHotkeys.fish,
      map: typeof raw.overworldHotkeys?.map === 'string' && raw.overworldHotkeys.map ? normalizeHotkey(raw.overworldHotkeys.map) : base.overworldHotkeys.map,
      bag: typeof raw.overworldHotkeys?.bag === 'string' && raw.overworldHotkeys.bag ? normalizeHotkey(raw.overworldHotkeys.bag) : base.overworldHotkeys.bag,
      pc: typeof raw.overworldHotkeys?.pc === 'string' && raw.overworldHotkeys.pc ? normalizeHotkey(raw.overworldHotkeys.pc) : base.overworldHotkeys.pc,
    },
    battleSpeed: raw.battleSpeed === 'fast' ? 'fast' : 'normal',
    showHotkeyHints: typeof raw.showHotkeyHints === 'boolean' ? raw.showHotkeyHints : base.showHotkeyHints,
    showTypeEffectiveness: typeof raw.showTypeEffectiveness === 'boolean' ? raw.showTypeEffectiveness : base.showTypeEffectiveness,
    showExpBar: typeof raw.showExpBar === 'boolean' ? raw.showExpBar : base.showExpBar,
    autoConfirmVictory: typeof raw.autoConfirmVictory === 'boolean' ? raw.autoConfirmVictory : base.autoConfirmVictory,
    // Modo fixo 3D: a opção 2D/3D foi removida do jogo (roda como sempre rodou).
    spriteMode: '3d_showdown',
    chatLanguage:
      typeof raw.chatLanguage === 'string' && CHAT_LANG_SET.has(raw.chatLanguage)
        ? (raw.chatLanguage as ChatLanguageCode)
        : base.chatLanguage,
    chatAutoTranslate:
      typeof raw.chatAutoTranslate === 'boolean' ? raw.chatAutoTranslate : base.chatAutoTranslate,
    uiLanguage: raw.uiLanguage === 'en' ? 'en' : 'pt',
  };
}

let cachedSettings: GameSettings | null = null;
const listeners = new Set<() => void>();

export function getGameSettings(): GameSettings {
  if (cachedSettings) return cachedSettings;
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        cachedSettings = sanitizeSettings(JSON.parse(raw));
        return cachedSettings;
      }
    } catch {
      // ignore storage errors
    }
  }
  cachedSettings = sanitizeSettings(null);
  return cachedSettings;
}

function persistAndNotify(next: GameSettings) {
  cachedSettings = next;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  }
  listeners.forEach((fn) => fn());
}

export function updateGameSettings(updater: (prev: GameSettings) => GameSettings) {
  const current = getGameSettings();
  const next = sanitizeSettings(updater(current));
  persistAndNotify(next);
}

export function resetGameSettings() {
  persistAndNotify(sanitizeSettings(null));
}

export function subscribeGameSettings(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useGameSettings(): GameSettings {
  const [settings, setSettings] = useState<GameSettings>(() => getGameSettings());
  useEffect(() => {
    setSettings(getGameSettings());
    return subscribeGameSettings(() => {
      setSettings(getGameSettings());
    });
  }, []);
  return settings;
}
