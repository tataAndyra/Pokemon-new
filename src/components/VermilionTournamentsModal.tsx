import React, { useEffect, useState } from 'react';
import type { PokemonInstance } from '../types/game';
import type { PvpLobbySnapshot } from '../types/pvp';
import { DAILY_VERMILION_HOURS, TOURNAMENT_CATEGORIES } from '../utils/tournaments';
import { sound } from '../utils/audio';
import { Building2, Clock, Info, MapPin, ShieldAlert, Swords, Trophy, Users, X } from 'lucide-react';
import { useUiLanguage } from '../utils/i18n';

interface Props {
  entryMode: 'info' | 'arena';
  pvpTeam: PokemonInstance[];
  trainerName: string;
  pvpPoints: number;
  connected: boolean;
  lobby: PvpLobbySnapshot | null;
  onEnterVermilionLobby: (team: PokemonInstance[]) => void;
  onLeaveVermilionLobby: () => void;
  onOpenPokepaste: () => void;
  onOpenFactoryTeams: () => void;
  onOpenTeamBuilder?: () => void;
  onClose: () => void;
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export const VermilionTournamentsModal: React.FC<Props> = ({
  entryMode,
  pvpTeam,
  trainerName,
  pvpPoints,
  connected,
  lobby,
  onEnterVermilionLobby,
  onLeaveVermilionLobby,
  onOpenPokepaste,
  onOpenFactoryTeams,
  onOpenTeamBuilder,
  onClose,
}) => {
  const uiLang = useUiLanguage();
  const [now, setNow] = useState(() => Date.now());
  const vermilion = lobby?.vermilionTournament;
  const selfId = lobby?.selfId;
  const isRegistered = Boolean(
    selfId && vermilion?.registeredPlayers.some((p) => p.clientId === selfId)
  );

  useEffect(() => {
    const iv = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);

  // Automatically enter the live building lobby when physically inside Vermilion's Arena building?
  // No, let the player clearly see the lobby status and click "Entrar na Fila do Lobby" / "Sair da Fila" while inside the building!
  // And when leaving the building modal, if they were not registered or if they want to stay in lobby? Wait: if they close the building modal, let's keep registration or leave clearly indicated.
  const currentSlot = vermilion?.currentSlot;
  const msUntilStart = currentSlot ? Math.max(0, currentSlot.startsAt - now) : 0;

  return (
    <div className="fixed inset-0 bg-slate-950/88 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-rose-600/20 border border-rose-500/40 flex items-center justify-center shrink-0">
              {entryMode === 'arena' ? (
                <Building2 className="w-5 h-5 text-rose-400" />
              ) : (
                <Info className="w-5 h-5 text-amber-400" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-base sm:text-lg text-white truncate">
                {entryMode === 'arena'
                  ? (uiLang === 'en' ? 'Vermilion Tournament Arena · Official Lobby' : 'Arena de Torneios de Vermilion · Lobby Oficial')
                  : (uiLang === 'en' ? 'Official Vermilion Tournament Guide' : 'Guia dos Torneios Oficiais de Vermilion')}
              </h3>
              <p className="text-xs text-slate-400 truncate">
                {entryMode === 'arena'
                  ? (uiLang === 'en' ? 'Exclusive to real players (no AI) · 3 daily editions with PvP Points' : 'Exclusivo para jogadores reais (sem IA) · 3 edições diárias com Pontos PvP')
                  : (uiLang === 'en' ? 'Info, schedules and prizes · Sign up in person at the Vermilion City Arena' : 'Informações, horários e premiações · Inscrição presencial na Arena de Vermilion City')}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex-1 overflow-y-auto flex flex-col gap-4">
          {/* Info-only Banner when opened from PvP UI */}
          {entryMode === 'info' && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-100 leading-relaxed">
                  <div className="font-bold text-white mb-0.5">
                    {uiLang === 'en' ? 'How to join the Official Daily Tournaments?' : 'Como participar dos Torneios Oficiais Diários?'}
                  </div>
                  {uiLang === 'en' ? "There's no sign-up through this menu. When the announcement appears in the " : 'Não há inscrição por este menu. Quando o aviso aparecer no '}<strong>{uiLang === 'en' ? 'Global Chat' : 'Chat Global'}</strong>,
                  {uiLang === 'en' ? 'go to ' : 'vá até '}<strong>Vermilion City (Kanto)</strong>{uiLang === 'en' ? ' and physically enter the building' : ' e entre fisicamente no prédio'}{' '}
                  <strong>{uiLang === 'en' ? 'Vermilion Tournament Arena' : 'Arena de Torneios Vermilion'}</strong>{uiLang === 'en' ? ' (southeast side of town) to enter the lobby' : ' (lado sudeste da cidade) para entrar no lobby'}
                  {uiLang === 'en' ? 'and play with other players.' : 'com outros jogadores.'}
                </div>
              </div>
              <div className="text-right shrink-0 font-mono text-xs tabular-nums">
                <div className="text-slate-400">{uiLang === 'en' ? 'Your PvP Points' : 'Seus Pontos PvP'}</div>
                <div className="text-lg font-bold text-amber-300">{pvpPoints} pts</div>
              </div>
            </div>
          )}

          {/* Live Server Schedule & Current Edition */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(vermilion?.dailySchedule || []).map((slot) => {
              const isNext = currentSlot?.slotIndex === slot.slotIndex && currentSlot?.hour === slot.hour;
              return (
                <div
                  key={`${slot.slotIndex}-${slot.hour}`}
                  className={`p-3.5 rounded-xl border flex flex-col gap-1.5 ${
                    isNext
                      ? 'bg-rose-950/35 border-rose-500/60 text-white'
                      : 'bg-slate-950/80 border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-amber-300 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {String(slot.hour).padStart(2, '0')}:00
                    </span>
                    <span className="font-mono font-bold text-[11px] text-rose-300">
                      {slot.tierLabel} · {uiLang === 'en' ? 'Lv.' : 'Nv.'}{slot.level}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-emerald-400">
                    {uiLang === 'en' ? 'Prize: +' : 'Prêmio: +'}{slot.rewardPvpPoints}{uiLang === 'en' ? ' PvP Points · +' : ' Pontos PvP · +'}{slot.rewardElo} ELO
                  </div>
                  {isNext && (
                    <div className="text-[10px] font-mono text-cyan-300 tabular-nums">
                      {uiLang === 'en' ? 'Next edition · ' : 'Próxima edição · '}{vermilion?.phase === 'in_progress' ? (uiLang === 'en' ? 'In progress' : 'Em andamento') : uiLang === 'en' ? `Starts in ${formatCountdown(msUntilStart)}` : `Inicia em ${formatCountdown(msUntilStart)}`}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Fallback schedule display if offline / connecting */}
          {(!vermilion || vermilion.dailySchedule.length === 0) && (
            <div className="px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                {uiLang === 'en' ? 'Official Daily Times (3x/day):' : 'Horários Oficiais Diários (3x/dia):'}{' '}
                <strong>{DAILY_VERMILION_HOURS.map((h) => `${String(h).padStart(2, '0')}:00`).join(' · ')}</strong>
              </span>
              <span className="font-mono text-cyan-400">{uiLang === 'en' ? '100% Real Players' : '100% Jogadores Reais'}</span>
            </div>
          )}

          {/* Rules Summary */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 flex flex-col gap-2">
            <h4 className="font-display font-bold text-xs uppercase tracking-wider text-slate-300">
              {uiLang === 'en' ? 'Daily Rules & Categories' : 'Regras & Categorias Diárias'}
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              {uiLang === 'en' ? 'Every day there are 3 official tournaments rotating between ' : 'Todos os dias ocorrem 3 torneios oficiais alternando entre '}<strong>{uiLang === 'en' ? 'OU, NU, UU, RU, Ubers, LC and Doubles' : 'OU, NU, UU, RU, Ubers, LC e Doubles'}</strong>.
              {uiLang === 'en' ? 'The standard categories are played at ' : 'As categorias padrão são jogadas no '}<strong>{uiLang === 'en' ? 'Level 100' : 'Nível 100'}</strong>{uiLang === 'en' ? ', and ' : ', e '}<strong>Little Cup (LC)</strong>{uiLang === 'en' ? ' at' : ' no'}{' '}
              <strong>{uiLang === 'en' ? 'Level 5' : 'Nível 5'}</strong>{uiLang === 'en' ? '. There is no AI in official tournaments: if fewer than 2 real players enter the' : '. Não existe IA em torneios oficiais: se menos de 2 jogadores reais entrarem no'}
              {uiLang === 'en' ? 'lobby by the scheduled time, that edition is cancelled due to not enough players and the server waits for the next time slot.' : 'lobby até o horário, a edição é cancelada por jogadores insuficientes e o servidor aguarda o próximo horário.'}
              {uiLang === 'en' ? 'Announcements are sent automatically in the ' : 'Os avisos são enviados automaticamente no '}<strong>{uiLang === 'en' ? 'Global Chat' : 'Chat Global'}</strong>.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-1">
              {TOURNAMENT_CATEGORIES.map((cat) => (
                <div
                  key={cat.id}
                  className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 flex flex-col gap-0.5"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-white">
                    <span>{cat.tier}</span>
                    <span className="font-mono text-[10px] text-cyan-300">{uiLang === 'en' ? 'Lv.' : 'Nv.'}{cat.level}</span>
                  </div>
                  <div className="text-[10px] font-mono text-emerald-400">
                    +{cat.rewardPvpPoints}{uiLang === 'en' ? ' PvP Points · +' : ' Pontos PvP · +'}{cat.rewardElo} ELO
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Physical Vermilion Arena Lobby Controls (ONLY when entryMode === 'arena') */}
          {entryMode === 'arena' && (
            <div className="bg-slate-950 border border-rose-500/40 rounded-2xl p-4 flex flex-col gap-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                    <Swords className="w-4 h-4" /> {uiLang === 'en' ? 'In-Person Lobby · Vermilion City' : 'Lobby Presencial · Vermilion City'}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {uiLang === 'en' ? 'Trainer: ' : 'Treinador: '}<strong className="text-white">{trainerName}</strong> {uiLang === 'en' ? '· Your PvP Points:' : '· Seus Pontos PvP:'}{' '}
                    <strong className="text-amber-300">{pvpPoints}</strong> {uiLang === 'en' ? '· PvP Team:' : '· Equipe PvP:'}{' '}
                    <strong className="text-cyan-300">{pvpTeam.length} Pokémon</strong>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      sound.playClick();
                      onOpenPokepaste();
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/35 border border-cyan-500/40 text-cyan-200 text-[11px] font-bold cursor-pointer"
                  >
                    {uiLang === 'en' ? 'Change Pokepaste' : 'Trocar Pokepaste'}
                  </button>
                  <button
                    onClick={() => {
                      sound.playClick();
                      onOpenFactoryTeams();
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-600/20 hover:bg-amber-600/35 border border-amber-500/40 text-amber-200 text-[11px] font-bold cursor-pointer"
                  >
                    {uiLang === 'en' ? 'Factory Teams' : 'Times de Fábrica'}
                  </button>
                  {onOpenTeamBuilder && (
                    <button
                      onClick={() => {
                        sound.playClick();
                        onOpenTeamBuilder();
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-violet-600/20 hover:bg-violet-600/35 border border-violet-500/40 text-violet-200 text-[11px] font-bold cursor-pointer"
                    >
                      {uiLang === 'en' ? 'Team Builder' : 'Editor de Time'}
                    </button>
                  )}
                </div>
              </div>

              {vermilion?.lastOutcome && (
                <div className="px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/40 text-amber-200 text-xs flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{vermilion.lastOutcome}</span>
                </div>
              )}

              {/* Registered Players inside Vermilion Lobby */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-200 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-cyan-400" />
                    {uiLang === 'en' ? 'Players in the Lobby (' : 'Jogadores no Lobby ('}{vermilion?.registeredPlayers.length || 0})
                  </span>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {vermilion?.phase === 'in_progress'
                      ? (uiLang === 'en' ? `Round ${vermilion.round} in progress` : `Rodada ${vermilion.round} em andamento`)
                      : currentSlot
                      ? (uiLang === 'en' ? `Starts at ${String(currentSlot.hour).padStart(2, '0')}:00 (${formatCountdown(msUntilStart)})` : `Início às ${String(currentSlot.hour).padStart(2, '0')}:00 (${formatCountdown(msUntilStart)})`)
                      : uiLang === 'en' ? 'Syncing...' : 'Sincronizando...'}
                  </span>
                </div>

                {!vermilion || vermilion.registeredPlayers.length === 0 ? (
                  <div className="text-xs text-slate-500 py-2">
                    {uiLang === 'en' ? 'No players waiting in the lobby right now.' : 'Nenhum jogador aguardando no lobby neste momento.'}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {vermilion.registeredPlayers.map((rp) => (
                      <span
                        key={rp.clientId}
                        className={`px-2.5 py-1 rounded-lg border text-xs font-mono ${
                          rp.clientId === selfId
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-bold'
                            : 'bg-slate-950 border-slate-700 text-slate-300'
                        }`}
                      >
                        {rp.name} ({rp.elo} ELO)
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Active Bracket Matches */}
              {vermilion && vermilion.matches.length > 0 && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
                  <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <Trophy className="w-4 h-4" /> {uiLang === 'en' ? 'Current Bracket (Round ' : 'Chaveamento Atual (Rodada '}{vermilion.round})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {vermilion.matches.map((m) => (
                      <div
                        key={m.matchId}
                        className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs flex items-center justify-between gap-2"
                      >
                        <span className="truncate text-white">
                          {m.p1Name} vs {m.p2Name || 'BYE'}
                        </span>
                        <span className="text-[10px] font-mono text-emerald-400 shrink-0">
                          {m.winnerName ? uiLang === 'en' ? `Winner: ${m.winnerName}` : `Vencedor: ${m.winnerName}` : uiLang === 'en' ? 'In game' : 'Em jogo'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action CTA inside Vermilion Arena Building */}
              {!connected ? (
                <div className="text-xs text-rose-300 text-center py-2">
                  {uiLang === 'en' ? 'Connecting to the official tournament server...' : 'Conectando ao servidor oficial de torneios...'}
                </div>
              ) : vermilion?.phase === 'in_progress' ? (
                <div className="text-xs text-amber-300 text-center py-2 font-semibold">
                  {uiLang === 'en' ? 'Tournament in progress! Watch the matches or wait for the next official time slot.' : 'Torneio em andamento! Acompanhe as partidas ou aguarde o próximo horário oficial.'}
                </div>
              ) : isRegistered ? (
                <button
                  onClick={() => {
                    sound.playClick();
                    onLeaveVermilionLobby();
                  }}
                  className="w-full py-3 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-bold rounded-xl text-xs cursor-pointer"
                >
                  {uiLang === 'en' ? 'Waiting in the Lobby (' : 'Aguardando no Lobby ('}{vermilion?.registeredPlayers.length || 1}{uiLang === 'en' ? ' players) · Leave Queue' : ' jogadores) · Sair da Fila'}
                </button>
              ) : (
                <button
                  disabled={pvpTeam.length === 0}
                  onClick={() => {
                    sound.playEncounter();
                    onEnterVermilionLobby(pvpTeam);
                  }}
                  className="w-full py-3 bg-gradient-to-r from-rose-600 to-amber-600 hover:brightness-110 disabled:opacity-50 text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 shadow-xl cursor-pointer"
                >
                  <Swords className="w-4 h-4" /> {uiLang === 'en' ? 'Enter the Tournament Lobby (' : 'Entrar no Lobby do Torneio ('}{currentSlot?.tierLabel || (uiLang === 'en' ? 'Official' : 'Oficial')})
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
