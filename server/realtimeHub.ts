import type { WebSocket } from 'ws';
import type {
  RealtimeChatMessage,
  RealtimeClientMessage,
  RealtimePresence,
  RealtimeServerMessage,
} from '../src/types/realtime.ts';

/**
 * Hub de presença + chat do jogo (endpoint /ws/realtime).
 *
 * Por que não Firestore: presença e chat são dados voláteis de sessão. No
 * Firestore grátis, o heartbeat de presença sozinho queimava a cota diária
 * (20K escritas/dia para o projeto inteiro) e, quando estourava, TUDO morria
 * junto (chat, save, presença e troca). Aqui os dados vivem só na memória do
 * processo: sem cota, sem documento, sem escrita por heartbeat. O custo é
 * perder o histórico quando o servidor reinicia — aceito para chat global.
 *
 * Garantias:
 *  - uid vem SEMPRE do token Firebase verificado (nunca do payload do cliente).
 *  - Sockets autenticados recebem snapshot de presença e chat; anônimos são
 *    ignorados (podem enviar ping para manter a conexão viva).
 *  - Rate limit por socket no chat (1.200ms) e validação de tamanho/tipo.
 *  - Varredura (15s) fecha sockets silenciosos há mais de 45s — inclusive
 *    os de clientes que morreram sem mandar `close`.
 *
 * Todo o tempo é injetável (`now`) e os timers podem ser desligados
 * (`timers: false`) para os testes rodeem de forma determinística.
 */

export interface RealtimeClientState {
  clientId: string;
  ws: WebSocket;
  authed: boolean;
  uid?: string;
  name: string;
  /** Epoch ms da última mensagem QUALQUER recebida (para o sweep). */
  lastMessageAt: number;
  /** Epoch ms do último `chat:send` aceito (rate limit). */
  lastChatAt: number;
  presence?: RealtimePresence;
}

export interface RealtimeHubOptions {
  /** Verificador de ID token do Firebase (mesmo usado pelo PvP). */
  authVerifier?: (idToken: string) => Promise<{ uid: string } | null>;
  now?: () => number;
  /** Liga os timers de snapshot periódico e sweep. Desligado nos testes. */
  timers?: boolean;
}

const CHAT_HISTORY_LIMIT = 100;
const CHAT_RATE_MS = 1200;
const CHAT_MAX_CHARS = 200;
const NAME_MAX_CHARS = 24;
// Chaves aceitas no "style" da presença (visual do treinador no canvas).
// Whitelist rígida + strings curtas: o payload vem do cliente e nunca é
// confiado — nada de objetos aninhados ou tamanhos livres.
const PRESENCE_STYLE_KEYS = [
  'skin', 'hair', 'jacket', 'pants', 'shoes', 'eyeColor',
  'hairStyle', 'jacketStyle', 'faceAccessory', 'hairDecor',
  'hatStyle', 'hatColor',
] as const;

function sanitizePresenceStyle(raw: unknown): Record<string, string> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const src = raw as Record<string, unknown>;
  const out: Record<string, string> = {};
  for (const key of PRESENCE_STYLE_KEYS) {
    const v = src[key];
    if (typeof v === 'string' && v.length > 0 && v.length <= 32) out[key] = v;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}
// ID token Firebase real (JWT RS256 com name/picture/email/identities) roda
// ~1000–1400 chars — com o limite antigo de 1000 o auth:hello era recusado
// ANTES do parse, a presença era descartada e o chat nunca autenticava
// (o PvP ia porque pvpEngine.ts não tem limite de payload).
const MAX_PAYLOAD_CHARS = 8192;
/**
 * Broadcast de presença: coalesce de 50ms (o cliente publica a cada 50ms
 * com posição fracionária de render e interpola entre amostras).
 * Com 800ms o boneco dos outros andava em soluços (delayzao relatado);
 * 50ms mantém movimento fluido gastando quase nada (payloads pequenos,
 * servidor próprio, sem Firestore).
 */
const SNAPSHOT_COALESCE_MS = 50;
const SNAPSHOT_PERIOD_MS = 20_000;
const SWEEP_INTERVAL_MS = 15_000;
const SWEEP_SILENCE_MS = 45_000;
export class RealtimeHub {
  private readonly clients = new Map<string, RealtimeClientState>();
  private readonly authVerifier?: (idToken: string) => Promise<{ uid: string } | null>;
  private readonly now: () => number;
  private readonly timersEnabled: boolean;
  private readonly chatHistory: RealtimeChatMessage[] = [];
  private chatSeq = 0;
  private idSeq = 0;
  private sweepTimer: ReturnType<typeof setInterval> | null = null;
  private broadcastTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(options: RealtimeHubOptions = {}) {
    this.authVerifier = options.authVerifier;
    this.now = options.now ?? Date.now;
    this.timersEnabled = options.timers !== false;
    if (this.timersEnabled) {
      this.sweepTimer = setInterval(() => this.sweep(), SWEEP_INTERVAL_MS);
      // Node não deve morrer por causa da varredura (importante no teste/unitário).
      this.sweepTimer.unref?.();
    }
  }

  /** Registra uma conexão nova e retorna o id dela. */
  public registerConnection(ws: WebSocket): string {
    const clientId = `rt${Date.now().toString(36)}${(this.idSeq++).toString(36)}${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    const client: RealtimeClientState = {
      clientId,
      ws,
      authed: false,
      name: 'Treinador',
      lastMessageAt: this.now(),
      lastChatAt: 0,
    };
    this.clients.set(clientId, client);
    return clientId;
  }

  public handleDisconnect(clientId: string): void {
    const client = this.clients.get(clientId);
    if (!client) return;
    this.clients.delete(clientId);
    // Saiu da partida: para de aparecer para os outros na próxima leva.
    if (client.presence) this.scheduleSnapshot();
  }

  public handleMessage(clientId: string, raw: string): void {
    const client = this.clients.get(clientId);
    if (!client) return;
    if (raw.length > MAX_PAYLOAD_CHARS) {
      console.warn(`[realtime] payload recusado: ${raw.length} > ${MAX_PAYLOAD_CHARS} chars (início: ${raw.slice(0, 48)})`);
      this.send(client, { type: 'error', code: 'bad_message', message: 'Mensagem grande demais.' });
      return;
    }
    let msg: RealtimeClientMessage;
    try {
      msg = JSON.parse(raw) as RealtimeClientMessage;
    } catch {
      this.send(client, { type: 'error', code: 'bad_message', message: 'JSON inválido.' });
      return;
    }
    if (!msg || typeof msg !== 'object' || typeof (msg as { type?: unknown }).type !== 'string') {
      this.send(client, { type: 'error', code: 'bad_message', message: 'Mensagem inválida.' });
      return;
    }

    // Qualquer mensagem conta como sinal de vida (sweep de silêncio).
    client.lastMessageAt = this.now();

    switch (msg.type) {
      case 'ping':
        this.send(client, { type: 'pong' });
        return;
      case 'auth:hello':
        void this.handleAuth(client, msg);
        return;
      case 'presence:update':
        this.handlePresenceUpdate(client, msg);
        return;
      case 'chat:send':
        this.handleChatSend(client, msg);
        return;
      default:
        this.send(client, { type: 'error', code: 'bad_message', message: 'Tipo de mensagem desconhecido.' });
    }
  }

  private async handleAuth(
    client: RealtimeClientState,
    msg: { type: 'auth:hello'; name?: unknown; idToken?: unknown }
  ): Promise<void> {
    const name =
      typeof msg.name === 'string' && msg.name.trim() ? msg.name.trim().slice(0, NAME_MAX_CHARS) : 'Treinador';
    client.name = name;

    // Sem verificador configurado (dev local): confia no nome. Em produção o
    // verificador existe e o uid SEMPRE sai daqui, do token.
    if (!this.authVerifier) {
      client.authed = true;
      client.uid = `dev_${client.clientId}`;
      this.onAuthed(client);
      return;
    }

    const idToken = typeof msg.idToken === 'string' ? msg.idToken : '';
    if (!idToken) {
      this.send(client, { type: 'error', code: 'unauthorized', message: 'Sessão sem token.' });
      return;
    }
    try {
      const user = await this.authVerifier(idToken);
      if (!user?.uid) {
        this.send(client, { type: 'error', code: 'unauthorized', message: 'Token inválido ou expirado.' });
        return;
      }
      // Conexão pode ter sido fechada durante a verificação assíncrona.
      if (!this.clients.has(client.clientId)) return;
      client.authed = true;
      client.uid = user.uid;
      this.onAuthed(client);
    } catch (err) {
      console.error('[realtime] token verification failed:', err);
      if (this.clients.has(client.clientId)) {
        this.send(client, { type: 'error', code: 'unauthorized', message: 'Falha ao validar a sessão.' });
      }
    }
  }

  private onAuthed(client: RealtimeClientState): void {
    // Histórico em memória (reinício do servidor zera — aceito para chat).
    this.send(client, { type: 'chat:history', messages: [...this.chatHistory] });
    // Só para ESTE cliente: entrar não altera a lista de presenças (ela muda
    // quando alguém manda presence:update, que já agenda o broadcast).
    this.send(client, { type: 'presence:snapshot', presences: this.buildSnapshot(), at: this.now() });
  }

  private handlePresenceUpdate(
    client: RealtimeClientState,
    msg: {
      type: 'presence:update';
      x?: unknown;
      y?: unknown;
      zoneId?: unknown;
      region?: unknown;
      style?: unknown;
    }
  ): void {
    if (!client.authed || !client.uid) {
      this.send(client, { type: 'error', code: 'unauthorized', message: 'Autentique-se primeiro.' });
      return;
    }
    // 1 casa decimal: posição fracionária (render liso) não vira escada de
    // inteiros no servidor — o canvas do outro interpola entre atualizações.
    const x = Math.round(Number(msg.x) * 10) / 10;
    const y = Math.round(Number(msg.y) * 10) / 10;
    const zoneId = typeof msg.zoneId === 'string' ? msg.zoneId.trim().slice(0, 64) : '';
    const region = typeof msg.region === 'string' ? msg.region.trim().slice(0, 32) : 'kanto';
    if (!zoneId || !Number.isFinite(x) || !Number.isFinite(y)) return;

    const style = sanitizePresenceStyle(msg.style);
    client.presence = {
      uid: client.uid,
      username: client.name.slice(0, 32),
      x,
      y,
      zoneId,
      region,
      lastSeen: this.now(),
      ...(style ? { style } : {}),
    };
    this.scheduleSnapshot();
  }

  private handleChatSend(client: RealtimeClientState, msg: { type: 'chat:send'; text?: unknown }): void {
    if (!client.authed) {
      this.send(client, { type: 'error', code: 'unauthorized', message: 'Autentique-se para falar no chat.' });
      return;
    }
    const now = this.now();
    if (now - client.lastChatAt < CHAT_RATE_MS) {
      this.send(client, { type: 'error', code: 'rate_limited', message: 'Mandou rápido demais.' });
      return;
    }
    const text = typeof msg.text === 'string' ? msg.text.trim().slice(0, CHAT_MAX_CHARS) : '';
    if (!text) return;
    client.lastChatAt = now;

    const message: RealtimeChatMessage = {
      id: ++this.chatSeq,
      uid: client.uid || '',
      senderName: client.name.slice(0, 32),
      text,
      createdAt: now,
    };
    this.chatHistory.push(message);
    if (this.chatHistory.length > CHAT_HISTORY_LIMIT) {
      this.chatHistory.splice(0, this.chatHistory.length - CHAT_HISTORY_LIMIT);
    }
    this.broadcast({ type: 'chat:message', message });
  }

  /** Coalesce: no máximo um broadcast por janela, para não inundar clientes. */
  private scheduleSnapshot(): void {
    if (!this.timersEnabled) {
      // Modo teste: broadcast imediato (sem timer) para asserções síncronas.
      this.broadcastSnapshot();
      return;
    }
    if (this.broadcastTimeout) return; // já há um broadcast agendado
    const timeout = setTimeout(() => {
      this.broadcastTimeout = null;
      this.broadcastSnapshot();
    }, SNAPSHOT_COALESCE_MS);
    timeout.unref?.();
    this.broadcastTimeout = timeout;
  }

  private broadcastSnapshot(): void {
    const presences = this.buildSnapshot();
    this.broadcast({ type: 'presence:snapshot', presences, at: this.now() });
  }

  private buildSnapshot(): RealtimePresence[] {
    const list: RealtimePresence[] = [];
    for (const client of this.clients.values()) {
      if (client.presence) list.push(client.presence);
    }
    return list;
  }

  private broadcast(message: RealtimeServerMessage): void {
    const payload = JSON.stringify(message);
    for (const client of this.clients.values()) {
      // Sem autenticação não há garantia de quem é: nada de dados dos outros.
      if (!client.authed) continue;
      this.rawSend(client.ws, payload);
    }
  }

  private send(client: RealtimeClientState, message: RealtimeServerMessage): void {
    this.rawSend(client.ws, JSON.stringify(message));
  }

  private rawSend(ws: WebSocket, payload: string): void {
    if (ws.readyState !== 1 /* OPEN */) return;
    try {
      ws.send(payload);
    } catch (err) {
      console.error('[realtime] send failed:', err);
    }
  }

  /** Remove quem não fala há tempo demais (aba morta, rede caiu sem `close`). */
  public sweepNow(): void {
    this.sweep();
  }

  private sweep(): void {
    const now = this.now();
    for (const client of [...this.clients.values()]) {
      if (now - client.lastMessageAt > SWEEP_SILENCE_MS) {
        try {
          client.ws.close(4000, 'silêncio');
        } catch {
          // já fechado
        }
        this.handleDisconnect(client.clientId);
      }
    }
  }

  /** Snapshot periódico: garante que quem entrou/saiu apareça mesmo sem mudanças. */
  public startPeriodicSnapshots(): void {
    if (!this.timersEnabled) return;
    const periodic = setInterval(() => this.broadcastSnapshot(), SNAPSHOT_PERIOD_MS);
    periodic.unref?.();
  }

  public get clientCount(): number {
    return this.clients.size;
  }

  public get authedCount(): number {
    let n = 0;
    for (const c of this.clients.values()) if (c.authed) n++;
    return n;
  }

  /** Fecha tudo (usado em shutdown/testes). */
  public dispose(): void {
    if (this.sweepTimer) {
      clearInterval(this.sweepTimer);
      this.sweepTimer = null;
    }
    if (this.broadcastTimeout) {
      clearTimeout(this.broadcastTimeout);
      this.broadcastTimeout = null;
    }
    for (const client of [...this.clients.values()]) {
      try {
        client.ws.close(1001, 'servidor encerrando');
      } catch {
        // já fechado
      }
    }
    this.clients.clear();
  }
}
