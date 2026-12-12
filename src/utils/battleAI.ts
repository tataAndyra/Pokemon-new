/**
 * Cérebro de IA de batalha compartilhado (PvP server + PvE client).
 *
 * Pontua cada golpe com o cálculo REAL de dano (fixedRoll) em % do HP do
 * alvo, acrescido de heurísticas de contexto: KO garantido, prioridade de
 * vingança, setup quando seguro, cura quando sobrevive ao golpe, status
 * (burn/toxic/paralyze/sleep) conforme o perfil do alvo, hazards/telas
 * cedo, remoção de hazards, Leech Seed, Taunt, Haze, Protect de scout...
 *
 * Uso:
 *   const scores = scoreAiMoves(attackerView, defenderView, ctx);
 *   const best = scores[0]; // { move, score, expectedDamagePct, ko }
 */
import type { Move, StatBlock, StatusCondition, ElementType } from '../types/game.ts';
import { calculateShowdownDamage, hasHeldItem, type BattleTerrainKind, type BattleWeatherKind, type CalcStages } from './battleCalc.ts';
import { getTwoTurnMoveConfig } from '../data/moves.ts';

export interface AiCombatantView {
  name: string;
  level: number;
  types: [ElementType, ElementType?];
  /** stats.hp = HP atual; maxHp = HP máximo */
  stats: StatBlock & { maxHp: number };
  stages: CalcStages;
  status: StatusCondition;
  ability: string;
  heldItem?: string;
  moves: Move[];
  effectiveSpe: number;
  grounded?: boolean;
  balloonPopped?: boolean;
  /** turnos em campo (Fake Out só no 1º) */
  turnsOnField?: number;
  flashFireBoosted?: boolean;
  battleBondActive?: boolean;
  substituteHp?: number;
}

export interface AiScreens {
  reflect: boolean;
  lightScreen: boolean;
  auroraVeil: boolean;
}

export interface AiHazards {
  stealthRock: boolean;
  spikes: number;
  toxicSpikes: number;
  stickyWeb: boolean;
}

export interface AiBattleContext {
  weather?: BattleWeatherKind;
  terrain?: BattleTerrainKind;
  /** telas do lado do defensor (reduzem o dano estimado) */
  defenderScreens?: AiScreens;
  /** telas do lado do atacante */
  attackerScreens?: AiScreens;
  /** hazards plantados no lado do defensor */
  defenderSideHazards?: AiHazards;
  /** hazards plantados no lado do atacante (valor de remoção) */
  ownSideHazards?: AiHazards;
  turn?: number;
  attackerTeamAlive?: number;
  defenderTeamAlive?: number;
  /** defensor está carregando golpe de 2 turnos (Protect scout) */
  defenderCharging?: boolean;
  /** sequência de Protects do atacante (diminishing) */
  protectStreak?: number;
  /** último golpe do defensor (Encore/Haze/Taunt context) */
  defenderLastMoveId?: string;
}

export interface AiMoveScore {
  move: Move;
  score: number;
  /** dano esperado em % do HP máximo do defensor (golpes de dano) */
  expectedDamagePct: number;
  /** derruba o defensor no roll mínimo (85) */
  ko: boolean;
}

const SETUP_EFFECTS = new Set([
  'buff_atk', 'buff_def', 'buff_spe', 'buff_dd', 'buff_cm', 'buff_qd',
  'buff_geomancy', 'buff_smash', 'buff_bulk', 'buff_nasty',
]);

const SETUP_RELEVANT_STAGES: Record<string, (keyof CalcStages)[]> = {
  buff_atk: ['atk'],
  buff_def: ['def'],
  buff_spe: ['spe'],
  buff_dd: ['atk', 'spe'],
  buff_cm: ['spa', 'spd'],
  buff_qd: ['spa', 'spd', 'spe'],
  buff_geomancy: ['spa', 'spd', 'spe'],
  buff_smash: ['atk', 'spa', 'spe'],
  buff_bulk: ['atk', 'def'],
  buff_nasty: ['spa'],
};

function aiGrounded(v: AiCombatantView): boolean {
  if (typeof v.grounded === 'boolean') return v.grounded;
  if (v.types.includes('Flying')) return false;
  if (/levitate/i.test(v.ability)) return false;
  if (hasHeldItem(v.heldItem, 'airballoon') && !v.balloonPopped) return false;
  return true;
}

function moveKey(m: Move): string {
  return (m.id || m.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function accuracyFactor(m: Move, atk: AiCombatantView, def: AiCombatantView, weather?: BattleWeatherKind): number {
  if (/no guard/i.test(atk.ability) || /no guard/i.test(def.ability)) return 1;
  let acc = typeof m.accuracy === 'number' && m.accuracy > 0 ? m.accuracy : 100;
  const key = moveKey(m);
  if (!m.isZMove && weather === 'rain' && (key === 'thunder' || key === 'hurricane')) acc = 100;
  else if (!m.isZMove && weather === 'sun' && (key === 'thunder' || key === 'hurricane')) acc = 50;
  return acc / 100;
}

function calcInput(atk: AiCombatantView, def: AiCombatantView, move: Move, ctx: AiBattleContext, fixedRoll: number) {
  return calculateShowdownDamage({
    attacker: {
      name: atk.name, level: atk.level, types: atk.types, stats: atk.stats, stages: atk.stages,
      status: atk.status, ability: atk.ability, heldItem: atk.heldItem,
      flashFireBoosted: atk.flashFireBoosted, battleBondActive: atk.battleBondActive,
      effectiveSpe: atk.effectiveSpe,
    },
    defender: {
      name: def.name, level: def.level, types: def.types, stats: def.stats, stages: def.stages,
      status: def.status, ability: def.ability, heldItem: def.heldItem,
      effectiveSpe: def.effectiveSpe,
    },
    move,
    weather: ctx.weather ?? 'none',
    terrain: ctx.terrain ?? 'none',
    attackerGrounded: aiGrounded(atk),
    defenderGrounded: aiGrounded(def),
    isZMove: Boolean(move.isZMove),
    fixedRoll,
    forceCrit: false,
    rng: () => 0.5,
  });
}

/** Dano esperado de `move` (atacante -> defensor) em % do HP máximo do defensor. */
export function estimateAiDamagePct(
  atk: AiCombatantView,
  def: AiCombatantView,
  move: Move,
  ctx: AiBattleContext = {},
  fixedRoll = 90,
): { pct: number; ko: boolean; eff: number } {
  if (move.category === 'status' || move.power <= 0) return { pct: 0, ko: false, eff: 1 };
  const calcMove =
    move.id === 'trumpcard' ? { ...move, power: Math.max(40, (move.maxPp - move.pp + 1) * 40) } : move;
  const calc = calcInput(atk, def, calcMove, ctx, fixedRoll);
  let damage = calc.damage;
  // Dano fixo (Final Gambit/Nature's Madness/Endeavor/Seismic Toss/Sonic Boom...)
  const FIXED_AI = new Set(['finalgambit', 'naturesmadness', 'superfang', 'endeavor', 'seismictoss', 'nightshade', 'sonicboom', 'dragonrage']);
  if (FIXED_AI.has(move.id)) {
    let fixed = 0;
    if (move.id === 'finalgambit') fixed = Math.floor(atk.stats.hp * calc.eff);
    else if (move.id === 'naturesmadness' || move.id === 'superfang') fixed = Math.floor(def.stats.hp * 0.5);
    else if (move.id === 'endeavor') fixed = Math.max(0, atk.stats.hp - def.stats.hp);
    else if (move.id === 'seismictoss' || move.id === 'nightshade') fixed = atk.level;
    else if (move.id === 'sonicboom') fixed = 20;
    else if (move.id === 'dragonrage') fixed = 40;
    damage = calc.eff > 0 ? fixed : 0;
    const pct = Math.min(200, (damage / Math.max(1, def.stats.maxHp)) * 100);
    return { pct, ko: damage >= def.stats.hp && damage > 0, eff: calc.eff };
  }
  // Telas cortam pela metade (como nas engines)
  if (!calc.crit && !move.isZMove && damage > 0) {
    const scr = ctx.defenderScreens;
    if (scr?.auroraVeil) damage = Math.max(1, Math.floor(damage / 2));
    else if (move.category === 'physical' && scr?.reflect) damage = Math.max(1, Math.floor(damage / 2));
    else if (move.category === 'special' && scr?.lightScreen) damage = Math.max(1, Math.floor(damage / 2));
  }
  // Multi-hit esperado (o calc é por golpe)
  const mh = move.multiHit;
  if (mh && damage > 0) {
    const hits = /skill link/i.test(atk.ability)
      ? mh.max
      : moveKey(move) === 'watershuriken' && atk.battleBondActive
        ? 3
        : (mh.min + mh.max) / 2;
    damage = Math.floor(damage * hits);
  }
  const pct = Math.min(200, (damage / Math.max(1, def.stats.maxHp)) * 100);
  return { pct, ko: damage >= def.stats.hp, eff: calc.eff };
}

/** Maior dano % esperado que o defensor causa no atacante (contexto de ameaça). */
function incomingDamagePct(def: AiCombatantView, atk: AiCombatantView, ctx: AiBattleContext): number {
  let best = 0;
  const flipCtx: AiBattleContext = {
    ...ctx,
    defenderScreens: ctx.attackerScreens,
    attackerScreens: ctx.defenderScreens,
  };
  for (const m of def.moves) {
    if (m.pp <= 0 || m.category === 'status' || m.power <= 0) continue;
    const { pct } = estimateAiDamagePct(def, atk, m, flipCtx, 90);
    const weighted = pct * accuracyFactor(m, def, atk, ctx.weather);
    if (weighted > best) best = weighted;
  }
  return best;
}

function statusImmune(effect: string, def: AiCombatantView): boolean {
  const ab = def.ability.toLowerCase();
  if (/magic bounce/i.test(ab)) return true;
  switch (effect) {
    case 'burn': return def.types.includes('Fire') || /water veil|water bubble|thermal exchange/i.test(ab);
    case 'paralyze': return def.types.includes('Electric') || /limber/i.test(ab);
    case 'poison':
    case 'toxic': return def.types.includes('Poison') || def.types.includes('Steel') || /immunity|pastel veil/i.test(ab);
    case 'sleep': return /insomnia|vital spirit/i.test(ab);
    case 'confusion': return /own tempo/i.test(ab);
    default: return false;
  }
}

const STATUS_INFLICT = new Set(['burn', 'paralyze', 'poison', 'toxic', 'freeze', 'sleep', 'confusion']);

/** Pontua todos os golpes do atacante (PP > 0), melhor primeiro. */
export function scoreAiMoves(atk: AiCombatantView, def: AiCombatantView, ctx: AiBattleContext = {}): AiMoveScore[] {
  const hpRatio = atk.stats.hp / Math.max(1, atk.stats.maxHp);
  const defHpRatio = def.stats.hp / Math.max(1, def.stats.maxHp);
  const weather = ctx.weather ?? 'none';
  const incoming = incomingDamagePct(def, atk, ctx);
  const attackerFaster = atk.effectiveSpe > def.effectiveSpe;
  const hasHerb = hasHeldItem(atk.heldItem, 'powerherb');
  const defIsPhysical = def.stats.atk >= def.stats.spa;
  const defIsSetupHeavy = def.moves.some((m) => m.effect && SETUP_EFFECTS.has(m.effect));
  const defStatusMoves = def.moves.filter((m) => m.category === 'status').length;
  const results: AiMoveScore[] = [];

  for (const move of atk.moves) {
    if (move.pp <= 0 && !move.isZMove) continue;
    const key = moveKey(move);
    const eff = move.effect || '';
    if (key === 'fakeout' && (atk.turnsOnField ?? 0) > 0) continue;

    // ---------- Golpes de dano ----------
    if (move.category !== 'status' && move.power > 0) {
      const accF = accuracyFactor(move, atk, def, weather);
      const est = estimateAiDamagePct(atk, def, move, ctx, 90);
      const estMin = estimateAiDamagePct(atk, def, move, ctx, 85);
      const ko = estMin.pct * accuracyFactor(move, atk, def, weather) >= (def.stats.hp / Math.max(1, def.stats.maxHp)) * 100 && estMin.pct > 0;
      let score = est.pct * accF;

      // Golpe de 2 turnos: penaliza se pode morrer/desviar antes de executar
      const twoTurn = getTwoTurnMoveConfig(move);
      if (twoTurn && !move.isZMove) {
        const instant = hasHerb || (twoTurn.sunInstant && weather === 'sun') || (twoTurn.rainInstant && weather === 'rain');
        if (!instant) score *= attackerFaster ? 0.65 : 0.35;
      }
      // Recarga (Hyper Beam etc.): só vale a pena se derrubar
      if (move.recharge && !move.isZMove && !ko) score *= 0.75;

      // KO: vale muito — e prioridade que derruba antes do oponente vale mais
      // (capa no HP atual: overkill não deve valer mais que outro KO)
      if (ko) {
        score = 130 + Math.min(est.pct, defHpRatio * 100);
        if ((move.priority || 0) > 0 && !attackerFaster) score += 40;
      } else if ((move.priority || 0) > 0 && !attackerFaster && est.pct >= 25) {
        score += 18;
      }
      // Pivot: mantém tempo (vale mais com banco vivo e sob pressão)
      if (eff === 'pivot' && (ctx.attackerTeamAlive ?? 2) > 1) score += incoming > 55 ? 16 : 8;
      // Drenagem cura o atacante
      if (eff === 'drain' && hpRatio < 0.85) score *= 1.18;
      // Knock Off tira o item do alvo
      const defItem = def.heldItem;
      if (eff === 'knock_off' && defItem && !/megastone|zcrystal|orb/i.test(defItem) && est.pct > 0) score += 12;
      // Recoil dói mais quando está mal
      if (eff === 'recoil' && hpRatio < 0.4) score *= 0.7;
      // Explosão/Last Resort suicida: só compensa mal e sem dano melhor
      if ((key === 'explosion' || key === 'selfdestruct' || key === 'mistyexplosion') && hpRatio < 0.35 && est.pct < 45) score += 25;
      // Suicidas (Final Gambit/Explosion) que não derrubam custam um Pokémon inteiro
      const isSelfKo = key === 'explosion' || key === 'selfdestruct' || key === 'mistyexplosion' || key === 'finalgambit';
      if (isSelfKo && !ko) score *= (ctx.attackerTeamAlive ?? 2) > 1 ? 0.35 : 0.8;
      results.push({ move, score, expectedDamagePct: est.pct * accF, ko });
      continue;
    }

    // ---------- Golpes de status ----------
    let score = 6;
    const accF = accuracyFactor(move, atk, def, weather);

    if (eff === 'heal') {
      const healPct = 50;
      if (hpRatio >= 0.95) score = 2;
      else if (!attackerFaster && incoming >= hpRatio * 100) score = 6; // morre antes de curar
      else {
        score = healPct - incoming * 0.45 + (hpRatio < 0.4 ? 30 : 0);
        if (key === 'synthesis' || key === 'morning sun' || key === 'moonlight') score += weather === 'sun' ? 12 : weather === 'rain' || weather === 'sand' ? -15 : 0;
      }
    } else if (eff && SETUP_EFFECTS.has(eff)) {
      const relevant = SETUP_RELEVANT_STAGES[eff] ?? [];
      const maxed = relevant.length > 0 && relevant.every((s) => atk.stages[s] >= 2);
      if (maxed) score = 3;
      else if (key === 'geomancy' && !hasHerb && !attackerFaster && incoming >= hpRatio * 100) score = 5; // morre carregando
      else {
        score = 32;
        if (hpRatio > 0.72) score += 18;
        if (incoming < 30) score += 16;
        if (incoming > 55) score -= 22;
        if (relevant.some((s) => atk.stages[s] >= 1)) score -= 8;
        if (eff === 'buff_smash' && hpRatio < 0.5) score -= 20;
        // Morre antes do setup render: não seta atrás se mais lento e o golpe mata
        if (!attackerFaster && incoming >= hpRatio * 100) score -= 26;
        // Phazing (Roar/Whirlwind/Dragon Tail...) apaga o setup
        const defHasPhaze = def.moves.some((m) => ['roar', 'whirlwind', 'dragontail', 'circlethrow'].includes(moveKey(m)));
        if (defHasPhaze) score -= 14;
        // Lead de Focus Sash cheio pode setar na cara do golpe
        if (hasHeldItem(atk.heldItem, 'focussash') && hpRatio >= 0.99) score += 14;
        // Sweep: poucos oponentes vivos = janela de varredura
        if ((ctx.defenderTeamAlive ?? 3) <= 2 && relevant.includes('spe')) score += 10;
      }
    } else if (eff && STATUS_INFLICT.has(eff)) {
      if ((def.substituteHp ?? 0) > 0) {
        score = 4; // status não atravessa o Substitute
      } else if (def.status !== 'none' || def.stats.hp <= 0) {
        score = eff === 'toxic' && def.status === 'poison' ? 18 : 3;
      } else if (statusImmune(eff, def)) {
        score = 1;
      } else {
        if (eff === 'burn') score = 42 + (defIsPhysical ? 16 : 0);
        else if (eff === 'paralyze') score = 34 + (def.effectiveSpe > atk.effectiveSpe ? 18 : 0);
        else if (eff === 'toxic') score = 40 + (def.stats.maxHp > 300 ? 10 : 0);
        else if (eff === 'poison') score = 30;
        else if (eff === 'sleep') score = 55;
        else if (eff === 'freeze') score = 40;
        else if (eff === 'confusion') score = 28;
        score *= accF;
        if (defHpRatio < 0.25) score *= 0.5; // alvo quase caindo: dano direto vale mais
      }
    } else if (eff === 'stealth_rock' || eff === 'spikes' || eff === 'toxic_spikes' || eff === 'sticky_web') {
      const hz = ctx.defenderSideHazards;
      const alreadyMax =
        (eff === 'stealth_rock' && hz?.stealthRock) ||
        (eff === 'spikes' && (hz?.spikes ?? 0) >= 3) ||
        (eff === 'toxic_spikes' && (hz?.toxicSpikes ?? 0) >= 2) ||
        (eff === 'sticky_web' && hz?.stickyWeb);
      if (alreadyMax) score = 2;
      else if (hpRatio < 0.4 || incoming > 60) score = 8;
      else {
        score = 46;
        if ((ctx.turn ?? 1) <= 3) score += 10;
        if (eff === 'spikes') score += (2 - (hz?.spikes ?? 0)) * 6;
        if ((ctx.defenderTeamAlive ?? 3) >= 3) score += 8;
      }
    } else if (eff === 'reflect' || eff === 'light_screen') {
      const scr = ctx.attackerScreens;
      const already = eff === 'reflect' ? scr?.reflect : scr?.lightScreen;
      score = already ? 3 : 40 + ((eff === 'reflect') === defIsPhysical ? 10 : 0);
    } else if ((eff as string) === 'aurora_veil' || key === 'auroraveil') {
      score = ctx.attackerScreens?.auroraVeil ? 3 : 34;
    } else if (eff === 'weather_sun' || eff === 'weather_rain' || eff === 'weather_sand') {
      const want = eff === 'weather_sun' ? 'sun' : eff === 'weather_rain' ? 'rain' : 'sand';
      if (weather === want) score = 3;
      else {
        const typeKey: Record<string, ElementType> = { sun: 'Fire', rain: 'Water', sand: 'Rock' };
        const benefits = atk.moves.some((m) => m.category !== 'status' && m.type === typeKey[want]);
        score = benefits ? 38 : 10;
      }
    } else if (eff === 'electric_terrain' || eff === 'psychic_terrain' || eff === 'grassy_terrain' || eff === 'misty_terrain') {
      const want = (eff.split('_')[0]) as BattleTerrainKind;
      if ((ctx.terrain ?? 'none') === want) score = 3;
      else {
        const typeKey: Record<string, ElementType> = { electric: 'Electric', psychic: 'Psychic', grassy: 'Grass', misty: 'Fairy' };
        const benefits = atk.moves.some((m) => m.category !== 'status' && m.type === typeKey[want]);
        score = benefits ? 36 : 10;
      }
    } else if (eff === 'leech_seed') {
      score = def.types.includes('Grass') ? 2 : hpRatio > 0.5 ? 46 : 14;
    } else if (eff === 'defog' || key === 'defog') {
      const own = ctx.ownSideHazards;
      const ownUp = Boolean(own?.stealthRock || (own?.spikes ?? 0) > 0 || (own?.toxicSpikes ?? 0) > 0 || own?.stickyWeb);
      score = ownUp ? 62 : ctx.attackerScreens?.reflect || ctx.attackerScreens?.lightScreen ? 8 : 14;
    } else if (eff === 'protect' || eff === 'king_shield' || key === 'protect' || key === 'banefulbunker' || key === 'spikyshield' || key === 'obstruct') {
      const streak = ctx.protectStreak ?? 0;
      if (ctx.defenderCharging) score = 42 - streak * 18;
      else if (incoming >= hpRatio * 100 && hpRatio > 0.15) score = 30 - streak * 18;
      else score = Math.max(2, 12 - streak * 8);
    } else if (key === 'taunt') {
      score = (defIsSetupHeavy || defStatusMoves >= 2) && accF > 0.9 ? 38 : 8;
    } else if (key === 'haze') {
      const pos = Object.values(atk.stages).filter((v) => v > 0).reduce((a, b) => a + b, 0);
      const defPos = Object.values(def.stages).filter((v) => v > 0).reduce((a, b) => a + b, 0);
      score = pos >= 3 || defPos >= 3 ? 52 : 4;
    } else if (key === 'substitute') {
      score = hpRatio > 0.55 && incoming > 15 && incoming < 55 ? 30 : 6;
    } else if (key === 'encore') {
      score = defIsSetupHeavy ? 34 : 8;
    } else if (key === 'trick' || key === 'switcheroo') {
      score = hasHeldItem(atk.heldItem, 'choiceband', 'choicespecs', 'choicescarf') && !def.heldItem ? 36 : 10;
    } else if (eff === 'pain_split') {
      score = atk.stats.hp < def.stats.hp ? 48 : 6;
    } else if (eff === 'perish_song') {
      score = (ctx.attackerTeamAlive ?? 2) > (ctx.defenderTeamAlive ?? 2) ? 34 : 14;
    } else if (eff === 'memento') {
      score = hpRatio < 0.35 ? 34 : 8;
    } else if (eff === 'healing_wish') {
      score = hpRatio < 0.35 && (ctx.attackerTeamAlive ?? 2) > 1 ? 44 : 6;
    } else if (eff === 'destiny_bond') {
      score = incoming >= hpRatio * 100 && !attackerFaster ? 38 : 10;
    } else if (key === 'tailwind') {
      score = atk.effectiveSpe < def.effectiveSpe ? 30 : 12;
    } else if (key === 'safeguard' || key === 'mist') {
      score = defStatusMoves >= 2 ? 16 : 4;
    } else if (eff === 'rapid_spin') {
      score = 8; // golpe de dano tratado acima (fallback)
    }
    results.push({ move, score: Math.max(0, score), expectedDamagePct: 0, ko: false });
  }

  results.sort((a, b) => b.score - a.score);
  return results;
}

/** Atalho: melhor golpe segundo o cérebro (respeitando PP>0). */
export function pickAiBestMove(atk: AiCombatantView, def: AiCombatantView, ctx: AiBattleContext = {}): Move {
  const ranked = scoreAiMoves(atk, def, ctx);
  return ranked[0]?.move ?? atk.moves.find((m) => m.pp > 0) ?? atk.moves[0];
}
