import type { PokemonInstance } from '../types/game';

// Heartbeat é 2s, mas aba em segundo plano tem os timers estrangulados pelo
// navegador (Chrome dispara no máximo 1/min após 5min oculta). TTL de 20s
// faz o outro jogador sumir da lista sempre que alguém troca de janela —
// por isso a janela é de 120s (docs realmente abandonados expiram mesmo).
export const PRESENCE_TTL_MS = 120_000;
// Varredura de expiração é só re-render local (sem custo Firestore);
// 15s basta com TTL de 120s e evita re-render do jogo a cada 5s.
export const PRESENCE_SWEEP_INTERVAL_MS = 15_000;

export function isPresenceFresh(presence: { lastSeen: number }, now = Date.now()): boolean {
  return Number.isFinite(presence.lastSeen) && now - presence.lastSeen < PRESENCE_TTL_MS;
}

export function areAtSamePokecenter(
  first: { zoneId: string; lastSeen: number },
  second: { zoneId: string; lastSeen: number },
  now = Date.now()
): boolean {
  return (
    isPresenceFresh(first, now) &&
    isPresenceFresh(second, now) &&
    first.zoneId === second.zoneId &&
    /center/i.test(first.zoneId)
  );
}

export function cleanTradeOffer(offer: PokemonInstance | null): PokemonInstance | null {
  if (!offer) return null;
  const clean = JSON.parse(JSON.stringify(offer)) as PokemonInstance;
  if (!clean || typeof clean !== 'object' || Array.isArray(clean)) {
    throw new TypeError('Invalid Pokémon trade offer');
  }
  return clean;
}

export function getTradeCompletionClaim(
  trade: {
    fromUid: string;
    toUid: string;
    status: string;
    fromAccept: boolean;
    toAccept: boolean;
    fromApplied?: boolean;
    toApplied?: boolean;
  },
  participantUid: string
): { appliedField: 'fromApplied' | 'toApplied'; status: 'confirmed' | 'done' } | null {
  if (
    trade.status === 'done' ||
    trade.status === 'declined' ||
    !trade.fromAccept ||
    !trade.toAccept ||
    (participantUid !== trade.fromUid && participantUid !== trade.toUid)
  ) {
    return null;
  }
  const isFrom = participantUid === trade.fromUid;
  const appliedField = isFrom ? 'fromApplied' : 'toApplied';
  if (trade[appliedField]) return null;
  const otherApplied = isFrom ? trade.toApplied : trade.fromApplied;
  return { appliedField, status: otherApplied ? 'done' : 'confirmed' };
}
