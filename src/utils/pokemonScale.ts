// Canonical physical size & visual scale rules for all #1–#809 Pokémon.
// Combines official Pokédex heights (in decimeters) with visual stature corrections
// for serpentine/elongated bodies and massive/heavy silhouettes so smaller Pokémon
// never render larger than naturally larger Pokémon in battle or overworld.

// Official Pokédex heights in decimeters (1 dm = 0.1 m) indexed 0..808 for species #1..#809.
const CANONICAL_HEIGHT_DM_1_TO_809: readonly number[] = [
  // #001–#010: Bulbasaur..Caterpie
  7, 10, 20, 6, 11, 17, 5, 10, 16, 3,
  // #011–#020: Metapod..Raticate
  7, 11, 3, 6, 10, 3, 11, 15, 3, 7,
  // #021–#030: Spearow..Nidorina
  3, 12, 20, 35, 4, 8, 6, 10, 4, 8,
  // #031–#040: Nidoqueen..Wigglytuff
  13, 5, 9, 14, 6, 13, 6, 11, 5, 10,
  // #041–#050: Zubat..Diglett
  8, 16, 5, 8, 12, 3, 10, 10, 15, 2,
  // #051–#060: Dugtrio..Poliwag
  7, 4, 10, 8, 17, 5, 10, 7, 19, 6,
  // #061–#070: Poliwhirl..Weepinbell
  10, 13, 9, 13, 15, 8, 15, 16, 7, 10,
  // #071–#080: Victreebel..Slowbro
  17, 9, 16, 4, 10, 14, 10, 17, 12, 16,
  // #081–#090: Magnemite..Shellíder
  3, 10, 8, 14, 18, 11, 17, 9, 12, 3,
  // #091–#100: Cloyster..Voltorb
  15, 13, 16, 15, 88, 10, 16, 4, 13, 5,
  // #101–#110: Electrode..Weezing
  12, 4, 20, 4, 10, 15, 14, 12, 6, 12,
  // #111–#120: Rhyhorn..Staryu
  10, 19, 11, 10, 22, 4, 12, 6, 13, 8,
  // #121–#130: Starmie..Gyarados
  11, 13, 15, 14, 11, 13, 15, 14, 9, 65,
  // #131–#140: Lapras..Kabuto
  25, 3, 3, 10, 8, 9, 8, 4, 10, 5,
  // #141–#151: Kabutops..Mew
  13, 18, 21, 17, 16, 20, 18, 40, 22, 20, 4,

  // #152–#161: Chikorita..Sentret
  9, 12, 18, 5, 9, 17, 6, 11, 23, 8,
  // #162–#171: Furret..Lanturn
  18, 7, 16, 10, 14, 5, 11, 18, 5, 12,
  // #172–#181: Pichu..Ampharos
  3, 3, 3, 3, 6, 2, 15, 6, 8, 14,
  // #182–#191: Bellossom..Sunkern
  4, 4, 8, 12, 11, 4, 6, 8, 8, 3,
  // #192–#201: Sunflora..Unown
  8, 12, 4, 14, 9, 10, 5, 20, 7, 5,
  // #202–#211: Wobbuffet..Qwilfish
  13, 15, 6, 12, 15, 11, 92, 6, 14, 5,
  // #212–#221: Scizor..Piloswine
  18, 6, 15, 9, 6, 18, 7, 8, 4, 11,
  // #222–#231: Corsola..Phanpy
  6, 6, 9, 9, 21, 17, 6, 14, 18, 5,
  // #232–#241: Donphan..Miltank
  11, 6, 14, 12, 7, 14, 4, 6, 7, 12,
  // #242–#251: Blissey..Celebi
  15, 19, 21, 20, 6, 12, 20, 52, 38, 6,

  // #252–#261: Treecko..Poochyena
  5, 9, 17, 4, 9, 19, 4, 7, 15, 5,
  // #262–#271: Mightyena..Lombre
  10, 4, 5, 3, 6, 10, 7, 12, 5, 12,
  // #272–#281: Ludicolo..Kirlia
  15, 5, 10, 13, 3, 7, 6, 12, 4, 8,
  // #282–#291: Gardevoir..Ninjask
  16, 5, 8, 4, 12, 8, 14, 20, 5, 8,
  // #292–#301: Shedinja..Delcatty
  8, 6, 10, 15, 10, 23, 2, 10, 6, 11,
  // #302–#311: Sableye..Plusle
  5, 6, 4, 9, 21, 6, 13, 6, 15, 4,
  // #312–#321: Minun..Wailord
  4, 7, 6, 3, 4, 17, 8, 18, 20, 145,
  // #322–#331: Numel..Cacnea
  7, 19, 5, 7, 9, 11, 7, 11, 20, 4,
  // #332–#341: Cacturne..Corphish
  13, 4, 11, 13, 27, 10, 12, 4, 9, 6,
  // #342–#351: Crawdaunt..Castform
  11, 5, 15, 10, 15, 7, 15, 6, 62, 3,
  // #352–#361: Kecleon..Snorunt
  10, 6, 11, 8, 16, 20, 6, 12, 6, 7,
  // #362–#371: Glalie..Bagon
  15, 8, 11, 14, 4, 17, 18, 10, 6, 6,
  // #372–#386: Shelgon..Deoxys
  11, 15, 6, 12, 16, 17, 18, 19, 14, 20, 45, 35, 70, 3, 17,

  // #387–#396: Turtwig..Starly
  4, 11, 22, 5, 9, 12, 4, 8, 17, 3,
  // #397–#406: Staravia..Budew
  6, 12, 5, 10, 3, 10, 5, 9, 14, 2,
  // #407–#416: Roserade..Vespiquen
  9, 9, 16, 5, 13, 2, 5, 9, 3, 12,
  // #417–#426: Pachirisu..Drifblim
  4, 7, 11, 4, 5, 3, 9, 12, 4, 12,
  // #427–#436: Buneary..Bronzor
  4, 12, 9, 9, 5, 10, 2, 4, 10, 5,
  // #437–#446: Bronzong..Munchlax
  13, 5, 6, 6, 5, 10, 7, 14, 19, 6,
  // #447–#456: Riolu..Finneon
  7, 12, 8, 20, 8, 13, 7, 13, 14, 4,
  // #457–#466: Lumineon..Electivire
  12, 10, 10, 22, 11, 12, 17, 24, 20, 18,
  // #467–#476: Magmortar..Probopass
  16, 15, 19, 10, 8, 20, 25, 9, 16, 14,
  // #477–#486: Dusknoir..Regigigas
  22, 13, 3, 3, 3, 3, 54, 42, 17, 37,
  // #487–#493: Giratina..Arceus
  45, 15, 4, 3, 15, 2, 32,

  // #494–#503: Victini..Samurott
  4, 6, 8, 33, 5, 10, 16, 5, 8, 15,
  // #504–#513: Patrat..Pansear
  5, 11, 4, 9, 12, 4, 11, 6, 11, 6,
  // #514–#523: Simisear..Zebstrika
  10, 6, 10, 6, 11, 3, 6, 12, 8, 16,
  // #524–#533: Roggenrola..Gurdurr
  4, 9, 17, 4, 9, 3, 7, 11, 6, 12,
  // #534–#543: Conkeldurr..Venipede
  14, 5, 8, 15, 13, 14, 3, 5, 12, 4,
  // #544–#553: Whirlipede..Krookodile
  12, 25, 3, 7, 5, 11, 10, 7, 10, 15,
  // #554–#563: Darumaka..Cofagrigus
  6, 13, 10, 3, 14, 6, 11, 14, 5, 17,
  // #564–#573: Tirtouga..Cinccino
  7, 12, 5, 14, 6, 19, 7, 16, 4, 5,
  // #574–#583: Gothita..Vanillish
  4, 7, 15, 3, 6, 10, 5, 13, 4, 11,
  // #584–#593: Vanilluxe..Jellicent
  13, 6, 19, 4, 5, 10, 2, 6, 12, 22,
  // #594–#603: Alomomola..Klinklang
  12, 1, 8, 6, 10, 3, 6, 6, 2, 12,
  // #604–#613: Eelektross..Cubchoo
  21, 5, 10, 3, 6, 10, 6, 10, 18, 5,
  // #614–#623: Beartic..Golurk
  26, 11, 4, 8, 7, 9, 14, 16, 10, 28,
  // #624–#633: Pawniard..Deino
  5, 16, 16, 5, 15, 5, 12, 14, 3, 8,
  // #634–#649: Zweilous..Genesect
  14, 18, 11, 16, 21, 19, 20, 15, 15, 32, 29, 15, 30, 14, 6, 15,

  // #650–#659: Chespin..Bunnelby
  4, 7, 16, 4, 10, 15, 3, 6, 15, 4,
  // #660–#669: Diggersby..Flabébé
  10, 3, 7, 12, 3, 3, 12, 6, 15, 1,
  // #670–#679: Floette..Honedge
  2, 11, 9, 17, 6, 21, 12, 3, 6, 8,
  // #680–#689: Doublade..Barbaracle
  8, 17, 2, 8, 4, 8, 4, 15, 5, 13,
  // #690–#699: Skrelp..Aurorus
  5, 18, 5, 13, 5, 10, 8, 25, 13, 27,
  // #700–#709: Sylveon..Trevenant
  10, 8, 2, 3, 3, 8, 20, 2, 4, 15,
  // #710–#721: Pumpkaboo..Volcanion
  4, 9, 10, 20, 5, 15, 30, 58, 50, 7, 5, 17,

  // #722–#731: Rowlet..Pikipek
  3, 7, 16, 4, 7, 18, 4, 6, 18, 3,
  // #732–#741: Trumbeak..Oricorio
  6, 11, 4, 7, 4, 5, 15, 6, 17, 6,
  // #742–#751: Cutiefly..Dewpider
  1, 2, 5, 8, 2, 4, 7, 10, 25, 3,
  // #752–#761: Araquanid..Bounsweet
  18, 3, 9, 2, 10, 6, 12, 5, 21, 3,
  // #762–#771: Steenee..Pyukumuku
  7, 12, 1, 15, 20, 5, 20, 5, 13, 3,
  // #772–#781: Type: Null..Dhelmise
  19, 23, 3, 4, 20, 3, 2, 9, 30, 39,
  // #782–#791: Jangmo-o..Solgaleo
  6, 12, 16, 18, 12, 19, 13, 2, 1, 34,
  // #792–#809: Lunala..Melmetal
  40, 12, 24, 18, 38, 92, 3, 55, 24, 10, 7, 6, 36, 55, 18, 15, 2, 25,
];

// Visual stature overrides (in decimeters) using common-sense physical presence:
// - Elongated/serpentine species measured snout-to-tail in Pokédex are normalized to standing/coiled stature
//   so e.g. Ekans or Dunsparce never towers over Charizard or Primeape.
// - Ultra-bulky/heavyweights or winged titans keep commanding presence.
const VISUAL_STATURE_DM_OVERRIDES: Record<number, number> = {
  // Serpentine / Coiled / Long-bodied adjustments
  23: 6,    // Ekans (coiled ground snake, bigger than Caterpie/Rattata, much smaller than Charizard)
  24: 13,   // Arbok (rearing cobra)
  95: 28,   // Onix (massive rock serpent)
  130: 27,  // Gyarados (towering sea dragon, larger than Charizard)
  147: 7,   // Dratini (small coiled dragon)
  148: 13,  // Dragonair (sleek mid-stage dragon, strictly smaller than Dragonite 22dm)
  161: 6,   // Sentret
  162: 9,   // Furret (slim standing ferret, smaller than Ursaring/Charizard)
  206: 6,   // Dunsparce (plump ground snake)
  208: 31,  // Steelix (colossal iron serpent, larger than Onix)
  321: 38,  // Wailord (colossal blue whale)
  336: 11,  // Seviper (coiled viper, balanced with Zangoose)
  350: 21,  // Milotic (tall coiled sea serpent)
  367: 10,  // Huntail
  368: 10,  // Gorebyss
  384: 34,  // Rayquaza (colossal sky dragon)
  469: 13,  // Yanmega (large dragonfly, smaller than Charizard)
  497: 16,  // Serperior (matched to Unova starter trio)
  545: 17,  // Scolipede
  604: 14,  // Eelektross
  718: 28,  // Zygarde
  796: 25,  // Xurkitree
  797: 33,  // Celesteela
  799: 32,  // Guzzlord
  805: 30,  // Stakataka

  // Heavy / Wide-bodied & Winged Titan stature balance
  6: 18,    // Charizard (commanding dragon stance)
  9: 17,    // Blastoise (armored cannon tortoise)
  76: 16,   // Golem (heavy boulíder body)
  92: 9,    // Gastly (gas orb core shouldn't eclipse medium Pokémon)
  93: 13,   // Haunter
  94: 15,   // Gengar
  112: 19,  // Rhydon
  143: 24,  // Snorlax (massive bulky giant)
  249: 32,  // Lugia
  250: 30,  // Ho-Oh
  382: 29,  // Kyogre
  383: 32,  // Groudon
  483: 32,  // Dialga
  484: 29,  // Palkia
  487: 32,  // Giratina
  493: 28,  // Arceus
  643: 28,  // Reshiram
  644: 28,  // Zekrom
  717: 31,  // Yveltal
  781: 24,  // Dhelmise
  791: 29,  // Solgaleo
  792: 30,  // Lunala
};

export function getPokemonRawHeightMeters(speciesId: number): number {
  const idx = Math.floor(speciesId) - 1;
  const dm = CANONICAL_HEIGHT_DM_1_TO_809[idx];
  return (dm && dm > 0 ? dm : 10) / 10;
}

export function getPokemonVisualHeightMeters(speciesId: number): number {
  const id = Math.floor(speciesId);
  const override = VISUAL_STATURE_DM_OVERRIDES[id];
  if (override && override > 0) return override / 10;
  return getPokemonRawHeightMeters(id);
}

/**
 * Deterministic battle scale multiplier relative to a baseline ~1.7m fully-evolved Pokémon (1.0x).
 * - Tiny (~0.1m–0.3m, Joltik/Caterpie/Rattata): 0.40x – 0.52x
 * - Small (~0.4m–0.7m, Pikachu/Charmander/Bulbasaur): 0.57x – 0.69x
 * - Medium (~1.0m–1.3m, Charmeleon/Wartortle/Lucario): 0.79x – 0.89x
 * - Large (~1.6m–2.1m, Blastoise/Charizard/Venusaur/Tyranitar): 0.98x – 1.09x
 * - Towering / Colossal (2.4m+, Snorlax/Gyarados/Onix/Rayquaza/Wailord): 1.15x – 1.36x
 */
export function getBattleSpeciesScale(speciesId: number, mega = false): number {
  const h = Math.max(0.1, Math.min(3.8, getPokemonVisualHeightMeters(speciesId)));
  const raw = 0.24 + 0.76 * Math.pow(h / 1.75, 0.56);
  const megaBoost = mega ? 1.07 : 1;
  return Math.max(0.40, Math.min(1.36, raw * megaBoost));
}

/**
 * Target opaque visual height/span in pixels for the overworld follower Pokémon
 * on a 44px tile grid (where the trainer is ~38px tall).
 * - Tiny (Rattata/Pikachu): 24–27px (clearly smaller than the trainer)
 * - Medium (Charmeleon/Ivysaur): 34–35px
 * - Large (Charizard/Venusaur/Snorlax): 40–45px (visibly larger than the trainer)
 * - Colossal (Onix/Gyarados/Wailord): 47–50px
 */
export function getOverworldFollowerSizePx(speciesId: number): number {
  const h = Math.max(0.1, Math.min(3.8, getPokemonVisualHeightMeters(speciesId)));
  const px = 16 + 24 * Math.pow(h / 1.75, 0.54);
  return Math.round(Math.max(20, Math.min(50, px)));
}

/**
 * Proportionally scales the 3D battle pedestal width so tiny Pokémon sit on sleek compact
 * platforms while heavy/giant Pokémon stand on wide, grounded platforms.
 */
export function getBattlePlatformWidth(baseBoxSize: number, speciesId: number, mega = false): number {
  const scale = getBattleSpeciesScale(speciesId, mega);
  const factor = Math.max(0.76, Math.min(1.26, 0.56 + scale * 0.62));
  return Math.round(baseBoxSize * factor);
}
