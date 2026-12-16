import React from 'react';
import { SeasonalEvent } from '../types/game';
import { INITIAL_ITEMS, POKEMON_SPECIES } from '../data/pokemonData';
import {
  SEASONAL_EVENTS,
  countEventSpecies,
  daysUntilSeasonalEvent,
  seasonalEventDaysRemaining,
  isSeasonalEventActive,
  type SeasonalEventDef,
} from '../data/seasonalEvents';
import { useTranslate, useUiLanguage, seasonalEventName } from '../utils/i18n';
import { sound } from '../utils/audio';
import { CalendarDays, Flame, Gift, MapPin, Swords, X } from 'lucide-react';

interface Props {
  events: SeasonalEvent[];
  onTriggerBossBattle: (ev: SeasonalEvent) => void;
  onClose: () => void;
  seasonalActive?: SeasonalEventDef | null;
  claimedGifts?: string[];
  caughtIds?: number[];
  dexProgress?: number;
  onClaimGift?: (ev: SeasonalEventDef) => void;
  onTravelToEvent?: (ev: SeasonalEventDef) => void;
}

export const EventsModal: React.FC<Props> = ({
  events,
  onTriggerBossBattle,
  onClose,
  seasonalActive,
  claimedGifts = [],
  caughtIds = [],
  dexProgress = 0,
  onClaimGift,
  onTravelToEvent,
}) => {
  const caughtSet = new Set(caughtIds);
  const active = seasonalActive || null;
  const tr = useTranslate();
  const uiLang = useUiLanguage();

  return (
    <div className="fixed inset-0 bg-slate-950/85 z-40 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <Flame className="w-5 h-5 text-orange-400" />
            <div>
              <h2 className="font-display font-bold text-lg text-white">{tr('events.title')}</h2>
              <p className="text-xs text-slate-400">{tr('events.subtitle')}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* ===== Evento sazonal ativo ===== */}
          {active ? (
            <section className="bg-slate-950 border border-rose-700/60 rounded-2xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{active.icon}</span>
                    <h3 className="font-display font-bold text-lg text-white">{seasonalEventName(active.id, active.name, uiLang)}</h3>
                    <span className="px-2 py-0.5 rounded-full bg-rose-600/25 border border-rose-400/50 text-rose-300 text-[10px] font-bold uppercase tracking-wide">
                      {tr('events.activeNow')} · {tr('events.endsInDays', { d: seasonalEventDaysRemaining(active) })}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{uiLang === 'en' && active.windowLabelEn ? active.windowLabelEn : active.windowLabel}</p>
                  <p className="text-sm text-slate-300 leading-relaxed mt-2 max-w-2xl">{uiLang === 'en' && active.descriptionEn ? active.descriptionEn : active.description}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 mt-4">
                <div className="flex items-center gap-2 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2">
                  <Gift className="w-4 h-4 text-amber-300 shrink-0" />
                  <span className="text-xs text-slate-200">
                    {active.giftLabel}: {active.gift.map((g) => {
                      const it = INITIAL_ITEMS.find((i) => i.id === g.itemId);
                      return `${it?.icon || '🎁'} ${it?.name || g.itemId} ×${g.count}`;
                    }).join(' · ')}
                  </span>
                </div>
                {claimedGifts.includes(active.id) ? (
                  <span className="px-4 py-2.5 rounded-xl bg-emerald-600/20 border border-emerald-500/50 text-emerald-300 text-xs font-bold">{tr('events.claimed')}</span>
                ) : (
                  <button
                    onClick={() => { sound.playBadge(); onClaimGift?.(active); }}
                    className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-white font-bold rounded-xl text-xs cursor-pointer"
                  >
                    {tr('events.claim')}
                  </button>
                )}
                {active.hubZoneId && (
                  <button
                    onClick={() => { sound.playHeal(); onTravelToEvent?.(active); }}
                    className="px-4 py-2.5 bg-gradient-to-r from-sky-600 to-indigo-600 hover:brightness-110 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <MapPin className="w-4 h-4" /> {tr('events.travelTo')} {active.hubName || (uiLang === 'en' ? 'the event region' : 'a região do evento')}
                  </button>
                )}
              </div>

              {active.huntSpeciesIds.length > 0 && (
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold text-slate-200">
                      {tr('events.dexTitle')}{' '}
                      {active.legendary
                        ? `· ${tr('events.dexGoalLine', { n: active.dexGoal, name: seasonalEventName(active.id, active.legendary.name, uiLang) })}`
                        : `· ${tr('events.dexPlain', { n: active.dexGoal })}`}
                    </span>
                    <span className="font-mono text-sky-300">{dexProgress}/{active.dexGoal}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-sky-500 to-rose-500 transition-all"
                      style={{ width: `${Math.min(100, (dexProgress / Math.max(1, active.dexGoal)) * 100)}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {active.huntSpeciesIds.map((sid) => {
                      const sp = POKEMON_SPECIES.find((s) => s.id === sid);
                      const got = caughtSet.has(sid);
                      return (
                        <span
                          key={sid}
                          className={`px-2 py-1 rounded-lg border text-[11px] font-semibold ${got ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300' : 'bg-slate-900 border-slate-700 text-slate-500'}`}
                        >
                          {got ? '✓ ' : ''}{sp?.name || `#${sid}`}
                        </span>
                      );
                    })}
                  </div>
                  {active.moreLegendaries && active.moreLegendaries.length > 0 && (
                    <div className="mt-3 space-y-1.5">
                      {active.moreLegendaries.map((leg) => {
                        const prog = countEventSpecies(caughtIds, leg.huntSpeciesIds || []);
                        const goal = leg.dexGoal ?? active.dexGoal;
                        const done = caughtSet.has(leg.speciesId);
                        const reqName = leg.requiresSpeciesId ? POKEMON_SPECIES.find((s) => s.id === leg.requiresSpeciesId)?.name : undefined;
                        const chainOk = !leg.requiresSpeciesId || caughtSet.has(leg.requiresSpeciesId);
                        return (
                          <div key={leg.altarNpcId} className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-[11px]">
                            <span className="font-bold text-slate-200">{leg.name} Nv.{leg.level}</span>
                            {done ? (
                              <span className="text-emerald-300 font-bold">{tr('events.captured')}</span>
                            ) : chainOk ? (
                              <span className="text-sky-300 font-mono">{tr('events.speciesProgress', { n: prog, goal })}</span>
                            ) : (
                              <span className="text-rose-300">{tr('events.requiresFirst', { name: reqName || '' })}</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {!active.hubZoneId && <p className="text-[11px] text-slate-500 mt-2">{tr('events.opensSoon')}</p>}
                </div>
              )}
            </section>
          ) : (
            <section className="bg-slate-950 border border-slate-800 rounded-2xl p-5 flex items-center gap-3">
              <CalendarDays className="w-6 h-6 text-sky-400 shrink-0" />
              <p className="text-sm text-slate-300">{tr('events.noActive')}</p>
            </section>
          )}

          {/* ===== Calendário anual ===== */}
          <section>
            <h3 className="font-display font-bold text-white flex items-center gap-2 mb-3">
              <CalendarDays className="w-4 h-4 text-sky-400" /> {tr('events.calendar')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {SEASONAL_EVENTS.map((ev) => {
                const isActive = isSeasonalEventActive(ev);
                const days = daysUntilSeasonalEvent(ev);
                return (
                  <div key={ev.id} className={`rounded-2xl border p-4 ${isActive ? 'bg-rose-950/40 border-rose-500/60' : 'bg-slate-950 border-slate-800'}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-xl">{ev.icon}</span>
                      {isActive ? (
                        <span className="px-2 py-0.5 rounded-full bg-rose-600/25 border border-rose-400/50 text-rose-300 text-[10px] font-bold uppercase">{tr('events.activeNow')}</span>
                      ) : (
                        <span className="text-[11px] font-mono text-slate-400">{tr('events.inDays', { d: days })}</span>
                      )}
                    </div>
                    <h4 className="font-bold text-white mt-1.5">{seasonalEventName(ev.id, ev.name, uiLang)}</h4>
                    <p className="text-[11px] text-slate-400">{uiLang === 'en' && ev.windowLabelEn ? ev.windowLabelEn : ev.windowLabel}</p>
                    <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">{uiLang === 'en' && ev.descriptionEn ? ev.descriptionEn : ev.description}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ===== Raids rotativas (existente) ===== */}
          {events.length > 0 && (
            <section>
              <h3 className="font-display font-bold text-white flex items-center gap-2 mb-3">
                <Swords className="w-4 h-4 text-orange-400" /> {tr('events.raids')}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {events.map((ev) => (
                  <div key={ev.id} className="bg-slate-950 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="font-bold uppercase text-orange-400">{ev.region}</span>
                        <span className="font-mono text-amber-300">{ev.endsAt}</span>
                      </div>
                      <h3 className="font-display font-bold text-base text-white mb-1.5">{ev.title}</h3>
                      <p className="text-xs text-slate-400 leading-relaxed mb-4">{ev.description}</p>

                      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center gap-3">
                        <img src={ev.bossSprite} alt={ev.bossName} referrerPolicy="no-referrer" className="w-16 h-16 object-contain" />
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-sm text-white truncate">{ev.bossName}</div>
                          <div className="text-[11px] font-mono text-slate-400">Nv.{ev.bossLevel} · {uiLang === 'en' ? 'Global Raid HP' : 'HP Raid Global'}</div>
                          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mt-1.5">
                            <div
                              className="h-full bg-gradient-to-r from-red-500 to-amber-500"
                              style={{ width: `${Math.max(5, (ev.currentBossHp / ev.bossHp) * 100)}%` }}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="text-[11px] text-emerald-400 font-semibold mt-2.5">
                        {tr('events.reward')} {ev.rewardItem}
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        sound.playEncounter();
                        onTriggerBossBattle(ev);
                      }}
                      className="w-full py-2.5 bg-gradient-to-r from-red-600 to-amber-500 hover:brightness-110 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Swords className="w-4 h-4" /> {tr('events.fightBoss')}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
