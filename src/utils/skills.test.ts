import assert from 'node:assert/strict';
import {
  GOLD_RUSH_COOLDOWN_MS,
  GOLD_RUSH_DURATION_MS,
  GOLD_RUSH_SPECIAL_ORE_CHANCE,
  MAX_SKILL_LEVEL,
  NORMAL_SPECIAL_ORE_CHANCE,
  expForNextSkillLevel,
  getFishingCatchExp,
  getFishingHookExp,
  getGoldRushStatus,
  getHuntingCatchExp,
  getHuntingEncounterExp,
  grantSkillExp,
} from './skills.ts';
import { DIAMOND_ORE_TIER, GOLDEN_ORE_TIER, getOreTierForNode } from '../data/craftingRecipes';
import { POKEMON_SPECIES } from '../data/pokemonData';
import { createPokemonInstance } from '../data/typeChart';

function runSkillsTests() {
  // 1. Balanced EXP curve Lv.1 -> 100
  const lv1Req = expForNextSkillLevel(1);
  const lv10Req = expForNextSkillLevel(10);
  const lv50Req = expForNextSkillLevel(50);
  const lv99Req = expForNextSkillLevel(99);
  assert.ok(lv1Req >= 100 && lv1Req <= 200, `Lv.1 req should be balanced (${lv1Req})`);
  assert.ok(lv10Req > lv1Req && lv50Req > lv10Req && lv99Req > lv50Req);
  assert.equal(expForNextSkillLevel(MAX_SKILL_LEVEL), 0);

  // 2. Multi-level carry-over & Lv.100 cap
  const multi = grantSkillExp(1, 0, lv1Req + expForNextSkillLevel(2) + 40);
  assert.equal(multi.nextLevel, 3);
  assert.equal(multi.nextExp, 40);
  assert.equal(multi.levelsGained, 2);

  const capped = grantSkillExp(99, 0, 1_000_000);
  assert.equal(capped.nextLevel, 100);
  assert.equal(capped.nextExp, 0);

  // 3. Gold Rush 6h cooldown & 1/100 active chance vs 1/500 normal
  assert.equal(GOLD_RUSH_COOLDOWN_MS, 6 * 60 * 60 * 1000);
  const t0 = 1_700_000_000_000;
  const whileActive = getGoldRushStatus(t0, t0 + 5 * 60 * 1000);
  assert.equal(whileActive.active, true);
  assert.equal(whileActive.canClaim, false);
  assert.equal(whileActive.oreChance, GOLD_RUSH_SPECIAL_ORE_CHANCE);

  const afterBuffOnCooldown = getGoldRushStatus(t0, t0 + GOLD_RUSH_DURATION_MS + 1000);
  assert.equal(afterBuffOnCooldown.active, false);
  assert.equal(afterBuffOnCooldown.canClaim, false);
  assert.equal(afterBuffOnCooldown.oreChance, NORMAL_SPECIAL_ORE_CHANCE);

  const afterSixHours = getGoldRushStatus(t0, t0 + GOLD_RUSH_COOLDOWN_MS);
  assert.equal(afterSixHours.active, false);
  assert.equal(afterSixHours.canClaim, true);

  // 4. Gold & Diamond special ore tier selection
  assert.equal(getOreTierForNode('kanto_mt_moon', 4, 4, 1, 'golden').id, GOLDEN_ORE_TIER.id);
  assert.equal(getOreTierForNode('kanto_mt_moon', 4, 4, 1, 'diamond').id, DIAMOND_ORE_TIER.id);

  // 5. Hunting & Fishing Encounter + Catch EXP
  const pidgey = createPokemonInstance(POKEMON_SPECIES.find((s) => s.id === 16)!, 5);
  const dragonite = createPokemonInstance(POKEMON_SPECIES.find((s) => s.id === 149)!, 40, { shiny: true });
  const huntCommonEnc = getHuntingEncounterExp([pidgey]);
  const huntCommonCatch = getHuntingCatchExp(pidgey, [], true);
  const huntRareEnc = getHuntingEncounterExp([dragonite]);
  assert.ok(huntCommonEnc >= 8 && huntCommonCatch > huntCommonEnc);
  assert.ok(huntRareEnc > huntCommonEnc);

  const magikarp = createPokemonInstance(POKEMON_SPECIES.find((s) => s.id === 129)!, 10);
  const lapras = createPokemonInstance(POKEMON_SPECIES.find((s) => s.id === 131)!, 30);
  const fishHookCommon = getFishingHookExp([magikarp], 1);
  const fishCatchCommon = getFishingCatchExp(magikarp, [], 1, false);
  const fishHookRare = getFishingHookExp([lapras], 3);
  assert.ok(fishCatchCommon > fishHookCommon);
  assert.ok(fishHookRare > fishHookCommon);

  console.log('✅ All 6 skill EXP, Gold Rush (6h & 1/100), Diamond ore, Hunting & Fishing checks passed!');
}

runSkillsTests();
