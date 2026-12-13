import { readFileSync, writeFileSync } from 'fs';

const PATH = 'src/data/pokemonData.ts';
let src = readFileSync(PATH, 'utf8');
const ANCHOR = '\n];\n\nexport const REGION_LABELS';
const ai = src.indexOf(ANCHOR);
if (ai < 0) throw new Error('INITIAL_ITEMS anchor');

const ENTRIES: string[] = [
  // Néctares do Oricorio (Gen7)
  `  { id: 'nectarred', name: 'Red Nectar', category: 'rare', rarity: 'uncommon', source: 'mart', minBadges: 0, description: 'Néctar de flor vermelha · Oricorio vira o estilo Baile (base).', price: 2000, icon: '🌺', count: 0 },`,
  `  { id: 'nectaryellow', name: 'Yellow Nectar', category: 'rare', rarity: 'uncommon', source: 'mart', minBadges: 0, description: 'Néctar de flor amarela · Oricorio vira Pom-Pom (Elétrico/Voador).', price: 2000, icon: '🌼', count: 0 },`,
  `  { id: 'nectarpink', name: 'Pink Nectar', category: 'rare', rarity: 'uncommon', source: 'mart', minBadges: 0, description: "Néctar de flor rosa · Oricorio vira Pa'u (Psíquico/Voador).", price: 2000, icon: '🌸', count: 0 },`,
  `  { id: 'nectarpurple', name: 'Purple Nectar', category: 'rare', rarity: 'uncommon', source: 'mart', minBadges: 0, description: 'Néctar de flor roxa · Oricorio vira Sensu (Fantasma/Voador).', price: 2000, icon: '🌷', count: 0 },`,
  // Aparelhos do Rotom (Gen7)
  `  { id: 'rotomheat', name: 'Aparelho Rotom · Heat', category: 'rare', rarity: 'rare', source: 'mart', minBadges: 2, description: 'Micro-ondas portátil · Rotom vira Heat (Elétrico/Fogo). Não consome ao usar.', price: 5000, icon: '🔥', count: 0 },`,
  `  { id: 'rotomwash', name: 'Aparelho Rotom · Wash', category: 'rare', rarity: 'rare', source: 'mart', minBadges: 2, description: 'Máquina de lavar portátil · Rotom vira Wash (Elétrico/Água). Não consome ao usar.', price: 5000, icon: '💧', count: 0 },`,
  `  { id: 'rotomfrost', name: 'Aparelho Rotom · Frost', category: 'rare', rarity: 'rare', source: 'mart', minBadges: 2, description: 'Geladeira portátil · Rotom vira Frost (Elétrico/Gelo). Não consome ao usar.', price: 5000, icon: '❄️', count: 0 },`,
  `  { id: 'rotomfan', name: 'Aparelho Rotom · Fan', category: 'rare', rarity: 'rare', source: 'mart', minBadges: 2, description: 'Ventilador portátil · Rotom vira Fan (Elétrico/Voador). Não consome ao usar.', price: 5000, icon: '🌀', count: 0 },`,
  `  { id: 'rotommow', name: 'Aparelho Rotom · Mow', category: 'rare', rarity: 'rare', source: 'mart', minBadges: 2, description: 'Cortador de grama portátil · Rotom vira Mow (Elétrico/Planta). Não consome ao usar.', price: 5000, icon: '🍃', count: 0 },`,
  // Itens de forma
  `  { id: 'gracidea', name: 'Gracidea', category: 'rare', rarity: 'epic', source: 'reward', description: 'Flor mística · Shaymin vira Sky Form (Planta/Voador). Consumida ao usar.', price: 0, icon: '🌼', count: 0 },`,
  `  { id: 'revealmirror', name: 'Reveal Mirror', category: 'rare', rarity: 'epic', source: 'gems', description: 'Espelho da verdade · Alterna Tornadus/Thundurus/Landorus entre Incarnate e Therian. Não consome.', price: 0, gemPrice: 120, icon: '🪞', count: 0 },`,
  `  { id: 'zygardecube', name: 'Zygarde Cube', category: 'rare', rarity: 'legendary', source: 'gems', description: 'Cubo de Zygarde · Alterna Zygarde entre 50% e 10%. Não consome.', price: 0, gemPrice: 160, icon: '🟩', count: 0 },`,
  `  { id: 'griseousorb', name: 'Griseous Orb', category: 'held', rarity: 'epic', source: 'gems', description: 'Item Equipável · Giratina segurando vira Origin Form (Fantasma/Dragão, Levitate).', price: 0, gemPrice: 150, icon: '🔮', count: 0 },`,
  `  { id: 'sandycloak', name: 'Sandy Cloak', category: 'held', rarity: 'uncommon', source: 'mart', minBadges: 1, description: 'Item Equipável · Wormadam segurando vira Sandy Cloak (Inseto/Terrestre).', price: 2500, icon: '🏖️', count: 0 },`,
  `  { id: 'trashcloak', name: 'Trash Cloak', category: 'held', rarity: 'uncommon', source: 'mart', minBadges: 1, description: 'Item Equipável · Wormadam segurando vira Trash Cloak (Inseto/Aço).', price: 2500, icon: '🗑️', count: 0 },`,
  `  { id: 'mysterybox', name: 'Mystery Box', category: 'rare', rarity: 'legendary', source: 'gems', description: 'Caixa misteriosa · Abrir atrai um Meltan selvagem para a equipe.', price: 0, gemPrice: 100, icon: '📦', count: 0 },`,
];
const CRYSTALS: [string, string, string][] = [
  ['primariumz', 'Primarium Z', 'Oceanic Operetta (Primarina)'], ['inciniumz', 'Incinium Z', 'Malicious Moonsault (Incineroar)'],
  ['deciduimz', 'Decidium Z', 'Sinister Arrow Raid (Decidueye)'], ['snorlaziumz', 'Snorlazium Z', 'Pulverizing Pancake (Snorlax)'],
  ['pikashuniumz', 'Pikashunium Z', '10,000,000 Volt Thunderbolt (Pikachu)'], ['eeveeiumz', 'Eeveeium Z', 'Extreme Evoboost (Eevee)'],
  ['mimikiumz', 'Mimikium Z', "Let's Snuggle Forever (Mimikyu)"], ['marshadiumz', 'Marshadium Z', 'Soul-Stealing 7-Star Strike (Marshadow)'],
  ['kommoniumz', 'Kommonium Z', 'Clangorous Soulblaze (Kommo-o)'], ['lycaniumz', 'Lycanium Z', 'Splintered Stormshards (Lycanroc)'],
  ['aloraichiumz', 'Aloraichium Z', 'Stoked Sparksurfer (Raichu de Alola)'], ['tapinsertz', 'Tapunium Z', 'Guardian of Alola (Tapus)'],
  ['mewniumz', 'Mewnium Z', 'Genesis Supernova (Mew)'], ['solganiumz', 'Solganium Z', 'Searing Sunraze Smash (Solgaleo/Dusk Mane)'],
  ['lunaliumz', 'Lunalium Z', 'Menacing Moonraze Maelstrom (Lunala/Dawn Wings)'],
  ['genesectz', 'Genesect Z', 'Ac-Zincerate (Genesect)'],
];
for (const [id, name, zmove] of CRYSTALS) {
  const fixedId = id === 'tapinsertz' ? 'tapuniumz' : id;
  ENTRIES.push(`  { id: '${fixedId}', name: '${name}', category: 'held', rarity: 'epic', source: 'gems', description: 'Cristal Z exclusivo · Libera ${zmove} em batalha.', price: 0, gemPrice: 120, icon: '💎', count: 0 },`);
}
const MEM_TYPES: [string, string, string][] = [
  ['normalmemory', 'Normal', '⚪'], ['firememory', 'Fire', '🔥'], ['watermemory', 'Water', '💧'],
  ['electricmemory', 'Electric', '⚡'], ['grassmemory', 'Grass', '🍃'], ['icememory', 'Ice', '❄️'],
  ['fightingmemory', 'Fighting', '🥊'], ['poisonmemory', 'Poison', '☠️'], ['groundmemory', 'Ground', '🏜️'],
  ['flyingmemory', 'Flying', '🪶'], ['psychicmemory', 'Psychic', '🔮'], ['bugmemory', 'Bug', '🐛'],
  ['rockmemory', 'Rock', '🪨'], ['ghostmemory', 'Ghost', '👻'], ['dragonmemory', 'Dragon', '🐉'],
  ['darkmemory', 'Dark', '🌑'], ['steelmemory', 'Steel', '🔩'], ['fairymemory', 'Fairy', '🌸'],
];
for (const [id, type, icon] of MEM_TYPES) {
  ENTRIES.push(`  { id: '${id}', name: '${type} Memory', category: 'held', rarity: 'rare', source: 'reward', description: 'Memória RKS · Silvally segurando muda seu tipo para ${type} (Multi-Attack segue o tipo).', price: 0, icon: '${icon}', count: 0 },`);
}
const PLATES: [string, string, string][] = [
  ['flameplate', 'Fire', '🔥'], ['splashplate', 'Water', '💧'], ['zapplate', 'Electric', '⚡'],
  ['meadowplate', 'Grass', '🍃'], ['icicleplate', 'Ice', '❄️'], ['fistplate', 'Fighting', '🥊'],
  ['toxicplate', 'Poison', '☠️'], ['earthplate', 'Ground', '🏜️'], ['skyplate', 'Flying', '🪶'],
  ['mindplate', 'Psychic', '🔮'], ['insectplate', 'Bug', '🐛'], ['stoneplate', 'Rock', '🪨'],
  ['spookyplate', 'Ghost', '👻'], ['dracoplate', 'Dragon', '🐉'], ['dreadplate', 'Dark', '🌑'],
  ['ironplate', 'Steel', '🔩'], ['blankplate', 'Normal', '⚪'],
];
for (const [id, type, icon] of PLATES) {
  ENTRIES.push(`  { id: '${id}', name: '${type} Plate', category: 'held', rarity: 'uncommon', source: 'mart', minBadges: 3, description: 'Placa lendária · Arceus segurando muda seu tipo para ${type} (e golpes +20%).', price: 5000, icon: '${icon}', count: 0 },`);
}
const fresh = ENTRIES.filter((e) => !src.includes(e.match(/id: '([^']+)'/)?.[1] ?? '§missing§'));
if (!fresh.length) throw new Error('nada novo para inserir');
src = src.slice(0, ai) + '\n' + fresh.join('\n') + src.slice(ai);
src = src.split(']),,').join(']),');
writeFileSync(PATH, src);
console.log(`DONE inserted=${fresh.length}`);
