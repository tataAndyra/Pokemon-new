import React, { useMemo, useState } from 'react';
import { PokemonInstance } from '../types/game';
import { FACTORY_TEAM_PRESETS, createFactoryTeam } from '../data/factoryTeams';
import { sound } from '../utils/audio';
import { useUiLanguage } from '../utils/i18n';
import { ShieldCheck, X, Check } from 'lucide-react';

interface Props {
  onSelectTeam: (team: PokemonInstance[]) => void;
  onClose: () => void;
}

type CategoryFilter = 'all' | 'weather' | 'terrain' | 'tiers';

const FILTER_TABS: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'weather', label: 'Clima (Sand / Rain / Sun)' },
  { id: 'terrain', label: 'Tapus & Terrains' },
  { id: 'tiers', label: 'Tiers & Showcase' },
];

const ARCHETYPE_EN: Record<string, string> = {
  'Clima · Areia': 'Weather · Sand',
  'Clima · Chuva': 'Weather · Rain',
  'Clima · Sol Intenso': 'Weather · Harsh Sun',
  'Terrain · Elétrico': 'Terrain · Electric',
  'Terrain · Psíquico': 'Terrain · Psychic',
  'Terrain · Gramado': 'Terrain · Grassy',
  'Terrain · Nebuloso': 'Terrain · Misty',
  'Terrain · Todos os 4 Tapus': 'Terrain · All 4 Tapus',
  'Variado · Animações & Z-Moves': 'Varied · Animations & Z-Moves',
};

export const FactoryTeamsModal: React.FC<Props> = ({ onSelectTeam, onClose }) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);
  const uiLang = useUiLanguage();
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>('all');

  const filteredPresets = useMemo(() => {
    if (activeFilter === 'all') return FACTORY_TEAM_PRESETS;
    if (activeFilter === 'weather') return FACTORY_TEAM_PRESETS.filter((p) => p.category === 'weather');
    if (activeFilter === 'terrain') return FACTORY_TEAM_PRESETS.filter((p) => p.category === 'terrain');
    return FACTORY_TEAM_PRESETS.filter((p) => !p.category || p.category === 'tiers' || p.category === 'showcase');
  }, [activeFilter]);

  const handleSelect = (presetId: string) => {
    sound.playCatchSuccess();
    setSelectedPresetId(presetId);
    const team = createFactoryTeam(presetId);
    onSelectTeam(team);
    window.setTimeout(() => {
      onClose();
    }, 900);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-600/20 border border-amber-500/40 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-amber-400" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-base text-white truncate">
                {uiLang === 'en' ? 'Competitive Factory Teams (PvP Only)' : 'Times de Fábrica Competitivos (Somente PvP)'}
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                {uiLang === 'en' ? 'Sandstorm, Rain, Sun, 4 Tapus & Terrains, move showcase and official tiers' : 'Sandstorm, Rain, Sun, 4 Tapus & Terrains, Showcase de golpes e tiers oficiais'}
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

        <div className="px-5 pt-3 pb-2 border-b border-slate-800/80 flex items-center gap-1.5 overflow-x-auto shrink-0 bg-slate-950/40">
          {FILTER_TABS.map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  sound.playClick();
                  setActiveFilter(tab.id);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'bg-slate-800/70 hover:bg-slate-800 text-slate-300'
                }`}
              >
                {uiLang === 'en' ? (tab.id === 'all' ? 'All' : tab.id === 'weather' ? 'Weather (Sand / Rain / Sun)' : tab.label) : tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-5 flex flex-col gap-3 overflow-y-auto">
          {filteredPresets.map((preset) => {
            const team = createFactoryTeam(preset.id);
            const isSelected = selectedPresetId === preset.id;
            return (
              <div
                key={preset.id}
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${
                  isSelected
                    ? 'bg-emerald-950/40 border-emerald-500'
                    : 'bg-slate-950/80 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="flex flex-col gap-1.5 min-w-0">
                  <div className="flex items-center gap-2 text-xs text-amber-300/90 font-medium">
                    <span className="font-mono font-bold text-amber-300">{preset.tier}</span>
                    {preset.archetype && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="text-slate-300">{uiLang === 'en' ? ARCHETYPE_EN[preset.archetype] ?? preset.archetype : preset.archetype}</span>
                      </>
                    )}
                  </div>
                  <h4 className="font-display font-bold text-sm text-white">{uiLang === 'en' && preset.nameEn ? preset.nameEn : preset.name}</h4>
                  <p className="text-xs text-slate-400">{uiLang === 'en' && preset.descriptionEn ? preset.descriptionEn : preset.description}</p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    {team.map((p) => (
                      <div
                        key={p.uid}
                        className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 flex items-center gap-1.5"
                        title={`${p.name} (${p.ability}) @ ${p.heldItem || (uiLang === 'en' ? 'No item' : 'Sem item')} · ${p.moves.map((m) => m.name).join(', ')}`}
                      >
                        <img
                          src={p.sprite}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          className="w-6 h-6 object-contain"
                        />
                        <span className="text-[11px] text-slate-200 whitespace-nowrap">
                          {p.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => handleSelect(preset.id)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer flex items-center justify-center gap-2 shrink-0 ${
                    isSelected
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600'
                  }`}
                >
                  {isSelected ? (
                    <>
                      <Check className="w-4 h-4" /> {uiLang === 'en' ? 'Selected' : 'Selecionado'}
                    </>
                  ) : (
                    uiLang === 'en' ? 'Load Team' : 'Carregar Time'
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
