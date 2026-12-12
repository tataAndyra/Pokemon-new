import type { SpriteMode } from '../types/game';

const ART_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork';
const SHOWDOWN_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown';

export const MEGA_FORM_ID_BY_SPECIES: Record<number, number> = {
  3: 10033,   // Mega Venusaur
  6: 10035,   // Mega Charizard Y (X is 10034)
  9: 10036,   // Mega Blastoise
  15: 10090,  // Mega Beedrill
  18: 10073,  // Mega Pidgeot
  65: 10037,  // Mega Alakazam
  80: 10071,  // Mega Slowbro
  94: 10038,  // Mega Gengar
  115: 10039, // Mega Kangaskhan
  127: 10040, // Mega Pinsir
  130: 10041, // Mega Gyarados
  142: 10042, // Mega Aerodactyl
  150: 10044, // Mega Mewtwo Y (X is 10043)
  181: 10045, // Mega Ampharos
  208: 10072, // Mega Steelix
  212: 10046, // Mega Scizor
  214: 10047, // Mega Heracross
  229: 10048, // Mega Houndoom
  248: 10049, // Mega Tyranitar
  254: 10065, // Mega Sceptile
  257: 10050, // Mega Blaziken
  260: 10064, // Mega Swampert
  282: 10051, // Mega Gardevoir
  302: 10066, // Mega Sableye
  303: 10052, // Mega Mawile
  306: 10053, // Mega Aggron
  308: 10054, // Mega Medicham
  310: 10055, // Mega Manectric
  319: 10070, // Mega Sharpedo
  323: 10087, // Mega Camerupt
  334: 10067, // Mega Altaria
  354: 10056, // Mega Banette
  359: 10057, // Mega Absol
  362: 10074, // Mega Glalie
  373: 10089, // Mega Salamence
  376: 10076, // Mega Metagross
  380: 10062, // Mega Latias
  381: 10063, // Mega Latios
  384: 10079, // Mega Rayquaza
  428: 10088, // Mega Lopunny
  445: 10058, // Mega Garchomp
  448: 10059, // Mega Lucario
  460: 10060, // Mega Abomasnow
  475: 10068, // Mega Gallade
  531: 10069, // Mega Audino
  719: 10075, // Mega Diancie
};

export interface SpriteFormOptions {
  formId?: number;
  isMega?: boolean;
  megaName?: string;
  heldItem?: string;
}

export function resolveSpriteFormId(speciesId: number, options?: SpriteFormOptions): number {
  if (options?.formId && options.formId > 0) {
    return options.formId;
  }
  if (options?.isMega) {
    const hint = `${options.megaName || ''} ${options.heldItem || ''}`;
    if (speciesId === 6) {
      return /(charizardite\s*x|mega charizard\s*x|\bx\b)/i.test(hint) ? 10034 : 10035;
    }
    if (speciesId === 150) {
      return /(mewtwonite\s*x|mega mewtwo\s*x|\bx\b)/i.test(hint) ? 10043 : 10044;
    }
    if (MEGA_FORM_ID_BY_SPECIES[speciesId]) {
      return MEGA_FORM_ID_BY_SPECIES[speciesId];
    }
  }
  return speciesId;
}

export function getPokemonSpriteUrl(
  speciesId: number,
  options?: {
    mode?: SpriteMode;
    shiny?: boolean;
    side?: 'front' | 'back';
  } & SpriteFormOptions
): string {
  const mode = options?.mode || '3d_showdown';
  const shiny = Boolean(options?.shiny);
  const side = options?.side || 'front';
  const resolvedId = resolveSpriteFormId(speciesId, options);

  if (mode === '3d_showdown') {
    if (side === 'back') {
      return `${SHOWDOWN_BASE}/back/${shiny ? 'shiny/' : ''}${resolvedId}.gif`;
    }
    return `${SHOWDOWN_BASE}/${shiny ? 'shiny/' : ''}${resolvedId}.gif`;
  }

  return `${ART_BASE}/${shiny ? 'shiny/' : ''}${resolvedId}.png`;
}

export function getPokemonFallbackUrl(
  speciesId: number,
  shiny = false,
  formOptions?: SpriteFormOptions
): string {
  const resolvedId = resolveSpriteFormId(speciesId, formOptions);
  return `${ART_BASE}/${shiny ? 'shiny/' : ''}${resolvedId}.png`;
}

const ITEM_SPRITE_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items';

/** Slug do sprite oficial do item (mesmos sprites dos jogos que o Showdown usa;
 *  o CDN do Showdown serve sprite-sheet, não PNGs individuais — verificado). */
const ITEM_SLUG_MAP: Record<string, string> = {
  pokeball: 'poke-ball', greatball: 'great-ball', ultraball: 'ultra-ball', masterball: 'master-ball',
  potion: 'potion', superpotion: 'super-potion', hyperpotion: 'hyper-potion', fullrestore: 'full-restore',
  rarecandy: 'rare-candy', firestone: 'fire-stone', waterstone: 'water-stone', thunderstone: 'thunder-stone',
  leafstone: 'leaf-stone', moonstone: 'moon-stone', shinyStone: 'shiny-stone', duskstone: 'dusk-stone',
  dawnstone: 'dawn-stone', ovalstone: 'oval-stone', kingsrock: 'kings-rock', razorfang: 'razor-fang',
  quickclaw: 'quick-claw', focusband: 'focus-band', focussash: 'focus-sash', absorbbulb: 'absorb-bulb',
  luminousmoss: 'luminous-moss', gripclaw: 'grip-claw', bindingband: 'binding-band', ironball: 'iron-ball',
  laggingtail: 'lagging-tail', fullincense: 'full-incense', roomservice: 'room-service',
  destinyknot: 'destiny-knot', thickclub: 'thick-club', lightball: 'light-ball', metalpowder: 'metal-powder',
  quickpowder: 'quick-powder', everstone: 'everstone', eviolite: 'eviolite', adrenalineorb: 'adrenaline-orb',
  ejectbutton: 'eject-button', redcard: 'red-card', choiceband: 'choice-band', choicespecs: 'choice-specs',
  choicescarf: 'choice-scarf', assaultvest: 'assault-vest', expertbelt: 'expert-belt', rockyhelmet: 'rocky-helmet',
  whiteherb: 'white-herb', weaknesspolicy: 'weakness-policy', airballoon: 'air-balloon', blacksludge: 'black-sludge',
  lifeorb: 'life-orb', leftovers: 'leftovers', shellbell: 'shell-bell', flameorb: 'flame-orb', toxicorb: 'toxic-orb',
  bigroot: 'big-root', powerherb: 'power-herb', protectivepads: 'protective-pads', heavydutyboots: 'heavy-duty-boots',
  metalcoat: 'metal-coat', machobrace: 'macho-brace', electricseed: 'electric-seed',
  grassyseed: 'grassy-seed', mistyseed: 'misty-seed', psychicseed: 'psychic-seed', heatrock: 'heat-rock',
  damprock: 'damp-rock', smoothrock: 'smooth-rock', icyrock: 'icy-rock', terrainextender: 'terrain-extender',
  luckyegg: 'lucky-egg', starpiece: 'star-piece', bottlecap: 'bottle-cap', abilitypatch: 'ability-patch',
  protein: 'protein', calcium: 'calcium', carbos: 'carbos', iron: 'iron', zinc: 'zinc', hpup: 'hp-up',
};

export function getItemSpriteSlug(itemIdOrName: string | undefined): string | null {
  const key = (itemIdOrName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!key) return null;
  if (key.startsWith('tm') && /\d/.test(key)) return null; // TMs mantêm o disco SVG com o código
  if (ITEM_SLUG_MAP[key]) return ITEM_SLUG_MAP[key];
  if (key.endsWith('berry') && key.length > 5) return `${key.slice(0, -5)}-berry`;
  if (key.endsWith('ite') && key.length > 5 && !key.includes('berry')) return key; // mega stones
  return null;
}

export function getItemSpriteUrl(itemIdOrName: string | undefined): string | null {
  const slug = getItemSpriteSlug(itemIdOrName);
  return slug ? `${ITEM_SPRITE_BASE}/${slug}.png` : null;
}

export function shouldFlipPlayerSprite(mode: SpriteMode): boolean {
  // Showdown back sprites already face away toward the top-right opponent
  return mode === '2d';
}
