/**
 * Eventos sazonais automáticos por data (ver docs/ROADMAP_LEGENDARIOS_EVENTOS.md §2).
 * Cada evento tem janela anual, presente único (localStorage), NPC anunciador nos
 * Centros Pokémon e — quando o conteúdo existe — região temporária caçável com
 * quest de Pokédex do evento liberando o lendário do altar (capturável).
 */

export interface SeasonalGiftItem {
  itemId: string;
  count: number;
}

export interface SeasonalEventDef {
  id: string;
  name: string;
  shortName: string;
  icon: string;
  windowLabel: string;
  /** Janela fixa (mês/dia). Ignorada se easterBased. */
  startMonth: number;
  startDay: number;
  endMonth: number;
  endDay: number;
  /** Páscoa (computus): janela = Sexta-feira Santa .. Segunda de Páscoa. */
  easterBased?: boolean;
  description: string;
  introLines: string[];
  gift: SeasonalGiftItem[];
  giftLabel: string;
  hubZoneId?: string;
  hubSpawn?: { x: number; y: number };
  huntZoneId?: string;
  huntSpeciesIds: number[];
  dexGoal: number;
  legendary?: { speciesId: number; name: string; level: number; altarNpcId: string };
}

export const SEASONAL_EVENTS: SeasonalEventDef[] = [
  {
    id: 'christmas',
    name: 'Evento de Natal',
    shortName: 'Natal',
    icon: '🎄',
    windowLabel: '1 a 26 de dezembro',
    startMonth: 12,
    startDay: 1,
    endMonth: 12,
    endDay: 26,
    description:
      'A Vila Nevada abre as portas: cace Pokémon de gelo na Floresta Natalina, complete a Pokédex do evento (5 espécies) e desperte o Regice no altar ao norte. O Papai Noel também entrega um presente para quem passar por um Centro Pokémon.',
    introLines: [
      '🎄 Ho ho ho! O Evento de Natal começou!',
      'A Vila Nevada está aberta — pegue seu presente aqui no Centro e viaje até a vila para caçar Pokémon de gelo!',
      'Capture 5 espécies diferentes do evento na Floresta Natalina para despertar o Regice no altar ao norte. Boa caça!',
    ],
    gift: [
      { itemId: 'rarecandy', count: 2 },
      { itemId: 'ultraball', count: 3 },
      { itemId: 'bottlecap', count: 1 },
    ],
    giftLabel: 'Presente de Natal',
    hubZoneId: 'event_christmas_village',
    hubSpawn: { x: 15, y: 17 },
    huntZoneId: 'event_christmas_forest',
    huntSpeciesIds: [225, 361, 362, 478, 215, 220, 221, 473, 124, 574, 575, 576, 613, 614, 10103, 10104],
    dexGoal: 5,
    legendary: { speciesId: 378, name: 'Regice', level: 70, altarNpcId: 'regice_altar' },
  },
  {
    id: 'halloween',
    name: 'Evento de Halloween',
    shortName: 'Halloween',
    icon: '🎃',
    windowLabel: '20 a 31 de outubro',
    startMonth: 10,
    startDay: 20,
    endMonth: 10,
    endDay: 31,
    description:
      'Fantasmadas rondam os Centros Pokémon: pegue seu presente assombrado de Dusk Balls e doces raros. A região temporária de caça chega em breve.',
    introLines: [
      '🎃 Buuuh! O Halloween chegou aos Centros Pokémon!',
      'Pegue seu presente assombrado comigo e fique de olho: a caçada fantasma abre em breve!',
    ],
    gift: [
      { itemId: 'duskball', count: 3 },
      { itemId: 'rarecandy', count: 1 },
    ],
    giftLabel: 'Presente de Halloween',
    huntSpeciesIds: [92, 93, 94, 200, 353, 354, 592, 593, 607, 608, 855, 856],
    dexGoal: 5,
  },
  {
    id: 'easter',
    name: 'Evento de Páscoa',
    shortName: 'Páscoa',
    icon: '🐰',
    windowLabel: 'Sexta-feira Santa à Segunda de Páscoa',
    startMonth: 4,
    startDay: 1,
    endMonth: 4,
    endDay: 15,
    easterBased: true,
    description:
      'O Coelho de Páscoa escondeu presentes nos Centros Pokémon: ovos da sorte, Cherish Balls e doces raros. A ilha de caça abre em breve.',
    introLines: [
      '🐰 A Páscoa chegou! O Coelho deixou presentes nos Centros Pokémon!',
      'Resgate o seu aqui comigo e aguarde: a ilha de caça de Páscoa abre em breve!',
    ],
    gift: [
      { itemId: 'cherishball', count: 1 },
      { itemId: 'luxuryball', count: 1 },
      { itemId: 'rarecandy', count: 1 },
    ],
    giftLabel: 'Presente de Páscoa',
    huntSpeciesIds: [133, 196, 197, 470, 471, 699, 700, 406, 315, 548, 549],
    dexGoal: 5,
  },
  {
    id: 'valentines',
    name: 'Evento de Namorados',
    shortName: 'Namorados',
    icon: '💝',
    windowLabel: '10 a 14 de fevereiro',
    startMonth: 2,
    startDay: 10,
    endMonth: 2,
    endDay: 14,
    description:
      'O ar está cheio de corações nos Centros Pokémon: presentes românticos com Luxury Balls e Cherish Balls para os casais de treinadores.',
    introLines: [
      '💝 O Dia dos Namorados encheu os Centros de corações!',
      'Pegue seu presente romântico aqui comigo — capturas com carinho rendem mais!',
    ],
    gift: [
      { itemId: 'luxuryball', count: 2 },
      { itemId: 'cherishball', count: 1 },
    ],
    giftLabel: 'Presente de Namorados',
    huntSpeciesIds: [35, 36, 39, 40, 183, 184, 572, 573, 670, 671],
    dexGoal: 5,
  },
  {
    id: 'summer',
    name: 'Evento de Verão',
    shortName: 'Verão',
    icon: '☀️',
    windowLabel: '21 de junho a 15 de julho',
    startMonth: 6,
    startDay: 21,
    endMonth: 7,
    endDay: 15,
    description:
      'Sol, praia e Dive Balls nos Centros Pokémon: o presente de verão já está pronto para resgate. A caçada litorânea abre em breve.',
    introLines: [
      '☀️ O Verão chegou aos Centros Pokémon!',
      'Resgate seu presente de verão aqui comigo e prepare a sunga: a caçada de praia abre em breve!',
    ],
    gift: [
      { itemId: 'diveball', count: 3 },
      { itemId: 'rarecandy', count: 1 },
    ],
    giftLabel: 'Presente de Verão',
    huntSpeciesIds: [120, 121, 54, 55, 130, 223, 224, 550, 618, 619],
    dexGoal: 5,
  },
];

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function daysBetween(a: Date, b: Date): number {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / 86400000);
}

/** Domingo de Páscoa pelo computus gregoriano anônimo. */
export function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 1-based
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

export function seasonalEventWindow(def: SeasonalEventDef, year: number): { start: Date; end: Date } {
  if (def.easterBased) {
    const easter = easterSunday(year);
    const start = new Date(easter);
    start.setDate(start.getDate() - 2);
    const end = new Date(easter);
    end.setDate(end.getDate() + 1);
    return { start, end };
  }
  return {
    start: new Date(year, def.startMonth - 1, def.startDay),
    end: new Date(year, def.endMonth - 1, def.endDay),
  };
}

export function isSeasonalEventActive(def: SeasonalEventDef, date: Date = new Date()): boolean {
  const today = startOfDay(date);
  const { start, end } = seasonalEventWindow(def, today.getFullYear());
  return today >= start && today <= end;
}

export function getActiveSeasonalEvent(date: Date = new Date()): SeasonalEventDef | null {
  return SEASONAL_EVENTS.find((ev) => isSeasonalEventActive(ev, date)) || null;
}

/** Dias até o início deste evento (0 se já começou/está ativo). */
export function daysUntilSeasonalEvent(def: SeasonalEventDef, date: Date = new Date()): number {
  const today = startOfDay(date);
  let { start } = seasonalEventWindow(def, today.getFullYear());
  if (daysBetween(today, start) < 0) {
    start = seasonalEventWindow(def, today.getFullYear() + 1).start;
  }
  return Math.max(0, daysBetween(today, start));
}

/** Dias restantes incluindo hoje (0 se inativo). */
export function seasonalEventDaysRemaining(def: SeasonalEventDef, date: Date = new Date()): number {
  if (!isSeasonalEventActive(def, date)) return 0;
  const today = startOfDay(date);
  const { end } = seasonalEventWindow(def, today.getFullYear());
  return daysBetween(today, end) + 1;
}

export function getNextSeasonalEvent(date: Date = new Date()): SeasonalEventDef | null {
  const active = getActiveSeasonalEvent(date);
  if (active) return active;
  let best: SeasonalEventDef | null = null;
  let bestDays = Infinity;
  for (const ev of SEASONAL_EVENTS) {
    const d = daysUntilSeasonalEvent(ev, date);
    if (d < bestDays) {
      bestDays = d;
      best = ev;
    }
  }
  return best;
}

export function getSeasonalEventById(id: string): SeasonalEventDef | undefined {
  return SEASONAL_EVENTS.find((ev) => ev.id === id);
}

/** Progresso da quest: espécies distintas da caça já capturadas. */
export function countEventDexProgress(caughtSpeciesIds: number[], def: SeasonalEventDef): number {
  const caught = new Set(caughtSpeciesIds);
  return def.huntSpeciesIds.filter((id) => caught.has(id)).length;
}

// ---------------------------------------------------------------------------
// Presentes únicos por evento (localStorage próprio, não toca no save cloud)
// ---------------------------------------------------------------------------

const GIFT_STORAGE_KEY = 'pkm_event_gifts_v1';

export function readClaimedEventGifts(): string[] {
  try {
    const raw = localStorage.getItem(GIFT_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Marca o presente como resgatado. Retorna false se já tinha sido resgatado. */
export function claimSeasonalEventGift(eventId: string): boolean {
  try {
    const claimed = readClaimedEventGifts();
    if (claimed.includes(eventId)) return false;
    claimed.push(eventId);
    localStorage.setItem(GIFT_STORAGE_KEY, JSON.stringify(claimed));
    return true;
  } catch {
    return false;
  }
}
