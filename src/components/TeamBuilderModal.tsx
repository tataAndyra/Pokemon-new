import React, { useMemo, useState } from 'react';
import { X, Check, Search, Trash2, Copy, Hammer } from 'lucide-react';
import type { PokemonInstance, StatBlock } from '../types/game';
import { POKEMON_SPECIES, INITIAL_ITEMS, getSpeciesLegalMoveIds } from '../data/pokemonData';
import { ALL_MOVES } from '../data/moves';
import { ALTERNATE_FORM_META, calculateStats, isMegaStoneItem, isZCrystalItem, NATURES } from '../data/typeChart';
import { isKnownHeldItem } from '../utils/battleCalc';
import { parsePokepasteDetailed, exportTeamToPokepaste } from '../utils/pokepaste';
import { getPokemonSpriteUrl } from '../utils/sprites';
import { sound } from '../utils/audio';
import { useUiLanguage } from '../utils/i18n';

interface Props {
  currentTeam: PokemonInstance[];
  onImportTeam: (team: PokemonInstance[]) => void;
  onClose: () => void;
  onOpenPokepaste?: () => void;
}

interface EditorMon {
  speciesName: string;
  ability: string;
  item: string;
  nature: string;
  evs: StatBlock;
  ivs: StatBlock;
  moves: string[];
  shiny: boolean;
  happiness: number;
}

const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;
const SPECIES_OPTIONS: string[] = Array.from(
  new Set([
    ...POKEMON_SPECIES.map((s) => s.name),
    ...Object.values(ALTERNATE_FORM_META).map((f) => f.name),
  ])
).sort((a, b) => a.localeCompare(b));

const ITEM_OPTIONS: string[] = Array.from(
  new Set(
    INITIAL_ITEMS.filter((i) => isKnownHeldItem(i.name) || isMegaStoneItem(i.name) || isZCrystalItem(i.name)).map((i) => i.name)
  )
).sort((a, b) => a.localeCompare(b));

function resolveSpeciesAndForm(name: string): { speciesId: number; formId?: number } | undefined {
  const meta = Object.values(ALTERNATE_FORM_META).find((f) => f.name.toLowerCase() === name.trim().toLowerCase());
  if (meta) return { speciesId: meta.baseSpeciesId, formId: meta.formId };
  const sp = POKEMON_SPECIES.find((s) => s.name.toLowerCase() === name.trim().toLowerCase());
  return sp ? { speciesId: sp.id } : undefined;
}

function abilityOptionsFor(speciesName: string): string[] {
  const resolved = resolveSpeciesAndForm(speciesName);
  if (!resolved) return [];
  const sp = POKEMON_SPECIES.find((s) => s.id === resolved.speciesId);
  const meta = resolved.formId ? ALTERNATE_FORM_META[resolved.formId] : undefined;
  const opts = [sp?.ability, sp?.hiddenAbility, meta?.ability, meta?.hiddenAbility].filter(Boolean) as string[];
  return Array.from(new Set(opts));
}

function emptyMon(): EditorMon {
  return {
    speciesName: '',
    ability: '',
    item: '',
    nature: 'Hardy',
    evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
    moves: ['', '', '', ''],
    shiny: false,
    happiness: 255,
  };
}

function monFromInstance(m: PokemonInstance): EditorMon {
  const sp = POKEMON_SPECIES.find((s) => s.id === m.speciesId);
  const formName = m.formId ? ALTERNATE_FORM_META[m.formId]?.name : undefined;
  return {
    speciesName: formName || sp?.name || m.name,
    ability: m.ability || '',
    item: m.heldItem || '',
    nature: m.nature || 'Hardy',
    evs: { ...m.evs },
    ivs: { ...m.ivs },
    moves: [m.moves[0]?.name || '', m.moves[1]?.name || '', m.moves[2]?.name || '', m.moves[3]?.name || ''],
    shiny: Boolean(m.shiny),
    happiness: typeof m.friendship === 'number' ? Math.max(0, Math.min(255, m.friendship)) : 255,
  };
}

export const TeamBuilderModal: React.FC<Props> = ({ currentTeam, onImportTeam, onClose, onOpenPokepaste }) => {
  const uiLang = useUiLanguage();
  const STAT_LABELS: Record<(typeof STAT_KEYS)[number], string> = {
    hp: 'HP', atk: uiLang === 'en' ? 'Attack' : 'Ataque', def: uiLang === 'en' ? 'Defense' : 'Defesa', spa: 'Sp. Atk', spd: 'Sp. Def', spe: uiLang === 'en' ? 'Speed' : 'Velocidade',
  };
  const [slots, setSlots] = useState<EditorMon[]>(() => {
    const init = currentTeam.slice(0, 6).map(monFromInstance);
    while (init.length < 6) init.push(emptyMon());
    return init;
  });
  const [activeSlot, setActiveSlot] = useState(0);
  const [speciesQuery, setSpeciesQuery] = useState('');
  const [moveQuery, setMoveQuery] = useState('');
  const [editingMoveSlot, setEditingMoveSlot] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState<number | null>(null);

  const mon = slots[activeSlot];
  const resolved = resolveSpeciesAndForm(mon.speciesName);
  const speciesObj = resolved ? POKEMON_SPECIES.find((s) => s.id === resolved.speciesId) : undefined;
  const abilityOpts = useMemo(() => abilityOptionsFor(mon.speciesName), [mon.speciesName]);
  const evTotal = STAT_KEYS.reduce((a, k) => a + (mon.evs[k] || 0), 0);
  const liveStats = useMemo(() => {
    if (!speciesObj) return null;
    try {
      return calculateStats(speciesObj, 100, mon.ivs, mon.evs, mon.nature || 'Hardy', undefined, resolved?.formId);
    } catch {
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speciesObj, resolved?.formId, mon.ivs, mon.evs, mon.nature]);

  const speciesResults = useMemo(() => {
    const q = speciesQuery.trim().toLowerCase();
    if (!q) return [];
    return SPECIES_OPTIONS.filter((n) => n.toLowerCase().includes(q)).slice(0, 30);
  }, [speciesQuery]);

  const legalMoveIds = useMemo(() => (speciesObj ? getSpeciesLegalMoveIds(speciesObj) : new Set<string>()), [speciesObj]);

  const moveResults = useMemo(() => {
    const q = moveQuery.trim().toLowerCase();
    if (!q) return [];
    return Object.values(ALL_MOVES)
      .filter((m) => m.name.toLowerCase().includes(q) || m.id.includes(q.replace(/[^a-z0-9]/g, '')))
      .sort((a, b) => {
        const aLegal = legalMoveIds.has(a.id) ? 0 : 1;
        const bLegal = legalMoveIds.has(b.id) ? 0 : 1;
        return aLegal - bLegal || a.name.localeCompare(b.name);
      })
      .slice(0, 40);
  }, [moveQuery, legalMoveIds]);

  const updateSlot = (patch: Partial<EditorMon>) => {
    setSlots((prev) => prev.map((s, i) => (i === activeSlot ? { ...s, ...patch } : s)));
    setError(null);
  };

  const setEv = (key: (typeof STAT_KEYS)[number], rawValue: number) => {
    const clamped = Math.max(0, Math.min(252, Math.floor(rawValue || 0)));
    const evs = { ...mon.evs };
    const others = STAT_KEYS.reduce((a, k) => a + (k === key ? 0 : evs[k] || 0), 0);
    evs[key] = Math.min(clamped, Math.max(0, 510 - others));
    updateSlot({ evs });
  };

  const pickSpecies = (name: string) => {
    sound.playClick();
    const opts = abilityOptionsFor(name);
    updateSlot({ speciesName: name, ability: opts[0] || '' });
    setSpeciesQuery('');
  };

  const pickMove = (moveSlot: number, moveName: string) => {
    if (mon.moves.some((m, i) => i !== moveSlot && m === moveName)) {
      setError(uiLang === 'en' ? `"${moveName}" is already on this Pokémon — duplicate move removed by the server.` : `"${moveName}" já está neste Pokémon — golpe duplicado removido pelo servidor.`);
      return;
    }
    sound.playClick();
    const moves = [...mon.moves];
    moves[moveSlot] = moveName;
    updateSlot({ moves });
    setEditingMoveSlot(null);
    setMoveQuery('');
  };

  const buildPaste = (): string =>
    slots
      .filter((s) => s.speciesName.trim())
      .map((s) => {
        const lines: string[] = [];
        lines.push(s.item ? `${s.speciesName} @ ${s.item}` : s.speciesName);
        if (s.ability) lines.push(`Ability: ${s.ability}`);
        lines.push('Level: 100');
        if (s.shiny) lines.push('Shiny: Yes');
        if (s.happiness !== 255) lines.push(`Happiness: ${s.happiness}`);
        const ivParts = STAT_KEYS.filter((k) => s.ivs[k] !== 31).map((k) => `${s.ivs[k]} ${k === 'hp' ? 'HP' : k === 'atk' ? 'Atk' : k === 'def' ? 'Def' : k === 'spa' ? 'SpA' : k === 'spd' ? 'SpD' : 'Spe'}`);
        if (ivParts.length > 0) lines.push(`IVs: ${ivParts.join(' / ')}`);
        const evParts = STAT_KEYS.filter((k) => s.evs[k] > 0).map((k) => `${s.evs[k]} ${k === 'hp' ? 'HP' : k === 'atk' ? 'Atk' : k === 'def' ? 'Def' : k === 'spa' ? 'SpA' : k === 'spd' ? 'SpD' : 'Spe'}`);
        if (evParts.length > 0) lines.push(`EVs: ${evParts.join(' / ')}`);
        lines.push(`${s.nature || 'Hardy'} Nature`);
        s.moves.filter(Boolean).forEach((mv) => lines.push(`- ${mv}`));
        return lines.join('\n');
      })
      .join('\n\n');

  const handleSave = () => {
    const filled = slots.filter((s) => s.speciesName.trim());
    if (filled.length === 0) {
      setError(uiLang === 'en' ? 'Choose at least one species to save the team.' : 'Escolha ao menos uma espécie para salvar o time.');
      return;
    }
    if (filled.some((s) => !s.moves.some(Boolean))) {
      setError(uiLang === 'en' ? 'Every Pokémon needs at least 1 move to save the team.' : 'Todo Pokémon precisa de pelo menos 1 golpe para salvar o time.');
      return;
    }
    try {
      const result = parsePokepasteDetailed(buildPaste());
      if (result.team.length === 0) {
        setError(uiLang === 'en' ? 'No valid Pokémon. Check species, abilities and moves.' : 'Nenhum Pokémon válido. Confira espécie, habilidades e golpes.');
        return;
      }
      if (result.warnings.length > 0 && result.team.length < filled.length) {
        setError(result.warnings[0]);
        return;
      }
      sound.playCatchSuccess();
      setSavedCount(result.team.length);
      onImportTeam(result.team);
      window.setTimeout(onClose, 1000);
    } catch {
      setError(uiLang === 'en' ? 'Error building the team. Check the fields.' : 'Erro ao montar o time. Verifique os campos.');
    }
  };

  const handleCopyPaste = () => {
    const filled = slots.filter((s) => s.speciesName.trim());
    const text = filled.length > 0 ? buildPaste() : exportTeamToPokepaste(currentTeam);
    navigator.clipboard?.writeText(text).catch(() => {});
  };

  const inputCls =
    'w-full min-h-11 rounded-xl bg-slate-800 border border-slate-600 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400';
  const labelCls = 'text-[10px] font-bold uppercase tracking-wider text-slate-400';

  return (
    <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm z-50 flex items-stretch sm:items-center justify-center sm:p-4">
      <div className="bg-slate-900 border border-slate-700 sm:rounded-2xl w-full max-w-6xl h-full sm:h-auto sm:max-h-[94vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/40 flex items-center justify-center shrink-0">
              <Hammer className="w-5 h-5 text-violet-400" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-base text-white truncate">{uiLang === 'en' ? 'PvP Team Builder' : 'Editor de Time PvP'}</h3>
              <p className="text-[11px] text-slate-400 truncate">{uiLang === 'en' ? 'Species, ability, item, nature, EVs, IVs and moves — level 100' : 'Espécie, habilidade, item, nature, EVs, IVs e golpes — nível 100'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onOpenPokepaste && (
              <button onClick={() => { sound.playClick(); onOpenPokepaste(); }} className="hidden sm:inline-flex min-h-9 px-3 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/35 border border-cyan-500/40 text-cyan-200 text-xs font-bold items-center cursor-pointer">
                Pokepaste
              </button>
            )}
            <button
              onClick={() => { sound.playClick(); onClose(); }}
              className="p-2 min-h-9 min-w-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              aria-label={uiLang === 'en' ? 'Close' : 'Fechar'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {savedCount !== null ? (
          <div className="p-6 flex-1 flex items-center justify-center">
            <div className="px-4 py-8 rounded-xl bg-emerald-950/70 border border-emerald-500/50 text-emerald-200 text-center flex flex-col items-center gap-2 max-w-md w-full">
              <Check className="w-8 h-8 text-emerald-400" />
              <div className="font-bold text-sm">{uiLang === 'en' ? 'PvP team saved! (' : 'Time PvP salvo! ('}{savedCount} Pokémon)</div>
              <div className="text-xs text-slate-300">{uiLang === 'en' ? 'Ready for ranked, casual, Master AI and tournaments.' : 'Pronto para ranqueadas, casuais, Master AI e torneios.'}</div>
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 flex flex-col md:flex-row min-h-0">
              {/* Slots */}
              <div className="shrink-0 md:w-72 md:border-r border-slate-800 flex md:flex-col gap-2 p-3 overflow-x-auto md:overflow-y-auto md:overflow-x-hidden">
                {slots.map((s, i) => {
                  const r = resolveSpeciesAndForm(s.speciesName);
                  const isActive = i === activeSlot;
                  return (
                    <button
                      key={i}
                      onClick={() => { sound.playClick(); setActiveSlot(i); setEditingMoveSlot(null); }}
                      className={`flex items-center gap-2.5 min-h-12 md:min-h-14 px-2.5 py-2 rounded-xl border text-left cursor-pointer transition shrink-0 md:shrink ${
                        isActive ? 'bg-violet-600/25 border-violet-400/60' : 'bg-slate-800/60 border-slate-700 hover:bg-slate-800'
                      }`}
                    >
                      {r && speciesObjForSlot(r.speciesId) ? (
                        <img src={getPokemonSpriteUrl(r.speciesId, { formId: r.formId, mode: '2d' })} alt="" className="w-10 h-10 object-contain shrink-0" loading="lazy" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-slate-700/70 flex items-center justify-center text-slate-400 font-black text-sm shrink-0">{i + 1}</div>
                      )}
                      <span className="min-w-0">
                        <span className="block text-xs font-bold text-white truncate max-w-[130px] md:max-w-none">{s.speciesName || (uiLang === 'en' ? `Empty Slot ${i + 1}` : `Slot ${i + 1} vazio`)}</span>
                        <span className="block text-[10px] text-slate-400 truncate max-w-[130px] md:max-w-none">
                          {s.speciesName ? [s.item || (uiLang === 'en' ? 'no item' : 'sem item'), s.nature].filter(Boolean).join(' · ') : uiLang === 'en' ? 'tap to build' : 'toque para montar'}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Editor */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 min-h-0">
                {error && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs font-bold">{error}</div>
                )}

                {/* Espécie */}
                <section className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={labelCls}>{uiLang === 'en' ? 'Species / Form' : 'Espécie / Forma'}</span>
                    {mon.speciesName && (
                      <button
                        onClick={() => { sound.playClick(); updateSlot({ speciesName: '', ability: '' }); }}
                        className="inline-flex items-center gap-1 text-[11px] text-rose-300 hover:text-rose-100 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Clear slot' : 'Limpar slot'}
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      value={speciesQuery}
                      onChange={(e) => setSpeciesQuery(e.target.value)}
                      placeholder={mon.speciesName ? (uiLang === 'en' ? `Current: ${mon.speciesName} — search another…` : `Atual: ${mon.speciesName} — buscar outra…`) : uiLang === 'en' ? 'Search Pokémon (e.g.: Hoopa-Unbound, Rotom-Wash)…' : 'Buscar Pokémon (ex.: Hoopa-Unbound, Rotom-Wash)…'}
                      className={`${inputCls} pl-9`}
                      inputMode="search"
                    />
                  </div>
                  {speciesQuery.trim() && (
                    <div className="rounded-xl border border-slate-700 bg-slate-800/80 max-h-56 overflow-y-auto">
                      {speciesResults.length === 0 && <div className="px-3 py-2.5 text-xs text-slate-400">{uiLang === 'en' ? 'No species found.' : 'Nenhuma espécie encontrada.'}</div>}
                      {speciesResults.map((name) => {
                        const r = resolveSpeciesAndForm(name);
                        return (
                          <button
                            key={name}
                            onClick={() => pickSpecies(name)}
                            className="w-full flex items-center gap-2.5 px-3 min-h-11 hover:bg-violet-600/20 text-left cursor-pointer border-b border-slate-700/50 last:border-0"
                          >
                            {r && <img src={getPokemonSpriteUrl(r.speciesId, { formId: r.formId, mode: '2d' })} alt="" className="w-8 h-8 object-contain" loading="lazy" />}
                            <span className="text-sm text-white font-semibold">{name}</span>
                            {r && <span className="text-[10px] text-slate-500 font-mono">#{r.speciesId}</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {speciesObj && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                      <span className="text-slate-200 font-bold">{mon.speciesName}</span>
                      <span>{(resolved?.formId ? ALTERNATE_FORM_META[resolved.formId]?.types || speciesObj.types : speciesObj.types).join(' / ')}</span>
                      {liveStats && (
                        <span className="font-mono">
                          HP {liveStats.maxHp} · Atk {liveStats.atk} · Def {liveStats.def} · SpA {liveStats.spa} · SpD {liveStats.spd} · Spe {liveStats.spe}
                        </span>
                      )}
                    </div>
                  )}
                </section>

                {/* Habilidade / Item / Nature / Shiny */}
                <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <span className={labelCls}>{uiLang === 'en' ? 'Ability' : 'Habilidade'}</span>
                    <select value={mon.ability} onChange={(e) => updateSlot({ ability: e.target.value })} className={inputCls} disabled={abilityOpts.length === 0}>
                      <option value="">{uiLang === 'en' ? '— automatic —' : '— automática —'}</option>
                      {abilityOpts.map((a) => (
                        <option key={a} value={a}>{a}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <span className={labelCls}>Item</span>
                    <select value={mon.item} onChange={(e) => updateSlot({ item: e.target.value })} className={inputCls}>
                      <option value="">{uiLang === 'en' ? '— no item —' : '— sem item —'}</option>
                      {ITEM_OPTIONS.map((it) => (
                        <option key={it} value={it}>{it}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <span className={labelCls}>Nature</span>
                    <select value={mon.nature} onChange={(e) => updateSlot({ nature: e.target.value })} className={inputCls}>
                      {Object.keys(NATURES).map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </div>
                </section>

                <div className="flex items-center gap-4 flex-wrap">
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer w-fit">
                    <input type="checkbox" checked={mon.shiny} onChange={(e) => updateSlot({ shiny: e.target.checked })} className="w-4 h-4 accent-violet-500" />
                    ✨ Shiny
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <span>{uiLang === 'en' ? 'Happiness (0–255)' : 'Felicidade (0–255)'}</span>
                    <input
                      type="number"
                      min={0}
                      max={255}
                      value={mon.happiness}
                      onChange={(e) => updateSlot({ happiness: Math.max(0, Math.min(255, Math.floor(Number(e.target.value) || 0))) })}
                      className="w-20 min-h-9 rounded-lg bg-slate-800 border border-slate-600 px-2 py-1 text-sm text-white text-center focus:outline-none focus:border-cyan-400"
                      aria-label={uiLang === 'en' ? 'Pokémon Happiness (Return and Frustration)' : 'Felicidade do Pokémon (Return e Frustration)'}
                    />
                  </label>
                  <span className="text-[11px] text-slate-500">{uiLang === 'en' ? 'Return uses high happiness · Frustration uses low (0 = maximum power)' : 'Return usa felicidade alta · Frustration usa baixa (0 = força máxima)'}</span>
                </div>

                {/* EVs */}
                <section className="space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className={labelCls}>EVs (total {evTotal}/510)</span>
                    <div className="h-2 w-44 max-w-full rounded-full bg-slate-800 overflow-hidden">
                      <div className={`h-full transition-all ${evTotal >= 510 ? 'bg-emerald-400' : 'bg-violet-400'}`} style={{ width: `${Math.min(100, (evTotal / 510) * 100)}%` }} />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-2.5">
                    {STAT_KEYS.map((k) => (
                      <div key={k} className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-400 w-16 shrink-0">{STAT_LABELS[k]}</span>
                        <input
                          type="range"
                          min={0}
                          max={252}
                          step={4}
                          value={mon.evs[k]}
                          onChange={(e) => setEv(k, Number(e.target.value))}
                          className="flex-1 accent-violet-500 min-h-6"
                          aria-label={uiLang === 'en' ? `EVs of ${STAT_LABELS[k]}` : `EVs de ${STAT_LABELS[k]}`}
                        />
                        <input
                          type="number"
                          min={0}
                          max={252}
                          value={mon.evs[k]}
                          onChange={(e) => setEv(k, Number(e.target.value))}
                          className="w-16 min-h-9 rounded-lg bg-slate-800 border border-slate-600 px-2 py-1 text-sm text-white text-center focus:outline-none focus:border-cyan-400"
                          aria-label={uiLang === 'en' ? `Numeric EVs of ${STAT_LABELS[k]}` : `EVs numéricos de ${STAT_LABELS[k]}`}
                        />
                      </div>
                    ))}
                  </div>
                </section>

                {/* IVs */}
                <section className="space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className={labelCls}>IVs</span>
                    <div className="flex gap-2">
                      <button onClick={() => { sound.playClick(); updateSlot({ ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 } }); }} className="px-2.5 min-h-8 rounded-lg bg-slate-800 border border-slate-600 text-[11px] text-slate-200 cursor-pointer">{uiLang === 'en' ? 'All 31' : 'Todos 31'}</button>
                      <button onClick={() => { sound.playClick(); updateSlot({ ivs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 } }); }} className="px-2.5 min-h-8 rounded-lg bg-slate-800 border border-slate-600 text-[11px] text-slate-200 cursor-pointer">{uiLang === 'en' ? 'All 0' : 'Todos 0'}</button>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {STAT_KEYS.map((k) => (
                      <div key={k} className="space-y-1">
                        <span className="block text-[10px] text-slate-500 text-center">{STAT_LABELS[k]}</span>
                        <input
                          type="number"
                          min={0}
                          max={31}
                          value={mon.ivs[k]}
                          onChange={(e) => {
                            const v = Math.max(0, Math.min(31, Math.floor(Number(e.target.value) || 0)));
                            updateSlot({ ivs: { ...mon.ivs, [k]: v } });
                          }}
                          className="w-full min-h-10 rounded-lg bg-slate-800 border border-slate-600 px-2 py-1.5 text-sm text-white text-center focus:outline-none focus:border-cyan-400"
                          aria-label={uiLang === 'en' ? `IVs of ${STAT_LABELS[k]}` : `IVs de ${STAT_LABELS[k]}`}
                        />
                      </div>
                    ))}
                  </div>
                </section>

                {/* Golpes */}
                <section className="space-y-2">
                  <span className={labelCls}>{uiLang === 'en' ? 'Moves (tap to choose)' : 'Golpes (toque para escolher)'}</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {mon.moves.map((mv, mi) => {
                      const found = mv ? Object.values(ALL_MOVES).find((m) => m.name.toLowerCase() === mv.toLowerCase()) : undefined;
                      const isEditing = editingMoveSlot === mi;
                      return (
                        <div key={mi} className="space-y-2">
                          <button
                            onClick={() => { sound.playClick(); setEditingMoveSlot(isEditing ? null : mi); setMoveQuery(''); }}
                            className={`w-full min-h-11 px-3 py-2 rounded-xl border text-left text-sm cursor-pointer flex items-center justify-between gap-2 ${isEditing ? 'bg-violet-600/25 border-violet-400/60' : 'bg-slate-800 border-slate-600 hover:bg-slate-750'}`}
                          >
                            <span className="min-w-0">
                              <span className="block font-semibold text-white truncate">{mv || (uiLang === 'en' ? `Move ${mi + 1} — empty` : `Golpe ${mi + 1} — vazio`)}</span>
                              {found && <span className="block text-[10px] text-slate-400">{found.type} · {found.category} · {uiLang === 'en' ? 'Power ' : 'Poder '}{found.power || '—'} · Acc {found.accuracy}%</span>}
                            </span>
                            {mv && (
                              <span
                                role="button"
                                aria-label={uiLang === 'en' ? 'Clear move' : 'Limpar golpe'}
                                onClick={(e) => { e.stopPropagation(); const moves = [...mon.moves]; moves[mi] = ''; updateSlot({ moves }); }}
                                className="p-1.5 rounded-md text-slate-400 hover:text-rose-300 hover:bg-slate-700 shrink-0"
                              >
                                <Trash2 className="w-4 h-4 pointer-events-none" />
                              </span>
                            )}
                          </button>
                          {isEditing && (
                            <div className="rounded-xl border border-slate-700 bg-slate-800/80 overflow-hidden">
                              <div className="relative">
                                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                  autoFocus
                                  value={moveQuery}
                                  onChange={(e) => setMoveQuery(e.target.value)}
                                  placeholder={uiLang === 'en' ? 'Search move…' : 'Buscar golpe…'}
                                  className="w-full min-h-11 bg-transparent pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                                  inputMode="search"
                                />
                              </div>
                              <div className="max-h-52 overflow-y-auto border-t border-slate-700">
                                {moveResults.length === 0 && <div className="px-3 py-2.5 text-xs text-slate-400">{uiLang === 'en' ? 'Type to search (' : 'Digite para buscar ('}{Object.keys(ALL_MOVES).length}{uiLang === 'en' ? ' moves in the game).' : ' golpes no jogo).'}</div>}
                                {moveResults.map((m) => (
                                  <button
                                    key={m.id}
                                    onClick={() => pickMove(mi, m.name)}
                                    className="w-full flex items-center justify-between gap-2 px-3 min-h-10 hover:bg-violet-600/20 text-left cursor-pointer border-b border-slate-700/50 last:border-0"
                                  >
                                    <span className="min-w-0">
                                      <span className="block text-sm text-white font-semibold truncate">{m.name}</span>
                                      <span className="block text-[10px] text-slate-400">{m.type} · {m.category} · {uiLang === 'en' ? 'Power ' : 'Poder '}{m.power || '—'} · Acc {m.accuracy}% · PP {m.maxPp} · {legalMoveIds.has(m.id) ? <span className="text-emerald-400 font-semibold">{uiLang === 'en' ? '✓ legal (level/TM/tutor/egg)' : '✓ legal (nível/TM/tutor/egg)'}</span> : <span className="text-slate-500">{uiLang === 'en' ? 'no in-game source' : 'sem fonte no jogo'}</span>}</span>
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            </div>

            {/* Footer */}
            <div className="shrink-0 border-t border-slate-800 px-4 sm:px-5 py-3.5 flex flex-wrap items-center gap-2">
              <button onClick={handleCopyPaste} className="inline-flex items-center gap-1.5 min-h-10 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-bold cursor-pointer">
                <Copy className="w-4 h-4" /> {uiLang === 'en' ? 'Copy pokepaste' : 'Copiar pokepaste'}
              </button>
              <div className="flex-1" />
              <button onClick={() => { sound.playClick(); onClose(); }} className="min-h-10 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-bold cursor-pointer">
                {uiLang === 'en' ? 'Cancel' : 'Cancelar'}
              </button>
              <button onClick={handleSave} className="inline-flex items-center gap-1.5 min-h-10 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-black cursor-pointer shadow-lg shadow-violet-900/40">
                <Check className="w-4 h-4" /> {uiLang === 'en' ? 'Save PvP team' : 'Salvar time PvP'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

function speciesObjForSlot(speciesId: number) {
  return POKEMON_SPECIES.find((s) => s.id === speciesId);
}
