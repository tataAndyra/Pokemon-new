import { useMemo } from 'react';
import type { ChatLanguageCode } from './settings';
import {
  isTrivialBuiltInText,
  translateBatchWithBuiltInEngine,
  translateWithBuiltInEngine,
} from './localChatTranslator';

export type ChatChannelId = 'global' | 'trade' | 'help' | 'pvp';

export const CHAT_CHANNELS: {
  id: ChatChannelId;
  label: string;
  tagPrefix: string;
  placeholíder: string;
  badgeColor: string;
}[] = [
  {
    id: 'global',
    label: 'Global',
    tagPrefix: '',
    placeholíder: 'Mensagem no chat global...',
    badgeColor: 'text-sky-300',
  },
  {
    id: 'trade',
    label: 'Trocas',
    tagPrefix: '[#troca] ',
    placeholíder: 'Anunciar troca ou compra/venda...',
    badgeColor: 'text-amber-300',
  },
  {
    id: 'help',
    label: 'Ajuda',
    tagPrefix: '[#ajuda] ',
    placeholíder: 'Pedir ou responder dúvidas do jogo...',
    badgeColor: 'text-emerald-300',
  },
  {
    id: 'pvp',
    label: 'PvP',
    tagPrefix: '[#pvp] ',
    placeholíder: 'Chamar para PvP ou avisar hordas...',
    badgeColor: 'text-rose-300',
  },
];

export function encodeChannelMessage(channel: ChatChannelId, rawText: string): string {
  const clean = rawText.trim().replace(/\s+/g, ' ');
  if (!clean) return '';
  if (channel === 'global') return clean.slice(0, 200);
  const def = CHAT_CHANNELS.find((c) => c.id === channel);
  const prefix = def?.tagPrefix || '';
  const maxBody = Math.max(20, 200 - prefix.length);
  return `${prefix}${clean.slice(0, maxBody)}`;
}

export function parseChannelMessage(rawText: string): {
  channel: ChatChannelId;
  cleanText: string;
} {
  const trimmed = (rawText || '').trim();
  const match = trimmed.match(/^\[#(troca|trade|ajuda|help|pvp)\]\s*(.*)$/i);
  if (!match) {
    return { channel: 'global', cleanText: trimmed };
  }
  const tag = match[1].toLowerCase();
  const body = match[2].trim();
  if (tag === 'troca' || tag === 'trade') {
    return { channel: 'trade', cleanText: body || trimmed };
  }
  if (tag === 'ajuda' || tag === 'help') {
    return { channel: 'help', cleanText: body || trimmed };
  }
  return { channel: 'pvp', cleanText: body || trimmed };
}

export interface TranslatedEntry {
  original: string;
  translated: string;
  detectedLang: string;
  sameLanguage: boolean;
}

export function isTrivialChatText(text: string): boolean {
  return isTrivialBuiltInText(text);
}

/**
 * Built-in zero-dependency batch translator (no external API keys or third-party quota required).
 */
export async function translateTextsBatch(
  texts: string[],
  targetLang: ChatLanguageCode
): Promise<{ items: TranslatedEntry[]; error: string | null }> {
  const items = translateBatchWithBuiltInEngine(texts, targetLang);
  return { items, error: null };
}

export function useAutoTranslatedTexts(
  texts: string[],
  targetLang: ChatLanguageCode,
  enabled: boolean
) {
  const signature = enabled ? `${targetLang}::${texts.join('\u0001')}` : 'off';

  const translationMap = useMemo(() => {
    const map = new Map<string, TranslatedEntry>();
    if (!enabled) return map;
    for (const raw of texts) {
      const clean = raw.trim().slice(0, 280);
      if (!clean || isTrivialBuiltInText(clean) || map.has(clean)) continue;
      map.set(clean, translateWithBuiltInEngine(clean, targetLang));
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, targetLang, enabled]);

  const getTranslation = (rawText: string): TranslatedEntry | null => {
    if (!enabled) return null;
    const clean = rawText.trim().slice(0, 280);
    if (!clean || isTrivialBuiltInText(clean)) return null;
    return translationMap.get(clean) || translateWithBuiltInEngine(clean, targetLang);
  };

  return {
    getTranslation,
    translating: false,
    translatorWarning: null as string | null,
    retryPending: () => {},
    version: 0,
  };
}
