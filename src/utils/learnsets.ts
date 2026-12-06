import type { ElementType, LearnsetEntry, Move, PokemonSpecies } from '../types/game.ts';
import { ALL_MOVES } from '../data/moves.ts';

const M = ALL_MOVES;

const EARLY_STAB_BY_TYPE: Record<ElementType, Move> = {
  Normal: M.tackle,
  Fire: M.ember,
  Water: M.watergun,
  Grass: M.vinewhip,
  Electric: M.thundershock,
  Ice: M.powdersnow,
  Fighting: M.karatechop,
  Poison: M.poisonsting,
  Ground: M.mudslap,
  Flying: M.gust,
  Psychic: M.confusion,
  Bug: M.bugbite,
  Rock: M.rockthrow,
  Ghost: M.lick,
  Dragon: M.dragonbreath,
  Dark: M.bite,
  Steel: M.metalclaw,
  Fairy: M.fairywind,
};

const MID_STAB_BY_TYPE: Record<ElementType, Move> = {
  Normal: M.quickattack,
  Fire: M.flamewheel,
  Water: M.bubblebeam,
  Grass: M.razorleaf,
  Electric: M.spark,
  Ice: M.icebeam,
  Fighting: M.aurasphere,
  Poison: M.sludgebomb,
  Ground: M.mudslap,
  Flying: M.airslash,
  Psychic: M.psychic,
  Bug: M.bugbuzz,
  Rock: M.rockslide,
  Ghost: M.shadowclaw,
  Dragon: M.dragonclaw,
  Dark: M.crunch,
  Steel: M.ironhead,
  Fairy: M.playrough,
};

const STRONG_STAB_BY_TYPE: Record<ElementType, Move> = {
  Normal: M.bodyslam,
  Fire: M.flamethrower,
  Water: M.surf,
  Grass: M.energyball,
  Electric: M.thunderbolt,
  Ice: M.icebeam,
  Fighting: M.closecombat,
  Poison: M.sludgebomb,
  Ground: M.earthquake,
  Flying: M.bravebird,
  Psychic: M.psychic,
  Bug: M.bugbuzz,
  Rock: M.stoneedge,
  Ghost: M.shadowball,
  Dragon: M.dragonclaw,
  Dark: M.darkpulse,
  Steel: M.flashcannon,
  Fairy: M.moonblast,
};

export const CUSTOM_LEARNSETS: Record<number, LearnsetEntry[]> = {
  // === KANTO STARTERS & ICONICS ===
  1: [
    { level: 1, move: M.tackle },
    { level: 3, move: M.growl },
    { level: 5, move: M.vinewhip },
    { level: 9, move: M.poisonsting },
    { level: 13, move: M.razorleaf },
    { level: 18, move: M.absorb },
    { level: 24, move: M.sludgebomb },
    { level: 32, move: M.energyball },
  ],
  2: [
    { level: 1, move: M.tackle },
    { level: 1, move: M.growl },
    { level: 5, move: M.vinewhip },
    { level: 13, move: M.razorleaf },
    { level: 22, move: M.poisonjab },
    { level: 32, move: M.energyball },
    { level: 43, move: M.solarbeam },
  ],
  3: [
    { level: 1, move: M.tackle },
    { level: 1, move: M.growl },
    { level: 5, move: M.vinewhip },
    { level: 13, move: M.razorleaf },
    { level: 22, move: M.poisonjab },
    { level: 32, move: M.energyball },
    { level: 43, move: M.solarbeam },
    { level: 54, move: M.sludgebomb },
    { level: 64, move: M.frenzyplant },
  ],
  4: [
    { level: 1, move: M.scratch },
    { level: 1, move: M.growl },
    { level: 4, move: M.ember },
    { level: 10, move: M.metalclaw },
    { level: 15, move: M.flamewheel },
    { level: 20, move: M.dragonbreath },
    { level: 26, move: M.flamethrower },
    { level: 34, move: M.dragonclaw },
    { level: 42, move: M.flareblitz },
  ],
  5: [
    { level: 1, move: M.scratch },
    { level: 1, move: M.ember },
    { level: 10, move: M.metalclaw },
    { level: 16, move: M.flamewheel },
    { level: 24, move: M.flamethrower },
    { level: 32, move: M.dragonclaw },
  ],
  6: [
    { level: 1, move: M.ember },
    { level: 16, move: M.flamewheel },
    { level: 24, move: M.flamethrower },
    { level: 34, move: M.dragonclaw },
    { level: 36, move: M.airslash },
    { level: 44, move: M.flareblitz },
  ],
  7: [
    { level: 1, move: M.tackle },
    { level: 3, move: M.defensecurl },
    { level: 5, move: M.watergun },
    { level: 11, move: M.bite },
    { level: 15, move: M.bubblebeam },
    { level: 22, move: M.surf },
    { level: 30, move: M.icebeam },
    { level: 38, move: M.hydropump },
  ],
  8: [
    { level: 1, move: M.tackle },
    { level: 5, move: M.watergun },
    { level: 11, move: M.bite },
    { level: 16, move: M.bubblebeam },
    { level: 24, move: M.surf },
    { level: 32, move: M.icebeam },
  ],
  9: [
    { level: 1, move: M.watergun },
    { level: 16, move: M.bubblebeam },
    { level: 24, move: M.surf },
    { level: 32, move: M.icebeam },
    { level: 36, move: M.flashcannon },
    { level: 42, move: M.hydropump },
  ],
  25: [
    { level: 1, move: M.thundershock },
    { level: 1, move: M.growl },
    { level: 5, move: M.quickattack },
    { level: 10, move: M.thunderwave },
    { level: 15, move: M.spark },
    { level: 22, move: M.agility },
    { level: 28, move: M.thunderbolt },
    { level: 36, move: M.ironhead },
  ],
  26: [
    { level: 1, move: M.thundershock },
    { level: 5, move: M.quickattack },
    { level: 15, move: M.spark },
    { level: 26, move: M.thunderbolt },
    { level: 36, move: M.playrough },
  ],
  16: [
    { level: 1, move: M.tackle },
    { level: 5, move: M.gust },
    { level: 9, move: M.quickattack },
    { level: 15, move: M.peck },
    { level: 22, move: M.agility },
    { level: 28, move: M.airslash },
    { level: 38, move: M.bravebird },
  ],
  19: [
    { level: 1, move: M.tackle },
    { level: 4, move: M.quickattack },
    { level: 10, move: M.bite },
    { level: 16, move: M.crunch },
    { level: 24, move: M.bodyslam },
  ],
  10: [
    { level: 1, move: M.tackle },
    { level: 5, move: M.bugbite },
  ],
  12: [
    { level: 1, move: M.bugbite },
    { level: 10, move: M.confusion },
    { level: 13, move: M.gust },
    { level: 18, move: M.hypnosis },
    { level: 24, move: M.airslash },
    { level: 30, move: M.bugbuzz },
  ],
  54: [
    { level: 1, move: M.scratch },
    { level: 5, move: M.watergun },
    { level: 11, move: M.confusion },
    { level: 18, move: M.bubblebeam },
    { level: 25, move: M.surf },
    { level: 32, move: M.psychic },
  ],
  58: [
    { level: 1, move: M.bite },
    { level: 5, move: M.ember },
    { level: 12, move: M.flamewheel },
    { level: 18, move: M.agility },
    { level: 26, move: M.flamethrower },
    { level: 34, move: M.flareblitz },
  ],
  63: [
    { level: 1, move: M.confusion },
    { level: 10, move: M.hypnosis },
    { level: 16, move: M.psychic },
  ],
  66: [
    { level: 1, move: M.karatechop },
    { level: 8, move: M.rockthrow },
    { level: 16, move: M.bodyslam },
    { level: 26, move: M.closecombat },
  ],
  74: [
    { level: 1, move: M.tackle },
    { level: 4, move: M.defensecurl },
    { level: 8, move: M.rockthrow },
    { level: 14, move: M.mudslap },
    { level: 22, move: M.rockslide },
    { level: 30, move: M.earthquake },
  ],
  92: [
    { level: 1, move: M.lick },
    { level: 5, move: M.hypnosis },
    { level: 12, move: M.poisonsting },
    { level: 19, move: M.shadowball },
    { level: 26, move: M.sludgebomb },
  ],
  129: [
    { level: 1, move: M.tackle },
    { level: 15, move: M.watergun },
  ],
  // Gyarados (130): learnset canônico Gen7 vem de canonLearnsets (bite,27 icefang,39 crunch,42 hydropump,45 dragondance,48 hurricane,51 raindance).
  // Earthquake NÃO por nível — só por TM (TM26 Earthquake, Gen7/Sun-Moon-USUM canônico; TM41 aqui = Torment). Removido override não-canônico.
  133: [
    { level: 1, move: M.tackle },
    { level: 1, move: M.growl },
    { level: 5, move: M.quickattack },
    { level: 12, move: M.bite },
    { level: 20, move: M.bodyslam },
  ],
  147: [
    { level: 1, move: M.tackle },
    { level: 5, move: M.thunderwave },
    { level: 12, move: M.dragonbreath },
    { level: 22, move: M.agility },
    { level: 30, move: M.dragonclaw },
    { level: 42, move: M.dracometeor },
  ],

  // === JOHTO STARTERS ===
  152: [
    { level: 1, move: M.tackle },
    { level: 1, move: M.growl },
    { level: 5, move: M.razorleaf },
    { level: 12, move: M.absorb },
    { level: 20, move: M.bodyslam },
    { level: 28, move: M.energyball },
  ],
  155: [
    { level: 1, move: M.tackle },
    { level: 1, move: M.growl },
    { level: 5, move: M.ember },
    { level: 12, move: M.quickattack },
    { level: 18, move: M.flamewheel },
    { level: 26, move: M.flamethrower },
    { level: 36, move: M.flareblitz },
  ],
  158: [
    { level: 1, move: M.scratch },
    { level: 1, move: M.growl },
    { level: 5, move: M.watergun },
    { level: 13, move: M.bite },
    { level: 20, move: M.crunch },
    { level: 28, move: M.surf },
    { level: 36, move: M.hydropump },
  ],

  // === HOENN STARTERS ===
  252: [
    { level: 1, move: M.pound },
    { level: 1, move: M.growl },
    { level: 5, move: M.absorb },
    { level: 11, move: M.quickattack },
    { level: 18, move: M.agility },
    { level: 26, move: M.leafblade },
    { level: 34, move: M.energyball },
  ],
  255: [
    { level: 1, move: M.scratch },
    { level: 1, move: M.growl },
    { level: 5, move: M.ember },
    { level: 12, move: M.peck },
    { level: 18, move: M.flamewheel },
    { level: 26, move: M.flamethrower },
    { level: 36, move: M.closecombat },
  ],
  258: [
    { level: 1, move: M.tackle },
    { level: 1, move: M.growl },
    { level: 5, move: M.watergun },
    { level: 10, move: M.mudslap },
    { level: 18, move: M.bubblebeam },
    { level: 26, move: M.surf },
    { level: 36, move: M.earthquake },
  ],

  // === SINNOH STARTERS ===
  387: [
    { level: 1, move: M.tackle },
    { level: 1, move: M.defensecurl },
    { level: 5, move: M.absorb },
    { level: 12, move: M.razorleaf },
    { level: 18, move: M.bite },
    { level: 26, move: M.crunch },
    { level: 34, move: M.earthquake },
  ],
  390: [
    { level: 1, move: M.scratch },
    { level: 1, move: M.growl },
    { level: 5, move: M.ember },
    { level: 14, move: M.flamewheel },
    { level: 20, move: M.karatechop },
    { level: 28, move: M.flamethrower },
    { level: 36, move: M.closecombat },
  ],
  393: [
    { level: 1, move: M.pound },
    { level: 1, move: M.growl },
    { level: 5, move: M.watergun },
    { level: 11, move: M.peck },
    { level: 16, move: M.metalclaw },
    { level: 24, move: M.bubblebeam },
    { level: 32, move: M.flashcannon },
    { level: 38, move: M.hydropump },
  ],

  // === UNOVA STARTERS ===
  495: [
    { level: 1, move: M.tackle },
    { level: 1, move: M.growl },
    { level: 5, move: M.vinewhip },
    { level: 13, move: M.razorleaf },
    { level: 22, move: M.leafblade },
    { level: 30, move: M.energyball },
  ],
  498: [
    { level: 1, move: M.tackle },
    { level: 1, move: M.defensecurl },
    { level: 5, move: M.ember },
    { level: 13, move: M.flamewheel },
    { level: 20, move: M.karatechop },
    { level: 28, move: M.flamethrower },
    { level: 36, move: M.flareblitz },
  ],
  501: [
    { level: 1, move: M.tackle },
    { level: 1, move: M.growl },
    { level: 5, move: M.watergun },
    { level: 13, move: M.quickattack },
    { level: 20, move: M.bubblebeam },
    { level: 28, move: M.surf },
    { level: 36, move: M.hydropump },
  ],

  // === KALOS STARTERS ===
  650: [
    { level: 1, move: M.tackle },
    { level: 1, move: M.growl },
    { level: 5, move: M.vinewhip },
    { level: 12, move: M.bite },
    { level: 20, move: M.razorleaf },
    { level: 28, move: M.bodyslam },
    { level: 36, move: M.closecombat },
  ],
  653: [
    { level: 1, move: M.scratch },
    { level: 1, move: M.growl },
    { level: 5, move: M.ember },
    { level: 14, move: M.confusion },
    { level: 22, move: M.flamewheel },
    { level: 30, move: M.psychic },
    { level: 36, move: M.flamethrower },
  ],
  656: [
    { level: 1, move: M.pound },
    { level: 1, move: M.growl },
    { level: 5, move: M.watergun },
    { level: 10, move: M.quickattack },
    { level: 16, move: M.lick },
    { level: 24, move: M.surf },
    { level: 34, move: M.darkpulse },
    { level: 40, move: M.hydropump },
  ],

  // === ALOLA STARTERS ===
  722: [
    { level: 1, move: M.tackle },
    { level: 1, move: M.growl },
    { level: 5, move: M.absorb },
    { level: 9, move: M.peck },
    { level: 15, move: M.razorleaf },
    { level: 24, move: M.airslash },
    { level: 32, move: M.leafblade },
    { level: 38, move: M.shadowclaw },
  ],
  725: [
    { level: 1, move: M.scratch },
    { level: 1, move: M.growl },
    { level: 5, move: M.ember },
    { level: 11, move: M.lick },
    { level: 16, move: M.bite },
    { level: 24, move: M.flamewheel },
    { level: 32, move: M.crunch },
    { level: 40, move: M.flareblitz },
  ],
  728: [
    { level: 1, move: M.pound },
    { level: 1, move: M.growl },
    { level: 5, move: M.watergun },
    { level: 12, move: M.fairywind },
    { level: 20, move: M.bubblebeam },
    { level: 28, move: M.surf },
    { level: 34, move: M.moonblast },
    { level: 40, move: M.hydropump },
  ],
};

function dedupeLearnset(entries: LearnsetEntry[]): LearnsetEntry[] {
  const seen = new Set<string>();
  const out: LearnsetEntry[] = [];
  const sorted = [...entries].sort((a, b) => a.level - b.level);
  for (const item of sorted) {
    if (seen.has(item.move.id)) continue;
    seen.add(item.move.id);
    out.push({ level: item.level, move: { ...item.move } });
  }
  return out;
}

export function generateFallbackLearnset(species: PokemonSpecies): LearnsetEntry[] {
  const t1 = species.types[0] || 'Normal';
  const t2 = species.types[1];
  const entries: LearnsetEntry[] = [];

  if (species.rarity === 'legendary') {
    entries.push(
      { level: 1, move: EARLY_STAB_BY_TYPE[t1] || M.tackle },
      { level: 1, move: M.quickattack },
      { level: 12, move: MID_STAB_BY_TYPE[t1] || M.bodyslam },
      { level: 20, move: t2 ? MID_STAB_BY_TYPE[t2] : M.agility }
    );
    species.moves.forEach((mv, idx) => {
      entries.push({ level: 26 + idx * 7, move: mv });
    });
    return dedupeLearnset(entries);
  }

  entries.push(
    { level: 1, move: species.id % 2 === 0 ? M.scratch : M.tackle },
    { level: 3, move: species.id % 3 === 0 ? M.defensecurl : M.growl },
    { level: 5, move: EARLY_STAB_BY_TYPE[t1] || M.quickattack },
    { level: 10, move: t2 ? EARLY_STAB_BY_TYPE[t2] : M.quickattack },
    { level: 16, move: MID_STAB_BY_TYPE[t1] || M.bodyslam }
  );

  if (t2) {
    entries.push({ level: 22, move: MID_STAB_BY_TYPE[t2] });
  }

  let highLv = 26;
  for (const mv of species.moves) {
    if (mv.power === 0 || mv.power >= 75) {
      entries.push({ level: highLv, move: mv });
      highLv += 7;
    }
  }

  if (highLv === 26) {
    entries.push({ level: 28, move: STRONG_STAB_BY_TYPE[t1] || M.bodyslam });
    if (t2) entries.push({ level: 35, move: STRONG_STAB_BY_TYPE[t2] });
  }

  return dedupeLearnset(entries);
}

export function getSpeciesLearnset(species: PokemonSpecies): LearnsetEntry[] {
  if (species.learnset && species.learnset.length > 0) {
    return species.learnset;
  }
  const custom = CUSTOM_LEARNSETS[species.id];
  if (custom) {
    return dedupeLearnset(custom);
  }
  return generateFallbackLearnset(species);
}

export function getMovesForLevel(species: PokemonSpecies, level: number): Move[] {
  const learnset = getSpeciesLearnset(species);
  const learned = learnset.filter((entry) => entry.level <= Math.max(1, level)).map((e) => e.move);
  const recent = learned.slice(-4).map((m) => ({ ...m }));

  // Ensure every Pokémon always has at least 1 damaging move
  if (recent.length === 0) {
    const fallbackAtk = species.moves.find((m) => m.power > 0) || M.tackle;
    return [{ ...fallbackAtk }];
  }
  if (!recent.some((m) => m.power > 0)) {
    const firstDamaging = learned.find((m) => m.power > 0) || M.tackle;
    recent[0] = { ...firstDamaging };
  }
  return recent;
}
