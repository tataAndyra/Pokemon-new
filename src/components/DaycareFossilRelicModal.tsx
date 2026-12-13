import React, { useMemo, useState } from 'react';
import { Item, PokemonInstance, StatBlock } from '../types/game';
import { POKEMON_SPECIES } from '../data/pokemonData';
import { calculateStats, createPokemonInstance, NATURES, TYPE_COLORS } from '../data/typeChart';
import {
  FOSSIL_CATALOG,
  FossilEntry,
  RELIC_BUY_PRICES,
  canPokemonBreedPair,
  getMatchingEggMovesForSpecies,
  resolveBaseEggSpecies,
} from '../data/pveServices';
import { sound } from '../utils/audio';
import { ItemIcon } from './ItemIcon';
import { Egg, Pickaxe, Gem, X, Sparkles, Search, Heart, CheckCircle2 } from 'lucide-react';

export type DaycareFossilRelicMode = 'daycare' | 'fossil_reviver' | 'relic_buyer';

interface Props {
  mode: DaycareFossilRelicMode;
  party: PokemonInstance[];
  pcBox: PokemonInstance[];
  inventory: Item[];
  pokedollars: number;
  gems: number;
  trainerName: string;
  onSpendPokedollars: (amount: number) => void;
  onSpendGems: (amount: number) => void;
  onGrantPokedollars: (amount: number) => void;
  onGrantGems: (amount: number) => void;
  onConsumeItem: (itemId: string, qty: number) => void;
  onReceivePokemon: (pk: PokemonInstance) => void;
  addNotification: (msg: string) => void;
  onClose: () => void;
}

const BREED_COST = 1800;
const IV_KEYS: (keyof StatBlock)[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

export const DaycareFossilRelicModal: React.FC<Props> = ({
  mode,
  party,
  pcBox,
  inventory,
  pokedollars,
  gems,
  trainerName,
  onSpendPokedollars,
  onSpendGems,
  onGrantPokedollars,
  onGrantGems,
  onConsumeItem,
  onReceivePokemon,
  addNotification,
  onClose,
}) => {
  const allMons = useMemo(() => [...party, ...pcBox], [party, pcBox]);
  const [parentAUid, setParentAUid] = useState<string>(allMons[0]?.uid || '');
  const [parentBUid, setParentBUid] = useState<string>(allMons[1]?.uid || '');
  const [breedSearch, setBreedSearch] = useState('');
  const [activeSlot, setActiveSlot] = useState<'A' | 'B'>('A');
  const [hatchedOrRevived, setHatchedOrRevived] = useState<{ pk: PokemonInstance; note: string } | null>(
    null
  );

  const parentA = allMons.find((p) => p.uid === parentAUid);
  const parentB = allMons.find((p) => p.uid === parentBUid);
  const spA = parentA ? POKEMON_SPECIES.find((s) => s.id === parentA.speciesId) : undefined;
  const spB = parentB ? POKEMON_SPECIES.find((s) => s.id === parentB.speciesId) : undefined;

  const filteredMons = useMemo(() => {
    const q = breedSearch.trim().toLowerCase();
    if (!q) return allMons;
    return allMons.filter(
      (p) => p.name.toLowerCase().includes(q) || p.types.some((t) => t?.toLowerCase().includes(q))
    );
  }, [allMons, breedSearch]);

  const breedCheck = useMemo(() => {
    if (!parentA || !parentB || !spA || !spB) {
      return { ok: false, reason: 'Selecione 2 Pokémon diferentes (da Equipe ou PC Box).' };
    }
    if (parentA.uid === parentB.uid) {
      return { ok: false, reason: 'Escolha dois Pokémon diferentes para formar um casal.' };
    }
    return canPokemonBreedPair(spA, spB);
  }, [parentA, parentB, spA, spB]);

  const previewBabySpecies = useMemo(() => {
    if (!spA || !spB) return null;
    if (spA.id === 132 && spB.id !== 132) return resolveBaseEggSpecies(spB.id);
    return resolveBaseEggSpecies(spA.id);
  }, [spA, spB]);

  const handleBreedAndHatch = () => {
    if (!breedCheck.ok || !parentA || !parentB || !spA || !spB || !previewBabySpecies) return;
    if (pokedollars < BREED_COST) {
      sound.playHit();
      addNotification('PokéDollars insuficientes ($1.800) para a Creche!');
      return;
    }

    onSpendPokedollars(BREED_COST);

    // Masuda / Cross-species shiny boost + HA inheritance + 3 IV inheritance + Egg Move
    const differentSpeciesOrOt = spA.id !== spB.id || parentA.ot !== parentB.ot;
    const shinyOdds = differentSpeciesOrOt ? 1 / 75 : 1 / 120;
    const isShiny = Math.random() < shinyOdds;
    const hasParentHA = parentA.isHiddenAbility || parentB.isHiddenAbility;
    const isHA = hasParentHA ? Math.random() < 0.65 : Math.random() < 0.15;
    // Everstone (Gen7): pai segurando passa a natureza com 100% de chance
    const everstoneParent = parentA.heldItem === 'everstone' ? parentA : parentB.heldItem === 'everstone' ? parentB : null;
    const inheritNature = everstoneParent ? everstoneParent.nature : Math.random() < 0.5 ? parentA.nature : undefined;

    const baby = createPokemonInstance(previewBabySpecies, 1, {
      shiny: isShiny,
      hiddenAbility: isHA,
      nature: inheritNature,
      ot: trainerName,
    });

    // Inherit IVs from Parent A or Parent B (Destiny Knot: 5 IVs, cânone Gen7)
    const ivCount = parentA.heldItem === 'destinyknot' || parentB.heldItem === 'destinyknot' ? 5 : 3;
    const shuffledKeys = [...IV_KEYS].sort(() => Math.random() - 0.5).slice(0, ivCount);
    const inheritedIvs = { ...baby.ivs };
    for (const k of shuffledKeys) {
      const donor = Math.random() < 0.5 ? parentA : parentB;
      inheritedIvs[k] = donor.ivs[k];
    }

    const updatedStats = calculateStats(previewBabySpecies, 1, inheritedIvs, baby.evs, baby.nature);

    // Guarantee 1 compatible Egg Move!
    const eggPool = getMatchingEggMovesForSpecies(previewBabySpecies);
    const nextMoves = [...baby.moves];
    let learnedEggName = '';
    if (eggPool.length > 0) {
      const nonKnown = eggPool.filter((m) => !nextMoves.some((k) => k.id === m.id));
      const chosenPool = nonKnown.length > 0 ? nonKnown : eggPool;
      const chosenEgg = chosenPool[Math.floor(Math.random() * chosenPool.length)];
      learnedEggName = chosenEgg.name;
      if (nextMoves.length < 4) nextMoves.push({ ...chosenEgg, pp: chosenEgg.maxPp });
      else nextMoves[nextMoves.length - 1] = { ...chosenEgg, pp: chosenEgg.maxPp };
    }

    const finalBaby: PokemonInstance = {
      ...baby,
      ivs: inheritedIvs,
      stats: updatedStats,
      moves: nextMoves,
    };

    if (finalBaby.shiny) sound.playShiny();
    else sound.playCatchSuccess();

    onReceivePokemon(finalBaby);
    const note = learnedEggName
      ? `Nasceu com ${ivCount} IVs herdados (${shuffledKeys.map((k) => k.toUpperCase()).join(', ')}) e o Egg Move ${learnedEggName}!`
      : `Nasceu com ${ivCount} IVs herdados dos pais!`;
    setHatchedOrRevived({ pk: finalBaby, note });
    addNotification(`🥚 Chocou ${finalBaby.name}${finalBaby.shiny ? ' ★SHINY' : ''} Nv.1 na Creche!`);
  };

  const handleReviveFossil = (entry: FossilEntry, payMode: 'cash' | 'gems_ore') => {
    const oreCount = inventory.find((i) => i.id === entry.discountOreId)?.count || 0;
    if (payMode === 'cash') {
      if (pokedollars < entry.cashPrice) {
        sound.playHit();
        addNotification('PokéDollars insuficientes para reviver este fóssil!');
        return;
      }
      onSpendPokedollars(entry.cashPrice);
    } else {
      if (gems < entry.gemDiscountPrice || oreCount < 1) {
        sound.playHit();
        addNotification('Gemas ou Minério insuficientes!');
        return;
      }
      onSpendGems(entry.gemDiscountPrice);
      onConsumeItem(entry.discountOreId, 1);
    }

    const sp = POKEMON_SPECIES.find((s) => s.id === entry.speciesId) || POKEMON_SPECIES[0];
    const isShiny = Math.random() < 1 / 120;
    const isHA = Math.random() < 0.25;
    const revived = createPokemonInstance(sp, entry.level, {
      shiny: isShiny,
      hiddenAbility: isHA,
      ot: trainerName,
    });

    // Fossils always revive with at least 2 perfect 31 IVs!
    const boostedKeys = [...IV_KEYS].sort(() => Math.random() - 0.5).slice(0, 2);
    const ivs = { ...revived.ivs };
    for (const k of boostedKeys) ivs[k] = 31;
    const stats = calculateStats(sp, entry.level, ivs, revived.evs, revived.nature);
    const finalRevived: PokemonInstance = { ...revived, ivs, stats };

    if (finalRevived.shiny) sound.playShiny();
    else sound.playBadge();

    onReceivePokemon(finalRevived);
    setHatchedOrRevived({
      pk: finalRevived,
      note: `${entry.fossilName} restaurado com 2 IVs 31 garantidos (${boostedKeys.map((k) => k.toUpperCase()).join(' & ')})!`,
    });
    addNotification(`🦴 ${entry.fossilName} revivido! ${finalRevived.name} Nv.${finalRevived.level} juntou-se a você!`);
  };

  const handleSellRelic = (item: Item, qty: number, reward: 'cash' | 'gems') => {
    const prices = RELIC_BUY_PRICES[item.id];
    if (!prices || item.count < qty || qty <= 0) return;
    onConsumeItem(item.id, qty);
    sound.playCatchSuccess();
    if (reward === 'cash') {
      const total = prices.cashPrice * qty;
      onGrantPokedollars(total);
      addNotification(`💰 Vendeu ${qty}× ${item.name} por $${total.toLocaleString('pt-BR')}!`);
    } else {
      const totalGems = prices.gemPrice * qty;
      onGrantGems(totalGems);
      addNotification(`💎 Trocou ${qty}× ${item.name} por ${totalGems} Gemas!`);
    }
  };

  const relicItems = useMemo(
    () => inventory.filter((it) => Boolean(RELIC_BUY_PRICES[it.id])),
    [inventory]
  );

  return (
    <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-xl border ${
                mode === 'daycare'
                  ? 'bg-pink-500/15 border-pink-500/40 text-pink-300'
                  : mode === 'fossil_reviver'
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
              }`}
            >
              {mode === 'daycare' ? (
                <Egg className="w-5 h-5" />
              ) : mode === 'fossil_reviver' ? (
                <Pickaxe className="w-5 h-5" />
              ) : (
                <Gem className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="font-display font-bold text-base sm:text-lg text-white">
                {mode === 'daycare'
                  ? 'Creche Pokémon & Breeding'
                  : mode === 'fossil_reviver'
                  ? 'Laboratório de Restauração de Fósseis'
                  : 'Avaliador & Comprador de Relíquias'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {mode === 'daycare'
                  ? 'Cruze dois Pokémon compatíveis ($1.800) para herdar 3 IVs, Natureza, Egg Move e chance Shiny.'
                  : mode === 'fossil_reviver'
                  ? 'Reviva Pokémon pré-históricos de Kanto a Kalos com Cash ou desconto em Gemas + Minérios.'
                  : 'Venda seus minérios raros por alto valor em PokéDollars ou troque por Gemas.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-300 font-bold">
              ${pokedollars.toLocaleString('pt-BR')}
            </span>
            <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 font-bold">
              💎 {gems}
            </span>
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

        {/* Celebratory Result Banner */}
        {hatchedOrRevived && (
          <div className="mx-4 mt-3 rounded-2xl bg-gradient-to-r from-emerald-950/90 via-slate-900 to-amber-950/80 border-2 border-emerald-400/70 p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img
                src={hatchedOrRevived.pk.sprite}
                alt={hatchedOrRevived.pk.name}
                className="w-14 h-14 object-contain bg-slate-950 rounded-xl border border-emerald-500/40 p-1"
              />
              <div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="font-display font-bold text-sm text-white">
                    {hatchedOrRevived.pk.name} Nv.{hatchedOrRevived.pk.level}
                  </span>
                  {hatchedOrRevived.pk.shiny && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/25 text-amber-300 font-bold">
                      ★ SHINY!
                    </span>
                  )}
                </div>
                <p className="text-xs text-emerald-200 mt-0.5">{hatchedOrRevived.note}</p>
                <p className="text-[10px] text-slate-300 font-mono mt-0.5">
                  Natureza: {NATURES[hatchedOrRevived.pk.nature]?.label || hatchedOrRevived.pk.nature} · IVs:{' '}
                  {hatchedOrRevived.pk.ivs.hp}/{hatchedOrRevived.pk.ivs.atk}/{hatchedOrRevived.pk.ivs.def}/
                  {hatchedOrRevived.pk.ivs.spa}/{hatchedOrRevived.pk.ivs.spd}/{hatchedOrRevived.pk.ivs.spe}
                </p>
              </div>
            </div>
            <button
              onClick={() => setHatchedOrRevived(null)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer shrink-0"
            >
              OK
            </button>
          </div>
        )}

        {/* CONTENT BY MODE */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4">
          {/* DAYCARE MODE */}
          {mode === 'daycare' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Parent Selector List */}
              <div className="lg:col-span-5 bg-slate-950/60 border border-slate-800 rounded-2xl p-3 flex flex-col max-h-[60vh]">
                <div className="flex gap-1.5 mb-2">
                  <button
                    onClick={() => setActiveSlot('A')}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      activeSlot === 'A'
                        ? 'bg-pink-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    Escolher Pai / Mãe A
                  </button>
                  <button
                    onClick={() => setActiveSlot('B')}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      activeSlot === 'B'
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    Escolher Pai / Mãe B
                  </button>
                </div>
                <div className="relative mb-2">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    value={breedSearch}
                    onChange={(e) => setBreedSearch(e.target.value)}
                    placeholder="Buscar na Equipe ou PC Box..."
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-pink-400"
                  />
                </div>
                <div className="flex-1 overflow-y-auto space-y-1.5">
                  {filteredMons.map((pk) => {
                    const isA = pk.uid === parentAUid;
                    const isB = pk.uid === parentBUid;
                    return (
                      <button
                        key={pk.uid}
                        onClick={() => {
                          sound.playClick();
                          if (activeSlot === 'A') setParentAUid(pk.uid);
                          else setParentBUid(pk.uid);
                        }}
                        className={`w-full p-2 rounded-xl border flex items-center gap-2.5 text-left cursor-pointer ${
                          isA
                            ? 'bg-pink-950/40 border-pink-400'
                            : isB
                            ? 'bg-sky-950/40 border-sky-400'
                            : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <img src={pk.sprite} alt={pk.name} className="w-9 h-9 object-contain" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-xs text-white truncate">
                              {pk.name} {pk.shiny ? '★' : ''}
                            </span>
                            {isA && <span className="text-[10px] font-bold text-pink-300">SLOT A</span>}
                            {isB && <span className="text-[10px] font-bold text-sky-300">SLOT B</span>}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            Nv.{pk.level} · {pk.nature} · IVs:{pk.ivs.hp}/{pk.ivs.atk}/{pk.ivs.def}/{pk.ivs.spa}/
                            {pk.ivs.spd}/{pk.ivs.spe}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Breeding Chamber Preview */}
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { label: 'Pai / Mãe A (Define Natureza 50% & Espécie)', pk: parentA, border: 'border-pink-500/40' },
                    { label: 'Pai / Mãe B (Parceiro / Ditto)', pk: parentB, border: 'border-sky-500/40' },
                  ].map((slot) => (
                    <div
                      key={slot.label}
                      className={`bg-slate-950/80 border ${slot.border} rounded-2xl p-3.5 min-h-[120px] flex items-center gap-3`}
                    >
                      {slot.pk ? (
                        <>
                          <img src={slot.pk.sprite} alt={slot.pk.name} className="w-14 h-14 object-contain" />
                          <div className="min-w-0">
                            <div className="text-[10px] text-slate-400">{slot.label}</div>
                            <div className="font-bold text-sm text-white flex items-center gap-1">
                              {slot.pk.name} {slot.pk.shiny && <Sparkles className="w-3.5 h-3.5 text-amber-400" />}
                            </div>
                            <div className="text-[11px] text-slate-300">
                              {slot.pk.nature} · {slot.pk.ability}
                            </div>
                            <div className="flex gap-1 mt-1">
                              {slot.pk.types.filter(Boolean).map((t) => (
                                <span
                                  key={t}
                                  className="text-[9px] px-1.5 py-0.5 rounded font-bold text-white"
                                  style={{ backgroundColor: TYPE_COLORS[t!] }}
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          </div>
                        </>
                      ) : (
                        <div className="text-xs text-slate-500">{slot.label} — Selecione ao lado</div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Egg Forecast */}
                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold text-sm text-white flex items-center gap-2">
                      <Heart className="w-4 h-4 text-pink-400" /> Previsão do Ovo
                    </span>
                    <span className="text-xs font-mono text-amber-300 font-bold">Taxa: ${BREED_COST.toLocaleString('pt-BR')}</span>
                  </div>

                  {breedCheck.ok && previewBabySpecies ? (
                    <div className="flex flex-wrap items-center justify-between gap-4 bg-emerald-950/25 border border-emerald-500/35 rounded-xl p-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={previewBabySpecies.sprite}
                          alt={previewBabySpecies.name}
                          className="w-14 h-14 object-contain"
                        />
                        <div>
                          <div className="text-xs font-bold text-emerald-300">
                            Compatíveis! O Ovo chocará:
                          </div>
                          <div className="font-display font-bold text-base text-white">
                            {previewBabySpecies.name} (Nv. 1)
                          </div>
                          <div className="text-[11px] text-slate-300">
                            Herda 3 IVs dos pais · +1 Egg Move compatível · Chance Shiny aumentada!
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={handleBreedAndHatch}
                        disabled={pokedollars < BREED_COST}
                        className="px-4 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 disabled:opacity-40 text-white font-bold text-xs cursor-pointer disabled:cursor-not-allowed"
                      >
                        🥚 Gerar & Chocar Ovo (${BREED_COST.toLocaleString('pt-BR')})
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs text-rose-300 bg-rose-950/30 border border-rose-500/35 rounded-xl p-3">
                      {breedCheck.reason}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* FOSSIL REVIVER MODE */}
          {mode === 'fossil_reviver' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {FOSSIL_CATALOG.map((entry) => {
                const sp = POKEMON_SPECIES.find((s) => s.id === entry.speciesId);
                const oreCount = inventory.find((i) => i.id === entry.discountOreId)?.count || 0;
                const canCash = pokedollars >= entry.cashPrice;
                const canDiscount = gems >= entry.gemDiscountPrice && oreCount >= 1;
                if (!sp) return null;

                return (
                  <div
                    key={entry.id}
                    className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <img
                        src={sp.sprite}
                        alt={sp.name}
                        className="w-16 h-16 object-contain bg-slate-900 rounded-xl border border-slate-800 p-1 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display font-bold text-sm text-white">
                            {entry.fossilName} → {sp.name}
                          </h3>
                          <span className="text-[11px] font-mono text-amber-300 font-bold">Nv.{entry.level}</span>
                        </div>
                        <div className="text-[10px] text-slate-400">{entry.regionLabel}</div>
                        <div className="flex gap-1 mt-1">
                          {sp.types.filter(Boolean).map((t) => (
                            <span
                              key={t}
                              className="text-[9px] px-1.5 py-0.5 rounded font-bold text-white"
                              style={{ backgroundColor: TYPE_COLORS[t!] }}
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                        <p className="text-[11px] text-slate-300 mt-1.5">{entry.description}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-800/80">
                      <button
                        onClick={() => handleReviveFossil(entry, 'cash')}
                        disabled={!canCash}
                        className="py-2 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 disabled:opacity-40 border border-amber-500/40 text-amber-200 text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
                      >
                        Reviver ${entry.cashPrice.toLocaleString('pt-BR')}
                      </button>
                      <button
                        onClick={() => handleReviveFossil(entry, 'gems_ore')}
                        disabled={!canDiscount}
                        className="py-2 px-3 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/35 disabled:opacity-40 border border-cyan-500/40 text-cyan-200 text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed"
                      >
                        💎 {entry.gemDiscountPrice} + 1× {entry.discountOreName} ({oreCount})
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* RELIC BUYER MODE */}
          {mode === 'relic_buyer' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {relicItems.map((it) => {
                const p = RELIC_BUY_PRICES[it.id];
                return (
                  <div
                    key={it.id}
                    className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                        <ItemIcon itemId={it.id} className="w-8 h-8" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-bold text-sm text-white truncate">{it.name}</h3>
                          <span className="text-xs font-mono font-bold text-emerald-300">
                            Na Mochila: {it.count}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">{it.description}</p>
                        <div className="text-[11px] text-slate-300 font-mono mt-1">
                          Cotação: ${p.cashPrice.toLocaleString('pt-BR')}/un · 💎 {p.gemPrice}/un
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-800/80">
                      <button
                        onClick={() => handleSellRelic(it, 1, 'cash')}
                        disabled={it.count < 1}
                        className="py-1.5 px-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 disabled:opacity-35 border border-amber-500/40 text-amber-200 text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed"
                      >
                        Vender 1 (${p.cashPrice.toLocaleString('pt-BR')})
                      </button>
                      <button
                        onClick={() => handleSellRelic(it, it.count, 'cash')}
                        disabled={it.count < 1}
                        className="py-1.5 px-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 disabled:opacity-35 border border-emerald-500/40 text-emerald-200 text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed"
                      >
                        Vender Tudo ({it.count})
                      </button>
                      <button
                        onClick={() => handleSellRelic(it, 1, 'gems')}
                        disabled={it.count < 1}
                        className="py-1.5 px-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 disabled:opacity-35 border border-cyan-500/40 text-cyan-200 text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed"
                      >
                        1 → 💎 {p.gemPrice}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
