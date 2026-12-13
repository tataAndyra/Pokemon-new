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

export interface SeasonalLegendaryDef {
  speciesId: number;
  name: string;
  level: number;
  altarNpcId: string;
  /** Espécies distintas da caça deste mapa necessárias p/ despertar (default: dexGoal do evento). */
  dexGoal?: number;
  /** Pool da caça deste lendário (default: huntSpeciesIds do evento). */
  huntSpeciesIds?: number[];
  zoneId?: string;
  /** Lendário anterior necessário na Pokédex (cadeia de quests do evento). */
  requiresSpeciesId?: number;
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
  windowLabelEn?: string;
  descriptionEn?: string;
  introLinesEn?: string[];
  gift: SeasonalGiftItem[];
  giftLabel: string;
  hubZoneId?: string;
  hubName?: string;
  hubSpawn?: { x: number; y: number };
  huntZoneId?: string;
  huntSpeciesIds: number[];
  dexGoal: number;
  legendary?: SeasonalLegendaryDef;
  /** Lendários extras do evento (mapas seguintes da região temporária). */
  moreLegendaries?: SeasonalLegendaryDef[];
}

export const SEASONAL_EVENTS: SeasonalEventDef[] = [
  {
    id: 'christmas',
    name: 'Evento de Natal',
    shortName: 'Natal',
    icon: '🎄',
    windowLabel: '1 a 26 de dezembro',
    windowLabelEn: 'December 1–26',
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
    descriptionEn:
      'The Snow Village opens its doors: hunt ice Pokémon in the Christmas Forest, complete the event Pokédex (5 species) and awaken Regice at the altar to the north. Santa also hands out a gift at any Pokémon Center.',
    introLinesEn: [
      '🎄 Ho ho ho! The Christmas Event has begun!',
      'Snow Village is open — grab your gift here at the Center and travel to the village to hunt ice Pokémon!',
      'Catch 5 different species from the event in the Christmas Forest to awaken Regice at the north altar. Happy hunting!',
    ],
    gift: [
      { itemId: 'rarecandy', count: 2 },
      { itemId: 'ultraball', count: 3 },
      { itemId: 'bottlecap', count: 1 },
    ],
    giftLabel: 'Presente de Natal',
    hubZoneId: 'event_christmas_village',
    hubName: 'Vila Nevada',
    hubSpawn: { x: 15, y: 17 },
    huntZoneId: 'event_christmas_forest',
    huntSpeciesIds: [225, 361, 362, 478, 215, 220, 221, 473, 124, 574, 575, 576, 613, 614, 10103, 10104],
    dexGoal: 5,
    legendary: { speciesId: 378, name: 'Regice', level: 70, altarNpcId: 'regice_altar' },
    moreLegendaries: [
      {
        speciesId: 716,
        name: 'Xerneas',
        level: 75,
        altarNpcId: 'xerneas_altar',
        zoneId: 'event_christmas_grove',
        dexGoal: 8,
        requiresSpeciesId: 378,
        huntSpeciesIds: [60, 183, 270, 271, 273, 274, 470, 585, 586, 666, 670, 671, 755, 756, 764],
      },
      {
        speciesId: 144,
        name: 'Articuno',
        level: 75,
        altarNpcId: 'articuno_altar',
        zoneId: 'event_christmas_aurora',
        dexGoal: 8,
        requiresSpeciesId: 716,
        huntSpeciesIds: [87, 131, 164, 200, 225, 337, 338, 363, 364, 430, 478, 518, 527, 528, 561, 615],
      },
    ],
  },
  {
    id: 'halloween',
    name: 'Evento de Halloween',
    shortName: 'Halloween',
    icon: '🎃',
    windowLabel: '20 a 31 de outubro',
    windowLabelEn: 'October 20–31',
    startMonth: 10,
    startDay: 20,
    endMonth: 10,
    endDay: 31,
    description:
      'Fantasmadas rondam os Centros Pokémon: pegue seu presente assombrado de Dusk Balls e doces raros, cace fantasmas na Clareira Sombria e desperte o Darkrai no altar do nordeste.',
    introLines: [
      '🎃 Buuuh! O Halloween chegou aos Centros Pokémon!',
      'Pegue seu presente assombrado comigo e viaje para a Clareira Sombria pela tela de eventos!',
    ],
    descriptionEn:
      'Spooks haunt the Pokémon Centers: grab your haunted gift of Dusk Balls and Rare Candies, hunt ghosts in the Gloomy Clearing and awaken Darkrai at the northeast altar.',
    introLinesEn: [
      '🎃 Boo! Halloween has arrived at the Pokémon Centers!',
      'Grab your haunted gift from me and travel to the Gloomy Clearing through the events screen!',
    ],
    gift: [
      { itemId: 'duskball', count: 3 },
      { itemId: 'rarecandy', count: 1 },
    ],
    giftLabel: 'Presente de Halloween',
    hubZoneId: 'event_halloween_hollow',
    hubName: 'Clareira Sombria',
    hubSpawn: { x: 15, y: 17 },
    huntZoneId: 'event_halloween_hollow',
    huntSpeciesIds: [92, 93, 94, 200, 262, 353, 425, 438, 570, 607, 622, 708, 710],
    dexGoal: 5,
    legendary: { speciesId: 491, name: 'Darkrai', level: 70, altarNpcId: 'darkrai_altar' },
  },
  {
    id: 'easter',
    name: 'Evento de Páscoa',
    shortName: 'Páscoa',
    icon: '🐰',
    windowLabel: 'Sexta-feira Santa à Segunda de Páscoa',
    windowLabelEn: 'Good Friday to Easter Monday',
    startMonth: 4,
    startDay: 1,
    endMonth: 4,
    endDay: 15,
    easterBased: true,
    description:
      'O Coelho de Páscoa escondeu presentes nos Centros Pokémon: ovos da sorte, Cherish Balls e doces raros. Cace no prado da Ilha dos Ovos e desperte o Shaymin no altar das flores.',
    introLines: [
      '🐰 A Páscoa chegou! O Coelho deixou presentes nos Centros Pokémon!',
      'Resgate o seu aqui comigo e viaje para a Ilha dos Ovos pela tela de eventos!',
    ],
    descriptionEn:
      'The Easter Bunny hid gifts in Pokémon Centers: lucky eggs, Cherish Balls and Rare Candies. Hunt across the Egg Island meadow and awaken Shaymin at the flower altar.',
    introLinesEn: [
      '🐰 Easter is here! The Bunny left gifts at the Pokémon Centers!',
      'Claim yours here and travel to Egg Island through the events screen!',
    ],
    gift: [
      { itemId: 'cherishball', count: 1 },
      { itemId: 'luxuryball', count: 1 },
      { itemId: 'rarecandy', count: 1 },
    ],
    giftLabel: 'Presente de Páscoa',
    hubZoneId: 'event_easter_island',
    hubName: 'Ilha dos Ovos',
    hubSpawn: { x: 15, y: 17 },
    huntZoneId: 'event_easter_island',
    huntSpeciesIds: [113, 133, 175, 196, 298, 315, 406, 427, 440, 470, 471, 531, 548, 549, 700],
    dexGoal: 5,
    legendary: { speciesId: 492, name: 'Shaymin', level: 65, altarNpcId: 'shaymin_altar' },
  },
  {
    id: 'valentines',
    name: 'Evento de Namorados',
    shortName: 'Namorados',
    icon: '💝',
    windowLabel: '10 a 14 de fevereiro',
    windowLabelEn: 'February 10–14',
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
    descriptionEn:
      'The air is full of hearts at Pokémon Centers: romantic gifts with Luxury Balls and Cherish Balls for trainer couples.',
    introLinesEn: [
      '💝 Valentine\'s Day filled the Centers with hearts!',
      'Grab your romantic gift from me — catches made with love go smoother!',
    ],
    gift: [
      { itemId: 'luxuryball', count: 2 },
      { itemId: 'cherishball', count: 1 },
    ],
    giftLabel: 'Presente de Namorados',
    hubZoneId: 'event_valentines_garden',
    hubName: 'Jardim dos Corações',
    hubSpawn: { x: 15, y: 17 },
    huntZoneId: 'event_valentines_garden',
    huntSpeciesIds: [35, 36, 39, 40, 183, 370, 572, 574, 577, 669, 670, 671],
    dexGoal: 5,
    legendary: { speciesId: 488, name: 'Cresselia', level: 65, altarNpcId: 'cresselia_altar' },
  },
  {
    id: 'summer',
    name: 'Evento de Verão',
    shortName: 'Verão',
    icon: '☀️',
    windowLabel: '21 de junho a 15 de julho',
    windowLabelEn: 'June 21 – July 15',
    startMonth: 6,
    startDay: 21,
    endMonth: 7,
    endDay: 15,
    description:
      'Sol, praia e Dive Balls nos Centros Pokémon: cace nas dunas e no mar da Praia de Verão e desperte o Kyogre no altar do píer.',
    introLines: [
      '☀️ O Verão chegou aos Centros Pokémon!',
      'Resgate seu presente de verão aqui comigo e viaje para a Praia de Verão pela tela de eventos!',
    ],
    descriptionEn:
      'Sun, beach and Dive Balls at Pokémon Centers: hunt the dunes and the sea of Summer Beach and awaken Kyogre at the pier altar.',
    introLinesEn: [
      '☀️ Summer has arrived at the Pokémon Centers!',
      'Claim your summer gift here and travel to Summer Beach through the events screen!',
    ],
    gift: [
      { itemId: 'diveball', count: 3 },
      { itemId: 'rarecandy', count: 1 },
    ],
    giftLabel: 'Presente de Verão',
    hubZoneId: 'event_summer_beach',
    hubName: 'Praia de Verão',
    hubSpawn: { x: 15, y: 17 },
    huntZoneId: 'event_summer_beach',
    huntSpeciesIds: [54, 55, 120, 121, 130, 222, 223, 224, 278, 279, 366, 367, 368, 619, 618, 771],
    dexGoal: 5,
    legendary: { speciesId: 382, name: 'Kyogre', level: 70, altarNpcId: 'kyogre_altar' },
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
  return countEventSpecies(caughtSpeciesIds, def.huntSpeciesIds);
}

export function countEventSpecies(caughtSpeciesIds: number[], speciesIds: number[]): number {
  const caught = new Set(caughtSpeciesIds);
  return speciesIds.filter((id) => caught.has(id)).length;
}

/** Localiza o lendário de evento pelo NPC do altar (primário ou extra). */
export function findLegendaryByAltar(npcId: string): { ev: SeasonalEventDef; leg: SeasonalLegendaryDef } | undefined {
  for (const ev of SEASONAL_EVENTS) {
    const all = [ev.legendary, ...(ev.moreLegendaries || [])].filter(Boolean) as SeasonalLegendaryDef[];
    const leg = all.find((l) => l.altarNpcId === npcId);
    if (leg) return { ev, leg };
  }
  return undefined;
}

/** Todos os lendários de um evento (primário + extras), na ordem da cadeia. */
export function eventLegendaries(ev: SeasonalEventDef): SeasonalLegendaryDef[] {
  return [ev.legendary, ...(ev.moreLegendaries || [])].filter(Boolean) as SeasonalLegendaryDef[];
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
