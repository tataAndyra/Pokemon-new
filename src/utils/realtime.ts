import { useSyncExternalStore } from 'react';
import { auth } from '../services/firebase';
import { getWebSocketUrl } from './serverUrl';
import type {
  RealtimeChatMessage,
  RealtimeClientMessage,
  RealtimePresence,
  RealtimeServerMessage,
} from '../types/realtime';

/**
 * Cliente do servidor em tempo real próprio (/ws/realtime): presença do mapa,
 * lista Social e chat global SEM passar pelo Firestore (sem cota).
 *
 * Singleton de módulo (não um hook com estado interno) porque várias partes do
 * jogo precisam falar com ele (App publica posição, GlobalChat envia texto) e
 * a conexão deve sobreviver a montar/desmontar componentes.
 *
 * Comportamento:
 *  - reconexão com backoff (1s → 15s) enquanto `active`;
 *  - ping a cada 15s (o servidor varre quem fica 45s mudo);
 *  - presença com throttle "trailing" de 50ms: anda rápido, envia no máx.
 *    20×/s (servidor próprio, sem cota) e SEMPRE a última posição;
 *  - chat com rate limit local de 900ms por envio;
 *  - queda transitória limpa só as presenças (ninguém aparece online);
 *    `stopRealtime()` limpa presenças E histórico.
 */

export interface RealtimeState {
  connected: boolean;
  authed: boolean;
  presences: RealtimePresence[];
  chat: RealtimeChatMessage[];
  lastError: string | null;
}

const MAX_CHAT_MESSAGES = 60;
// 50ms (máx. 20×/s): presença vai pro servidor PRÓPRIO (sem cota), então dá
// pra publicar seguido. O OverworldCanvas publica a posição FRACIONÁRIA de
// render (não só o tile inteiro ao pousar) e o canvas do outro interpola
// entre amostras — sem isso o boneco anda "quadro a quadro" engasgando.
const PRESENCE_MIN_INTERVAL_MS = 50;
/** Snapshots chegam a ~20×/s, mas o estado React (App inteiro) só atualiza
 *  ~11×/s: o canvas interpola entre amostras, então 90ms de coalescência no
 *  cliente não perde fluidez e poupa re-render no celular. */
const PRESENCE_STATE_FLUSH_MS = 90;
/** Acima do rate do servidor (1.200ms): o servidor nunca rejeita por taxa. */
const CHAT_MIN_INTERVAL_MS = 1300;
const PING_INTERVAL_MS = 15_000;
const BASE_BACKOFF_MS = 1000;
const MAX_BACKOFF_MS = 15_000;

const initialState: RealtimeState = {
  connected: false,
  authed: false,
  presences: [],
  chat: [],
  lastError: null,
};

let state: RealtimeState = initialState;
const listeners = new Set<() => void>();
const chatListeners = new Set<() => void>();
const presenceListeners = new Set<() => void>();
let chatSnapshot: Omit<RealtimeState, 'presences'> = {
  connected: initialState.connected,
  authed: initialState.authed,
  chat: initialState.chat,
  lastError: initialState.lastError,
};

let ws: WebSocket | null = null;
let active = false;
let wantName = '';
let wantPresence: {
  x: number;
  y: number;
  zoneId: string;
  region: string;
  /** Visual do treinador (subconjunto da customização) — vira o sprite do outro. */
  style?: Record<string, string>;
} | null = null;
let lastPresenceSentAt = 0;
let presenceTimeout: number | null = null;
let lastChatSentAt = 0;
/** Último snapshot de presença recebido, aguardando o flush pro estado. */
let pendingPresences: RealtimePresence[] | null = null;
let presenceStateTimeout: number | null = null;
let reconnectTimeout: number | null = null;
let pingInterval: number | null = null;
let backoffMs = BASE_BACKOFF_MS;
/** true depois da 1ª conexão: reconexões forçam refresh do token. */
let reconnected = false;
// Retry do auth:hello quando o servidor responde "unauthorized" — backoff
// exponencial com teto para não loopar nem estourar o rate de refresh.
let unauthorizedRetries = 0;
let unauthorizedTimeout: number | null = null;
const MAX_UNAUTHORIZED_RETRIES = 4;

function setState(patch: Partial<RealtimeState>): void {
  const prev = state;
  state = { ...state, ...patch };
  const chatChanged =
    prev.connected !== state.connected ||
    prev.authed !== state.authed ||
    prev.chat !== state.chat ||
    prev.lastError !== state.lastError;
  const presenceChanged = prev.presences !== state.presences;
  if (chatChanged) {
    chatSnapshot = {
      connected: state.connected,
      authed: state.authed,
      chat: state.chat,
      lastError: state.lastError,
    };
    for (const listener of chatListeners) listener();
  }
  if (presenceChanged) {
    for (const listener of presenceListeners) listener();
  }
  for (const listener of listeners) listener();
}

function clearTimer(id: number | null): void {
  if (id !== null) window.clearTimeout(id);
}

function send(message: RealtimeClientMessage): boolean {
  if (!ws || ws.readyState !== WebSocket.OPEN) return false;
  try {
    ws.send(JSON.stringify(message));
    return true;
  } catch (err) {
    console.error('[realtime] send failed:', err);
    return false;
  }
}

function scheduleReconnect(): void {
  if (!active || reconnectTimeout !== null) return;
  const delay = backoffMs;
  backoffMs = Math.min(backoffMs * 2, MAX_BACKOFF_MS);
  reconnectTimeout = window.setTimeout(() => {
    reconnectTimeout = null;
    connect();
  }, delay);
}

/** Retry do auth:hello com backoff (1s/2s/4s/8s, teto de 4 tentativas). */
function scheduleUnauthorizedRetry(): void {
  if (unauthorizedRetries >= MAX_UNAUTHORIZED_RETRIES) return;
  unauthorizedRetries += 1;
  const delay = 1000 * 2 ** (unauthorizedRetries - 1);
  clearTimer(unauthorizedTimeout);
  unauthorizedTimeout = window.setTimeout(() => {
    unauthorizedTimeout = null;
    if (!active || !ws || ws.readyState !== WebSocket.OPEN) return;
    void sendHello(true);
  }, delay);
}

/** Reconecta já (sem esperar o backoff) — usado quando mandam chat sem conexão. */
function nudgeReconnect(): void {
  if (!active) return;
  if (ws && ws.readyState <= WebSocket.OPEN) return; // CONNECTING ou OPEN
  if (reconnectTimeout !== null) {
    window.clearTimeout(reconnectTimeout);
    reconnectTimeout = null;
  }
  void connect();
}

function teardownSocket(): void {
  if (pingInterval !== null) {
    window.clearInterval(pingInterval);
    pingInterval = null;
  }
  if (ws) {
    const old = ws;
    ws = null;
    old.onopen = null;
    old.onmessage = null;
    old.onclose = null;
    old.onerror = null;
    try {
      old.close();
    } catch {
      // já fechado
    }
  }
}

async function connect(): Promise<void> {
  if (!active || ws) return;
  let url: string;
  try {
    url = getWebSocketUrl('/ws/realtime');
  } catch {
    scheduleReconnect();
    return;
  }

  let socket: WebSocket;
  try {
    socket = new WebSocket(url);
  } catch {
    scheduleReconnect();
    return;
  }
  ws = socket;

  socket.onopen = () => {
    if (ws !== socket) return;
    backoffMs = BASE_BACKOFF_MS;
    unauthorizedRetries = 0;
    setState({ connected: true, lastError: null });
    // Após queda/reconexão o token pode ter expirado: força refresh.
    void sendHello(reconnected);
    reconnected = true;
    if (pingInterval === null) {
      pingInterval = window.setInterval(() => send({ type: 'ping' }), PING_INTERVAL_MS);
    }
    // Reconectou: reposiciona de imediato no mapa dos outros.
    if (wantPresence) flushPresence(true);
  };

  socket.onmessage = (event) => {
    if (ws !== socket) return;
    let msg: RealtimeServerMessage;
    try {
      msg = JSON.parse(String(event.data)) as RealtimeServerMessage;
    } catch {
      return;
    }
    handleMessage(msg);
  };

  socket.onclose = () => {
    if (ws !== socket) return;
    teardownSocket();
    // Snapshot pendente não pode ressuscitar presenças após a queda.
    pendingPresences = null;
    clearTimer(presenceStateTimeout);
    presenceStateTimeout = null;
    // Queda transitória: sem presenças (ninguém deve parecer online), mas o
    // histórico do chat permanece para não zerar a conversa na reconexão.
    setState({ connected: false, authed: false, presences: [] });
    scheduleReconnect();
  };

  socket.onerror = () => {
    // `onclose` sempre dispara depois e cuida da reconexão.
  };
}

async function sendHello(forceRefresh = false): Promise<void> {
  let idToken: string | undefined;
  try {
    idToken = await auth.currentUser?.getIdToken(forceRefresh);
  } catch (err) {
    console.error('[realtime] getIdToken failed:', err);
  }
  if (!active || !ws || ws.readyState !== WebSocket.OPEN) return;
  send({ type: 'auth:hello', name: wantName || 'Treinador', idToken });
}

function handleMessage(msg: RealtimeServerMessage): void {
  switch (msg.type) {
    case 'pong':
      return;
    case 'presence:snapshot':
      // Coalesce no cliente: guarda o mais recente e publica no estado em
      // ~11×/s no máx. (o canvas interpola; re-renderizar o App a 20×/s pesa).
      pendingPresences = msg.presences;
      if (presenceStateTimeout === null) {
        presenceStateTimeout = window.setTimeout(() => {
          presenceStateTimeout = null;
          if (pendingPresences) {
            const presences = pendingPresences;
            pendingPresences = null;
            setState({ authed: true, presences, lastError: null });
          }
        }, PRESENCE_STATE_FLUSH_MS);
      }
      unauthorizedRetries = 0;
      // O presence:update que saiu ANTES do auth:hello ser aceito foi
      // descartado pelo servidor ("Autentique-se primeiro") — reenvia já
      // autenticado, senão o jogador fica invisível até o heartbeat de 15s.
      flushPresence(true);
      return;
    case 'chat:history':
      setState({ authed: true, chat: msg.messages.slice(-MAX_CHAT_MESSAGES), lastError: null });
      return;
    case 'chat:message':
      setState({ chat: [...state.chat, msg.message].slice(-MAX_CHAT_MESSAGES) });
      return;
    case 'error':
      if (msg.code === 'unauthorized') {
        // Token expirado/inválido: tenta de novo com refresh, com backoff
        // (nunca em loop apertado — cada volta força getIdToken(true)).
        setState({ authed: false, lastError: msg.message });
        scheduleUnauthorizedRetry();
      } else {
        setState({ lastError: msg.message });
      }
      return;
    default:
      return;
  }
}

function flushPresence(force: boolean): void {
  if (!wantPresence) return;
  const now = Date.now();
  if (!force && now - lastPresenceSentAt < PRESENCE_MIN_INTERVAL_MS) return;
  lastPresenceSentAt = now;
  if (presenceTimeout !== null) {
    window.clearTimeout(presenceTimeout);
    presenceTimeout = null;
  }
  send({ type: 'presence:update', ...wantPresence });
}

function schedulePresenceFlush(): void {
  if (presenceTimeout !== null) return;
  const wait = Math.max(0, PRESENCE_MIN_INTERVAL_MS - (Date.now() - lastPresenceSentAt));
  presenceTimeout = window.setTimeout(() => {
    presenceTimeout = null;
    flushPresence(false);
  }, wait);
}

/** Abre (ou mantém) a conexão e autentica com o nome público do treinador. */
export function startRealtime(name: string): void {
  wantName = name.trim() ? name.slice(0, 24) : 'Treinador';
  if (active) {
    // Nome pode ter mudado (renomeou): reenvia o hello.
    if (ws && ws.readyState === WebSocket.OPEN) void sendHello();
    return;
  }
  active = true;
  backoffMs = BASE_BACKOFF_MS;
  reconnected = false;
  void connect();
}

/** Desliga a conexão e limpa presenças + histórico (usado no logout). */
export function stopRealtime(): void {
  active = false;
  wantPresence = null;
  lastPresenceSentAt = 0;
  lastChatSentAt = 0;
  reconnected = false;
  backoffMs = BASE_BACKOFF_MS;
  unauthorizedRetries = 0;
  clearTimer(unauthorizedTimeout);
  unauthorizedTimeout = null;
  clearTimer(reconnectTimeout);
  reconnectTimeout = null;
  clearTimer(presenceTimeout);
  presenceTimeout = null;
  pendingPresences = null;
  clearTimer(presenceStateTimeout);
  presenceStateTimeout = null;
  teardownSocket();
  setState({ ...initialState });
}

/**
 * Publica sua posição (pode ser fracionária — posição de render). Throttle
 * trailing: chamadas em rajada viram no máx. 20 envios/s e a ÚLTIMA posição
 * sempre sai (nunca fica velha).
 */
export function sendRealtimePresence(
  x: number,
  y: number,
  zoneId: string,
  region: string,
  style?: Record<string, string>
): void {
  if (!active) return;
  wantPresence = { x, y, zoneId, region, ...(style ? { style } : {}) };
  const now = Date.now();
  if (now - lastPresenceSentAt >= PRESENCE_MIN_INTERVAL_MS) {
    flushPresence(true);
  } else {
    schedulePresenceFlush();
  }
}

export type ChatSendResult = 'sent' | 'rate_limited' | 'offline';

/**
 * Envia um texto no chat. Resultado tri-state para a UI nunca culpar o
 * jogador por um problema de conexão: 'rate_limited' é o único caso em que
 * "espera um instante" está certo; 'offline' dispara reconexão imediata.
 */
export function sendRealtimeChat(text: string): ChatSendResult {
  const clean = text.trim().slice(0, 200);
  if (!clean) return 'sent';
  if (!ws || ws.readyState !== WebSocket.OPEN || !state.authed) {
    nudgeReconnect();
    return 'offline';
  }
  const now = Date.now();
  if (now - lastChatSentAt < CHAT_MIN_INTERVAL_MS) return 'rate_limited';
  if (!send({ type: 'chat:send', text: clean })) {
    nudgeReconnect();
    return 'offline';
  }
  lastChatSentAt = now;
  return 'sent';
}

export function subscribeRealtime(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function subscribeRealtimeChat(listener: () => void): () => void {
  chatListeners.add(listener);
  return () => {
    chatListeners.delete(listener);
  };
}

export function subscribeRealtimePresences(listener: () => void): () => void {
  presenceListeners.add(listener);
  return () => {
    presenceListeners.delete(listener);
  };
}

export function getRealtimeState(): RealtimeState {
  return state;
}

export function getRealtimeChatSnapshot(): Omit<RealtimeState, 'presences'> {
  return chatSnapshot;
}

export function getRealtimePresences(): RealtimePresence[] {
  return state.presences;
}

const EMPTY_PRESENCES: RealtimePresence[] = [];
const noopSubscribe = () => () => {};
const getEmptyPresences = () => EMPTY_PRESENCES;

/** Hook React: estado completo do tempo real (use com moderação; prefira os hooks seletivos). */
export function useRealtime(): RealtimeState {
  return useSyncExternalStore(subscribeRealtime, getRealtimeState, getRealtimeState);
}

/** Hook React: apenas conexão e chat (NÃO re-renderiza quando jogadores se movem no mapa). */
export function useRealtimeChat(): Omit<RealtimeState, 'presences'> {
  return useSyncExternalStore(
    subscribeRealtimeChat,
    getRealtimeChatSnapshot,
    getRealtimeChatSnapshot
  );
}

/** Hook React: snapshot de presenças, assinando somente quando `enabled` é true. */
export function useRealtimePresences(enabled = true): RealtimePresence[] {
  return useSyncExternalStore(
    enabled ? subscribeRealtimePresences : noopSubscribe,
    enabled ? getRealtimePresences : getEmptyPresences,
    getEmptyPresences
  );
}

const zoneMemberCache = new Map<string, { sig: string; list: RealtimePresence[] }>();

/**
 * Hook React: lista de outros jogadores na zona atual.
 * Só re-renderiza quando alguém entra, sai ou muda de nome na zona —
 * ignora atualizações de posição (x/y), mantendo o jogo liso mesmo com
 * muitos jogadores online.
 */
export function useRealtimeZoneMembers(zoneId: string, selfUid?: string): RealtimePresence[] {
  const cacheKey = `${zoneId}\u0000${selfUid || ''}`;
  const getSnapshot = () => {
    const filtered = state.presences.filter((p) => p.zoneId === zoneId && p.uid !== selfUid);
    if (filtered.length === 0) {
      zoneMemberCache.delete(cacheKey);
      return EMPTY_PRESENCES;
    }
    const sig = filtered
      .map((p) => `${p.uid}:${p.username}:${p.zoneId}`)
      .sort()
      .join('|');
    const cached = zoneMemberCache.get(cacheKey);
    if (cached && cached.sig === sig) {
      return cached.list;
    }
    zoneMemberCache.set(cacheKey, { sig, list: filtered });
    return filtered;
  };
  return useSyncExternalStore(subscribeRealtimePresences, getSnapshot, getEmptyPresences);
}

const otherPresenceCache = new Map<string, { sig: string; value: RealtimePresence | undefined }>();

/**
 * Hook React: acompanha presença de um único jogador (ex.: parceiro de troca).
 * Só re-renderiza quando ele entra/sai ou troca de zona.
 */
export function useRealtimeOtherPresence(
  otherUid: string | null | undefined
): RealtimePresence | undefined {
  const getSnapshot = () => {
    if (!otherUid) return undefined;
    const found = state.presences.find((p) => p.uid === otherUid);
    const sig = found ? `${found.uid}:${found.zoneId}:${found.username}` : '';
    const cached = otherPresenceCache.get(otherUid);
    if (cached && cached.sig === sig) return cached.value;
    otherPresenceCache.set(otherUid, { sig, value: found });
    return found;
  };
  return useSyncExternalStore(
    otherUid ? subscribeRealtimePresences : noopSubscribe,
    getSnapshot,
    () => undefined
  );
}
