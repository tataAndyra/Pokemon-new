/**
 * Mega Stones — 34 pedras específicas, uma para cada Pokémon que Mega Evolui.
 * Nada genérico: cada pedra só funciona com o seu Pokémon.
 *
 * Fontes de obtenção (interessantes, com progressão):
 *  - 'gym'    → recompensa de líder de ginásio (história)
 *  - 'boss'   → drop de chefe lendário
 *  - 'quest'  → recompensa de quest/missão
 *  - 'hidden' → item oculto em local específico do mapa
 *  - 'drop'   → drop raro de selvagem específica
 *  - 'frontier' → prêmio da Battle Frontier / torneio
 */

export type MegaStoneSource = 'gym' | 'boss' | 'quest' | 'hidden' | 'drop' | 'frontier';

export interface MegaStoneDef {
  /** id canônico do item (chave normalizada sem espaços/traços) */
  id: string;
  /** nome exibido */
  name: string;
  /** speciesId do Pokémon que pode usar esta pedra */
  speciesId: number;
  /** nome do Pokémon */
  pokemon: string;
  /** tipo primário do Pokémon (para cor do ícone) */
  primaryType: string;
  /** como obter */
  source: MegaStoneSource;
  /** descrição exibida no inventário / bag */
  description: string;
  /** emoji fallback (o ícone real é SVG em ItemIcon.tsx) */
  icon: string;
}

// ---------------------------------------------------------------------------
// Cores por tipo (para o ícone SVG)
// ---------------------------------------------------------------------------
export const MEGA_TYPE_COLORS: Record<string, { main: string; light: string; dark: string }> = {
  Grass:     { main: '#22c55e', light: '#bbf7d0', dark: '#14532d' },
  Fire:      { main: '#ef4444', light: '#fca5a5', dark: '#7f1d1d' },
  Water:     { main: '#3b82f6', light: '#93c5fd', dark: '#1e3a8a' },
  Electric:  { main: '#eab308', light: '#fef08a', dark: '#854d0e' },
  Psychic:   { main: '#a855f7', light: '#e9d5ff', dark: '#4c1d95' },
  Ice:       { main: '#06b6d4', light: '#a5f3fc', dark: '#164e63' },
  Dragon:    { main: '#6366f1', light: '#c7d2fe', dark: '#312e81' },
  Dark:      { main: '#475569', light: '#cbd5e1', dark: '#0f172a' },
  Fairy:     { main: '#ec4899', light: '#fbcfe8', dark: '#831843' },
  Normal:    { main: '#94a3b8', light: '#e2e8f0', dark: '#334155' },
  Fighting:  { main: '#dc2626', light: '#fca5a5', dark: '#7f1d1d' },
  Flying:    { main: '#0ea5e9', light: '#bae6fd', dark: '#0c4a6e' },
  Poison:    { main: '#a855f7', light: '#e9d5ff', dark: '#581c87' },
  Ground:    { main: '#d97706', light: '#fde68a', dark: '#78350f' },
  Rock:      { main: '#a8a29e', light: '#e7e5e4', dark: '#44403c' },
  Bug:       { main: '#84cc16', light: '#d9f99d', dark: '#3f6212' },
  Ghost:     { main: '#6d28d9', light: '#c4b5fd', dark: '#2e1065' },
  Steel:     { main: '#64748b', light: '#cbd5e1', dark: '#1e293b' },
};

// ---------------------------------------------------------------------------
// As 34 Mega Stones
// ---------------------------------------------------------------------------
export const MEGA_STONES: MegaStoneDef[] = [
  // === KANTO (Gen 1) ===
  { id: 'venusaurite',     name: 'Venusaurite',     speciesId: 3,   pokemon: 'Venusaur',     primaryType: 'Grass',   source: 'quest',   description: 'Pedra Mega de Venusaur · Obtenha do Prof. Oak ao completar 10 entradas da Pokédex de Kanto.', icon: '🌿' },
  { id: 'charizarditex',   name: 'Charizardite X',  speciesId: 6,   pokemon: 'Charizard',    primaryType: 'Fire',    source: 'gym',     description: 'Pedra Mega de Charizard (forma X) · Recompensa de Blaine, Líder do Ginásio de Cinnabar (Fogo).', icon: '🔥' },
  { id: 'charizarditey',   name: 'Charizardite Y',  speciesId: 6,   pokemon: 'Charizard',    primaryType: 'Fire',    source: 'gym',     description: 'Pedra Mega de Charizard (forma Y) · Recompensa de Blaine, Líder do Ginásio de Cinnabar (Fogo).', icon: '🌞' },
  { id: 'blastoisinite',   name: 'Blastoisinite',   speciesId: 9,   pokemon: 'Blastoise',    primaryType: 'Water',   source: 'gym',     description: 'Pedra Mega de Blastoise · Recompensa de Misty, Líder do Ginásio de Cerulean (Água).', icon: '💧' },
  { id: 'beedrillite',     name: 'Beedrillite',     speciesId: 15,  pokemon: 'Beedrill',     primaryType: 'Bug',     source: 'hidden',  description: 'Pedra Mega de Beedrill · Escondida na Floresta Viridian, perto da árvore oca.', icon: '🐝' },
  { id: 'pidgeotite',      name: 'Pidgeotite',      speciesId: 18,  pokemon: 'Pidgeot',      primaryType: 'Flying',  source: 'hidden',  description: 'Pedra Mega de Pidgeot · Escondida no telhado do Centro Pokémon de Viridian City.', icon: '🪶' },
  { id: 'alakazite',       name: 'Alakazite',       speciesId: 65,  pokemon: 'Alakazam',     primaryType: 'Psychic', source: 'gym',     description: 'Pedra Mega de Alakazam · Recompensa de Sabrina, Líder do Ginásio de Saffron (Psíquico).', icon: '🔮' },
  { id: 'slowbronite',     name: 'Slowbronite',     speciesId: 80,  pokemon: 'Slowbro',      primaryType: 'Water',   source: 'hidden',  description: 'Pedra Mega de Slowbro · Escondida na Ilha Cinnabar, perto do laboratório do Dr. Fuji.', icon: '🐌' },
  { id: 'gengarite',       name: 'Gengarite',       speciesId: 94,  pokemon: 'Gengar',       primaryType: 'Ghost',   source: 'gym',     description: 'Pedra Mega de Gengar · Recompensa de Koga, Líder do Ginásio de Fuchsia (Veneno).', icon: '👻' },
  { id: 'kangaskhanite',   name: 'Kangaskhanite',   speciesId: 115, pokemon: 'Kangaskhan',   primaryType: 'Normal',  source: 'quest',   description: 'Pedra Mega de Kangaskhan · Recompensa da quest "Mãe e Filhote" na Rota 12.', icon: '🦘' },
  { id: 'pinsirite',       name: 'Pinsirite',       speciesId: 127, pokemon: 'Pinsir',       primaryType: 'Bug',     source: 'hidden',  description: 'Pedra Mega de Pinsir · Escondida na Floresta Viridian, embaixo da árvore grande.', icon: '🐛' },
  { id: 'gyaradosite',     name: 'Gyaradosite',     speciesId: 130, pokemon: 'Gyarados',     primaryType: 'Water',   source: 'boss',    description: 'Pedra Mega de Gyarados · Drop do chefe Gyarados na Caverna Cerulean (derrota-o em batalha).', icon: '🌊' },
  { id: 'aerodactylite',   name: 'Aerodactylite',   speciesId: 142, pokemon: 'Aerodactyl',   primaryType: 'Rock',    source: 'hidden',  description: 'Pedra Mega de Aerodactyl · Escondida no Museu de Pewter, atrás do fóssil antigo.', icon: '🪨' },
  { id: 'mewtwonitey',     name: 'Mewtwonite Y',    speciesId: 150, pokemon: 'Mewtwo',       primaryType: 'Psychic', source: 'boss',    description: 'Pedra Mega de Mewtwo (forma Y) · Drop do chefe Mewtwo no fundo da Caverna Cerulean.', icon: '✨' },
  { id: 'mewtwonitex',     name: 'Mewtwonite X',    speciesId: 150, pokemon: 'Mewtwo',       primaryType: 'Psychic', source: 'boss',    description: 'Pedra Mega de Mewtwo (forma X) · Drop do chefe Mewtwo no fundo da Caverna Cerulean.', icon: '✨' },

  // === JOHTO (Gen 2) ===
  { id: 'ampharosite',     name: 'Ampharosite',     speciesId: 181, pokemon: 'Ampharos',     primaryType: 'Electric',source: 'hidden',  description: 'Pedra Mega de Ampharos · Escondida na Torre Olivine, no último andar.', icon: '⚡' },
  { id: 'heracrossite',    name: 'Heracrossite',    speciesId: 214, pokemon: 'Heracross',    primaryType: 'Bug',     source: 'drop',    description: 'Pedra Mega de Heracross · Drop raro de selvagens Heracross na Rota 33 (1%).', icon: '🪲' },
  { id: 'steelixite',      name: 'Steelixite',      speciesId: 208, pokemon: 'Steelix',      primaryType: 'Steel',   source: 'hidden',  description: 'Pedra Mega de Steelix · Escondida na Ilha de Ferro (Iron Island), sala secreta.', icon: '⚙️' },
  { id: 'scizorite',       name: 'Scizorite',       speciesId: 212, pokemon: 'Scizor',       primaryType: 'Bug',     source: 'quest',   description: 'Pedra Mega de Scizor · Recompensa da quest "Metal e inseto" de Kurt em Azalea Town.', icon: '🗡️' },
  { id: 'houndoomite',     name: 'Houndoomite',     speciesId: 229, pokemon: 'Houndoom',     primaryType: 'Dark',    source: 'drop',    description: 'Pedra Mega de Houndoom · Drop raro de selvagens Houndoom na Rota 17 (1% de chance).', icon: '🔥' },
  { id: 'tyranitarite',    name: 'Tyranitarite',    speciesId: 248, pokemon: 'Tyranitar',    primaryType: 'Rock',    source: 'quest',   description: 'Pedra Mega de Tyranitar · Recompensa do Mestre Dragão em Blackthorn City.', icon: '🐉' },

  // === HOENN (Gen 3) ===
  { id: 'sceptilite',      name: 'Sceptilite',      speciesId: 254, pokemon: 'Sceptile',     primaryType: 'Grass',   source: 'quest',   description: 'Pedra Mega de Sceptile · Recompensa do Prof. Birch ao completar a pesquisa em Hoenn.', icon: '🌿' },
  { id: 'blazikenite',     name: 'Blazikenite',     speciesId: 257, pokemon: 'Blaziken',     primaryType: 'Fire',    source: 'quest',   description: 'Pedra Mega de Blaziken · Recompensa de Steven Stone após a batalha no Meteor Falls.', icon: '🔥' },
  { id: 'swampertite',     name: 'Swampertite',     speciesId: 260, pokemon: 'Swampert',     primaryType: 'Water',   source: 'quest',   description: 'Pedra Mega de Swampert · Recompensa de Wallace na Cidade de Sootopolis.', icon: '💧' },
  { id: 'gardevoirite',    name: 'Gardevoirite',    speciesId: 282, pokemon: 'Gardevoir',    primaryType: 'Psychic', source: 'quest',   description: 'Pedra Mega de Gardevoir · Recompensa de Wally após a batalha no Victory Road.', icon: '🔮' },
  { id: 'sableynite',      name: 'Sableynite',      speciesId: 302, pokemon: 'Sableye',      primaryType: 'Dark',    source: 'drop',    description: 'Pedra Mega de Sableye · Drop raro de selvagens Sableye na Caverna Granite (2%).', icon: '👻' },
  { id: 'mawilite',        name: 'Mawilite',        speciesId: 303, pokemon: 'Mawile',       primaryType: 'Steel',   source: 'drop',    description: 'Pedra Mega de Mawile · Drop raro de selvagens Mawile na Caverna Granite (2%).', icon: '🪭' },
  { id: 'aggronite',       name: 'Aggronite',       speciesId: 306, pokemon: 'Aggron',       primaryType: 'Steel',   source: 'drop',    description: 'Pedra Mega de Aggron · Drop raro de selvagens Aggron na Rota 112 (1%).', icon: '⚙️' },
  { id: 'medichamite',     name: 'Medichamite',     speciesId: 308, pokemon: 'Medicham',     primaryType: 'Fighting',source: 'drop',    description: 'Pedra Mega de Medicham · Drop raro de selvagens Medicham na Rota 108 (2%).', icon: '🥊' },
  { id: 'manectrite',      name: 'Manectrite',      speciesId: 310, pokemon: 'Manectric',    primaryType: 'Electric',source: 'drop',    description: 'Pedra Mega de Manectric · Drop raro de selvagens Manectric na Rota 123 (1%).', icon: '⚡' },
  { id: 'sharpedonite',    name: 'Sharpedonite',    speciesId: 319, pokemon: 'Sharpedo',     primaryType: 'Water',   source: 'drop',    description: 'Pedra Mega de Sharpedo · Drop raro de selvagens Sharpedo na Rota 118 com Surf (1%).', icon: '🦈' },
  { id: 'cameruptite',     name: 'Cameruptite',     speciesId: 323, pokemon: 'Camerupt',     primaryType: 'Fire',    source: 'drop',    description: 'Pedra Mega de Camerupt · Drop raro de selvagens Camerupt no Monte Chimney (1%).', icon: '🌋' },
  { id: 'altarianite',     name: 'Altarianite',     speciesId: 334, pokemon: 'Altaria',      primaryType: 'Dragon',  source: 'drop',    description: 'Pedra Mega de Altaria · Drop raro de selvagens Altaria na Rota 120 (1%).', icon: '🐉' },
  { id: 'banettite',       name: 'Banettite',       speciesId: 354, pokemon: 'Banette',      primaryType: 'Ghost',   source: 'drop',    description: 'Pedra Mega de Banette · Drop raro de selvagens Banette na Torre Pyre (2%).', icon: '👻' },
  { id: 'absolite',        name: 'Absolite',        speciesId: 359, pokemon: 'Absol',        primaryType: 'Dark',    source: 'drop',    description: 'Pedra Mega de Absol · Drop raro de selvagens Absol na Rota 120 com chuva (1%).', icon: '🌙' },
  { id: 'glalitite',       name: 'Glalitite',       speciesId: 362, pokemon: 'Glalie',       primaryType: 'Ice',     source: 'drop',    description: 'Pedra Mega de Glalie · Drop raro de selvagens Glalie na Caverna Shoal (1%).', icon: '❄️' },
  { id: 'salamencite',     name: 'Salamencite',     speciesId: 373, pokemon: 'Salamence',    primaryType: 'Dragon',  source: 'boss',    description: 'Pedra Mega de Salamence · Drop do chefe Salamence no topo do Monte Silver (Victory Road).', icon: '🐉' },
  { id: 'metagrossite',    name: 'Metagrossite',    speciesId: 376, pokemon: 'Metagross',    primaryType: 'Steel',   source: 'boss',    description: 'Pedra Mega de Metagross · Drop do chefe Metagross no Meteor Falls (após Steven).', icon: '⚙️' },
  { id: 'latiosite',       name: 'Latiosite',       speciesId: 380, pokemon: 'Latios',       primaryType: 'Dragon',  source: 'boss',    description: 'Pedra Mega de Latios · Drop do chefe Latios no topo da Sky Pillar.', icon: '🛸' },
  { id: 'latiasite',       name: 'Latiasite',       speciesId: 381, pokemon: 'Latias',       primaryType: 'Dragon',  source: 'boss',    description: 'Pedra Mega de Latias · Drop da chefe Latias no topo da Sky Pillar.', icon: '🛸' },
  { id: 'rayquazite',      name: 'Rayquazite',      speciesId: 384, pokemon: 'Rayquaza',     primaryType: 'Dragon',  source: 'boss',    description: 'Pedra Mega de Rayquaza · Drop do chefe Rayquaza no topo da Sky Pillar (requer 8 insígnias).', icon: '🌈' },

  // === SINNOH (Gen 4) ===
  { id: 'garchompite',     name: 'Garchompite',     speciesId: 445, pokemon: 'Garchomp',     primaryType: 'Dragon',  source: 'boss',    description: 'Pedra Mega de Garchomp · Drop do chefe Garchomp no Victory Road de Sinnoh.', icon: '🐉' },
  { id: 'lucarionite',     name: 'Lucarionite',     speciesId: 448, pokemon: 'Lucario',      primaryType: 'Fighting',source: 'frontier',description: 'Pedra Mega de Lucario · Prêmio da Battle Frontier (derrote o Frontier Brain).', icon: '🥊' },
  { id: 'galladite',       name: 'Galladite',       speciesId: 475, pokemon: 'Gallade',      primaryType: 'Psychic', source: 'drop',    description: 'Pedra Mega de Gallade · Drop raro de selvagens Gallade no Ramanas Park (1%).', icon: '⚔️' },
  { id: 'lopunnyite',      name: 'Lopunnyite',      speciesId: 428, pokemon: 'Lopunny',      primaryType: 'Normal',  source: 'drop',    description: 'Pedra Mega de Lopunny · Drop raro de selvagens Lopunny na Rota 210 (1%).', icon: '🐰' },
  { id: 'abomasnowite',    name: 'Abomasnowite',    speciesId: 460, pokemon: 'Abomasnow',    primaryType: 'Grass',   source: 'boss',    description: 'Pedra Mega de Abomasnow · Drop do chefe Abomasnow no Lago do Norte (Lake Acuity).', icon: '🌲' },

  // === UNOVA (Gen 5) ===
  { id: 'audinite',        name: 'Audinite',        speciesId: 531, pokemon: 'Audino',       primaryType: 'Normal',  source: 'hidden',  description: 'Pedra Mega de Audino · Escondida nas Ruínas de Alph, na ala leste.', icon: '👂' },

  // === KALOS (Gen 6) ===
  { id: 'diancite',        name: 'Diancite',        speciesId: 719, pokemon: 'Diancie',      primaryType: 'Rock',    source: 'boss',    description: 'Pedra Mega de Diancie · Drop da chefe Diancie no labirinto rochoso de Kalos.', icon: '💎' },
];

// ---------------------------------------------------------------------------
// Index helpers
// ---------------------------------------------------------------------------
export const MEGA_STONES_BY_ID: Record<string, MegaStoneDef> = Object.fromEntries(
  MEGA_STONES.map((s) => [s.id, s])
);

/** speciesId → ids das Mega Stones válidas (ex: 6 → ['charizarditex', 'charizarditey']) */
export const MEGA_STONES_FOR_SPECIES: Record<number, string[]> = (() => {
  const map: Record<number, string[]> = {};
  for (const s of MEGA_STONES) {
    if (!map[s.speciesId]) map[s.speciesId] = [];
    map[s.speciesId].push(s.id);
  }
  return map;
})();

/** speciesId → id da primeira Mega Stone (compatibilidade) */
export const MEGA_STONE_FOR_SPECIES: Record<number, string> = Object.fromEntries(
  MEGA_STONES.map((s) => [s.speciesId, s.id])
);

/** Set de todos os ids de Mega Stone (para lookup rápido) */
export const MEGA_STONE_IDS: Set<string> = new Set(MEGA_STONES.map((s) => s.id));

/** Cores do ícone SVG por mega stone id */
export function megaStoneColors(stoneId: string): { main: string; light: string; dark: string } {
  const def = MEGA_STONES_BY_ID[stoneId];
  const type = def?.primaryType || 'Psychic';
  return MEGA_TYPE_COLORS[type] || MEGA_TYPE_COLORS.Psychic;
}
