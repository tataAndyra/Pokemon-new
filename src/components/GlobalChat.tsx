import React, { useState, useEffect, useRef, useMemo } from 'react';
import { MessageSquare, Send, X, Languages, Lock, Megaphone, RefreshCw } from 'lucide-react';
import { sendRealtimeChat, useRealtimeChat } from '../utils/realtime';
import type { PvpGlobalAnnouncement } from '../types/pvp';
import { sound } from '../utils/audio';
import {
  CHAT_LANGUAGES,
  ChatLanguageCode,
  updateGameSettings,
  useGameSettings,
} from '../utils/settings';
import {
  CHAT_CHANNELS,
  ChatChannelId,
  encodeChannelMessage,
  parseChannelMessage,
  translateTextsBatch,
  useAutoTranslatedTexts,
} from '../utils/chatTranslation';
import { useUiLanguage } from '../utils/i18n';

interface Props {
  uid: string;
  isAuthenticated: boolean;
  announcements?: PvpGlobalAnnouncement[];
  inBattle?: boolean;
}

export const GlobalChat: React.FC<Props> = ({
  uid,
  isAuthenticated,
  announcements = [],
  inBattle = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  // Mobile (pointer coarse): chat fechado vira bolinha discreta pra não poluir a tela
  const [coarsePointer, setCoarsePointer] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false
  );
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
  const [activeChannel, setActiveChannel] = useState<ChatChannelId>('global');
  const [inputText, setInputText] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [sendError, setSendError] = useState<string | null>(null);
  const [translatingDraft, setTranslatingDraft] = useState(false);
  const [showOriginalMap, setShowOriginalMap] = useState<Record<string, boolean>>({});
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const isOpenRef = useRef(isOpen);
  const lastAnnCountRef = useRef(0);
  const lastChatCountRef = useRef(0);

  const settings = useGameSettings();
  const uiLang = useUiLanguage();

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    if (inBattle) {
      setIsOpen(false);
    }
  }, [inBattle]);

  // Chat em tempo real via servidor próprio (/ws/realtime): SEM Firestore,
  // SEM cota. O histórico vem no `chat:history` e mensagens novas chegam por
  // broadcast enquanto a conexão está viva.
  const realtime = useRealtimeChat();
  const chatMessages = isAuthenticated ? realtime.chat : [];
  const chatCount = chatMessages.length;
  useEffect(() => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      lastChatCountRef.current = 0;
      return;
    }
    if (!isOpenRef.current && chatCount > lastChatCountRef.current) {
      setUnreadCount((c) => c + 1);
    }
    lastChatCountRef.current = chatCount;
  }, [isAuthenticated, chatCount]);

  useEffect(() => {
    if (announcements.length > lastAnnCountRef.current) {
      const diff = announcements.length - lastAnnCountRef.current;
      lastAnnCountRef.current = announcements.length;
      if (!isOpenRef.current) {
        setUnreadCount((c) => c + diff);
      }
    }
  }, [announcements.length]);

  const combinedFeed = useMemo(() => {
    const annItems = announcements
      .filter(() => activeChannel === 'global' || activeChannel === 'pvp')
      .map((a) => ({
        id: a.id,
        senderName: uiLang === 'en' ? 'Vermilion Herald' : 'Arauto de Vermilion',
        cleanText: a.text,
        channel: activeChannel,
        uid: '__system_vermilion__',
        createdAt: a.createdAt,
        isAnnouncement: true,
      }));

    const chatItems = chatMessages
      .map((m) => {
        const parsed = parseChannelMessage(m.text);
        return {
          id: `rt_${m.id}`,
          senderName: m.senderName,
          cleanText: parsed.cleanText,
          channel: parsed.channel,
          uid: m.uid,
          createdAt: m.createdAt,
          isAnnouncement: false,
        };
      })
      .filter((item) => item.channel === activeChannel);

    return [...chatItems, ...annItems].sort((a, b) => a.createdAt - b.createdAt).slice(-60);
  }, [chatMessages, announcements, activeChannel, uiLang]);

  const textsToTranslate = useMemo(
    () => combinedFeed.map((m) => m.cleanText),
    [combinedFeed]
  );

  const { getTranslation, translating, translatorWarning, retryPending } = useAutoTranslatedTexts(
    textsToTranslate,
    settings.chatLanguage,
    settings.chatAutoTranslate && isOpen
  );

  useEffect(() => {
    if (isOpen) {
      setUnreadCount(0);
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, combinedFeed.length, activeChannel]);

  const CHAT_OFFLINE_MSG = uiLang === 'en' ? 'Connecting to the server… please try again in a moment.' : 'Conectando ao servidor… tenta de novo em instantes.';
  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) return;
    const encoded = encodeChannelMessage(activeChannel, inputText);
    if (!encoded) return;
    setSendError(null);
    sound.playClick();
    // Resultado tri-state: só 'rate_limited' justifica "espera um instante";
    // 'offline' (servidor dormindo/reconectando) reconecta e avisa certo.
    const result = sendRealtimeChat(encoded);
    if (result === 'sent') {
      setInputText('');
      return;
    }
    if (result === 'rate_limited') {
      setSendError(uiLang === 'en' ? 'You sent that too fast — please wait a moment.' : 'Mandou rápido demais — espera um instante.');
      return;
    }
    setSendError(CHAT_OFFLINE_MSG);
  };

  // Voltou a conexão: some o aviso de "conectando" (senão fica defasado).
  useEffect(() => {
    if (realtime.authed && sendError === CHAT_OFFLINE_MSG) setSendError(null);
  }, [realtime.authed, sendError]);

  const handleTranslateDraft = async () => {
    const raw = inputText.trim();
    if (!raw || translatingDraft) return;
    // If user reads in PT, quick-translate draft to English so non-translator peers can read too; otherwise translate into their selected chatLanguage
    const draftTarget: ChatLanguageCode = settings.chatLanguage === 'pt' ? 'en' : settings.chatLanguage;
    setTranslatingDraft(true);
    setSendError(null);
    const { items, error } = await translateTextsBatch([raw], draftTarget);
    setTranslatingDraft(false);
    if (error) {
      setSendError(error);
      return;
    }
    const translated = items[0]?.translated?.trim();
    if (translated) {
      sound.playClick();
      setInputText(translated.slice(0, 185));
    }
  };

  const activeChannelMeta = CHAT_CHANNELS.find((c) => c.id === activeChannel) || CHAT_CHANNELS[0];
  const currentLangMeta = CHAT_LANGUAGES.find((l) => l.code === settings.chatLanguage) || CHAT_LANGUAGES[0];

  // Mobile: durante batalha o flutuante some inteiro (painel inclusive) —
  // antes, chat aberto sobre o mapa continuava por cima dos botões.
  if (inBattle) return null;

  return (
    <div
      className={`fixed z-50 flex flex-col items-end ${
        isOpen
          ? 'bottom-4 right-2 sm:right-4'
          : coarsePointer
            ? 'bottom-[calc(max(12px,env(safe-area-inset-bottom))+104px)] right-2'
            : 'bottom-4 right-4'
      }`}
    >
      {!isOpen && !inBattle &&
        (coarsePointer ? (
          <button
            onClick={() => setIsOpen(true)}
            title={uiLang === 'en' ? 'Open Multilingual Chat' : 'Abrir Chat Multilíngue'}
            aria-label={uiLang === 'en' ? 'Open Multilingual Chat' : 'Abrir Chat Multilíngue'}
            className="relative w-11 h-11 sm:w-11 sm:h-11 rounded-full bg-sky-600/25 hover:bg-sky-500/75 border border-sky-300/40 hover:border-sky-300/80 opacity-70 sm:opacity-25 hover:opacity-95 transition-all duration-200 flex items-center justify-center cursor-pointer touch-none"
          >
            <MessageSquare className="w-4 h-4 text-sky-200" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-red-500 text-white font-mono text-[9px] shadow-md">
                {unreadCount}
              </span>
            )}
          </button>
        ) : (
          <button
            onClick={() => setIsOpen(true)}
            className="relative px-3 py-2 sm:px-4 sm:py-3 rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white font-display font-bold text-[11px] sm:text-xs shadow-2xl flex items-center gap-1.5 sm:gap-2 cursor-pointer transition border border-sky-400/50"
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span>Chat<span className="hidden min-[420px]:inline">{uiLang === 'en' ? ' & Translator' : ' & Tradutor'}</span></span>
            {settings.chatAutoTranslate && (
              <span className="px-1.5 py-0.5 rounded bg-white/15 text-[10px] font-mono">
                {currentLangMeta.short}
              </span>
            )}
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 px-2 py-0.5 rounded-full bg-red-500 text-white font-mono text-[10px] shadow-md">
                {unreadCount}
              </span>
            )}
          </button>
        ))}

      {isOpen && (
        <>
          {/* Toque fora fecha o chat (essencial no mobile/paisagem) */}
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} aria-hidden="true" />
        <div className="relative z-50 bg-slate-900 border border-slate-700 rounded-2xl w-[min(92vw,340px)] sm:w-[410px] h-[min(470px,calc(100dvh-5rem))] flex flex-col shadow-2xl overflow-hidden backdrop-blur-md">
          {/* Header with Language Picker & Auto-Translate Toggle */}
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-950 border-b border-slate-800 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Languages className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="font-display font-bold text-xs text-white truncate">
                {uiLang === 'en' ? 'Multilingual Chat' : 'Chat Multilíngue'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <select
                value={settings.chatLanguage}
                onChange={(e) => {
                  sound.playClick();
                  updateGameSettings((p) => ({
                    ...p,
                    chatLanguage: e.target.value as ChatLanguageCode,
                  }));
                }}
                title={uiLang === 'en' ? 'Your automatic reading language' : 'Seu idioma de leitura automática'}
                aria-label={uiLang === 'en' ? 'Translator language' : 'Idioma do tradutor'}
                className="bg-slate-900 border border-slate-700 rounded-lg px-1.5 py-1 text-[11px] font-semibold text-slate-100 cursor-pointer focus:outline-none focus:border-sky-400"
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
                  updateGameSettings((p) => ({ ...p, chatAutoTranslate: !p.chatAutoTranslate }));
                }}
                title={uiLang === 'en' ? 'Turn automatic translation on or off' : 'Ligar ou desligar tradução automática'}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer transition ${
                  settings.chatAutoTranslate
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                {settings.chatAutoTranslate ? 'Auto ON' : 'Auto OFF'}
              </button>

              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                aria-label={uiLang === 'en' ? 'Close Chat' : 'Fechar Chat'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Channels Bar */}
          <div className="grid grid-cols-4 border-b border-slate-800 bg-slate-950/75 shrink-0">
            {CHAT_CHANNELS.map((ch) => {
              const active = activeChannel === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setActiveChannel(ch.id);
                  }}
                  className={`py-2 text-[11px] font-bold cursor-pointer transition border-b-2 ${
                    active
                      ? `bg-slate-900 ${ch.badgeColor} border-current`
                      : 'text-slate-400 hover:text-slate-200 border-transparent'
                  }`}
                >
                  {ch.label}
                </button>
              );
            })}
          </div>

          {/* Non-blocking Translator Status / Fallback Warning */}
          {translatorWarning && (
            <div className="px-3 py-1.5 bg-amber-500/10 border-b border-amber-500/30 text-[10px] text-amber-200 flex items-center justify-between gap-2 shrink-0">
              <span className="truncate">{translatorWarning}</span>
              <button
                type="button"
                onClick={retryPending}
                className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 font-bold flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-2.5 h-2.5" /> {uiLang === 'en' ? 'Retry' : 'Tentar'}
              </button>
            </div>
          )}

          {/* Message Feed */}
          <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2.5 bg-slate-900/90">
            {!isAuthenticated && combinedFeed.length === 0 && (
              <div className="m-auto text-center px-4 py-5 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col items-center gap-2">
                <Lock className="w-5 h-5 text-amber-400" />
                <div className="text-xs font-bold text-white">{uiLang === 'en' ? 'Player-to-player chat requires a signed-in account' : 'Chat entre jogadores requer conta logada'}</div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {uiLang === 'en' ? 'Vermilion announcements appear here automatically in your language. Sign in on the home screen to chat in the Global, Trades, Help and PvP channels!' : 'Avisos de Vermilion aparecem aqui automaticamente no seu idioma. Entre com sua conta na tela inicial para conversar nos canais Global, Trocas, Ajuda e PvP!'}
                </p>
              </div>
            )}

            {isAuthenticated && combinedFeed.length === 0 && (
              <div className="text-center text-xs text-slate-500 py-10">
                {uiLang === 'en' ? 'No messages in ' : 'Nenhuma mensagem em '}<strong className="text-slate-300">{activeChannelMeta.label}</strong>{uiLang === 'en' ? ' yet. Start the conversation in your language!' : ' ainda. Comece a conversa no seu idioma!'}
              </div>
            )}

            {combinedFeed.map((m, idx) => {
              const msgKey = m.id || String(idx);
              const tr = getTranslation(m.cleanText);
              const isTranslated = Boolean(
                tr && !tr.sameLanguage && tr.translated && tr.translated !== m.cleanText
              );
              const showingOriginal = Boolean(showOriginalMap[msgKey]);
              const displayedText = isTranslated && !showingOriginal ? tr!.translated : m.cleanText;

              if (m.isAnnouncement) {
                return (
                  <div
                    key={msgKey}
                    className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-100 text-xs leading-relaxed shadow"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase text-amber-300 mb-0.5">
                      <span className="flex items-center gap-1.5">
                        <Megaphone className="w-3 h-3 shrink-0" />
                        <span>{m.senderName}</span>
                      </span>
                      {isTranslated && (
                        <button
                          type="button"
                          onClick={() =>
                            setShowOriginalMap((prev) => ({ ...prev, [msgKey]: !prev[msgKey] }))
                          }
                          className="text-[9px] font-mono underline text-amber-200/80 hover:text-white cursor-pointer"
                        >
                          {showingOriginal ? (uiLang === 'en' ? 'Show translation' : 'Ver traduzido') : uiLang === 'en' ? `Translated (${tr!.detectedLang})` : `Traduzido (${tr!.detectedLang})`}
                        </button>
                      )}
                    </div>
                    <div>{displayedText}</div>
                  </div>
                );
              }

              const isMe = m.uid === uid;
              return (
                <div
                  key={msgKey}
                  className={`flex flex-col max-w-[85%] ${isMe ? 'self-end items-end' : 'self-start items-start'}`}
                >
                  <div className="text-[10px] text-slate-400 font-semibold px-1 mb-0.5">
                    {m.senderName}
                  </div>
                  <div
                    className={`px-3 py-2 rounded-xl text-xs leading-relaxed break-words shadow ${
                      isMe
                        ? 'bg-sky-600 text-white rounded-br-none'
                        : 'bg-slate-800 text-slate-200 border border-slate-700 rounded-bl-none'
                    }`}
                  >
                    <div>{displayedText}</div>
                    {isTranslated && (
                      <button
                        type="button"
                        onClick={() =>
                          setShowOriginalMap((prev) => ({ ...prev, [msgKey]: !prev[msgKey] }))
                        }
                        className={`mt-1 flex items-center gap-1 text-[9px] font-mono cursor-pointer ${
                          isMe ? 'text-sky-100/80 hover:text-white' : 'text-sky-300/80 hover:text-sky-200'
                        }`}
                      >
                        <Languages className="w-2.5 h-2.5" />
                        <span>
                          {showingOriginal
                            ? (uiLang === 'en' ? 'Show translation' : 'Ver traduzido')
                            : uiLang === 'en' ? `Translated from ${tr!.detectedLang} · Show original` : `Traduzido de ${tr!.detectedLang} · Ver original`}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {(sendError || translating) && (
            <div className="px-3 py-1 text-[10px] bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-2 shrink-0">
              <span className={sendError ? 'text-red-400' : 'text-sky-300'}>
                {sendError || (uiLang === 'en' ? `Translating messages into ${currentLangMeta.label}...` : `Traduzindo mensagens para ${currentLangMeta.label}...`)}
              </span>
            </div>
          )}

          {/* Input Bar */}
          <form onSubmit={handleSend} className="p-2.5 bg-slate-950 border-t border-slate-800 flex gap-1.5 shrink-0">
            <input
              type="text"
              maxLength={185}
              disabled={!isAuthenticated}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                isAuthenticated
                  ? activeChannelMeta.placeholder
                  : (uiLang === 'en' ? 'Sign in to chat' : 'Faça login para conversar')
              }
              className="flex-1 min-w-0 min-h-11 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-base sm:text-xs text-white focus:outline-none focus:border-sky-500 disabled:opacity-50"
            />
            <button
              type="button"
              disabled={!isAuthenticated || !inputText.trim() || translatingDraft}
              onClick={handleTranslateDraft}
              title={
                uiLang === 'en'
                  ? settings.chatLanguage === 'pt'
                    ? 'Convert draft to English before sending'
                    : `Convert draft to ${currentLangMeta.label} before sending`
                  : settings.chatLanguage === 'pt'
                    ? 'Converter rascunho para Inglês antes de enviar'
                    : `Converter rascunho para ${currentLangMeta.label} antes de enviar`
              }
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-sky-300 border border-slate-700 cursor-pointer transition shrink-0"
            >
              <Languages className={`w-4 h-4 ${translatingDraft ? 'animate-pulse' : ''}`} />
            </button>
            <button
              type="submit"
              disabled={!isAuthenticated}
              className="p-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:cursor-not-allowed text-white cursor-pointer shadow transition shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
        </>
      )}
    </div>
  );
};
