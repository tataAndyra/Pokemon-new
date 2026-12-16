import React, { useEffect, useRef, useState } from 'react';
import { Item, PokemonInstance } from '../types/game';
import { POKEMON_SPECIES } from '../data/pokemonData';
import { createPokemonInstance } from '../data/typeChart';
import { RARITY_STYLE } from '../utils/rarity';
import { sound } from '../utils/audio';
import { Coins, Sparkles, Dices, Gift, X } from 'lucide-react';
import { ItemIcon } from './ItemIcon';
import { useUiLanguage } from '../utils/i18n';
import { itemDescription } from '../data/itemDescEn';

interface Props {
  initialView?: 'slots' | 'prizes';
  pokedollars: number;
  setPokedollars: React.Dispatch<React.SetStateAction<number>>;
  casinoCoins: number;
  setCasinoCoins: React.Dispatch<React.SetStateAction<number>>;
  inventory: Item[];
  onGrantItem: (itemId: string, qty: number) => void;
  onReceivePokemon?: (pk: PokemonInstance) => void;
  trainerName?: string;
  addNotification: (msg: string) => void;
  onClose: () => void;
}

const SYMBOLS = ['🍒', '🍋', '🔔', '⭐', '💎', '7️⃣'];


export const Casino: React.FC<Props> = ({
  initialView = 'slots',
  pokedollars,
  setPokedollars,
  casinoCoins,
  setCasinoCoins,
  inventory,
  onGrantItem,
  onReceivePokemon,
  trainerName = 'Red',
  addNotification,
  onClose,
}) => {
  const uiLang = useUiLanguage();
  // Prêmios canônicos do Game Corner de Celadon — Pokémon FireRed (Bulbapedia/Game8)
  const PRIZE_POKEMON = [
    { speciesId: 63, level: 9, coinPrice: 180, note: uiLang === 'en' ? 'Fast Psychic · Evolves into Alakazam' : 'Psíquico rápido · Evolui para Alakazam' },
    { speciesId: 35, level: 8, coinPrice: 500, note: uiLang === 'en' ? 'Classic Fairy type from Mt. Moon' : 'Tipo Fada clássico de Mt. Moon' },
    { speciesId: 147, level: 18, coinPrice: 2800, note: uiLang === 'en' ? 'Rare Kanto Dragon · Evolves into Dragonite' : 'Dragão raro de Kanto · Evolui para Dragonite' },
    { speciesId: 123, level: 25, coinPrice: 5500, note: uiLang === 'en' ? 'High physical speed · Evolves into Scizor' : 'Alta velocidade física · Evolui para Scizor' },
    { speciesId: 137, level: 26, coinPrice: 9999, note: uiLang === 'en' ? 'Exclusive to Silph Co. & the Celadon Game Corner' : 'Exclusivo da Silph Co. & Game Corner de Celadon' },
  ];
  const [view, setView] = useState<'slots' | 'prizes'>(initialView);
  const [bet, setBet] = useState<10 | 50 | 100>(50);
  // 3 columns x 3 visible rows (top, center payline, bottom)
  const [grid, setGrid] = useState<string[][]>([
    ['🍒', '⭐', '💎'],
    ['7️⃣', '7️⃣', '7️⃣'],
    ['🔔', '🍋', '🍒'],
  ]);
  const [spinningCols, setSpinningCols] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [lastResult, setLastResult] = useState<string>(uiLang === 'en' ? 'Line up 3 symbols in the center or on the diagonals to win Coins!' : 'Alinhe 3 símbolos no centro ou nas diagonais para ganhar Fichas!');
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    setView(initialView);
  }, [initialView]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => clearInterval(id));
    };
  }, []);

  const isSpinning = spinningCols[0] || spinningCols[1] || spinningCols[2];
  const prizes = inventory.filter((i) => i.source === 'casino' && i.coinPrice && i.coinPrice > 0);

  const buyCoins = (amount: number, cost: number) => {
    if (pokedollars < cost) {
      addNotification(uiLang === 'en' ? 'Not enough PokéDollars!' : 'PokéDollars insuficientes!');
      return;
    }
    sound.playClick();
    setPokedollars((p) => p - cost);
    setCasinoCoins((c) => c + amount);
    addNotification(uiLang === 'en' ? `🪙 Exchanged $${cost.toLocaleString()} for ${amount.toLocaleString()} Coins at the Celadon Counter!` : `🪙 Trocou $${cost.toLocaleString()} por ${amount.toLocaleString()} Fichas no Guichê de Celadon!`);
  };

  const pickSymbol = () => {
    const r = Math.random();
    if (r < 0.09) return '7️⃣';
    if (r < 0.21) return '💎';
    if (r < 0.38) return '⭐';
    if (r < 0.57) return '🔔';
    if (r < 0.78) return '🍋';
    return '🍒';
  };

  const spin = () => {
    if (isSpinning) return;
    if (casinoCoins < bet) {
      addNotification(uiLang === 'en' ? 'Not enough Coins! Buy coins at the Celadon Counter.' : 'Fichas insuficientes! Compre fichas no Guichê de Celadon.');
      return;
    }
    sound.playClick();
    setCasinoCoins((c) => c - bet);
    setSpinningCols([true, true, true]);
    setLastResult(uiLang === 'en' ? 'Spinning the reels...' : 'Girando os rolos...');

    // Decide final 3x3 board — house edge ~4% (RTP ~96%, verified by exact enumeration)
    const roll = Math.random();
    const targetCenter: [string, string, string] =
      roll < 0.004
        ? ['7️⃣', '7️⃣', '7️⃣']
        : roll < 0.01
        ? ['💎', '💎', '💎']
        : roll < 0.019
        ? ['⭐', '⭐', '⭐']
        : roll < 0.03
        ? ['🍒', '🍒', '🍒']
        : roll < 0.06
        ? (() => {
            const s = SYMBOLS[Math.floor(Math.random() * 4)];
            return [s, s, pickSymbol()];
          })()
        : [pickSymbol(), pickSymbol(), pickSymbol()];

    const finalGrid: string[][] = [
      [pickSymbol(), pickSymbol(), pickSymbol()],
      [...targetCenter],
      [pickSymbol(), pickSymbol(), pickSymbol()],
    ];

    const colStopTicks = [10, 16, 22];
    let tick = 0;

    const iv = window.setInterval(() => {
      tick++;
      setGrid((prev) =>
        [0, 1, 2].map((rowIdx) =>
          [0, 1, 2].map((colIdx) => {
            if (tick >= colStopTicks[colIdx]) return finalGrid[rowIdx][colIdx];
            return SYMBOLS[(SYMBOLS.indexOf(prev[rowIdx][colIdx]) + 1 + rowIdx + colIdx) % SYMBOLS.length];
          })
        )
      );

      if (tick === colStopTicks[0]) {
        sound.playStep();
        setSpinningCols(([, c2, c3]) => [false, c2, c3]);
      } else if (tick === colStopTicks[1]) {
        sound.playStep();
        setSpinningCols(([c1, , c3]) => [c1, false, c3]);
      } else if (tick >= colStopTicks[2]) {
        clearInterval(iv);
        setSpinningCols([false, false, false]);
        setGrid(finalGrid);

        const c = finalGrid[1];
        const diag1 = finalGrid[0][0] === finalGrid[1][1] && finalGrid[1][1] === finalGrid[2][2];
        const diag2 = finalGrid[2][0] === finalGrid[1][1] && finalGrid[1][1] === finalGrid[0][2];

        if (c[0] === c[1] && c[1] === c[2]) {
          const mult =
            c[0] === '7️⃣' ? 10 : c[0] === '💎' ? 7 : c[0] === '⭐' || c[0] === '🔔' ? 5 : 3;
          const win = bet * mult;
          sound.playBadge();
          setCasinoCoins((coins) => coins + win);
          if (c[0] === '7️⃣') {
            setLastResult(uiLang === 'en' ? `7-7-7 JACKPOT! +${win.toLocaleString()} Coins!` : `7-7-7 JACKPOT! +${win.toLocaleString()} Fichas!`);
            addNotification(uiLang === 'en' ? `🎰 7-7-7 JACKPOT in Celadon! +${win.toLocaleString()} Coins!` : `🎰 7-7-7 JACKPOT em Celadon! +${win.toLocaleString()} Fichas!`);
          } else {
            setLastResult(uiLang === 'en' ? `Triple ${c[0]} line! +${win.toLocaleString()} Coins!` : `Linha tripla de ${c[0]}! +${win.toLocaleString()} Fichas!`);
            addNotification(uiLang === 'en' ? `🎰 Triple ${c[0]} line! You won +${win.toLocaleString()} Coins!` : `🎰 Linha tripla ${c[0]}! Ganhou +${win.toLocaleString()} Fichas!`);
          }
        } else if (diag1 || diag2) {
          const win = Math.floor(bet * 2.5);
          sound.playShiny();
          setCasinoCoins((coins) => coins + win);
          setLastResult(uiLang === 'en' ? `Winning diagonal! +${win.toLocaleString()} Coins!` : `Diagonal premiada! +${win.toLocaleString()} Fichas!`);
          addNotification(uiLang === 'en' ? `✨ Winning diagonal on the Slot Machine! +${win.toLocaleString()} Coins!` : `✨ Diagonal premiada no Caça-Níqueis! +${win.toLocaleString()} Fichas!`);
        } else if (c[0] === c[1] || c[1] === c[2] || c[0] === c[2]) {
          const win = Math.floor(bet * 1.2);
          sound.playShiny();
          setCasinoCoins((coins) => coins + win);
          setLastResult(uiLang === 'en' ? `Pair on the center line! +${win.toLocaleString()} Coins!` : `Par na linha central! +${win.toLocaleString()} Fichas!`);
        } else {
          sound.playHit();
          setLastResult(uiLang === 'en' ? 'No match this round. Try again!' : 'Sem combinação nesta rodada. Tente novamente!');
        }
      }
    }, 65);

    timersRef.current.push(iv);
  };

  const redeemItemPrize = (item: Item) => {
    if (!item.coinPrice) return;
    if (item.category === 'charm' && item.count > 0) {
      addNotification(uiLang === 'en' ? `${item.name} is already active in your Bag!` : `${item.name} já está ativo na sua Mochila!`);
      return;
    }
    if (casinoCoins < item.coinPrice) {
      addNotification(uiLang === 'en' ? `You need ${item.coinPrice.toLocaleString()} Coins to redeem ${item.name}!` : `Você precisa de ${item.coinPrice.toLocaleString()} Fichas para resgatar ${item.name}!`);
      return;
    }
    sound.playBadge();
    setCasinoCoins((c) => c - item.coinPrice!);
    onGrantItem(item.id, 1);
    addNotification(uiLang === 'en' ? `🎁 Redeemed ${item.icon} ${item.name} at the Celadon Counter!` : `🎁 Resgatou ${item.icon} ${item.name} no Balcão de Celadon!`);
  };

  const redeemPokemonPrize = (offer: typeof PRIZE_POKEMON[number]) => {
    const sp = POKEMON_SPECIES.find((s) => s.id === offer.speciesId);
    if (!sp) return;
    if (casinoCoins < offer.coinPrice) {
      addNotification(uiLang === 'en' ? `You need ${offer.coinPrice.toLocaleString()} Coins to redeem ${sp.name}!` : `Você precisa de ${offer.coinPrice.toLocaleString()} Fichas para resgatar ${sp.name}!`);
      return;
    }
    sound.playBadge();
    setCasinoCoins((c) => c - offer.coinPrice);
    const shinyRoll = Math.random() < 0.015;
    const pk = createPokemonInstance(sp, offer.level, {
      shiny: shinyRoll,
      hiddenAbility: Math.random() < 0.05,
      ot: trainerName,
    });
    onReceivePokemon?.(pk);
    addNotification(
      uiLang === 'en' ? `🎁 Redeemed ${shinyRoll ? '✨ SHINY ' : ''}${sp.name} (Lv.${offer.level}) at the Celadon Game Corner!` : `🎁 Resgatou ${shinyRoll ? '✨ SHINY ' : ''}${sp.name} (Nv.${offer.level}) no Game Corner de Celadon!`
    );
  };

  return (
    <div className="fixed inset-0 bg-slate-950/85 z-40 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center shrink-0">
              <Coins className="w-5 h-5 text-amber-400" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base sm:text-lg text-white truncate">
                Rocket Game Corner · Celadon City (Kanto)
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {uiLang === 'en' ? 'Official Slot Machines and an exclusive Kanto Prize Counter' : 'Caça-Níqueis oficiais e Balcão de Prêmios exclusivo de Kanto'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
              <button
                type="button"
                onClick={() => { sound.playClick(); setView('slots'); }}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  view === 'slots' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Dices className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Slots' : 'Caça-Níqueis'}
              </button>
              <button
                type="button"
                onClick={() => { sound.playClick(); setView('prizes'); }}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  view === 'prizes' ? 'bg-purple-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Gift className="w-3.5 h-3.5" /> {uiLang === 'en' ? 'Coins & Prizes' : 'Fichas & Prêmios'}
              </button>
            </div>

            <div className="px-3 py-1.5 bg-slate-950 border border-purple-500/40 rounded-xl text-xs font-mono font-bold text-purple-300 tabular-nums whitespace-nowrap shrink-0">
              🎰 {casinoCoins.toLocaleString()} {uiLang === 'en' ? 'Coins' : 'Fichas'}
            </div>
            <div className="px-3 py-1.5 bg-slate-950 border border-amber-500/35 rounded-xl text-xs font-mono font-bold text-amber-300 tabular-nums whitespace-nowrap shrink-0">
              🪙 ${pokedollars.toLocaleString()}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {view === 'slots' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Arcade Cabinet Reels */}
              <div className="lg:col-span-7 bg-slate-950 border border-amber-500/35 rounded-2xl p-5 flex flex-col items-center justify-between gap-4">
                <div className="w-full flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <h3 className="font-display font-bold text-base text-amber-300">{uiLang === 'en' ? 'Slot Machine #07' : 'Máquina Caça-Níqueis #07'}</h3>
                    <p className="text-[11px] text-slate-400">{uiLang === 'en' ? 'Valid center line and diagonals · Click Spin' : 'Linha central e diagonais válidas · Clique em Jogar'}</p>
                  </div>
                  <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
                    {([10, 50, 100] as const).map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        disabled={isSpinning}
                        onClick={() => setBet(amt)}
                        className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold cursor-pointer tabular-nums whitespace-nowrap ${
                          bet === amt ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {amt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3x3 Slot Window */}
                <div className="w-full max-w-sm bg-slate-900 border-2 border-slate-700 rounded-2xl p-3 shadow-inner relative">
                  {/* Center Payline Marker */}
                  <div className="absolute left-1 right-1 top-1/2 -translate-y-1/2 h-16 border-y border-amber-400/35 pointer-events-none rounded-lg" />
                  <div className="grid grid-rows-3 gap-2">
                    {grid.map((row, rIdx) => (
                      <div key={rIdx} className="grid grid-cols-3 gap-2">
                        {row.map((sym, cIdx) => {
                          const isCenterRow = rIdx === 1;
                          return (
                            <div
                              key={`${rIdx}-${cIdx}`}
                              className={`h-16 rounded-xl flex items-center justify-center text-3xl select-none transition ${
                                isCenterRow
                                  ? 'bg-slate-950 border-2 border-amber-400/75 shadow-[inset_0_0_12px_rgba(251,191,36,0.12)]'
                                  : 'bg-slate-950/60 border border-slate-800 opacity-55 scale-95'
                              }`}
                            >
                              {sym}
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="w-full text-center text-xs font-semibold text-amber-200 bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-2">
                  {lastResult}
                </div>

                <div className="w-full flex flex-col sm:flex-row items-stretch gap-2.5">
                  <button
                    type="button"
                    onClick={spin}
                    disabled={isSpinning}
                    className="flex-1 py-3 px-4 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold rounded-xl text-sm cursor-pointer whitespace-nowrap transition"
                  >
                    {isSpinning ? (uiLang === 'en' ? 'Spinning Reels...' : 'Girando Rolos...') : uiLang === 'en' ? `Spin Machine (${bet} Coins)` : `Girar Máquina (${bet} Fichas)`}
                  </button>
                  <button
                    type="button"
                    onClick={() => buyCoins(50, 1000)}
                    disabled={isSpinning}
                    className="py-3 px-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 font-bold rounded-xl text-xs cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                  >
                    {uiLang === 'en' ? '+50 Coins ($1,000)' : '+50 Fichas ($1.000)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => buyCoins(500, 10000)}
                    disabled={isSpinning}
                    className="py-3 px-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 font-bold rounded-xl text-xs cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                  >
                    {uiLang === 'en' ? '+500 Coins ($10,000)' : '+500 Fichas ($10.000)'}
                  </button>
                </div>
              </div>

              {/* Paytable & Rules */}
              <div className="lg:col-span-5 bg-slate-950 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-3">
                    {uiLang === 'en' ? 'Prize Table (Celadon Slots)' : 'Tabela de Prêmios (Celadon Slots)'}
                  </h3>
                  <div className="flex flex-col gap-2 text-xs">
                    <div className="flex items-center justify-between bg-slate-900/90 border border-amber-500/30 rounded-xl px-3 py-2">
                      <span className="font-bold text-white">7️⃣ 7️⃣ 7️⃣ ({uiLang === 'en' ? 'Center Line' : 'Linha Central'})</span>
                      <span className="font-mono font-bold text-amber-300 tabular-nums">{uiLang === 'en' ? '10× Bet' : '10× Aposta'}</span>
                    </div>
                    <div className="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-2">
                      <span className="font-bold text-white">💎 💎 💎 ({uiLang === 'en' ? 'Center Line' : 'Linha Central'})</span>
                      <span className="font-mono font-bold text-cyan-300 tabular-nums">{uiLang === 'en' ? '7× Bet' : '7× Aposta'}</span>
                    </div>
                    <div className="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-2">
                      <span className="font-bold text-white">⭐ ⭐ ⭐ {uiLang === 'en' ? 'or' : 'ou'} 🔔 🔔 🔔</span>
                      <span className="font-mono font-bold text-emerald-300 tabular-nums">{uiLang === 'en' ? '5× Bet' : '5× Aposta'}</span>
                    </div>
                    <div className="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-2">
                      <span className="font-bold text-white">🍒 🍒 🍒 / 🍋 🍋 🍋</span>
                      <span className="font-mono font-bold text-emerald-300 tabular-nums">{uiLang === 'en' ? '3× Bet' : '3× Aposta'}</span>
                    </div>
                    <div className="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-2">
                      <span className="font-bold text-slate-200">{uiLang === 'en' ? 'Full Diagonal / Center Pair' : 'Diagonal Completa / Par Central'}</span>
                      <span className="font-mono font-bold text-purple-300 tabular-nums">2.5× / 1.2×</span>
                    </div>
                  </div>
                </div>

                <div className="bg-purple-950/30 border border-purple-500/35 rounded-xl p-4 flex flex-col gap-2">
                  <div className="text-xs font-bold text-purple-200">
                    {uiLang === 'en' ? 'Trade your Coins at the Prize Counter!' : 'Troque suas Fichas no Balcão de Prêmios!'}
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {uiLang === 'en' ? 'Only the Celadon Game Corner offers ' : 'Somente o Game Corner de Celadon entrega '}<strong>Porygon, Dratini, Scyther, Shiny Charm, Hunter Charm, Rare Charm</strong>{uiLang === 'en' ? ' and ' : ' e '}<strong>Rare Candy</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={() => { sound.playClick(); setView('prizes'); }}
                    className="mt-1 py-2 px-3 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-lg text-xs cursor-pointer whitespace-nowrap"
                  >
                    {uiLang === 'en' ? 'Go to Prize Counter' : 'Ir para Balcão de Prêmios'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {/* Official Bulbapedia Coin Counter Exchange */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    {uiLang === 'en' ? 'Coin Box (Official Celadon Rates)' : 'Caixa de Fichas (Taxa Oficial de Celadon)'}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {uiLang === 'en' ? '50 Coins for $1,000 or 500 Coins for $10,000 (same rate as FireRed/LeafGreen).' : '50 Fichas por $1.000 ou 500 Fichas por $10.000 (mesma cotação de FireRed/LeafGreen).'}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => buyCoins(50, 1000)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-amber-500/40 rounded-xl text-xs font-bold text-amber-300 cursor-pointer whitespace-nowrap tabular-nums"
                  >
                    {uiLang === 'en' ? '+50 Coins ($1,000)' : '+50 Fichas ($1.000)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => buyCoins(500, 10000)}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-400 rounded-xl text-xs font-bold text-slate-950 cursor-pointer whitespace-nowrap tabular-nums"
                  >
                    {uiLang === 'en' ? '+500 Coins ($10,000)' : '+500 Fichas ($10.000)'}
                  </button>
                </div>
              </div>

              {/* Game Corner Exclusive Pokémon */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-3 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> {uiLang === 'en' ? 'Celadon Counter Exclusive Pokémon' : 'Pokémon Exclusivos do Balcão de Celadon'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {PRIZE_POKEMON.map((offer) => {
                    const sp = POKEMON_SPECIES.find((s) => s.id === offer.speciesId);
                    if (!sp) return null;
                    return (
                      <div
                        key={sp.id}
                        className="bg-slate-950 border border-cyan-500/30 rounded-xl p-3.5 flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={sp.sprite}
                            alt={sp.name}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 object-contain shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-sm text-white truncate">{sp.name}</span>
                              <span className="text-[10px] font-mono text-cyan-300 shrink-0 tabular-nums">
                                {uiLang === 'en' ? 'Lv.' : 'Nv.'}{offer.level}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 leading-snug mt-0.5">{offer.note}</p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                          <span className="text-xs font-mono font-bold text-purple-300 tabular-nums">
                            {offer.coinPrice.toLocaleString()} {uiLang === 'en' ? 'Coins' : 'Fichas'}
                          </span>
                          <button
                            type="button"
                            onClick={() => redeemPokemonPrize(offer)}
                            className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg text-xs cursor-pointer whitespace-nowrap shrink-0"
                          >
                            {uiLang === 'en' ? 'Redeem' : 'Resgatar'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Charms & Rare Candy */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-3 flex items-center gap-1.5">
                  <Coins className="w-4 h-4" /> {uiLang === 'en' ? 'Official Charms & Rare Candy' : 'Charms Oficiais & Rare Candy'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {prizes.map((item) => {
                    const rStyle = RARITY_STYLE[item.rarity];
                    const isOwnedCharm = item.category === 'charm' && item.count > 0;
                    return (
                      <div
                        key={item.id}
                        className={`bg-slate-950 border ${rStyle.border} rounded-xl p-4 flex flex-col justify-between gap-3`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center p-1.5 shrink-0">
                            <ItemIcon itemId={item.id} className="w-full h-full" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-sm text-white truncate">{item.name}</span>
                              <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border shrink-0 ${rStyle.badge}`}>
                                {rStyle.label}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 leading-snug mt-1">{itemDescription(item, uiLang === 'en')}</p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                          <span className="text-xs font-mono font-bold text-purple-300 tabular-nums">
                            {item.coinPrice?.toLocaleString()} {uiLang === 'en' ? 'Coins' : 'Fichas'}
                          </span>
                          <button
                            type="button"
                            disabled={isOwnedCharm}
                            onClick={() => redeemItemPrize(item)}
                            className={`px-3 py-1.5 font-bold rounded-lg text-xs cursor-pointer whitespace-nowrap shrink-0 ${
                              isOwnedCharm
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                                : 'bg-purple-600 hover:bg-purple-500 text-white'
                            }`}
                          >
                            {isOwnedCharm ? (uiLang === 'en' ? '✓ Active' : '✓ Ativo') : (uiLang === 'en' ? 'Redeem' : 'Resgatar')}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
