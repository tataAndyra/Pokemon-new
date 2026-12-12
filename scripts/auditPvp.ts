/**
 * Auditoria PvP: inventaria dex/abilities/moves/berries/itens e cruza com o motor.
 * Uso: npx tsx scripts/auditPvp.ts
 */
import { readFileSync } from 'fs';
import { POKEMON_SPECIES, INITIAL_ITEMS, TM_HM_ENTRIES, getSpeciesLegalMoveIds } from '../src/data/pokemonData';
import { COMPETITIVE_TUTOR_OFFERS } from '../src/data/pveServices';
import { ALL_MOVES } from '../src/data/moves';
import { BERRY_MAP } from '../src/utils/berries';

const engine = readFileSync('server/pvpEngine.ts', 'utf8');
const calc = readFileSync('src/utils/battleCalc.ts', 'utf8');
const battleScreen = readFileSync('src/components/BattleScreen.tsx', 'utf8');
const haystack = (engine + '\n' + calc).toLowerCase();
const haystackPve = (engine + '\n' + calc + '\n' + battleScreen).toLowerCase();

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

// --- Abilities ---
const abilities = new Map<string, number>();
for (const sp of POKEMON_SPECIES) {
  for (const ab of [sp.ability, sp.hiddenAbility]) {
    if (!ab) continue;
    abilities.set(ab, (abilities.get(ab) || 0) + 1);
  }
}
const normHaystack = norm(haystack);
const normHaystackPve = norm(haystackPve);
const deadAbilities: string[] = [];
for (const [ab, count] of [...abilities.entries()].sort()) {
  const key = norm(ab);
  const inEngine = normHaystack.includes(key);
  const inPve = normHaystackPve.includes(key);
  if (!inEngine) deadAbilities.push(`${ab} (${count} espécies)${inPve ? ' [só PvE]' : ''}`);
}
console.log(`\n=== ABILITIES: ${abilities.size} distintas; sem referência no motor (PvP): ${deadAbilities.length}`);
for (const d of deadAbilities) console.log('  MORTA?', d);

// --- Moves por efeito sem handler (strings de efeito no motor) ---
const effects = new Map<string, string[]>();
for (const m of Object.values(ALL_MOVES)) {
  const e = m.effect || '(none)';
  if (!effects.has(e)) effects.set(e, []);
  effects.get(e)!.push(m.id);
}
console.log(`\n=== EFEITOS DE GOLPE: ${effects.size} tipos, ${Object.keys(ALL_MOVES).length} golpes`);
for (const [e, ids] of [...effects.entries()].sort()) {
  if (e === '(none)') continue;
  const handled = normHaystack.includes(norm(e));
  if (!handled) console.log(`  EFEITO SEM HANDLER: ${e} (${ids.slice(0, 6).join(', ')})`);
}

// --- Golpes Gen7 notórios ausentes dos dados ---
const WANTED = [
  'destinybond','encore','taunt','trick','switcheroo','roar','haze','batonpass','endure','pursuit','hiddenpower',
  'counter','mirrorcoat','metalburst','dragontail','circlethrow','clearsmog','allyswitch','spotlight','wideguard','quickguard','followme','ragepowder','helpinghand',
  'perishsong','painsplit','healingwish','lunardance','memento','trumpcard','substitute','finalgambit','explosion','selfdestruct','mistyexplosion',
  'naturesmadness','endeavor','seismictoss','nightshade','sonicboom','dragonrage','superfang','hyperspacefury','hyperspacehole',
  'secretsword','prismaticlaser','coreenforcer','revelationdance','lightofruin','fleurcannon','dragonascent','originpulse','precipiceblades','thousandarrows','landswrath','thousandwaves',
  'steamerupt','pursuit','knockoff','suckerpunch','darkvoid','geomancy','oblivionwing','guardianofalola','zippyzap',
  'trickroom','wonderroom','magicroom','gravity','tailwind','auroraveil','hail',
  'stockpile','swallow','spitup','recycle','bellydrum','charge','smackdown','thief','covet','fling','bestow','switcheroo',
  'gastroacid','worryseed','skillswap','roleplay','entrainment','psychup','powertrick','guardswap','powerswap','speedswap','heartswap','topsyturvy','punishment','storedpower','powertrip',
  'return','frustration','naturalgift','present','payday',
];
const missingMoves = [...new Set(WANTED)].filter((id) => !ALL_MOVES[id]);
console.log(`\n=== GOLPES GEN7 PROCURADOS AUSENTES DOS DADOS (${missingMoves.length}): ${missingMoves.join(', ')}`);

// --- Berries ---
const berryKeys = Object.keys(BERRY_MAP);
console.log(`\n=== BERRIES no BERRY_MAP: ${berryKeys.length}`);
const berryNoEngine: string[] = [];
for (const k of berryKeys) {
  if (!haystack.includes(k.replace(/berry$/, ''))) berryNoEngine.push(k);
}
console.log(`berries sem menção no motor/calc: ${berryNoEngine.join(', ') || '(nenhuma)'}`);

// --- Itens held conhecidos sem mecânica no motor ---
const heldItems = INITIAL_ITEMS.filter((i) => i.category === 'held');
// Blunder Policy é Gen 8 — fora do escopo Gen 7 SM (excluído de propósito).
const CHECK_ITEMS = ['Kings Rock', 'Quick Claw', 'Focus Band', 'Custap Berry', 'Absorb Bulb', 'Luminous Moss', 'Grip Claw', 'Binding Band', 'Iron Ball', 'Lagging Tail', 'Full Incense', 'Room Service', 'Destiny Knot', 'Thick Club', 'Light Ball', 'Metal Powder', 'Quick Powder', 'Everstone', 'Black Sludge', 'Assault Vest', 'Eviolite', 'Choice Scarf', 'Adrenaline Orb', 'Eject Button', 'Red Card', 'Air Balloon', 'Weakness Policy', 'Passho Berry', 'Figy Berry', 'Salac Berry', 'Kee Berry', 'Maranga Berry', 'Rowap Berry'];
const itemGaps: string[] = [];
for (const name of CHECK_ITEMS) {
  const key = norm(name);
  const inData = INITIAL_ITEMS.some((i) => norm(i.name) === key);
  const inEngine = normHaystack.includes(key);
  if (inData && !inEngine) itemGaps.push(`${name} (nos dados, sem motor)`);
  else if (!inData) itemGaps.push(`${name} (NÃO está nos dados)`);
}
console.log(`\n=== ITENS CONFERIDOS COM LACUNAS: ${itemGaps.length}`);
for (const g of itemGaps) console.log('  ITEM:', g);

// --- TMs/HMs ---
const tmItems = INITIAL_ITEMS.filter((i) => /^tm\d+$/i.test(i.id) || /^TM\d+/.test(i.name));
console.log(`\n=== TM/HM items nos dados: ${tmItems.length} (${tmItems.slice(0, 3).map((i) => i.id).join(', ')}...)`);

// --- Espécies sem mega quando deveriam ter (lista canônica Gen7 de quem mega evolui) ---
const CANON_MEGA_SPECIES = [3,6,9,15,18,65,80,94,115,127,130,142,150,181,208,212,214,229,248,254,257,260,282,302,303,306,308,310,319,323,334,354,359,362,373,376,380,381,384,428,445,448,460,475,531,719];
const noMega = CANON_MEGA_SPECIES.filter((id) => !POKEMON_SPECIES.find((s) => s.id === id)?.megaAvailable);
console.log(`\n=== ESPÉCIES COM MEGA NA GEN7 SEM megaAvailable: ${noMega.length ? noMega.join(', ') : '(nenhuma)'}`);

// --- Legalidade TM/HM/tutor/egg (modelo do jogo) ---
const tutorIds = new Set(COMPETITIVE_TUTOR_OFFERS.map((o) => o.move.id));
const eggOfferIds = new Set(COMPETITIVE_TUTOR_OFFERS.filter((o) => o.categoryTag === 'Egg Especial').map((o) => o.move.id));
let learnsetTotal = 0;
let poolSizes: number[] = [];
for (const sp of POKEMON_SPECIES) {
  learnsetTotal += (sp.learnset || []).length;
  poolSizes.push(getSpeciesLegalMoveIds(sp).size);
}
poolSizes.sort((a, b) => a - b);
console.log(`\n=== LEGALIDADE: ${TM_HM_ENTRIES.length} TM/HM entries; ${COMPETITIVE_TUTOR_OFFERS.length} ofertas de tutor (${eggOfferIds.size} marcadas Egg Especial, ${tutorIds.size} golpes distintos); learnsets somam ${learnsetTotal} entradas em ${POKEMON_SPECIES.length} espécies; pool legal por espécie: mediana ${poolSizes[Math.floor(poolSizes.length / 2)]}, mín ${poolSizes[0]}, máx ${poolSizes[poolSizes.length - 1]}`);
