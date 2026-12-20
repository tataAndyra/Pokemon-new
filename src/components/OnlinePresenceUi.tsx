import React from 'react';
import {
  useRealtimePresences,
  useRealtimeZoneMembers,
} from '../utils/realtime';
import type { RealtimePresence } from '../types/realtime';

interface ZoneOnlineChipsProps {
  effectiveZoneId: string;
  selfUid?: string;
  uiLang: string;
  isPokecenterZoneId: (zoneId: string) => boolean;
  onStartTrade: (op: RealtimePresence) => void;
}

/**
 * Chips de jogadores online na mesma zona.
 * Assina somente mudanças de entrada/saída/nome (ignora movimento x/y),
 * então o App inteiro nunca re-renderiza quando jogadores andam no mapa.
 */
export const ZoneOnlineChips: React.FC<ZoneOnlineChipsProps> = ({
  effectiveZoneId,
  selfUid,
  uiLang,
  isPokecenterZoneId,
  onStartTrade,
}) => {
  const zonePresences = useRealtimeZoneMembers(effectiveZoneId, selfUid);
  if (zonePresences.length === 0) return null;

  return (
    <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 flex flex-wrap justify-center gap-1.5 max-w-[92vw]">
      {zonePresences.map((op) => {
        const canTrade = isPokecenterZoneId(effectiveZoneId) && op.zoneId === effectiveZoneId;
        return (
          <span
            key={op.uid}
            className="flex items-center gap-1.5 rounded-full bg-slate-950/85 border border-slate-700/80 px-2.5 py-1 text-[11px] shadow-lg backdrop-blur-md"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
            <span className="font-bold text-slate-100 max-w-[120px] truncate">{op.username}</span>
            <button
              type="button"
              disabled={!canTrade}
              title={
                canTrade
                  ? uiLang === 'en'
                    ? 'Trade with this player'
                    : 'Trocar com este jogador'
                  : uiLang === 'en'
                  ? 'Trade only at the same PokéCenter (both players together)'
                  : 'Troca só no mesmo PokéCenter (os dois juntos)'
              }
              onClick={() => onStartTrade(op)}
              className="px-2 py-0.5 rounded-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-35 disabled:cursor-not-allowed text-slate-950 text-[10px] font-black cursor-pointer"
            >
              Trading
            </button>
          </span>
        );
      })}
    </div>
  );
};

interface SocialPanelModalProps {
  effectiveZoneId: string;
  selfUid?: string;
  uiLang: string;
  isPokecenterZoneId: (zoneId: string) => boolean;
  presenceLocLabel: (zoneId: string) => string;
  onClose: () => void;
  onStartTrade: (op: RealtimePresence) => void;
}

/**
 * Painel Social: só assina presenças enquanto está aberto.
 */
export const SocialPanelModal: React.FC<SocialPanelModalProps> = ({
  effectiveZoneId,
  selfUid,
  uiLang,
  isPokecenterZoneId,
  presenceLocLabel,
  onClose,
  onStartTrade,
}) => {
  const presences = useRealtimePresences(true);
  const allPresences = React.useMemo(
    () => presences.filter((p) => p.uid !== selfUid),
    [presences, selfUid]
  );

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center p-3 bg-slate-950/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 sticky top-0 bg-slate-900">
          <h3 className="font-display font-bold text-sm">
            {uiLang === 'en' ? '🌐 Social — Online Players (' : '🌐 Social — Jogadores Online ('}
            {allPresences.length})
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold cursor-pointer"
          >
            {uiLang === 'en' ? 'Close' : 'Fechar'}
          </button>
        </div>
        <p className="px-4 pt-2 text-[11px] text-slate-400">
          {uiLang === 'en'
            ? 'Trading: both players must be at the same PokéCenter. Green = here with you.'
            : 'Trading: os dois no mesmo PokéCenter. Verde = aqui com você.'}
        </p>
        <div className="p-3 flex flex-col gap-1.5">
          {allPresences.length === 0 && (
            <p className="text-xs text-slate-500 px-1 py-3">
              {uiLang === 'en'
                ? 'No one else is online right now. Invite a friend to play together!'
                : 'Ninguém online agora além de você. Convide um amigo pra jogar junto!'}
            </p>
          )}
          {[...allPresences]
            .sort((a, b) => {
              const aHere = a.zoneId === effectiveZoneId ? 0 : 1;
              const bHere = b.zoneId === effectiveZoneId ? 0 : 1;
              return aHere - bHere || a.username.localeCompare(b.username);
            })
            .map((op) => {
              const here = op.zoneId === effectiveZoneId;
              const canTrade = isPokecenterZoneId(effectiveZoneId) && op.zoneId === effectiveZoneId;
              return (
                <div
                  key={op.uid}
                  className="flex items-center gap-2 rounded-xl bg-slate-950/70 border border-slate-800 px-3 py-2"
                >
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      here ? 'bg-emerald-400' : 'bg-sky-400'
                    }`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-bold truncate">
                      {op.username}{' '}
                      {here && (
                        <span className="text-emerald-400 font-semibold">
                          {uiLang === 'en' ? '· here' : '· aqui'}
                        </span>
                      )}
                    </span>
                    <span className="block text-[10px] text-slate-500 truncate">
                      {presenceLocLabel(op.zoneId)}
                    </span>
                  </span>
                  <button
                    type="button"
                    disabled={!canTrade}
                    title={
                      canTrade
                        ? uiLang === 'en'
                          ? 'Open trade with this player'
                          : 'Abrir troca com este jogador'
                        : uiLang === 'en'
                        ? 'Trade only with both players inside a PokéCenter'
                        : 'Troca só com os dois dentro de um PokéCenter'
                    }
                    onClick={() => {
                      onClose();
                      onStartTrade(op);
                    }}
                    className="px-2.5 py-1 rounded-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-35 disabled:cursor-not-allowed text-slate-950 text-[10px] font-black cursor-pointer shrink-0"
                  >
                    Trading
                  </button>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};
