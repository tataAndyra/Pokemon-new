import React, { useState, useEffect, useRef } from 'react';
import { PokemonInstance, Item, StatBlock, Move } from '../types/game';
import { POKEMON_SPECIES, VITAMIN_EV_STAT } from '../data/pokemonData';
import { ALTERNATE_FORM_META, calculateStats, expForNextLevel, NATURES, TYPE_COLORS, createPokemonInstance, createEggInstance } from '../data/typeChart';
import { applyAlternateForm } from '../utils/progression';
import { MEMORY_TYPES, PLATE_TYPES } from './BagInventory';
import { getAbilityDescription } from '../data/abilities';
import { getRelearnableMovesForPokemon } from '../data/pveServices';
import { levelUpWithCandy, evolvePokemonInstance, resolvePendingEvolution, applyFriendshipEvolution } from '../utils/progression';
import { BERRY_MAP, applyBerryOutOfBattle } from '../utils/berries';
import { POKEMON_RARITY_META } from '../utils/rarity';
import { sound } from '../utils/audio';
import { useUiLanguage } from '../utils/i18n';
import { itemDescription } from '../data/itemDescEn';
import { moveDescription } from '../data/moveDescEn';
import {
  Users,
  ArrowUpCircle,
  Monitor,
  Search,
  X,
  Trash2,
  RotateCcw,
  ChevronUp,
  ChevronDown,
  ArrowLeftRight,
  Swords,
  BarChart3,
  Backpack,
  Sparkles,
} from 'lucide-react';
import { ItemIcon } from './ItemIcon';

const EV_RESET_COST = 500;
const EV_STAT_KEYS: (keyof StatBlock)[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

type InspectorTab = 'moves' | 'stats' | 'items';

interface Props {
  mode: 'team' | 'pc';
  party: PokemonInstance[];
  pcBox: PokemonInstance[];
  inventory: Item[];
  pokedollars?: number;
  totalSteps?: number;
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

const CATEGORY_LABEL: Record<Move['category'], { label: string; cls: string }> = {
  physical: { label: 'Físico', cls: 'bg-orange-500/20 text-orange-300 border-orange-500/40' },
  special: { label: 'Especial', cls: 'bg-sky-500/20 text-sky-300 border-sky-500/40' },
  status: { label: 'Status', cls: 'bg-slate-600/30 text-slate-300 border-slate-500/40' },
};

export const TeamPC: React.FC<Props> = ({
  mode,
  party,
  pcBox,
  inventory,
  pokedollars = 0,
  totalSteps = 0,
  onSpendPokedollars,
  onSetParty,
  onSetPcBox,
  onConsumeItem,
  onGrantItem,
  onRegisterCaughtSpecies,
  addNotification,
  onClose,
}) => {
  const uiLang = useUiLanguage();
  const [selectedUid, setSelectedUid] = useState<string>(
    mode === 'pc' && pcBox[0] ? pcBox[0].uid : party[0]?.uid || ''
  );
  const [pcSearch, setPcSearch] = useState('');
  const [confirmReleasePk, setConfirmReleasePk] = useState<PokemonInstance | null>(null);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('moves');
  const [swapMoveSlotIdx, setSwapMoveSlotIdx] = useState<number | null>(null);
  const [mobilePane, setMobilePane] = useState<'list' | 'detail'>('list');
  const inspectorScrollRef = useRef<HTMLDivElement | null>(null);
  // Total de EVs REALMENTE ganhos (batalha/vitamina) por Pokémon nesta sessão do PC.
  // A redistribuição só move EVs desse total — nunca cria EV do nada.
  const earnedEvRef = useRef<Record<string, number>>({});

  const selected =
    party.find((p) => p.uid === selectedUid) ||
    pcBox.find((p) => p.uid === selectedUid) ||
    party[0] ||
    pcBox[0];

  // Flame Body/Magma Armor na equipe: ovos chocam 2x mais rápido (como no original).
  const flameBodyActive = party.some(
    (p) => !p.isEgg && p.stats.hp > 0 && (p.ability === 'Flame Body' || p.ability === 'Magma Armor')
  );

  useEffect(() => {
    setSwapMoveSlotIdx(null);
  }, [selected?.uid]);

  const handleSelectPokemon = (uid: string) => {
    sound.playClick();
    setSelectedUid(uid);
    setSwapMoveSlotIdx(null);
    setMobilePane('detail');
    if (inspectorScrollRef.current) {
      inspectorScrollRef.current.scrollTop = 0;
    }
  };

  const filteredPcBox = pcBox.filter((p) =>
    p.name.toLowerCase().includes(pcSearch.trim().toLowerCase())
  );

  const updatePokemon = (updated: PokemonInstance) => {
    onSetParty(party.map((p) => (p.uid === updated.uid ? updated : p)));
    onSetPcBox(pcBox.map((p) => (p.uid === updated.uid ? updated : p)));
  };

  // === MOVE REORDERING & SWAPPING ===
  const handleMoveReorder = (slotIndex: number, direction: -1 | 1) => {
    if (!selected) return;
    const targetIndex = slotIndex + direction;
    if (targetIndex < 0 || targetIndex >= selected.moves.length) return;
    sound.playClick();
    const nextMoves = [...selected.moves];
    const [picked] = nextMoves.splice(slotIndex, 1);
    nextMoves.splice(targetIndex, 0, picked);
    updatePokemon({ ...selected, moves: nextMoves });
  };

  const handleReplaceMoveSlot = (slotIndex: number, newMove: Move) => {
    if (!selected) return;
    const alreadyIndex = selected.moves.findIndex((m) => m.id === newMove.id);
    if (alreadyIndex >= 0 && alreadyIndex !== slotIndex) {
      // If user clicked a move already in another slot, swap positions directly
      const nextMoves = [...selected.moves];
      const temp = nextMoves[slotIndex];
      nextMoves[slotIndex] = nextMoves[alreadyIndex];
      nextMoves[alreadyIndex] = temp;
      sound.playClick();
      updatePokemon({ ...selected, moves: nextMoves });
      setSwapMoveSlotIdx(null);
      return;
    }
    sound.playBadge();
    const nextMoves = [...selected.moves];
    const freshMove: Move = { ...newMove, pp: newMove.maxPp };
    if (slotIndex >= nextMoves.length && nextMoves.length < 4) {
      nextMoves.push(freshMove);
    } else {
      nextMoves[slotIndex] = freshMove;
    }
    updatePokemon({ ...selected, moves: nextMoves });
    setSwapMoveSlotIdx(null);
    addNotification(uiLang === 'en' ? `✅  ${selected.name} equipped the move ${freshMove.name} in Slot ${slotIndex + 1}!` : `✅  ${selected.name} equipou o golpe ${freshMove.name} no Slot ${slotIndex + 1}!`);
  };

  // === EV DISTRIBUTION & RESET ===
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
    // Total canônico: nunca ultrapassa 510 (e nunca negativo). Garante que EV só vem de treino real.
    let evTotal = clampedEvs.hp + clampedEvs.atk + clampedEvs.def + clampedEvs.spa + clampedEvs.spd + clampedEvs.spe;
    if (evTotal > 510) {
      const keys = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;
      for (const k of keys) {
        if (evTotal <= 510) break;
        const cut = Math.min(clampedEvs[k], evTotal - 510);
        clampedEvs[k] -= cut;
        evTotal -= cut;
      }
    }
    const nextStats = calculateStats(sp, pk.level, pk.ivs, clampedEvs, pk.nature, undefined, pk.formId);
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

  const handleResetEvs = () => {
    if (!selected) return;
    const savedTotal = sumStats(selected.evs);
    if (savedTotal <= 0) {
      addNotification(uiLang === 'en' ? `${selected.name}'s EVs are already all zero.` : `${selected.name} já está com todos os EVs zerados.`);
      return;
    }
    if (!onSpendPokedollars || pokedollars < EV_RESET_COST) {
      sound.playHit();
      addNotification(
        uiLang === 'en' ? `Not enough coins! $${EV_RESET_COST} is required to reset EVs.` : `Moedas insuficientes! São necessárias $${EV_RESET_COST} para resetar os EVs.`
      );
      return;
    }
    sound.playHeal();
    earnedEvRef.current[selected.uid] = 0;
    onSpendPokedollars(EV_RESET_COST);
    const zeroEvs: StatBlock = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
    const updated = applyEvsToPokemon(selected, zeroEvs);
    updatePokemon(updated);
    addNotification(
      uiLang === 'en' ? `🔄 ${selected.name}'s EVs reset to 0! (-$${EV_RESET_COST} coins)` : `🔄 EVs de ${selected.name} resetados para 0! (-$${EV_RESET_COST} moedas)`
    );
  };

  // Redistribuição LIVRE de EVs acumulados (sem custo, sem precisar refazer do zero).
  // Respeita caps canônicos: 0..252 por atributo e 510 total. Apenas move EVs já ganhos em batalha/vitamina/berry.
  const getEarnedEvTotal = (pk: PokemonInstance): number => {
    const total = sumStats(pk.evs);
    const prev = earnedEvRef.current[pk.uid] ?? 0;
    const earned = Math.max(prev, total);
    earnedEvRef.current[pk.uid] = earned;
    return earned;
  };

  const handleAdjustEv = (k: keyof StatBlock, delta: number) => {
    if (!selected) return;
    const cur = selected.evs[k] || 0;
    const total = sumStats(selected.evs);
    let next = cur + delta;
    if (delta > 0) {
      // Pool = EVs ganhos que estão livres (earned - aplicado). Ex.: só 1 Magikarp morto = 1 livre, nunca 509.
      const pool = Math.max(0, getEarnedEvTotal(selected) - total);
      if (pool <= 0) {
        sound.playHit();
        addNotification(
          uiLang === 'en' ? `No free EVs to distribute to ${selected.name}: earn some in battle or take from another stat with -10.` : `Sem EVs livres para distribuir em ${selected.name}: ganhe em batalha ou tire de outro atributo com -10.`
        );
        return;
      }
      next = Math.min(252, cur + Math.min(delta, pool));
    } else {
      if (next < 0) next = 0;
    }
    if (next === cur) return;
    sound.playClick();
    const evs: StatBlock = { ...selected.evs, [k]: next };
    updatePokemon(applyEvsToPokemon(selected, evs));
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
        ? uiLang === 'en' ? `[x]  ${pk.name} was discarded from the Box (equipped item returned to your bag).` : `[x]  ${pk.name} foi descartado da Box (item equipado devolvido à mochila).`
        : uiLang === 'en' ? `[x]  ${pk.name} was removed from the PC Box.` : `[x]  ${pk.name} foi removido da Box do PC.`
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

  const reorderPartyMember = (uid: string, delta: -1 | 1) => {
    const idx = party.findIndex((p) => p.uid === uid);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= party.length) return;
    sound.playClick();
    const copy = [...party];
    const [picked] = copy.splice(idx, 1);
    copy.splice(target, 0, picked);
    onSetParty(copy);
  };

  const moveToPc = (pk: PokemonInstance) => {
    if (party.length <= 1) {
      addNotification(uiLang === 'en' ? 'You must keep at least 1 Pokémon on your active team!' : 'Você precisa manter pelo menos 1 Pokémon na equipe ativa!');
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
      addNotification(uiLang === 'en' ? 'Your active team already has 6 Pokémon! Send one to the PC first.' : 'Sua equipe ativa já tem 6 Pokémon! Envie um para o PC antes.');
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
    let equippedMon: PokemonInstance = { ...selected, heldItem: itemId };
    if (selected.speciesId === 412 && itemId === 'trashcloak') equippedMon = applyAlternateForm(equippedMon, ALTERNATE_FORM_META[10035] ?? null);
    else if (selected.speciesId === 412 && itemId === 'sandycloak') equippedMon = applyAlternateForm(equippedMon, ALTERNATE_FORM_META[10034] ?? null);
    else if (selected.speciesId === 413 && itemId === 'trashcloak') equippedMon = applyAlternateForm(equippedMon, ALTERNATE_FORM_META[10005] ?? null);
    else if (selected.speciesId === 413 && itemId === 'sandycloak') equippedMon = applyAlternateForm(equippedMon, ALTERNATE_FORM_META[10004] ?? null);
    else if (selected.speciesId === 487 && itemId === 'griseousorb') equippedMon = applyAlternateForm(equippedMon, ALTERNATE_FORM_META[10007] ?? null);
    else if (selected.speciesId === 773 && itemId in MEMORY_TYPES) equippedMon = { ...equippedMon, types: [MEMORY_TYPES[itemId]] };
    else if (selected.speciesId === 493 && itemId in PLATE_TYPES) equippedMon = { ...equippedMon, types: [PLATE_TYPES[itemId]] };
    updatePokemon(equippedMon);
    addNotification(uiLang === 'en' ? `${item.icon} ${item.name} equipped on ${selected.name}!` : `${item.icon} ${item.name} equipado em ${selected.name}!`);
  };

  const unequipHeldItem = () => {
    if (!selected || !selected.heldItem) return;
    const old = inventory.find((i) => i.id === selected.heldItem);
    const oldItemId = selected.heldItem;
    sound.playClick();
    onGrantItem(oldItemId, 1);
    let cleanedMon: PokemonInstance = { ...selected, heldItem: undefined };
    if (((selected.speciesId === 413 || selected.speciesId === 412) && (oldItemId === 'trashcloak' || oldItemId === 'sandycloak')) || (selected.speciesId === 487 && oldItemId === 'griseousorb')) {
      cleanedMon = applyAlternateForm(cleanedMon, null);
    } else if (selected.speciesId === 773 && oldItemId in MEMORY_TYPES) {
      cleanedMon = { ...cleanedMon, types: ['Normal'] };
    } else if (selected.speciesId === 493 && oldItemId in PLATE_TYPES) {
      cleanedMon = { ...cleanedMon, types: ['Normal'] };
    }
    updatePokemon(cleanedMon);
    addNotification(uiLang === 'en' ? `Item ${old?.name || selected.heldItem} removed from ${selected.name}.` : `Item ${old?.name || selected.heldItem} removido de ${selected.name}.`);
  };

  const handleManualEvolve = () => {
    if (!selected) return;
    const sp = POKEMON_SPECIES.find((s) => s.id === selected.speciesId);
    if (!sp?.evolvesTo) return;
    const method = sp.evolvesTo.method ?? 'level';
    if (method === 'friendship') {
      const evolved = applyFriendshipEvolution(selected);
      if (!evolved) {
        addNotification(uiLang === 'en' ? `${selected.name} needs higher friendship (current ${selected.friendship ?? 70}/220+) to evolve.` : `${selected.name} precisa de amizade maior (atual ${selected.friendship ?? 70}/220+) para evoluir.`);
        return;
      }
      sound.playBadge();
      updatePokemon(evolved);
      onRegisterCaughtSpecies?.([evolved.speciesId]);
      addNotification(uiLang === 'en' ? `✨ Amazing! ${selected.name} evolved into ${evolved.name}!` : `✨ Incrível! ${selected.name} evoluiu para ${evolved.name}!`);
      return;
    }
    if (method !== 'level') {
      // trade/trade_item/item/stone/etc. não evoluem por botão no PC.
      addNotification(uiLang === 'en' ? `${sp.name} doesn't evolve by level here — method: ${method}${sp.evolvesTo.item ? ` (${sp.evolvesTo.item})` : ''}.` : `${sp.name} não evolui por nível aqui — método: ${method}${sp.evolvesTo.item ? ` (${sp.evolvesTo.item})` : ''}.`);
      return;
    }
    if (selected.level < sp.evolvesTo.level) return;
    const evoTarget = POKEMON_SPECIES.find((s) => s.id === sp.evolvesTo!.speciesId);
    if (!evoTarget) return;

    sound.playBadge();
    const evolved = evolvePokemonInstance(selected, evoTarget);
    updatePokemon(evolved);
    onRegisterCaughtSpecies?.([evoTarget.id]);
    addNotification(uiLang === 'en' ? `✨ Amazing! ${selected.name} evolved into ${evoTarget.name}!` : `✨ Incrível! ${selected.name} evoluiu para ${evoTarget.name}!`);
  };

  const applyItem = (itemId: string) => {
    // Ovo Lendário: choca em Mew ou Mewtwo Nv.5 (não precisa de Pokémon selecionado).
    if (itemId.startsWith('legendaryegg')) {
      const eggItem = inventory.find((i) => i.id === itemId);
      if (!eggItem || eggItem.count <= 0) return;
      sound.playShiny();
      onConsumeItem(itemId);
      const eggSpeciesByItem: Record<string, number> = {
        legendaryegg_articuno: 144,
        legendaryegg_zapdos: 145,
        legendaryegg_moltres: 146,
        legendaryegg_celebi: 251,
        legendaryegg_suicune: 245,
        legendaryegg_raikou: 243,
        legendaryegg_entei: 244,
        legendaryegg_lugia: 249,
        legendaryegg_hooh: 250,
        legendaryegg_groudon: 383,
        legendaryegg_kyogre: 382,
        legendaryegg_rayquaza: 384,
        legendaryegg_shaymin: 492,
        legendaryegg_regigigas: 486,
        legendaryegg_dialga: 483,
        legendaryegg_virizion: 640,
        legendaryegg_thundurus: 642,
        legendaryegg_zekrom: 644,
        legendaryegg_reshiram: 643,
      };
      const speciesId = eggSpeciesByItem[itemId] ?? (Math.random() < 0.5 ? 151 : 150);
      const eggSpecies = POKEMON_SPECIES.find((s) => s.id === speciesId);
      if (!eggSpecies) return;
      const egg = createEggInstance(eggSpecies, 2560, eggItem.name);
      if (party.length < 6) onSetParty([...party, egg]);
      else onSetPcBox([...pcBox, egg]);
      addNotification(
        uiLang === 'en' ? `🥚 Egg placed ${party.length < 6 ? 'in your party' : 'in the PC Box'}! Walk with it on your team until it hatches${flameBodyActive ? ' (Flame Body active: hatches 2x faster!)' : ' — a Flame Body on your team speeds it up 2x'}!` : `🥚 Ovo colocado ${party.length < 6 ? 'na equipe' : 'no PC Box'}! Ande com ele na equipe até chocar${flameBodyActive ? ' (Flame Body ativo: 2x mais rápido!)' : ' — um Flame Body na equipe acelera 2x'}!`
      );
      return;
    }
    if (!selected) return;
    const item = inventory.find((i) => i.id === itemId);
    if (!item || item.count <= 0) return;
    const sp = POKEMON_SPECIES.find((s) => s.id === selected.speciesId);
    if (!sp) return;

    if (itemId === 'abilitypatch') {
      if (selected.isHiddenAbility) {
        addNotification(uiLang === 'en' ? `${selected.name} already has its Hidden Ability (${selected.ability})!` : `${selected.name} já possui sua Hidden Ability (${selected.ability})!`);
        return;
      }
      sound.playShiny();
      onConsumeItem(itemId);
      updatePokemon({ ...selected, ability: sp.hiddenAbility, isHiddenAbility: true });
      addNotification(uiLang === 'en' ? `🧬 ${selected.name} unlocked the Hidden Ability: ${sp.hiddenAbility}!` : `🧬 ${selected.name} desbloqueou a Hidden Ability: ${sp.hiddenAbility}!`);
    } else if (itemId === 'bottlecap') {
      sound.playShiny();
      onConsumeItem(itemId);
      const maxIvs: StatBlock = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
      const nextStats = calculateStats(sp, selected.level, maxIvs, selected.evs, selected.nature, undefined, selected.formId);
      updatePokemon({
        ...selected,
        ivs: maxIvs,
        stats: {
          ...nextStats,
          hp: selected.stats.hp > 0 ? Math.min(nextStats.maxHp, selected.stats.hp + (nextStats.maxHp - selected.stats.maxHp)) : 0,
        },
      });
      addNotification(uiLang === 'en' ? `👑 All of ${selected.name}'s IVs were maximized to 31/31!` : `👑 Todos os IVs de ${selected.name} foram maximizados para 31/31!`);
    } else if (itemId === 'rarecandy') {
      if (selected.level >= 100) {
        addNotification(uiLang === 'en' ? `${selected.name} is already at the max level (Lv.100)!` : `${selected.name} já está no nível máximo (Nv.100)!`);
        return;
      }
      sound.playBadge();
      onConsumeItem(itemId);
      let result = levelUpWithCandy(selected);
      let mon = result.pokemon;
      if (result.pendingEvolutions && result.pendingEvolutions.length > 0) {
        const evo = result.pendingEvolutions[0];
        mon = resolvePendingEvolution(mon, evo.toSpeciesId);
        result.notifications.push(uiLang === 'en' ? `Congratulations! ${selected.name} evolved into ${evo.toName}!` : `Parabéns! ${selected.name} evoluiu para ${evo.toName}!`);
        result.evolvedIds = [...(result.evolvedIds || []), evo.toSpeciesId];
      }
      updatePokemon(mon);
      if (result.evolvedIds.length > 0) {
        onRegisterCaughtSpecies?.(result.evolvedIds);
      }
      result.notifications.forEach((msg) => addNotification(msg));
    } else if (VITAMIN_EV_STAT[itemId]) {
      const statKey: keyof StatBlock = VITAMIN_EV_STAT[itemId];
      const totalEvs = Object.values(selected.evs).reduce((a, b) => a + b, 0);
      if (selected.evs[statKey] >= 100) {
        addNotification(
          uiLang === 'en' ? `⚠️ Vitamins only work up to 100 EVs — ${selected.name} already has ${selected.evs[statKey]} EVs in ${statKey.toUpperCase()}. Train in battle!` : `⚠️ Vitaminas só funcionam até 100 EVs — ${selected.name} já tem ${selected.evs[statKey]} EVs em ${statKey.toUpperCase()}. Treine em batalha!`
        );
        return;
      }
      if (totalEvs >= 510 || selected.evs[statKey] >= 252) {
        addNotification(uiLang === 'en' ? 'EV limit reached for this Pokémon or stat!' : 'Limite de EVs atingido para este Pokémon ou atributo!');
        return;
      }
      sound.playClick();
      onConsumeItem(itemId);
      const inc = Math.min(10, 252 - selected.evs[statKey], 510 - totalEvs);
      const nextEvs = { ...selected.evs, [statKey]: selected.evs[statKey] + inc };
      const nextStats = calculateStats(sp, selected.level, selected.ivs, nextEvs, selected.nature, undefined, selected.formId);
      updatePokemon({
        ...selected,
        evs: nextEvs,
        stats: { ...nextStats, hp: Math.min(nextStats.maxHp, selected.stats.hp) },
      });
      addNotification(uiLang === 'en' ? `💪 +${inc} EV in ${statKey.toUpperCase()} applied to ${selected.name}!` : `💪 +${inc} EV em ${statKey.toUpperCase()} aplicado em ${selected.name}!`);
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
    (i) => ['abilitypatch', 'bottlecap', 'legendaryegg', 'legendaryegg_articuno', 'legendaryegg_zapdos', 'legendaryegg_moltres', 'legendaryegg_celebi', 'legendaryegg_suicune', 'legendaryegg_raikou', 'legendaryegg_entei', 'legendaryegg_lugia', 'legendaryegg_hooh', 'legendaryegg_groudon', 'legendaryegg_kyogre', 'legendaryegg_rayquaza', 'legendaryegg_shaymin', 'legendaryegg_regigigas', 'legendaryegg_dialga', 'legendaryegg_virizion', 'legendaryegg_thundurus', 'legendaryegg_zekrom', 'legendaryegg_reshiram', 'rarecandy', 'protein', 'calcium', 'carbos', 'iron', 'zinc', 'hpup'].includes(i.id) && i.count > 0
  );
  const ownedBerries = inventory.filter((i) => i.category === 'berry' && i.count > 0);
  const heldOptions = inventory.filter((i) => {
    if (i.count <= 0) return false;
    if (i.category === 'held') return true;
    const berry = BERRY_MAP[i.id];
    return Boolean(
      berry && (berry.resistType || ['sitrusberry', 'oranberry', 'lumberry', 'persimberry', 'cheriberry', 'chestoberry', 'pechaberry', 'rawstberry', 'aspearberry', 'starfberry', 'leppaberry', 'enigmaberry', 'figyberry', 'iappaberry', 'aguavberry', 'wikiberry', 'magoberry', 'liechiberry', 'ganlonberry', 'salacberry', 'petayaberry', 'apicotberry', 'keeberry', 'marangaberry', 'rowapberry'].includes(i.id))
    );
  });
  const hasBracelet = (inventory.find((i) => i.id === 'megabracelet')?.count || 0) > 0;
  const selectedHeldObj = selected?.heldItem ? inventory.find((i) => i.id === selected.heldItem) : undefined;
  const selectedSpecies = selected ? POKEMON_SPECIES.find((s) => s.id === selected.speciesId) : undefined;
  const selectedEvoTarget = selectedSpecies?.evolvesTo
    ? POKEMON_SPECIES.find((s) => s.id === selectedSpecies.evolvesTo!.speciesId)
    : undefined;
  const evoMethod = selectedSpecies?.evolvesTo?.method ?? 'level';
  const canManualEvolve = Boolean(
    selected &&
      selectedSpecies?.evolvesTo &&
      selectedEvoTarget &&
      ((evoMethod === 'level' && selected.level >= selectedSpecies.evolvesTo.level) ||
        (evoMethod === 'friendship' && (selected.friendship ?? 70) >= 220))
  );
  const evoMethodLabel = (() => {
    const evo = selectedSpecies?.evolvesTo;
    if (!evo) return '';
    switch (evo.method ?? 'level') {
      case 'trade': return uiLang === 'en' ? 'Evolves only by trade' : 'Evolui só por troca';
      case 'trade_item': return uiLang === 'en' ? `Evolves by trade while holding ${evo.item || 'item'}` : `Evolui por troca segurando ${evo.item || 'item'}`;
      case 'item': return uiLang === 'en' ? `Evolves with ${evo.item || 'item'}` : `Evolui com ${evo.item || 'item'}`;
      case 'friendship': return uiLang === 'en' ? `Evolves by friendship (${selected?.friendship ?? 70}/220+)` : `Evolui por amizade (${selected?.friendship ?? 70}/220+)`;
      case 'stone': return uiLang === 'en' ? 'Evolves with an evolution stone' : 'Evolui por pedra evolutiva';
      case 'level': return uiLang === 'en' ? `Evolves at Lv.${evo.level}` : `Evolui no Nv.${evo.level}`;
      default: return uiLang === 'en' ? `Evolves by ${evo.method}` : `Evolui por ${evo.method}`;
    }
  })();
  const selectedRarity = selectedSpecies ? POKEMON_RARITY_META[selectedSpecies.rarity] : undefined;
  const expCap = selected ? Math.max(1, selected.expToNext || expForNextLevel(selected.level)) : 100;
  const expPct = selected ? (selected.level >= 100 ? 100 : Math.min(100, Math.round((selected.exp / expCap) * 100))) : 0;

  const isSelectedInPc = Boolean(selected && pcBox.some((p) => p.uid === selected.uid));
  const selectedPartyIndex = selected ? party.findIndex((p) => p.uid === selected.uid) : -1;
  const savedEvTotal = selected ? sumStats(selected.evs) : 0;
  const earnedEvTotal = selected ? getEarnedEvTotal(selected) : 0;
  const freeEvPool = Math.max(0, earnedEvTotal - savedEvTotal);
  const ivTotal = selected ? sumStats(selected.ivs) : 0;
  const ivPercent = Math.round((ivTotal / 186) * 100);
  const natureInfo = selected ? NATURES[selected.nature] || { label: selected.nature } : undefined;
  const relearnablePool =
    selected && selectedSpecies ? getRelearnableMovesForPokemon(selectedSpecies, selected.level) : [];
  const levelUpMoveIdSet = new Set(relearnablePool.map((r) => r.move.id));

  return (
    <div className="fixed inset-0 bg-slate-950/85 z-40 flex items-center justify-center p-2 sm:p-4">
      <div className="relative bg-slate-900 border border-slate-700 rounded-2xl max-w-6xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Top Modal Bar */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-800 gap-2">
          <div className="flex items-center gap-3 min-w-0">
            {mode === 'pc' ? (
              <Monitor className="w-5 h-5 text-cyan-400 shrink-0" />
            ) : (
              <Users className="w-5 h-5 text-amber-400 shrink-0" />
            )}
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base sm:text-lg text-white truncate">
                {mode === 'pc' ? (uiLang === 'en' ? 'Pokémon Center PC · Box & Team' : 'PC do Centro Pokémon · Box & Equipe') : (uiLang === 'en' ? 'Active Team · Status & Moves' : 'Equipe Ativa · Status & Golpes')}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                {uiLang === 'en' ? 'Click any Pokémon to inspect info, reorder or swap moves and distribute EVs' : 'Clique em qualquer Pokémon para inspecionar informações, reordenar ou trocar golpes e distribuir EVs'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-mono font-bold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-lg">
              ${pokedollars.toLocaleString()}
            </span>
            <span className="text-xs font-mono font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-lg" title={uiLang === 'en' ? 'Steps taken (on foot or by bike) — eggs hatch while walking' : 'Passos dados (a pé ou de bicicleta) — ovos chocam andando'}>
              👣 {totalSteps.toLocaleString()}
            </span>
            <button onClick={onClose} className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Switcher (< lg screens) so info is always immediately visible when clicking a Pokémon */}
        <div className="lg:hidden flex items-center gap-2 px-4 py-2 bg-slate-950/80 border-b border-slate-800">
          <button
            type="button"
            onClick={() => setMobilePane('list')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
              mobilePane === 'list'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-slate-300'
            }`}
          >
            {uiLang === 'en' ? `Team & Box (${party.length}/6)` : `Equipe & Box (${party.length}/6)`}
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('detail')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition truncate px-2 ${
              mobilePane === 'detail'
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-slate-800 text-slate-300'
            }`}
          >
            {selected ? (uiLang === 'en' ? `Details: ${selected.name}` : `Detalhes: ${selected.name}`) : (uiLang === 'en' ? 'Details & Moves' : 'Detalhes & Golpes')}
          </button>
        </div>

        {/* Main 2-Column Workspace */}
        <div className="flex-1 overflow-y-auto lg:overflow-hidden p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Party & PC List */}
          <div
            className={`lg:col-span-6 lg:overflow-y-auto lg:pr-1 flex flex-col gap-4 ${
              mobilePane === 'detail' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                {uiLang === 'en' ? `Active Team (${party.length}/6)` : `Equipe Ativa ({party.length}/6)`}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {party.map((p, idx) => {
                  const held = p.heldItem ? inventory.find((i) => i.id === p.heldItem) : undefined;
                  const isSelected = selected?.uid === p.uid;
                  return (
                    <div
                      key={p.uid}
                      onClick={() => handleSelectPokemon(p.uid)}
                      className={`p-3 rounded-xl border cursor-pointer transition flex items-center gap-2.5 ${
                        isSelected
                          ? 'bg-red-600/15 border-amber-400 ring-1 ring-amber-400/40'
                          : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <img src={p.sprite} alt={p.name} referrerPolicy="no-referrer" className="w-13 h-13 object-contain shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-sm text-white truncate">
                            {idx === 0 ? '★ ' : ''}
                            {p.shiny ? (
                              <span className="inline-flex items-center justify-center px-1 py-0.2 text-[10px] font-black text-amber-300 bg-amber-500/20 border border-amber-400/40 rounded mr-1">
                                S
                              </span>
                            ) : (
                              ''
                            )}
                            {p.name}
                          </span>
                          <span className="flex items-center gap-1 shrink-0">
                            <span className="text-[9px] font-mono px-1 py-0.5 rounded bg-slate-800 border border-slate-700 text-cyan-300" title={p.uid}>ID #{(p.uid.split('-').pop() || '').toUpperCase()}</span>
                            <span className="text-xs font-mono text-slate-400">{uiLang === 'en' ? 'Lv.' : 'Nv.'}{p.level}</span>
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-emerald-400 flex items-center gap-1.5 mt-0.5">
                          <span>{p.stats.hp}/{p.stats.maxHp} HP</span>
                          {held && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-amber-300 bg-amber-500/15 px-1.5 py-0.5 rounded border border-amber-500/30">
                              <ItemIcon itemId={held.id} className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-1 mt-1">
                          <div className="flex gap-1">
                            {p.types.map((t) => (
                              <span key={t} className="text-[10px] px-1.5 py-0.5 rounded text-white font-bold" style={{ backgroundColor: TYPE_COLORS[t!] }}>
                                {t}
                              </span>
                            ))}
                          </div>
                          <span className="text-[10px] font-mono text-slate-500">{uiLang === 'en' ? `${p.moves.length} moves` : `${p.moves.length} golpes`}</span>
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
                    {uiLang === 'en' ? `PC Box · Caught Pokémon (${pcBox.length})` : `Box do PC · Pokémon Capturados (${pcBox.length})`}
                  </h3>
                  {pcBox.length > 0 && (
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={pcSearch}
                        onChange={(e) => setPcSearch(e.target.value)}
                        placeholder={uiLang === 'en' ? 'Search Box...' : 'Buscar na Box...'}
                        className="bg-slate-950 border border-slate-700 rounded-lg pl-8 pr-3 py-1 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-h-[320px] overflow-y-auto pr-1">
                  {filteredPcBox.map((p) => (
                    <div
                      key={p.uid}
                      onClick={() => handleSelectPokemon(p.uid)}
                      className={`relative group p-2.5 rounded-xl border cursor-pointer flex flex-col items-center text-center transition ${
                        selected?.uid === p.uid
                          ? 'bg-cyan-500/15 border-cyan-400 ring-1 ring-cyan-400/40'
                          : 'bg-slate-950/60 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <button
                        type="button"
                        title={uiLang === 'en' ? `Send ${p.name} to trash` : `Enviar ${p.name} para a lixeira`}
                        aria-label={uiLang === 'en' ? `Send ${p.name} to trash` : `Enviar ${p.name} para a lixeira`}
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
                      <span className="text-xs font-bold text-white truncate w-full flex items-center justify-center">
                        {p.shiny ? (
                          <span className="inline-flex items-center justify-center px-1 py-0.2 text-[9px] font-black text-amber-300 bg-amber-500/20 border border-amber-400/40 rounded mr-1">
                            S
                          </span>
                        ) : (
                          ''
                        )}
                        {p.name}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">{uiLang === 'en' ? 'Lv.' : 'Nv.'}{p.level}</span>
                      <span className="text-[8px] font-mono px-1 py-0.5 rounded bg-slate-800 border border-slate-700 text-cyan-300" title={p.uid}>ID #{(p.uid.split('-').pop() || '').toUpperCase()}</span>
                    </div>
                  ))}
                  {pcBox.length === 0 ? (
                    <div className="col-span-full py-6 text-center text-xs text-slate-500 bg-slate-950/50 rounded-xl border border-slate-800">
                      {uiLang === 'en' ? 'Your PC Box is empty. Catch Pokémon in tall grass or store team members here!' : 'Sua Box do PC está vazia. Capture Pokémon na grama alta ou guarde membros da equipe aqui!'}
                    </div>
                  ) : filteredPcBox.length === 0 ? (
                    <div className="col-span-full py-6 text-center text-xs text-slate-500 bg-slate-950/50 rounded-xl border border-slate-800">
                      {uiLang === 'en' ? 'No Pokémon found for' : 'Nenhum Pokémon encontrado para'} &ldquo;{pcSearch}&rdquo;.
                    </div>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="bg-slate-950/70 border border-cyan-500/30 rounded-xl p-3.5 flex items-center gap-3">
                <Monitor className="w-5 h-5 text-cyan-400 shrink-0" />
                <div className="text-xs text-slate-300">
                  <span className="font-bold text-cyan-300">{uiLang === 'en' ? `PC Box (${pcBox.length} stored):` : `Box do PC (${pcBox.length} guardados):`}</span>{' '}
                  {uiLang === 'en' ? 'Go to any Pokémon Center and access the ' : 'Entre em qualquer Centro Pokémon e acesse o terminal '}<strong>PC</strong> {uiLang === 'en' ? 'on the right side of the counter to manage the Box or discard Pokémon.' : 'à direita do balcão para gerenciar a Box ou descartar Pokémon.'}
                </div>
              </div>
            )}
          </div>

          {/* Right: Complete Pokémon Inspector (Info, Moveset Reorder/Swap, EV/IVs, Items) */}
          <div
            ref={inspectorScrollRef}
            className={`lg:col-span-6 lg:overflow-y-auto bg-slate-950/85 border border-slate-800 rounded-2xl p-4 sm:p-5 flex-col gap-4 ${
              mobilePane === 'list' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {selected ? (
              <>
                {/* Pinned Identity & Info Header */}
                <div className="flex items-start gap-3.5 border-b border-slate-800 pb-4">
                  <div className="relative bg-slate-900/90 border border-slate-800 rounded-xl p-2 shrink-0">
                    {selected.isEgg ? (
                      <div className="w-20 h-20 flex items-center justify-center text-5xl" role="img" aria-label={uiLang === 'en' ? 'Egg' : 'Ovo'}>
                        🥚
                      </div>
                    ) : (
                      <img
                        src={selected.sprite}
                        alt={selected.name}
                        referrerPolicy="no-referrer"
                        className="w-20 h-20 object-contain"
                      />
                    )}
                    <span className="block text-center text-[10px] font-mono text-slate-500 mt-0.5">
                      #{String(selected.speciesId).padStart(3, '0')}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h3 className="font-display font-bold text-lg sm:text-xl text-white truncate flex items-center gap-1.5">
                        {selected.shiny && (
                          <span className="inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-black text-amber-300 bg-amber-500/20 border border-amber-400/40 rounded">
                            SHINY
                          </span>
                        )}
                        <span>{selected.name}</span>
                      </h3>
                      {selectedRarity && (
                        <span className={`text-[10px] font-mono font-bold shrink-0 ${selectedRarity.textColor}`}>
                          {selectedRarity.label}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap mt-1">
                      {selected.types.map((t) => (
                        <span
                          key={t}
                          className="text-[10px] px-2 py-0.5 rounded font-bold text-white"
                          style={{ backgroundColor: TYPE_COLORS[t!] }}
                        >
                          {t}
                        </span>
                      ))}
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-200 border border-cyan-400/40" title={selected.uid}>
                        ID #{(selected.uid.split('-').pop() || '').toUpperCase()}
                      </span>
                      {selectedSpecies && (
                        <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                          {selectedSpecies.region}
                        </span>
                      )}
                      <span className="text-[10px] font-mono text-slate-400">
                        OT: <strong className="text-slate-200">{selected.ot || (uiLang === 'en' ? 'Trainer' : 'Treinador')}</strong>
                      </span>
                    </div>

                    <div className="text-xs text-amber-300 font-semibold mt-1.5">
                      {uiLang === 'en' ? 'Lv.' : 'Nv.'}{selected.level} · HP {selected.stats.hp}/{selected.stats.maxHp} · {natureInfo?.label || selected.nature}
                    </div>

                    {selected.isEgg && (
                      <div className="mt-2 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-2">
                        <div className="text-[11px] font-bold text-amber-200">
                          {uiLang === 'en' ? '🥚 Egg — walk with it on your team to hatch it!' : '🥚 Ovo — ande com ele na equipe para chocar!'}
                        </div>
                        <div className="mt-1.5 h-2 bg-slate-900 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-amber-400 to-yellow-300 rounded-full"
                            style={{
                              width: `${Math.min(100, Math.max(0, ((selected.eggStepsTotal ?? 2560) - (selected.eggStepsRemaining ?? 2560)) / Math.max(1, selected.eggStepsTotal ?? 2560) * 100))}%`,
                            }}
                          />
                        </div>
                        <div className="text-[10px] font-mono text-amber-100/80 mt-1">
                          {(selected.eggStepsRemaining ?? 0).toLocaleString()} {uiLang === 'en' ? 'steps remaining' : 'passos restantes'}
                          {flameBodyActive ? (uiLang === 'en' ? ' · 🔥 Flame Body active (hatches 2x faster)' : ' · 🔥 Flame Body ativo (choca 2x mais rápido)') : (uiLang === 'en' ? ' · bring a Flame Body/Magma Armor on your team to speed up 2x' : ' · leve um Flame Body/Magma Armor na equipe p/ acelerar 2x')}
                        </div>
                      </div>
                    )}

                    <div className="text-xs text-slate-300 mt-0.5">
                      {uiLang === 'en' ? 'Ability:' : 'Habilidade:'}{' '}
                      <span className="font-semibold text-cyan-300">{selected.ability}</span>
                      {selected.isHiddenAbility && (
                        <span className="ml-1 text-amber-400 font-bold">{uiLang === 'en' ? '(Hidden)' : '(Oculta)'}</span>
                      )}
                    </div>

                    <div className="mt-2">
                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1 tabular-nums">
                        <span>EXP</span>
                        <span>
                          {selected.level >= 100
                            ? (uiLang === 'en' ? 'MAX (Lv.100)' : 'MÁX (Nv.100)')
                            : `${selected.exp} / ${expCap} (${expPct}%)`}
                        </span>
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
                          {evoMethodLabel} → {selectedEvoTarget.name}
                        </span>
                        {canManualEvolve && (
                          <button
                            onClick={handleManualEvolve}
                            className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            <ArrowUpCircle className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Evolve now' : 'Evoluir agora'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Inspector Sub-Tabs */}
                <div className="grid grid-cols-3 gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setInspectorTab('moves');
                    }}
                    className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                      inspectorTab === 'moves'
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Swords className="w-3.5 h-3.5" />
                    <span>{uiLang === 'en' ? 'Moves & Info' : 'Golpes & Info'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setInspectorTab('stats');
                    }}
                    className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                      inspectorTab === 'stats'
                        ? 'bg-emerald-500 text-slate-950 shadow'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>IVs & EVs</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setInspectorTab('items');
                    }}
                    className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                      inspectorTab === 'items'
                        ? 'bg-cyan-500 text-slate-950 shadow'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Backpack className="w-3.5 h-3.5" />
                    <span>{uiLang === 'en' ? 'Items & Berries' : 'Itens & Berries'}</span>
                  </button>
                </div>

                {/* TAB 1: MOVES & SPECIES INFO */}
                {inspectorTab === 'moves' && (
                  <div className="flex flex-col gap-3">
                    {/* Ability & Held Summary Card */}
                    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex flex-col gap-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          {uiLang === 'en' ? 'Ability:' : 'Habilidade:'} {selected.ability}
                        </span>
                        {selectedHeldObj && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-md">
                            <ItemIcon itemId={selectedHeldObj.id} className="w-3.5 h-3.5" />
                            {selectedHeldObj.name}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        {getAbilityDescription(selected.ability)}
                      </p>
                      {selectedSpecies && (
                        <div className="flex flex-wrap gap-2 pt-1.5 mt-1 border-t border-slate-800/80 text-[10px] font-mono text-slate-400">
                          <span>Base HP: <strong className="text-slate-200">{selectedSpecies.baseStats.hp}</strong></span>
                          <span>Atk: <strong className="text-slate-200">{selectedSpecies.baseStats.atk}</strong></span>
                          <span>Def: <strong className="text-slate-200">{selectedSpecies.baseStats.def}</strong></span>
                          <span>SpA: <strong className="text-slate-200">{selectedSpecies.baseStats.spa}</strong></span>
                          <span>SpD: <strong className="text-slate-200">{selectedSpecies.baseStats.spd}</strong></span>
                          <span>Spe: <strong className="text-slate-200">{selectedSpecies.baseStats.spe}</strong></span>
                          <span className="text-amber-300">Total BST: {sumStats(selectedSpecies.baseStats)}</span>
                        </div>
                      )}
                    </div>

                    {/* Active 4 Moves List with Reorder & Swap */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-300 uppercase">
                        {uiLang === 'en' ? `Move Sequence (${selected.moves.length}/4)` : `Sequência de Golpes (${selected.moves.length}/4)`}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {uiLang === 'en' ? 'Use ↑ ↓ to reorder or Swap Move' : 'Use ↑ ↓ para ordenar ou Trocar Golpe'}
                      </span>
                    </div>

                    <div className="flex flex-col gap-2">
                      {selected.moves.map((mv, idx) => {
                        const catMeta = CATEGORY_LABEL[mv.category];
                        const isSpecialMove = !levelUpMoveIdSet.has(mv.id);
                        const isSwapping = swapMoveSlotIdx === idx;
                        return (
                          <div
                            key={`${mv.id}-${idx}`}
                            className={`bg-slate-900 border rounded-xl p-2.5 transition ${
                              isSwapping ? 'border-amber-400 bg-amber-500/10' : 'border-slate-800'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-[11px] font-mono font-bold text-slate-500 w-4">
                                  #{idx + 1}
                                </span>
                                <span
                                  className="text-[10px] font-bold text-white px-2 py-0.5 rounded shrink-0"
                                  style={{ backgroundColor: TYPE_COLORS[mv.type] }}
                                >
                                  {mv.type}
                                </span>
                                <span className="font-bold text-sm text-white truncate">
                                  {mv.name}
                                </span>
                                {isSpecialMove && (
                                  <span
                                    title={uiLang === 'en' ? 'Move learned via Tutor/Egg/Special' : 'Golpe aprendido via Tutor/Egg/Especial'}
                                    className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/40 shrink-0"
                                  >
                                    Tutor/Egg
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  title={uiLang === 'en' ? 'Move up' : 'Mover para cima'}
                                  disabled={idx === 0}
                                  onClick={() => handleMoveReorder(idx, -1)}
                                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-200 cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <ChevronUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title={uiLang === 'en' ? 'Move down' : 'Mover para baixo'}
                                  disabled={idx === selected.moves.length - 1}
                                  onClick={() => handleMoveReorder(idx, 1)}
                                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-200 cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <ChevronDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    sound.playClick();
                                    setSwapMoveSlotIdx(isSwapping ? null : idx);
                                  }}
                                  className={`px-2 py-1 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer transition ${
                                    isSwapping
                                      ? 'bg-amber-500 text-slate-950'
                                      : 'bg-cyan-600/25 hover:bg-cyan-600/40 text-cyan-200 border border-cyan-500/30'
                                  }`}
                                >
                                  <ArrowLeftRight className="w-3 h-3" />
                                  <span>{isSwapping ? (uiLang === 'en' ? 'Close' : 'Fechar') : (uiLang === 'en' ? 'Swap' : 'Trocar')}</span>
                                </button>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 flex-wrap mt-1.5 pl-6 text-[11px] font-mono">
                              <span className={`text-[10px] px-1.5 py-0.5 rounded border font-sans font-semibold ${catMeta.cls}`}>
                                {uiLang === 'en' ? (mv.category === 'physical' ? 'Physical' : mv.category === 'special' ? 'Special' : 'Status') : catMeta.label}
                              </span>
                              <span className="text-slate-300">
                                {uiLang === 'en' ? 'Power:' : 'Poder:'} <strong className="text-white">{mv.power > 0 ? mv.power : '—'}</strong>
                              </span>
                              <span className="text-slate-300">
                                {uiLang === 'en' ? 'Acc.:' : 'Prec.:'} <strong className="text-white">{mv.accuracy}%</strong>
                              </span>
                              <span className="text-emerald-300">
                                PP: {mv.pp}/{mv.maxPp}
                              </span>
                              {mv.priority && mv.priority !== 0 && (
                                <span className="text-amber-300 font-bold">
                                  {uiLang === 'en' ? 'Priority' : 'Prio'} {mv.priority > 0 ? `+${mv.priority}` : mv.priority}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 mt-1 pl-6">
                              {moveDescription(mv, uiLang === 'en')}
                            </p>
                          </div>
                        );
                      })}

                      {selected.moves.length < 4 && (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setSwapMoveSlotIdx(selected.moves.length);
                          }}
                          className="w-full py-2 rounded-xl border border-dashed border-cyan-500/40 bg-cyan-500/5 hover:bg-cyan-500/15 text-cyan-300 text-xs font-bold cursor-pointer transition"
                        >
                          {uiLang === 'en' ? `+ Add Move to Slot #${selected.moves.length + 1}` : `+ Adicionar Golpe ao Slot #${selected.moves.length + 1}`}
                        </button>
                      )}
                    </div>

                    {/* Inline Move Swapper Picker */}
                    {swapMoveSlotIdx !== null && (
                      <div className="bg-slate-900 border border-amber-500/40 rounded-xl p-3 flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-amber-300">
                            {uiLang === 'en' ? `Choose a species move for Slot #${swapMoveSlotIdx + 1}` : `Escolher golpe da espécie para o Slot #${swapMoveSlotIdx + 1}`}
                          </span>
                          <button
                            type="button"
                            onClick={() => setSwapMoveSlotIdx(null)}
                            className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                          >
                            {uiLang === 'en' ? 'Cancel' : 'Cancelar'}
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
                          {relearnablePool.map(({ move, learnLevel }) => {
                            const equippedAt = selected.moves.findIndex((m) => m.id === move.id);
                            const isCurrentSlot = equippedAt === swapMoveSlotIdx;
                            return (
                              <button
                                key={move.id}
                                type="button"
                                disabled={isCurrentSlot}
                                onClick={() => handleReplaceMoveSlot(swapMoveSlotIdx, move)}
                                className={`text-left p-2 rounded-lg border transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                                  equippedAt >= 0
                                    ? 'bg-slate-800/80 border-cyan-500/40 hover:border-cyan-400'
                                    : 'bg-slate-950/80 border-slate-800 hover:border-amber-400'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1.5">
                                  <span className="font-bold text-xs text-white truncate">
                                    {move.name}
                                  </span>
                                  <span
                                    className="text-[9px] font-bold text-white px-1.5 py-0.5 rounded shrink-0"
                                    style={{ backgroundColor: TYPE_COLORS[move.type] }}
                                  >
                                    {move.type}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mt-1">
                                  <span>
                                    {uiLang === 'en' ? 'Lv.' : 'Nv.'}{learnLevel} · {move.power > 0 ? `${move.power} Pow` : 'Status'}
                                  </span>
                                  {equippedAt >= 0 && (
                                    <span className="text-cyan-300 font-bold">
                                      {isCurrentSlot ? (uiLang === 'en' ? 'Current' : 'Atual') : `Slot #${equippedAt + 1}`}
                                    </span>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                        <p className="text-[10px] text-slate-400">
                          {uiLang === 'en' ? '💡 Want extra competitive moves or Egg Moves? Talk to the ' : '💡 Quer golpes competitivos extras ou Egg Moves? Fale com os NPCs '}{uiLang === 'en' ? <strong>Move Tutor</strong> : <strong>Tutor de Golpes</strong>}, <strong>Tutor Egg Moves</strong> {uiLang === 'en' ? 'and' : 'e'} {uiLang === 'en' ? <strong>Move Reminder</strong> : <strong>Lembrador</strong>} {uiLang === 'en' ? 'scattered around the cities!' : 'espalhados pelas cidades!'}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: STATS, IVs & EVs (somente leitura — EVs vêm de batalha/vitaminas) */}
                {inspectorTab === 'stats' && (
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <div className="text-xs font-bold text-slate-300 uppercase">
                          {uiLang === 'en' ? `Stats, IVs (${ivTotal}/186 · ${ivPercent}%) and EVs` : `Atributos, IVs (${ivTotal}/186 · ${ivPercent}%) e EVs`}
                        </div>
                        <div className="text-[11px] font-mono text-emerald-300 tabular-nums">
                          {uiLang === 'en' ? `Total EVs: ${savedEvTotal}/510 · Free to distribute: ${freeEvPool} (only EVs already earned) · Vitamins up to 100/stat` : `Total EVs: ${savedEvTotal}/510 · Livres p/ distribuir: ${freeEvPool} (só EVs já ganhos) · Vitamina até 100/atributo`}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleResetEvs}
                        disabled={savedEvTotal <= 0}
                        title={uiLang === 'en' ? 'Resets all saved EVs of this Pokémon for $500 coins' : 'Zera todos os EVs salvos deste Pokémon por $500 moedas'}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 disabled:opacity-40 disabled:cursor-not-allowed border border-rose-500/40 text-rose-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{uiLang === 'en' ? `Reset EVs ($${EV_RESET_COST})` : `Resetar EVs ($${EV_RESET_COST})`}</span>
                      </button>
                    </div>

                    <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 flex flex-col gap-2 text-xs font-mono tabular-nums">
                      <div className="grid grid-cols-12 gap-1 text-[10px] text-slate-500 uppercase pb-1 border-b border-slate-800">
                        <span className="col-span-2">Stat</span>
                        <span className="col-span-2 text-right">Total</span>
                        <span className="col-span-1 text-right">IV</span>
                        <span className="col-span-2 text-right">EV</span>
                        <span className="col-span-5 text-right">{uiLang === 'en' ? 'Training (252 max.)' : 'Treino (252 máx.)'}</span>
                      </div>
                      {EV_STAT_KEYS.map((k) => {
                        const statVal = k === 'hp' ? selected.stats.maxHp : selected.stats[k];
                        const currentEv = selected.evs[k];
                        const natUp = natureInfo && 'up' in natureInfo && natureInfo.up === k;
                        const natDown = natureInfo && 'down' in natureInfo && natureInfo.down === k;
                        const evPct = Math.min(100, Math.round((currentEv / 252) * 100));
                        return (
                          <div key={k} className="grid grid-cols-12 gap-1 items-center">
                            <span className="col-span-2 uppercase font-bold text-slate-300 flex items-center gap-0.5">
                              <span>{k}</span>
                              {natUp && <span className="text-emerald-400 text-[10px]">▲</span>}
                              {natDown && <span className="text-rose-400 text-[10px]">▼</span>}
                            </span>
                            <span className="col-span-2 text-right text-white font-bold">{statVal}</span>
                            <span
                              className={`col-span-1 text-right ${
                                selected.ivs[k] === 31 ? 'text-amber-400 font-bold' : 'text-cyan-300'
                              }`}
                            >
                              {selected.ivs[k]}
                            </span>
                            <span className="col-span-2 text-right font-bold text-emerald-400 flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleAdjustEv(k, -10)}
                                disabled={currentEv <= 0}
                                title={uiLang === 'en' ? 'Take 10 EVs from this stat' : 'Tirar 10 EVs deste atributo'}
                                className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-rose-900/40 disabled:opacity-30 text-rose-200 text-[10px] font-bold"
                              >-10</button>
                              <span className="w-8 text-right">{currentEv}</span>
                              <button
                                type="button"
                                onClick={() => handleAdjustEv(k, 10)}
                                disabled={currentEv >= 252 || freeEvPool <= 0}
                                title={freeEvPool <= 0 ? (uiLang === 'en' ? 'No free EVs: take from another stat or earn in battle' : 'Sem EVs livres: tire de outro atributo ou ganhe em batalha') : (uiLang === 'en' ? `Put up to 10 free EVs into this stat (${freeEvPool} free)` : `Pôr até 10 EVs livres neste atributo (${freeEvPool} livres)`)}
                                className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-emerald-900/40 disabled:opacity-30 text-emerald-200 text-[10px] font-bold"
                              >+10</button>
                            </span>
                            <div className="col-span-5 flex items-center justify-end gap-2">
                              <div className="w-20 h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                                <div
                                  className={`h-full ${currentEv >= 252 ? 'bg-amber-400' : 'bg-emerald-500'}`}
                                  style={{ width: `${evPct}%` }}
                                />
                              </div>
                              <span className="text-[10px] text-slate-400 w-12 text-right">{currentEv}/252</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="bg-slate-950/60 border border-emerald-900/40 rounded-xl p-3 text-[11px] leading-relaxed text-slate-400">
                      <span className="font-bold text-emerald-300">{uiLang === 'en' ? 'How to earn EVs:' : 'Como ganhar EVs:'}</span> {uiLang === 'en' ? 'defeat Pokémon in battle — each' : 'vença Pokémon em batalha — cada'}
                      {uiLang === 'en' ? 'species gives its own EVs (to train Speed, defeat Pokémon that give Speed EVs). Vitamins (Protein,' : 'espécie dá os EVs dela (para treinar Speed, derrote Pokémon que dão Speed EVs). Vitaminas (Protein,'}
                      {uiLang === 'en' ? 'Carbos, Iron…) only work up to ' : 'Carbos, Iron…) só funcionam até '}<span className="text-emerald-300">100 EVs</span> {uiLang === 'en' ? 'per stat;' : 'por atributo;'}
                      {uiLang === 'en' ? 'above that only in battle. Hold ' : 'acima disso só em batalha. Segure '}<span className="text-amber-300">Macho Brace</span> {uiLang === 'en' ? '(doubles EVs) or' : '(dobra EVs) ou'}
                      um <span className="text-amber-300">Power Item</span> {uiLang === 'en' ? '(+8 EVs of that stat) to train faster.' : '(+8 EVs do atributo) para treinar mais rápido.'}
                    </div>
                  </div>
                )}

                {/* TAB 3: HELD ITEMS, TRAINING ITEMS & BERRIES */}
                {inspectorTab === 'items' && (
                  <div className="flex flex-col gap-3">
                    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-300 uppercase">{uiLang === 'en' ? 'Equipped Item (Held Item)' : 'Item Equipado (Held Item)'}</span>
                        {selectedHeldObj ? (
                          <button
                            onClick={unequipHeldItem}
                            className="text-[11px] font-semibold text-rose-300 hover:text-rose-200 cursor-pointer"
                          >
                            {uiLang === 'en' ? 'Unequip' : 'Desequipar'}
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-500">{uiLang === 'en' ? 'None' : 'Nenhum'}</span>
                        )}
                      </div>
                      {selectedHeldObj && (
                        <div className="text-xs text-amber-300 font-semibold bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5 flex items-center gap-2">
                          <ItemIcon itemId={selectedHeldObj.id} className="w-4 h-4 shrink-0" />
                          <span>{selectedHeldObj.name}</span>
                        </div>
                      )}
                      {heldOptions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
                          {heldOptions.map((it) => (
                            <button
                              key={it.id}
                              onClick={() => equipHeldItem(it.id)}
                              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-[11px] font-semibold text-cyan-200 cursor-pointer flex items-center gap-1.5"
                            >
                              <ItemIcon itemId={it.id} className="w-4 h-4 shrink-0" />
                              <span>{uiLang === 'en' ? `Equip ${it.name} (${it.count})` : `Equipar ${it.name} (${it.count})`}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {!hasBracelet && (
                        <div className="text-[10px] text-amber-400/90">
                          {uiLang === 'en' ? '⌚ Requires the ' : '⌚ Requer o '}{uiLang === 'en' ? <strong>Mega Bracelet & Z-Ring</strong> : <strong>Bracelete Mega & Z-Ring</strong>} {uiLang === 'en' ? '(Relics tab in the Market) to activate Mega/Z-Move in battle.' : '(aba Relíquias do Mercado) para ativar Mega/Z-Move em batalha.'}
                        </div>
                      )}
                    </div>

                    {usefulItems.length > 0 && (
                      <div>
                        <div className="text-xs font-bold text-slate-400 uppercase mb-2">{uiLang === 'en' ? 'Apply Training Item' : 'Aplicar Item de Treinamento'}</div>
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

                    {ownedBerries.length > 0 && (
                      <div>
                        <div className="text-xs font-bold text-emerald-400 uppercase mb-2">{uiLang === 'en' ? 'Feed Berry (HP / Status / EV / EXP)' : 'Alimentar com Berry (HP / Status / EV / EXP)'}</div>
                        <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
                          {ownedBerries.map((it) => (
                            <button
                              key={it.id}
                              onClick={() => applyItem(it.id)}
                              title={itemDescription(it, uiLang === 'en')}
                              className="px-2.5 py-1 bg-emerald-950/60 hover:bg-emerald-900/70 border border-emerald-700/60 rounded-lg text-[11px] font-semibold text-emerald-100 cursor-pointer flex items-center gap-1.5"
                            >
                              <ItemIcon itemId={it.id} className="w-4 h-4 shrink-0" />
                              <span>{it.name} ({it.count})</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {heldOptions.length === 0 && usefulItems.length === 0 && ownedBerries.length === 0 && (
                      <div className="text-xs text-slate-500 text-center py-4 bg-slate-900/60 rounded-xl border border-slate-800">
                        {uiLang === 'en' ? 'No equippable item, vitamin or berry available in your bag right now.' : 'Nenhum item equipável, vitamina ou berry disponível na mochila no momento.'}
                      </div>
                    )}
                  </div>
                )}

                {/* Team/PC Swap, Reorder Party & Trash Actions */}
                <div className="flex flex-wrap gap-2 pt-3 mt-auto border-t border-slate-800/80">
                  {selectedPartyIndex >= 0 ? (
                    <>
                      {selectedPartyIndex > 0 && (
                        <button
                          onClick={() => makeLead(selected.uid)}
                          className="flex-1 min-w-[130px] py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <ArrowUpCircle className="w-4 h-4" /> {uiLang === 'en' ? 'Make Leader' : 'Tornar Líder'}
                        </button>
                      )}
                      {party.length > 1 && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            title={uiLang === 'en' ? 'Move up in team' : 'Subir posição na equipe'}
                            disabled={selectedPartyIndex === 0}
                            onClick={() => reorderPartyMember(selected.uid, -1)}
                            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ChevronUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            title={uiLang === 'en' ? 'Move down in team' : 'Descer posição na equipe'}
                            disabled={selectedPartyIndex === party.length - 1}
                            onClick={() => reorderPartyMember(selected.uid, 1)}
                            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ChevronDown className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                      {mode === 'pc' && party.length > 1 && (
                        <button
                          onClick={() => moveToPc(selected)}
                          className="flex-1 min-w-[130px] py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl text-xs cursor-pointer"
                        >
                          {uiLang === 'en' ? 'Store in PC' : 'Guardar no PC'}
                        </button>
                      )}
                    </>
                  ) : mode === 'pc' && isSelectedInPc ? (
                    <>
                      <button
                        onClick={() => moveToParty(selected)}
                        className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs cursor-pointer"
                      >
                        {uiLang === 'en' ? 'Bring to Active Team' : 'Trazer para Equipe Ativa'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setConfirmReleasePk(selected);
                        }}
                        className="px-4 py-2 bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-rose-200 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer transition"
                      >
                        <Trash2 className="w-4 h-4" /> {uiLang === 'en' ? 'Trash' : 'Lixeira'}
                      </button>
                    </>
                  ) : null}
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-xs text-slate-500">
                {uiLang === 'en' ? 'Select a Pokémon from the list to see details, moves and EVs.' : 'Selecione um Pokémon na lista ao lado para ver detalhes, golpes e EVs.'}
              </div>
            )}
          </div>
        </div>

        {/* Inline Release Confirmation Modal inside TeamPC (no window.confirm) */}
        {confirmReleasePk && (
          <div className="absolute inset-0 bg-slate-950/85 z-20 flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-rose-500/50 rounded-2xl p-5 max-w-sm w-full shadow-2xl flex flex-col gap-3 text-center">
              <div className="flex items-center justify-center gap-2 text-rose-400 font-display font-bold text-base">
                <Trash2 className="w-5 h-5" />
                <span>{uiLang === 'en' ? 'Discard Pokémon from Box?' : 'Descartar Pokémon da Box?'}</span>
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
                  {confirmReleasePk.name} ({uiLang === 'en' ? 'Lv.' : 'Nv.'}{confirmReleasePk.level})
                </div>
                {confirmReleasePk.shiny && (
                  <div className="text-[11px] font-bold text-amber-300">
                    {uiLang === 'en' ? 'Warning: this Pokémon is SHINY!' : 'Atenção: este Pokémon é SHINY!'}
                  </div>
                )}
                {confirmReleasePk.heldItem && (
                  <div className="text-[11px] text-cyan-300">
                    {uiLang === 'en' ? 'The equipped item will be automatically returned to your bag.' : 'O item equipado será devolvido automaticamente à mochila.'}
                  </div>
                )}
              </div>
              <p className="text-xs text-slate-400">
                {uiLang === 'en' ? 'This action permanently removes the Pokémon from your PC Box.' : 'Esta ação remove o Pokémon permanentemente da sua Box do PC.'}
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
                  {uiLang === 'en' ? 'Cancel' : 'Cancelar'}
                </button>
                <button
                  type="button"
                  onClick={() => releaseFromPc(confirmReleasePk)}
                  className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Confirm Trash' : 'Confirmar Lixeira'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
