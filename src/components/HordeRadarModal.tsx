import React, { useEffect, useState } from 'react';
import type { ActiveHordeOutbreak } from '../types/game';
import { POKEMON_SPECIES } from '../data/pokemonData';
import { WORLD_ZONES } from '../data/worldMaps';
import { formatCountdownMs } from '../utils/hordeSchedule';
import { POKEMON_RARITY_META, pokemonRarityLabel } from '../utils/rarity';
import { sound } from '../utils/audio';
import { useUiLanguage } from '../utils/i18n';
import { Clock, MapPin, Navigation, Sparkles, X } from 'lucide-react';

interface Props {
  outbreaks: ActiveHordeOutbreak[];
  currentZoneId: string;
  badgesCount: number;
  onTravelToZone: (zoneId: string) => void;
  onClose: () => void;
}

export const HordeRadarModal: React.FC<Props> = ({
  outbreaks,
  currentZoneId,
  badgesCount,
  onTravelToZone,
  onClose,
}) => {
  const [now, setNow] = useState(() => Date.now());
  const uiLang = useUiLanguage();

  useEffect(() => {
    const iv = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);

  const endsAt = outbreaks[0]?.endsAt || now;
  const remaining = formatCountdownMs(endsAt - now);

  return (
    <div className="fixed inset-0 bg-slate-950/88 backdrop-blur-sm z-40 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700/90 rounded-2xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-white">
                {uiLang === 'en' ? 'Horde & Outbreak Radar (3-Hour Cycle)' : 'Radar de Hordas & Outbreaks (Ciclo de 3 Horas)'}
              </h2>
              <p className="text-xs text-slate-400">
                {uiLang === 'en' ? 'Hordes of 3 identical Pokémon for shiny hunting and EVs · Automatic rotations every 3h' : 'Hordas de 3 Pokémon iguais para caça Shiny e EVs · Rotações automáticas a cada 3h'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-amber-300 tabular-nums whitespace-nowrap">
              <Clock className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Next rotation:' : 'Próxima rotação:'} {remaining}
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

        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
          <div className="px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 leading-relaxed">
            {uiLang === 'en' ? 'How it works: Every ' : 'Como funciona: A cada '}<strong>{uiLang === 'en' ? '3 hours' : '3 horas'}</strong>{uiLang === 'en' ? ', new packs (3 identical Pokémon) appear in the' : ', novos bandos (3 Pokémon idênticos) aparecem na'}{' '}
            <strong className="text-emerald-300">{uiLang === 'en' ? 'dark grass (;)' : 'grama escura (;)'}</strong>{uiLang === 'en' ? ' on the routes below. A bright glow on the map marks where the pack is concentrated (100% horde when you step on the glow, or a natural chance when walking through dark grass).' : ' das rotas abaixo. Foco brilhante no mapa marca onde o bando está concentrado (100% horda ao pisar no brilho, ou chance natural ao caminhar pela grama escura).'}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {outbreaks.map((ob) => {
              const sp = POKEMON_SPECIES.find((s) => s.id === ob.speciesId);
              const zone = WORLD_ZONES[ob.zoneId];
              const rarityMeta = POKEMON_RARITY_META[ob.rarity];
              const unlocked = badgesCount >= (zone?.requiredBadges || 0);
              const isHere = currentZoneId === ob.zoneId;

              return (
                <div
                  key={ob.id}
                  className={`p-4 rounded-2xl border flex items-center gap-3.5 transition ${
                    isHere
                      ? 'bg-emerald-950/35 border-emerald-500/60'
                      : 'bg-slate-950/85 border-slate-800'
                  }`}
                >
                  {sp && (
                    <img
                      src={sp.sprite}
                      alt={ob.speciesName}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 object-contain shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-base text-white truncate">
                        3× {ob.speciesName}
                      </span>
                      <span className={`text-[11px] font-mono font-bold shrink-0 ${rarityMeta.textColor}`}>
                        {pokemonRarityLabel(ob.rarity, uiLang === 'en')}
                      </span>
                    </div>

                    <div className="text-xs text-slate-300 flex items-center gap-1 mt-0.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span className="truncate">{ob.zoneName}</span>
                    </div>

                    <div className="text-[11px] font-mono text-slate-400 mt-1 tabular-nums">
                      {uiLang === 'en' ? 'Lv.' : 'Nv.'}{ob.minLv}–{ob.maxLv} · {uiLang === 'en' ? 'Horde rate ' : 'Taxa Horda '}{Math.round(ob.encounterChance * 100)}% · +
                      {Math.round(ob.shinyBonus * 100)}% Shiny
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      {isHere ? (
                        <span className="text-[11px] font-bold text-emerald-300">
                          {uiLang === 'en' ? 'You are on this route! Look for the glowing dark grass.' : 'Você está nesta rota! Procure a grama escura brilhando.'}
                        </span>
                      ) : unlocked ? (
                        <button
                          onClick={() => {
                            sound.playClick();
                            onTravelToZone(ob.zoneId);
                          }}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <Navigation className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Travel to the Route' : 'Viajar até a Rota'}
                        </button>
                      ) : (
                        <span className="text-[11px] font-mono text-amber-300">
                          {uiLang === 'en' ? 'Requires' : 'Requer'} {zone?.requiredBadges || 0} {uiLang === 'en' ? 'Badge(s)' : 'Insígnia(s)'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
