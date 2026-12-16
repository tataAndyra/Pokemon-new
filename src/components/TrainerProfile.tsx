import React, { useEffect, useRef, useState } from 'react';
import { TrainerCustomization } from '../types/game';
import { BADGES } from '../data/pokemonData';
import { drawCharacter, styleFromCustomization } from '../utils/worldArt';
import {
  MAX_SKILL_LEVEL,
  expForNextSkillLevel,
  getGoldRushStatus,
  getHuntingRareBonus,
} from '../utils/skills';
import { User, Lock, CheckCircle2, Trophy, X, Pickaxe, Fish, Target, Coins, Sparkles, Zap } from 'lucide-react';
import { useUiLanguage } from '../utils/i18n';

interface Props {
  customization: TrainerCustomization;
  /** ID público do jogador (uid Firebase) — aparece no perfil pra trocar
   *  figurinha/mandar presente por ID. Vazio em modo offline. */
  uid?: string;
  badges: string[];
  championsDefeated: number;
  pokedollars: number;
  gems: number;
  elo: number;
  caughtCount: number;
  trainerLevel: number;
  fishingLevel: number;
  fishingExp: number;
  miningLevel: number;
  miningExp: number;
  huntingLevel: number;
  huntingExp: number;
  lastGoldRushClaim: number;
  onClaimGoldRush: () => void;
  onClose: () => void;
}

interface SkillCardData {
  id: string;
  label: string;
  level: number;
  exp: number;
  icon: React.ReactNode;
  accentBg: string;
  accentBorder: string;
  accentText: string;
  barGradient: string;
  badgeBg: string;
  howToEarn: string;
  perkLabel: string;
}

export const TrainerProfile: React.FC<Props> = ({
  customization,
  uid,
  badges,
  championsDefeated,
  pokedollars,
  gems,
  elo,
  caughtCount,
  trainerLevel,
  fishingLevel,
  fishingExp,
  miningLevel,
  miningExp,
  huntingLevel,
  huntingExp,
  lastGoldRushClaim,
  onClaimGoldRush,
  onClose,
}) => {
  const uiLang = useUiLanguage();
  const avatarCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [idCopied, setIdCopied] = useState(false);
  const copyId = async () => {
    if (!uid) return;
    try {
      await navigator.clipboard.writeText(uid);
      setIdCopied(true);
      window.setTimeout(() => setIdCopied(false), 1500);
    } catch {
      // Sem clipboard (contexto não-seguro): o código fica select-all pra copiar na mão.
    }
  };

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    const canvas = avatarCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(1.45, 1.45);
    drawCharacter(ctx, 2, 2, 'down', 0, false, styleFromCustomization(customization), 'walk');
    ctx.restore();
  }, [customization]);

  const goldRush = getGoldRushStatus(lastGoldRushClaim, nowMs);
  const activeMins = Math.floor(goldRush.activeRemainingMs / 60000);
  const activeSecs = Math.floor((goldRush.activeRemainingMs % 60000) / 1000);
  const cdHours = Math.floor(goldRush.cooldownRemainingMs / (1000 * 60 * 60));
  const cdMins = Math.floor((goldRush.cooldownRemainingMs % (1000 * 60 * 60)) / (1000 * 60));

  const huntingRarePct = Math.round(getHuntingRareBonus(huntingLevel) * 100);
  const fishingRarePct = Math.min(25, Math.floor((fishingLevel - 1) * 0.45));

  const skillCards: SkillCardData[] = [
    {
      id: 'mining',
      label: uiLang === 'en' ? 'Mining' : 'Mineração',
      level: miningLevel,
      exp: miningExp,
      icon: <Pickaxe className="w-5 h-5" />,
      accentBg: 'bg-amber-500/15',
      accentBorder: 'border-amber-500/35',
      accentText: 'text-amber-300',
      barGradient: 'from-amber-500 to-yellow-300',
      badgeBg: 'bg-amber-500/20 border-amber-400/50 text-amber-200',
      howToEarn: uiLang === 'en' ? 'Copper (+38) · Iron (+54) · Sapphire (+74) · Platinum (+98) · Mythril (+130) · Gold (+260) · Diamond (+340)' : 'Cobre (+38) · Ferro (+54) · Safira (+74) · Platina (+98) · Mitril (+130) · Ouro (+260) · Diamante (+340)',
      perkLabel:
        miningLevel >= 15
          ? (uiLang === 'en' ? 'All veins up to Mythril + Gold/Diamond unlocked' : 'Todos os veios até Mitril + Ouro/Diamante desbloqueados')
          : miningLevel >= 10
          ? (uiLang === 'en' ? 'Veins up to Platinum unlocked (Mythril at Lv.15)' : 'Veios até Platina desbloqueados (Mitril no Nv.15)')
          : miningLevel >= 6
          ? (uiLang === 'en' ? 'Veins up to Sapphire unlocked (Platinum at Lv.10)' : 'Veios até Safira desbloqueados (Platina no Nv.10)')
          : miningLevel >= 3
          ? (uiLang === 'en' ? 'Veins up to Iron unlocked (Sapphire at Lv.6)' : 'Veios até Ferro desbloqueados (Safira no Nv.6)')
          : (uiLang === 'en' ? 'Copper vein active (Iron unlocks at Lv.3)' : 'Veio de Cobre ativo (Ferro desbloqueia no Nv.3)'),
    },
    {
      id: 'fishing',
      label: uiLang === 'en' ? 'Fishing' : 'Pesca',
      level: fishingLevel,
      exp: fishingExp,
      icon: <Fish className="w-5 h-5" />,
      accentBg: 'bg-sky-500/15',
      accentBorder: 'border-sky-500/35',
      accentText: 'text-sky-300',
      barGradient: 'from-sky-500 to-cyan-300',
      badgeBg: 'bg-sky-500/20 border-sky-400/50 text-sky-200',
      howToEarn: uiLang === 'en' ? 'Hooking (+12~175) · Defeating (+14~190) · Catching in water (+26~430 EXP)' : 'Fisgar (+12~175) · Derrotar (+14~190) · Capturar na água (+26~430 EXP)',
      perkLabel: uiLang === 'en' ? `+${fishingRarePct}% luck for rare fish · +${Math.floor(fishingLevel / 5)} Lv. when fishing` : `+${fishingRarePct}% sorte em peixes raros · +${Math.floor(fishingLevel / 5)} Nv. ao pescar`,
    },
    {
      id: 'hunting',
      label: uiLang === 'en' ? 'Hunting' : 'Caça (Hunting)',
      level: huntingLevel,
      exp: huntingExp,
      icon: <Target className="w-5 h-5" />,
      accentBg: 'bg-emerald-500/15',
      accentBorder: 'border-emerald-500/35',
      accentText: 'text-emerald-300',
      barGradient: 'from-emerald-500 to-teal-300',
      badgeBg: 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200',
      howToEarn: uiLang === 'en' ? 'Finding Pokémon (+8~155) · Defeating (+10~200) · Catching (+22~400 EXP · +Shiny/Dex)' : 'Achar Pokémon (+8~155) · Derrotar (+10~200) · Capturar (+22~400 EXP · +Shiny/Dex)',
      perkLabel: uiLang === 'en' ? `+${huntingRarePct}% chance of Rare Pokémon & Hordes` : `+${huntingRarePct}% chance de Pokémon Raros & Hordas`,
    },
  ];

  return (
    <div className="fixed inset-0 bg-slate-950/85 z-40 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <User className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="font-display font-bold text-lg text-white">{uiLang === 'en' ? 'Trainer Card & Skills' : 'Cartão de Treinador & Habilidades'}</h2>
              <p className="text-xs text-slate-400">{uiLang === 'en' ? 'Progress, Leagues, Professions with EXP & Gold Rush (6h)' : 'Progresso, Ligas, Profissões com EXP & Gold Rush (6h)'}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 flex items-center gap-5 flex-wrap">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700 flex items-center justify-center shrink-0 shadow-inner">
              <canvas ref={avatarCanvasRef} width={72} height={72} className="w-[70px] h-[70px]" />
            </div>
            <div className="flex-1 min-w-[200px]">
              <div className="flex items-center gap-3 flex-wrap">
                <h3 className="font-display font-black text-2xl text-white">{customization.name}</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 font-mono text-xs">
                  Lv. {trainerLevel}{uiLang === 'en' ? ' Account' : ' Conta'}
                </span>
              </div>
              {/* ID do jogador: serve pra achar a pessoa no presente e trocar
                  figurinha — o perfil é onde cada um copia o próprio ID. */}
              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">ID</span>
                {uid ? (
                  <>
                    <code className="text-[11px] font-mono text-slate-300 bg-slate-900 border border-slate-700 px-1.5 py-0.5 rounded select-all max-w-[240px] truncate">
                      {uid}
                    </code>
                    <button
                      type="button"
                      onClick={() => void copyId()}
                      className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-bold text-slate-200 cursor-pointer transition"
                      title={uiLang === 'en' ? 'Copy ID' : 'Copiar ID'}
                    >
                      {idCopied ? (uiLang === 'en' ? '✓ Copied' : '✓ Copiado') : (uiLang === 'en' ? '📋 Copy' : '📋 Copiar')}
                    </button>
                    <span className="text-[10px] text-slate-500">{uiLang === 'en' ? 'others use your nickname or ID to find you' : 'outros usam seu nick ou ID pra te achar'}</span>
                  </>
                ) : (
                  <span className="text-[10px] text-slate-500">{uiLang === 'en' ? 'offline — no account connected' : 'offline — sem conta conectada'}</span>
                )}
              </div>
              <div className="text-xs text-amber-400 font-semibold mt-0.5 flex items-center gap-2 flex-wrap">
                <span>
                  {championsDefeated >= 7
                    ? (uiLang === 'en' ? 'Grand Master of the 7 Leagues' : 'Grande Mestre das 7 Ligas')
                    : badges.length >= BADGES.length
                    ? (uiLang === 'en' ? 'World Champion Gen 1–7' : 'Campeão Mundial Gen 1–7')
                    : (uiLang === 'en' ? `Regional Challenger · ${badges.length}/${BADGES.length} Badges` : `Desafiante Regional · ${badges.length}/${BADGES.length} Insígnias`)}
                </span>
                {championsDefeated > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px]">
                    <Trophy className="w-3 h-3" /> {championsDefeated}{uiLang === 'en' ? '/7 Elite Four Champions' : '/7 Campeões Elite Four'}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-4 mt-2.5 text-xs font-mono text-slate-300 tabular-nums">
                <span>🪙 ${pokedollars.toLocaleString()}</span>
                <span>💎 {gems} {uiLang === 'en' ? 'Gems' : 'Gemas'}</span>
                <span>⚔️ {elo} ELO</span>
                <span>📖 {caughtCount} {uiLang === 'en' ? 'Species' : 'Espécies'}</span>
              </div>
            </div>
          </div>

          {/* Profession Skills with Level + EXP Progress Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {skillCards.map((skill) => {
              const isMax = skill.level >= MAX_SKILL_LEVEL;
              const reqExp = expForNextSkillLevel(skill.level);
              const safeExp = isMax ? 0 : Math.min(Math.max(0, skill.exp), Math.max(1, reqExp));
              const pct = isMax ? 100 : Math.max(0, Math.min(100, (safeExp / Math.max(1, reqExp)) * 100));

              return (
                <div
                  key={skill.id}
                  className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`p-2.5 rounded-xl border shrink-0 ${skill.accentBg} ${skill.accentBorder} ${skill.accentText}`}>
                        {skill.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                          {uiLang === 'en' ? 'Profession' : 'Profissão'}
                        </div>
                        <div className="font-display font-bold text-base text-white truncate">
                          {skill.label}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-lg border font-mono font-bold text-xs shrink-0 tabular-nums ${skill.badgeBg}`}
                    >
                      {uiLang === 'en' ? 'Lv. ' : 'Nv. '}{skill.level}
                    </span>
                  </div>

                  {/* EXP Progress Bar */}
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                      <span className="text-slate-400">EXP</span>
                      <span className={skill.accentText}>
                        {isMax
                          ? uiLang === 'en' ? 'MAX (Lv. 100)' : 'MÁX (Nv. 100)'
                          : `${safeExp.toLocaleString()} / ${reqExp.toLocaleString()} (${Math.floor(pct)}%)`}
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-800/90 rounded-full overflow-hidden border border-slate-700/60">
                      <div
                        className={`h-full bg-gradient-to-r ${skill.barGradient} transition-all duration-300 rounded-full`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className={`text-[11px] font-medium leading-snug ${skill.accentText}`}>
                    {skill.perkLabel}
                  </div>
                  <div className="text-[10px] text-slate-400 leading-snug border-t border-slate-800/80 pt-2">
                    {skill.howToEarn}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Gold Rush 6h Section */}
          <div
            className={`rounded-2xl p-5 flex items-center justify-between flex-wrap gap-4 border transition-all ${
              goldRush.active
                ? 'bg-gradient-to-r from-amber-500/20 via-slate-950 to-cyan-500/20 border-amber-400/70 shadow-lg shadow-amber-500/15'
                : 'bg-gradient-to-r from-amber-950/40 via-slate-950 to-amber-950/40 border-amber-500/40'
            }`}
          >
            <div className="flex items-center gap-4">
              <div
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center shadow-lg ${
                  goldRush.active
                    ? 'bg-amber-400/25 border-amber-300 text-amber-200 animate-pulse'
                    : 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                }`}
              >
                {goldRush.active ? <Zap className="w-6 h-6" /> : <Coins className="w-6 h-6" />}
              </div>
              <div>
                <h4 className="font-display font-bold text-white text-base flex items-center gap-2 flex-wrap">
                  <span>{uiLang === 'en' ? 'Gold Rush (Every 6h)' : 'Gold Rush (A cada 6h)'}</span>
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  {goldRush.active && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-400/25 border border-amber-300/60 text-amber-200 text-[11px] font-mono">
                      {uiLang === 'en' ? 'ACTIVE · 1/100 Gold or Diamond!' : 'ATIVO · 1/100 Ouro ou Diamante!'}
                    </span>
                  )}
                </h4>
                <p className="text-xs text-slate-300 mt-0.5">
                  {uiLang === 'en' ? 'Activates an increased chance for 20 min of ' : 'Ativa por 20 min a chance aumentada de '}<strong className="text-amber-300">{uiLang === 'en' ? '1 in 100 (1%)' : '1 em 100 (1%)'}</strong>{uiLang === 'en' ? ' to' : ' para'}
                  {uiLang === 'en' ? 'find ' : 'encontrar '}<strong className="text-yellow-300">{uiLang === 'en' ? 'Golden Stone' : 'Pedra Dourada'}</strong>{uiLang === 'en' ? ' or' : ' ou'}{' '}
                  <strong className="text-cyan-300">{uiLang === 'en' ? 'Diamond Stone' : 'Pedra de Diamante'}</strong>{uiLang === 'en' ? ' (normal: 1/500), +$3,500, +35 Gems and 1× Star Piece!' : ' (normal: 1/500), +$3.500, +35 Gemas e 1× Star Piece!'}
                </p>
              </div>
            </div>
            <div>
              {goldRush.active ? (
                <div className="px-4 py-2.5 rounded-xl bg-amber-500/20 border border-amber-400/60 text-amber-200 text-xs font-mono font-bold tabular-nums">
                  {uiLang === 'en' ? '⚡ Active: ' : '⚡ Ativo: '}{String(activeMins).padStart(2, '0')}m {String(activeSecs).padStart(2, '0')}s
                </div>
              ) : goldRush.canClaim ? (
                <button
                  onClick={onClaimGoldRush}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-display font-bold text-sm shadow-lg shadow-amber-500/25 cursor-pointer transition-all"
                >
                  {uiLang === 'en' ? 'Activate Gold Rush! 🪙' : 'Ativar Gold Rush! 🪙'}
                </button>
              ) : (
                <div className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 text-xs font-mono tabular-nums">
                  {uiLang === 'en' ? 'Next Gold Rush in ' : 'Próximo Gold Rush em '}{cdHours}h {String(cdMins).padStart(2, '0')}m
                </div>
              )}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              {uiLang === 'en' ? 'Badge Case (' : 'Estojo de Insígnias ('}{badges.length}/{BADGES.length})
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {BADGES.map((b) => {
                const earned = badges.includes(b.id);
                return (
                  <div
                    key={b.id}
                    className={`p-4 rounded-xl border flex flex-col gap-2 ${
                      earned ? 'bg-emerald-500/10 border-emerald-500/50' : 'bg-slate-950/60 border-slate-800 opacity-65'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-2xl">{b.icon}</span>
                      {earned ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Lock className="w-4 h-4 text-slate-500" />
                      )}
                    </div>
                    <div>
                      <div className="font-display font-bold text-sm text-white">{b.name}</div>
                      <div className="text-[11px] text-amber-300">{b.leader} · {b.region.toUpperCase()}</div>
                      <p className="text-[11px] text-slate-400 mt-1">{b.unlocks}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
