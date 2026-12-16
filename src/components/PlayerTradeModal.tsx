import React, { useEffect, useMemo, useState } from 'react';
import { X, Check, Coins, Package, Repeat } from 'lucide-react';
import type { PokemonInstance } from '../types/game';
import type { TradeSession } from '../services/firebase';
import { getPokemonSpriteUrl } from '../utils/sprites';
import { useUiLanguage } from '../utils/i18n';

interface TradeItemOption {
  id: string;
  name: string;
  count: number;
  icon?: string;
}

interface Props {
  trade: TradeSession;
  myUid: string;
  myName: string;
  myParty: PokemonInstance[];
  myBox: PokemonInstance[];
  myInventory: TradeItemOption[];
  myMoney: number;
  canTradeHere: boolean;
  onSetMyOffer: (mon: PokemonInstance | null, item: TradeItemOption | null, money: number) => void;
  onAccept: () => void;
  onCancel: () => void;
}

export const PlayerTradeModal: React.FC<Props> = ({
  trade,
  myUid,
  myParty,
  myBox,
  myInventory,
  myMoney,
  canTradeHere,
  onSetMyOffer,
  onAccept,
  onCancel,
}) => {
  const uiLang = useUiLanguage();
  const isFrom = trade.fromUid === myUid;
  const otherName = isFrom ? trade.toName : trade.fromName;
  const myOffer = isFrom ? trade.fromOffer : trade.toOffer;
  const theirOffer = isFrom ? trade.toOffer : trade.fromOffer;
  const myItem = isFrom ? trade.fromItem : trade.toItem;
  const theirItem = isFrom ? trade.toItem : trade.fromItem;
  const myMoneyOffer = (isFrom ? trade.fromMoney : trade.toMoney) || 0;
  const theirMoneyOffer = (isFrom ? trade.toMoney : trade.fromMoney) || 0;
  const myAccept = isFrom ? trade.fromAccept : trade.toAccept;
  const theirAccept = isFrom ? trade.toAccept : trade.fromAccept;

  const [moneyInput, setMoneyInput] = useState<string>(String(myMoneyOffer || ''));
  useEffect(() => {
    setMoneyInput(String(myMoneyOffer || ''));
  }, [myMoneyOffer]);

  const myMons = useMemo(
    () => [
      ...myParty.map((p) => ({ mon: p, where: uiLang === 'en' ? 'Party' : 'Time' })),
      ...myBox.map((p) => ({ mon: p, where: 'Box' })),
    ],
    [myParty, myBox, uiLang]
  );

  const applyMoney = (raw: string) => {
    const v = Math.max(0, Math.min(Math.floor(Number(raw) || 0), myMoney));
    onSetMyOffer(myOffer, myItem, v);
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-3 bg-slate-950/70 backdrop-blur-sm">
      <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 sticky top-0 bg-slate-900 z-10">
          <div className="flex items-center gap-2 min-w-0">
            <Repeat className="w-4 h-4 text-emerald-400 shrink-0" />
            <h3 className="font-display font-bold text-sm truncate">{uiLang === 'en' ? 'Trade with' : 'Troca com'} {otherName}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 cursor-pointer shrink-0"
            aria-label={uiLang === 'en' ? 'Cancel trade' : 'Cancelar troca'}
          >

            <X className="w-4 h-4" />
          </button>
        </div>

        {!canTradeHere && (
          <p className="mx-4 mt-3 rounded-xl bg-amber-950/60 border border-amber-500/40 text-amber-200 text-[11px] px-3 py-2">
            {uiLang === 'en' ? '⚠️ Both trainers must be in the same Pokémon Center to confirm the trade.' : '⚠️ Os dois precisam estar no mesmo PokéCenter para confirmar a troca.'}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4">
          {/* Minha oferta */}
          <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
            <p className="text-[11px] font-black tracking-wide text-sky-300 uppercase mb-2">{uiLang === 'en' ? 'Your offer' : 'Sua oferta'}</p>
            <div className="flex flex-col gap-2 max-h-52 overflow-y-auto pr-1">
              {myMons.map(({ mon, where }) => {
                const selected = myOffer?.uid === mon.uid;
                return (
                  <button
                    key={mon.uid}
                    type="button"
                    onClick={() => onSetMyOffer(selected ? null : mon, myItem, myMoneyOffer)}
                    className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left cursor-pointer transition ${
                      selected
                        ? 'bg-sky-600/25 border-sky-400 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <img
                      src={getPokemonSpriteUrl(mon.speciesId, { mode: '3d_showdown', shiny: mon.shiny, side: 'front' })}
                      alt={mon.name}
                      className="w-9 h-9 object-contain shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-bold truncate">
                        {mon.shiny ? '✨ ' : ''}
                        {mon.name} <span className="text-slate-400 font-normal">{uiLang === 'en' ? 'Lv.' : 'Nv.'}{mon.level}</span>
                      </span>
                      <span className="block text-[10px] text-slate-500">{where}</span>
                    </span>
                    {selected && <Check className="w-4 h-4 text-sky-300 shrink-0" />}
                  </button>
                );
              })}
              {myMons.length === 0 && <p className="text-[11px] text-slate-500">{uiLang === 'en' ? 'No Pokémon to trade.' : 'Nenhum Pokémon para trocar.'}</p>}
            </div>

            <label className="mt-3 flex items-center gap-2 text-[11px] text-slate-400">
              <Package className="w-3.5 h-3.5 shrink-0" /> {uiLang === 'en' ? 'Bag item' : 'Item da mochila'}
            </label>
            <select
              value={myItem?.id || ''}
              onChange={(e) => {
                const it = myInventory.find((i) => i.id === e.target.value) || null;
                onSetMyOffer(myOffer, it ? { id: it.id, name: it.name, count: 1 } : null, myMoneyOffer);
              }}
              className="mt-1 w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-2 text-xs text-white cursor-pointer"
            >
              <option value="">{uiLang === 'en' ? '— no item —' : '— nenhum item —'}</option>
              {myInventory.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.icon || ''} {i.name} (x{i.count})
                </option>
              ))}
            </select>

            <label className="mt-3 flex items-center gap-2 text-[11px] text-slate-400">
              <Coins className="w-3.5 h-3.5 shrink-0" /> {uiLang === 'en' ? 'Money (P$)' : 'Dinheiro (P$)'}
            </label>
            <input
              type="number"
              min={0}
              max={myMoney}
              value={moneyInput}
              onChange={(e) => {
                setMoneyInput(e.target.value);
                applyMoney(e.target.value);
              }}
              onBlur={() => applyMoney(moneyInput)}
              placeholder={uiLang === 'en' ? `0 (you have P$ ${myMoney.toLocaleString()})` : `0 (você tem P$ ${myMoney.toLocaleString()})`}
              className="mt-1 w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
            />
            {myItem && <p className="mt-1 text-[11px] text-slate-400">Item: {myItem.name} x{myItem.count}</p>}
            <p className="mt-2 text-[10px] text-slate-500">
              {uiLang === 'en' ? 'Gift value: you can confirm without a Pokémon (item/money only, or nothing) — they receive what you offered.' : 'Vale presente: pode confirmar sem Pokémon (só item/dinheiro, ou nada) — ele recebe o que você ofertou.'}
            </p>
          </div>

          {/* Oferta do outro */}
          <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
            <p className="text-[11px] font-black tracking-wide text-emerald-300 uppercase mb-2">
              {uiLang === 'en' ? 'Offer from' : 'Oferta de'} {otherName} {theirAccept ? (uiLang === 'en' ? '✓ confirmed' : '✓ confirmou') : ''}
            </p>
            {theirOffer ? (
              <div className="flex items-center gap-3 rounded-lg bg-slate-900 border border-slate-800 px-3 py-2">
                <img
                  src={getPokemonSpriteUrl(theirOffer.speciesId, { mode: '3d_showdown', shiny: theirOffer.shiny, side: 'front' })}
                  alt={theirOffer.name}
                  className="w-14 h-14 object-contain shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">
                    {theirOffer.shiny ? '✨ ' : ''}
                    {theirOffer.name}
                  </p>
                  <p className="text-[11px] text-slate-400">{uiLang === 'en' ? 'Lv.' : 'Nv.'}{theirOffer.level} · OT {theirOffer.ot || otherName}</p>
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-slate-500 rounded-lg bg-slate-900 border border-slate-800 px-3 py-3">
                {theirItem || theirMoneyOffer > 0
                  ? uiLang === 'en' ? 'No Pokémon in this offer.' : 'Nenhum Pokémon nesta oferta.'
                  : uiLang === 'en' ? `Waiting for ${otherName} to set the offer…` : `Aguardando ${otherName} definir a oferta…`}
              </p>
            )}
            {theirItem && <p className="mt-2 text-[11px] text-slate-300">🎁 {theirItem.name} x{theirItem.count}</p>}
            {theirMoneyOffer > 0 && <p className="mt-1 text-[11px] text-amber-300">💰 P$ {theirMoneyOffer.toLocaleString()}</p>}
            <div className="mt-3 text-[11px] text-slate-400 flex flex-col gap-1">
              <p>
                {uiLang === 'en' ? 'You:' : 'Você:'} <strong className={myOffer ? 'text-emerald-300' : 'text-slate-500'}>{myOffer ? `${myOffer.name} ${myAccept ? uiLang === 'en' ? '(confirmed ✓)' : '(confirmado ✓)' : ''}` : uiLang === 'en' ? 'no Pokémon yet' : 'nenhum Pokémon ainda'}</strong>
              </p>
              <p>
                {otherName}:{' '}
                <strong className={theirOffer ? 'text-emerald-300' : 'text-slate-500'}>
                  {theirOffer ? `${theirOffer.name} ${theirAccept ? uiLang === 'en' ? '(confirmed ✓)' : '(confirmado ✓)' : ''}` : uiLang === 'en' ? 'choosing…' : 'escolhendo…'}
                </strong>
              </p>
            </div>
          </div>
        </div>

        <p className="px-4 pb-1 text-[10px] text-slate-600">
          sync {new Date(trade.updatedAt || trade.createdAt).toLocaleTimeString(uiLang === 'en' ? 'en-US' : 'pt-BR')} • {trade.status} • {uiLang === 'en' ? 'me' : 'eu'} {myAccept ? '✓' : '—'} {uiLang === 'en' ? 'them' : 'ele'} {theirAccept ? '✓' : '—'} • {uiLang === 'en' ? 'their offer:' : 'oferta dele:'} {(theirOffer?.name || '—')}
        </p>

        {/* Footer */}
        <div className="px-4 pb-4 flex flex-wrap gap-2 justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-200 cursor-pointer"
          >
            {uiLang === 'en' ? 'Cancel' : 'Cancelar'}
          </button>
          <button
            type="button"
            disabled={myAccept || !canTradeHere}
            onClick={onAccept}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-xs font-black cursor-pointer"
            title={!canTradeHere ? uiLang === 'en' ? 'You both need to be inside a Pokémon Center' : 'Precisa estar dentro de um PokéCenter (os dois)' : undefined}
          >
            {myAccept ? uiLang === 'en' ? 'Confirmed ✓ waiting for the other…' : 'Confirmado ✓ aguardando outro…' : uiLang === 'en' ? 'Confirm trade' : 'Confirmar troca'}
          </button>
        </div>
      </div>
    </div>
  );
};
