import React, { useEffect, useState } from 'react';
import type { PokemonInstance } from '../types/game';
import type { PvpFormat, PvpLobbySnapshot } from '../types/pvp';
import { PVP_FORMAT_META } from '../utils/tournaments';
import { useTranslate, useUiLanguage } from '../utils/i18n';
import { sound } from '../utils/audio';
import {
  Bot,
  Check,
  ClipboardPaste,
  Copy,
  Crown,
  Eye,
  Info,
  KeyRound,
  Hammer,
  Search,
  ShieldAlert,
  ShieldCheck,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';

interface Props {
  pvpTeam: PokemonInstance[];
  trainerName: string;
  elo: number;
  pvpPoints: number;
  wins: number;
  losses: number;
  connected: boolean;
  reconnecting: boolean;
  lobby: PvpLobbySnapshot | null;
  privateCode: string | null;
  error: string | null;
  onClearError: () => void;
  onJoinQueue: (format: PvpFormat, team: PokemonInstance[]) => void;
  onLeaveQueue: () => void;
  onStartAiBattle: (format: PvpFormat, team: PokemonInstance[]) => void;
  onSendChallenge: (toId: string, format: PvpFormat, team: PokemonInstance[], ranked: boolean) => void;
  onAcceptChallenge: (challengeId: string, team: PokemonInstance[]) => void;
  onDeclineChallenge: (challengeId: string) => void;
  onCreatePrivateRoom: (format: PvpFormat, team: PokemonInstance[]) => void;
  onJoinPrivateRoom: (code: string, team: PokemonInstance[]) => void;
  onSpectateRoom: (roomId: string) => void;
  onCreateTournament: (title: string, format: PvpFormat, maxPlayers: 4 | 8, team: PokemonInstance[]) => void;
  onJoinTournament: (tournamentId: string, team: PokemonInstance[]) => void;
  onLeaveTournament: (tournamentId: string) => void;
  onStartTournament: (tournamentId: string) => void;
  onOpenPokepaste: () => void;
  onOpenFactoryTeams: () => void;
  onOpenTeamBuilder?: () => void;
  onOpenVermilionInfo: () => void;
  onClose: () => void;
}

const FORMAT_ORDER: PvpFormat[] = ['ou', 'ubers', 'uu', 'ru', 'nu', 'lc', 'doubles', 'random'];

export const PvPArena: React.FC<Props> = ({
  pvpTeam,
  trainerName,
  elo,
  pvpPoints,
  wins,
  losses,
  connected,
  reconnecting,
  lobby,
  privateCode,
  error,
  onClearError,
  onJoinQueue,
  onLeaveQueue,
  onStartAiBattle,
  onSendChallenge,
  onAcceptChallenge,
  onDeclineChallenge,
  onCreatePrivateRoom,
  onJoinPrivateRoom,
  onSpectateRoom,
  onCreateTournament,
  onJoinTournament,
  onLeaveTournament,
  onStartTournament,
  onOpenPokepaste,
  onOpenFactoryTeams,
  onOpenTeamBuilder,
  onOpenVermilionInfo,
  onClose,
}) => {
  const [format, setFormat] = useState<PvpFormat>('ou');
  const [challengeRanked, setChallengeRanked] = useState(false);
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [queueSeconds, setQueueSeconds] = useState(0);
  const [tourTitle, setTourTitle] = useState('');
  const [tourSize, setTourSize] = useState<4 | 8>(4);

  const selfPlayer = lobby?.onlinePlayers.find((p) => p.clientId === lobby.selfId);
  const tr = useTranslate();
  const uiLang = useUiLanguage();
  const inQueue = selfPlayer?.status === 'queue';

  useEffect(() => {
    if (!inQueue) {
      setQueueSeconds(0);
      return;
    }
    const timer = window.setInterval(() => setQueueSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [inQueue]);

  const otherPlayers = (lobby?.onlinePlayers || []).filter((p) => p.clientId !== lobby?.selfId);
  const incomingChallenges = lobby?.incomingChallenges || [];
  const activeRooms = lobby?.activeRooms || [];
  const leaderboard = lobby?.leaderboard || [];
  const playerTournaments = lobby?.playerTournaments || [];

  const handleCopyCode = () => {
    if (!privateCode) return;
    navigator.clipboard?.writeText(privateCode).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm z-40 flex items-center justify-center p-2.5 sm:p-4">
      <div className="bg-slate-900 border border-slate-700/90 rounded-2xl max-w-6xl w-full max-h-[94vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-rose-600/20 border border-rose-500/40 flex items-center justify-center shrink-0">
              <Swords className="w-5 h-5 text-rose-400" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base sm:text-lg text-white truncate">
                {tr('pvp.title')}
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {tr('pvp.subtitle')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono whitespace-nowrap ${
                connected
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : reconnecting
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
              }`}
            >
              {connected ? `${otherPlayers.length + 1} online` : reconnecting ? tr('pvp.reconnecting') : 'Offline'}
            </span>
            <button
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mx-5 mt-3 px-3.5 py-2 rounded-xl bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs flex items-center justify-between gap-2 shrink-0">
            <span className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
              {error}
            </span>
            <button onClick={onClearError} className="text-rose-300 hover:text-white font-bold text-xs cursor-pointer">
              {uiLang === 'en' ? 'Close' : 'Fechar'}
            </button>
          </div>
        )}

        {/* Team Management & Info Action Bar */}
        <div className="mx-5 mt-3 grid grid-cols-2 xl:grid-cols-4 gap-2 shrink-0">
          <button
            onClick={() => {
              sound.playClick();
              onOpenPokepaste();
            }}
            className="px-3.5 py-2.5 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/35 border border-cyan-500/40 text-cyan-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition whitespace-nowrap"
          >
            <ClipboardPaste className="w-4 h-4 shrink-0" />
            {uiLang === 'en' ? 'Import PvP Pokepaste' : 'Importar Pokepaste PvP'}
          </button>
          <button
            onClick={() => {
              sound.playClick();
              onOpenFactoryTeams();
            }}
            className="px-3.5 py-2.5 rounded-xl bg-amber-600/20 hover:bg-amber-600/35 border border-amber-500/40 text-amber-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            {uiLang === 'en' ? 'Factory Teams' : 'Times de Fábrica'}
          </button>
          {onOpenTeamBuilder && (
            <button
              onClick={() => {
                sound.playClick();
                onOpenTeamBuilder();
              }}
              className="px-3.5 py-2.5 rounded-xl bg-violet-600/20 hover:bg-violet-600/35 border border-violet-500/40 text-violet-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition whitespace-nowrap"
            >
              <Hammer className="w-4 h-4 shrink-0" />
              {uiLang === 'en' ? 'Team Editor' : 'Editor de Time'}
            </button>
          )}
          <button
            onClick={() => {
              sound.playClick();
              onOpenVermilionInfo();
            }}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition whitespace-nowrap"
          >
            <Info className="w-4 h-4 text-rose-400 shrink-0" />
            {uiLang === 'en' ? 'Vermilion Tournament Info (3x/day)' : 'Info Torneios Vermilion (3x/dia)'}
          </button>
        </div>

        {/* Incoming Direct Challenges Banner */}
        {incomingChallenges.length > 0 && (
          <div className="mx-5 mt-3 flex flex-col gap-2 shrink-0">
            {incomingChallenges.map((ch) => (
              <div
                key={ch.challengeId}
                className="px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/50 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="text-xs text-amber-100">
                  <span className="font-bold text-white">{ch.fromName}</span> ({ch.fromElo} ELO) {uiLang === 'en' ? 'challenged you in' : 'desafiou você em'}{' '}
                  <span className="font-mono font-bold text-amber-300">{ch.format.toUpperCase()}</span>{' '}
                  ({ch.ranked ? tr('pvp.rankedWord') : tr('pvp.casualWord')})!
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      sound.playClick();
                      onAcceptChallenge(ch.challengeId, pvpTeam);
                    }}
                    className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs whitespace-nowrap cursor-pointer"
                  >
                    {uiLang === 'en' ? 'Accept' : 'Aceitar'}
                  </button>
                  <button
                    onClick={() => {
                      sound.playClick();
                      onDeclineChallenge(ch.challengeId);
                    }}
                    className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-lg text-xs whitespace-nowrap cursor-pointer"
                  >
                    {uiLang === 'en' ? 'Decline' : 'Recusar'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* LEFT 7 COLS: Formats, Ranked Queue, Master AI 1v1, Casual Private Room, Online Players */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* Trainer Card + Format Selector + Ranked & Master AI */}
            <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono uppercase text-slate-400">
                    {uiLang === 'en' ? 'PvP Trainer · ' : 'Treinador PvP · '}{trainerName}
                  </div>
                  <div className="flex items-baseline gap-3">
                    <span className="text-2xl font-mono font-bold text-amber-400 tabular-nums">{selfPlayer?.ratings?.[format] ?? elo} ELO</span>
                    <span className="text-xs font-mono font-bold text-cyan-300 tabular-nums">{pvpPoints} {uiLang === 'en' ? 'PvP Points' : 'Pontos PvP'}</span>
                  </div>
                </div>
                <div className="text-right font-mono text-xs tabular-nums">
                  <div className="text-emerald-400 font-bold">{wins} {uiLang === 'en' ? 'Victories' : 'Vitórias'}</div>
                  <div className="text-rose-400">{losses} {uiLang === 'en' ? 'Defeats' : 'Derrotas'}</div>
                </div>
              </div>

              {/* Competitive Tier Picker */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {FORMAT_ORDER.map((fmt) => {
                  const meta = PVP_FORMAT_META[fmt];
                  return (
                    <button
                      key={fmt}
                      disabled={inQueue}
                      onClick={() => {
                        sound.playClick();
                        setFormat(fmt);
                      }}
                      className={`p-2 rounded-xl border text-left transition cursor-pointer disabled:opacity-60 ${
                        format === fmt
                          ? 'bg-rose-600/20 border-rose-500 text-white'
                          : 'bg-slate-900/90 border-slate-800 hover:border-slate-600 text-slate-300'
                      }`}
                    >
                      <div className="font-display font-bold text-xs">{uiLang === 'en' && meta.labelEn ? meta.labelEn : meta.label}</div>
                      <div className="text-[10px] text-slate-400 truncate">{uiLang === 'en' && meta.descEn ? meta.descEn : meta.desc}</div>
                    </button>
                  );
                })}
              </div>

              {/* Primary CTAs: Ranked Queue + Master AI 1v1 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {inQueue ? (
                  <button
                    onClick={() => {
                      sound.playClick();
                      onLeaveQueue();
                    }}
                    className="py-2.5 px-4 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 text-amber-200 font-bold rounded-xl text-xs flex items-center justify-center gap-2 tabular-nums cursor-pointer"
                  >
                    <Search className="w-4 h-4 animate-spin" />
                    {uiLang === 'en' ? 'Searching' : 'Buscando'} {selfPlayer?.queueFormat?.toUpperCase()} ({queueSeconds}s) · {uiLang === 'en' ? 'Cancel' : 'Cancelar'}
                  </button>
                ) : (
                  <button
                    disabled={!connected}
                    onClick={() => {
                      sound.playClick();
                      onJoinQueue(format, pvpTeam);
                    }}
                    className="py-2.5 px-4 bg-gradient-to-r from-rose-600 to-amber-500 hover:brightness-110 disabled:opacity-45 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer whitespace-nowrap"
                  >
                    <Swords className="w-4 h-4 shrink-0" />
                    {tr('pvp.rankedQueue')} ({PVP_FORMAT_META[format].short})
                  </button>
                )}

                <button
                  disabled={!connected || inQueue}
                  onClick={() => {
                    sound.playEncounter();
                    onStartAiBattle(format, pvpTeam);
                  }}
                  className="py-2.5 px-4 bg-indigo-600/30 hover:bg-indigo-600/45 disabled:opacity-45 border border-indigo-400/50 text-indigo-100 font-bold rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Bot className="w-4 h-4 text-indigo-300 shrink-0" />
                  {tr('pvp.masterAi')}
                </button>
              </div>
            </div>

            {/* Casual Private Room with Friends */}
            <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-cyan-400" /> {tr('pvp.casualFriends')}
                </span>
                <span className="text-[10px] font-mono text-cyan-300">{tr('pvp.formatWord')} {uiLang === 'en' && PVP_FORMAT_META[format].labelEn ? PVP_FORMAT_META[format].labelEn : PVP_FORMAT_META[format].label}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="flex items-center gap-2">
                  <button
                    disabled={!connected || inQueue}
                    onClick={() => {
                      sound.playClick();
                      onCreatePrivateRoom(format, pvpTeam);
                    }}
                    className="px-3.5 py-2 bg-cyan-600/25 hover:bg-cyan-600/40 disabled:opacity-45 border border-cyan-500/50 text-cyan-200 font-bold rounded-xl text-xs whitespace-nowrap cursor-pointer"
                  >
                    {uiLang === 'en' ? 'Create Casual Room' : 'Criar Sala Casual'}
                  </button>
                  {privateCode && (
                    <button
                      onClick={handleCopyCode}
                      className="flex-1 px-3 py-2 bg-slate-900 border border-emerald-500/50 rounded-xl text-xs font-mono font-bold text-emerald-300 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span>{privateCode}</span>
                      {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!roomCodeInput.trim()) return;
                    sound.playClick();
                    onJoinPrivateRoom(roomCodeInput.trim(), pvpTeam);
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    value={roomCodeInput}
                    onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                    placeholder={uiLang === 'en' ? 'Code PKM-1234' : 'Código PKM-1234'}
                    maxLength={10}
                    className="flex-1 min-w-0 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="submit"
                    disabled={!connected || !roomCodeInput.trim()}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-45 border border-slate-600 text-white font-bold rounded-xl text-xs whitespace-nowrap cursor-pointer"
                  >
                    {uiLang === 'en' ? 'Join' : 'Entrar'}
                  </button>
                </form>
              </div>
            </div>

            {/* Player-Organized Tournaments */}
            <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Player-Organized Tournaments' : 'Torneios Organizados por Jogadores'}
                </span>
                <span className="text-[10px] font-mono text-slate-400">{uiLang === 'en' ? 'Players only' : 'Somente jogadores'}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={tourTitle}
                  onChange={(e) => setTourTitle(e.target.value)}
                  placeholder={uiLang === 'en' ? `Name (e.g. Cup ${PVP_FORMAT_META[format].short})` : `Nome (ex: Copa ${PVP_FORMAT_META[format].short})`}
                  maxLength={32}
                  className="flex-1 min-w-[160px] bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                />
                <select
                  value={tourSize}
                  onChange={(e) => setTourSize(Number(e.target.value) === 8 ? 8 : 4)}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-white"
                >
                  <option value={4}>{uiLang === 'en' ? '4 Players' : '4 Jogadores'}</option>
                  <option value={8}>{uiLang === 'en' ? '8 Players' : '8 Jogadores'}</option>
                </select>
                <button
                  disabled={!connected}
                  onClick={() => {
                    sound.playClick();
                    onCreateTournament(
                      tourTitle.trim() || (uiLang === 'en' ? `Cup ${PVP_FORMAT_META[format].short}` : `Copa ${PVP_FORMAT_META[format].short}`),
                      format,
                      tourSize,
                      pvpTeam
                    );
                    setTourTitle('');
                  }}
                  className="px-3.5 py-2 bg-amber-600/25 hover:bg-amber-600/40 disabled:opacity-45 border border-amber-500/50 text-amber-200 font-bold rounded-xl text-xs whitespace-nowrap cursor-pointer"
                >
                  {tr('pvp.createTournament')}
                </button>
              </div>

              {playerTournaments.length === 0 ? (
                <div className="text-xs text-slate-500 py-2 text-center">
                  {uiLang === 'en' ? 'No player tournament is open right now. Create one above!' : 'Nenhum torneio de jogadores aberto no momento. Crie um acima!'}
                </div>
              ) : (
                <div className="flex flex-col gap-2 max-h-44 overflow-y-auto">
                  {playerTournaments.map((t) => {
                    const isJoined = t.participants.some((p) => p.clientId === lobby?.selfId);
                    const isHost = t.hostId === lobby?.selfId;
                    return (
                      <div
                        key={t.id}
                        className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {t.title} · {PVP_FORMAT_META[t.format].short}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400">
                            Host: {t.hostName} · {t.participants.length}/{t.maxPlayers} ·{' '}
                            {t.status === 'open'
                              ? uiLang === 'en' ? 'Open' : 'Aberto'
                              : t.status === 'running'
                              ? uiLang === 'en' ? `Round ${t.round}` : `Rodada ${t.round}`
                              : uiLang === 'en' ? `Champion: ${t.winnerName || 'Finished'}` : `Campeão: ${t.winnerName || 'Finalizado'}`}
                          </div>
                        </div>
                        {t.status === 'open' && (
                          <div className="flex items-center gap-1.5">
                            {isJoined ? (
                              <button
                                onClick={() => onLeaveTournament(t.id)}
                                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-bold cursor-pointer"
                              >
                                {uiLang === 'en' ? 'Leave' : 'Sair'}
                              </button>
                            ) : (
                              <button
                                onClick={() => onJoinTournament(t.id, pvpTeam)}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                              >
                                {uiLang === 'en' ? 'Join' : 'Participar'}
                              </button>
                            )}
                            {isHost && t.participants.length >= 2 && (
                              <button
                                onClick={() => onStartTournament(t.id)}
                                className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                              >
                                {uiLang === 'en' ? 'Start' : 'Iniciar'}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Online Players Direct Challenge */}
            <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-emerald-400" /> {uiLang === 'en' ? 'Online Trainers' : 'Treinadores Online'} ({otherPlayers.length})
                </span>
                <button
                  onClick={() => setChallengeRanked((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg border text-[10px] font-mono cursor-pointer ${
                    challengeRanked
                      ? 'bg-rose-500/20 border-rose-500/50 text-rose-200'
                      : 'bg-cyan-500/15 border-cyan-500/40 text-cyan-200'
                  }`}
                >
                  {uiLang === 'en' ? 'Challenge:' : 'Desafio:'} {challengeRanked ? tr('pvp.challengeRanked') : tr('pvp.challengeCasual')}
                </button>
              </div>

              {otherPlayers.length === 0 ? (
                <div className="text-xs text-slate-500 py-3 text-center">
                  {tr('pvp.noPlayers')}
                </div>
              ) : (
                <div className="flex flex-col gap-2 max-h-48 overflow-y-auto">
                  {otherPlayers.map((p) => (
                    <div
                      key={p.clientId}
                      className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{p.name}</div>
                        <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                          {p.elo} ELO · {p.wins}V/{p.losses}D ·{' '}
                          {p.status === 'battle'
                            ? uiLang === 'en' ? 'In Battle' : 'Em Batalha'
                            : p.status === 'queue'
                            ? `${tr('pvp.queueWord')} (${p.queueFormat?.toUpperCase()})`
                            : p.status === 'vermilion_lobby'
                            ? uiLang === 'en' ? 'Vermilion Lobby' : 'Lobby Vermilion'
                            : uiLang === 'en' ? 'Available' : 'Disponível'}
                        </div>
                      </div>
                      {p.status === 'battle' && p.roomId ? (
                        <button
                          onClick={() => {
                            sound.playClick();
                            onSpectateRoom(p.roomId!);
                          }}
                          className="px-3 py-1.5 bg-sky-600/25 hover:bg-sky-600/40 border border-sky-500/40 text-sky-200 font-bold rounded-lg text-[11px] whitespace-nowrap cursor-pointer flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" /> {uiLang === 'en' ? 'Spectate' : 'Assistir'}
                        </button>
                      ) : (
                        <button
                          disabled={!connected || p.status === 'battle'}
                          onClick={() => {
                            sound.playClick();
                            onSendChallenge(p.clientId, format, pvpTeam, challengeRanked);
                          }}
                          className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-45 text-white font-bold rounded-lg text-[11px] whitespace-nowrap cursor-pointer"
                        >
                          {uiLang === 'en' ? 'Challenge' : 'Desafiar'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT 5 COLS: Active PvP Team (Pokepaste/Factory), Live Matches, Server Ladder */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* Active PvP Team (Strict separation from PvE) */}
            <div className="bg-slate-950/90 border border-cyan-500/30 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                  {uiLang === 'en' ? 'Active PvP Team' : 'Equipe PvP Ativa'} ({pvpTeam.length}/6)
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {uiLang === 'en' ? 'Adjusted level:' : 'Nível ajustado:'} {format === 'lc' ? (uiLang === 'en' ? 'Lv.5 (LC)' : 'Nv.5 (LC)') : (uiLang === 'en' ? 'Lv.100' : 'Nv.100')}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {pvpTeam.map((p) => (
                  <div
                    key={p.uid}
                    title={`${p.name} @ ${p.heldItem || (uiLang === 'en' ? 'No item' : 'Sem item')} (${p.nature}) · ${p.moves.map((m) => m.name).join(', ')}`}
                    className="bg-slate-900 border border-slate-800 rounded-lg p-2 flex flex-col items-center text-center"
                  >
                    <img
                      src={p.sprite}
                      alt={p.name}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 object-contain"
                    />
                    <span className="text-[10px] font-bold text-white truncate w-full">{p.name}</span>
                    <span className="text-[9px] font-mono text-amber-300 truncate w-full">
                      {p.heldItem || (uiLang === 'en' ? 'No Item' : 'Sem Item')}
                    </span>
                    <span className="text-[9px] text-slate-400 truncate w-full">{p.ability}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Active Multiplayer Matches (Spectate) */}
            <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5 mb-2.5">
                <Eye className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Live Battles' : 'Batalhas Ao Vivo'} ({activeRooms.length})
              </h3>
              {activeRooms.length === 0 ? (
                <div className="text-xs text-slate-500 py-3 text-center">
                  {uiLang === 'en' ? 'No public match in progress right now.' : 'Nenhuma partida pública em andamento no momento.'}
                </div>
              ) : (
                <div className="flex flex-col gap-2 max-h-40 overflow-y-auto">
                  {activeRooms.map((r) => (
                    <div
                      key={r.roomId}
                      className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {r.p1Name} vs {r.p2Name}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                          {r.format.toUpperCase()} · {uiLang === 'en' ? 'Turn' : 'Turno'} {r.turn} · {r.spectatorCount} {uiLang === 'en' ? 'spect.' : 'espect.'}
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          sound.playClick();
                          onSpectateRoom(r.roomId);
                        }}
                        className="px-2.5 py-1 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-lg text-[11px] whitespace-nowrap cursor-pointer"
                      >
                        {uiLang === 'en' ? 'Spectate' : 'Assistir'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Real Server ELO Leaderboard */}
            <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5 mb-2.5">
                <Trophy className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Global PvP Ranking' : 'Ranking Global PvP'}
              </h3>
              <div className="flex flex-col gap-1.5 text-xs font-mono tabular-nums max-h-48 overflow-y-auto">
                {leaderboard.length === 0 ? (
                  <div className="text-slate-500 text-center py-2">{uiLang === 'en' ? 'Connecting to the ranking...' : 'Conectando ao ranking...'}</div>
                ) : (
                  leaderboard.slice(0, 10).map((row, idx) => (
                    <div
                      key={row.name}
                      className={`flex items-center justify-between px-3 py-1.5 rounded-lg ${
                        row.name === trainerName
                          ? 'bg-amber-500/15 border border-amber-500/40 text-amber-300 font-bold'
                          : 'bg-slate-900 text-slate-300'
                      }`}
                    >
                      <span className="truncate">
                        #{idx + 1} {row.name}
                      </span>
                      <span className="shrink-0">
                        {row.elo} ELO · {row.pvpPoints || 0} pts
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
