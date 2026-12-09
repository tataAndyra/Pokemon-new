import { useEffect, useRef, useState, useCallback } from 'react';
import type { PokemonInstance } from '../types/game';
import { auth } from '../services/firebase';
import type {
  PvpBattleAction,
  PvpClientMessage,
  PvpFormat,
  PvpGlobalAnnouncement,
  PvpLobbySnapshot,
  PvpRoomStateView,
  PvpServerMessage,
} from '../types/pvp';

export interface PvpSocketState {
  connected: boolean;
  reconnecting: boolean;
  lobby: PvpLobbySnapshot | null;
  room: PvpRoomStateView | null;
  privateCode: string | null;
  announcements: PvpGlobalAnnouncement[];
  error: string | null;
}

export function usePvpSocket(
  active: boolean,
  profile: { name: string; elo: number; pvpPoints: number; wins: number; losses: number }
) {
  const [state, setState] = useState<PvpSocketState>({
    connected: false,
    reconnecting: false,
    lobby: null,
    room: null,
    privateCode: null,
    announcements: [],
    error: null,
  });

  const wsRef = useRef<WebSocket | null>(null);
  const profileRef = useRef(profile);
  profileRef.current = profile;

  const send = useCallback((msg: PvpClientMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
      return true;
    }
    return false;
  }, []);

  useEffect(() => {
    if (!active) return;

    let disposed = false;
    let reconnectTimer: number | null = null;
    let pingTimer: number | null = null;
    let attempt = 0;

    const connect = () => {
      if (disposed) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws/pvp`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (disposed) {
          ws.close();
          return;
        }
        attempt = 0;
        setState((prev) => ({
          ...prev,
          connected: true,
          reconnecting: false,
          error: null,
        }));
        void (async () => {
          let idToken: string | undefined;
          try {
            idToken = await auth.currentUser?.getIdToken();
          } catch {
            idToken = undefined;
          }
          ws.send(
            JSON.stringify({
              type: 'auth:hello',
              name: profileRef.current.name,
              idToken,
            } satisfies PvpClientMessage)
          );
        })();
        if (pingTimer) clearInterval(pingTimer);
        pingTimer = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 15000);
      };

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data) as PvpServerMessage;
          if (msg.type === 'lobby:state') {
            setState((prev) => ({
              ...prev,
              lobby: msg.lobby,
              announcements:
                msg.lobby.announcements && msg.lobby.announcements.length > 0
                  ? msg.lobby.announcements
                  : prev.announcements,
            }));
          } else if (msg.type === 'chat:announcement') {
            setState((prev) => {
              if (prev.announcements.some((a) => a.id === msg.announcement.id)) return prev;
              return {
                ...prev,
                announcements: [...prev.announcements, msg.announcement].slice(-25),
              };
            });
          } else if (msg.type === 'room:created_private') {
            setState((prev) => ({ ...prev, privateCode: msg.code, error: null }));
          } else if (msg.type === 'room:state') {
            setState((prev) => ({ ...prev, room: msg.state, privateCode: null, error: null }));
          } else if (msg.type === 'room:closed') {
            setState((prev) => ({ ...prev, room: null, error: msg.reason || null }));
          } else if (msg.type === 'error') {
            setState((prev) => ({ ...prev, error: msg.message }));
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        if (pingTimer) {
          clearInterval(pingTimer);
          pingTimer = null;
        }
        if (wsRef.current === ws) wsRef.current = null;
        if (disposed) return;
        attempt += 1;
        setState((prev) => ({ ...prev, connected: false, reconnecting: true }));
        const delay = Math.min(5000, 800 * attempt);
        reconnectTimer = window.setTimeout(connect, delay);
      };

      ws.onerror = () => {
        // onclose handles reconnect
      };
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (pingTimer) clearInterval(pingTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setState({
        connected: false,
        reconnecting: false,
        lobby: null,
        room: null,
        privateCode: null,
        announcements: [],
        error: null,
      });
    };
  }, [active]);

  useEffect(() => {
    if (!state.connected) return;
    void (async () => {
      let idToken: string | undefined;
      try {
        idToken = await auth.currentUser?.getIdToken();
      } catch {
        idToken = undefined;
      }
      send({ type: 'auth:hello', name: profile.name, idToken });
    })();
  }, [state.connected, profile.name, send]);

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  const clearRoom = useCallback(() => {
    setState((prev) => ({ ...prev, room: null, privateCode: null }));
  }, []);

  return {
    ...state,
    clearError,
    clearRoom,
    joinQueue: (format: PvpFormat, team: PokemonInstance[]) =>
      send({ type: 'queue:join', format, team }),
    leaveQueue: () => send({ type: 'queue:leave' }),
    startAiBattle: (format: PvpFormat, team: PokemonInstance[]) =>
      send({ type: 'ai:start', format, team }),
    sendChallenge: (toId: string, format: PvpFormat, team: PokemonInstance[], ranked = false) =>
      send({ type: 'challenge:send', toId, format, ranked, team }),
    acceptChallenge: (challengeId: string, team: PokemonInstance[]) =>
      send({ type: 'challenge:accept', challengeId, team }),
    declineChallenge: (challengeId: string) =>
      send({ type: 'challenge:decline', challengeId }),
    createPrivateRoom: (format: PvpFormat, team: PokemonInstance[]) =>
      send({ type: 'room:create_private', format, team }),
    joinPrivateRoom: (code: string, team: PokemonInstance[]) =>
      send({ type: 'room:join_private', code, team }),
    spectateRoom: (roomId: string) => send({ type: 'room:spectate', roomId }),
    leaveRoom: () => {
      send({ type: 'room:leave' });
      setState((prev) => ({ ...prev, room: null, privateCode: null }));
    },
    createTournament: (title: string, format: PvpFormat, maxPlayers: 4 | 8, team: PokemonInstance[]) =>
      send({ type: 'tour:create', title, format, maxPlayers, team }),
    joinTournament: (tournamentId: string, team: PokemonInstance[]) =>
      send({ type: 'tour:join', tournamentId, team }),
    leaveTournament: (tournamentId: string) =>
      send({ type: 'tour:leave', tournamentId }),
    startTournament: (tournamentId: string) =>
      send({ type: 'tour:start', tournamentId }),
    enterVermilionLobby: (team: PokemonInstance[]) =>
      send({ type: 'vermilion:enter_lobby', team }),
    leaveVermilionLobby: () =>
      send({ type: 'vermilion:leave_lobby' }),
    updateVermilionTeam: (team: PokemonInstance[]) =>
      send({ type: 'vermilion:update_team', team }),
    sendBattleAction: (roomId: string, action: PvpBattleAction) =>
      send({ type: 'battle:action', roomId, action }),
    sendChat: (roomId: string, text: string) =>
      send({ type: 'battle:chat', roomId, text }),
    requestRematch: (roomId: string, team: PokemonInstance[]) =>
      send({ type: 'battle:rematch', roomId, team }),
  };
}
