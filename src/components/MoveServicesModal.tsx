import React, { useMemo, useState } from 'react';
import { Move, PokemonInstance } from '../types/game';
import { POKEMON_SPECIES } from '../data/pokemonData';
import { calculateStats, NATURE_LIST, NATURES, TYPE_COLORS } from '../data/typeChart';
import {
  COMPETITIVE_TUTOR_OFFERS,
  EGG_TUTOR_OFFERS,
  TutorMoveOffer,
  canSpeciesLearnTutorOffer,
  getRelearnableMovesForPokemon,
} from '../data/pveServices';
import { sound } from '../utils/audio';
import {
  X,
  Search,
  Sparkles,
  BookOpen,
  Eraser,
  Leaf,
  Egg,
  GraduationCap,
  Check,
  AlertCircle,
} from 'lucide-react';
import { useUiLanguage } from '../utils/i18n';
import { moveDescription } from '../data/moveDescEn';

export type MoveServiceMode =
  | 'move_tutor'
  | 'egg_tutor'
  | 'move_relearner'
  | 'move_deleter'
  | 'nature_expert';

interface Props {
  mode: MoveServiceMode;
  party: PokemonInstance[];
  pcBox: PokemonInstance[];
  pokedollars: number;
  pvpPoints: number;
  gems: number;
  onSpendCurrency: (currency: 'pokedollars' | 'pvpPoints' | 'gems', amount: number) => boolean;
  onUpdatePokemon: (updated: PokemonInstance) => void;
  addNotification: (msg: string) => void;
  onClose: () => void;
}

const RELEARN_PRICE = 600;
const NATURE_CASH_PRICE = 4500;
const NATURE_GEM_PRICE = 25;

const CAT_BADGE: Record<Move['category'], string> = {
  physical: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  special: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  status: 'bg-slate-600/30 text-slate-300 border-slate-500/40',
};

interface PendingTeachAction {
  move: Move;
  currency: 'pokedollars' | 'pvpPoints' | 'gems';
  cost: number;
  label: string;
}

export const MoveServicesModal: React.FC<Props> = ({
  mode,
  party,
  pcBox,
  pokedollars,
  pvpPoints,
  gems,
  onSpendCurrency,
  onUpdatePokemon,
  addNotification,
  onClose,
}) => {
  const uiLang = useUiLanguage();
  const MODE_HEADER: Record<
    MoveServiceMode,
    { title: string; subtitle: string; icon: React.ReactNode; accent: string }
  > = {
    move_tutor: {
      title: uiLang === 'en' ? 'Competitive Move Tutor' : 'Tutor de Golpes Competitivos',
      subtitle: uiLang === 'en' ? 'Teach Hazards, Pivots, Coverage and rare TMs paying with Cash, PvP Points or Gems.' : 'Ensine Hazards, Pivots, Coberturas e TMs raras pagando em Cash, Pontos PvP ou Gemas.',
      icon: <GraduationCap className="w-5 h-5 text-amber-400" />,
      accent: 'border-amber-500/40 bg-amber-500/10',
    },
    egg_tutor: {
      title: uiLang === 'en' ? 'Egg Moves & Priority Tutor' : 'Tutora de Egg Moves & Prioridade',
      subtitle: uiLang === 'en' ? 'Rare bred moves, priority moves and exclusive setups for PvE & Competitive.' : 'Golpes hereditários raros, prioridades e setups exclusivos para PvE & Competitivo.',
      icon: <Egg className="w-5 h-5 text-pink-400" />,
      accent: 'border-pink-500/40 bg-pink-500/10',
    },
    move_relearner: {
      title: uiLang === 'en' ? 'Move Reminder (Move Relearner)' : 'Lembrador de Golpes (Move Relearner)',
      subtitle: uiLang === 'en' ? 'Recall any old move from the species learnset up to the current level for $600.' : 'Relembre qualquer golpe antigo do learnset da espécie até o nível atual por $600.',
      icon: <BookOpen className="w-5 h-5 text-sky-400" />,
      accent: 'border-sky-500/40 bg-sky-500/10',
    },
    move_deleter: {
      title: uiLang === 'en' ? 'Move Deleter' : 'Apagador de Golpes (Move Deleter)',
      subtitle: uiLang === 'en' ? 'Remove unwanted moves for free to open up moveset space (minimum 1 move).' : 'Remova gratuitamente golpes indesejados para abrir espaço no moveset (mínimo 1 golpe).',
      icon: <Eraser className="w-5 h-5 text-rose-400" />,
      accent: 'border-rose-500/40 bg-rose-500/10',
    },
    nature_expert: {
      title: uiLang === 'en' ? 'Mint & Nature Expert' : 'Especialista em Mints & Natureza',
      subtitle: uiLang === 'en' ? "Set your Pokémon's ideal Nature for +10% to its main stat ($4,500 or 25 Gems)." : 'Ajuste a Natureza ideal do seu Pokémon para +10% no atributo principal ($4.500 ou 25 Gemas).',
      icon: <Leaf className="w-5 h-5 text-emerald-400" />,
      accent: 'border-emerald-500/40 bg-emerald-500/10',
    },
  };

  const [boxTab, setBoxTab] = useState<'party' | 'pc'>(party.length > 0 ? 'party' : 'pc');
  const [searchPk, setSearchPk] = useState('');
  const [selectedUid, setSelectedUid] = useState<string>(party[0]?.uid || pcBox[0]?.uid || '');
  const [moveSearch, setMoveSearch] = useState('');
  const [onlyCompatible, setOnlyCompatible] = useState(true);
  const [catFilter, setCatFilter] = useState<string>('Todos');
  const [pendingTeach, setPendingTeach] = useState<PendingTeachAction | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const selected = useMemo(
    () => party.find((p) => p.uid === selectedUid) || pcBox.find((p) => p.uid === selectedUid) || party[0] || pcBox[0],
    [party, pcBox, selectedUid]
  );

  const selectedSpecies = useMemo(
    () => (selected ? POKEMON_SPECIES.find((s) => s.id === selected.speciesId) || POKEMON_SPECIES[0] : null),
    [selected]
  );

  const listSource = boxTab === 'party' ? party : pcBox;
  const filteredPokemon = useMemo(() => {
    const q = searchPk.trim().toLowerCase();
    if (!q) return listSource;
    return listSource.filter(
      (p) => p.name.toLowerCase().includes(q) || p.types.some((t) => t?.toLowerCase().includes(q))
    );
  }, [listSource, searchPk]);

  const tutorSource = mode === 'egg_tutor' ? EGG_TUTOR_OFFERS : COMPETITIVE_TUTOR_OFFERS;
  const tutorTags = useMemo(() => {
    const set = new Set<string>(['Todos']);
    tutorSource.forEach((o) => set.add(o.categoryTag));
    return Array.from(set);
  }, [tutorSource]);

  const filteredTutorOffers = useMemo(() => {
    if (!selectedSpecies) return [];
    const q = moveSearch.trim().toLowerCase();
    return tutorSource
      .filter((offer) => {
        if (onlyCompatible && !canSpeciesLearnTutorOffer(selectedSpecies, offer)) return false;
        if (catFilter !== 'Todos' && offer.categoryTag !== catFilter) return false;
        if (q) {
          return (
            offer.move.name.toLowerCase().includes(q) ||
            offer.move.type.toLowerCase().includes(q) ||
            offer.move.description.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const compA = canSpeciesLearnTutorOffer(selectedSpecies, a) ? 0 : 1;
        const compB = canSpeciesLearnTutorOffer(selectedSpecies, b) ? 0 : 1;
        return compA - compB;
      });
  }, [selectedSpecies, tutorSource, onlyCompatible, catFilter, moveSearch]);

  const relearnableMoves = useMemo(() => {
    if (!selected || !selectedSpecies || mode !== 'move_relearner') return [];
    const q = moveSearch.trim().toLowerCase();
    return getRelearnableMovesForPokemon(selectedSpecies, selected.level).filter(
      (entry) =>
        !q ||
        entry.move.name.toLowerCase().includes(q) ||
        entry.move.type.toLowerCase().includes(q)
    );
  }, [selected, selectedSpecies, mode, moveSearch]);

  const hasMove = (moveId: string) => Boolean(selected?.moves.some((m) => m.id === moveId));

  const commitTeachMove = (action: PendingTeachAction, replaceIdx?: number) => {
    if (!selected) return;
    if (hasMove(action.move.id)) {
      setStatusFeedback({ ok: false, text: uiLang === 'en' ? `${selected.name} already knows ${action.move.name}!` : `${selected.name} já conhece ${action.move.name}!` });
      return;
    }
    const freshMove: Move = { ...action.move, pp: action.move.maxPp };
    const currentMoves = [...selected.moves];

    if (currentMoves.length >= 4 && replaceIdx === undefined) {
      setPendingTeach(action);
      return;
    }

    if (!onSpendCurrency(action.currency, action.cost)) {
      const currLabel =
        action.currency === 'pokedollars'
          ? 'PokéDollars'
          : action.currency === 'pvpPoints'
          ? (uiLang === 'en' ? 'PvP Points' : 'Pontos PvP')
          : (uiLang === 'en' ? 'Gems' : 'Gemas');
      setStatusFeedback({ ok: false, text: uiLang === 'en' ? `Not enough ${currLabel} to teach ${action.move.name}!` : `${currLabel} insuficientes para ensinar ${action.move.name}!` });
      sound.playHit();
      return;
    }

    let replacedName = '';
    if (currentMoves.length < 4) {
      currentMoves.push(freshMove);
    } else if (replaceIdx !== undefined) {
      replacedName = currentMoves[replaceIdx]?.name || '';
      currentMoves[replaceIdx] = freshMove;
    }

    sound.playCatchSuccess();
    onUpdatePokemon({ ...selected, moves: currentMoves });
    setPendingTeach(null);
    const msg = replacedName
      ? uiLang === 'en' ? `${selected.name} forgot ${replacedName} and learned ${freshMove.name}!` : `${selected.name} esqueceu ${replacedName} e aprendeu ${freshMove.name}!`
      : uiLang === 'en' ? `${selected.name} learned ${freshMove.name}!` : `${selected.name} aprendeu ${freshMove.name}!`;
    setStatusFeedback({ ok: true, text: msg });
    addNotification(`📘 ${msg}`);
  };

  const handleDeleteMove = (slotIdx: number) => {
    if (!selected) return;
    if (selected.moves.length <= 1) {
      sound.playHit();
      setStatusFeedback({ ok: false, text: uiLang === 'en' ? 'Every Pokémon must keep at least 1 move!' : 'Todo Pokémon precisa manter pelo menos 1 golpe!' });
      return;
    }
    const removed = selected.moves[slotIdx];
    const nextMoves = selected.moves.filter((_, idx) => idx !== slotIdx);
    sound.playClick();
    onUpdatePokemon({ ...selected, moves: nextMoves });
    const msg = uiLang === 'en' ? `${selected.name} forgot ${removed.name} for free.` : `${selected.name} esqueceu ${removed.name} gratuitamente.`;
    setStatusFeedback({ ok: true, text: msg });
    addNotification(`🧹 ${msg}`);
  };

  const handleApplyNature = (newNature: string, currency: 'pokedollars' | 'gems') => {
    if (!selected || !selectedSpecies) return;
    if (selected.nature === newNature) {
      setStatusFeedback({ ok: false, text: uiLang === 'en' ? `${selected.name} already has the ${newNature} nature!` : `${selected.name} já possui a natureza ${newNature}!` });
      return;
    }
    const cost = currency === 'pokedollars' ? NATURE_CASH_PRICE : NATURE_GEM_PRICE;
    if (!onSpendCurrency(currency, cost)) {
      sound.playHit();
      setStatusFeedback({
        ok: false,
        text: currency === 'pokedollars' ? (uiLang === 'en' ? 'Not enough PokéDollars!' : 'PokéDollars insuficientes!') : (uiLang === 'en' ? 'Not enough Gems!' : 'Gemas insuficientes!'),
      });
      return;
    }
    const newStats = calculateStats(
      selectedSpecies,
      selected.level,
      selected.ivs,
      selected.evs,
      newNature,
      undefined,
      selected.formId
    );
    const hpRatio = selected.stats.maxHp > 0 ? selected.stats.hp / selected.stats.maxHp : 1;
    const adjustedHp =
      selected.stats.hp === 0
        ? 0
        : Math.max(1, Math.min(newStats.maxHp, Math.round(newStats.maxHp * hpRatio)));

    sound.playBadge();
    onUpdatePokemon({
      ...selected,
      nature: newNature,
      stats: { ...newStats, hp: adjustedHp },
    });
    const natLabel = NATURES[newNature]?.label || newNature;
    const msg = uiLang === 'en' ? `${selected.name} changed to the ${natLabel} nature!` : `${selected.name} mudou para a natureza ${natLabel}!`;
    setStatusFeedback({ ok: true, text: msg });
    addNotification(`🌿 ${msg}`);
  };

  const meta = MODE_HEADER[mode];

  return (
    <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-6xl h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Top Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl border ${meta.accent}`}>{meta.icon}</div>
            <div>
              <h2 className="font-display font-bold text-base sm:text-lg text-white">{meta.title}</h2>
              <p className="text-[11px] text-slate-400">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <div className="flex items-center gap-1.5 text-xs font-mono">
              <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold">
                ${pokedollars.toLocaleString('pt-BR')}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 font-bold">
                🏆 {pvpPoints} PvP
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-bold">
                💎 {gems}
              </span>
            </div>
            <button
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              aria-label={uiLang === 'en' ? 'Close' : 'Fechar'}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
          {/* Left Pokémon Selector */}
          <div className="w-full lg:w-[300px] border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col max-h-[34vh] lg:max-h-none bg-slate-950/40">
            <div className="p-3 border-b border-slate-800 space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => setBoxTab('party')}
                  className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    boxTab === 'party'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {uiLang === 'en' ? 'Party (' : 'Equipe ('}{party.length}/6)
                </button>
                <button
                  onClick={() => setBoxTab('pc')}
                  className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    boxTab === 'pc'
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  PC Box ({pcBox.length})
                </button>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  value={searchPk}
                  onChange={(e) => setSearchPk(e.target.value)}
                  placeholder={uiLang === 'en' ? 'Filter Pokémon...' : 'Filtrar Pokémon...'}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
              {filteredPokemon.length === 0 ? (
                <div className="text-center text-xs text-slate-500 py-8">
                  {uiLang === 'en' ? 'No Pokémon found in this tab.' : 'Nenhum Pokémon encontrado nesta aba.'}
                </div>
              ) : (
                filteredPokemon.map((pk) => {
                  const isSel = selected?.uid === pk.uid;
                  return (
                    <button
                      key={pk.uid}
                      onClick={() => {
                        sound.playClick();
                        setSelectedUid(pk.uid);
                        setPendingTeach(null);
                        setStatusFeedback(null);
                      }}
                      className={`w-full p-2 rounded-xl border flex items-center gap-2.5 text-left transition cursor-pointer ${
                        isSel
                          ? 'bg-sky-900/35 border-sky-400/70'
                          : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <img src={pk.sprite} alt={pk.name} className="w-10 h-10 object-contain shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="font-bold text-xs text-white truncate">{pk.name}</span>
                          {pk.shiny && <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {uiLang === 'en' ? 'Lv.' : 'Nv.'}{pk.level} · {pk.nature}
                        </div>
                        <div className="flex gap-1 mt-0.5">
                          {pk.types.filter(Boolean).map((t) => (
                            <span
                              key={t}
                              className="text-[9px] px-1.5 py-0.2 rounded font-bold text-white"
                              style={{ backgroundColor: TYPE_COLORS[t!] }}
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Service Workspace */}
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {!selected || !selectedSpecies ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
                <AlertCircle className="w-10 h-10 text-slate-500 mb-3" />
                <p className="text-sm font-bold text-white">{uiLang === 'en' ? "You don't have any Pokémon yet!" : 'Você ainda não possui Pokémon!'}</p>
                <p className="text-xs text-slate-400 mt-1">
                  {uiLang === 'en' ? 'Choose your starter at the Lab or catch Pokémon in the grass to use this service.' : 'Escolha seu inicial no Laboratório ou capture Pokémon na grama para usar este serviço.'}
                </p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {/* Selected Pokemon Banner */}
                <div className="bg-slate-950/75 border border-slate-800 rounded-2xl p-3.5 flex flex-wrap items-center gap-4 justify-between">
                  <div className="flex items-center gap-3">
                    <img
                      src={selected.sprite}
                      alt={selected.name}
                      className="w-14 h-14 object-contain bg-slate-900 rounded-xl border border-slate-800 p-1"
                    />
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-display font-bold text-base text-white">{selected.name}</h3>
                        <span className="text-xs font-mono text-amber-300 font-bold">{uiLang === 'en' ? 'Lv.' : 'Nv.'}{selected.level}</span>
                        {selected.shiny && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                            ★ Shiny
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {uiLang === 'en' ? 'Nature: ' : 'Natureza: '}<span className="text-emerald-300 font-semibold">{NATURES[selected.nature]?.label || selected.nature}</span> {uiLang === 'en' ? '· Ability:' : '· Habilidade:'}{' '}
                        <span className="text-sky-300 font-semibold">{selected.ability}</span>
                      </p>
                    </div>
                  </div>

                  {/* Quick current 4 moves */}
                  <div className="flex flex-wrap gap-1.5 max-w-md">
                    {selected.moves.map((m, idx) => (
                      <span
                        key={`${m.id}-${idx}`}
                        className="text-[10px] font-bold px-2 py-1 rounded-lg border border-slate-700 bg-slate-900 text-slate-100 flex items-center gap-1"
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: TYPE_COLORS[m.type] }}
                        />
                        {m.name}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Inline feedback banner */}
                {statusFeedback && (
                  <div
                    className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold border flex items-center justify-between ${
                      statusFeedback.ok
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                        : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                    }`}
                  >
                    <span>{statusFeedback.text}</span>
                    <button
                      onClick={() => setStatusFeedback(null)}
                      className="text-slate-400 hover:text-white ml-2 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                )}

                {/* Pending slot replacement modal box (when 4 moves full) */}
                {pendingTeach && (
                  <div className="bg-amber-950/50 border-2 border-amber-400/70 rounded-2xl p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-amber-300 uppercase tracking-wide">
                          {uiLang === 'en' ? 'Which move should be replaced by ' : 'Substituir qual golpe por '}{pendingTeach.move.name}?
                        </p>
                        <p className="text-[11px] text-slate-300 mt-0.5">
                          {selected.name}{uiLang === 'en' ? ' already has 4 moves. Choose below which slot will be replaced (' : ' já possui 4 golpes. Escolha abaixo qual slot será substituído ('}{pendingTeach.label}):
                        </p>
                      </div>
                      <button
                        onClick={() => setPendingTeach(null)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 cursor-pointer"
                      >
                        {uiLang === 'en' ? 'Cancel' : 'Cancelar'}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {selected.moves.map((mv, idx) => (
                        <button
                          key={`${mv.id}-${idx}`}
                          onClick={() => commitTeachMove(pendingTeach, idx)}
                          className="p-2.5 rounded-xl bg-slate-900 hover:bg-amber-500/20 border border-slate-700 hover:border-amber-400 text-left flex items-center justify-between cursor-pointer"
                        >
                          <div>
                            <div className="text-xs font-bold text-white">
                              Slot #{idx + 1}: {mv.name}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {mv.type} {uiLang === 'en' ? '· Pwr ' : '· Pod '}{mv.power || '—'} · PP {mv.maxPp}
                            </div>
                          </div>
                          <span className="text-[11px] font-bold text-amber-300">{uiLang === 'en' ? 'Replace →' : 'Substituir →'}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* MODE: MOVE TUTOR / EGG TUTOR */}
                {(mode === 'move_tutor' || mode === 'egg_tutor') && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 justify-between">
                      <div className="relative flex-1 min-w-[200px]">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          value={moveSearch}
                          onChange={(e) => setMoveSearch(e.target.value)}
                          placeholder={uiLang === 'en' ? 'Search moves by name, type or effect...' : 'Buscar golpe por nome, tipo ou efeito...'}
                          className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <label className="flex items-center gap-2 text-xs text-slate-300 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={onlyCompatible}
                          onChange={(e) => setOnlyCompatible(e.target.checked)}
                          className="accent-emerald-500"
                        />
                        {uiLang === 'en' ? 'Only compatible with ' : 'Apenas compatíveis com '}{selected.name}
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {tutorTags.map((tag) => (
                        <button
                          key={tag}
                          onClick={() => setCatFilter(tag)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                            catFilter === tag
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          {tag === 'Todos' ? (uiLang === 'en' ? 'All' : 'Todos') : tag}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {filteredTutorOffers.length === 0 ? (
                        <div className="col-span-full text-center py-10 text-xs text-slate-400 bg-slate-950/50 rounded-2xl border border-slate-800">
                          {uiLang === 'en' ? 'No moves found with this filter. Uncheck “Only compatible” or adjust your search.' : 'Nenhum golpe encontrado com este filtro. Desmarque “Apenas compatíveis” ou ajuste a busca.'}
                        </div>
                      ) : (
                        filteredTutorOffers.map((offer: TutorMoveOffer) => {
                          const compatible = canSpeciesLearnTutorOffer(selectedSpecies, offer);
                          const known = hasMove(offer.move.id);
                          return (
                            <div
                              key={offer.move.id}
                              className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 ${
                                compatible
                                  ? 'bg-slate-950/75 border-slate-800'
                                  : 'bg-slate-950/35 border-slate-800/60 opacity-65'
                              }`}
                            >
                              <div>
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-bold text-sm text-white">{offer.move.name}</span>
                                    <span
                                      className="text-[10px] px-1.5 py-0.5 rounded font-bold text-white"
                                      style={{ backgroundColor: TYPE_COLORS[offer.move.type] }}
                                    >
                                      {offer.move.type}
                                    </span>
                                    <span
                                      className={`text-[10px] px-1.5 py-0.5 rounded border font-bold ${
                                        CAT_BADGE[offer.move.category]
                                      }`}
                                    >
                                      {offer.move.category === 'physical'
                                        ? (uiLang === 'en' ? 'Physical' : 'Físico')
                                        : offer.move.category === 'special'
                                        ? (uiLang === 'en' ? 'Special' : 'Especial')
                                        : 'Status'}
                                    </span>
                                  </div>
                                  <span className="text-[10px] text-slate-400 font-mono shrink-0">
                                    {offer.categoryTag}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-400 font-mono mt-1 flex flex-wrap gap-2">
                                  <span>{uiLang === 'en' ? 'Power: ' : 'Poder: '}{offer.move.power || '—'}</span>
                                  <span>{uiLang === 'en' ? 'Acc: ' : 'Prec: '}{offer.move.accuracy}%</span>
                                  <span>PP: {offer.move.maxPp}</span>
                                  {offer.move.priority ? (
                                    <span className="text-amber-300 font-bold">
                                      {uiLang === 'en' ? 'Priority ' : 'Prio '}{offer.move.priority > 0 ? `+${offer.move.priority}` : offer.move.priority}
                                    </span>
                                  ) : null}
                                </div>
                                <p className="text-[11px] text-slate-300 mt-1">{moveDescription(offer.move, uiLang === 'en')}</p>
                              </div>

                              {known ? (
                                <div className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                                  <Check className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Already learned by ' : 'Já aprendido por '}{selected.name}
                                </div>
                              ) : !compatible ? (
                                <div className="text-[11px] text-slate-500 font-semibold">
                                  {uiLang === 'en' ? 'Incompatible with ' : 'Incompatível com os tipos de '}{selected.name}{uiLang === 'en' ? "'s types" : ''}
                                </div>
                              ) : (
                                <div className="grid grid-cols-3 gap-1.5">
                                  <button
                                    onClick={() =>
                                      commitTeachMove({
                                        move: offer.move,
                                        currency: 'pokedollars',
                                        cost: offer.cashPrice,
                                        label: `$${offer.cashPrice.toLocaleString('pt-BR')}`,
                                      })
                                    }
                                    disabled={pokedollars < offer.cashPrice}
                                    className="py-1.5 px-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 disabled:opacity-40 border border-amber-500/40 text-amber-200 text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed"
                                  >
                                    ${offer.cashPrice.toLocaleString('pt-BR')}
                                  </button>
                                  <button
                                    onClick={() =>
                                      commitTeachMove({
                                        move: offer.move,
                                        currency: 'pvpPoints',
                                        cost: offer.pvpPointsPrice,
                                        label: uiLang === 'en' ? `${offer.pvpPointsPrice} PvP Pts` : `${offer.pvpPointsPrice} Pts PvP`,
                                      })
                                    }
                                    disabled={pvpPoints < offer.pvpPointsPrice}
                                    className="py-1.5 px-2 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/35 disabled:opacity-40 border border-indigo-500/40 text-indigo-200 text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed"
                                  >
                                    🏆 {offer.pvpPointsPrice}
                                  </button>
                                  <button
                                    onClick={() =>
                                      commitTeachMove({
                                        move: offer.move,
                                        currency: 'gems',
                                        cost: offer.gemPrice,
                                        label: uiLang === 'en' ? `${offer.gemPrice} Gems` : `${offer.gemPrice} Gemas`,
                                      })
                                    }
                                    disabled={gems < offer.gemPrice}
                                    className="py-1.5 px-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 disabled:opacity-40 border border-cyan-500/40 text-cyan-200 text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed"
                                  >
                                    💎 {offer.gemPrice}
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {/* MODE: MOVE RELEARNER */}
                {mode === 'move_relearner' && (
                  <div className="space-y-3">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        value={moveSearch}
                        onChange={(e) => setMoveSearch(e.target.value)}
                        placeholder={uiLang === 'en' ? 'Filter learnset moves...' : 'Filtrar golpes do learnset...'}
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-400"
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {relearnableMoves.map(({ move, learnLevel }) => {
                        const known = hasMove(move.id);
                        return (
                          <div
                            key={move.id}
                            className="rounded-xl bg-slate-950/75 border border-slate-800 p-3 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-sm text-white">{move.name}</span>
                                <span
                                  className="text-[10px] px-1.5 py-0.5 rounded font-bold text-white"
                                  style={{ backgroundColor: TYPE_COLORS[move.type] }}
                                >
                                  {move.type}
                                </span>
                                <span className="text-[10px] text-slate-400 font-mono">{uiLang === 'en' ? 'Lv.' : 'Nv.'}{learnLevel}</span>
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                                {uiLang === 'en' ? 'Power ' : 'Poder '}{move.power || '—'} {uiLang === 'en' ? '· Acc ' : '· Prec '}{move.accuracy}% · PP {move.maxPp}
                              </div>
                              <p className="text-[11px] text-slate-300 mt-1 line-clamp-2">{moveDescription(move, uiLang === 'en')}</p>
                            </div>
                            {known ? (
                              <span className="text-[11px] font-bold text-emerald-400 shrink-0">{uiLang === 'en' ? 'Learned' : 'Aprendido'}</span>
                            ) : (
                              <button
                                onClick={() =>
                                  commitTeachMove({
                                    move,
                                    currency: 'pokedollars',
                                    cost: RELEARN_PRICE,
                                    label: `$${RELEARN_PRICE}`,
                                  })
                                }
                                disabled={pokedollars < RELEARN_PRICE}
                                className="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-xs font-bold shrink-0 cursor-pointer disabled:cursor-not-allowed"
                              >
                                {uiLang === 'en' ? 'Relearn' : 'Relembrar'} ${RELEARN_PRICE}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* MODE: MOVE DELETER */}
                {mode === 'move_deleter' && (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-300">
                      {uiLang === 'en' ? 'Click any move below to remove it for free from' : 'Clique em qualquer golpe abaixo para removê-lo gratuitamente do moveset de'}{' '}
                      <span className="text-white font-bold">{selected.name}{uiLang === 'en' ? "'s moveset" : ''}</span>:
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {selected.moves.map((mv, idx) => (
                        <div
                          key={`${mv.id}-${idx}`}
                          className="rounded-xl bg-slate-950/75 border border-slate-800 p-3.5 flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-slate-500 font-mono">#{idx + 1}</span>
                              <span className="font-bold text-sm text-white">{mv.name}</span>
                              <span
                                className="text-[10px] px-1.5 py-0.5 rounded font-bold text-white"
                                style={{ backgroundColor: TYPE_COLORS[mv.type] }}
                              >
                                {mv.type}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-1">
                              {uiLang === 'en' ? 'Power ' : 'Poder '}{mv.power || '—'} {uiLang === 'en' ? '· Accuracy ' : '· Precisão '}{mv.accuracy}% · PP {mv.pp}/{mv.maxPp}
                            </div>
                          </div>
                          <button
                            onClick={() => handleDeleteMove(idx)}
                            disabled={selected.moves.length <= 1}
                            className="px-3 py-2 rounded-xl bg-rose-600/25 hover:bg-rose-600/40 disabled:opacity-35 border border-rose-500/50 text-rose-200 text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
                          >
                            {uiLang === 'en' ? 'Forget ($0)' : 'Esquecer ($0)'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* MODE: NATURE EXPERT */}
                {mode === 'nature_expert' && (
                  <div className="space-y-3">
                    <div className="text-xs text-slate-300 bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                      {uiLang === 'en' ? "Neutral natures don't change stats; specialized natures apply" : 'Naturezas neutras não alteram atributos; naturezas especializadas aplicam'}{' '}
                      <span className="text-emerald-300 font-bold">+10%</span>{uiLang === 'en' ? ' to one stat and' : ' em um atributo e'}{' '}
                      <span className="text-rose-300 font-bold">-10%</span>{uiLang === 'en' ? ' to another instantly.' : ' em outro instantaneamente.'}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {NATURE_LIST.map((natKey) => {
                        const info = NATURES[natKey];
                        const isCurrent = selected.nature === natKey;
                        return (
                          <div
                            key={natKey}
                            className={`rounded-xl border p-3 flex flex-col justify-between gap-2 ${
                              isCurrent
                                ? 'bg-emerald-950/40 border-emerald-400'
                                : 'bg-slate-950/75 border-slate-800'
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-sm text-white">{natKey}</span>
                                {isCurrent && (
                                  <span className="text-[10px] font-bold text-emerald-300">{uiLang === 'en' ? 'CURRENT' : 'ATUAL'}</span>
                                )}
                              </div>
                              <div className="text-[11px] mt-1">
                                {info.up && info.down ? (
                                  <span>
                                    <span className="text-emerald-400 font-bold">▲ +10% {info.up.toUpperCase()}</span>{' '}
                                    ·{' '}
                                    <span className="text-rose-400 font-bold">▼ -10% {info.down.toUpperCase()}</span>
                                  </span>
                                ) : (
                                  <span className="text-slate-400">{uiLang === 'en' ? 'Neutral (Balanced)' : 'Neutra (Equilibrada)'}</span>
                                )}
                              </div>
                            </div>
                            {!isCurrent && (
                              <div className="grid grid-cols-2 gap-1.5">
                                <button
                                  onClick={() => handleApplyNature(natKey, 'pokedollars')}
                                  disabled={pokedollars < NATURE_CASH_PRICE}
                                  className="py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 disabled:opacity-40 border border-amber-500/40 text-amber-200 text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed"
                                >
                                  ${NATURE_CASH_PRICE.toLocaleString('pt-BR')}
                                </button>
                                <button
                                  onClick={() => handleApplyNature(natKey, 'gems')}
                                  disabled={gems < NATURE_GEM_PRICE}
                                  className="py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 disabled:opacity-40 border border-cyan-500/40 text-cyan-200 text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed"
                                >
                                  💎 {NATURE_GEM_PRICE}
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
