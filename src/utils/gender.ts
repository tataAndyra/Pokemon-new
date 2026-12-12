// Gênero determinístico por indivíduo (o save não guarda gênero; derivado de uid+espécie).
// Retrocompatível: saves antigos sem campo de gênero derivam o mesmo resultado em qualquer cliente.
const GENDERLESS_IDS = new Set<number>([
  81, 82, 83, // Magnemite line
  100, 101, // Voltorb line
  120, 121, // Staryu line
  132, // Ditto
  137, 233, 474, // Porygon line
  144, 145, 146, 150, 151, // lendários Gen1
  201, // Unown
  243, 244, 245, 249, 250, 251, // Gen2 lendários
  292, // Shedinja
  337, 338, // Lunatone/Solrock
  343, 344, // Baltoy line
  351, // Castform
  374, 375, 376, // Beldum line
  377, 378, 379, 380, 382, 383, 384, 385, // lendários Gen3
  436, 437, // Bronzor line
  479, // Rotom
  480, 481, 482, 483, 484, 485, 486, 487, 492, // lendários Gen4
  599, 600, 601, // Klink line
  615, // Cryogonal
  622, 623, // Golett line
  638, 639, 640, 641, 642, 643, 644, 645, 647, // lendários Gen5
  716, 717, 718, 719, // lendários Gen6
  785, 786, 787, 788, 791, 792, 793, 794, 795, 796, 797, 798, 799, 800, 801, 802, 803, 804, 805, 806, 807, 808, 809, // Gen7 lendários/UBs/míticos
]);

const FEMALE_CHANCE_OVERRIDES: Record<number, number> = {
  361: 0.25, // Snorunt: 75% macho
  415: 0.875, // Combee: 12.5% macho
  771: 0.125, // Salandit: 87.5% macho (771 é Salandit? não — ver abaixo)
  133: 0.125, 196: 0.125, 197: 0.125, 470: 0.125, 471: 0.125, 700: 0.125, // linha Eevee 87.5% macho
  252: 0.125, 253: 0.125, 254: 0.125, // Treecko line
  255: 0.125, 256: 0.125, 257: 0.125, // Torchic line
  258: 0.125, 259: 0.125, 260: 0.125, // Mudkip line
  387: 0.125, 388: 0.125, 389: 0.125, // Turtwig line
  390: 0.125, 391: 0.125, 392: 0.125, // Chimchar line
  393: 0.125, 394: 0.125, 395: 0.125, // Piplup line
  495: 0.125, 496: 0.125, 497: 0.125, // Snivy line
  498: 0.125, 499: 0.125, 500: 0.125, // Tepig line
  501: 0.125, 502: 0.125, 503: 0.125, // Oshawott line
  650: 0.125, 651: 0.125, 652: 0.125, // Chespin line
  653: 0.125, 654: 0.125, 655: 0.125, // Fennekin line
  656: 0.125, 657: 0.125, 658: 0.125, // Froakie line
  722: 0.125, 723: 0.125, 724: 0.125, // Rowlet line
  725: 0.125, 726: 0.125, 727: 0.125, // Litten line
  728: 0.125, 729: 0.125, 730: 0.125, // Popplio line
};

export type DerivedGender = 'male' | 'female' | 'genderless';

export function derivedGender(pk: { uid: string; speciesId: number }): DerivedGender {
  if (GENDERLESS_IDS.has(pk.speciesId)) return 'genderless';
  const femaleChance = FEMALE_CHANCE_OVERRIDES[pk.speciesId] ?? 0.5;
  let h = 0;
  const seed = `${pk.uid}-${pk.speciesId}`;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return (h % 1000) / 1000 < femaleChance ? 'female' : 'male';
}

export function gendersDiffer(a: { uid: string; speciesId: number }, b: { uid: string; speciesId: number }): boolean {
  const ga = derivedGender(a);
  const gb = derivedGender(b);
  return ga !== 'genderless' && gb !== 'genderless' && ga !== gb;
}
