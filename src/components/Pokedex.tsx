import React, { useMemo, useState } from 'react';
import { PokemonRarity, PokemonSpecies, RegionId, SpriteMode } from '../types/game';
import { POKEMON_SPECIES, REGION_LABELS } from '../data/pokemonData';
import { TYPE_COLORS } from '../data/typeChart';
import { getAbilityDescription } from '../data/abilities';
import { WORLD_ZONES } from '../data/worldMaps';
import { POKEMON_RARITY_META, pokemonRarityLabel } from '../utils/rarity';
import { getSpeciesLearnset } from '../utils/learnsets';
import { getPokemonFallbackUrl, getPokemonSpriteUrl } from '../utils/sprites';
import { sound } from '../utils/audio';
import { useUiLanguage } from '../utils/i18n';
import { BookOpen, Search, Sparkles, X, ArrowRight, MapPin, Shield, Zap } from 'lucide-react';

interface Props {
  caughtSpeciesIds: number[];
  spriteMode: SpriteMode;
  onClose: () => void;
}

const STAT_META: { key: keyof PokemonSpecies['baseStats']; label: string; color: string }[] = [
  { key: 'hp', label: 'HP', color: 'bg-emerald-500' },
  { key: 'atk', label: 'ATK', color: 'bg-rose-500' },
  { key: 'def', label: 'DEF', color: 'bg-amber-500' },
  { key: 'spa', label: 'SPA', color: 'bg-sky-500' },
  { key: 'spd', label: 'SPD', color: 'bg-indigo-500' },
  { key: 'spe', label: 'SPE', color: 'bg-fuchsia-500' },
];

export const Pokedex: React.FC<Props> = ({
  caughtSpeciesIds,
  spriteMode,
  onClose,
}) => {
  const uiLang = useUiLanguage();
  const [regionFilter, setRegionFilter] = useState<'all' | RegionId>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | PokemonRarity>('all');
  const [onlyCaught, setOnlyCaught] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showShiny, setShowShiny] = useState(false);
  const [selectedId, setSelectedId] = useState<number>(POKEMON_SPECIES[0]?.id || 1);

  const sortedSpecies = useMemo(
    () => [...POKEMON_SPECIES].sort((a, b) => a.id - b.id),
    []
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedSpecies.filter((s) => {
      if (regionFilter !== 'all' && s.region !== regionFilter) return false;
      if (rarityFilter !== 'all' && s.rarity !== rarityFilter) return false;
      if (onlyCaught && !caughtSpeciesIds.includes(s.id)) return false;
      if (q) {
        const idStr = String(s.id).padStart(3, '0');
        const matchesName = s.name.toLowerCase().includes(q);
        const matchesId = idStr.includes(q) || String(s.id) === q;
        const matchesType = s.types.some((t) => t?.toLowerCase().includes(q));
        const matchesAbility =
          s.ability.toLowerCase().includes(q) ||
          s.hiddenAbility.toLowerCase().includes(q);
        if (!matchesName && !matchesId && !matchesType && !matchesAbility) return false;
      }
      return true;
    });
  }, [sortedSpecies, regionFilter, rarityFilter, onlyCaught, caughtSpeciesIds, searchQuery]);

  const selected = useMemo(
    () => sortedSpecies.find((s) => s.id === selectedId) || filtered[0] || sortedSpecies[0],
    [sortedSpecies, selectedId, filtered]
  );

  const evoChain = useMemo(() => {
    if (!selected) return [] as { species: PokemonSpecies; evolveLevel?: number }[];
    // Walk backwards to find base stage
    let root = selected;
    let safety = 0;
    while (safety < 5) {
      const prev = sortedSpecies.find((s) => s.evolvesTo?.speciesId === root.id);
      if (!prev) break;
      root = prev;
      safety++;
    }
    const chain: { species: PokemonSpecies; evolveLevel?: number }[] = [];
    let curr: PokemonSpecies | undefined = root;
    let guard = 0;
    while (curr && guard < 5) {
      chain.push({ species: curr, evolveLevel: curr.evolvesTo?.level });
      curr = curr.evolvesTo
        ? sortedSpecies.find((s) => s.id === curr!.evolvesTo!.speciesId)
        : undefined;
      guard++;
    }
    return chain;
  }, [selected, sortedSpecies]);

  const habitats = useMemo(() => {
    if (!selected) return [];
    const results: { zoneName: string; region: string; terrains: string[] }[] = [];
    for (const z of Object.values(WORLD_ZONES)) {
      const matches = z.wildPool.filter((w) => w.speciesId === selected.id);
      if (matches.length > 0) {
        const terrains = Array.from(
          new Set(
            matches.map((m) =>
              m.terrain === 'water' ? (uiLang === 'en' ? 'Water' : 'Água') : m.terrain === 'horde' ? (uiLang === 'en' ? 'Horde' : 'Horda') : (uiLang === 'en' ? 'Grass' : 'Grama')
            )
          )
        );
        results.push({ zoneName: z.name, region: z.region.toUpperCase(), terrains });
      }
    }
    return results;
  }, [selected]);

  const bst = selected
    ? selected.baseStats.hp +
      selected.baseStats.atk +
      selected.baseStats.def +
      selected.baseStats.spa +
      selected.baseStats.spd +
      selected.baseStats.spe
    : 0;

  return (
    <div className="fixed inset-0 bg-slate-950/90 z-40 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-7xl w-full h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-800 flex-wrap gap-3 shrink-0 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-rose-400" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base sm:text-lg text-white">
                {uiLang === 'en' ? 'Complete National Pokédex (Gen 1–7)' : 'Pokédex Nacional Completa (Gen 1–7)'}
              </h2>
              <p className="text-xs text-slate-400">
                {uiLang === 'en' ? 'Caught:' : 'Capturados:'} <span className="text-emerald-400 font-bold">{caughtSpeciesIds.length}</span> /{' '}
                {uiLang === 'en' ? `${POKEMON_SPECIES.length} species · Abilities, Stats, Evolutions & Sprites` : `${POKEMON_SPECIES.length} espécies · Habilidades, Stats, Evoluções & Sprites`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowShiny((v) => !v);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 cursor-pointer transition ${
                showShiny
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <span className="inline-flex items-center justify-center px-1 py-0.2 text-[10px] font-black text-amber-300 bg-amber-500/20 border border-amber-400/40 rounded">S</span> Shiny
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              aria-label={uiLang === 'en' ? 'Close Pokédex' : 'Fechar Pokédex'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-slate-800 bg-slate-900/90 flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={uiLang === 'en' ? 'Search name, #ID, type or ability...' : 'Buscar nome, #ID, tipo ou habilidade...'}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-rose-400"
            />
          </div>

          <div className="flex items-center gap-1 flex-wrap">
            <button
              type="button"
              onClick={() => setRegionFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                regionFilter === 'all' ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {uiLang === 'en' ? 'All' : 'Todas'}
            </button>
            {(Object.keys(REGION_LABELS) as RegionId[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRegionFilter(r)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize cursor-pointer ${
                  regionFilter === r ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <select
            value={rarityFilter}
            onChange={(e) => setRarityFilter(e.target.value as 'all' | PokemonRarity)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-[11px] text-slate-200 focus:outline-none"
          >
            <option value="all">{uiLang === 'en' ? 'All Rarities' : 'Todas Raridades'}</option>
            {(Object.keys(POKEMON_RARITY_META) as PokemonRarity[]).map((rk) => (
              <option key={rk} value={rk}>
                {POKEMON_RARITY_META[rk].label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnlyCaught((v) => !v)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
              onlyCaught
                ? 'bg-emerald-600/25 border-emerald-500 text-emerald-300'
                : 'bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            {onlyCaught ? (uiLang === 'en' ? '✓ Caught Only' : '✓ Somente Capturados') : (uiLang === 'en' ? 'Caught Only' : 'Somente Capturados')}
          </button>
        </div>

        {/* Main Master-Detail Grid */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left Species Catalog */}
          <div className="lg:col-span-7 xl:col-span-8 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 content-start">
            {filtered.length === 0 ? (
              <div className="col-span-full text-center py-12 text-slate-400 text-sm">
                {uiLang === 'en' ? 'No species found with these filters.' : 'Nenhuma espécie encontrada com esses filtros.'}
              </div>
            ) : (
              filtered.map((sp) => {
                const caught = caughtSpeciesIds.includes(sp.id);
                const rarityMeta = POKEMON_RARITY_META[sp.rarity];
                const isSelected = selected?.id === sp.id;
                const spUrl = getPokemonSpriteUrl(sp.id, {
                  mode: spriteMode,
                  shiny: showShiny,
                  side: 'front',
                });
                const fbUrl = getPokemonFallbackUrl(sp.id, showShiny);

                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setSelectedId(sp.id);
                    }}
                    className={`text-left rounded-xl border p-3 flex flex-col gap-2 transition cursor-pointer ${
                      isSelected
                        ? 'bg-slate-800/90 border-rose-400 ring-1 ring-rose-400/50 shadow-lg'
                        : caught
                        ? 'bg-slate-950/90 border-emerald-500/40 hover:border-emerald-400/70'
                        : 'bg-slate-950/55 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                      <span>#{String(sp.id).padStart(3, '0')} · {sp.region.toUpperCase()}</span>
                      <span className={caught ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                        {caught ? (uiLang === 'en' ? '✓ Caught' : '✓ Capturado') : pokemonRarityLabel(sp.rarity, uiLang === 'en')}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 rounded-lg bg-slate-900/80 border border-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                        <img
                          src={spUrl}
                          alt={sp.name}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            if (e.currentTarget.src !== fbUrl) e.currentTarget.src = fbUrl;
                          }}
                          className="w-12 h-12 object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-display font-bold text-sm text-white truncate">{sp.name}</div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {sp.types.map((t) => (
                            <span
                              key={t}
                              className="text-[10px] font-bold px-1.5 py-0.5 rounded text-white"
                              style={{ backgroundColor: TYPE_COLORS[t!] }}
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="text-[10px] text-slate-400 border-t border-slate-800/80 pt-1.5 flex items-center justify-between gap-1">
                      <span className="truncate">{uiLang === 'en' ? 'Ability:' : 'Hab:'} {sp.ability}</span>
                      <span className={`font-semibold shrink-0 ${rarityMeta.textColor}`}>{pokemonRarityLabel(sp.rarity, uiLang === 'en')}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Right Detailed Inspector */}
          {selected && (
            <div className="lg:col-span-5 xl:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-800 bg-slate-950/75 overflow-y-auto p-4 sm:p-5 flex flex-col gap-4">
              {/* Top Portrait & Metadata */}
              <div className="rounded-xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border border-slate-800 p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-slate-400">
                    #{String(selected.id).padStart(3, '0')} · {REGION_LABELS[selected.region]}
                  </span>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded border border-white/10 ${POKEMON_RARITY_META[selected.rarity].textColor} bg-slate-950/70`}>
                    {POKEMON_RARITY_META[selected.rarity].label}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-24 h-24 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0 relative overflow-hidden">
                    <img
                      src={getPokemonSpriteUrl(selected.id, {
                        mode: spriteMode,
                        shiny: showShiny,
                        side: 'front',
                      })}
                      alt={selected.name}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const fb = getPokemonFallbackUrl(selected.id, showShiny);
                        if (e.currentTarget.src !== fb) e.currentTarget.src = fb;
                      }}
                      className="w-20 h-20 object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display font-black text-xl text-white flex items-center gap-1.5">
                      {showShiny && <span className="inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-black text-amber-300 bg-amber-500/20 border border-amber-400/40 rounded">S</span>}
                      {selected.name}
                    </h3>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {selected.types.map((t) => (
                        <span
                          key={t}
                          className="text-[11px] font-bold px-2 py-0.5 rounded text-white"
                          style={{ backgroundColor: TYPE_COLORS[t!] }}
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                        Catch Rate: {selected.catchRate}
                      </span>
                      {selected.megaAvailable && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 font-bold">
                          MEGA
                        </span>
                      )}
                      {selected.zMoveAvailable && (
                        <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 font-bold">
                          Z-MOVE
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Abilities with Explanations */}
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3.5 flex flex-col gap-2.5">
                <h4 className="text-xs font-display font-bold text-slate-200 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-emerald-400" /> {uiLang === 'en' ? 'Species Abilities' : 'Habilidades da Espécie'}
                </h4>
                <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{selected.ability}</span>
                    <span className="text-[10px] font-mono text-emerald-400">{uiLang === 'en' ? 'Standard Ability' : 'Habilidade Padrão'}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                    {getAbilityDescription(selected.ability)}
                  </p>
                </div>
                <div className="bg-slate-950/80 border border-amber-500/30 rounded-lg p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-300">{selected.hiddenAbility}</span>
                    <span className="text-[10px] font-mono text-amber-400">Hidden Ability (HA)</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                    {getAbilityDescription(selected.hiddenAbility)}
                  </p>
                </div>
              </div>

              {/* Base Stats + BST */}
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-display font-bold text-slate-200">{uiLang === 'en' ? `Base Stats (BST: ${bst})` : `Status Base (BST: ${bst})`}</h4>
                  <span className="text-[10px] font-mono text-slate-400">
                    EV Yield:{' '}
                    {Object.entries(selected.evYield)
                      .map(([k, v]) => `+${v} ${k.toUpperCase()}`)
                      .join(', ') || '+1 HP'}
                  </span>
                </div>
                <div className="flex flex-col gap-1.5">
                  {STAT_META.map((st) => {
                    const val = selected.baseStats[st.key];
                    const pct = Math.min(100, Math.round((val / 180) * 100));
                    return (
                      <div key={st.key} className="grid grid-cols-12 items-center gap-2 text-[11px] font-mono">
                        <span className="col-span-2 text-slate-400 font-bold">{st.label}</span>
                        <span className="col-span-2 text-right text-white font-bold tabular-nums">{val}</span>
                        <div className="col-span-8 h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                          <div className={`h-full rounded-full ${st.color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Evolution Chain */}
              {evoChain.length > 1 && (
                <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3.5 flex flex-col gap-2">
                  <h4 className="text-xs font-display font-bold text-slate-200">{uiLang === 'en' ? 'Evolution Chain' : 'Cadeia Evolutiva'}</h4>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {evoChain.map((step, idx) => (
                      <React.Fragment key={step.species.id}>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setSelectedId(step.species.id);
                          }}
                          className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-xs cursor-pointer transition ${
                            step.species.id === selected.id
                              ? 'bg-rose-500/20 border-rose-400 text-white font-bold'
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <img
                            src={getPokemonFallbackUrl(step.species.id, showShiny)}
                            alt={step.species.name}
                            referrerPolicy="no-referrer"
                            className="w-6 h-6 object-contain"
                          />
                          <span>{step.species.name}</span>
                        </button>
                        {idx < evoChain.length - 1 && (
                          <div className="flex flex-col items-center text-[9px] font-mono text-emerald-400">
                            <ArrowRight className="w-3 h-3" />
                            <span>{uiLang === 'en' ? 'Lv.' : 'Nv.'}{step.evolveLevel}</span>
                          </div>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )}

              {/* Level-Up Learnset */}
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3.5 flex flex-col gap-2">
                <h4 className="text-xs font-display font-bold text-slate-200 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-400" /> {uiLang === 'en' ? 'Moves by Level (Learnset)' : 'Golpes por Nível (Learnset)'}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {getSpeciesLearnset(selected).map((entry) => {
                    const mv = entry.move;
                    return (
                      <div
                        key={`${entry.level}-${mv.id}`}
                        className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 flex flex-col gap-0.5"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-bold text-white truncate">
                            <span className="text-amber-400 font-mono mr-1">{uiLang === 'en' ? 'Lv.' : 'Nv.'}{entry.level}</span>
                            {mv.name}
                          </span>
                          <span
                            className="text-[9px] font-bold px-1.5 py-0.2 rounded text-white shrink-0"
                            style={{ backgroundColor: TYPE_COLORS[mv.type] || '#475569' }}
                          >
                            {mv.type}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400">
                          {mv.category === 'status' ? 'Status' : `PWR ${mv.power}`} · ACC {mv.accuracy}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Habitats */}
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3.5 flex flex-col gap-2">
                <h4 className="text-xs font-display font-bold text-slate-200 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-sky-400" /> {uiLang === 'en' ? 'Known Routes & Habitats' : 'Rotas & Habitats Conhecidos'}
                </h4>
                {habitats.length === 0 ? (
                  <p className="text-[11px] text-slate-400">
                    {uiLang === 'en' ? 'Obtained via Evolution, Seasonal Raids, Celadon Game Corner or Starter Choice.' : 'Obtido via Evolução, Raids Sazonais, Cassino de Celadon ou Escolha Inicial.'}
                  </p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {habitats.map((h) => (
                      <div
                        key={h.zoneName}
                        className="text-[11px] bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2"
                      >
                        <span className="text-slate-200 truncate">
                          <span className="text-slate-500 font-mono mr-1">[{h.region}]</span>
                          {h.zoneName}
                        </span>
                        <span className="text-[10px] font-mono text-emerald-300 shrink-0">
                          {h.terrains.join(' · ')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
