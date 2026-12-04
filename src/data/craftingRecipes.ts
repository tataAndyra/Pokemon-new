import { Item } from '../types/game';

export const ORE_RESPAWN_MS = 60_000; // 1 minuto para regeneração da pedra minerada
export const GOLDEN_ORE_CHANCE = 1 / 500; // 1 em 500 (0.2%) base
export const GOLD_RUSH_ORE_CHANCE = 1 / 100; // 1 em 100 (1.0%) durante Gold Rush!

export type OreTierId = 'copper' | 'iron' | 'crystal' | 'platinum' | 'mythril' | 'golden' | 'diamond';

export interface OreTierDefinition {
  id: OreTierId;
  name: string;
  minMiningLevel: number;
  oreItemId: string;
  oreItemName: string;
  baseColor: string;
  facetColor: string;
  highlightColor: string;
  glowColor: string;
  expReward: number;
  baseMoney: number;
  baseGems: number;
}

export const ORE_TIERS: OreTierDefinition[] = [
  {
    id: 'copper',
    name: 'Veio de Cobre',
    minMiningLevel: 1,
    oreItemId: 'copperore',
    oreItemName: 'Minério de Cobre',
    baseColor: '#b45309',
    facetColor: '#f59e0b',
    highlightColor: '#fde68a',
    glowColor: 'rgba(245, 158, 11, 0.45)',
    expReward: 38,
    baseMoney: 750,
    baseGems: 8,
  },
  {
    id: 'iron',
    name: 'Veio de Ferro & Aço',
    minMiningLevel: 3,
    oreItemId: 'ironore',
    oreItemName: 'Minério de Ferro',
    baseColor: '#475569',
    facetColor: '#94a3b8',
    highlightColor: '#f1f5f9',
    glowColor: 'rgba(148, 163, 184, 0.5)',
    expReward: 54,
    baseMoney: 1350,
    baseGems: 13,
  },
  {
    id: 'crystal',
    name: 'Cristal de Safira',
    minMiningLevel: 6,
    oreItemId: 'crystalore',
    oreItemName: 'Cristal Safira',
    baseColor: '#0369a1',
    facetColor: '#38bdf8',
    highlightColor: '#e0f2fe',
    glowColor: 'rgba(56, 189, 248, 0.55)',
    expReward: 74,
    baseMoney: 2150,
    baseGems: 20,
  },
  {
    id: 'platinum',
    name: 'Veio de Platina',
    minMiningLevel: 10,
    oreItemId: 'platinumore',
    oreItemName: 'Minério de Platina',
    baseColor: '#4f46e5',
    facetColor: '#a78bfa',
    highlightColor: '#ede9fe',
    glowColor: 'rgba(167, 139, 250, 0.6)',
    expReward: 98,
    baseMoney: 3200,
    baseGems: 28,
  },
  {
    id: 'mythril',
    name: 'Veio de Mitril Cósmico',
    minMiningLevel: 15,
    oreItemId: 'mythrilore',
    oreItemName: 'Minério de Mitril',
    baseColor: '#9d174d',
    facetColor: '#f472b6',
    highlightColor: '#fce7f3',
    glowColor: 'rgba(244, 114, 182, 0.65)',
    expReward: 130,
    baseMoney: 4600,
    baseGems: 38,
  },
];

export const GOLDEN_ORE_TIER: OreTierDefinition = {
  id: 'golden',
  name: 'Pedra Dourada (Ouro Maciço)',
  minMiningLevel: 1,
  oreItemId: 'goldenore',
  oreItemName: 'Ouro Dourado Puro',
  baseColor: '#b45309',
  facetColor: '#facc15',
  highlightColor: '#fef9c3',
  glowColor: 'rgba(250, 204, 21, 0.92)',
  expReward: 260,
  baseMoney: 14000,
  baseGems: 65,
};

export const DIAMOND_ORE_TIER: OreTierDefinition = {
  id: 'diamond',
  name: 'Pedra de Diamante (Cristal Supremo)',
  minMiningLevel: 1,
  oreItemId: 'diamondore',
  oreItemName: 'Diamante Puro',
  baseColor: '#0e7490',
  facetColor: '#67e8f9',
  highlightColor: '#ecfeff',
  glowColor: 'rgba(103, 232, 249, 0.95)',
  expReward: 340,
  baseMoney: 18500,
  baseGems: 90,
};

export interface PickaxeTierInfo {
  id: 'pickaxe' | 'steelpickaxe' | 'platinumpickaxe' | 'masterpickaxe';
  name: string;
  tier: number;
  dropMultiplier: number;
  doubleDropChance: number;
  goldenChanceMultiplier: number;
  handleColor: string;
  headFill: string;
  tipAccent: string;
  slashColor: string;
}

export const PICKAXE_TIERS: PickaxeTierInfo[] = [
  {
    id: 'pickaxe',
    name: 'Crystal Pickaxe',
    tier: 1,
    dropMultiplier: 1.0,
    doubleDropChance: 0.08,
    goldenChanceMultiplier: 1.0,
    handleColor: '#b45309',
    headFill: '#e2e8f0',
    tipAccent: '#38bdf8',
    slashColor: 'rgba(253, 224, 71, ALPHA)',
  },
  {
    id: 'steelpickaxe',
    name: 'Picareta de Aço (Metal Coat)',
    tier: 2,
    dropMultiplier: 1.28,
    doubleDropChance: 0.24,
    goldenChanceMultiplier: 1.25,
    handleColor: '#7c2d12',
    headFill: '#cbd5e1',
    tipAccent: '#f59e0b',
    slashColor: 'rgba(251, 146, 60, ALPHA)',
  },
  {
    id: 'platinumpickaxe',
    name: 'Picareta de Platina',
    tier: 3,
    dropMultiplier: 1.65,
    doubleDropChance: 0.42,
    goldenChanceMultiplier: 1.6,
    handleColor: '#4c1d95',
    headFill: '#ddd6fe',
    tipAccent: '#c084fc',
    slashColor: 'rgba(192, 132, 252, ALPHA)',
  },
  {
    id: 'masterpickaxe',
    name: 'Picareta Suprema Nv.100',
    tier: 4,
    dropMultiplier: 2.3,
    doubleDropChance: 0.65,
    goldenChanceMultiplier: 2.0,
    handleColor: '#7e22ce',
    headFill: '#facc15',
    tipAccent: '#e879f9',
    slashColor: 'rgba(250, 204, 21, ALPHA)',
  },
];

export interface RodTierInfo {
  id: 'oldrod' | 'goodrod' | 'superrod' | 'supremerod';
  name: string;
  tier: number;
  speedMult: number;
  rareFishChance: number;
  shinyFlatBonus: number;
  levelBonus: number;
  shaftColor: string;
  tipColor: string;
  bobberTopColor: string;
}

export const ROD_TIERS: RodTierInfo[] = [
  {
    id: 'oldrod',
    name: 'Old Rod (Vara Simples)',
    tier: 1,
    speedMult: 1.0,
    rareFishChance: 0.08,
    shinyFlatBonus: 0,
    levelBonus: 0,
    shaftColor: '#78350f',
    tipColor: '#e2e8f0',
    bobberTopColor: '#ef4444',
  },
  {
    id: 'goodrod',
    name: 'Good Rod (Vara Reforçada)',
    tier: 2,
    speedMult: 0.85,
    rareFishChance: 0.24,
    shinyFlatBonus: 0.004,
    levelBonus: 4,
    shaftColor: '#1d4ed8',
    tipColor: '#bae6fd',
    bobberTopColor: '#38bdf8',
  },
  {
    id: 'superrod',
    name: 'Super Rod (Vara de Metal Coat)',
    tier: 3,
    speedMult: 0.72,
    rareFishChance: 0.44,
    shinyFlatBonus: 0.01,
    levelBonus: 9,
    shaftColor: '#be123c',
    tipColor: '#fde047',
    bobberTopColor: '#f59e0b',
  },
  {
    id: 'supremerod',
    name: 'Vara Suprema Nv.100 (Master)',
    tier: 4,
    speedMult: 0.58,
    rareFishChance: 0.72,
    shinyFlatBonus: 0.025,
    levelBonus: 18,
    shaftColor: '#7e22ce',
    tipColor: '#facc15',
    bobberTopColor: '#a855f7',
  },
];

export function getBestPickaxe(inventory: Item[]): PickaxeTierInfo {
  const owned = new Set(inventory.filter((i) => i.count > 0).map((i) => i.id));
  for (let i = PICKAXE_TIERS.length - 1; i >= 0; i--) {
    if (owned.has(PICKAXE_TIERS[i].id)) return PICKAXE_TIERS[i];
  }
  return PICKAXE_TIERS[0];
}

export function getBestRod(inventory: Item[]): RodTierInfo {
  const owned = new Set(inventory.filter((i) => i.count > 0).map((i) => i.id));
  for (let i = ROD_TIERS.length - 1; i >= 0; i--) {
    if (owned.has(ROD_TIERS[i].id)) return ROD_TIERS[i];
  }
  return ROD_TIERS[0];
}

export function getOreTierForNode(
  zoneId: string,
  x: number,
  y: number,
  miningLevel: number,
  specialKind?: 'golden' | 'diamond' | boolean | null
): OreTierDefinition {
  if (specialKind === 'diamond') return DIAMOND_ORE_TIER;
  if (specialKind === 'golden' || specialKind === true) return GOLDEN_ORE_TIER;
  const available = ORE_TIERS.filter((t) => miningLevel >= t.minMiningLevel);
  if (available.length <= 1) return ORE_TIERS[0];

  // Deterministic per-tile hash weighted slightly toward higher unlocked tiers
  const hash = Math.abs(Math.sin((x + 1) * 12.9898 + (y + 1) * 78.233 + zoneId.length * 19.7) * 43758.5453) % 1;
  if (hash > 0.52) return available[available.length - 1];
  if (hash > 0.24 && available.length >= 2) return available[available.length - 2];
  const idx = Math.floor(hash * available.length) % available.length;
  return available[idx] || available[0];
}

export interface CraftingIngredient {
  itemId: string;
  label: string;
  qty: number;
}

export interface CraftingRecipe {
  id: string;
  tab: 'rods' | 'pickaxes' | 'materials';
  resultItemId: string;
  resultName: string;
  resultQty: number;
  description: string;
  bonusText: string;
  ingredients: CraftingIngredient[];
  pokedollarsCost?: number;
  minMiningLevel?: number;
  minFishingLevel?: number;
  requiresLv100?: boolean;
  requiresBadges?: number;
  uniqueTool?: boolean;
}

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  // Varas de Pesca
  {
    id: 'craft_goodrod',
    tab: 'rods',
    resultItemId: 'goodrod',
    resultName: 'Good Rod (Vara Reforçada)',
    resultQty: 1,
    description: 'Vara equilibrada para pescar Pokémon aquáticos raros em qualquer rio ou mar.',
    bonusText: 'Pesca +15% mais rápida · 24% chance de raridade aquática · +4 Nv. nos peixes',
    ingredients: [
      { itemId: 'oldrod', label: 'Old Rod', qty: 1 },
      { itemId: 'copperore', label: 'Minério de Cobre', qty: 3 },
      { itemId: 'ironore', label: 'Minério de Ferro', qty: 2 },
      { itemId: 'waterstone', label: 'Water Stone', qty: 1 },
    ],
    pokedollarsCost: 2500,
    minFishingLevel: 3,
    uniqueTool: true,
  },
  {
    id: 'craft_superrod',
    tab: 'rods',
    resultItemId: 'superrod',
    resultName: 'Super Rod (Metal Coat)',
    resultQty: 1,
    description: 'Vara reforçada com Metal Coat e Safira para capturar dragões marinhos e shinies.',
    bonusText: 'Pesca +28% mais rápida · 44% chance rara · +1.0% Shiny · +9 Nv.',
    ingredients: [
      { itemId: 'goodrod', label: 'Good Rod', qty: 1 },
      { itemId: 'metalcoat', label: 'Metal Coat', qty: 1 },
      { itemId: 'crystalore', label: 'Cristal Safira', qty: 4 },
      { itemId: 'ultraball', label: 'Ultra Ball', qty: 3 },
    ],
    pokedollarsCost: 8500,
    minFishingLevel: 8,
    uniqueTool: true,
  },
  {
    id: 'craft_supremerod',
    tab: 'rods',
    resultItemId: 'supremerod',
    resultName: 'Vara Suprema Nv.100 (Master)',
    resultQty: 1,
    description: 'Relíquia definitiva de pesca forjada com Master Ball e Ouro Dourado para mestres Nv.100.',
    bonusText: 'Pesca +42% mais rápida · 72% raros & Lendários Aquáticos · +2.5% Shiny · +18 Nv.',
    ingredients: [
      { itemId: 'superrod', label: 'Super Rod', qty: 1 },
      { itemId: 'masterball', label: 'Master Ball', qty: 1 },
      { itemId: 'metalcoat', label: 'Metal Coat', qty: 2 },
      { itemId: 'goldenore', label: 'Ouro Dourado Puro', qty: 1 },
    ],
    pokedollarsCost: 35000,
    requiresLv100: true,
    uniqueTool: true,
  },

  // Picaretas
  {
    id: 'craft_steelpickaxe',
    tab: 'pickaxes',
    resultItemId: 'steelpickaxe',
    resultName: 'Picareta de Aço (Metal Coat)',
    resultQty: 1,
    description: 'Lâmina temperada com Metal Coat capaz de quebrar veios profundos com mais rendimento.',
    bonusText: '+28% Dinheiro & Gemas · 24% chance de minério duplo · +25% sorte em Pedra Dourada',
    ingredients: [
      { itemId: 'pickaxe', label: 'Crystal Pickaxe', qty: 1 },
      { itemId: 'ironore', label: 'Minério de Ferro', qty: 4 },
      { itemId: 'metalcoat', label: 'Metal Coat', qty: 1 },
    ],
    pokedollarsCost: 3000,
    minMiningLevel: 3,
    uniqueTool: true,
  },
  {
    id: 'craft_platinumpickaxe',
    tab: 'pickaxes',
    resultItemId: 'platinumpickaxe',
    resultName: 'Picareta de Platina',
    resultQty: 1,
    description: 'Ferramenta de alta precisão cravejada com Safira, Platina e Star Piece.',
    bonusText: '+65% Dinheiro & Gemas · 42% minério duplo · +60% sorte em Pedra Dourada',
    ingredients: [
      { itemId: 'steelpickaxe', label: 'Picareta de Aço', qty: 1 },
      { itemId: 'platinumore', label: 'Minério de Platina', qty: 3 },
      { itemId: 'crystalore', label: 'Cristal Safira', qty: 3 },
      { itemId: 'starpiece', label: 'Star Piece', qty: 1 },
    ],
    pokedollarsCost: 11000,
    minMiningLevel: 9,
    uniqueTool: true,
  },
  {
    id: 'craft_masterpickaxe',
    tab: 'pickaxes',
    resultItemId: 'masterpickaxe',
    resultName: 'Picareta Suprema Nv.100',
    resultQty: 1,
    description: 'O ápice da mineração: fundida com Master Ball, Ouro Dourado e Mitril Cósmico.',
    bonusText: '+130% Dinheiro & Gemas · 65% minério duplo · 2× chance de Veio Dourado!',
    ingredients: [
      { itemId: 'platinumpickaxe', label: 'Picareta de Platina', qty: 1 },
      { itemId: 'masterball', label: 'Master Ball', qty: 1 },
      { itemId: 'metalcoat', label: 'Metal Coat', qty: 2 },
      { itemId: 'goldenore', label: 'Ouro Dourado Puro', qty: 1 },
      { itemId: 'mythrilore', label: 'Minério de Mitril', qty: 2 },
    ],
    pokedollarsCost: 40000,
    requiresLv100: true,
    uniqueTool: true,
  },

  // Materiais & Relíquias
  {
    id: 'craft_metalcoat',
    tab: 'materials',
    resultItemId: 'metalcoat',
    resultName: 'Metal Coat',
    resultQty: 1,
    description: 'Liga metálica especial usada em varas, picaretas e equipada em Pokémon (+20% dano Aço).',
    bonusText: 'Ingrediente essencial de Forja + Item Equipável Steel (+20%)',
    ingredients: [
      { itemId: 'ironore', label: 'Minério de Ferro', qty: 3 },
      { itemId: 'copperore', label: 'Minério de Cobre', qty: 2 },
    ],
    pokedollarsCost: 1500,
    minMiningLevel: 2,
  },
  {
    id: 'craft_starpiece',
    tab: 'materials',
    resultItemId: 'starpiece',
    resultName: 'Star Piece',
    resultQty: 1,
    description: 'Cristal estelar refinado valioso para upgrades de platina e comércio.',
    bonusText: 'Item Raro para melhorias avançadas',
    ingredients: [
      { itemId: 'crystalore', label: 'Cristal Safira', qty: 3 },
      { itemId: 'platinumore', label: 'Minério de Platina', qty: 1 },
    ],
    pokedollarsCost: 1800,
    minMiningLevel: 6,
  },
  {
    id: 'craft_ultraball_pack',
    tab: 'materials',
    resultItemId: 'ultraball',
    resultName: '5× Ultra Ball',
    resultQty: 5,
    description: 'Forja um pacote com 5 Ultra Balls de alta captura usando minérios refinados.',
    bonusText: 'Produz 5× Ultra Balls por lote',
    ingredients: [
      { itemId: 'pokeball', label: 'Poké Ball', qty: 5 },
      { itemId: 'ironore', label: 'Minério de Ferro', qty: 2 },
      { itemId: 'crystalore', label: 'Cristal Safira', qty: 1 },
    ],
    pokedollarsCost: 1200,
    minMiningLevel: 4,
  },
  {
    id: 'craft_rarecandy',
    tab: 'materials',
    resultItemId: 'rarecandy',
    resultName: 'Rare Candy',
    resultQty: 1,
    description: 'Doce energético cristalizado com Mitril Cósmico que sobe +1 nível instantaneamente.',
    bonusText: 'Upa +1 Nível de qualquer Pokémon',
    ingredients: [
      { itemId: 'mythrilore', label: 'Minério de Mitril', qty: 2 },
      { itemId: 'starpiece', label: 'Star Piece', qty: 1 },
    ],
    pokedollarsCost: 2200,
    minMiningLevel: 12,
  },
  {
    id: 'craft_bottlecap',
    tab: 'materials',
    resultItemId: 'bottlecap',
    resultName: 'Gold Bottle Cap',
    resultQty: 1,
    description: 'Tampa dourada raríssima que maximiza todos os 6 IVs (31/31) de um Pokémon.',
    bonusText: 'Hyper Training Completo (6×31 IVs)',
    ingredients: [
      { itemId: 'goldenore', label: 'Ouro Dourado Puro', qty: 1 },
      { itemId: 'mythrilore', label: 'Minério de Mitril', qty: 3 },
      { itemId: 'metalcoat', label: 'Metal Coat', qty: 1 },
    ],
    pokedollarsCost: 12000,
    minMiningLevel: 12,
  },
  {
    id: 'craft_abilitypatch_diamond',
    tab: 'materials',
    resultItemId: 'abilitypatch',
    resultName: 'Ability Patch (Diamante)',
    resultQty: 1,
    description: 'Catalisador raríssimo forjado com Diamante Puro para despertar a Hidden Ability.',
    bonusText: 'Desbloqueia Hidden Ability rara em qualquer Pokémon',
    ingredients: [
      { itemId: 'diamondore', label: 'Diamante Puro', qty: 1 },
      { itemId: 'platinumore', label: 'Minério de Platina', qty: 2 },
      { itemId: 'starpiece', label: 'Star Piece', qty: 1 },
    ],
    pokedollarsCost: 9500,
    minMiningLevel: 10,
  },
  {
    id: 'craft_masterball',
    tab: 'materials',
    resultItemId: 'masterball',
    resultName: 'Master Ball (Forjada)',
    resultQty: 1,
    description: 'Esfera definitiva forjada apenas por mestres Nv.100 com Ouro Dourado e Metal Coat.',
    bonusText: 'Captura 100% garantida + base para ferramentas Nv.100',
    ingredients: [
      { itemId: 'goldenore', label: 'Ouro Dourado Puro', qty: 2 },
      { itemId: 'metalcoat', label: 'Metal Coat', qty: 3 },
      { itemId: 'starpiece', label: 'Star Piece', qty: 3 },
      { itemId: 'ultraball', label: 'Ultra Ball', qty: 10 },
    ],
    pokedollarsCost: 25000,
    requiresLv100: true,
  },
];
