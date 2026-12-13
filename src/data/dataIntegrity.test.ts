import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALL_MOVES } from './moves.ts';
import { POKEMON_SPECIES } from './pokemonData.ts';
import type { StatBlock } from '../types/game.ts';

// Fixture canônica (Gen 7) — nomes famosos por id: pega typo tipo "Shellíder".
const CANON_NAMES: Record<number, string> = {
  1: 'Bulbasaur', 4: 'Charmander', 7: 'Squirtle', 25: 'Pikachu', 26: 'Raichu',
  90: 'Shellder', 91: 'Cloyster', 94: 'Gengar', 130: 'Gyarados', 143: 'Snorlax',
  149: 'Dragonite', 150: 'Mewtwo', 151: 'Mew', 248: 'Tyranitar', 282: 'Gardevoir',
  376: 'Metagross', 384: 'Rayquaza', 445: 'Garchomp', 448: 'Lucario', 658: 'Greninja',
  700: 'Sylveon', 778: 'Mimikyu',
};

// Base stats canônicos (Gen 6+).
const CANON_STATS: Record<number, StatBlock> = {
  25: { hp: 35, atk: 55, def: 40, spa: 50, spd: 50, spe: 90 },
  94: { hp: 60, atk: 65, def: 60, spa: 130, spd: 75, spe: 110 },
  130: { hp: 95, atk: 125, def: 79, spa: 60, spd: 100, spe: 81 },
  143: { hp: 160, atk: 110, def: 65, spa: 65, spd: 110, spe: 30 },
  149: { hp: 91, atk: 134, def: 95, spa: 100, spd: 100, spe: 80 },
  150: { hp: 106, atk: 110, def: 90, spa: 154, spd: 90, spe: 130 },
  242: { hp: 255, atk: 10, def: 10, spa: 75, spd: 135, spe: 55 },
  248: { hp: 100, atk: 134, def: 110, spa: 95, spd: 100, spe: 61 },
  376: { hp: 80, atk: 135, def: 130, spa: 95, spd: 90, spe: 70 },
  445: { hp: 108, atk: 130, def: 95, spa: 80, spd: 85, spe: 102 },
};

// Stats finais canônicos da mega (base + megaBoost precisa fechar em cima destes).
const CANON_MEGA_STATS: Record<number, StatBlock> = {
  15: { hp: 65, atk: 150, def: 40, spa: 15, spd: 80, spe: 145 },   // Mega Beedrill
  65: { hp: 55, atk: 50, def: 65, spa: 175, spd: 95, spe: 150 },   // Mega Alakazam
  130: { hp: 95, atk: 155, def: 109, spa: 70, spd: 130, spe: 81 }, // Mega Gyarados
  150: { hp: 106, atk: 150, def: 70, spa: 194, spd: 120, spe: 140 }, // Mega Mewtwo Y
  254: { hp: 70, atk: 110, def: 75, spa: 145, spd: 85, spe: 145 }, // Mega Sceptile
  282: { hp: 68, atk: 85, def: 65, spa: 165, spd: 135, spe: 100 }, // Mega Gardevoir
  376: { hp: 80, atk: 145, def: 150, spa: 105, spd: 110, spe: 115 }, // Mega Metagross
  214: { hp: 80, atk: 185, def: 115, spa: 40, spd: 105, spe: 75 },  // Mega Heracross
  303: { hp: 50, atk: 105, def: 125, spa: 55, spd: 95, spe: 50 },   // Mega Mawile
  310: { hp: 70, atk: 75, def: 80, spa: 135, spd: 80, spe: 135 },   // Mega Manectric
  323: { hp: 70, atk: 120, def: 130, spa: 145, spd: 105, spe: 20 }, // Mega Camerupt
  362: { hp: 80, atk: 120, def: 80, spa: 120, spd: 80, spe: 100 },  // Mega Glalie
  380: { hp: 80, atk: 130, def: 100, spa: 160, spd: 110, spe: 120 }, // Mega Latios
  381: { hp: 80, atk: 100, def: 100, spa: 140, spd: 150, spe: 120 }, // Mega Latias
  428: { hp: 65, atk: 136, def: 94, spa: 54, spd: 96, spe: 135 },   // Mega Lopunny
  460: { hp: 90, atk: 132, def: 105, spa: 132, spd: 105, spe: 30 }, // Mega Abomasnow
  531: { hp: 103, atk: 60, def: 126, spa: 80, spd: 126, spe: 47 },  // Mega Audino
};

const byId = (id: number) => POKEMON_SPECIES.find((s) => s.id === id);

test('830 espécies: 1..809 sem buraco + Meltan/Melmetal + 18 Alola + 3 Necrozma', () => {
  assert.equal(POKEMON_SPECIES.length, 830);
  const ids = new Set(POKEMON_SPECIES.map((s) => s.id));
  assert.equal(ids.size, 830);
  for (let id = 1; id <= 809; id++) assert.ok(ids.has(id), `falta espécie #${id}`);
  for (const fid of [10091, 10092, 10100, 10101, 10102, 10103, 10104, 10105, 10106, 10107, 10108, 10109, 10110, 10111, 10112, 10113, 10114, 10115, 10155, 10156, 10157]) {
    assert.ok(ids.has(fid), `falta forma #${fid}`);
  }
});

test('nomes canônicos por id (pega typo tipo Shellíder)', () => {
  for (const [id, name] of Object.entries(CANON_NAMES)) {
    const sp = byId(Number(id));
    assert.ok(sp, `espécie #${id} não existe`);
    assert.equal(sp.name, name, `#${id} deveria se chamar ${name}, está "${sp.name}"`);
  }
});

test('base stats canônicos', () => {
  for (const [id, stats] of Object.entries(CANON_STATS)) {
    const sp = byId(Number(id));
    assert.ok(sp, `espécie #${id} não existe`);
    for (const key of ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const) {
      assert.equal(sp.baseStats[key], stats[key], `#${id} ${sp.name}.${key}`);
    }
  }
});

test('megaBoost fecha nos stats canônicos da mega', () => {
  for (const [id, stats] of Object.entries(CANON_MEGA_STATS)) {
    const sp = byId(Number(id));
    assert.ok(sp, `espécie #${id} não existe`);
    assert.ok(sp.megaBoost, `${sp.name} sem megaBoost`);
    for (const key of ['atk', 'def', 'spa', 'spd', 'spe'] as const) {
      const result: number = sp.baseStats[key] + (sp.megaBoost[key] ?? 0);
      assert.equal(result, stats[key], `${sp.name} mega.${key} = ${result}, esperado ${stats[key]}`);
    }
  }
});

test('toda evolução aponta para espécie válida da dex', () => {
  const validIds = new Set(POKEMON_SPECIES.map((s) => s.id));
  for (const sp of POKEMON_SPECIES) {
    if (!sp.evolvesTo) continue;
    const t = sp.evolvesTo.speciesId;
    assert.ok(Number.isInteger(t) && validIds.has(t), `${sp.name} evolui para id inválido ${t}`);
    assert.notEqual(t, sp.id, `${sp.name} evolui para si mesmo`);
  }
});

test('toda learnset tem golpe válido e nível >= 1', () => {
  for (const sp of POKEMON_SPECIES) {
    assert.ok(sp.learnset && sp.learnset.length > 0, `${sp.name} sem learnset`);
    for (const entry of sp.learnset) {
      assert.ok(entry.level >= 1, `${sp.name}: nível ${entry.level} inválido`);
      assert.ok(entry.move && typeof entry.move.id === 'string' && entry.move.id.length > 0, `${sp.name}: golpe sem id`);
      assert.ok(ALL_MOVES[entry.move.id], `${sp.name}: golpe "${entry.move.id}" fora de ALL_MOVES`);
    }
  }
});
