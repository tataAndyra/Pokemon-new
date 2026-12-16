import React, { useMemo, useState } from 'react';
import { RegionId } from '../types/game';
import { BOAT_ROUTES, TRAIN_ROUTES, TransportStop } from '../data/travelRoutes';
import { sound } from '../utils/audio';
import { useUiLanguage } from '../utils/i18n';
import { Ship, TrainFront, X, Lock, MapPin, Navigation } from 'lucide-react';

const STATION_NAME_EN: Record<string, string> = {
  'Doca do S.S. Aqua / Seagallop': 'S.S. Aqua Dock / Seagallop',
  'Terminal S.S. Aqua': 'S.S. Aqua Terminal',
  'Estaleiro S.S. Tidal': 'S.S. Tidal Shipyard',
  'Cais Leste S.S. Tidal': 'S.S. Tidal East Pier',
  'Terminal Marítimo de Canalave': 'Canalave Maritime Terminal',
  'Pier Skyarrow - Castelia City': 'Skyarrow Pier - Castelia City',
  'Aeroporto Internacional de Lumiose': 'Lumiose International Airport',
  "Aeroporto Internacional de Hau'oli": "Hau'oli International Airport",
  'Trem Magneto - Kanto/Johto': 'Magnet Train - Kanto/Johto',
  'Terminal Central Magneto': 'Magneto Central Terminal',
  'Teleferico Rota 112': 'Route 112 Cable Car',
  'Estacao Alpina do Vulcao': 'Volcano Alpine Station',
  'Doca Seagallop · Rede de Comunicacoes': 'Seagallop Dock · Communications Network',
  'Doca Seagallop · Costa Bravo': 'Seagallop Dock · Brave Coast',
  'Doca Seagallop · Ponte Bond': 'Seagallop Dock · Bond Bridge',
  'Doca Seagallop · Praia do Tesouro': 'Seagallop Dock · Treasure Beach',
  'Doca Seagallop · Meadows': 'Seagallop Dock · Meadows',
  'Doca Seagallop · Ruínas': 'Seagallop Dock · Ruins',
  'Doca Seagallop · Praia Sul': 'Seagallop Dock · South Beach',
};

function connectionsLabelEn(label: string): string {
  return label
    .replaceAll('Ilhas ', 'Islands ')
    .replaceAll('Ilha ', 'Island ')
    .replaceAll('(Teleferico)', '(Cable Car)')
    .replaceAll('(Gratuito)', '(Free)');
}

interface Props {
  mode: 'travel_boat' | 'travel_train';
  currentZoneId: string;
  badgesCount: number;
  pokedollars: number;
  ownedItemIds: string[];
  onTravel: (stop: TransportStop) => void;
  onClose: () => void;
}

const REGION_TABS: { id: 'all' | RegionId; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'kanto', label: 'Kanto' },
  { id: 'johto', label: 'Johto' },
  { id: 'hoenn', label: 'Hoenn' },
  { id: 'sinnoh', label: 'Sinnoh' },
  { id: 'unova', label: 'Unova' },
  { id: 'kalos', label: 'Kalos' },
  { id: 'alola', label: 'Alola' },
];

export const TravelModal: React.FC<Props> = ({
  mode,
  currentZoneId,
  badgesCount,
  pokedollars,
  ownedItemIds,
  onTravel,
  onClose,
}) => {
  const [regionFilter, setRegionFilter] = useState<'all' | RegionId>('all');
  const uiLang = useUiLanguage();
  const isBoat = mode === 'travel_boat';
  const routes = isBoat ? BOAT_ROUTES : TRAIN_ROUTES;

  const filtered = useMemo(
    () => (regionFilter === 'all' ? routes : routes.filter((r) => r.region === regionFilter)),
    [routes, regionFilter]
  );

  return (
    <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 rounded-xl border ${
                isBoat
                  ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                  : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
              }`}
            >
              {isBoat ? <Ship className="w-6 h-6" /> : <TrainFront className="w-6 h-6" />}
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-white">
                {isBoat
                  ? (uiLang === 'en' ? 'Pokémon Maritime Network & Cruises' : 'Rede Marítima & Cruzeiros Pokémon')
                  : (uiLang === 'en' ? 'Magnet Train Railway, Subway & Cable Cars' : 'Ferrovia Magnet Train, Metrô & Teleféricos')}
              </h2>
              <p className="text-xs text-slate-400">
                {isBoat
                  ? (uiLang === 'en' ? 'Board the S.S. Anne, S.S. Aqua, S.S. Tidal and intercontinental ferries between ports.' : 'Embarque no S.S. Anne, S.S. Aqua, S.S. Tidal e balsas intercontinentais entre portos.')
                  : (uiLang === 'en' ? 'Travel on the Magnet Train (Kanto ↔ Johto), Hoenn Cable Car, Unova Subway and Kalos TGV.' : 'Viaje pelo Trem Magneto (Kanto ↔ Johto), Teleférico de Hoenn, Metrô Unova e TGV de Kalos.')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:flex items-center gap-2 text-xs font-mono">
              <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-200">
                🏅 {badgesCount} {uiLang === 'en' ? 'Badges' : 'Insígnias'}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-300 font-bold">
                ${pokedollars.toLocaleString('pt-BR')}
              </span>
            </div>
            <button
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Region Filter Tabs */}
        <div className="px-4 py-2.5 bg-slate-950/60 border-b border-slate-800 flex flex-wrap gap-1.5">
          {REGION_TABS.filter(
            (t) => t.id === 'all' || routes.some((r) => r.region === t.id)
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                sound.playClick();
                setRegionFilter(tab.id);
              }}
              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                regionFilter === tab.id
                  ? isBoat
                    ? 'bg-sky-600 text-white'
                    : 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {tab.id === 'all' ? (uiLang === 'en' ? 'All' : 'Todas') : tab.label}
            </button>
          ))}
        </div>

        {/* Route Cards */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((stop) => {
            const isHere = stop.zoneId === currentZoneId;
            const badgeLocked = badgesCount < stop.requiredBadges;
            const itemLocked = !!stop.requiresItemId && !ownedItemIds.includes(stop.requiresItemId as string);
            const cantAfford = pokedollars < stop.ticketPrice;
            const disabled = isHere || badgeLocked || itemLocked || cantAfford;

            return (
              <div
                key={stop.zoneId}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
                  isHere
                    ? 'bg-emerald-950/35 border-emerald-500/60'
                    : badgeLocked || itemLocked
                    ? 'bg-slate-950/40 border-slate-800/70 opacity-70'
                    : 'bg-slate-950/80 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {uiLang === 'en' && stop.regionLabel === 'Ilhas Sevii' ? 'Sevii Islands' : stop.regionLabel}
                      </span>
                      <h3 className="font-display font-bold text-base text-white mt-1.5">
                        {uiLang === 'en' && stop.titleEn ? stop.titleEn : stop.title}
                      </h3>
                      <p className="text-[11px] font-semibold text-sky-300">{uiLang === 'en' ? STATION_NAME_EN[stop.stationName] ?? stop.stationName : stop.stationName}</p>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`text-xs font-mono font-bold px-2.5 py-1 rounded-lg border ${
                          stop.ticketPrice === 0
                            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                            : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                        }`}
                      >
                        {stop.ticketPrice === 0 ? (uiLang === 'en' ? 'Free' : 'Gratuito') : `$${stop.ticketPrice}`}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">{uiLang === 'en' && stop.descriptionEn ? stop.descriptionEn : stop.description}</p>
                  <p className="text-[11px] text-slate-400 mt-2">
                    <span className="font-bold text-slate-300">{uiLang === 'en' ? 'Connections:' : 'Conexões:'}</span> {uiLang === 'en' ? connectionsLabelEn(stop.connectionsLabel) : stop.connectionsLabel}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                  <span className="text-[11px] text-slate-400">
                    {itemLocked ? (
                      <span className="text-rose-300 font-semibold flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Requires' : 'Requer'}{' '}
                        {stop.requiresItemId === 'tri_pass'
                          ? 'Tri-Pass'
                          : stop.requiresItemId === 'rainbow_pass'
                            ? 'Rainbow Pass'
                            : stop.requiresItemId}
                      </span>
                    ) : badgeLocked ? (
                      <span className="text-rose-300 font-semibold flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Requires' : 'Requer'} {stop.requiredBadges} {uiLang === 'en' ? 'Badges' : 'Insígnias'}
                      </span>
                    ) : (
                      <span className="text-emerald-300">{uiLang === 'en' ? 'Route unlocked' : 'Rota liberada'}</span>
                    )}
                  </span>

                  <button
                    onClick={() => onTravel(stop)}
                    disabled={disabled}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed ${
                      isHere
                        ? 'bg-emerald-600/25 text-emerald-300 border border-emerald-500/40'
                        : disabled
                        ? 'bg-slate-800 text-slate-500'
                        : isBoat
                        ? 'bg-sky-600 hover:bg-sky-500 text-white'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    }`}
                  >
                    {isHere ? (
                      <>
                        <MapPin className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'You are here' : 'Você está aqui'}
                      </>
                    ) : badgeLocked || itemLocked ? (
                      <>
                        <Lock className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Locked' : 'Bloqueado'}
                      </>
                    ) : cantAfford ? (
                      uiLang === 'en' ? 'Insufficient funds' : 'Saldo insuficiente'
                    ) : (
                      <>
                        <Navigation className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Board' : 'Embarcar'}
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
