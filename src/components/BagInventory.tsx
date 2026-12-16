import React, { useEffect, useMemo, useState } from 'react';
import { ElementType, Item, PokemonInstance, StatBlock } from '../types/game';
import { POKEMON_SPECIES, TM_HM_BY_ITEM_ID, canSpeciesLearnTmHm, VITAMIN_EV_STAT } from '../data/pokemonData';
import { ALL_MOVES } from '../data/moves';
import { ALTERNATE_FORM_META, calculateStats, createPokemonInstance, TYPE_COLORS } from '../data/typeChart';
import { BERRY_MAP, applyBerryOutOfBattle } from '../utils/berries';
import { getHpBarGradient, getStatusUi } from '../utils/battleUi';
import { applyAlternateForm, evolvePokemonInstance, levelUpWithCandy, resolvePendingEvolution } from '../utils/progression';
import { RARITY_STYLE, SOURCE_LABEL, itemRarityLabel, itemSourceLabel } from '../utils/rarity';
import { getPokemonFallbackUrl, getPokemonSpriteUrl } from '../utils/sprites';
import { sound } from '../utils/audio';
import { useUiLanguage, UiLanguage } from '../utils/i18n';
import { itemDescription } from '../data/itemDescEn';
import { ItemIcon } from './ItemIcon';
import {
  ArrowLeftRight,
  Backpack,
  CircleDot,
  Disc3,
  Hammer,
  Heart,
  KeyRound,
  Search,
  Store,
  Users,
  X,
} from 'lucide-react';

interface Props {
  inventory: Item[];
  party: PokemonInstance[];
  pokedollars: number;
  gems: number;
  badgesCount: number;
  mountMode: 'walk' | 'bike' | 'surf';
  onSetParty: (newParty: PokemonInstance[]) => void;
  onConsumeItem: (itemId: string, qty?: number) => void;
  onGrantItem: (itemId: string, qty: number) => void;
  onRegisterCaughtSpecies?: (speciesIds: number[]) => void;
  onUseKeyTool: (itemId: string) => void;
  addNotification: (msg: string) => void;
  onOpenTeam?: () => void;
  onOpenCrafting?: () => void;
  onClose: () => void;
}

type BagTab = 'all' | 'heal' | 'balls' | 'tms' | 'gear' | 'keys';
type ActionMode = 'use' | 'equip';

export interface PotionEffect {
  hp?: number;
  full?: boolean;
  fullHpOnly?: boolean;
  cure?: PokemonInstance['status'] | 'all';
  revivePct?: number;
  ppAll?: number | 'full';
  ppOne?: number | 'full';
  ppUpStages?: number;
}

export const POTION_HEAL_MAP: Record<string, PotionEffect> = {
  potion: { hp: 20 },
  superpotion: { hp: 60 },
  hyperpotion: { hp: 200 },
  maxpotion: { hp: 99999, fullHpOnly: true },
  fullrestore: { hp: 99999, full: true },
  freshwater: { hp: 50 },
  sodapop: { hp: 60 },
  lemonade: { hp: 80 },
  antidote: { cure: 'poison' },
  paralyzeheal: { cure: 'paralyze' },
  burnheal: { cure: 'burn' },
  iceheal: { cure: 'freeze' },
  awakening: { cure: 'sleep' },
  fullheal: { cure: 'all' },
  revive: { revivePct: 50 },
  maxrevive: { revivePct: 100 },
  ether: { ppOne: 10 },
  maxether: { ppOne: 'full' },
  elixir: { ppAll: 10 },
  maxelixir: { ppAll: 'full' },
  ppup: { ppUpStages: 1 },
  ppmax: { ppUpStages: 2 },
};

export const moveBaseMaxPp = (move: PokemonInstance['moves'][number]) => ALL_MOVES[move.id]?.maxPp ?? move.maxPp;

export const movePpEligible = (pot: PotionEffect, move: PokemonInstance['moves'][number]) => {
  if (pot.ppUpStages) return move.maxPp < Math.floor(moveBaseMaxPp(move) * 1.6);
  if (pot.ppOne || pot.ppAll) return move.pp < move.maxPp;
  return false;
};

// Evolução por pedra canônica (Gen 7 SM/USUM; também Gen1/Gen2 onde aplicável). Pedras disponíveis no jogo.
const STONE_EVOLUTION_MAP: Record<string, Record<number, number>> = {
  firestone: { 37: 38, 58: 59, 133: 136, 513: 514 }, // Vulpix→Ninetales, Growlithe→Arcanine, Eevee→Flareon, Pansear→Simisear
  waterstone: { 61: 62, 79: 80, 90: 91, 120: 121, 133: 134, 271: 272, 515: 516 }, // Poliwhirl→Poliwrath, Slowpoke→Slowbro, Shellder→Cloyster, Staryu→Starmie, Eevee→Vaporeon, Lombre→Ludicolo, Panpour→Simipour
  thunderstone: { 25: 26, 81: 82, 133: 135, 603: 604 }, // Pikachu→Raichu, Magnemite→Magneton, Eevee→Jolteon, Eelektrik→Eelektross (Charjabug→Vikavolt por nível no cânone)
  leafstone: { 44: 45, 70: 71, 102: 103, 133: 470, 274: 275, 511: 512 }, // Gloom→Vileplume, Weepinbell→Victreebel, Exeggcute→Exeggutor, Eevee→Leafeon, Nuzleaf→Shiftry, Pansage→Simisage
  moonstone: { 30: 31, 33: 34, 35: 36, 39: 40, 300: 301, 517: 518 }, // Nidorina→Nidoqueen, Nidorino→Nidoking, Clefairy→Clefable, Jigglypuff→Wigglytuff, Skitty→Delcatty, Munna→Musharna
  sunstone: { 44: 182, 191: 192, 546: 547, 548: 549, 694: 695 }, // Gloom→Bellossom, Sunkern→Sunflora, Cottonee→Whimsicott, Petilil→Lilligant, Helioptile→Heliolisk
  shinystone: { 315: 407, 176: 468, 572: 573, 669: 670 }, // Roselia→Roserade, Togetic→Togekiss, Minccino→Cinccino, Floette→Florges
  duskstone: { 198: 430, 200: 429, 609: 485, 680: 681 }, // Murkrow→Honchkrow, Misdreavus→Mismagius, Lampent→Chandelure, Doublade→Aegislash
  ovalstone: { 440: 113 }, // Happiny→Chansey
  icestone: { 10101: 10102, 10103: 10104 }, // Sandshrew/Vulpix de Alola
};

// Gênero determinístico compartilhado (utils/gender): Kirlia 280 cai no padrão 50%
import { derivedGender } from '../utils/gender';
const dawnStoneTarget = (pk: PokemonInstance): number | undefined => {
  if (pk.speciesId === 280 && derivedGender(pk) === 'male') return 475;
  if (pk.speciesId === 361 && derivedGender(pk) === 'female') return 478;
  return undefined;
};

// Fusões do Necrozma (Gen7): item -> { espécie origem -> espécie fundida }
const FUSION_TARGETS: Record<string, Record<number, number>> = {
  nsolarizer: { 800: 10155 },
  nlunarizer: { 800: 10156 },
  ultranecroziumz: { 10155: 10157, 10156: 10157 },
};

// Itens de transformação de forma (Gen7): item -> { espécie -> formId destino (null = forma base) }
const FORM_ITEM_TARGETS: Record<string, Record<number, number | null>> = {
  nectarred: { 741: null },
  nectaryellow: { 741: 10123 },
  nectarpink: { 741: 10124 },
  nectarpurple: { 741: 10125 },
  rotomheat: { 479: 10008 },
  rotomwash: { 479: 10009 },
  rotomfrost: { 479: 10010 },
  rotomfan: { 479: 10011 },
  rotommow: { 479: 10012 },
  gracidea: { 492: 10006 },
  revealmirror: { 641: 10019, 642: 10020, 645: 10021 },
  zygardecube: { 718: 10181 },
};
const FORM_ITEM_CONSUMABLE = new Set(['nectarred', 'nectaryellow', 'nectarpink', 'nectarpurple', 'gracidea']);

// Memories do Silvally / Plates do Arceus equipados trocam o tipo (Multi-Attack segue o tipo)
export const MEMORY_TYPES: Record<string, ElementType> = {
  normalmemory: 'Normal', firememory: 'Fire', watermemory: 'Water', electricmemory: 'Electric',
  grassmemory: 'Grass', icememory: 'Ice', fightingmemory: 'Fighting', poisonmemory: 'Poison',
  groundmemory: 'Ground', flyingmemory: 'Flying', psychicmemory: 'Psychic', bugmemory: 'Bug',
  rockmemory: 'Rock', ghostmemory: 'Ghost', dragonmemory: 'Dragon', darkmemory: 'Dark',
  steelmemory: 'Steel', fairymemory: 'Fairy',
};
export const PLATE_TYPES: Record<string, ElementType> = {
  blankplate: 'Normal', flameplate: 'Fire', splashplate: 'Water', zapplate: 'Electric',
  meadowplate: 'Grass', icicleplate: 'Ice', fistplate: 'Fighting', toxicplate: 'Poison',
  earthplate: 'Ground', skyplate: 'Flying', mindplate: 'Psychic', insectplate: 'Bug',
  stoneplate: 'Rock', spookyplate: 'Ghost', dracoplate: 'Dragon', dreadplate: 'Dark',
  ironplate: 'Steel', pixieplate: 'Fairy',
};

const HEAL_BERRY_IDS = new Set([
  'oranberry',
  'sitrusberry',
  'cheriberry',
  'chestoberry',
  'pechaberry',
  'rawstberry',
  'aspearberry',
  'lumberry',
  'leppaberry',
  'enigmaberry',
]);

function getSellPrice(item: Item): number {
  if (item.id === 'starpiece') return 9800;
  if (item.price > 0) return Math.max(25, Math.floor(item.price * 0.5));
  if (item.gemPrice && item.gemPrice > 0) return Math.max(150, item.gemPrice * 25);
  if (item.rarity === 'legendary') return 900;
  if (item.rarity === 'epic') return 450;
  if (item.rarity === 'rare') return 250;
  if (item.rarity === 'uncommon') return 120;
  return 60;
}

function getCategoryLabel(item: Item, uiLang: UiLanguage): string {
  if (item.category === 'potion') return uiLang === 'en' ? 'Healing' : 'Cura';
  if (item.category === 'ball') return 'Poké Ball';
  if (item.category === 'tm') return uiLang === 'en' ? 'TM (Move)' : 'TM (Golpe)';
  if (item.category === 'hm') return uiLang === 'en' ? 'HM (Reusable)' : 'HM (Reutilizável)';
  if (item.category === 'berry') return 'Berry';
  if (item.category === 'held') return uiLang === 'en' ? 'Equippable' : 'Equipável';
  if (item.category === 'stone') return uiLang === 'en' ? 'Evolution Stone' : 'Pedra Evolutiva';
  if (item.category === 'vitamin') return uiLang === 'en' ? 'Training' : 'Treino';
  if (item.category === 'rare') return uiLang === 'en' ? 'Relic' : 'Relíquia';
  if (item.category === 'material') return uiLang === 'en' ? 'Ore / Forge' : 'Minério / Forja';
  if (item.category === 'charm') return uiLang === 'en' ? 'Active Charm' : 'Charm Ativo';
  return uiLang === 'en' ? 'Tool' : 'Ferramenta';
}

export const BagInventory: React.FC<Props> = ({
  inventory,
  party,
  pokedollars,
  gems,
  badgesCount,
  mountMode,
  onSetParty,
  onConsumeItem,
  onGrantItem,
  onRegisterCaughtSpecies,
  onUseKeyTool,
  addNotification,
  onOpenTeam,
  onOpenCrafting,
  onClose,
}) => {
  const uiLang = useUiLanguage();
  const [tab, setTab] = useState<BagTab>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>('');
  const [actionMode, setActionMode] = useState<ActionMode>('use');
  const [feedback, setFeedback] = useState<{ text: string; tone: 'ok' | 'warn' } | null>(null);
  const [pendingTmTarget, setPendingTmTarget] = useState<{ pokemonUid: string; itemId: string } | null>(null);
  const [pendingPpTarget, setPendingPpTarget] = useState<{ pokemonUid: string; itemId: string } | null>(null);

  const isKeyUnlocked = (item: Item) =>
    item.count > 0 ||
    (item.id === 'bicycle' && badgesCount >= 1) ||
    (item.id === 'surfboard' && badgesCount >= 2);

  const backpackItems = useMemo(
    () => inventory.filter((i) => i.count > 0 && i.category !== 'key' && i.category !== 'charm'),
    [inventory]
  );

  const keyAndCharmItems = useMemo(
    () =>
      inventory.filter(
        (i) =>
          (i.category === 'key' && isKeyUnlocked(i)) ||
          (i.category === 'charm' && i.count > 0)
      ),
    [inventory, badgesCount]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list =
      tab === 'keys'
        ? keyAndCharmItems
        : backpackItems.filter((item) => {
            if (tab === 'heal') {
              return item.category === 'potion' || (item.category === 'berry' && HEAL_BERRY_IDS.has(item.id));
            }
            if (tab === 'balls') {
              return item.category === 'ball';
            }
            if (tab === 'tms') {
              return item.category === 'tm' || item.category === 'hm';
            }
            if (tab === 'gear') {
              return (
                item.category === 'held' ||
                item.category === 'stone' ||
                item.category === 'vitamin' ||
                item.category === 'rare' ||
                item.category === 'material' ||
                (item.category === 'berry' && !HEAL_BERRY_IDS.has(item.id))
              );
            }
            return true;
          });

    if (!q) return list;
    return list.filter((i) => i.name.toLowerCase().includes(q) || i.description.toLowerCase().includes(q));
  }, [tab, search, backpackItems, keyAndCharmItems]);

  const selectedItem =
    filteredItems.find((i) => i.id === selectedId) || filteredItems[0] || null;

  useEffect(() => {
    if (selectedItem && selectedItem.id !== selectedId) {
      setSelectedId(selectedItem.id);
    } else if (!selectedItem && selectedId) {
      setSelectedId('');
    }
  }, [selectedItem, selectedId]);

  const berryMeta = selectedItem ? BERRY_MAP[selectedItem.id] : undefined;
  const selectedTmEntry = selectedItem ? TM_HM_BY_ITEM_ID[selectedItem.id] : undefined;
  const canUseOnPokemon = Boolean(
    selectedItem &&
      (selectedItem.category === 'potion' ||
        selectedItem.category === 'stone' ||
        selectedItem.category === 'vitamin' ||
        selectedItem.category === 'tm' ||
        selectedItem.category === 'hm' ||
        selectedItem.id === 'abilitypatch' ||
        selectedItem.id === 'bottlecap' ||
        selectedItem.id in FUSION_TARGETS ||
        selectedItem.id in FORM_ITEM_TARGETS ||
        selectedItem.id === 'mysterybox' ||
        (selectedItem.category === 'berry' &&
          Boolean(
            berryMeta?.healHp ||
              berryMeta?.healPct ||
              berryMeta?.cureStatus ||
              berryMeta?.restorePp ||
              berryMeta?.evStat ||
              berryMeta?.expGain
          )))
  );
  const canEquipHeld = Boolean(
    selectedItem &&
      (selectedItem.category === 'held' ||
        Boolean(
          berryMeta &&
            (berryMeta.resistType ||
              ['oranberry', 'sitrusberry', 'lumberry', 'persimberry', 'cheriberry', 'chestoberry', 'pechaberry', 'rawstberry', 'aspearberry', 'starfberry', 'leppaberry', 'enigmaberry', 'figyberry', 'iappaberry', 'aguavberry', 'wikiberry', 'magoberry', 'liechiberry', 'ganlonberry', 'salacberry', 'petayaberry', 'apicotberry', 'keeberry', 'marangaberry', 'rowapberry'].includes(selectedItem.id))
        ))
  );
  const isMarketSellable = Boolean(
    selectedItem &&
      selectedItem.category !== 'key' &&
      selectedItem.category !== 'charm' &&
      selectedItem.category !== 'hm' &&
      selectedItem.count > 0
  );

  useEffect(() => {
    setPendingTmTarget(null);
    setPendingPpTarget(null);
    if (!selectedItem) return;
    if (canUseOnPokemon) {
      setActionMode('use');
    } else if (canEquipHeld) {
      setActionMode('equip');
    } else {
      setActionMode('use');
    }
  }, [selectedItem?.id, canUseOnPokemon, canEquipHeld]);

  const pushFeedback = (text: string, tone: 'ok' | 'warn' = 'ok') => {
    setFeedback({ text, tone });
    addNotification(text);
  };

  const updatePartyPokemon = (updated: PokemonInstance) => {
    onSetParty(party.map((p) => (p.uid === updated.uid ? updated : p)));
  };

  const getPokemonTargetStatus = (
    pk: PokemonInstance,
    item: Item,
    mode: ActionMode
  ): { ok: boolean; hint: string } => {
    if (mode === 'equip') {
      if (pk.heldItem === item.id) return { ok: false, hint: uiLang === 'en' ? 'Already equipped' : 'Já equipado' };
      return { ok: true, hint: pk.heldItem ? uiLang === 'en' ? 'Swap' : 'Trocar' : uiLang === 'en' ? 'Equip' : 'Equipar' };
    }

    if (item.category === 'potion') {
      const pot = POTION_HEAL_MAP[item.id];
      if (!pot) return { ok: false, hint: uiLang === 'en' ? 'Unavailable' : 'Indisponível' };
      if (pot.revivePct) {
        return pk.stats.hp <= 0 ? { ok: true, hint: uiLang === 'en' ? 'Revive' : 'Reviver' } : { ok: false, hint: uiLang === 'en' ? 'Not fainted' : 'Não desmaiado' };
      }
      if (pk.stats.hp <= 0) return { ok: false, hint: uiLang === 'en' ? 'Fainted' : 'Desmaiado' };
      if (pot.cure) {
        const matches = pot.cure === 'all' ? pk.status !== 'none' : pk.status === pot.cure || (pot.cure === 'poison' && pk.status === 'toxic');
        return matches ? { ok: true, hint: uiLang === 'en' ? 'Heal' : 'Curar' } : { ok: false, hint: uiLang === 'en' ? 'No effect' : 'Sem efeito' };
      }
      if (pot.ppOne || pot.ppUpStages) {
        return pk.moves.some((m) => movePpEligible(pot, m)) ? { ok: true, hint: uiLang === 'en' ? 'Choose move' : 'Escolher golpe' } : { ok: false, hint: uiLang === 'en' ? 'PP full' : 'PP cheio' };
      }
      if (pot.ppAll) {
        return pk.moves.some((m) => movePpEligible(pot, m)) ? { ok: true, hint: uiLang === 'en' ? 'Restore PP' : 'Restaurar PP' } : { ok: false, hint: uiLang === 'en' ? 'PP full' : 'PP cheio' };
      }
      if (pot.full || pot.fullHpOnly) {
        if (pk.stats.hp >= pk.stats.maxHp && (pot.fullHpOnly || pk.status === 'none')) {
          return { ok: false, hint: uiLang === 'en' ? 'Healthy' : 'Saudável' };
        }
        return { ok: true, hint: uiLang === 'en' ? 'Restore' : 'Restaurar' };
      }
      if (pk.stats.hp >= pk.stats.maxHp) return { ok: false, hint: uiLang === 'en' ? 'HP full' : 'HP cheio' };
      return { ok: true, hint: `+${Math.min(pot.hp ?? 0, pk.stats.maxHp - pk.stats.hp)} HP` };
    }

    if (item.category === 'berry') {
      const preview = applyBerryOutOfBattle(pk, item.id);
      if (!preview.changed) return { ok: false, hint: uiLang === 'en' ? 'No effect' : 'Sem efeito' };
      return { ok: true, hint: uiLang === 'en' ? 'Apply' : 'Aplicar' };
    }

    if (item.id === 'rarecandy') {
      return pk.level >= 100 ? { ok: false, hint: uiLang === 'en' ? 'Lv.100' : 'Nv.100' } : { ok: true, hint: uiLang === 'en' ? '+1 Level' : '+1 Nível' };
    }

    const vitaminStat = VITAMIN_EV_STAT[item.id];
    if (vitaminStat) {
      const statKey: keyof StatBlock = vitaminStat;
      const totalEvs = Object.values(pk.evs).reduce((a, b) => a + b, 0);
      if (pk.evs[statKey] >= 100) return { ok: false, hint: 'EV ≥100' };
      if (totalEvs >= 510 || pk.evs[statKey] >= 252) return { ok: false, hint: uiLang === 'en' ? 'Max EV' : 'EV máx.' };
      return { ok: true, hint: `+${Math.min(10, 100 - pk.evs[statKey], 510 - totalEvs, 252 - pk.evs[statKey])} ${statKey.toUpperCase()}` };
    }

    if (item.id in FUSION_TARGETS) {
      const fusedId = FUSION_TARGETS[item.id][pk.speciesId];
      const fusedSp = fusedId ? POKEMON_SPECIES.find((s) => s.id === fusedId) : undefined;
      return fusedSp ? { ok: true, hint: `-> ${fusedSp.name}` } : { ok: false, hint: uiLang === 'en' ? 'Requires Necrozma' : 'Requer Necrozma' };
    }

    if (item.id === 'mysterybox') {
      return party.length >= 6 ? { ok: false, hint: uiLang === 'en' ? 'Party full' : 'Equipe cheia' } : { ok: true, hint: uiLang === 'en' ? 'Open' : 'Abrir' };
    }

    if (item.id in FORM_ITEM_TARGETS) {
      const formMap = FORM_ITEM_TARGETS[item.id];
      if (!(pk.speciesId in formMap)) {
        const reqId = Object.keys(formMap)[0];
        const reqSp = POKEMON_SPECIES.find((s) => s.id === Number(reqId));
        return { ok: false, hint: uiLang === 'en' ? `Requires ${reqSp?.name ?? 'species'}` : `Requer ${reqSp?.name ?? 'espécie'}` };
      }
      const targetFormId = formMap[pk.speciesId];
      const isRevert = targetFormId === null || pk.formId === targetFormId;
      if (isRevert && !pk.formId) return { ok: false, hint: uiLang === 'en' ? 'Base form' : 'Forma base' };
      return { ok: true, hint: isRevert ? uiLang === 'en' ? 'Revert' : 'Reverter' : uiLang === 'en' ? 'Transform' : 'Transformar' };
    }

    if (item.id === 'abilitypatch') {
      return pk.isHiddenAbility ? { ok: false, hint: uiLang === 'en' ? 'Already HA' : 'Já HA' } : { ok: true, hint: 'Hidden' };
    }

    if (item.id === 'bottlecap') {
      const allMax = Object.values(pk.ivs).every((v) => v >= 31);
      return allMax ? { ok: false, hint: 'IVs 31' } : { ok: true, hint: 'Max IVs' };
    }

    if (item.category === 'stone') {
      if (pk.heldItem === 'everstone') return { ok: false, hint: 'Everstone' };
      const targetId = item.id === 'dawnstone' ? dawnStoneTarget(pk) : STONE_EVOLUTION_MAP[item.id]?.[pk.speciesId];
      const evoSp = targetId ? POKEMON_SPECIES.find((s) => s.id === targetId) : undefined;
      return evoSp ? { ok: true, hint: `-> ${evoSp.name}` } : { ok: false, hint: uiLang === 'en' ? 'Incompatible' : 'Incompatível' };
    }

    if (item.category === 'tm' || item.category === 'hm') {
      const entry = TM_HM_BY_ITEM_ID[item.id];
      const sp = POKEMON_SPECIES.find((s) => s.id === pk.speciesId);
      if (!entry || !sp) return { ok: false, hint: uiLang === 'en' ? 'Incompatible' : 'Incompatível' };
      if (pk.moves.some((m) => m.id === entry.move.id)) {
        return { ok: false, hint: uiLang === 'en' ? 'Already knows' : 'Já conhece' };
      }
      if (!canSpeciesLearnTmHm(sp, item.id)) {
        return { ok: false, hint: uiLang === 'en' ? 'Incompatible' : 'Incompatível' };
      }
      return { ok: true, hint: pk.moves.length >= 4 ? uiLang === 'en' ? 'Replace' : 'Substituir' : uiLang === 'en' ? 'Teach' : 'Ensinar' };
    }

    return { ok: false, hint: '—' };
  };

  const handleApplyToPokemon = (pk: PokemonInstance) => {
    if (!selectedItem || selectedItem.count <= 0) return;
    const item = selectedItem;
    const sp = POKEMON_SPECIES.find((s) => s.id === pk.speciesId);

    if (actionMode === 'equip') {
      if (pk.heldItem === item.id) {
        pushFeedback(uiLang === 'en' ? `${pk.name} is already holding ${item.name}.` : `${pk.name} já está segurando ${item.name}.`, 'warn');
        return;
      }
      sound.playClick();
      const prevHeldId = pk.heldItem;
      if (prevHeldId) {
        onGrantItem(prevHeldId, 1);
      }
      onConsumeItem(item.id, 1);
      let equippedMon: PokemonInstance = { ...pk, heldItem: item.id };
      if (pk.speciesId === 412 && item.id === 'trashcloak') equippedMon = applyAlternateForm(equippedMon, ALTERNATE_FORM_META[10035] ?? null);
      else if (pk.speciesId === 412 && item.id === 'sandycloak') equippedMon = applyAlternateForm(equippedMon, ALTERNATE_FORM_META[10034] ?? null);
      else if (pk.speciesId === 413 && item.id === 'trashcloak') equippedMon = applyAlternateForm(equippedMon, ALTERNATE_FORM_META[10005] ?? null);
      else if (pk.speciesId === 413 && item.id === 'sandycloak') equippedMon = applyAlternateForm(equippedMon, ALTERNATE_FORM_META[10004] ?? null);
      else if (pk.speciesId === 487 && item.id === 'griseousorb') equippedMon = applyAlternateForm(equippedMon, ALTERNATE_FORM_META[10007] ?? null);
      else if (pk.speciesId === 773 && item.id in MEMORY_TYPES) equippedMon = { ...equippedMon, types: [MEMORY_TYPES[item.id]] };
      else if (pk.speciesId === 493 && item.id in PLATE_TYPES) equippedMon = { ...equippedMon, types: [PLATE_TYPES[item.id]] };
      updatePartyPokemon(equippedMon);
      const prevName = prevHeldId
        ? inventory.find((i) => i.id === prevHeldId)?.name || prevHeldId
        : null;
      pushFeedback(
        prevName
          ? uiLang === 'en' ? `${item.name} equipped on ${pk.name} (${prevName} returned to your bag).` : `${item.name} equipado em ${pk.name} (${prevName} devolvido à mochila).`
          : uiLang === 'en' ? `${item.name} equipped on ${pk.name}!` : `${item.name} equipado em ${pk.name}!`
      );
      return;
    }

    if (item.category === 'potion') {
      const pot = POTION_HEAL_MAP[item.id];
      if (!pot) return;
      if (pot.revivePct) {
        if (pk.stats.hp > 0) {
          pushFeedback(uiLang === 'en' ? `${pk.name} is not fainted.` : `${pk.name} não está desmaiado.`, 'warn');
          return;
        }
        sound.playHeal();
        onConsumeItem(item.id, 1);
        const revivedHp = Math.max(1, Math.floor(pk.stats.maxHp * (pot.revivePct / 100)));
        updatePartyPokemon({ ...pk, status: 'none', stats: { ...pk.stats, hp: revivedHp } });
        pushFeedback(uiLang === 'en' ? `${item.name} revived ${pk.name} with ${revivedHp} HP!` : `${item.name} reviveu ${pk.name} com ${revivedHp} HP!`);
        return;
      }
      if (pk.stats.hp <= 0) {
        pushFeedback(uiLang === 'en' ? `${pk.name} has fainted! Use a Revive or the Pokémon Center.` : `${pk.name} está desmaiado! Use um Revive ou o Centro Pokémon.`, 'warn');
        return;
      }
      if (pot.cure) {
        const matches = pot.cure === 'all' ? pk.status !== 'none' : pk.status === pot.cure || (pot.cure === 'poison' && pk.status === 'toxic');
        if (!matches) {
          pushFeedback(uiLang === 'en' ? `${item.name} has no effect on ${pk.name}.` : `${item.name} não tem efeito em ${pk.name}.`, 'warn');
          return;
        }
        sound.playHeal();
        onConsumeItem(item.id, 1);
        updatePartyPokemon({ ...pk, status: 'none' });
        pushFeedback(uiLang === 'en' ? `${item.name} cured ${pk.name}'s status!` : `${item.name} curou o status de ${pk.name}!`);
        return;
      }
      if (pot.ppOne || pot.ppUpStages) {
        if (!pk.moves.some((m) => movePpEligible(pot, m))) {
          pushFeedback(uiLang === 'en' ? `No move of ${pk.name} needs ${item.name}.` : `Nenhum golpe de ${pk.name} precisa de ${item.name}.`, 'warn');
          return;
        }
        sound.playClick();
        setPendingPpTarget((prev) =>
          prev && prev.pokemonUid === pk.uid && prev.itemId === item.id ? null : { pokemonUid: pk.uid, itemId: item.id }
        );
        return;
      }
      if (pot.ppAll) {
        if (!pk.moves.some((m) => movePpEligible(pot, m))) {
          pushFeedback(uiLang === 'en' ? `${pk.name}'s PP are already full.` : `Os PP de ${pk.name} já estão cheios.`, 'warn');
          return;
        }
        sound.playHeal();
        onConsumeItem(item.id, 1);
        updatePartyPokemon({
          ...pk,
          moves: pk.moves.map((m) => ({ ...m, pp: pot.ppAll === 'full' ? m.maxPp : Math.min(m.maxPp, m.pp + (pot.ppAll as number)) })),
        });
        pushFeedback(uiLang === 'en' ? `${item.name} restored ${pk.name}'s PP!` : `${item.name} restaurou os PP de ${pk.name}!`);
        return;
      }
      if (pot.full || pot.fullHpOnly) {
        if (pk.stats.hp >= pk.stats.maxHp && (pot.fullHpOnly || pk.status === 'none')) {
          pushFeedback(uiLang === 'en' ? `${pk.name} is already perfect.` : `${pk.name} já está perfeito.`, 'warn');
          return;
        }
        sound.playHeal();
        onConsumeItem(item.id, 1);
        updatePartyPokemon({
          ...pk,
          status: pot.full ? 'none' : pk.status,
          stats: { ...pk.stats, hp: pk.stats.maxHp },
        });
        pushFeedback(uiLang === 'en' ? `${item.name} fully restored ${pk.name}!` : `${item.name} restaurou ${pk.name} completamente!`);
        return;
      }

      if (pk.stats.hp >= pk.stats.maxHp) {
        pushFeedback(uiLang === 'en' ? `${pk.name}'s HP is already full.` : `${pk.name} já está com o HP cheio.`, 'warn');
        return;
      }
      const nextHp = Math.min(pk.stats.maxHp, pk.stats.hp + (pot.hp ?? 0));
      const healed = nextHp - pk.stats.hp;
      sound.playHeal();
      onConsumeItem(item.id, 1);
      updatePartyPokemon({
        ...pk,
        stats: { ...pk.stats, hp: nextHp },
      });
      pushFeedback(uiLang === 'en' ? `${pk.name} recovered +${healed} HP with ${item.name}!` : `${pk.name} recuperou +${healed} HP com ${item.name}!`);
      return;
    }

    if (item.category === 'berry') {
      const res = applyBerryOutOfBattle(pk, item.id);
      if (!res.changed) {
        pushFeedback(res.message, 'warn');
        return;
      }
      sound.playHeal();
      onConsumeItem(item.id, 1);
      updatePartyPokemon(res.pokemon);
      if (res.evolvedIds.length > 0) {
        onRegisterCaughtSpecies?.(res.evolvedIds);
      }
      pushFeedback(res.message);
      return;
    }

    if (item.id === 'rarecandy') {
      if (pk.level >= 100) {
        pushFeedback(uiLang === 'en' ? `${pk.name} is already at Level 100.` : `${pk.name} já está no Nível 100.`, 'warn');
        return;
      }
      sound.playBadge();
      onConsumeItem(item.id, 1);
      let res = levelUpWithCandy(pk);
      let mon = res.pokemon;
      if (res.pendingEvolutions && res.pendingEvolutions.length > 0) {
        const evo = res.pendingEvolutions[0];
        mon = resolvePendingEvolution(mon, evo.toSpeciesId);
        res.notifications.push(uiLang === 'en' ? `Congratulations! ${pk.name} evolved into ${evo.toName}!` : `Parabéns! ${pk.name} evoluiu para ${evo.toName}!`);
        res.evolvedIds = [...(res.evolvedIds || []), evo.toSpeciesId];
      }
      updatePartyPokemon(mon);
      if (res.evolvedIds.length > 0) {
        onRegisterCaughtSpecies?.(res.evolvedIds);
      }
      pushFeedback(res.notifications[res.notifications.length - 1] || (uiLang === 'en' ? `${pk.name} reached Lv.${mon.level}!` : `${pk.name} subiu para Nv.${mon.level}!`));
      return;
    }

    const vitaminStat = VITAMIN_EV_STAT[item.id];
    if (vitaminStat) {
      if (!sp) return;
      const statKey: keyof StatBlock = vitaminStat;
      const totalEvs = Object.values(pk.evs).reduce((a, b) => a + b, 0);
      if (pk.evs[statKey] >= 100) {
        pushFeedback(
          uiLang === 'en' ? `⚠️ Vitamins only work up to 100 EVs — ${pk.name} already has ${pk.evs[statKey]} EVs in ${statKey.toUpperCase()}. Train against Pokémon that give that EV!` : `⚠️ Vitaminas só funcionam até 100 EVs — ${pk.name} já tem ${pk.evs[statKey]} EVs em ${statKey.toUpperCase()}. Treine contra Pokémon que dão esse EV!`,
          'warn'
        );
        return;
      }
      if (totalEvs >= 510 || pk.evs[statKey] >= 252) {
        pushFeedback(uiLang === 'en' ? `EV limit reached for ${pk.name}.` : `Limite de EVs atingido para ${pk.name}.`, 'warn');
        return;
      }
      const vitAllowed = Math.min(10, 100 - pk.evs[statKey], 510 - totalEvs, 252 - pk.evs[statKey]);
      if (vitAllowed <= 0) {
        pushFeedback(uiLang === 'en' ? `EV limit reached for ${pk.name}.` : `Limite de EVs atingido para ${pk.name}.`, 'warn');
        return;
      }
      sound.playClick();
      onConsumeItem(item.id, 1);
      const nextEvs = { ...pk.evs, [statKey]: pk.evs[statKey] + vitAllowed };
      const nextStats = calculateStats(sp, pk.level, pk.ivs, nextEvs, pk.nature);
      updatePartyPokemon({
        ...pk,
        evs: nextEvs,
        stats: { ...nextStats, hp: Math.min(nextStats.maxHp, pk.stats.hp) },
      });
      pushFeedback(uiLang === 'en' ? `+${vitAllowed} EV in ${statKey.toUpperCase()} applied to ${pk.name}!` : `+${vitAllowed} EV em ${statKey.toUpperCase()} aplicado em ${pk.name}!`);
      return;
    }

    if (item.id in FUSION_TARGETS) {
      const fusedId = FUSION_TARGETS[item.id][pk.speciesId];
      const fusedSp = fusedId ? POKEMON_SPECIES.find((s) => s.id === fusedId) : undefined;
      if (!fusedSp) {
        pushFeedback(uiLang === 'en' ? `${item.name} only works on a Necrozma (or fused form).` : `${item.name} só funciona num Necrozma (ou forma fundida).`, 'warn');
        return;
      }
      sound.playBadge();
      onConsumeItem(item.id, 1);
      const fused = evolvePokemonInstance(pk, fusedSp);
      updatePartyPokemon(fused);
      onRegisterCaughtSpecies?.([fusedSp.id]);
      pushFeedback(uiLang === 'en' ? `${item.name} fused ${pk.name} into ${fusedSp.name}!` : `${item.name} fundiu ${pk.name} em ${fusedSp.name}!`);
      return;
    }

    if (item.id === 'mysterybox') {
      if (party.length >= 6) {
        pushFeedback(uiLang === 'en' ? 'Your party is full! Free up a spot to open the Mystery Box.' : 'Sua equipe está cheia! Libere um espaço para abrir a Mystery Box.', 'warn');
        return;
      }
      const meltanSp = POKEMON_SPECIES.find((s) => s.id === 808);
      if (!meltanSp) return;
      sound.playBadge();
      onConsumeItem(item.id, 1);
      const meltan = createPokemonInstance(meltanSp, 30);
      onSetParty([...party, meltan]);
      onRegisterCaughtSpecies?.([808]);
      pushFeedback(uiLang === 'en' ? '📦 The Mystery Box attracted a wild Meltan!' : '📦 A Mystery Box atraiu um Meltan selvagem!');
      return;
    }

    if (item.id in FORM_ITEM_TARGETS) {
      const formMap = FORM_ITEM_TARGETS[item.id];
      if (!(pk.speciesId in formMap)) {
        pushFeedback(uiLang === 'en' ? `${item.name} has no effect on ${pk.name}.` : `${item.name} não tem efeito em ${pk.name}.`, 'warn');
        return;
      }
      const targetFormId = formMap[pk.speciesId];
      const reverting = targetFormId === null || pk.formId === targetFormId;
      const meta = reverting ? null : ALTERNATE_FORM_META[targetFormId as number] ?? null;
      if (!reverting && !meta) {
        pushFeedback(uiLang === 'en' ? `${item.name} has no effect on ${pk.name}.` : `${item.name} não tem efeito em ${pk.name}.`, 'warn');
        return;
      }
      sound.playBadge();
      if (FORM_ITEM_CONSUMABLE.has(item.id)) onConsumeItem(item.id, 1);
      updatePartyPokemon(applyAlternateForm(pk, meta));
      pushFeedback(reverting ? (uiLang === 'en' ? `${pk.name} reverted to its base form!` : `${pk.name} voltou à forma base!`) : (uiLang === 'en' ? `${pk.name} transformed!` : `${pk.name} transformou-se!`));
      return;
    }

    if (item.id === 'abilitypatch') {
      if (!sp) return;
      if (pk.isHiddenAbility) {
        pushFeedback(uiLang === 'en' ? `${pk.name} already has a Hidden Ability (${pk.ability}).` : `${pk.name} já possui Hidden Ability (${pk.ability}).`, 'warn');
        return;
      }
      sound.playShiny();
      onConsumeItem(item.id, 1);
      updatePartyPokemon({ ...pk, ability: sp.hiddenAbility, isHiddenAbility: true });
      pushFeedback(uiLang === 'en' ? `${pk.name} received the Hidden Ability: ${sp.hiddenAbility}!` : `${pk.name} recebeu a Hidden Ability: ${sp.hiddenAbility}!`);
      return;
    }

    if (item.id === 'bottlecap') {
      if (!sp) return;
      if (Object.values(pk.ivs).every((v) => v >= 31)) {
        pushFeedback(uiLang === 'en' ? `${pk.name} already has all IVs at 31/31.` : `${pk.name} já tem todos os IVs em 31/31.`, 'warn');
        return;
      }
      sound.playShiny();
      onConsumeItem(item.id, 1);
      const maxIvs: StatBlock = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
      const nextStats = calculateStats(sp, pk.level, maxIvs, pk.evs, pk.nature);
      updatePartyPokemon({
        ...pk,
        ivs: maxIvs,
        stats: {
          ...nextStats,
          hp:
            pk.stats.hp > 0
              ? Math.min(nextStats.maxHp, pk.stats.hp + Math.max(0, nextStats.maxHp - pk.stats.maxHp))
              : 0,
        },
      });
      pushFeedback(uiLang === 'en' ? `${pk.name}'s IVs maximized to 31/31!` : `IVs de ${pk.name} maximizados para 31/31!`);
      return;
    }

    if (item.category === 'stone') {
      if (pk.heldItem === 'everstone') {
        pushFeedback(uiLang === 'en' ? `${pk.name} is holding an Everstone and won't evolve!` : `${pk.name} segura uma Everstone e não vai evoluir!`, 'warn');
        return;
      }
      const targetId = item.id === 'dawnstone' ? dawnStoneTarget(pk) : STONE_EVOLUTION_MAP[item.id]?.[pk.speciesId];
      const evoTarget = targetId ? POKEMON_SPECIES.find((s) => s.id === targetId) : undefined;
      if (!evoTarget) {
        pushFeedback(uiLang === 'en' ? `${item.name} is not compatible with ${pk.name}.` : `${item.name} não é compatível com ${pk.name}.`, 'warn');
        return;
      }
      sound.playBadge();
      onConsumeItem(item.id, 1);
      const evolved = evolvePokemonInstance(pk, evoTarget);
      updatePartyPokemon(evolved);
      onRegisterCaughtSpecies?.([evoTarget.id]);
      pushFeedback(uiLang === 'en' ? `${pk.name} evolved into ${evoTarget.name}!` : `${pk.name} evoluiu para ${evoTarget.name}!`);
      return;
    }

    if (item.category === 'tm' || item.category === 'hm') {
      const entry = TM_HM_BY_ITEM_ID[item.id];
      if (!entry || !sp) return;
      if (pk.moves.some((m) => m.id === entry.move.id)) {
        pushFeedback(uiLang === 'en' ? `${pk.name} already knows ${entry.move.name}!` : `${pk.name} já conhece ${entry.move.name}!`, 'warn');
        return;
      }
      if (!canSpeciesLearnTmHm(sp, item.id)) {
        pushFeedback(uiLang === 'en' ? `${pk.name} is not compatible with ${entry.code} · ${entry.move.name}.` : `${pk.name} não é compatível com ${entry.code} · ${entry.move.name}.`, 'warn');
        return;
      }
      if (pk.moves.length < 4) {
        sound.playBadge();
        const learnedMove = { ...entry.move, pp: entry.move.maxPp };
        updatePartyPokemon({ ...pk, moves: [...pk.moves, learnedMove] });
        if (!entry.isHm) onConsumeItem(item.id, 1);
        setPendingTmTarget(null);
        pushFeedback(
          uiLang === 'en' ? `${pk.name} learned ${entry.move.name} (${entry.code})${entry.isHm ? ' · HM kept!' : '!'}` : `${pk.name} aprendeu ${entry.move.name} (${entry.code})${entry.isHm ? ' · HM preservada!' : '!'}`
        );
        return;
      }
      sound.playClick();
      setPendingTmTarget((prev) =>
        prev && prev.pokemonUid === pk.uid && prev.itemId === item.id
          ? null
          : { pokemonUid: pk.uid, itemId: item.id }
      );
    }
  };

  const handleApplyPpToMove = (pk: PokemonInstance, moveIdx: number) => {
    if (!selectedItem) return;
    const pot = POTION_HEAL_MAP[selectedItem.id];
    if (!pot) return;
    const target = pk.moves[moveIdx];
    if (!target || !movePpEligible(pot, target)) {
      pushFeedback(uiLang === 'en' ? `This move doesn't need ${selectedItem.name}.` : `Este golpe não precisa de ${selectedItem.name}.`, 'warn');
      return;
    }
    const nextMoves = pk.moves.map((mv, idx) => {
      if (idx !== moveIdx) return mv;
      if (pot.ppUpStages) {
        const base = moveBaseMaxPp(mv);
        const delta = Math.min(Math.floor(base * 0.2) * pot.ppUpStages, Math.floor(base * 1.6) - mv.maxPp);
        return { ...mv, maxPp: mv.maxPp + delta, pp: Math.min(mv.maxPp + delta, mv.pp + delta) };
      }
      if (pot.ppOne === 'full') return { ...mv, pp: mv.maxPp };
      return { ...mv, pp: Math.min(mv.maxPp, mv.pp + (pot.ppOne as number)) };
    });
    sound.playHeal();
    onConsumeItem(selectedItem.id, 1);
    updatePartyPokemon({ ...pk, moves: nextMoves });
    setPendingPpTarget(null);
    pushFeedback(uiLang === 'en' ? `${selectedItem.name} applied to ${pk.name}'s ${target.name}!` : `${selectedItem.name} aplicado em ${target.name} de ${pk.name}!`);
  };

  const handleReplaceTmMove = (pk: PokemonInstance, slotIdx: number) => {
    if (!selectedItem || !selectedTmEntry) return;
    if (slotIdx < 0 || slotIdx >= pk.moves.length) return;
    const oldMove = pk.moves[slotIdx];
    const nextMoves = pk.moves.map((m, idx) =>
      idx === slotIdx ? { ...selectedTmEntry.move, pp: selectedTmEntry.move.maxPp } : m
    );
    sound.playBadge();
    updatePartyPokemon({ ...pk, moves: nextMoves });
    if (!selectedTmEntry.isHm) onConsumeItem(selectedItem.id, 1);
    setPendingTmTarget(null);
    pushFeedback(
      uiLang === 'en' ? `${pk.name} forgot ${oldMove.name} and learned ${selectedTmEntry.move.name} (${selectedTmEntry.code})!` : `${pk.name} esqueceu ${oldMove.name} e aprendeu ${selectedTmEntry.move.name} (${selectedTmEntry.code})!`
    );
  };

  const handleUnequip = (pk: PokemonInstance) => {
    if (!pk.heldItem) return;
    const oldName = inventory.find((i) => i.id === pk.heldItem)?.name || pk.heldItem;
    const oldItemId = pk.heldItem;
    sound.playClick();
    onGrantItem(oldItemId, 1);
    let cleanedMon: PokemonInstance = { ...pk, heldItem: undefined };
    if (((pk.speciesId === 413 || pk.speciesId === 412) && (oldItemId === 'trashcloak' || oldItemId === 'sandycloak')) || (pk.speciesId === 487 && oldItemId === 'griseousorb')) {
      cleanedMon = applyAlternateForm(cleanedMon, null);
    } else if (pk.speciesId === 773 && oldItemId in MEMORY_TYPES) {
      cleanedMon = { ...cleanedMon, types: ['Normal'] };
    } else if (pk.speciesId === 493 && oldItemId in PLATE_TYPES) {
      cleanedMon = { ...cleanedMon, types: ['Normal'] };
    }
    updatePartyPokemon(cleanedMon);
    pushFeedback(uiLang === 'en' ? `${oldName} removed from ${pk.name} and stored in your bag.` : `${oldName} removido de ${pk.name} e guardado na mochila.`);
  };

  const totalOwnedCount = backpackItems.reduce((sum, i) => sum + i.count, 0);

  return (
    <div
      className="fixed inset-0 bg-slate-950/70 backdrop-blur-[2px] z-40 flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border border-slate-700/90 rounded-2xl max-w-[740px] w-full max-h-[82dvh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Compact Mini Backpack Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-500/35 flex items-center justify-center shrink-0">
              <Backpack className="w-4 h-4 text-sky-400" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base text-white leading-tight truncate">
                {uiLang === 'en' ? 'Bag' : 'Mochila'}
              </h2>
              <div className="text-[11px] text-slate-400 flex items-center gap-1.5 tabular-nums">
                <span>{uiLang === 'en' ? `${backpackItems.length} types` : `${backpackItems.length} tipos`}</span>
                <span aria-hidden="true">·</span>
                <span>{uiLang === 'en' ? `${totalOwnedCount} units` : `${totalOwnedCount} unid.`}</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-300 font-mono font-semibold">
                  ${pokedollars.toLocaleString()}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-cyan-300 font-mono font-semibold">{gems} {uiLang === 'en' ? 'Gems' : 'Gemas'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenCrafting && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onOpenCrafting();
                }}
                className="min-w-11 min-h-11 px-3 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-[11px] font-semibold text-amber-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition"
              >
                <Hammer className="w-3.5 h-3.5 text-amber-400" />
                <span>{uiLang === 'en' ? 'Forge' : 'Forja'}</span>
              </button>
            )}
            {onOpenTeam && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onOpenTeam();
                }}
                className="min-w-11 min-h-11 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition"
              >
                <Users className="w-3.5 h-3.5 text-amber-400" />
                <span>{uiLang === 'en' ? 'Team' : 'Equipe'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              aria-label={uiLang === 'en' ? 'Close bag' : 'Fechar mochila'}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-slate-800/80 bg-slate-950/50 shrink-0">
          <div className="flex items-center gap-1 shrink-0">
            {(
              [
                { id: 'all', label: uiLang === 'en' ? 'All' : 'Tudo', icon: Backpack },
                { id: 'heal', label: uiLang === 'en' ? 'Healing' : 'Cura', icon: Heart },
                { id: 'balls', label: 'Poké Balls', icon: CircleDot },
                { id: 'tms', label: 'TMs & HMs', icon: Disc3 },
                { id: 'gear', label: uiLang === 'en' ? 'Equip' : 'Equipar', icon: ArrowLeftRight },
                { id: 'keys', label: uiLang === 'en' ? 'Keys' : 'Chaves', icon: KeyRound },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setTab(t.id);
                    setFeedback(null);
                    setPendingTmTarget(null);
                  }}
                  className={`min-w-11 min-h-11 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition ${
                    active
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-44 shrink-0 basis-full sm:basis-auto">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={uiLang === 'en' ? 'Search item...' : 'Buscar item...'}
              className="w-full h-11 bg-slate-900 border border-slate-700/80 rounded-lg pl-8 pr-2.5 py-2 text-base sm:text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
            />
          </div>
        </div>

        {/* Two-Pane Compact Mini Backpack Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Left: Owned Item List */}
          <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-slate-800 overflow-y-auto p-2.5 flex flex-col gap-1.5 max-h-[38dvh] md:max-h-none bg-slate-950/35">
            {filteredItems.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center px-4 py-8 text-xs text-slate-400">
                <span>{uiLang === 'en' ? 'No items in this category.' : 'Nenhum item nesta categoria.'}</span>
                <span className="text-[11px] text-slate-500 mt-1">
                  {uiLang === 'en' ? 'Buy at the PokéMart or pick Berries around the map.' : 'Compre no PokéMart ou colha Berries pelo mapa.'}
                </span>
              </div>
            ) : (
              filteredItems.map((item) => {
                const isSelected = selectedItem?.id === item.id;
                const rStyle = RARITY_STYLE[item.rarity];
                const isKeyOrCharm = item.category === 'key' || item.category === 'charm';
                const isBikeOn = item.id === 'bicycle' && mountMode === 'bike';

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setSelectedId(item.id);
                      setFeedback(null);
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2.5 cursor-pointer transition ${
                      isSelected
                        ? 'bg-slate-800 border-sky-400/70'
                        : 'bg-slate-900/75 border-slate-800/90 hover:border-slate-700 hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center p-1 shrink-0">
                        <ItemIcon itemId={item.id} className="w-full h-full" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{item.name}</div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {getCategoryLabel(item, uiLang)} · {rStyle.label}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                        isBikeOn || item.category === 'hm'
                          ? 'text-emerald-300'
                          : isKeyOrCharm
                          ? 'text-sky-300'
                          : 'text-amber-300'
                      }`}
                    >
                      {isKeyOrCharm
                        ? isBikeOn
                          ? (uiLang === 'en' ? 'In use' : 'Em uso')
                          : (uiLang === 'en' ? 'Active' : 'Ativo')
                        : item.category === 'hm'
                        ? 'HM ∞'
                        : `x${item.count}`}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {/* Right: Inspector, Actions & Mini Party Target List */}
          <div className="md:col-span-7 overflow-y-auto p-3.5 flex flex-col gap-3">
            {!selectedItem ? (
              <div className="flex-1 flex items-center justify-center text-xs text-slate-500 py-8">
                {uiLang === 'en' ? 'Select an item from the list to see actions.' : 'Selecione um item na lista para ver as ações.'}
              </div>
            ) : (
              <>
                {/* Item Header */}
                <div className="flex items-start justify-between gap-3 pb-2.5 border-b border-slate-800/80">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center p-1.5 shrink-0">
                      <ItemIcon itemId={selectedItem.id} className="w-full h-full" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display font-bold text-sm text-white truncate">
                          {selectedItem.name}
                        </h3>
                        {selectedItem.category === 'hm' ? (
                          <span className="font-mono text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/35 px-1.5 py-0.5 rounded shrink-0">
                            HM · ∞
                          </span>
                        ) : (
                          selectedItem.category !== 'key' &&
                          selectedItem.category !== 'charm' && (
                            <span className="font-mono text-xs font-bold text-amber-300 tabular-nums shrink-0">
                              x{selectedItem.count}
                            </span>
                          )
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span>{itemRarityLabel(selectedItem.rarity, uiLang === 'en')}</span>
                        <span aria-hidden="true">·</span>
                        <span>{itemSourceLabel(selectedItem.source, uiLang === 'en')}</span>
                        {isMarketSellable && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-300 font-mono tabular-nums">
                              {uiLang === 'en' ? 'Base value:' : 'Valor base:'} ${getSellPrice(selectedItem).toLocaleString()}
                            </span>
                          </>
                        )}
                      </div>
                      <p className="text-xs text-slate-300 mt-1.5 leading-snug">
                        {itemDescription(selectedItem, uiLang === 'en')}
                      </p>
                      {selectedTmEntry && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                          <span
                            className="px-2 py-0.5 rounded font-bold text-white"
                            style={{ backgroundColor: TYPE_COLORS[selectedTmEntry.move.type] }}
                          >
                            {selectedTmEntry.move.type}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700">
                            {selectedTmEntry.move.category === 'physical'
                              ? (uiLang === 'en' ? 'Physical' : 'Físico')
                              : selectedTmEntry.move.category === 'special'
                              ? (uiLang === 'en' ? 'Special' : 'Especial')
                              : 'Status'}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-900 text-amber-300 border border-slate-800 font-mono">
                            {uiLang === 'en' ? 'Power' : 'Poder'} {selectedTmEntry.move.power > 0 ? selectedTmEntry.move.power : '—'} · {uiLang === 'en' ? 'Acc.' : 'Prec.'} {selectedTmEntry.move.accuracy}% · PP {selectedTmEntry.move.maxPp}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded border ${
                              selectedTmEntry.isHm
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                                : 'bg-sky-500/15 text-sky-300 border-sky-500/35'
                            }`}
                          >
                            {selectedTmEntry.isHm ? (uiLang === 'en' ? 'Reusable HM ∞' : 'HM Reutilizável ∞') : (uiLang === 'en' ? 'Single-use TM' : 'TM de uso único')}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Inline Action Mode Selector */}
                {(canUseOnPokemon || canEquipHeld) && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {canUseOnPokemon && (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setActionMode('use');
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap ${
                          actionMode === 'use'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        <Heart className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Use' : 'Usar'}
                      </button>
                    )}
                    {canEquipHeld && (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setActionMode('equip');
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap ${
                          actionMode === 'equip'
                            ? 'bg-sky-600 text-white'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Equip / Swap' : 'Equipar / Trocar'}
                      </button>
                    )}
                  </div>
                )}

                {/* Feedback Line */}
                {feedback && (
                  <div
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${
                      feedback.tone === 'ok'
                        ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                        : 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}

                {/* Key Tool Quick Action */}
                {selectedItem.category === 'key' && (
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex flex-col gap-2.5">
                    {selectedItem.id === 'bicycle' ||
                    selectedItem.id === 'oldrod' ||
                    selectedItem.id === 'goodrod' ||
                    selectedItem.id === 'superrod' ||
                    selectedItem.id === 'supremerod' ||
                    selectedItem.id === 'pickaxe' ||
                    selectedItem.id === 'steelpickaxe' ||
                    selectedItem.id === 'platinumpickaxe' ||
                    selectedItem.id === 'masterpickaxe' ||
                    selectedItem.id === 'escaperope' ||
                    selectedItem.id === 'repel' ||
                    selectedItem.id === 'superrepel' ||
                    selectedItem.id === 'maxrepel' ? (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          onUseKeyTool(selectedItem.id);
                        }}
                        className={`w-full py-2 px-4 rounded-lg text-xs font-bold cursor-pointer transition ${
                          selectedItem.id === 'bicycle' && mountMode === 'bike'
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-sky-600 hover:bg-sky-500 text-white'
                        }`}
                      >
                        {selectedItem.id === 'bicycle'
                          ? mountMode === 'bike'
                            ? (uiLang === 'en' ? 'Dismount Bike [B]' : 'Desmontar da Bicicleta [B]')
                            : (uiLang === 'en' ? 'Mount Bike [B]' : 'Montar na Bicicleta [B]')
                          : selectedItem.id.endsWith('rod')
                          ? (uiLang === 'en' ? `Use ${selectedItem.name} [F]` : `Usar ${selectedItem.name} [F]`)
                          : (uiLang === 'en' ? `Use ${selectedItem.name} [E]` : `Usar ${selectedItem.name} [E]`)}
                      </button>
                    ) : (
                      <div className="text-xs text-slate-400">
                        {uiLang === 'en' ? 'Passive artifact auto-activated when the requirement is met.' : 'Artefato passivo ativo automaticamente quando o requisito é atendido.'}
                      </div>
                    )}
                  </div>
                )}

                {/* Charm Info */}
                {selectedItem.category === 'charm' && (
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 text-xs text-emerald-300">
                    {uiLang === 'en' ? 'Permanent bonus active on your trainer account.' : 'Bônus permanente ativo na sua conta de treinador.'}
                  </div>
                )}

                {/* Poké Ball Note */}
                {selectedItem.category === 'ball' && (
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 text-xs text-slate-300">
                    {uiLang === 'en' ? 'Use in battles against wild Pokémon to catch them.' : 'Use durante batalhas contra Pokémon selvagens para capturar.'}
                  </div>
                )}

                {/* Party Target Selector for Use / Equip */}
                {((actionMode === 'use' && canUseOnPokemon) ||
                  (actionMode === 'equip' && canEquipHeld)) && (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>
                        {actionMode === 'equip'
                          ? (uiLang === 'en' ? 'Click a Pokémon to equip or swap the item:' : 'Clique em um Pokémon para equipar ou trocar o item:')
                          : (uiLang === 'en' ? 'Click the Pokémon to apply:' : 'Clique no Pokémon para aplicar:')}
                      </span>
                      <span className="tabular-nums">{party.length}/6</span>
                    </div>

                    {party.length === 0 ? (
                      <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 text-center text-xs text-slate-400">
                        {uiLang === 'en' ? "You don't have any Pokémon on your team yet." : 'Você ainda não possui Pokémon na equipe.'}
                      </div>
                    ) : (
                      <div className="flex flex-col gap-1.5">
                        {party.map((pk) => {
                          const statusUi = getStatusUi(pk.status);
                          const hpPct = Math.max(
                            0,
                            Math.min(100, Math.round((pk.stats.hp / Math.max(1, pk.stats.maxHp)) * 100))
                          );
                          const heldObj = pk.heldItem
                            ? inventory.find((i) => i.id === pk.heldItem)
                            : undefined;
                          const targetState = getPokemonTargetStatus(pk, selectedItem, actionMode);

                          const isPickingTmSlot =
                            pendingTmTarget?.pokemonUid === pk.uid &&
                            pendingTmTarget?.itemId === selectedItem.id &&
                            Boolean(selectedTmEntry);
                          const selectedPot = POTION_HEAL_MAP[selectedItem.id];
                          const isPickingPpSlot =
                            pendingPpTarget?.pokemonUid === pk.uid &&
                            pendingPpTarget?.itemId === selectedItem.id &&
                            Boolean(selectedPot && (selectedPot.ppOne || selectedPot.ppUpStages));

                          return (
                            <div key={pk.uid} className="flex flex-col gap-1.5">
                              <div
                                onClick={() => handleApplyToPokemon(pk)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    handleApplyToPokemon(pk);
                                  }
                                }}
                                className={`px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2.5 transition ${
                                  isPickingTmSlot || isPickingPpSlot
                                    ? 'bg-slate-800 border-amber-400/70 cursor-pointer'
                                    : targetState.ok
                                    ? 'bg-slate-950/90 border-slate-800 hover:border-emerald-400/70 hover:bg-slate-800/70 cursor-pointer'
                                    : 'bg-slate-950/45 border-slate-800/70 opacity-75 cursor-pointer'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                  <img
                                    src={getPokemonSpriteUrl(pk.speciesId, {
                                      mode: '3d_showdown',
                                      shiny: pk.shiny,
                                      side: 'front',
                                    })}
                                    onError={(e) => {
                                      const img = e.currentTarget;
                                      const fb = getPokemonFallbackUrl(pk.speciesId, pk.shiny);
                                      if (img.src !== fb) img.src = fb;
                                    }}
                                    alt={pk.name}
                                    referrerPolicy="no-referrer"
                                    className="w-9 h-9 object-contain shrink-0"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        {pk.shiny && (
                                          <span className="inline-flex items-center justify-center px-1 text-[9px] font-black text-amber-300 bg-amber-500/20 border border-amber-400/40 rounded shrink-0">
                                            S
                                          </span>
                                        )}
                                        <span className="text-xs font-bold text-white truncate">
                                          {pk.name}
                                        </span>
                                        <span className="text-[10px] font-mono text-slate-400 tabular-nums shrink-0">
                                          {uiLang === 'en' ? 'Lv.' : 'Nv.'}{pk.level}
                                        </span>
                                        {statusUi && (
                                          <span className="text-[10px] font-mono font-bold text-amber-300 shrink-0">
                                            {statusUi.code}
                                          </span>
                                        )}
                                      </div>
                                      <span className="text-[10px] font-mono text-slate-300 tabular-nums shrink-0">
                                        {pk.stats.hp}/{pk.stats.maxHp}
                                      </span>
                                    </div>

                                    <div className="mt-1 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                                      <div
                                        className={`h-full bg-gradient-to-r ${getHpBarGradient(
                                          pk.stats.hp,
                                          pk.stats.maxHp,
                                          pk.status
                                        )} transition-all duration-200`}
                                        style={{ width: `${hpPct}%` }}
                                      />
                                    </div>

                                    <div className="mt-1 flex items-center justify-between gap-2 text-[10px]">
                                      <span className="text-slate-400 truncate flex items-center gap-1">
                                        {heldObj ? (
                                          <>
                                            <ItemIcon itemId={heldObj.id} className="w-3.5 h-3.5 shrink-0" />
                                            <span className="truncate">{uiLang === 'en' ? 'Holding:' : 'Segurando:'} {heldObj.name}</span>
                                          </>
                                        ) : (
                                          pk.types.filter(Boolean).map((t) => (
                                            <span
                                              key={t}
                                              className="mr-1.5 font-semibold"
                                              style={{ color: TYPE_COLORS[t!] }}
                                            >
                                              {t}
                                            </span>
                                          ))
                                        )}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {heldObj && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleUnequip(pk);
                                      }}
                                      title={uiLang === 'en' ? `Remove ${heldObj.name}` : `Remover ${heldObj.name}`}
                                      className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-semibold text-slate-300 cursor-pointer"
                                    >
                                      {uiLang === 'en' ? 'Remove' : 'Tirar'}
                                    </button>
                                  )}
                                  <span
                                    className={`px-2 py-1 rounded-md text-[10px] font-bold whitespace-nowrap ${
                                      targetState.ok
                                        ? actionMode === 'equip'
                                          ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                        : 'bg-slate-900 text-slate-500 border border-slate-800'
                                    }`}
                                  >
                                    {targetState.hint}
                                  </span>
                                </div>
                              </div>

                              {isPickingTmSlot && selectedTmEntry && (
                                <div className="bg-slate-900/95 border border-amber-500/40 rounded-xl p-2.5 flex flex-col gap-2">
                                  <div className="flex items-center justify-between gap-2 text-[11px]">
                                    <span className="font-bold text-amber-200">
                                      {uiLang === 'en' ? `Choose which move to replace with ${selectedTmEntry.move.name}:` : `Escolha qual golpe substituir por ${selectedTmEntry.move.name}:`}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setPendingTmTarget(null)}
                                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 cursor-pointer"
                                    >
                                      {uiLang === 'en' ? 'Cancel' : 'Cancelar'}
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-2 gap-1.5">
                                    {pk.moves.map((mv, slotIdx) => (
                                      <button
                                        key={`${pk.uid}-${mv.id}-${slotIdx}`}
                                        type="button"
                                        onClick={() => handleReplaceTmMove(pk, slotIdx)}
                                        className="min-w-11 min-h-11 px-3 rounded-lg bg-slate-950 hover:bg-amber-500/15 border border-slate-800 hover:border-amber-400/60 text-left transition cursor-pointer"
                                      >
                                        <div className="flex items-center justify-between gap-1">
                                          <span className="text-[11px] font-bold text-white truncate">
                                            {mv.name}
                                          </span>
                                          <span
                                            className="px-1.5 py-0.5 rounded text-[9px] font-bold text-white shrink-0"
                                            style={{ backgroundColor: TYPE_COLORS[mv.type] }}
                                          >
                                            {mv.type}
                                          </span>
                                        </div>
                                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                                          {mv.power > 0 ? (uiLang === 'en' ? `Power ${mv.power}` : `Poder ${mv.power}`) : 'Status'} · PP {mv.maxPp}
                                        </div>
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {isPickingPpSlot && selectedPot && (
                                <div className="bg-slate-900/95 border border-emerald-500/40 rounded-xl p-2.5 flex flex-col gap-2">
                                  <div className="flex items-center justify-between gap-2 text-[11px]">
                                    <span className="font-bold text-emerald-200">
                                      {uiLang === 'en' ? `Choose the move to apply ${selectedItem.name} to:` : `Escolha o golpe para aplicar ${selectedItem.name}:`}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setPendingPpTarget(null)}
                                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 cursor-pointer"
                                    >
                                      {uiLang === 'en' ? 'Cancel' : 'Cancelar'}
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-2 gap-1.5">
                                    {pk.moves.map((mv, slotIdx) => {
                                      const eligible = movePpEligible(selectedPot, mv);
                                      return (
                                        <button
                                          key={`${pk.uid}-pp-${mv.id}-${slotIdx}`}
                                          type="button"
                                          disabled={!eligible}
                                          onClick={() => handleApplyPpToMove(pk, slotIdx)}
                                          className="min-w-11 min-h-11 px-3 rounded-lg bg-slate-950 hover:bg-emerald-500/15 border border-slate-800 hover:border-emerald-400/60 text-left transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                        >
                                          <div className="flex items-center justify-between gap-1">
                                            <span className="text-[11px] font-bold text-white truncate">{mv.name}</span>
                                            <span
                                              className="px-1.5 py-0.5 rounded text-[9px] font-bold text-white shrink-0"
                                              style={{ backgroundColor: TYPE_COLORS[mv.type] }}
                                            >
                                              {mv.type}
                                            </span>
                                          </div>
                                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                                            PP {mv.pp}/{mv.maxPp}
                                          </div>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {isMarketSellable && (
                  <div className="bg-slate-950/60 border border-slate-800/90 rounded-xl px-3 py-2.5 flex items-center gap-2 text-[11px] text-slate-400">
                    <Store className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>
                      {uiLang === 'en' ? 'To buy or sell items in the global market, visit a PokéMart / Marketplace in cities.' : 'Para comprar ou vender itens no comércio global, visite um PokéMart / Marketplace nas cidades.'}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
