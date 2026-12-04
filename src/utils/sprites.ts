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

export function shouldFlipPlayerSprite(mode: SpriteMode): boolean {
  // Showdown back sprites already face away toward the top-right opponent
  return mode === '2d';
}
