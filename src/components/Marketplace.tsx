import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MarketplaceListing, PokemonInstance, Item } from '../types/game';
import { BADGES } from '../data/pokemonData';
import { RARITY_STYLE, itemRarityLabel } from '../utils/rarity';
import { sound } from '../utils/audio';
import { ItemIcon } from './ItemIcon';
import { getPokemonFallbackUrl, getPokemonSpriteUrl } from '../utils/sprites';
import {
  ShoppingBag,
  Lock,
  Gem,
  X,
  Search,
  Globe,
  Coins,
  Store,
  RotateCcw,
} from 'lucide-react';
import { useUiLanguage } from '../utils/i18n';
import { itemDescription } from '../data/itemDescEn';

interface Props {
  listings: MarketplaceListing[];
  currentUserUid?: string | null;
  trainerName: string;
  isOnline: boolean;
  inventory: Item[];
  pcBox: PokemonInstance[];
  badgesCount: number;
  pokedollars: number;
  setPokedollars: React.Dispatch<React.SetStateAction<number>>;
  gems: number;
  setGems: React.Dispatch<React.SetStateAction<number>>;
  onGrantItem: (itemId: string, qty: number) => void;
  onConsumeItem: (itemId: string, qty?: number) => void;
  onPublishListing: (input: {
    type: 'pokemon' | 'item';
    pokemon?: PokemonInstance;
    item?: Item;
    qty?: number;
    price: number;
    currency: 'pokedollars' | 'gems';
  }) => Promise<boolean>;
  onBuyListing: (listing: MarketplaceListing) => Promise<boolean>;
  onCancelListing: (listing: MarketplaceListing) => Promise<boolean>;
  addNotification: (msg: string) => void;
  onClose: () => void;
}

function getNpcSellPrice(item: Item): number {
  if (item.id === 'starpiece') return 9800;
  if (item.price > 0) return Math.max(25, Math.floor(item.price * 0.5));
  if (item.gemPrice && item.gemPrice > 0) return Math.max(150, item.gemPrice * 25);
  if (item.rarity === 'legendary') return 900;
  if (item.rarity === 'epic') return 450;
  if (item.rarity === 'rare') return 250;
  if (item.rarity === 'uncommon') return 120;
  return 60;
}

export const Marketplace: React.FC<Props> = ({
  listings,
  currentUserUid,
  trainerName,
  isOnline,
  inventory,
  pcBox,
  badgesCount,
  pokedollars,
  setPokedollars,
  gems,
  setGems,
  onGrantItem,
  onConsumeItem,
  onPublishListing,
  onBuyListing,
  onCancelListing,
  addNotification,
  onClose,
}) => {
  const uiLang = useUiLanguage();
  const [tab, setTab] = useState<'mart' | 'relics' | 'p2p' | 'sell'>('mart');
  const pokeballBuyCountRef = useRef(0);
  const [p2pFilter, setP2pFilter] = useState<'all' | 'pokemon' | 'item'>('all');
  const [p2pSearch, setP2pSearch] = useState('');

  const [sellAction, setSellAction] = useState<'p2p' | 'npc'>('p2p');
  const [sellMode, setSellMode] = useState<'item' | 'pokemon'>('item');
  const [selectedUid, setSelectedUid] = useState(pcBox[0]?.uid || '');

  const [martFilter, setMartFilter] = useState<'all' | 'supplies' | 'tms'>('all');

  const sellableItems = useMemo(
    () =>
      inventory.filter(
        (i) => i.count > 0 && i.category !== 'key' && i.category !== 'charm' && i.category !== 'hm'
      ),
    [inventory]
  );

  const [selectedItemId, setSelectedItemId] = useState(sellableItems[0]?.id || '');
  const [itemQty, setItemQty] = useState(1);
  const [sellPrice, setSellPrice] = useState(1000);
  const [sellCurrency, setSellCurrency] = useState<'pokedollars' | 'gems'>('pokedollars');
  const [busyId, setBusyId] = useState<string | null>(null);

  const selectedSellItem =
    sellableItems.find((i) => i.id === selectedItemId) || sellableItems[0] || null;
  // Shiny É vendável no mercado P2P. O que NÃO se vende são NPCs. Preço livre (não forçado).
  const sellablePcBox = pcBox;
  const selectedSellPokemon =
    sellablePcBox.find((p) => p.uid === selectedUid) || sellablePcBox[0] || null;

  useEffect(() => {
    if (selectedSellItem && selectedSellItem.id !== selectedItemId) {
      setSelectedItemId(selectedSellItem.id);
    }
    if (selectedSellItem) {
      setItemQty((prev) => Math.max(1, Math.min(prev, selectedSellItem.count)));
    } else {
      setItemQty(1);
    }
  }, [selectedSellItem, selectedItemId]);

  useEffect(() => {
    if (selectedSellPokemon && selectedSellPokemon.uid !== selectedUid) {
      setSelectedUid(selectedSellPokemon.uid);
    }
  }, [selectedSellPokemon, selectedUid]);

  const allMartItems = useMemo(() => inventory.filter((i) => i.source === 'mart'), [inventory]);
  const martTmCount = useMemo(
    () => allMartItems.filter((i) => i.category === 'tm').length,
    [allMartItems]
  );
  const martItems = useMemo(() => {
    if (martFilter === 'tms') return allMartItems.filter((i) => i.category === 'tm');
    if (martFilter === 'supplies') return allMartItems.filter((i) => i.category !== 'tm');
    return allMartItems;
  }, [allMartItems, martFilter]);
  const gemRelics = inventory.filter((i) => i.source === 'gems');

  const filteredListings = useMemo(() => {
    const q = p2pSearch.trim().toLowerCase();
    return listings.filter((l) => {
      if (p2pFilter !== 'all' && l.type !== p2pFilter) return false;
      if (!q) return true;
      const targetName = l.pokemon?.name || l.item?.name || '';
      return (
        targetName.toLowerCase().includes(q) ||
        l.sellerName.toLowerCase().includes(q)
      );
    });
  }, [listings, p2pFilter, p2pSearch]);

  const myListings = useMemo(
    () =>
      listings.filter(
        (l) =>
          (currentUserUid && l.sellerUid === currentUserUid) ||
          (!l.sellerUid && (l.sellerName === 'Você' || l.sellerName === trainerName))
      ),
    [listings, currentUserUid, trainerName]
  );

  const buyMartItem = (item: Item, qty = 1) => {
    if (item.minBadges && badgesCount < item.minBadges) {
      addNotification(uiLang === 'en' ? `Requires ${item.minBadges} Badge(s) to unlock ${item.name}!` : `Requer ${item.minBadges} Insígnia(s) para liberar ${item.name}!`);
      return;
    }
    const totalCost = item.price * qty;
    if (pokedollars < totalCost) {
      addNotification(uiLang === 'en' ? 'Not enough PokéDollars!' : 'PokéDollars insuficientes!');
      return;
    }
    sound.playClick();
    setPokedollars((p) => p - totalCost);
    onGrantItem(item.id, qty);
    addNotification(uiLang === 'en' ? `Bought ${qty}x ${item.name}!` : `Comprou ${qty}x ${item.name}!`);
    // Promoção canônica: a cada 10 Poké Balls compradas, 1 Premier Ball grátis
    if (item.id === 'pokeball') {
      const beforeQty = pokeballBuyCountRef.current;
      pokeballBuyCountRef.current += qty;
      const freeQty = Math.floor(pokeballBuyCountRef.current / 10) - Math.floor(beforeQty / 10);
      if (freeQty > 0) {
        onGrantItem('premierball', freeQty);
        addNotification(uiLang === 'en' ? `🎁 PokéMart promotion: you got ${freeQty}x free Premier Ball!` : `🎁 Promoção do PokéMart: ganhou ${freeQty}x Premier Ball grátis!`);
      }
    }
  };

  const buyGemRelic = (item: Item) => {
    if (!item.gemPrice) return;
    if (gems < item.gemPrice) {
      addNotification(uiLang === 'en' ? `Not enough Gems! You need ${item.gemPrice} Gems.` : `Gemas insuficientes! Precisa de ${item.gemPrice} Gemas.`);
      return;
    }
    if (item.category === 'key' && item.count > 0) {
      addNotification(uiLang === 'en' ? `You already have ${item.name} unlocked!` : `Você já possui ${item.name} desbloqueado!`);
      return;
    }
    sound.playBadge();
    setGems((g) => g - item.gemPrice!);
    onGrantItem(item.id, 1);
    addNotification(uiLang === 'en' ? `Acquired the ${item.name} relic!` : `Adquiriu relíquia ${item.name}!`);
  };

  const handleBuyP2P = async (listing: MarketplaceListing) => {
    if (busyId) return;
    setBusyId(listing.id);
    try {
      await onBuyListing(listing);
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelP2P = async (listing: MarketplaceListing) => {
    if (busyId) return;
    setBusyId(listing.id);
    try {
      await onCancelListing(listing);
    } finally {
      setBusyId(null);
    }
  };

  const handlePublishP2P = async () => {
    if (busyId) return;
    setBusyId('publish');
    try {
      if (sellMode === 'pokemon') {
        if (!selectedSellPokemon) {
          addNotification(uiLang === 'en' ? 'Select a Pokémon from your PC Box to list.' : 'Selecione um Pokémon do seu PC Box para anunciar.');
          return;
        }
        // Shiny é vendável; o que não se vende são NPCs. Preço livre.
        const ok = await onPublishListing({
          type: 'pokemon',
          pokemon: selectedSellPokemon,
          price: Math.max(100, Math.floor(sellPrice)),
          currency: sellCurrency,
        });
        if (ok) setTab('p2p');
      } else {
        if (!selectedSellItem) {
          addNotification(uiLang === 'en' ? 'You have no items in your Bag available to sell.' : 'Você não tem itens disponíveis na Mochila para vender.');
          return;
        }
        const cleanQty = Math.max(1, Math.min(itemQty, selectedSellItem.count));
        const ok = await onPublishListing({
          type: 'item',
          item: selectedSellItem,
          qty: cleanQty,
          price: Math.max(sellCurrency === 'gems' ? 1 : 50, Math.floor(sellPrice)),
          currency: sellCurrency,
        });
        if (ok) setTab('p2p');
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleNpcSell = () => {
    if (!selectedSellItem) return;
    const cleanQty = Math.max(1, Math.min(itemQty, selectedSellItem.count));
    const unitPrice = getNpcSellPrice(selectedSellItem);
    const total = unitPrice * cleanQty;
    sound.playCatchSuccess();
    onConsumeItem(selectedSellItem.id, cleanQty);
    setPokedollars((p) => p + total);
    setItemQty(1);
    addNotification(uiLang === 'en' ? `Sold ${cleanQty}x ${selectedSellItem.name} to the PokéMart for $${total.toLocaleString()}!` : `Vendeu ${cleanQty}x ${selectedSellItem.name} ao PokéMart por $${total.toLocaleString()}!`);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/85 z-40 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display font-bold text-lg text-white">
                  Marketplace Global & PokéMart
                </h2>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 ${
                    isOnline
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}
                >
                  <Globe className="w-3 h-3" />
                  {isOnline ? 'Global Online' : uiLang === 'en' ? 'Local Mode' : 'Modo Local'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {uiLang === 'en' ? 'The only official place to buy and sell items or Pokémon in global trade' : 'Único local oficial para comprar e vender itens ou Pokémon no comércio global'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono tabular-nums">
              <span className="text-amber-300 font-bold">${pokedollars.toLocaleString()}</span>
              <span className="text-slate-600">|</span>
              <span className="text-cyan-300 font-bold">{gems} {uiLang === 'en' ? 'Gems' : 'Gemas'}</span>
            </div>

            <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-semibold flex-wrap">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setTab('mart');
                }}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                  tab === 'mart' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {uiLang === 'en' ? 'Buy' : 'Comprar'}
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setTab('relics');
                }}
                className={`px-3 py-1.5 rounded-lg cursor-pointer flex items-center gap-1 ${
                  tab === 'relics' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Gem className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Relics' : 'Relíquias'}
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setTab('p2p');
                }}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                  tab === 'p2p' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {uiLang === 'en' ? 'Global Market (' : 'Mercado Global ('}{listings.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setTab('sell');
                }}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                  tab === 'sell' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {uiLang === 'en' ? 'Sell / List' : 'Vender / Anunciar'}
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'mart' && (
            <div className="flex flex-col gap-4">
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-300 flex items-center justify-between flex-wrap gap-2">
                <span>
                  {uiLang === 'en' ? 'Your Badges:' : 'Suas Insígnias:'}{' '}
                  <strong className="text-emerald-400">
                    {badgesCount}/{BADGES.length}
                  </strong>{' '}
                  {uiLang === 'en' ? '(Unlock Great Ball, Ultra Ball, Potions and advanced TMs)' : '(Desbloqueiam Great Ball, Ultra Ball, Poções e TMs avançados)'}
                </span>
                <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-lg border border-slate-800">
                  {(
                    [
                      { id: 'all', label: uiLang === 'en' ? `All (${allMartItems.length})` : `Tudo (${allMartItems.length})` },
                      { id: 'supplies', label: uiLang === 'en' ? `Supplies (${allMartItems.length - martTmCount})` : `Suprimentos (${allMartItems.length - martTmCount})` },
                      { id: 'tms', label: `TMs (${martTmCount})` },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setMartFilter(f.id);
                      }}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition ${
                        martFilter === f.id
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {martItems.map((item) => {
                  const locked = Boolean(item.minBadges && badgesCount < item.minBadges);
                  const rStyle = RARITY_STYLE[item.rarity];
                  return (
                    <div
                      key={item.id}
                      className={`bg-slate-950 border ${rStyle.border} rounded-xl p-4 flex flex-col justify-between gap-3 ${
                        locked ? 'opacity-65' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-11 h-11 bg-slate-900 border border-slate-700 rounded-lg flex items-center justify-center p-1.5 shrink-0">
                          <ItemIcon itemId={item.id} className="w-full h-full" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-sm text-white truncate">{item.name}</span>
                            <span
                              className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border shrink-0 ${rStyle.badge}`}
                            >
                              {rStyle.label}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1">{itemDescription(item, uiLang === 'en')}</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                        <span className="text-xs font-mono font-bold text-amber-300 tabular-nums">
                          ${item.price.toLocaleString()}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {locked ? (
                            <span className="px-3 py-1.5 rounded-lg bg-slate-900 text-slate-500 text-xs font-bold flex items-center gap-1">
                              <Lock className="w-3 h-3" /> {item.minBadges}{uiLang === 'en' ? ' Badges' : ' Insíg.'}
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => buyMartItem(item, 5)}
                                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-200 font-bold rounded-lg text-[11px] cursor-pointer"
                              >
                                x5
                              </button>
                              <button
                                type="button"
                                onClick={() => buyMartItem(item, 1)}
                                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-xs cursor-pointer tabular-nums"
                              >
                                {uiLang === 'en' ? 'Buy (' : 'Comprar ('}{item.count})
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'relics' && (
            <div className="flex flex-col gap-4">
              <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-xl px-4 py-3 text-xs text-cyan-200 flex items-center justify-between flex-wrap gap-2">
                <span>
                  {uiLang === 'en' ? 'Epic and Legendary artifacts forged with ' : 'Artefatos Épicos e Lendários forjados com '}<strong>{uiLang === 'en' ? 'Gems' : 'Gemas'}</strong>{uiLang === 'en' ? ' (obtained from Mining, Gyms, Elite Four and Raids).' : ' (obtidas em Mineração, Ginásios, Elite Four e Raids).'}
                </span>
                <span className="font-mono font-bold text-cyan-300 tabular-nums">
                  {uiLang === 'en' ? 'Balance: ' : 'Saldo: '}{gems} {uiLang === 'en' ? 'Gems' : 'Gemas'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {gemRelics.map((item) => {
                  const rStyle = RARITY_STYLE[item.rarity];
                  const ownedUnique =
                    (item.category === 'held' || item.category === 'key') && item.count > 0;
                  return (
                    <div
                      key={item.id}
                      className={`bg-slate-950 border ${rStyle.border} rounded-xl p-5 flex flex-col justify-between gap-4`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 bg-slate-900 border border-slate-700 rounded-xl flex items-center justify-center p-1.5 shrink-0">
                          <ItemIcon itemId={item.id} className="w-full h-full" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display font-bold text-base text-white truncate">
                              {item.name}
                            </span>
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border shrink-0 ${rStyle.badge}`}
                            >
                              {rStyle.label}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">{itemDescription(item, uiLang === 'en')}</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                        <span className="text-sm font-mono font-bold text-cyan-300 tabular-nums">
                          {item.gemPrice} {uiLang === 'en' ? 'Gems' : 'Gemas'}
                        </span>
                        <button
                          type="button"
                          disabled={ownedUnique}
                          onClick={() => buyGemRelic(item)}
                          className={`px-4 py-2 font-bold rounded-xl text-xs cursor-pointer ${
                            ownedUnique
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                              : 'bg-cyan-600 hover:bg-cyan-500 text-white'
                          }`}
                        >
                          {ownedUnique ? (uiLang === 'en' ? 'Already Unlocked' : 'Já Desbloqueado') : uiLang === 'en' ? `Forge (You have ${item.count})` : `Forjar (Tem ${item.count})`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'p2p' && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: uiLang === 'en' ? 'All' : 'Todos' },
                      { id: 'pokemon', label: 'Pokémon' },
                      { id: 'item', label: uiLang === 'en' ? 'Items' : 'Itens' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setP2pFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        p2pFilter === f.id
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={p2pSearch}
                    onChange={(e) => setP2pSearch(e.target.value)}
                    placeholder={uiLang === 'en' ? 'Search items, Pokémon or sellers...' : 'Buscar item, Pokémon ou vendedor...'}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              {filteredListings.length === 0 ? (
                <div className="bg-slate-950 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-400">
                  {uiLang === 'en' ? 'No listings found in the Global Market with this filter.' : 'Nenhum anúncio encontrado no Mercado Global neste filtro.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredListings.map((l) => {
                    const isMine = Boolean(
                      (currentUserUid && l.sellerUid === currentUserUid) ||
                        (!l.sellerUid && (l.sellerName === 'Você' || l.sellerName === trainerName))
                    );
                    const isBusy = busyId === l.id;

                    return (
                      <div
                        key={l.id}
                        className={`bg-slate-950 border rounded-xl p-4 flex flex-col justify-between gap-3 ${
                          isMine ? 'border-amber-500/45' : 'border-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs text-slate-400 gap-2">
                          <span className="truncate">
                            {uiLang === 'en' ? 'Seller:' : 'Vendedor:'}{' '}
                            <strong className={isMine ? 'text-amber-300' : 'text-slate-200'}>
                              {isMine ? (uiLang === 'en' ? `${l.sellerName} (You)` : `${l.sellerName} (Você)`) : l.sellerName}
                            </strong>
                          </span>
                          <span className="uppercase font-bold text-emerald-400 shrink-0 text-[10px]">
                            {l.type === 'pokemon' ? 'Pokémon' : 'Item'}
                          </span>
                        </div>

                        {l.pokemon ? (
                          <div className="flex items-center gap-3">
                            <img
                              src={getPokemonSpriteUrl(l.pokemon.speciesId, {
                                mode: '3d_showdown',
                                shiny: l.pokemon.shiny,
                                side: 'front',
                              })}
                              onError={(e) => {
                                const img = e.currentTarget;
                                const fb = getPokemonFallbackUrl(
                                  l.pokemon!.speciesId,
                                  l.pokemon!.shiny
                                );
                                if (img.src !== fb) img.src = fb;
                              }}
                              alt={l.pokemon.name}
                              referrerPolicy="no-referrer"
                              className="w-14 h-14 object-contain shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-display font-bold text-sm text-white flex items-center gap-1 truncate">
                                {l.pokemon.shiny && (
                                  <span className="inline-flex items-center justify-center px-1 text-[10px] font-black text-amber-300 bg-amber-500/20 border border-amber-400/40 rounded">
                                    S
                                  </span>
                                )}
                                <span className="truncate">{l.pokemon.name}</span>
                                <span className="text-slate-400 font-mono text-xs shrink-0">
                                  {uiLang === 'en' ? 'Lv.' : 'Nv.'}{l.pokemon.level}
                                </span>
                              </div>
                              <div className="text-[11px] text-cyan-300 truncate">
                                {l.pokemon.ability} {l.pokemon.isHiddenAbility ? '(HA)' : ''}
                              </div>
                              <div className="text-[10px] font-mono text-slate-400 mt-0.5 tabular-nums">
                                IVs: {l.pokemon.ivs.hp}/{l.pokemon.ivs.atk}/{l.pokemon.ivs.def}/
                                {l.pokemon.ivs.spa}/{l.pokemon.ivs.spd}/{l.pokemon.ivs.spe}
                              </div>
                            </div>
                          </div>
                        ) : l.item ? (
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-slate-900 border border-amber-500/35 rounded-xl flex items-center justify-center p-1.5 shrink-0">
                              <ItemIcon itemId={l.item.id} className="w-full h-full" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-sm text-white truncate">
                                {l.item.count}x {l.item.name}
                              </div>
                              <div className="text-[11px] text-slate-400 line-clamp-2">
                                {itemDescription(l.item, uiLang === 'en')}
                              </div>
                            </div>
                          </div>
                        ) : null}

                        <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                          <span className="text-sm font-mono font-bold text-amber-300 tabular-nums">
                            {l.currency === 'gems'
                              ? uiLang === 'en' ? `${l.price} Gems` : `${l.price} Gemas`
                              : `$${l.price.toLocaleString()}`}
                          </span>
                          {isMine ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleCancelP2P(l)}
                              className="px-3.5 py-1.5 bg-slate-800 hover:bg-rose-600/80 text-slate-200 hover:text-white font-bold rounded-lg text-xs cursor-pointer flex items-center gap-1 disabled:opacity-50"
                            >
                              <RotateCcw className="w-3 h-3" />
                              {isBusy ? (uiLang === 'en' ? 'Canceling...' : 'Cancelando...') : (uiLang === 'en' ? 'Cancel' : 'Cancelar')}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleBuyP2P(l)}
                              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs cursor-pointer disabled:opacity-50"
                            >
                              {isBusy ? (uiLang === 'en' ? 'Buying...' : 'Comprando...') : (uiLang === 'en' ? 'Buy' : 'Comprar')}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'sell' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Main Sell / List Form */}
              <div className="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-2xl p-5 flex flex-col gap-4">
                <div className="flex items-center justify-between flex-wrap gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <h3 className="font-display font-bold text-base text-white">
                      {uiLang === 'en' ? 'Marketplace Sales Counter' : 'Balcão de Vendas do Marketplace'}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      {uiLang === 'en' ? 'List items/Pokémon on the global P2P market or sell items directly to the PokéMart' : 'Anuncie itens/Pokémon no mercado global P2P ou venda itens direto ao PokéMart'}
                    </p>
                  </div>
                  <div className="flex bg-slate-900 rounded-lg p-1 text-xs font-bold border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setSellAction('p2p')}
                      className={`px-3 py-1 rounded-md cursor-pointer flex items-center gap-1.5 ${
                        sellAction === 'p2p'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Global Listing' : 'Anúncio Global'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSellAction('npc');
                        setSellMode('item');
                      }}
                      className={`px-3 py-1 rounded-md cursor-pointer flex items-center gap-1.5 ${
                        sellAction === 'npc'
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Store className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Sell to Mart' : 'Vender ao Mart'}
                    </button>
                  </div>
                </div>

                {sellAction === 'p2p' && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-400">{uiLang === 'en' ? 'What do you want to list?' : 'O que deseja anunciar?'}</span>
                    <div className="flex bg-slate-900 rounded-lg p-0.5 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => setSellMode('item')}
                        className={`px-3 py-1 rounded-md cursor-pointer ${
                          sellMode === 'item' ? 'bg-sky-600 text-white' : 'text-slate-400'
                        }`}
                      >
                        {uiLang === 'en' ? 'Bag Item' : 'Item da Mochila'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSellMode('pokemon')}
                        className={`px-3 py-1 rounded-md cursor-pointer ${
                          sellMode === 'pokemon' ? 'bg-sky-600 text-white' : 'text-slate-400'
                        }`}
                      >
                        {uiLang === 'en' ? 'PC Pokémon' : 'Pokémon do PC'}
                      </button>
                    </div>
                  </div>
                )}

                {sellAction === 'p2p' && sellMode === 'pokemon' ? (
                  sellablePcBox.length === 0 ? (
                    <p className="text-xs text-slate-400 bg-slate-900/70 border border-slate-800 rounded-xl p-4">
                      {uiLang === 'en' ? 'Your PC Box is empty. Move a Pokémon to the PC at a Pokémon Center before listing.' : 'Seu PC Box está vazio. Mova um Pokémon para o PC no Centro Pokémon antes de anunciar.'}
                    </p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">
                          {uiLang === 'en' ? 'Choose the PC Pokémon' : 'Escolha o Pokémon do PC'}
                        </label>
                        <select
                          value={selectedUid}
                          onChange={(e) => setSelectedUid(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-white"
                        >
                          {sellablePcBox.map((p) => (
                            <option key={p.uid} value={p.uid}>
                              {p.shiny ? '[S] ' : ''}
                              {p.name} ({uiLang === 'en' ? 'Lv.' : 'Nv.'}{p.level}) · {p.ability}
                            </option>
                          ))}
                        </select>
                      </div>

                      {selectedSellPokemon && (
                        <div className="flex items-center gap-3 bg-slate-900/70 border border-slate-800 rounded-xl p-3">
                          <img
                            src={getPokemonSpriteUrl(selectedSellPokemon.speciesId, {
                              mode: '3d_showdown',
                              shiny: selectedSellPokemon.shiny,
                              side: 'front',
                            })}
                            alt={selectedSellPokemon.name}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 object-contain shrink-0"
                          />
                          <div className="min-w-0 text-xs">
                            <div className="font-bold text-white">
                              {selectedSellPokemon.shiny ? '[S] ' : ''}
                              {selectedSellPokemon.name} · {uiLang === 'en' ? 'Lv.' : 'Nv.'}{selectedSellPokemon.level}
                            </div>
                            <div className="text-slate-400 font-mono text-[11px]">
                              IVs: {selectedSellPokemon.ivs.hp}/{selectedSellPokemon.ivs.atk}/
                              {selectedSellPokemon.ivs.def}/{selectedSellPokemon.ivs.spa}/
                              {selectedSellPokemon.ivs.spd}/{selectedSellPokemon.ivs.spe}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                ) : sellableItems.length === 0 ? (
                  <p className="text-xs text-slate-400 bg-slate-900/70 border border-slate-800 rounded-xl p-4">
                    {uiLang === 'en' ? 'You have no sellable items available in your Bag.' : 'Você não possui itens vendáveis disponíveis na mochila.'}
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">
                        {uiLang === 'en' ? 'Choose the Bag Item' : 'Escolha o Item da Mochila'}
                      </label>
                      <select
                        value={selectedItemId}
                        onChange={(e) => setSelectedItemId(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-white"
                      >
                        {sellableItems.map((it) => (
                          <option key={it.id} value={it.id}>
                            {it.name} (x{it.count}) · {itemRarityLabel(it.rarity, uiLang === 'en')}
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedSellItem && (
                      <div className="flex items-center justify-between gap-3 bg-slate-900/70 border border-slate-800 rounded-xl p-3 flex-wrap">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 bg-slate-950 border border-slate-700 rounded-lg flex items-center justify-center p-1 shrink-0">
                            <ItemIcon itemId={selectedSellItem.id} className="w-full h-full" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">
                              {selectedSellItem.name} (x{selectedSellItem.count})
                            </div>
                            <div className="text-[11px] text-slate-400 truncate max-w-xs">
                              Mart: ${getNpcSellPrice(selectedSellItem).toLocaleString()}{uiLang === 'en' ? '/ea.' : '/unid.'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setItemQty((q) => Math.max(1, q - 1))}
                            className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-9 text-center font-mono text-xs font-bold text-white tabular-nums">
                            {itemQty}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setItemQty((q) => Math.min(selectedSellItem.count, q + 1))
                            }
                            className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer"
                          >
                            +
                          </button>
                          <button
                            type="button"
                            onClick={() => setItemQty(selectedSellItem.count)}
                            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-300 cursor-pointer"
                          >
                            {uiLang === 'en' ? 'Max' : 'Máx'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {sellAction === 'p2p' &&
                  ((sellMode === 'pokemon' && sellablePcBox.length > 0) ||
                    (sellMode === 'item' && sellableItems.length > 0)) && (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-slate-400 mb-1">
                            {uiLang === 'en' ? 'Total Listing Price' : 'Preço Total do Anúncio'}
                          </label>
                          <input
                            type="number"
                            min={sellCurrency === 'gems' ? 1 : 50}
                            value={sellPrice}
                            onChange={(e) => setSellPrice(Number(e.target.value))}
                            className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs font-mono text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-400 mb-1">{uiLang === 'en' ? 'Currency' : 'Moeda'}</label>
                          <select
                            value={sellCurrency}
                            onChange={(e) =>
                              setSellCurrency(e.target.value as 'pokedollars' | 'gems')
                            }
                            className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-white"
                          >
                            <option value="pokedollars">PokéDollars ($)</option>
                            <option value="gems">{uiLang === 'en' ? 'Gems' : 'Gemas'}</option>
                          </select>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === 'publish'}
                        onClick={handlePublishP2P}
                        className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs cursor-pointer disabled:opacity-50"
                      >
                        {busyId === 'publish'
                          ? (uiLang === 'en' ? 'Publishing...' : 'Publicando...')
                          : isOnline
                          ? (uiLang === 'en' ? 'Publish on the Global Online Market' : 'Publicar no Mercado Global Online')
                          : (uiLang === 'en' ? 'Publish on the Local Market' : 'Publicar no Mercado Local')}
                      </button>
                    </>
                  )}

                {sellAction === 'npc' && selectedSellItem && (
                  <button
                    type="button"
                    onClick={handleNpcSell}
                    className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs cursor-pointer flex items-center justify-center gap-2 tabular-nums"
                  >
                    <Coins className="w-4 h-4" />
                    {uiLang === 'en' ? 'Sell ' : 'Vender '}{itemQty}x {selectedSellItem.name}{uiLang === 'en' ? ' for +$' : ' por +$'}
                    {(getNpcSellPrice(selectedSellItem) * itemQty).toLocaleString()}
                  </button>
                )}
              </div>

              {/* Right: Player's Active Global Listings */}
              <div className="lg:col-span-5 bg-slate-950 border border-slate-800 rounded-2xl p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <h3 className="font-display font-bold text-sm text-white">
                    {uiLang === 'en' ? 'Your Active Listings (' : 'Seus Anúncios Ativos ('}{myListings.length})
                  </h3>
                  <span className="text-[11px] text-emerald-400 font-semibold">
                    {uiLang === 'en' ? 'Automatic payment on sale' : 'Pagamento automático ao vender'}
                  </span>
                </div>

                {myListings.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">
                    {uiLang === 'en' ? 'You have no open listings right now. Sold items or Pokémon credit PokéDollars/Gems to your account automatically.' : 'Você não tem anúncios abertos no momento. Itens ou Pokémon vendidos creditam PokéDollars/Gemas automaticamente na sua conta.'}
                  </p>
                ) : (
                  <div className="flex flex-col gap-2 max-h-80 overflow-y-auto pr-1">
                    {myListings.map((l) => (
                      <div
                        key={l.id}
                        className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {l.item ? (
                            <div className="w-8 h-8 rounded-lg bg-slate-950 border border-slate-800 p-1 shrink-0">
                              <ItemIcon itemId={l.item.id} className="w-full h-full" />
                            </div>
                          ) : l.pokemon ? (
                            <img
                              src={getPokemonSpriteUrl(l.pokemon.speciesId, {
                                mode: '3d_showdown',
                                shiny: l.pokemon.shiny,
                                side: 'front',
                              })}
                              alt={l.pokemon.name}
                              referrerPolicy="no-referrer"
                              className="w-8 h-8 object-contain shrink-0"
                            />
                          ) : null}
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">
                              {l.pokemon
                                ? (uiLang === 'en' ? `${l.pokemon.shiny ? '[S] ' : ''}${l.pokemon.name} Lv.${l.pokemon.level}` : `${l.pokemon.shiny ? '[S] ' : ''}${l.pokemon.name} Nv.${l.pokemon.level}`)
                                : `${l.item?.count || 1}x ${l.item?.name}`}
                            </div>
                            <div className="text-[11px] font-mono text-amber-300 tabular-nums">
                              {l.currency === 'gems'
                                ? uiLang === 'en' ? `${l.price} Gems` : `${l.price} Gemas`
                                : `$${l.price.toLocaleString()}`}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={busyId === l.id}
                          onClick={() => handleCancelP2P(l)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-600/80 text-slate-200 hover:text-white text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          {uiLang === 'en' ? 'Withdraw' : 'Retirar'}
                        </button>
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
