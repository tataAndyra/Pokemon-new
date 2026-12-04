import React, { useState, useEffect } from 'react';
import { PokemonInstance, Item, StatBlock } from '../types/game';
import { POKEMON_SPECIES } from '../data/pokemonData';
import { calculateStats, expForNextLevel, TYPE_COLORS } from '../data/typeChart';
import { levelUpWithCandy, evolvePokemonInstance } from '../utils/progression';
import { BERRY_MAP, applyBerryOutOfBattle } from '../utils/berries';
import { POKEMON_RARITY_META } from '../utils/rarity';
import { sound } from '../utils/audio';
import { Users, ArrowUpCircle, Monitor, Search, X, Trash2, RotateCcw, Check } from 'lucide-react';
import { ItemIcon } from './ItemIcon';

const EV_RESET_COST = 500;
const EV_STAT_KEYS: (keyof StatBlock)[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

interface Props {
  mode: 'team' | 'pc';
  party: PokemonInstance[];
  pcBox: PokemonInstance[];
  inventory: Item[];
  pokedollars?: number;
  onSpendPokedollars?: (amount: number) => void;
  onSetParty: (newParty: PokemonInstance[]) => void;
  onSetPcBox: (newBox: PokemonInstance[]) => void;
  onConsumeItem: (itemId: string) => void;
  onGrantItem: (itemId: string, qty: number) => void;
  onRegisterCaughtSpecies?: (speciesIds: number[]) => void;
  addNotification: (msg: string) => void;
  onClose: () => void;
}

function sumStats(block: StatBlock): number {
  return block.hp + block.atk + block.def + block.spa + block.spd + block.spe;
}

export const TeamPC: React.FC<Props> = ({
  mode,
  party,
  pcBox,
  inventory,
  pokedollars = 0,
  onSpendPokedollars,
  onSetParty,
  onSetPcBox,
  onConsumeItem,
  onGrantItem,
  onRegisterCaughtSpecies,
  addNotification,
  onClose,
}) => {
  const [selectedUid, setSelectedUid] = useState<string>(
    mode === 'pc' && pcBox[0] ? pcBox[0].uid : party[0]?.uid || ''
  );
  const [pcSearch, setPcSearch] = useState('');
  const [confirmReleasePk, setConfirmReleasePk] = useState<PokemonInstance | null>(null);
  const selected = party.find((p) => p.uid === selectedUid) || pcBox.find((p) => p.uid === selectedUid) || party[0];
  const [draftEvs, setDraftEvs] = useState<StatBlock>(() =>
    selected ? { ...selected.evs } : { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }
  );

  useEffect(() => {
    if (selected) {
      setDraftEvs({ ...selected.evs });
    }
  }, [
    selected?.uid,
    selected?.evs.hp,
    selected?.evs.atk,
    selected?.evs.def,
    selected?.evs.spa,
    selected?.evs.spd,
    selected?.evs.spe,
  ]);

  const filteredPcBox = pcBox.filter((p) =>
    p.name.toLowerCase().includes(pcSearch.trim().toLowerCase())
  );

  const updatePokemon = (updated: PokemonInstance) => {
    onSetParty(party.map((p) => (p.uid === updated.uid ? updated : p)));
    onSetPcBox(pcBox.map((p) => (p.uid === updated.uid ? updated : p)));
  };

  const applyEvsToPokemon = (pk: PokemonInstance, nextEvs: StatBlock): PokemonInstance => {
    const sp = POKEMON_SPECIES.find((s) => s.id === pk.speciesId);
    if (!sp) return pk;
    const clampedEvs: StatBlock = {
      hp: Math.max(0, Math.min(252, Math.floor(nextEvs.hp || 0))),
      atk: Math.max(0, Math.min(252, Math.floor(nextEvs.atk || 0))),
      def: Math.max(0, Math.min(252, Math.floor(nextEvs.def || 0))),
      spa: Math.max(0, Math.min(252, Math.floor(nextEvs.spa || 0))),
      spd: Math.max(0, Math.min(252, Math.floor(nextEvs.spd || 0))),
      spe: Math.max(0, Math.min(252, Math.floor(nextEvs.spe || 0))),
    };
    const nextStats = calculateStats(sp, pk.level, pk.ivs, clampedEvs, pk.nature);
    const wasFullHp = pk.stats.hp >= pk.stats.maxHp;
    const nextHp =
      pk.stats.hp <= 0
        ? 0
        : wasFullHp
        ? nextStats.maxHp
        : Math.max(1, Math.min(nextStats.maxHp, pk.stats.hp));
    return {
      ...pk,
      evs: clampedEvs,
      stats: { ...nextStats, hp: nextHp },
    };
  };

  const adjustDraftEv = (stat: keyof StatBlock, delta: number) => {
    if (!selected) return;
    setDraftEvs((prev) => {
      const savedFloor = selected.evs[stat];
      const currentTotal = sumStats(prev);
      const currentVal = prev[stat];
      if (delta > 0) {
        const roomInStat = Math.max(0, 252 - currentVal);
        const roomInTotal = Math.max(0, 510 - currentTotal);
        const add = Math.min(delta, roomInStat, roomInTotal);
        if (add <= 0) return prev;
        sound.playClick();
        return { ...prev, [stat]: currentVal + add };
      } else {
        const nextVal = Math.max(savedFloor, currentVal + delta);
        if (nextVal === currentVal) return prev;
        sound.playClick();
        return { ...prev, [stat]: nextVal };
      }
    });
  };

  const handleSaveDraftEvs = () => {
    if (!selected) return;
    const hasChanges = EV_STAT_KEYS.some((k) => draftEvs[k] !== selected.evs[k]);
    if (!hasChanges) return;
    sound.playBadge();
    const updated = applyEvsToPokemon(selected, draftEvs);
    updatePokemon(updated);
    addNotification(`📊 EVs distribuídos em ${selected.name} (${sumStats(updated.evs)}/510)!`);
  };

  const handleResetEvs = () => {
    if (!selected) return;
    const savedTotal = sumStats(selected.evs);
    if (savedTotal <= 0) {
      setDraftEvs({ hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });
      addNotification(`${selected.name} já está com todos os EVs zerados.`);
      return;
    }
    if (!onSpendPokedollars || pokedollars < EV_RESET_COST) {
      sound.playHit();
      addNotification(
        `Moedas insuficientes! São necessárias $${EV_RESET_COST} para resetar os EVs.`
      );
      return;
    }
    sound.playHeal();
    onSpendPokedollars(EV_RESET_COST);
    const zeroEvs: StatBlock = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
    const updated = applyEvsToPokemon(selected, zeroEvs);
    setDraftEvs(zeroEvs);
    updatePokemon(updated);
    addNotification(
      `🔄 EVs de ${selected.name} resetados para 0! (-$${EV_RESET_COST} moedas)`
    );
  };

  const releaseFromPc = (pk: PokemonInstance) => {
    if (!pcBox.some((p) => p.uid === pk.uid)) return;
    sound.playClick();
    if (pk.heldItem) {
      onGrantItem(pk.heldItem, 1);
    }
    const nextBox = pcBox.filter((p) => p.uid !== pk.uid);
    onSetPcBox(nextBox);
    if (selected?.uid === pk.uid) {
      setSelectedUid(nextBox[0]?.uid || party[0]?.uid || '');
    }
    setConfirmReleasePk(null);
    addNotification(
      pk.heldItem
        ? `🗑️ ${pk.name} foi descartado da Box (item equipado devolvido à mochila).`
        : `🗑️ ${pk.name} foi removido da Box do PC.`
    );
  };

  const makeLead = (uid: string) => {
    const idx = party.findIndex((p) => p.uid === uid);
    if (idx <= 0) return;
    sound.playClick();
    const copy = [...party];
    const [picked] = copy.splice(idx, 1);
    copy.unshift(picked);
    onSetParty(copy);
  };

  const moveToPc = (pk: PokemonInstance) => {
    if (party.length <= 1) {
      addNotification('Você precisa manter pelo menos 1 Pokémon na equipe ativa!');
      return;
    }
    sound.playClick();
    const nextParty = party.filter((p) => p.uid !== pk.uid);
    onSetParty(nextParty);
    onSetPcBox([...pcBox, pk]);
    setSelectedUid(nextParty[0].uid);
  };

  const moveToParty = (pk: PokemonInstance) => {
    if (party.length >= 6) {
      addNotification('Sua equipe ativa já tem 6 Pokémon! Envie um para o PC antes.');
      return;
    }
    sound.playClick();
    onSetPcBox(pcBox.filter((p) => p.uid !== pk.uid));
    onSetParty([...party, pk]);
  };

  const equipHeldItem = (itemId: string) => {
    if (!selected) return;
    const item = inventory.find((i) => i.id === itemId);
    if (!item || item.count <= 0) return;
    if (selected.heldItem === itemId) return;

    sound.playClick();
    if (selected.heldItem) {
      onGrantItem(selected.heldItem, 1);
    }
    onConsumeItem(itemId);
    updatePokemon({ ...selected, heldItem: itemId });
    addNotification(`${item.icon} ${item.name} equipado em ${selected.name}!`);
  };

  const unequipHeldItem = () => {
    if (!selected || !selected.heldItem) return;
    const old = inventory.find((i) => i.id === selected.heldItem);
    sound.playClick();
    onGrantItem(selected.heldItem, 1);
    updatePokemon({ ...selected, heldItem: undefined });
    addNotification(`Item ${old?.name || selected.heldItem} removido de ${selected.name}.`);
  };

  const handleManualEvolve = () => {
    if (!selected) return;
    const sp = POKEMON_SPECIES.find((s) => s.id === selected.speciesId);
    if (!sp?.evolvesTo || selected.level < sp.evolvesTo.level) return;
    const evoTarget = POKEMON_SPECIES.find((s) => s.id === sp.evolvesTo!.speciesId);
    if (!evoTarget) return;

    sound.playBadge();
    const evolved = evolvePokemonInstance(selected, evoTarget);
    updatePokemon(evolved);
    onRegisterCaughtSpecies?.([evoTarget.id]);
    addNotification(`✨ Incrível! ${selected.name} evoluiu para ${evoTarget.name}!`);
  };

  const applyItem = (itemId: string) => {
    if (!selected) return;
    const item = inventory.find((i) => i.id === itemId);
    if (!item || item.count <= 0) return;
    const sp = POKEMON_SPECIES.find((s) => s.id === selected.speciesId);
    if (!sp) return;

    if (itemId === 'abilitypatch') {
      if (selected.isHiddenAbility) {
        addNotification(`${selected.name} já possui sua Hidden Ability (${selected.ability})!`);
        return;
      }
      sound.playShiny();
      onConsumeItem(itemId);
      updatePokemon({ ...selected, ability: sp.hiddenAbility, isHiddenAbility: true });
      addNotification(`🧬 ${selected.name} desbloqueou a Hidden Ability: ${sp.hiddenAbility}!`);
    } else if (itemId === 'bottlecap') {
      sound.playShiny();
      onConsumeItem(itemId);
      const maxIvs: StatBlock = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
      const nextStats = calculateStats(sp, selected.level, maxIvs, selected.evs, selected.nature);
      updatePokemon({
        ...selected,
        ivs: maxIvs,
        stats: {
          ...nextStats,
          hp: selected.stats.hp > 0 ? Math.min(nextStats.maxHp, selected.stats.hp + (nextStats.maxHp - selected.stats.maxHp)) : 0,
        },
      });
      addNotification(`👑 Todos os IVs de ${selected.name} foram maximizados para 31/31!`);
    } else if (itemId === 'rarecandy') {
      if (selected.level >= 100) {
        addNotification(`${selected.name} já está no nível máximo (Nv.100)!`);
        return;
      }
      sound.playBadge();
      onConsumeItem(itemId);
      const result = levelUpWithCandy(selected);
      updatePokemon(result.pokemon);
      if (result.evolvedIds.length > 0) {
        onRegisterCaughtSpecies?.(result.evolvedIds);
      }
      result.notifications.forEach((msg) => addNotification(msg));
    } else if (itemId === 'protein' || itemId === 'calcium' || itemId === 'carbos') {
      const statKey: keyof StatBlock = itemId === 'protein' ? 'atk' : itemId === 'calcium' ? 'spa' : 'spe';
      const totalEvs = Object.values(selected.evs).reduce((a, b) => a + b, 0);
      if (totalEvs >= 510 || selected.evs[statKey] >= 252) {
        addNotification('Limite de EVs atingido para este Pokémon ou atributo!');
        return;
      }
      sound.playClick();
      onConsumeItem(itemId);
      const inc = Math.min(10, 252 - selected.evs[statKey], 510 - totalEvs);
      const nextEvs = { ...selected.evs, [statKey]: selected.evs[statKey] + inc };
      const nextStats = calculateStats(sp, selected.level, selected.ivs, nextEvs, selected.nature);
      updatePokemon({
        ...selected,
        evs: nextEvs,
        stats: { ...nextStats, hp: Math.min(nextStats.maxHp, selected.stats.hp) },
      });
      addNotification(`💪 +${inc} EV em ${statKey.toUpperCase()} aplicado em ${selected.name}!`);
    } else if (item.category === 'berry') {
      const res = applyBerryOutOfBattle(selected, itemId);
      if (!res.changed) {
        addNotification(res.message);
        return;
      }
      sound.playHeal();
      onConsumeItem(itemId);
      updatePokemon(res.pokemon);
      if (res.evolvedIds.length > 0) {
        onRegisterCaughtSpecies?.(res.evolvedIds);
      }
      addNotification(res.message);
    }
  };

  const usefulItems = inventory.filter(
    (i) => ['abilitypatch', 'bottlecap', 'rarecandy', 'protein', 'calcium', 'carbos'].includes(i.id) && i.count > 0
  );
  const ownedBerries = inventory.filter((i) => i.category === 'berry' && i.count > 0);
  const heldOptions = inventory.filter((i) => {
    if (i.count <= 0) return false;
    if (i.category === 'held') return true;
    const berry = BERRY_MAP[i.id];
    return Boolean(
      berry && (berry.resistType || i.id === 'sitrusberry' || i.id === 'oranberry' || i.id === 'lumberry')
    );
  });
  const hasBracelet = (inventory.find((i) => i.id === 'megabracelet')?.count || 0) > 0;
  const selectedHeldObj = selected?.heldItem ? inventory.find((i) => i.id === selected.heldItem) : undefined;
  const selectedSpecies = selected ? POKEMON_SPECIES.find((s) => s.id === selected.speciesId) : undefined;
  const selectedEvoTarget = selectedSpecies?.evolvesTo
    ? POKEMON_SPECIES.find((s) => s.id === selectedSpecies.evolvesTo!.speciesId)
    : undefined;
  const canManualEvolve = Boolean(
    selected && selectedSpecies?.evolvesTo && selectedEvoTarget && selected.level >= selectedSpecies.evolvesTo.level
  );
  const selectedRarity = selectedSpecies ? POKEMON_RARITY_META[selectedSpecies.rarity] : undefined;
  const expCap = selected ? Math.max(1, selected.expToNext || expForNextLevel(selected.level)) : 100;
  const expPct = selected ? (selected.level >= 100 ? 100 : Math.min(100, Math.round((selected.exp / expCap) * 100))) : 0;

  const isSelectedInPc = Boolean(selected && pcBox.some((p) => p.uid === selected.uid));
  const savedEvTotal = selected ? sumStats(selected.evs) : 0;
  const draftEvTotal = sumStats(draftEvs);
  const hasPendingEvDraft = Boolean(
    selected && EV_STAT_KEYS.some((k) => draftEvs[k] !== selected.evs[k])
  );
  const previewStats =
    selected && selectedSpecies
      ? calculateStats(selectedSpecies, selected.level, selected.ivs, draftEvs, selected.nature)
      : selected?.stats;

  return (
    <div className="fixed inset-0 bg-slate-950/85 z-40 flex items-center justify-center p-4">
      <div className="relative bg-slate-900 border border-slate-700 rounded-2xl max-w-6xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            {mode === 'pc' ? (
              <Monitor className="w-5 h-5 text-cyan-400" />
            ) : (
              <Users className="w-5 h-5 text-amber-400" />
            )}
            <div>
              <h2 className="font-display font-bold text-lg text-white">
                {mode === 'pc' ? 'PC do Centro Pokémon · Armazenamento' : 'Equipe Ativa'}
              </h2>
              <p className="text-xs text-slate-400">
                {mode === 'pc'
                  ? `Gerencie a Box (${pcBox.length} guardados), guarde, traga ou descarte na lixeira`
                  : 'Gerencie IVs, distribuição livre de EVs, Itens Equipados e ordem da equipe'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono font-bold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-lg">
              ${pokedollars.toLocaleString()}
            </span>
            <button onClick={onClose} className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Party & PC */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                Equipe Ativa ({party.length}/6)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {party.map((p, idx) => {
                  const held = p.heldItem ? inventory.find((i) => i.id === p.heldItem) : undefined;
                  return (
                    <div
                      key={p.uid}
                      onClick={() => { sound.playClick(); setSelectedUid(p.uid); }}
                      className={`p-3.5 rounded-xl border cursor-pointer transition flex items-center gap-3 ${
                        selected?.uid === p.uid ? 'bg-red-600/15 border-amber-400' : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <img src={p.sprite} alt={p.name} referrerPolicy="no-referrer" className="w-14 h-14 object-contain" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sm text-white truncate">
                            {idx === 0 ? '★ ' : ''}{p.shiny ? <span className="inline-flex items-center justify-center px-1 py-0.2 text-[10px] font-black text-amber-300 bg-amber-500/20 border border-amber-400/40 rounded mr-1">S</span> : ''}{p.name}
                          </span>
                          <span className="text-xs font-mono text-slate-400">Nv.{p.level}</span>
                        </div>
                        <div className="text-[11px] font-mono text-emerald-400 flex items-center gap-2">
                          <span>{p.stats.hp}/{p.stats.maxHp} HP</span>
                          {held && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-amber-300 bg-amber-500/15 px-1.5 py-0.5 rounded border border-amber-500/30">
                              <ItemIcon itemId={held.id} className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>
                        <div className="flex gap-1 mt-1">
                          {p.types.map((t) => (
                            <span key={t} className="text-[10px] px-1.5 py-0.5 rounded text-white font-bold" style={{ backgroundColor: TYPE_COLORS[t!] }}>
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {mode === 'pc' ? (
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                    Box do PC · Pokémon Capturados ({pcBox.length})
                  </h3>
                  {pcBox.length > 0 && (
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={pcSearch}
                        onChange={(e) => setPcSearch(e.target.value)}
                        placeholder="Buscar na Box..."
                        className="bg-slate-950 border border-slate-700 rounded-lg pl-8 pr-3 py-1 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {filteredPcBox.map((p) => (
                    <div
                      key={p.uid}
                      onClick={() => { sound.playClick(); setSelectedUid(p.uid); }}
                      className={`relative group p-2.5 rounded-xl border cursor-pointer flex flex-col items-center text-center transition ${
                        selected?.uid === p.uid ? 'bg-cyan-500/15 border-cyan-400' : 'bg-slate-950/60 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <button
                        type="button"
                        title={`Enviar ${p.name} para a lixeira`}
                        aria-label={`Enviar ${p.name} para a lixeira`}
                        onClick={(e) => {
                          e.stopPropagation();
                          sound.playClick();
                          setConfirmReleasePk(p);
                        }}
                        className="absolute top-1.5 right-1.5 p-1 rounded-md bg-slate-900/90 hover:bg-rose-600 text-slate-400 hover:text-white border border-slate-700/80 hover:border-rose-400 transition opacity-80 group-hover:opacity-100 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <img src={p.sprite} alt={p.name} referrerPolicy="no-referrer" className="w-12 h-12 object-contain" />
                      <span className="text-xs font-bold text-white truncate w-full flex items-center justify-center">{p.shiny ? <span className="inline-flex items-center justify-center px-1 py-0.2 text-[9px] font-black text-amber-300 bg-amber-500/20 border border-amber-400/40 rounded mr-1">S</span> : ''}{p.name}</span>
                      <span className="text-[10px] font-mono text-slate-400">Nv.{p.level}</span>
                    </div>
                  ))}
                  {pcBox.length === 0 ? (
                    <div className="col-span-full py-6 text-center text-xs text-slate-500 bg-slate-950/50 rounded-xl border border-slate-800">
                      Sua Box do PC está vazia. Capture Pokémon na grama alta ou guarde membros da equipe aqui!
                    </div>
                  ) : filteredPcBox.length === 0 ? (
                    <div className="col-span-full py-6 text-center text-xs text-slate-500 bg-slate-950/50 rounded-xl border border-slate-800">
                      Nenhum Pokémon encontrado para &ldquo;{pcSearch}&rdquo;.
                    </div>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="bg-slate-950/70 border border-cyan-500/30 rounded-xl p-3.5 flex items-center gap-3">
                <Monitor className="w-5 h-5 text-cyan-400 shrink-0" />
                <div className="text-xs text-slate-300">
                  <span className="font-bold text-cyan-300">Box do PC ({pcBox.length} guardados):</span>{' '}
                  Entre em qualquer Centro Pokémon e acesse o terminal <strong>PC</strong> à direita do balcão para ver todos os capturados, guardar, retirar ou liberar Pokémon na lixeira.
                </div>
              </div>
            )}
          </div>

          {/* Right: Detailed IV/EV, Held Item & Training */}
          <div className="lg:col-span-5 bg-slate-950/80 border border-slate-800 rounded-2xl p-5 flex flex-col gap-4">
            {selected ? (
              <>
                <div className="flex items-center gap-4 border-b border-slate-800 pb-4">
                  <img src={selected.sprite} alt={selected.name} referrerPolicy="no-referrer" className="w-20 h-20 object-contain shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display font-bold text-xl text-white truncate">
                        {selected.shiny ? <span className="inline-flex items-center justify-center px-1.5 py-0.2 text-xs font-black text-amber-300 bg-amber-500/20 border border-amber-400/40 rounded mr-1.5">S</span> : ''}{selected.name}
                      </h3>
                      {selectedRarity && (
                        <span className={`text-[10px] font-mono font-bold shrink-0 ${selectedRarity.textColor}`}>
                          {selectedRarity.label}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-amber-400 font-semibold">
                      Nv.{selected.level} · Natureza {selected.nature}
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">
                      Habilidade: <span className="font-semibold text-cyan-300">{selected.ability}</span>
                      {selected.isHiddenAbility && <span className="ml-1 text-amber-400 font-bold">(Oculta)</span>}
                    </div>
                    <div className="mt-2">
                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1 tabular-nums">
                        <span>EXP</span>
                        <span>{selected.level >= 100 ? 'MÁX (Nv.100)' : `${selected.exp} / ${expCap} (${expPct}%)`}</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-300"
                          style={{ width: `${expPct}%` }}
                        />
                      </div>
                    </div>
                    {selectedSpecies?.evolvesTo && selectedEvoTarget && (
                      <div className="mt-2 flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[11px] font-mono text-emerald-300">
                          Evolui no Nv.{selectedSpecies.evolvesTo.level} → {selectedEvoTarget.name}
                        </span>
                        {canManualEvolve && (
                          <button
                            onClick={handleManualEvolve}
                            className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            <ArrowUpCircle className="w-3.5 h-3.5" /> Evoluir agora
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Held Item Slot */}
                <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-300 uppercase">Item Equipado (Held Item)</span>
                    {selectedHeldObj ? (
                      <button
                        onClick={unequipHeldItem}
                        className="text-[11px] font-semibold text-rose-300 hover:text-rose-200 cursor-pointer"
                      >
                        Desequipar
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-500">Nenhum</span>
                    )}
                  </div>
                  {selectedHeldObj && (
                    <div className="text-xs text-amber-300 font-semibold bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5 flex items-center gap-2">
                      <ItemIcon itemId={selectedHeldObj.id} className="w-4 h-4 shrink-0" />
                      <span>{selectedHeldObj.name}</span>
                    </div>
                  )}
                  {heldOptions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                      {heldOptions.map((it) => (
                        <button
                          key={it.id}
                          onClick={() => equipHeldItem(it.id)}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-[11px] font-semibold text-cyan-200 cursor-pointer flex items-center gap-1.5"
                        >
                          <ItemIcon itemId={it.id} className="w-4 h-4 shrink-0" />
                          <span>Equipar {it.name} ({it.count})</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {!hasBracelet && (
                    <div className="text-[10px] text-amber-400/90">
                      ⌚ Requer o <strong>Bracelete Mega & Z-Ring</strong> (aba Relíquias do Mercado) para ativar Mega/Z-Move em batalha.
                    </div>
                  )}
                </div>

                {/* Stats / IVs / Free EV Allocator + 500-coin EV Reset */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <div className="text-xs font-bold text-slate-300 uppercase">
                        Atributos, IVs e Distribuição de EVs
                      </div>
                      <div className="text-[11px] font-mono text-emerald-300 tabular-nums">
                        Total EVs: {draftEvTotal}/510 · Restantes: {Math.max(0, 510 - draftEvTotal)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleResetEvs}
                      disabled={savedEvTotal <= 0}
                      title="Zera todos os EVs salvos deste Pokémon por $500 moedas"
                      className="px-2.5 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 disabled:opacity-40 disabled:cursor-not-allowed border border-rose-500/40 text-rose-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Resetar EVs (${EV_RESET_COST})</span>
                    </button>
                  </div>

                  <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 flex flex-col gap-2 text-xs font-mono tabular-nums">
                    <div className="grid grid-cols-12 gap-1 text-[10px] text-slate-500 uppercase pb-1 border-b border-slate-800">
                      <span className="col-span-2">Stat</span>
                      <span className="col-span-2 text-right">Total</span>
                      <span className="col-span-1 text-right">IV</span>
                      <span className="col-span-2 text-right">EV</span>
                      <span className="col-span-5 text-right">Distribuir</span>
                    </div>
                    {EV_STAT_KEYS.map((k) => {
                      const statVal = previewStats
                        ? k === 'hp'
                          ? previewStats.maxHp
                          : previewStats[k]
                        : k === 'hp'
                        ? selected.stats.maxHp
                        : selected.stats[k];
                      const currentEv = draftEvs[k];
                      const savedFloor = selected.evs[k];
                      const canMinus = currentEv > savedFloor;
                      const canPlus = currentEv < 252 && draftEvTotal < 510;
                      return (
                        <div key={k} className="grid grid-cols-12 gap-1 items-center">
                          <span className="col-span-2 uppercase font-bold text-slate-300">{k}</span>
                          <span className="col-span-2 text-right text-white font-bold">{statVal}</span>
                          <span
                            className={`col-span-1 text-right ${
                              selected.ivs[k] === 31 ? 'text-amber-400 font-bold' : 'text-cyan-300'
                            }`}
                          >
                            {selected.ivs[k]}
                          </span>
                          <span
                            className={`col-span-2 text-right font-bold ${
                              currentEv !== savedFloor ? 'text-amber-300' : 'text-emerald-400'
                            }`}
                          >
                            {currentEv}
                          </span>
                          <div className="col-span-5 flex items-center justify-end gap-1">
                            <button
                              type="button"
                              disabled={!canMinus}
                              onClick={() => adjustDraftEv(k, -10)}
                              className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-[10px] text-slate-200 cursor-pointer disabled:cursor-not-allowed"
                            >
                              -10
                            </button>
                            <button
                              type="button"
                              disabled={!canMinus}
                              onClick={() => adjustDraftEv(k, -1)}
                              className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-[10px] text-slate-200 cursor-pointer disabled:cursor-not-allowed"
                            >
                              -1
                            </button>
                            <button
                              type="button"
                              disabled={!canPlus}
                              onClick={() => adjustDraftEv(k, 1)}
                              className="px-1.5 py-0.5 rounded bg-emerald-600/30 hover:bg-emerald-600/50 disabled:opacity-30 text-[10px] text-emerald-200 cursor-pointer disabled:cursor-not-allowed"
                            >
                              +1
                            </button>
                            <button
                              type="button"
                              disabled={!canPlus}
                              onClick={() => adjustDraftEv(k, 10)}
                              className="px-1.5 py-0.5 rounded bg-emerald-600/30 hover:bg-emerald-600/50 disabled:opacity-30 text-[10px] text-emerald-200 cursor-pointer disabled:cursor-not-allowed"
                            >
                              +10
                            </button>
                            <button
                              type="button"
                              disabled={!canPlus}
                              onClick={() => adjustDraftEv(k, 252)}
                              className="px-1.5 py-0.5 rounded bg-cyan-600/30 hover:bg-cyan-600/50 disabled:opacity-30 text-[10px] text-cyan-200 cursor-pointer disabled:cursor-not-allowed"
                            >
                              MAX
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {hasPendingEvDraft && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSaveDraftEvs}
                        className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition"
                      >
                        <Check className="w-4 h-4" /> Confirmar EVs ({draftEvTotal}/510)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setDraftEvs({ ...selected.evs });
                        }}
                        className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs cursor-pointer transition"
                      >
                        Desfazer
                      </button>
                    </div>
                  )}
                </div>

                {/* Training Items */}
                {usefulItems.length > 0 && (
                  <div>
                    <div className="text-xs font-bold text-slate-400 uppercase mb-2">Aplicar Item de Treinamento</div>
                    <div className="flex flex-wrap gap-2">
                      {usefulItems.map((it) => (
                        <button
                          key={it.id}
                          onClick={() => applyItem(it.id)}
                          className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-semibold text-white cursor-pointer flex items-center gap-1.5"
                        >
                          <ItemIcon itemId={it.id} className="w-4 h-4 shrink-0" />
                          <span>{it.name} ({it.count})</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Out-of-Battle Berries */}
                {ownedBerries.length > 0 && (
                  <div>
                    <div className="text-xs font-bold text-emerald-400 uppercase mb-2">Alimentar com Berry (HP / Status / EV / EXP)</div>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                      {ownedBerries.map((it) => (
                        <button
                          key={it.id}
                          onClick={() => applyItem(it.id)}
                          title={it.description}
                          className="px-2.5 py-1 bg-emerald-950/60 hover:bg-emerald-900/70 border border-emerald-700/60 rounded-lg text-[11px] font-semibold text-emerald-100 cursor-pointer flex items-center gap-1.5"
                        >
                          <ItemIcon itemId={it.id} className="w-4 h-4 shrink-0" />
                          <span>{it.name} ({it.count})</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Team/PC Swap & Trash Actions */}
                <div className="flex gap-2 pt-2 mt-auto">
                  {party.some((p) => p.uid === selected.uid) ? (
                    <>
                      {party[0]?.uid !== selected.uid && (
                        <button
                          onClick={() => makeLead(selected.uid)}
                          className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <ArrowUpCircle className="w-4 h-4" /> Tornar Líder
                        </button>
                      )}
                      {mode === 'pc' && party.length > 1 && (
                        <button
                          onClick={() => moveToPc(selected)}
                          className="flex-1 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl text-xs cursor-pointer"
                        >
                          Guardar no PC
                        </button>
                      )}
                    </>
                  ) : mode === 'pc' && isSelectedInPc ? (
                    <>
                      <button
                        onClick={() => moveToParty(selected)}
                        className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs cursor-pointer"
                      >
                        Trazer para Equipe Ativa
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setConfirmReleasePk(selected);
                        }}
                        className="px-4 py-2.5 bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-rose-200 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer transition"
                      >
                        <Trash2 className="w-4 h-4" /> Lixeira
                      </button>
                    </>
                  ) : null}
                </div>
              </>
            ) : null}
          </div>
        </div>

        {/* Inline Release Confirmation Modal inside TeamPC (no window.confirm) */}
        {confirmReleasePk && (
          <div className="absolute inset-0 bg-slate-950/85 z-20 flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-rose-500/50 rounded-2xl p-5 max-w-sm w-full shadow-2xl flex flex-col gap-3 text-center">
              <div className="flex items-center justify-center gap-2 text-rose-400 font-display font-bold text-base">
                <Trash2 className="w-5 h-5" />
                <span>Descartar Pokémon da Box?</span>
              </div>
              <div className="flex flex-col items-center gap-1 bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                <img
                  src={confirmReleasePk.sprite}
                  alt={confirmReleasePk.name}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 object-contain"
                />
                <div className="font-bold text-sm text-white">
                  {confirmReleasePk.shiny ? '✨ SHINY ' : ''}
                  {confirmReleasePk.name} (Nv.{confirmReleasePk.level})
                </div>
                {confirmReleasePk.shiny && (
                  <div className="text-[11px] font-bold text-amber-300">
                    Atenção: este Pokémon é SHINY!
                  </div>
                )}
                {confirmReleasePk.heldItem && (
                  <div className="text-[11px] text-cyan-300">
                    O item equipado será devolvido automaticamente à mochila.
                  </div>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Esta ação remove o Pokémon permanentemente da sua Box do PC.
              </p>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setConfirmReleasePk(null);
                  }}
                  className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => releaseFromPc(confirmReleasePk)}
                  className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Confirmar Lixeira
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

