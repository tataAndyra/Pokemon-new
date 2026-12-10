// Protocolo do servidor em tempo real próprio (/ws/realtime): presença do mapa,
// lista Social e chat global. Nada aqui passa pelo Firestore — por isso não
// existe cota de leitura/escrita para presença e chat.
//
// Mantido separado de types/pvp.ts de propósito: pvp.ts é consumido pelo motor
// de PvP (server/pvpEngine.ts) e não deve crescer com mensagens de mundo.

/** Presença de um jogador online (posição/última atualização são do servidor). */
export interface RealtimePresence {
  uid: string;
  username: string;
  x: number;
  y: number;
  zoneId: string;
  region: string;
  /** Epoch ms da última atualização de posição recebida pelo servidor. */
  lastSeen: number;
  /**
   * Visual compacto do treinador (subconjunto da customização, strings
   * curtas) para o canvas desenhar o sprite IGUAL ao da pessoa — sem isso
   * todo mundo vira o mesmo NPC genérico. Ausente = visual de fallback.
   */
  style?: Record<string, string>;
}

export interface RealtimeChatMessage {
  /** ID curto monotonamente crescente no processo do servidor. */
  id: number;
  /** uid do autor (vem do token verificado, não do cliente). */
  uid: string;
  senderName: string;
  text: string;
  /** Epoch ms quando o servidor gravou a mensagem. */
  createdAt: number;
}

/** Mensagens enviadas pelo cliente para /ws/realtime. */
export type RealtimeClientMessage =
  | { type: 'auth:hello'; name: string; idToken?: string }
  | { type: 'ping' }
  | { type: 'presence:update'; x: number; y: number; zoneId: string; region: string; style?: Record<string, string> }
  | { type: 'chat:send'; text: string };

/** Mensagens enviadas pelo servidor para /ws/realtime. */
export type RealtimeServerMessage =
  | { type: 'pong' }
  | {
      type: 'presence:snapshot';
      presences: RealtimePresence[];
      /** Epoch ms do snapshot (para debug/latência). */
      at: number;
    }
  | { type: 'chat:history'; messages: RealtimeChatMessage[] }
  | { type: 'chat:message'; message: RealtimeChatMessage }
  | { type: 'error'; code: 'unauthorized' | 'rate_limited' | 'bad_message'; message: string };
