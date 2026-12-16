import React, { useMemo, useState } from 'react';
import { Item } from '../types/game';
import {
  CRAFTING_RECIPES,
  CraftingRecipe,
  getBestPickaxe,
  getBestRod,
} from '../data/craftingRecipes';
import { ItemIcon } from './ItemIcon';
import { sound } from '../utils/audio';
import { CheckCircle2, Fish, Hammer, Lock, Pickaxe, Sparkles, X } from 'lucide-react';
import { useUiLanguage } from '../utils/i18n';

interface Props {
  inventory: Item[];
  pokedollars: number;
  miningLevel: number;
  fishingLevel: number;
  trainerLevel: number;
  maxPokemonLevel: number;
  badgesCount: number;
  onCraftRecipe: (recipe: CraftingRecipe) => void;
  onClose: () => void;
}

export const CraftingModal: React.FC<Props> = ({
  inventory,
  pokedollars,
  miningLevel,
  fishingLevel,
  trainerLevel,
  maxPokemonLevel,
  badgesCount,
  onCraftRecipe,
  onClose,
}) => {
  const uiLang = useUiLanguage();
  const [tab, setTab] = useState<'rods' | 'pickaxes' | 'materials'>('rods');
  const [feedback, setFeedback] = useState<string | null>(null);

  const countMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of inventory) {
      map.set(item.id, item.count);
    }
    return map;
  }, [inventory]);

  const bestRod = useMemo(() => getBestRod(inventory), [inventory]);
  const bestPickaxe = useMemo(() => getBestPickaxe(inventory), [inventory]);
  const hasLv100 = trainerLevel >= 100 || maxPokemonLevel >= 100;

  const filteredRecipes = useMemo(
    () => CRAFTING_RECIPES.filter((r) => r.tab === tab),
    [tab]
  );

  const checkRecipeStatus = (recipe: CraftingRecipe) => {
    const ownedResult = countMap.get(recipe.resultItemId) ?? 0;
    const alreadyOwnedUnique = Boolean(recipe.uniqueTool && ownedResult > 0);
    const missingReqs: string[] = [];

    if (recipe.minMiningLevel && miningLevel < recipe.minMiningLevel) {
      missingReqs.push(uiLang === 'en' ? `Mining Lv.${recipe.minMiningLevel}` : `Mineração Nv.${recipe.minMiningLevel}`);
    }
    if (recipe.minFishingLevel && fishingLevel < recipe.minFishingLevel) {
      missingReqs.push(uiLang === 'en' ? `Fishing Lv.${recipe.minFishingLevel}` : `Pesca Nv.${recipe.minFishingLevel}`);
    }
    if (recipe.requiresLv100 && !hasLv100) {
      missingReqs.push(uiLang === 'en' ? 'Lv.100 Pokémon or Trainer' : 'Pokémon ou Treinador Nv.100');
    }
    if (recipe.requiresBadges && badgesCount < recipe.requiresBadges) {
      missingReqs.push(uiLang === 'en' ? `${recipe.requiresBadges} Badges` : `${recipe.requiresBadges} Insígnias`);
    }

    const cost = recipe.pokedollarsCost ?? 0;
    const enoughMoney = pokedollars >= cost;
    const missingIngredients = recipe.ingredients.filter(
      (ing) => (countMap.get(ing.itemId) ?? 0) < ing.qty
    );

    const canCraft =
      !alreadyOwnedUnique &&
      missingReqs.length === 0 &&
      enoughMoney &&
      missingIngredients.length === 0;

    return {
      alreadyOwnedUnique,
      missingReqs,
      enoughMoney,
      missingIngredients,
      canCraft,
      cost,
    };
  };

  return (
    <div className="fixed inset-0 bg-slate-950/85 z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center">
              <Hammer className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-white">
                {uiLang === 'en' ? 'Trainer Forge & Workshop' : 'Forja & Oficina do Treinador'}
              </h2>
              <p className="text-xs text-slate-400">
                {uiLang === 'en' ? 'Upgrade Rods, Pickaxes and forge Metal Coat & relics with mined ores' : 'Aprimore Varas, Picaretas e forje Metal Coat & relíquias com minérios extraídos'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Bar */}
        <div className="px-6 py-3 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between gap-3 flex-wrap text-xs">
          <div className="flex items-center gap-4 flex-wrap">
            <span className="text-amber-300 font-mono font-bold">
              🪙 ${pokedollars.toLocaleString()}
            </span>
            <span className="text-sky-300 font-semibold">
              {uiLang === 'en' ? '🎣 Fishing Lv.' : '🎣 Pesca Nv.'}{fishingLevel}{uiLang === 'en' ? ' · Equipped: ' : ' · Equipada: '}<strong className="text-white">{bestRod.name}</strong>
            </span>
            <span className="text-emerald-300 font-semibold">
              {uiLang === 'en' ? '⛏️ Mining Lv.' : '⛏️ Mineração Nv.'}{miningLevel}{uiLang === 'en' ? ' · Equipped: ' : ' · Equipada: '}<strong className="text-white">{bestPickaxe.name}</strong>
            </span>
          </div>
          <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border ${
            hasLv100
              ? 'bg-purple-500/15 border-purple-400/50 text-purple-200'
              : 'bg-slate-900 border-slate-700 text-slate-400'
          }`}>
            {hasLv100 ? (uiLang === 'en' ? '👑 Lv.100 Mastery Unlocked' : '👑 Maestria Nv.100 Liberada') : uiLang === 'en' ? `Strongest Pokémon: Lv.${maxPokemonLevel}/100` : `Maior Pokémon: Nv.${maxPokemonLevel}/100`}
          </span>
        </div>

        {/* Category Tabs */}
        <div className="px-6 py-2.5 border-b border-slate-800 flex items-center justify-between gap-3 flex-wrap bg-slate-900/80">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setTab('rods');
                setFeedback(null);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                tab === 'rods'
                  ? 'bg-sky-600 text-white shadow'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Fish className="w-4 h-4" /> {uiLang === 'en' ? 'Fishing Rods' : 'Varas de Pesca'}
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setTab('pickaxes');
                setFeedback(null);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                tab === 'pickaxes'
                  ? 'bg-amber-600 text-white shadow'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Pickaxe className="w-4 h-4" /> {uiLang === 'en' ? 'Pickaxes' : 'Picaretas'}
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setTab('materials');
                setFeedback(null);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                tab === 'materials'
                  ? 'bg-purple-600 text-white shadow'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Sparkles className="w-4 h-4" /> {uiLang === 'en' ? 'Metal Coat & Relics' : 'Metal Coat & Relíquias'}
            </button>
          </div>
          {feedback && (
            <span className="text-xs font-semibold text-emerald-300">{feedback}</span>
          )}
        </div>

        {/* Recipes List */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRecipes.map((recipe) => {
            const st = checkRecipeStatus(recipe);
            const ownedCount = countMap.get(recipe.resultItemId) ?? 0;

            return (
              <div
                key={recipe.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
                  st.alreadyOwnedUnique
                    ? 'bg-emerald-950/20 border-emerald-500/40'
                    : st.canCraft
                    ? 'bg-slate-950 border-amber-400/50 shadow-lg'
                    : 'bg-slate-950/75 border-slate-800'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center p-1.5 shrink-0">
                    <ItemIcon itemId={recipe.resultItemId} className="w-full h-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display font-bold text-sm text-white truncate">
                        {recipe.resultName}
                      </h3>
                      {ownedCount > 0 && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 shrink-0">
                          {uiLang === 'en' ? 'Owns: ' : 'Possui: '}{ownedCount}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5 leading-snug">
                      {recipe.description}
                    </p>
                    <div className="text-[11px] text-amber-300 font-medium mt-1">
                      {recipe.bonusText}
                    </div>
                  </div>
                </div>

                {/* Requirements + Ingredients */}
                <div className="flex flex-col gap-2">
                  {st.missingReqs.length > 0 && (
                    <div className="flex items-center gap-1.5 text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-2.5 py-1">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>{uiLang === 'en' ? 'Requires: ' : 'Requer: '}{st.missingReqs.join(' · ')}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5">
                    {recipe.ingredients.map((ing) => {
                      const have = countMap.get(ing.itemId) ?? 0;
                      const ok = have >= ing.qty;
                      return (
                        <div
                          key={ing.itemId}
                          className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-medium ${
                            ok
                              ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                              : 'bg-slate-900 border-slate-700 text-slate-400'
                          }`}
                        >
                          <ItemIcon itemId={ing.itemId} className="w-4 h-4 shrink-0" />
                          <span>{ing.label}</span>
                          <span className="font-mono font-bold">
                            {have}/{ing.qty}
                          </span>
                        </div>
                      );
                    })}
                    {st.cost > 0 && (
                      <div
                        className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-mono font-bold ${
                          st.enoughMoney
                            ? 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                            : 'bg-rose-500/10 border-rose-500/35 text-rose-300'
                        }`}
                      >
                        🪙 ${st.cost.toLocaleString()}
                      </div>
                    )}
                  </div>
                </div>

                {st.alreadyOwnedUnique ? (
                  <div className="w-full py-2 px-3 rounded-xl bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> {uiLang === 'en' ? 'Already Forged & Equipped Automatically' : 'Já Forjada & Equipada Automaticamente'}
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!st.canCraft}
                    onClick={() => {
                      onCraftRecipe(recipe);
                      setFeedback(uiLang === 'en' ? `⚒️ Forged ${recipe.resultName}!` : `⚒️ Forjou ${recipe.resultName}!`);
                    }}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                      st.canCraft
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-slate-950 cursor-pointer shadow'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Hammer className="w-4 h-4" />
                    {st.canCraft ? (uiLang === 'en' ? `Forge ${recipe.resultName}` : `Forjar ${recipe.resultName}`) : uiLang === 'en' ? 'Not enough Materials or Level' : 'Materiais ou Nível Insuficiente'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
