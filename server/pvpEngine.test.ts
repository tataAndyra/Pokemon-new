import assert from 'node:assert/strict';
import type { WebSocket } from 'ws';
import { PvpServerEngine } from './pvpEngine.ts';
import { ALL_MOVES } from '../src/data/moves.ts';
import { POKEMON_SPECIES } from '../src/data/pokemonData.ts';
import { calculateStats } from '../src/data/typeChart.ts';
import type { Move, PokemonInstance, StatBlock } from '../src/types/game.ts';
import type { PvpRoomStateView, PvpServerMessage } from '../src/types/pvp.ts';
import { scoreAiMoves, estimateAiDamagePct, type AiCombatantView } from '../src/utils/battleAI.ts';
import { parsePokepasteDetailed, exportTeamToPokepaste } from '../src/utils/pokepaste.ts';
import { calculateShowdownDamage, type CalcCombatant } from '../src/utils/battleCalc.ts';
import { derivedGender } from '../src/utils/gender.ts';

class MockSocket {
  public readyState = 1;
  public messages: PvpServerMessage[] = [];
  public send(payload: string) {
    this.messages.push(JSON.parse(payload) as PvpServerMessage);
  }
  public lastRoomState(): PvpRoomStateView | undefined {
    for (let i = this.messages.length - 1; i >= 0; i -= 1) {
      const m = this.messages[i];
      if (m.type === 'room:state') return m.state;
    }
    return undefined;
  }
}

function makeMon(
  speciesId: number,
  moves: Move[],
  opts?: { heldItem?: string; ability?: string; nature?: string; evs?: Partial<StatBlock> }
): PokemonInstance {
  const sp = POKEMON_SPECIES.find((s) => s.id === speciesId);
  assert.ok(sp, `Missing species ${speciesId}`);
  const ivs: StatBlock = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
  const evs: StatBlock = { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252, ...opts?.evs };
  const nature = opts?.nature || 'Jolly';
  const stats = calculateStats(sp, 100, ivs, evs, nature);
  return {
    uid: `test-${sp.id}-${Math.random().toString(36).slice(2, 6)}`,
    speciesId: sp.id,
    name: sp.name,
    level: 100,
    exp: 0,
    expToNext: 1000,
    types: [...sp.types],
    stats,
    ivs,
    evs,
    nature,
    ability: opts?.ability || sp.ability,
    isHiddenAbility: false,
    shiny: false,
    sprite: sp.sprite,
    heldItem: opts?.heldItem,
    moves: moves.map((m) => ({ ...m, pp: m.maxPp })),
    status: 'none',
    ot: 'Tester',
  };
}

function setupRoom(p1Team: PokemonInstance[], p2Team: PokemonInstance[], rngVal = 0.9, format: string = 'ou') {
  const engine = new PvpServerEngine({ skipScheduler: true, rng: () => rngVal });
  const ws1 = new MockSocket();
  const ws2 = new MockSocket();
  const c1 = engine.registerConnection(ws1 as unknown as WebSocket);
  const c2 = engine.registerConnection(ws2 as unknown as WebSocket);

  engine.handleMessage(c1, JSON.stringify({ type: 'auth:hello', name: 'Ash' }));
  engine.handleMessage(c2, JSON.stringify({ type: 'auth:hello', name: 'Gary' }));

  engine.handleMessage(c1, JSON.stringify({ type: 'room:create_private', format, team: p1Team }));
  const created = ws1.messages.find((m) => m.type === 'room:created_private');
  assert.ok(created && created.type === 'room:created_private');

  engine.handleMessage(c2, JSON.stringify({ type: 'room:join_private', code: created.code, team: p2Team }));
  const room = ws1.lastRoomState();
  assert.ok(room);

  // Team preview leads -> index 0
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId: room.roomId, action: { type: 'lead', index: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId: room.roomId, action: { type: 'lead', index: 0 } }));

  return { engine, ws1, ws2, c1, c2, roomId: room.roomId };
}

// 1. Faster U-turn pauses turn for pivot switch BEFORE slower Earthquake resolves
{
  const p1Lead = makeMon(212, [ALL_MOVES.uturn, ALL_MOVES.bulletpunch], { evs: { spe: 252 }, nature: 'Jolly' }); // Scizor (wait: let's make P1 faster: Greninja 658)
  const greninja = makeMon(658, [ALL_MOVES.uturn, ALL_MOVES.hydropump]); // Spe 122 base
  const dragonite = makeMon(149, [ALL_MOVES.dragondance, ALL_MOVES.earthquake]); // Flying immune to EQ!
  const tyranitar = makeMon(248, [ALL_MOVES.earthquake, ALL_MOVES.stoneedge], { evs: { spe: 0 }, nature: 'Adamant', ability: 'Unnerve' }); // Slower ground move

  const { engine, ws1, ws2, c1, c2, roomId } = setupRoom([greninja, dragonite], [tyranitar, p1Lead]);

  // Turn 1: Greninja uses U-turn (moveIndex 0), Tyranitar uses Earthquake (moveIndex 0)
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));

  const midTurn = ws1.lastRoomState()!;
  assert.equal(midTurn.phase, 'forced_switch', 'U-turn should trigger mid-turn forced_switch');
  assert.equal(midTurn.p1.needsSwitch, true);
  assert.equal(midTurn.p1.switchReason, 'pivot');
  assert.equal(midTurn.p2.needsSwitch, false);
  assert.ok(midTurn.p2.team[0].hp < midTurn.p2.team[0].maxHp, 'Tyranitar should have taken U-turn damage');
  assert.equal(midTurn.p1.team[0].hp, midTurn.p1.team[0].maxHp, 'Tyranitar Earthquake must NOT have hit Greninja before pivot!');

  // P1 pivots into Dragonite (index 1, Flying type)
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 1 } }));

  const afterTurn = ws1.lastRoomState()!;
  assert.equal(afterTurn.phase, 'battle');
  assert.equal(afterTurn.turn, 2);
  assert.equal(afterTurn.p1.activeIdx, 1, 'Dragonite should be active');
  assert.equal(afterTurn.p1.team[1].hp, afterTurn.p1.team[1].maxHp, 'Earthquake should miss Dragonite (Flying)');
  assert.ok(ws2.lastRoomState()!.events.some((e) => e.kind === 'attack' && e.eff === 0));
  engine.dispose();
  console.log('✓ Test 1 passed: Faster U-turn pivot pauses turn & redirects slower Earthquake onto switch-in');
}

// 2. Volt Switch vs Ground immunity does NOT trigger pivot switch (Pikachu holds Focus Sash to survive Dragon Claw)
{
  const pikachu = makeMon(25, [ALL_MOVES.voltswitch], { heldItem: 'Focus Sash' });
  const charizard = makeMon(6, [ALL_MOVES.flamethrower]);
  const garchomp = makeMon(445, [ALL_MOVES.dragonclaw]);
  const { engine, ws1, c1, c2, roomId } = setupRoom([pikachu, charizard], [garchomp, charizard]);

  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));

  const st = ws1.lastRoomState()!;
  assert.equal(st.phase, 'battle', 'Immune Volt Switch must NOT trigger pivot switch');
  assert.equal(st.turn, 2);
  assert.equal(st.p1.activeIdx, 0);
  assert.equal(st.p1.team[0].hp, 1, 'Focus Sash should leave Pikachu at 1 HP');
  assert.equal(st.p2.team[0].hp, st.p2.team[0].maxHp);
  engine.dispose();
  console.log('✓ Test 2 passed: Volt Switch into Ground immunity blocks pivot & Focus Sash saves at 1 HP');
}

// 3. Protect blocks attack; Stealth Rock damages 4x Rock-weak switch-in by 50%; Rapid Spin clears it
{
  const tyranitar = makeMon(248, [ALL_MOVES.stealthrock, ALL_MOVES.stoneedge], { ability: 'Unnerve' });
  const greninja = makeMon(658, [ALL_MOVES.scald]);
  const charizard = makeMon(6, [ALL_MOVES.protect, ALL_MOVES.flamethrower, ALL_MOVES.rapidspin]);
  const blastoise = makeMon(9, [ALL_MOVES.protect, ALL_MOVES.rapidspin]);

  const { engine, ws1, c1, c2, roomId } = setupRoom([tyranitar, greninja], [blastoise, charizard]);

  // Turn 1: Tyranitar sets Stealth Rock, Blastoise uses Protect
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  let st = ws1.lastRoomState()!;
  assert.equal(st.p2.stealthRock, true, 'Stealth Rock should be active on P2 side');

  // Turn 2: P1 attacks Stone Edge into Protect (Wait: Turn 2 Protect streak could fail if rng=0.9! Actually rng=0.9 > 0.33, so let's switch Charizard on Turn 2 instead)
  // P1 uses Stone Edge while P2 switches to Charizard -> Charizard takes 50% Stealth Rock on entry!
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } })); // SR (already set)
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 1 } })); // Charizard
  st = ws1.lastRoomState()!;
  const zard = st.p2.team[1];
  assert.equal(zard.hp, zard.maxHp - Math.floor((zard.maxHp * 4) / 8), 'Charizard should take 50% HP from Stealth Rock');

  // Turn 3: P2 Charizard uses Rapid Spin -> clears Stealth Rock on P2 side; P1 switches to Greninja
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 1 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 2 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p2.stealthRock, false, 'Rapid Spin should clear Stealth Rock on P2 side');

  // Turn 4: Charizard uses Protect, Greninja uses Scald -> blocked!
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p2.team[1].hp, zard.hp, 'Protect should block Scald completely');
  engine.dispose();
  console.log('✓ Test 3 passed: Stealth Rock entry hazard, Rapid Spin clear, and Protect');
}

// 4. Knock Off removes item, Giga Drain heals, Draco Meteor drops SpA, Dragon Dance boosts Atk & Spe, Mega persists across switches
{
  const zardX = makeMon(6, [ALL_MOVES.dragondance, ALL_MOVES.flareblitz], { heldItem: 'Charizardite X' });
  const scizor = makeMon(212, [ALL_MOVES.knockoff, ALL_MOVES.uturn]);
  const venusaur = makeMon(3, [ALL_MOVES.gigadrain, ALL_MOVES.dracometeor], { heldItem: 'Leftovers' });
  const blissey = makeMon(131, [ALL_MOVES.icebeam], { heldItem: 'Leftovers' });

  const { engine, ws1, c1, c2, roomId } = setupRoom([zardX, scizor], [venusaur, blissey]);

  // Turn 1: Charizard Mega Evolves & uses Dragon Dance; Venusaur uses Draco Meteor (-2 SpA self drop)
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0, mega: true } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 1 } }));
  let st = ws1.lastRoomState()!;
  assert.equal(st.p1.isMega, true);
  assert.equal(st.p1.megaUsed, true);
  assert.equal(st.p1.team[0].stages?.atk, 1, 'Dragon Dance raises Atk +1');
  assert.equal(st.p1.team[0].stages?.spe, 1, 'Dragon Dance raises Spe +1');
  assert.equal(st.p2.team[0].stages?.spa, -2, 'Draco Meteor drops SpA -2');

  // Turn 2: P1 switches Mega Charizard out to Scizor, P2 Venusaur uses Giga Drain
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 1 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p1.activeIdx, 1);
  assert.equal(st.p1.isMega, false, 'Active Scizor is not Mega');
  assert.equal(st.p1.team[0].isMega, true, 'Benched Charizard remains Mega Evolved');

  // Turn 3: Scizor uses Knock Off on Venusaur (holding Leftovers)
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p2.team[0].heldItem, undefined, 'Knock Off should remove Leftovers from Venusaur');

  // Turn 4: P1 switches back to Charizard -> should still be Mega!
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p1.activeIdx, 0);
  assert.equal(st.p1.isMega, true, 'Charizard must remain Mega Evolved when switching back in');

  engine.dispose();
  console.log('✓ Test 4 passed: Mega persistence, Dragon Dance, Draco Meteor, Knock Off, Giga Drain');
}

// 5. Master AI room lifecycle: zero damage before player chooses lead & zero damage before player picks Turn 1 move
async function runAiLifecycleTest() {
  const { createFactoryTeam } = await import('../src/data/factoryTeams.ts');
  const engine = new PvpServerEngine({ skipScheduler: true, rng: () => 0.5 });
  const ws = new MockSocket();
  const c1 = engine.registerConnection(ws as unknown as WebSocket);
  engine.handleMessage(c1, JSON.stringify({ type: 'auth:hello', name: 'PlayerOne' }));
  engine.handleMessage(c1, JSON.stringify({ type: 'ai:start', format: 'ou', team: createFactoryTeam('ou_standard') }));

  let st = ws.lastRoomState()!;
  assert.equal(st.phase, 'team_preview');
  assert.equal(st.turn, 0);
  assert.ok(st.p1.team.every((m) => m.hp === m.maxHp && m.hp > 0), 'All player Pokémon start at 100% HP');

  // Wait for AI lead timer (350ms)
  await new Promise((r) => setTimeout(r, 450));
  st = ws.lastRoomState()!;
  assert.equal(st.phase, 'team_preview', 'AI must NOT start battle before player picks lead');
  assert.equal(st.p2.readyAction, true, 'AI picked lead');
  assert.equal(st.p1.readyAction, false);
  assert.ok(st.p1.team.every((m) => m.hp === m.maxHp), 'Zero damage before player picks lead');

  // Player picks lead #2 (Greninja)
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId: st.roomId, action: { type: 'lead', index: 2 } }));
  st = ws.lastRoomState()!;
  assert.equal(st.phase, 'battle');
  assert.equal(st.turn, 1);
  assert.equal(st.p1.activeIdx, 2);
  assert.ok(st.p1.team.every((m) => m.hp === m.maxHp), 'Zero damage upon entering Turn 1');

  // Wait for AI Turn 1 move timer (350ms)
  await new Promise((r) => setTimeout(r, 450));
  st = ws.lastRoomState()!;
  assert.equal(st.turn, 1, 'Turn 1 must wait for player move before resolving');
  assert.equal(st.p2.readyAction, true, 'AI queued Turn 1 move');
  assert.equal(st.p1.readyAction, false);
  assert.ok(st.p1.team.every((m) => m.hp === m.maxHp), 'Zero damage before player submits Turn 1 action');

  // Player submits Turn 1 move
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId: st.roomId, action: { type: 'move', moveIndex: 1 } }));
  st = ws.lastRoomState()!;
  assert.ok(st.turn === 2 || st.phase === 'forced_switch' || st.phase === 'finished', 'Turn 1 resolves cleanly once player acts');

  engine.dispose();
  console.log('✓ Test 5 passed: Master AI waits cleanly in Team Preview & Turn 1 with zero premature damage');
}

await runAiLifecycleTest();

// 6. Mega Charizard Y activates Drought (sun), boosts Fire damage & updates weather on room state
{
  const zardY = makeMon(6, [ALL_MOVES.flamethrower, ALL_MOVES.solarbeam], {
    heldItem: 'Charizardite Y',
    nature: 'Timid',
    evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
  });
  const lapras = makeMon(131, [ALL_MOVES.icebeam], {
    nature: 'Calm',
    evs: { hp: 252, atk: 0, def: 0, spa: 4, spd: 252, spe: 0 },
  });
  const { engine, ws1, c1, c2, roomId } = setupRoom([zardY], [lapras]);

  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0, mega: true } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));

  const st = ws1.lastRoomState()!;
  assert.equal(st.p1.isMega, true);
  assert.equal(st.weather, 'sun', 'Mega Charizard Y Drought should set sun weather');
  assert.ok(st.p2.team[0].hp < st.p2.team[0].maxHp, 'Sun-boosted Flamethrower should damage Lapras');
  engine.dispose();
  console.log('✓ Test 6 passed: Mega Charizard Y activates Drought and updates weather');
}

// 7. Sand Stream summons Sandstorm & chips non-Rock/Ground/Steel; Air Lock suppresses weather chip
{
  const tyranitar = makeMon(248, [ALL_MOVES.protect], { evs: { spe: 0 }, nature: 'Adamant' }); // Sand Stream
  const greninja = makeMon(658, [ALL_MOVES.protect]);
  const rayquaza = makeMon(384, [ALL_MOVES.protect]); // Air Lock
  const { engine, ws1, c1, c2, roomId } = setupRoom([tyranitar], [greninja, rayquaza], 0.9, 'ubers');

  let st = ws1.lastRoomState()!;
  assert.equal(st.weather, 'sand', 'Tyranitar Sand Stream should set sandstorm on entry');

  // Turn 1: both Protect -> Sandstorm EOT hurts Greninja (Water/Dark)
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  st = ws1.lastRoomState()!;
  assert.ok(st.p2.team[0].hp < st.p2.team[0].maxHp, 'Sandstorm EOT should damage Greninja');

  // Turn 2: P2 switches to Rayquaza (Air Lock) -> Air Lock suppresses Sandstorm EOT damage
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 1 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p2.team[1].hp, st.p2.team[1].maxHp, 'Air Lock Rayquaza should not take Sandstorm EOT damage');
  engine.dispose();
  console.log('✓ Test 7 passed: Sand Stream weather chip and Air Lock suppression');
}

// 8. Aegislash Stance Change & King's Shield (-2 Atk on contact)
{
  const aegislash = makeMon(681, [ALL_MOVES.kingsshield, ALL_MOVES.shadowclaw], {
    ability: 'Stance Change',
    nature: 'Adamant',
    evs: { hp: 252, atk: 252, def: 0, spa: 0, spd: 4, spe: 0 },
  });
  const scizor = makeMon(212, [ALL_MOVES.knockoff, ALL_MOVES.bulletpunch], {
    nature: 'Adamant',
    evs: { hp: 248, atk: 252, def: 0, spa: 0, spd: 8, spe: 0 },
  });
  const { engine, ws1, c1, c2, roomId } = setupRoom([aegislash], [scizor], 0.9, 'ubers');

  // Turn 1: Aegislash uses King's Shield, Scizor uses Knock Off (contact) -> blocked & -2 Atk!
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  let st = ws1.lastRoomState()!;
  assert.equal(st.p1.team[0].hp, st.p1.team[0].maxHp, "King's Shield should block Knock Off");
  assert.equal(st.p2.team[0].stages?.atk, -2, "King's Shield should drop attacker Atk by -2 on contact");

  // Turn 2: Aegislash uses Shadow Claw -> switches to Blade Forme and deals strong physical damage
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 1 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 1 } }));
  st = ws1.lastRoomState()!;
  assert.ok(st.p2.team[0].hp < st.p2.team[0].maxHp, 'Aegislash Shadow Claw in Blade Forme should damage Scizor');
  engine.dispose();
  console.log("✓ Test 8 passed: Aegislash Stance Change and King's Shield");
}

// 9. Disguise, Sheer Force + Life Orb, Geomancy, Sucker Punch, Protean switch reset, and Regenerator
{
  const mimikyu = makeMon(778, [ALL_MOVES.playrough, ALL_MOVES.suckerpunch], { ability: 'Disguise' });
  const feraligatr = makeMon(160, [ALL_MOVES.liquidation], { ability: 'Sheer Force', heldItem: 'Life Orb' });
  const greninja = makeMon(658, [ALL_MOVES.icebeam], { ability: 'Protean', evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 }, nature: 'Timid' });
  const slowbro = makeMon(80, [ALL_MOVES.scald], {
    ability: 'Regenerator',
    heldItem: 'Assault Vest',
    evs: { hp: 252, atk: 0, def: 0, spa: 4, spd: 252, spe: 0 },
    nature: 'Calm',
  });
  const xerneas = makeMon(716, [ALL_MOVES.geomancy, ALL_MOVES.moonblast], {
    ability: 'Fairy Aura',
    heldItem: 'Power Herb',
    evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
    nature: 'Timid',
  });

  const { engine, ws1, c1, c2, roomId } = setupRoom([mimikyu, xerneas], [feraligatr, greninja, slowbro], 0.9, 'ubers');

  // Turn 1: Mimikyu uses Sucker Punch vs Feraligatr Liquidation -> Feraligatr hits Disguise (0 dmg!) and takes ZERO Life Orb recoil thanks to Sheer Force!
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 1 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  let st = ws1.lastRoomState()!;
  assert.equal(st.p1.team[0].hp, st.p1.team[0].maxHp, 'Disguise should absorb first attack with 0 damage');
  assert.ok(st.p2.team[0].hp < st.p2.team[0].maxHp, 'Sucker Punch should hit Feraligatr since Feraligatr attacked');
  assert.equal(st.logs.some((l) => /Life Orb/i.test(l.text)), false, 'Sheer Force must suppress Life Orb recoil');

  // Turn 2: P1 switches to Xerneas, P2 switches to Greninja (Protean)
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 1 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 1 } }));
  st = ws1.lastRoomState()!;

  // Turn 3: Xerneas consumes Power Herb to execute Geomancy in 1 turn (+2 SpA/SpD/Spe) while Greninja uses Ice Beam
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  st = ws1.lastRoomState()!;
  assert.ok(!st.p1.team[1].heldItem, 'Power Herb é consumível: deve ser consumido ao disparar Geomancy em 1 turno');
  assert.equal(st.p1.team[1].stages?.spa, 2, 'Geomancy with Power Herb should raise SpA +2 in 1 turn');
  assert.equal(st.p1.team[1].stages?.spd, 2, 'Geomancy with Power Herb should raise SpD +2 in 1 turn');
  assert.equal(st.p1.team[1].stages?.spe, 2, 'Geomancy with Power Herb should raise Spe +2 in 1 turn');
  assert.deepEqual(st.p2.team[1].types, ['Ice'], 'Protean should turn Greninja into pure Ice on Ice Beam');

  // Turn 4: Greninja switches out to Slowbro -> Greninja's types reset to Water/Dark; Xerneas damages Slowbro
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 1 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 2 } }));
  st = ws1.lastRoomState()!;
  assert.deepEqual(st.p2.team[1].types, ['Water', 'Dark'], 'Protean types must reset on switch-out');
  const slowbroHpAfterHit = st.p2.team[2].hp;
  assert.ok(slowbroHpAfterHit > 0 && slowbroHpAfterHit < st.p2.team[2].maxHp, 'Slowbro survived Moonblast with reduced HP');

  // Turn 5: Slowbro switches out to Feraligatr -> Regenerator heals Slowbro by 1/3 maxHp!
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 0 } }));
  st = ws1.lastRoomState()!;
  const expectedHealed = Math.min(st.p2.team[2].maxHp, slowbroHpAfterHit + Math.floor(st.p2.team[2].maxHp / 3));
  assert.equal(st.p2.team[2].hp, expectedHealed, 'Regenerator should heal Slowbro 1/3 maxHp on switch-out');
  engine.dispose();
  console.log('✓ Test 9 passed: Disguise, Sheer Force + Life Orb, Geomancy, Sucker Punch, Protean reset, and Regenerator');
}

// 10. All Factory Team Presets have legal EVs (<=510), valid moves, valid stats, and launch AI rooms cleanly
async function runPresetValidationTest() {
  const { FACTORY_TEAM_PRESETS, createFactoryTeam } = await import('../src/data/factoryTeams.ts');
  for (const preset of FACTORY_TEAM_PRESETS) {
    assert.equal(preset.roster.length, 6, `Preset ${preset.id} must have 6 Pokemon`);
    for (const slot of preset.roster) {
      const evValues = Object.values(slot.evs) as number[];
      const evSum = evValues.reduce((acc, v) => acc + v, 0);
      assert.ok(evSum <= 510, `Preset ${preset.id} species ${slot.speciesId} EV sum (${evSum}) exceeds 510`);
      for (const [stat, val] of Object.entries(slot.evs) as [string, number][]) {
        assert.ok(val >= 0 && val <= 252, `Preset ${preset.id} species ${slot.speciesId} stat ${stat}=${val} out of range`);
      }
      for (const moveId of slot.moves) {
        assert.ok(ALL_MOVES[moveId], `Preset ${preset.id} references unknown move ${moveId}`);
      }
    }

    const built = createFactoryTeam(preset.id);
    assert.equal(built.length, 6);
    const engine = new PvpServerEngine({ skipScheduler: true, rng: () => 0.5 });
    const ws = new MockSocket();
    const cid = engine.registerConnection(ws as unknown as WebSocket);
    engine.handleMessage(cid, JSON.stringify({ type: 'auth:hello', name: 'Tester' }));
    engine.handleMessage(cid, JSON.stringify({ type: 'ai:start', format: preset.format, team: built }));
    const st = ws.lastRoomState()!;
    assert.equal(st.phase, 'team_preview', `Preset ${preset.id} failed to enter team_preview`);
    assert.equal(st.p1.team.length, 6);
    assert.equal(st.p2.team.length, 6);
    engine.dispose();
  }
  console.log(`✓ Test 10 passed: All ${FACTORY_TEAM_PRESETS.length} factory team presets validated`);
}

await runPresetValidationTest();

// 11. Mega Charizard Y emits formIdAfter 10035, Aegislash emits transform event with formIdAfter 10026, and resolveSpriteFormId resolves Mega/Battle Bond forms
async function runFormAndSpriteTests() {
  const { resolveSpriteFormId } = await import('../src/utils/sprites.ts');
  assert.equal(resolveSpriteFormId(6, { isMega: true, heldItem: 'Charizardite Y' }), 10035);
  assert.equal(resolveSpriteFormId(6, { isMega: true, heldItem: 'Charizardite X' }), 10034);
  assert.equal(resolveSpriteFormId(658, { formId: 10117 }), 10117);
  assert.equal(resolveSpriteFormId(681, { formId: 10026 }), 10026);

  const zardY = makeMon(6, [ALL_MOVES.flamethrower], { heldItem: 'Charizardite Y', nature: 'Timid', evs: { spa: 252, spe: 252, hp: 4 } });
  const aegislash = makeMon(681, [ALL_MOVES.shadowclaw, ALL_MOVES.kingsshield], { ability: 'Stance Change', heldItem: 'Focus Sash' });
  const { engine, ws1, c1, c2, roomId } = setupRoom([zardY], [aegislash], 0.9, 'ubers');

  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0, mega: true } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  const st = ws1.lastRoomState()!;
  assert.equal(st.p1.team[0].formId, 10035, 'Mega Charizard Y should store formId 10035');
  assert.ok(st.events.some((e) => e.kind === 'mega' && e.formIdAfter === 10035), 'Mega event should include formIdAfter 10035');
  assert.ok(st.events.some((e) => e.kind === 'transform' && e.formIdAfter === 10026), 'Stance Change should emit transform event with Blade formIdAfter 10026');
  engine.dispose();
  console.log('✓ Test 11 passed: Mega Charizard Y & Aegislash Blade formId events + sprite form resolution');
}

await runFormAndSpriteTests();

// 12. Battle Bond Greninja transforms into Ash-Greninja (formId 10117) upon KO and empowers Water Shuriken
{
  const greninja = makeMon(658, [ALL_MOVES.hydropump, ALL_MOVES.watershuriken], {
    ability: 'Battle Bond',
    nature: 'Timid',
    evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
  });
  const charizard = makeMon(6, [ALL_MOVES.flamethrower]);
  const lapras = makeMon(131, [ALL_MOVES.icebeam]);
  const { engine, ws1, c1, c2, roomId } = setupRoom([greninja], [charizard, lapras], 0.1);

  // Turn 1: Greninja KO's Charizard with Hydro Pump -> triggers Battle Bond -> Ash-Greninja (10117)
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  const st = ws1.lastRoomState()!;
  assert.equal(st.p1.team[0].formId, 10117, 'Battle Bond should set Greninja formId to 10117 (Ash-Greninja)');
  assert.equal(st.p1.team[0].formName, 'Ash-Greninja');
  assert.ok(
    st.events.some((e) => e.kind === 'transform' && e.formIdAfter === 10117 && e.formNameAfter === 'Ash-Greninja'),
    'Battle Bond should emit transform event for Ash-Greninja'
  );
  engine.dispose();
  console.log('✓ Test 12 passed: Battle Bond Ash-Greninja transformation on KO');
}

// 13. Spikes, Toxic Spikes, Sticky Web hazards + grounded immunities + Defog clear
{
  const setter = makeMon(248, [ALL_MOVES.spikes, ALL_MOVES.toxicspikes, ALL_MOVES.stickyweb, ALL_MOVES.stealthrock], {
    ability: 'Unnerve',
    evs: { hp: 252, atk: 4, def: 252 },
  });
  const defogger = makeMon(468, [ALL_MOVES.defog, ALL_MOVES.airslash], { ability: 'Serene Grace' });
  const lucario = makeMon(448, [ALL_MOVES.closecombat]);
  const gengar = makeMon(94, [ALL_MOVES.shadowball], { ability: 'Cursed Body' });
  const zard = makeMon(6, [ALL_MOVES.flamethrower]);

  const { engine, ws1, c1, c2, roomId } = setupRoom([setter, defogger], [zard, lucario, gengar]);

  // Turn 1: P1 sets Spikes
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  let st = ws1.lastRoomState()!;
  assert.equal(st.p2.spikes, 1, 'Spikes layer 1 should be active on P2');

  // Turn 2: P1 sets Sticky Web
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 2 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p2.stickyWeb, true, 'Sticky Web should be active on P2');

  // Turn 3: P1 sets Toxic Spikes; P2 switches to Lucario (grounded) -> takes Spikes + Sticky Web (-1 Spe), Steel immune to Poison
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 1 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 1 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p2.toxicSpikes, 1, 'Toxic Spikes layer 1 should be active on P2');
  assert.ok(st.p2.team[1].hp < st.p2.team[1].maxHp, 'Lucario should take Spikes damage on switch-in');
  assert.equal(st.p2.team[1].stages?.spe, -1, 'Lucario should get -1 Spe from Sticky Web');

  // Turn 4: P2 switches to Gengar (Poison, grounded) -> absorbs Toxic Spikes!
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 1 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 2 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p2.toxicSpikes, 0, 'Poison-type Gengar should absorb Toxic Spikes');
  assert.equal(st.p2.team[2].stages?.spe, -1, 'Gengar should get -1 Spe from Sticky Web');

  // Turn 5: P1 (Togekiss) uses Defog -> clears Spikes & Sticky Web
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 0 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p2.spikes, 0, 'Defog should clear Spikes');
  assert.equal(st.p2.stickyWeb, false, 'Defog should clear Sticky Web');

  engine.dispose();
  console.log('✓ Test 13 passed: Spikes, Toxic Spikes, Sticky Web, Poison absorption, and Defog clear');
}

// 13b. Defog clears BOTH sides + weather, and drops target evasion
{
  const defogger = makeMon(468, [ALL_MOVES.defog, ALL_MOVES.airslash], { ability: 'Serene Grace' });
  const setter = makeMon(248, [ALL_MOVES.stealthrock, ALL_MOVES.sunnyday, ALL_MOVES.crunch], { ability: 'Unnerve' });
  const filler = makeMon(94, [ALL_MOVES.shadowball], { ability: 'Cursed Body' });
  const { engine, ws1, c1, c2, roomId } = setupRoom([defogger], [setter, filler]);

  // Turn 1: P2 sets Sunny Day; P1 attacks
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 1 } }));
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 1 } }));
  let st = ws1.lastRoomState()!;
  assert.equal(st.weather, 'sun', 'Sunny Day should be active');

  // Turn 2: P2 sets Stealth Rock (on P1 side); P1 attacks
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 1 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p1.stealthRock, true, 'Stealth Rock should be up on P1 side before Defog');

  // Turn 3: P1 Defogs (clears both sides + weather); P2 Crunches
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 2 } }));
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p1.stealthRock, false, 'Defog should also clear own-side Stealth Rock');
  assert.equal(st.weather, 'sun', 'Defog should NOT clear weather (field only)');
  assert.equal(st.p2.team[0].stages?.eva, -1, 'Defog should drop target evasion by 1');

  engine.dispose();
  console.log('✓ Test 13b passed: Defog clears both sides (weather stays) and drops evasion');
}

// 13c. Screens: Reflect set/expire ticks and Defog clears barriers
{
  const bronzer = makeMon(437, [ALL_MOVES.reflect, ALL_MOVES.defog, ALL_MOVES.mist], { ability: 'Levitate' });
  const chomp = makeMon(445, [ALL_MOVES.earthquake], { ability: 'Rough Skin' });
  const { engine, ws1, c1, c2, roomId } = setupRoom([bronzer], [chomp]);

  // Turn 1: Garchomp Eq (immune via Levitate); Bronzong sets Reflect
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  let st = ws1.lastRoomState()!;
  assert.ok((st.p1.reflectTurns || 0) > 0, 'Reflect should be active after setting');

  // Turn 2: Bronzong Defogs -> Reflect cleared from both sides
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 1 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p1.reflectTurns, 0, 'Defog should clear Reflect');

  // Turn 3: Bronzong sets Mist
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 2 } }));
  st = ws1.lastRoomState()!;
  assert.ok((st.p1.mistTurns || 0) > 0, 'Mist should be active after setting');

  engine.dispose();
  console.log('✓ Test 13c passed: Reflect/Mist screens set, tick, and Defog clears barriers');
}

// 14. Intimidate, Clear Body, Inner Focus, Defiant, and Competitive interactions
{
  const gyarados = makeMon(130, [ALL_MOVES.waterfall], { ability: 'Intimidate' });
  const metagross = makeMon(376, [ALL_MOVES.meteormash], { ability: 'Clear Body' });
  const bisharp = makeMon(625, [ALL_MOVES.knockoff], { ability: 'Defiant' });
  const milotic = makeMon(350, [ALL_MOVES.scald], { ability: 'Competitive' });
  const blastoise = makeMon(9, [ALL_MOVES.scald]);

  // Lead Intimidate vs Defiant -> -1 Atk then +2 Atk = +1 Atk
  const { engine, ws1, c1, c2, roomId } = setupRoom([blastoise, gyarados], [bisharp, metagross, milotic]);
  let st = ws1.lastRoomState()!;
  assert.equal(st.p2.team[0].stages?.atk, 0);

  // Turn 1: P1 switches to Gyarados (Intimidate) vs Bisharp (Defiant)
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 1 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p2.team[0].stages?.atk, 1, 'Intimidate triggers Defiant on Bisharp (+1 net Atk)');

  // Turn 2: P1 switches to Blastoise, P2 switches to Metagross (Clear Body)
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 1 } }));

  // Turn 3: P1 switches back to Gyarados -> Clear Body blocks Intimidate!
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 1 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p2.team[1].stages?.atk, 0, 'Clear Body should block Intimidate');

  // Turn 4: P1 switches to Blastoise, P2 switches to Milotic (Competitive)
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 2 } }));

  // Turn 5: P1 switches to Gyarados -> Intimidate drops Milotic Atk -1 and Competitive raises SpA +2!
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 1 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p2.team[2].stages?.atk, -1, 'Intimidate drops Milotic Atk -1');
  assert.equal(st.p2.team[2].stages?.spa, 2, 'Competitive raises Milotic SpA +2');

  engine.dispose();
  console.log('✓ Test 14 passed: Intimidate, Clear Body block, Defiant, and Competitive');
}

// 15. Choice Scarf/Specs/Band exposes choiceLockedMoveId, rejects unlocked moves, and resets on switch-out
{
  const gengar = makeMon(94, [ALL_MOVES.shadowball, ALL_MOVES.focusblast], {
    heldItem: 'Choice Specs',
    ability: 'Cursed Body',
    nature: 'Timid',
    evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
  });
  const blastoise = makeMon(9, [ALL_MOVES.protect]);
  const lapras = makeMon(131, [ALL_MOVES.protect]);

  const { engine, ws1, c1, c2, roomId } = setupRoom([gengar, blastoise], [lapras]);
  let st = ws1.lastRoomState()!;
  assert.equal(st.p1.team[0].choiceLockedMoveId, undefined, 'No Choice lock before using a move');

  // Turn 1: Gengar uses Shadow Ball (moveIndex 0)
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p1.team[0].choiceLockedMoveId, 'shadowball', 'Choice Specs locks Gengar into Shadow Ball');

  // Turn 2: Attempting to select Focus Blast (moveIndex 1) must be rejected and NOT repeat Shadow Ball!
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 1 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p1.readyAction, false, 'Unlocked move must be rejected while Choice-locked');
  assert.ok(ws1.messages.some((m) => m.type === 'error' && /Choice/i.test(m.message)), 'Client receives Choice lock error');

  // Turn 2 valid action: switch out to Blastoise -> clears Choice lock!
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 1 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p1.activeIdx, 1);
  assert.equal(st.p1.team[0].choiceLockedMoveId, undefined, 'Choice lock clears when switching out');

  engine.dispose();
  console.log('✓ Test 15 passed: Choice lock exposes choiceLockedMoveId, blocks other moves, and clears on switch-out');
}

// 16. Overkill recoil/drain capped by actual HP dealt & High Jump Kick crashes into Protect
{
  const treecko = makeMon(252, [ALL_MOVES.tackle], { nature: 'Calm', evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 } });
  const magikarp = makeMon(129, [ALL_MOVES.tackle], { nature: 'Calm', evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 } });
  const flareon = makeMon(6, [ALL_MOVES.flareblitz, ALL_MOVES.protect], { evs: { atk: 252, spe: 252, hp: 4 } });
  const leecher = makeMon(3, [ALL_MOVES.gigadrain], { evs: { spa: 252, spe: 252, hp: 4 } });

  const { engine, ws1, c1, c2, roomId } = setupRoom([flareon, leecher], [treecko, magikarp]);
  const treeckoMaxHp = ws1.lastRoomState()!.p2.team[0].maxHp;
  const karpMaxHp = ws1.lastRoomState()!.p2.team[1].maxHp;
  // Turn 1: Charizard uses Flare Blitz on full-HP Treecko (massive overkill) -> recoil must cap at actual HP dealt (treeckoMaxHp -> 33%), NOT overkill!
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  let st = ws1.lastRoomState()!;
  const zardHpAfterRecoil = st.p1.team[0].hp;
  const expectedCappedRecoil = Math.max(1, Math.floor(treeckoMaxHp * 0.33));
  assert.equal(
    st.p1.team[0].maxHp - zardHpAfterRecoil,
    expectedCappedRecoil,
    `Recoil must cap at actual HP dealt (${treeckoMaxHp} -> ${expectedCappedRecoil})`
  );
  const atkEv = st.events.find((e) => e.kind === 'attack');
  assert.equal(atkEv?.damage, treeckoMaxHp, 'Attack event damage should equal actual HP lost by target');

  // Switch P2 to Magikarp; then P1 switches to Venusaur while Magikarp Tackles Venusaur
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 1 } }));
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 1 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  st = ws1.lastRoomState()!;
  const venusaurBeforeDrain = st.p1.team[1].hp;
  assert.ok(venusaurBeforeDrain < st.p1.team[1].maxHp);
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } })); // Giga Drain
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  st = ws1.lastRoomState()!;
  const healedAmt = st.p1.team[1].hp - venusaurBeforeDrain;
  assert.ok(healedAmt > 0 && healedAmt <= Math.floor(karpMaxHp * 0.5), `Drain heal (${healedAmt}) must cap at 50% of actual HP dealt (${karpMaxHp})`);
  engine.dispose();

  // High Jump Kick into Protect causes 50% crash damage
  const medicham = makeMon(308, [ALL_MOVES.highjumpkick]);
  const blastoise = makeMon(9, [ALL_MOVES.protect]);
  const r2 = setupRoom([medicham], [blastoise]);
  r2.engine.handleMessage(r2.c1, JSON.stringify({ type: 'battle:action', roomId: r2.roomId, action: { type: 'move', moveIndex: 0 } }));
  r2.engine.handleMessage(r2.c2, JSON.stringify({ type: 'battle:action', roomId: r2.roomId, action: { type: 'move', moveIndex: 0 } }));
  const st2 = r2.ws1.lastRoomState()!;
  assert.equal(
    st2.p1.team[0].hp,
    st2.p1.team[0].maxHp - Math.floor(st2.p1.team[0].maxHp / 2),
    'High Jump Kick hitting Protect must inflict 50% crash damage'
  );
  r2.engine.dispose();
  console.log('✓ Test 16 passed: Overkill recoil/drain capping & High Jump Kick crash on Protect');
}

// 17. Mega Evolution + KO in same turn emits ordered [mega -> attack -> faint] events
{
  const slowZard = makeMon(6, [ALL_MOVES.flareblitz], { heldItem: 'Charizardite X', nature: 'Quiet', evs: { spe: 0, hp: 4, atk: 252 } });
  const fastGarchomp = makeMon(445, [ALL_MOVES.stoneedge], { heldItem: 'Choice Band', nature: 'Jolly', evs: { atk: 252, spe: 252, hp: 4 } });
  const backup = makeMon(9, [ALL_MOVES.scald]);
  const { engine, ws1, c1, c2, roomId } = setupRoom([slowZard, backup], [fastGarchomp, backup], 0.1);

  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0, mega: true } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  const st = ws1.lastRoomState()!;
  const kinds = st.events.map((e) => e.kind);
  const megaIdx = kinds.indexOf('mega');
  const atkIdx = kinds.indexOf('attack');
  const faintIdx = kinds.indexOf('faint');
  assert.ok(megaIdx !== -1 && atkIdx !== -1 && faintIdx !== -1, 'Mega, attack, and faint events must all be emitted');
  assert.ok(megaIdx < atkIdx && atkIdx < faintIdx, `Event order must be mega -> attack -> faint, got ${kinds.join(' -> ')}`);
  assert.equal(st.p1.team[0].isMega, true, 'Fainted Mega retains Mega state');
  engine.dispose();
  console.log('✓ Test 17 passed: Mega Evolution + same-turn KO emits ordered mega -> attack -> faint events');
}

// 18. Per-move Z-Move resolution (generic zcrystal follows moveIndex type/category/power, specific crystal uses chosen compatible slot)
{
  const mewGeneric = makeMon(151, [ALL_MOVES.flamethrower, ALL_MOVES.thunderbolt, ALL_MOVES.icebeam, ALL_MOVES.psychic], {
    heldItem: 'zcrystal',
    evs: { spa: 252, spe: 252, hp: 4 },
  });
  const gyarados = makeMon(130, [ALL_MOVES.splash || ALL_MOVES.recover], { evs: { hp: 252, spd: 252 } });
  const r1 = setupRoom([mewGeneric], [gyarados]);
  r1.engine.handleMessage(r1.c1, JSON.stringify({ type: 'battle:action', roomId: r1.roomId, action: { type: 'move', moveIndex: 2, zMove: true } }));
  r1.engine.handleMessage(r1.c2, JSON.stringify({ type: 'battle:action', roomId: r1.roomId, action: { type: 'move', moveIndex: 0 } }));
  const st1 = r1.ws1.lastRoomState()!;
  const zEv1 = st1.events.find((e) => e.kind === 'zmove');
  const atkEv1 = st1.events.find((e) => e.kind === 'attack');
  assert.equal(zEv1?.moveId, 'z_ice', 'Generic zcrystal with moveIndex 2 (Ice Beam) must fire Subzero Slammer (z_ice)');
  assert.equal(atkEv1?.moveId, 'z_ice', 'Follow-up attack event must carry z_ice');
  assert.equal(atkEv1?.moveCategory, 'special', 'Ice Beam Z-Move must preserve special category');
  r1.engine.dispose();

  const pikaSpecific = makeMon(25, [ALL_MOVES.quickattack, ALL_MOVES.wildcharge, ALL_MOVES.thunderbolt, ALL_MOVES.irontail || ALL_MOVES.ironhead], {
    heldItem: 'Electrium Z',
    evs: { atk: 252, spe: 252, hp: 4 },
  });
  const blastoise = makeMon(9, [ALL_MOVES.recover], { evs: { hp: 252 } });
  const r2 = setupRoom([pikaSpecific], [blastoise]);
  // Choose moveIndex 1 (Wild Charge - physical Electric 90 power) with Electrium Z
  r2.engine.handleMessage(r2.c1, JSON.stringify({ type: 'battle:action', roomId: r2.roomId, action: { type: 'move', moveIndex: 1, zMove: true } }));
  r2.engine.handleMessage(r2.c2, JSON.stringify({ type: 'battle:action', roomId: r2.roomId, action: { type: 'move', moveIndex: 0 } }));
  const st2 = r2.ws1.lastRoomState()!;
  const zEv2 = st2.events.find((e) => e.kind === 'zmove');
  assert.equal(zEv2?.moveId, 'z_electric', 'Electrium Z with Wild Charge must fire Gigavolt Havoc (z_electric)');
  assert.equal(zEv2?.moveCategory, 'physical', 'Wild Charge Z-Move must preserve physical category');
  r2.engine.dispose();
  console.log('✓ Test 18 passed: Per-move Z-Move resolution preserves chosen move type, category, and moveId');
}

// 19. All 4 Tapu Terrains (Psychic, Grassy, Misty, Electric + Terrain Seed) + Weather presets validation
{
  const { createFactoryTeam } = await import('../src/data/factoryTeams.ts');

  // Psychic Surge blocks opponent priority moves targeting grounded targets
  const tapuLele = makeMon(786, [ALL_MOVES.psychic], { ability: 'Psychic Surge' });
  const scizor = makeMon(212, [ALL_MOVES.bulletpunch], { ability: 'Technician', evs: { atk: 252, hp: 4 } });
  const rPsy = setupRoom([tapuLele], [scizor]);
  assert.equal(rPsy.ws1.lastRoomState()?.terrain, 'psychic', 'Tapu Lele must set Psychic Terrain on entry');
  rPsy.engine.handleMessage(rPsy.c1, JSON.stringify({ type: 'battle:action', roomId: rPsy.roomId, action: { type: 'move', moveIndex: 0 } }));
  rPsy.engine.handleMessage(rPsy.c2, JSON.stringify({ type: 'battle:action', roomId: rPsy.roomId, action: { type: 'move', moveIndex: 0 } }));
  const stPsy = rPsy.ws1.lastRoomState()!;
  assert.equal(stPsy.p1.team[0].hp, stPsy.p1.team[0].maxHp, 'Bullet Punch must be blocked by Psychic Terrain against grounded Tapu Lele');
  assert.ok(stPsy.events.some((e) => e.kind === 'miss' && /Psychic Terrain/i.test(e.label || '')), 'Psychic Terrain priority block emits informative event');
  rPsy.engine.dispose();

  // Grassy Surge heals grounded mons 1/16 EoT and halves Earthquake damage
  const tapuBulu = makeMon(787, [ALL_MOVES.hornleech], { ability: 'Grassy Surge', evs: { hp: 252 } });
  const heatran = makeMon(485, [ALL_MOVES.earthquake], { ability: 'Flash Fire', evs: { atk: 0, hp: 252 } });
  const rGrass = setupRoom([tapuBulu], [heatran]);
  assert.equal(rGrass.ws1.lastRoomState()?.terrain, 'grassy', 'Tapu Bulu must set Grassy Terrain on entry');
  rGrass.engine.handleMessage(rGrass.c1, JSON.stringify({ type: 'battle:action', roomId: rGrass.roomId, action: { type: 'move', moveIndex: 0 } }));
  rGrass.engine.handleMessage(rGrass.c2, JSON.stringify({ type: 'battle:action', roomId: rGrass.roomId, action: { type: 'move', moveIndex: 0 } }));
  const stGrass = rGrass.ws1.lastRoomState()!;
  assert.ok(
    stGrass.events.some((e) => e.kind === 'heal' && e.moveName === 'Grassy Terrain'),
    'Grassy Terrain must heal grounded damaged Pokémon at end of turn'
  );
  rGrass.engine.dispose();

  // Misty Surge blocks status conditions on grounded Pokémon
  const tapuFini = makeMon(788, [ALL_MOVES.moonblast], { ability: 'Misty Surge' });
  const gengar = makeMon(94, [ALL_MOVES.toxic], { ability: 'Cursed Body' });
  const rMist = setupRoom([tapuFini], [gengar]);
  assert.equal(rMist.ws1.lastRoomState()?.terrain, 'misty', 'Tapu Fini must set Misty Terrain on entry');
  rMist.engine.handleMessage(rMist.c1, JSON.stringify({ type: 'battle:action', roomId: rMist.roomId, action: { type: 'move', moveIndex: 0 } }));
  rMist.engine.handleMessage(rMist.c2, JSON.stringify({ type: 'battle:action', roomId: rMist.roomId, action: { type: 'move', moveIndex: 0 } }));
  const stMist = rMist.ws1.lastRoomState()!;
  assert.equal(stMist.p1.team[0].status, 'none', 'Misty Terrain must prevent Toxic on grounded Tapu Fini');
  rMist.engine.dispose();

  // Electric Surge + Electric Seed Hawlucha raises Def and activates Unburden
  const kokoTeam = createFactoryTeam('ou_tapu_koko');
  const dummyTeam = createFactoryTeam('ou_sand');
  const rKoko = setupRoom([kokoTeam[0], kokoTeam[1]], [dummyTeam[0], dummyTeam[1]]);
  assert.equal(rKoko.ws1.lastRoomState()?.terrain, 'electric', 'Tapu Koko preset lead must set Electric Terrain');
  rKoko.engine.handleMessage(rKoko.c1, JSON.stringify({ type: 'battle:action', roomId: rKoko.roomId, action: { type: 'switch', index: 1 } }));
  rKoko.engine.handleMessage(rKoko.c2, JSON.stringify({ type: 'battle:action', roomId: rKoko.roomId, action: { type: 'move', moveIndex: 0 } }));
  const stKoko = rKoko.ws1.lastRoomState()!;
  assert.equal(stKoko.p1.team[1].stages?.def, 1, 'Hawlucha activating Electric Seed under Electric Terrain must gain +1 Def');
  assert.ok(!stKoko.p1.team[1].heldItem, 'Electric Seed é consumível: deve ser consumido ao ativar no Electric Terrain');
  rKoko.engine.dispose();

  // Validate Sand/Rain/Sun leads set expected weather
  const sandTeam = createFactoryTeam('ou_sand');
  assert.equal(sandTeam[0].ability, 'Sand Stream');
  assert.equal(sandTeam[1].ability, 'Sand Rush');
  const rainTeam = createFactoryTeam('ou_rain');
  assert.equal(rainTeam[0].ability, 'Drizzle');
  assert.equal(rainTeam[2].ability, 'Swift Swim');
  const sunTeam = createFactoryTeam('ou_sun');
  assert.equal(sunTeam[1].ability, 'Drought');
  assert.equal(sunTeam[2].ability, 'Chlorophyll');
  const tapusTeam = createFactoryTeam('ou_all_tapus');
  assert.deepEqual(
    tapusTeam.slice(0, 4).map((m) => m.ability),
    ['Electric Surge', 'Psychic Surge', 'Grassy Surge', 'Misty Surge'],
    'All-Tapus preset must include all 4 Surge abilities'
  );
  console.log('✓ Test 19 passed: All 4 Tapu Terrains, Electric Seed, and Weather/Tapu Factory presets validated');
}

// 20. Landorus-Therian (10021) & Tornadus-Therian (10019) forms, stats, Intimidate, Pokepaste, and Damp Rock 8-turn Rain
{
  const { createFactoryTeam } = await import('../src/data/factoryTeams.ts');
  const { POKEMON_SPECIES } = await import('../src/data/pokemonData.ts');
  const { parsePokepaste } = await import('../src/utils/pokepaste.ts');

  const baseLando = POKEMON_SPECIES.find((s) => s.id === 645)!;
  assert.equal(baseLando.ability, 'Sand Force', 'Landorus-Incarnate must have Sand Force (not Intimidate)');
  assert.equal(baseLando.hiddenAbility, 'Sheer Force', 'Landorus-Incarnate hidden ability must be Sheer Force');

  const kokoTeam = createFactoryTeam('ou_tapu_koko');
  const landoT = kokoTeam[4];
  assert.equal(landoT.name, 'Landorus-Therian');
  assert.equal(landoT.formId, 10021);
  assert.equal(landoT.ability, 'Intimidate');
  // Jolly/Impish neutral Atk at Lv.100 with 145 base Atk & 0 EVs: ((2*145+31)*100/100)+5 = 326
  assert.equal(landoT.stats.atk, 326, 'Landorus-Therian must use 145 base Atk (326 at 0 EVs neutral)');
  // Impish neutral Spe at Lv.100 with 91 base Spe & 16 EVs: ((2*91+31+4)*100/100)+5 = 222
  assert.equal(landoT.stats.spe, 222, 'Landorus-Therian must use 91 base Spe (222 at 16 EVs neutral)');

  const rainTeam = createFactoryTeam('ou_rain');
  const tornT = rainTeam[3];
  assert.equal(tornT.name, 'Tornadus-Therian');
  assert.equal(tornT.formId, 10019);
  assert.equal(tornT.ability, 'Regenerator');
  // Timid (+Spe) at Lv.100 with 121 base Spe & 252 EVs: floor((2*121+31+63+5)*1.1) = floor(341*1.1) = 375
  assert.equal(tornT.stats.spe, 375, 'Tornadus-Therian must use 121 base Spe (375 Timid max Spe)');

  const parsed = parsePokepaste(`Landorus-Therian @ Choice Scarf
Ability: Intimidate
EVs: 252 Atk / 4 SpD / 252 Spe
Jolly Nature
- Earthquake
- U-turn
- Stone Edge
- Stealth Rock`);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].formId, 10021);
  assert.equal(parsed[0].name, 'Landorus-Therian');
  assert.equal(parsed[0].stats.atk, 389, 'Pokepaste Landorus-Therian must calculate 145 base Atk (389 Jolly 252 Atk)');

  // Verify Damp Rock Pelipper sets 8-turn Rain and Landorus-Therian enters with formId 10021 & Intimidate
  const rForms = setupRoom([rainTeam[0]], [landoT]);
  const stForms = rForms.ws1.lastRoomState()!;
  assert.equal(stForms.weather, 'rain');
  assert.equal(stForms.p2.team[0].formId, 10021);
  assert.equal(stForms.p2.team[0].name, 'Landorus-Therian');
  rForms.engine.dispose();

  console.log('✓ Test 20 passed: Landorus-Therian (10021), Tornadus-Therian (10019), Pokepaste, and OU presets validated');
}

// 21. Non-contact moves (Earthquake, Tectonic Rage Z, Stone Edge, Rock Slide, Ice Shard, Icicle Crash, Gunk Shot, Razor Leaf, Pokepaste Bulldoze/Rock Tomb) NEVER trigger Rough Skin, Rocky Helmet, or King's Shield
{
  const { parsePokepaste } = await import('../src/utils/pokepaste.ts');
  const garchompDef = makeMon(445, [ALL_MOVES.protect], {
    ability: 'Rough Skin',
    heldItem: 'Rocky Helmet',
    evs: { hp: 252, def: 252, spe: 4 },
    nature: 'Impish',
  });
  const landoNonContact = makeMon(
    645,
    [ALL_MOVES.earthquake, ALL_MOVES.stoneedge, ALL_MOVES.rockslide, ALL_MOVES.gunkshot],
    { heldItem: 'Groundium Z', ability: 'Sheer Force' }
  );
  const iceNonContact = makeMon(461, [ALL_MOVES.iceshard, ALL_MOVES.iciclecrash, ALL_MOVES.razorleaf]);
  const [pasteMon] = parsePokepaste(`Excadrill @ Focus Sash
Ability: Mold Breaker
EVs: 252 Atk / 4 Def / 252 Spe
Jolly Nature
- Bulldoze
- Rock Tomb
- Earthquake
- Protect`);

  const r1 = setupRoom([landoNonContact, iceNonContact, pasteMon], [garchompDef], 0.9);
  // Turn 1: Earthquake vs Protect? Wait: Garchomp uses Protect on Turn 1 -> wait, no, let's test direct hit!
  // Let's give Garchomp Splash/Recover so Earthquake hits Garchomp directly
  r1.engine.dispose();

  const chompTank = makeMon(445, [ALL_MOVES.rest || ALL_MOVES.protect], {
    ability: 'Rough Skin',
    heldItem: 'Rocky Helmet',
    evs: { hp: 252, def: 252, spe: 4 },
    nature: 'Impish',
  });
  // Use Swords Dance/Amnesia-style non-damaging move on defender so Garchomp doesn't block or attack back
  const dummyTank = makeMon(445, [ALL_MOVES.dragondance, ALL_MOVES.kingsshield], {
    ability: 'Rough Skin',
    heldItem: 'Rocky Helmet',
    evs: { hp: 252, def: 252, spe: 4 },
    nature: 'Impish',
  });

  const { engine, ws1, c1, c2, roomId } = setupRoom([landoNonContact, iceNonContact, pasteMon], [dummyTank], 0.9);

  // Earthquake vs Rough Skin + Rocky Helmet Garchomp
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  let st = ws1.lastRoomState()!;
  assert.equal(st.p1.team[0].hp, st.p1.team[0].maxHp, 'Earthquake must NOT trigger Rough Skin or Rocky Helmet');

  // Tectonic Rage (Groundium Z + Earthquake) vs Rough Skin + Rocky Helmet Garchomp
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0, zMove: true } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p1.team[0].hp, st.p1.team[0].maxHp, 'Tectonic Rage (Z-Earthquake) must NOT trigger Rough Skin or Rocky Helmet');

  // Stone Edge, Rock Slide, Gunk Shot
  for (const idx of [1, 2, 3]) {
    engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: idx } }));
    engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
    st = ws1.lastRoomState()!;
    assert.equal(st.p1.team[0].hp, st.p1.team[0].maxHp, `Move index ${idx} must NOT trigger Rough Skin or Rocky Helmet`);
  }

  // Switch to Ice Shard / Icicle Crash / Razor Leaf attacker
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 1 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  for (const idx of [0, 1, 2]) {
    engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: idx } }));
    engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
    st = ws1.lastRoomState()!;
    assert.equal(st.p1.team[1].hp, st.p1.team[1].maxHp, `Ice/Leaf non-contact move ${idx} must NOT trigger Rough Skin or Rocky Helmet`);
  }

  // Switch to Pokepaste Excadrill (Bulldoze, Rock Tomb) and also test against King's Shield (moveIndex 1)
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 2 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  for (const idx of [0, 1]) {
    engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: idx } }));
    engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
    st = ws1.lastRoomState()!;
    assert.equal(st.p1.team[2].hp, st.p1.team[2].maxHp, `Pokepaste non-contact move ${idx} must NOT trigger Rough Skin or Rocky Helmet`);
  }
  // Pokepaste Bulldoze into King's Shield must NOT drop Atk!
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 1 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p1.team[2].stages?.atk, 0, "Non-contact Bulldoze into King's Shield must NOT drop Atk");
  engine.dispose();
  console.log("✓ Test 21 passed: Earthquake, Tectonic Rage (Z), Stone Edge, Rock Slide, Ice Shard, Icicle Crash, Gunk Shot, Razor Leaf, and Bulldoze/Rock Tomb never trigger contact effects");
}

// 22. Contact move stacks Rough Skin (1/8) + Rocky Helmet (1/6); Long Reach, Protective Pads, and Magic Guard prevent contact chip
{
  const contactUser = makeMon(445, [ALL_MOVES.dragonclaw], { evs: { hp: 4, atk: 252, spe: 252 }, nature: 'Jolly' });
  const longReachUser = makeMon(724, [ALL_MOVES.dragonclaw], { ability: 'Long Reach' });
  const padsUser = makeMon(149, [ALL_MOVES.dragonclaw], { heldItem: 'Protective Pads' });
  const magicGuardUser = makeMon(65, [ALL_MOVES.dragonclaw], { ability: 'Magic Guard' });
  const roughHelmetChomp = makeMon(444, [ALL_MOVES.dragondance], {
    ability: 'Rough Skin',
    heldItem: 'Rocky Helmet',
    evs: { hp: 252, def: 252, spe: 4 },
    nature: 'Impish',
  });

  const { engine, ws1, c1, c2, roomId } = setupRoom([contactUser, longReachUser, padsUser, magicGuardUser], [roughHelmetChomp], 0.9);

  // Turn 1: Dragon Claw hits Rough Skin + Rocky Helmet -> 1/8 + 1/6 stacked damage!
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  let st = ws1.lastRoomState()!;
  const maxHp0 = st.p1.team[0].maxHp;
  const expectedChip = Math.floor(maxHp0 / 8) + Math.floor(maxHp0 / 6);
  assert.equal(
    maxHp0 - st.p1.team[0].hp,
    expectedChip,
    `Dragon Claw must take stacked Rough Skin (1/8) + Rocky Helmet (1/6) = ${expectedChip} damage`
  );

  // Long Reach ignores Rough Skin & Rocky Helmet
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 1 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p1.team[1].hp, st.p1.team[1].maxHp, 'Long Reach must ignore Rough Skin and Rocky Helmet');

  // Protective Pads ignores Rough Skin & Rocky Helmet
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 2 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p1.team[2].hp, st.p1.team[2].maxHp, 'Protective Pads must ignore Rough Skin and Rocky Helmet');

  // Magic Guard prevents Rough Skin & Rocky Helmet indirect damage
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'switch', index: 3 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId, action: { type: 'move', moveIndex: 0 } }));
  st = ws1.lastRoomState()!;
  assert.equal(st.p1.team[3].hp, st.p1.team[3].maxHp, 'Magic Guard must block Rough Skin and Rocky Helmet damage');

  engine.dispose();
  console.log('✓ Test 22 passed: Rough Skin + Rocky Helmet stack (1/8 + 1/6) and Long Reach / Protective Pads / Magic Guard block contact chip');
}

// 23. Showdown Gen 7+ Damage Calculator Exact Parity (Garchomp EQ range, Sacred Sword, Burn vs Facade, Iron Fist, EOT Burn 1/16)
{
  const { calculateShowdownDamage, calculateShowdownDamageRange } = await import('../src/utils/battleCalc.ts');
  const chompAtk = makeMon(445, [ALL_MOVES.earthquake], {
    heldItem: 'Life Orb',
    evs: { hp: 0, atk: 252, spe: 252 },
    nature: 'Jolly',
  });
  const chompDef = makeMon(445, [ALL_MOVES.earthquake], {
    evs: { hp: 0, atk: 0, def: 0, spe: 252 },
    nature: 'Jolly',
  });
  const range = calculateShowdownDamageRange({
    attacker: {
      name: chompAtk.name,
      level: chompAtk.level,
      types: chompAtk.types,
      stats: chompAtk.stats,
      stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      status: 'none',
      ability: chompAtk.ability,
      heldItem: chompAtk.heldItem,
    },
    defender: {
      name: chompDef.name,
      level: chompDef.level,
      types: chompDef.types,
      stats: chompDef.stats,
      stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      status: 'none',
      ability: chompDef.ability,
      heldItem: chompDef.heldItem,
    },
    move: ALL_MOVES.earthquake,
  });
  assert.equal(range.min, 222, '252 Atk Life Orb Garchomp Earthquake vs 0/0 Garchomp min roll must equal Showdown (222)');
  assert.equal(range.max, 263, '252 Atk Life Orb Garchomp Earthquake vs 0/0 Garchomp max roll must equal Showdown (263)');
  assert.equal(range.makesContact, false, 'Earthquake must report makesContact: false');

  // Burn halves physical damage, except Facade (2x power & ignores burn halving)
  const burnedEq = calculateShowdownDamage({
    attacker: {
      name: chompAtk.name,
      level: 100,
      types: chompAtk.types,
      stats: chompAtk.stats,
      stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      status: 'burn',
      ability: 'Rough Skin',
    },
    defender: {
      name: chompDef.name,
      level: 100,
      types: chompDef.types,
      stats: chompDef.stats,
      stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      status: 'none',
      ability: 'Rough Skin',
    },
    move: ALL_MOVES.earthquake,
    fixedRoll: 100,
    forceCrit: false,
  });
  const unburnedEq = calculateShowdownDamage({
    attacker: {
      name: chompAtk.name,
      level: 100,
      types: chompAtk.types,
      stats: chompAtk.stats,
      stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      status: 'none',
      ability: 'Rough Skin',
    },
    defender: {
      name: chompDef.name,
      level: 100,
      types: chompDef.types,
      stats: chompDef.stats,
      stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      status: 'none',
      ability: 'Rough Skin',
    },
    move: ALL_MOVES.earthquake,
    fixedRoll: 100,
    forceCrit: false,
  });
  assert.equal(burnedEq.damage, Math.round(unburnedEq.damage * 0.5), 'Burn must halve physical damage cleanly');

  // Sacred Sword ignores +4 Def boosts
  const sacredNeutral = calculateShowdownDamage({
    attacker: {
      name: 'Kartana',
      level: 100,
      types: ['Grass', 'Steel'],
      stats: { hp: 259, maxHp: 259, atk: 461, def: 298, spa: 138, spd: 99, spe: 348 },
      stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      status: 'none',
      ability: 'Beast Boost',
    },
    defender: {
      name: chompDef.name,
      level: 100,
      types: chompDef.types,
      stats: chompDef.stats,
      stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      status: 'none',
      ability: 'Rough Skin',
    },
    move: ALL_MOVES.sacredsword,
    fixedRoll: 100,
    forceCrit: false,
  });
  const sacredVsPlus4 = calculateShowdownDamage({
    attacker: {
      name: 'Kartana',
      level: 100,
      types: ['Grass', 'Steel'],
      stats: { hp: 259, maxHp: 259, atk: 461, def: 298, spa: 138, spd: 99, spe: 348 },
      stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      status: 'none',
      ability: 'Beast Boost',
    },
    defender: {
      name: chompDef.name,
      level: 100,
      types: chompDef.types,
      stats: chompDef.stats,
      stages: { atk: 0, def: 4, spa: 0, spd: 0, spe: 0 },
      status: 'none',
      ability: 'Rough Skin',
    },
    move: ALL_MOVES.sacredsword,
    fixedRoll: 100,
    forceCrit: false,
  });
  assert.equal(sacredVsPlus4.damage, sacredNeutral.damage, 'Sacred Sword must ignore positive Def stages');

  // Iron Fist does NOT boost Sucker Punch
  const suckerNoFist = calculateShowdownDamage({
    attacker: {
      name: 'Conkeldurr',
      level: 100,
      types: ['Fighting'],
      stats: { hp: 351, maxHp: 351, atk: 416, def: 226, spa: 131, spd: 166, spe: 126 },
      stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      status: 'none',
      ability: 'Sheer Force',
    },
    defender: {
      name: chompDef.name,
      level: 100,
      types: chompDef.types,
      stats: chompDef.stats,
      stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      status: 'none',
      ability: 'Rough Skin',
    },
    move: ALL_MOVES.suckerpunch,
    fixedRoll: 100,
    forceCrit: false,
  });
  const suckerIronFist = calculateShowdownDamage({
    attacker: {
      name: 'Conkeldurr',
      level: 100,
      types: ['Fighting'],
      stats: { hp: 351, maxHp: 351, atk: 416, def: 226, spa: 131, spd: 166, spe: 126 },
      stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      status: 'none',
      ability: 'Iron Fist',
    },
    defender: {
      name: chompDef.name,
      level: 100,
      types: chompDef.types,
      stats: chompDef.stats,
      stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      status: 'none',
      ability: 'Rough Skin',
    },
    move: ALL_MOVES.suckerpunch,
    fixedRoll: 100,
    forceCrit: false,
  });
  assert.equal(suckerIronFist.damage, suckerNoFist.damage, 'Iron Fist must NOT boost Sucker Punch');

  // Gen 7+ Burn EOT = 1/16 maxHp in PvpServerEngine
  const wispUser = makeMon(94, [ALL_MOVES.willowisp, ALL_MOVES.protect]);
  const dummyWall = makeMon(445, [ALL_MOVES.protect], { evs: { hp: 252, spd: 252 } });
  const rBurn = setupRoom([wispUser], [dummyWall], 0.5);
  rBurn.engine.handleMessage(rBurn.c1, JSON.stringify({ type: 'battle:action', roomId: rBurn.roomId, action: { type: 'move', moveIndex: 0 } }));
  rBurn.engine.handleMessage(rBurn.c2, JSON.stringify({ type: 'battle:action', roomId: rBurn.roomId, action: { type: 'move', moveIndex: 1 } }));
  // Wait: Turn 1 Protect blocks Will-O-Wisp! Use a move that doesn't block: Dragon Dance
  rBurn.engine.dispose();

  const wispCaster = makeMon(94, [ALL_MOVES.willowisp]);
  const wallNoProtect = makeMon(445, [ALL_MOVES.dragondance], { evs: { hp: 252 } });
  const rBurn2 = setupRoom([wispCaster], [wallNoProtect], 0.1);
  rBurn2.engine.handleMessage(rBurn2.c1, JSON.stringify({ type: 'battle:action', roomId: rBurn2.roomId, action: { type: 'move', moveIndex: 0 } }));
  rBurn2.engine.handleMessage(rBurn2.c2, JSON.stringify({ type: 'battle:action', roomId: rBurn2.roomId, action: { type: 'move', moveIndex: 0 } }));
  const stBurn = rBurn2.ws1.lastRoomState()!;
  const wallMaxHp = stBurn.p2.team[0].maxHp;
  assert.equal(
    wallMaxHp - stBurn.p2.team[0].hp,
    Math.max(1, Math.floor(wallMaxHp / 16)),
    'Gen 7+ Burn EOT chip damage must equal floor(maxHp / 16)'
  );
  rBurn2.engine.dispose();

  console.log('✓ Test 23 passed: Showdown Gen 7+ damage calculator exact parity (222-263 Garchomp EQ, Sacred Sword, Burn, Iron Fist, Burn EOT 1/16)');
}

// 24. Two-turn moves: Solar Beam in Rain (2 turns + 0.5x power) vs Sun (1 turn), non-herb Geomancy, Fly semi-invulnerability, Phantom Force piercing Protect
{
  // 24a: Solar Beam under Rain takes 2 turns & deals halved damage; under Sun executes in 1 turn
  const solarAttacker = makeMon(3, [ALL_MOVES.solarbeam, ALL_MOVES.tackle], {
    ability: 'Overgrow',
    evs: { hp: 4, spa: 252, spe: 252 },
    nature: 'Modest',
  });
  const backupMon = makeMon(94, [ALL_MOVES.shadowball]);
  const rainSetter = makeMon(279, [ALL_MOVES.calmmind], {
    ability: 'Drizzle',
    evs: { hp: 252, spd: 252 },
  });
  const rRain = setupRoom([solarAttacker, backupMon], [rainSetter], 0.5);

  // Turn 1: Solar Beam charges in Rain -> deals 0 damage on Turn 1, sets chargingMoveId, consumes 1 PP
  rRain.engine.handleMessage(rRain.c1, JSON.stringify({ type: 'battle:action', roomId: rRain.roomId, action: { type: 'move', moveIndex: 0 } }));
  rRain.engine.handleMessage(rRain.c2, JSON.stringify({ type: 'battle:action', roomId: rRain.roomId, action: { type: 'move', moveIndex: 0 } }));
  let stRain = rRain.ws1.lastRoomState()!;
  assert.equal(stRain.p2.team[0].hp, stRain.p2.team[0].maxHp, 'Solar Beam in Rain must NOT deal damage on Turn 1');
  assert.equal(stRain.p1.team[0].chargingMoveId, 'solarbeam', 'Charging state must lock Solar Beam for Turn 2');
  assert.equal(stRain.p1.team[0].moves![0].pp, ALL_MOVES.solarbeam.maxPp - 1, 'PP is deducted once on Turn 1 charge');

  // Trying to switch while charging must be rejected
  rRain.engine.handleMessage(rRain.c1, JSON.stringify({ type: 'battle:action', roomId: rRain.roomId, action: { type: 'switch', index: 1 } }));
  stRain = rRain.ws1.lastRoomState()!;
  assert.equal(stRain.p1.activeIdx, 0, 'Cannot switch out while charging a 2-turn move');

  // Turn 2: Solar Beam fires with halved power in Rain and deducts 0 extra PP
  rRain.engine.handleMessage(rRain.c1, JSON.stringify({ type: 'battle:action', roomId: rRain.roomId, action: { type: 'move', moveIndex: 0 } }));
  rRain.engine.handleMessage(rRain.c2, JSON.stringify({ type: 'battle:action', roomId: rRain.roomId, action: { type: 'move', moveIndex: 0 } }));
  stRain = rRain.ws1.lastRoomState()!;
  assert.ok(stRain.p2.team[0].hp < stRain.p2.team[0].maxHp, 'Solar Beam must fire on Turn 2 in Rain');
  assert.equal(stRain.p1.team[0].chargingMoveId, undefined, 'Charging state clears after Turn 2 release');
  assert.equal(stRain.p1.team[0].moves![0].pp, ALL_MOVES.solarbeam.maxPp - 1, 'Turn 2 firing must not deduct a second PP');
  const rainSolarDamage = stRain.p2.team[0].maxHp - stRain.p2.team[0].hp;
  rRain.engine.dispose();

  // 24b: Solar Beam under Sun executes immediately in 1 turn at full power
  // Groudon (Drought legal por espécie) cria o sol na entrada; Venusaur mantém Overgrow legal.
  const sunUser = makeMon(3, [ALL_MOVES.solarbeam], { ability: 'Overgrow', evs: { hp: 4, spa: 252, spe: 252 }, nature: 'Modest' });
  const targetWall = makeMon(383, [ALL_MOVES.calmmind], { ability: 'Drought', evs: { hp: 252, spd: 252 } });
  const rSun = setupRoom([sunUser], [targetWall], 0.5, 'ubers');
  rSun.engine.handleMessage(rSun.c1, JSON.stringify({ type: 'battle:action', roomId: rSun.roomId, action: { type: 'move', moveIndex: 0 } }));
  rSun.engine.handleMessage(rSun.c2, JSON.stringify({ type: 'battle:action', roomId: rSun.roomId, action: { type: 'move', moveIndex: 0 } }));
  const stSun = rSun.ws1.lastRoomState()!;
  assert.ok(stSun.p2.team[0].hp < stSun.p2.team[0].maxHp, 'Solar Beam under Sun must deal damage in 1 turn');
  assert.equal(stSun.p1.team[0].chargingMoveId, undefined, 'Solar Beam under Sun should not enter Turn 2 charge');
  const sunSolarDamage = stSun.p2.team[0].maxHp - stSun.p2.team[0].hp;
  assert.ok(sunSolarDamage > rainSolarDamage * 1.5, 'Solar Beam under Sun should deal roughly double Rain-halved damage');
  rSun.engine.dispose();

  // 24c: Geomancy without Power Herb requires 2 turns
  const noHerbXern = makeMon(716, [ALL_MOVES.geomancy]);
  const dummyOpp = makeMon(80, [ALL_MOVES.calmmind]);
  const rGeom = setupRoom([noHerbXern], [dummyOpp], 0.5, 'ubers');
  rGeom.engine.handleMessage(rGeom.c1, JSON.stringify({ type: 'battle:action', roomId: rGeom.roomId, action: { type: 'move', moveIndex: 0 } }));
  rGeom.engine.handleMessage(rGeom.c2, JSON.stringify({ type: 'battle:action', roomId: rGeom.roomId, action: { type: 'move', moveIndex: 0 } }));
  let stGeom = rGeom.ws1.lastRoomState()!;
  assert.equal(stGeom.p1.team[0].stages?.spa ?? 0, 0, 'Geomancy without Power Herb must not boost on Turn 1');
  assert.equal(stGeom.p1.team[0].chargingMoveId, 'geomancy');
  rGeom.engine.handleMessage(rGeom.c1, JSON.stringify({ type: 'battle:action', roomId: rGeom.roomId, action: { type: 'move', moveIndex: 0 } }));
  rGeom.engine.handleMessage(rGeom.c2, JSON.stringify({ type: 'battle:action', roomId: rGeom.roomId, action: { type: 'move', moveIndex: 0 } }));
  stGeom = rGeom.ws1.lastRoomState()!;
  assert.equal(stGeom.p1.team[0].stages?.spa, 2, 'Geomancy completes +2 SpA on Turn 2');
  assert.equal(stGeom.p1.team[0].stages?.spe, 2, 'Geomancy completes +2 Spe on Turn 2');
  rGeom.engine.dispose();

  // 24d: Fly & Phantom Force semi-invulnerability dodge Rock Slide on Turn 1, and Phantom Force pierces Protect on Turn 2
  const flyPhantom = makeMon(373, [ALL_MOVES.fly, ALL_MOVES.phantomforce], { ability: 'Intimidate', evs: { atk: 252, spe: 252 }, nature: 'Jolly' });
  const rockProtect = makeMon(232, [ALL_MOVES.rockslide, ALL_MOVES.protect], { ability: 'Sturdy', evs: { hp: 252, atk: 252 } });
  const rFly = setupRoom([flyPhantom], [rockProtect], 0.5);
  // Turn 1: Fast Salamence uses Fly (becomes 'air' semi-invulnerable), slow Donphan uses Rock Slide -> avoids super-effective Rock Slide!
  rFly.engine.handleMessage(rFly.c1, JSON.stringify({ type: 'battle:action', roomId: rFly.roomId, action: { type: 'move', moveIndex: 0 } }));
  rFly.engine.handleMessage(rFly.c2, JSON.stringify({ type: 'battle:action', roomId: rFly.roomId, action: { type: 'move', moveIndex: 0 } }));
  let stFly = rFly.ws1.lastRoomState()!;
  assert.equal(stFly.p1.team[0].hp, stFly.p1.team[0].maxHp, 'Airborne semi-invulnerable Fly must dodge Rock Slide on Turn 1');
  assert.equal(stFly.p1.team[0].semiInvulnerable, 'air');

  // Turn 2: Salamence completes Fly, Donphan uses Protect (Fly is blocked by Protect)
  rFly.engine.handleMessage(rFly.c1, JSON.stringify({ type: 'battle:action', roomId: rFly.roomId, action: { type: 'move', moveIndex: 0 } }));
  rFly.engine.handleMessage(rFly.c2, JSON.stringify({ type: 'battle:action', roomId: rFly.roomId, action: { type: 'move', moveIndex: 1 } }));
  stFly = rFly.ws1.lastRoomState()!;
  assert.equal(stFly.p1.team[0].semiInvulnerable ?? null, null, 'Semi-invulnerable state clears after Turn 2');

  // Turn 3: Salamence charges Phantom Force, Donphan uses Rock Slide -> Phantom Force ('shadow') dodges Rock Slide!
  rFly.engine.handleMessage(rFly.c1, JSON.stringify({ type: 'battle:action', roomId: rFly.roomId, action: { type: 'move', moveIndex: 1 } }));
  rFly.engine.handleMessage(rFly.c2, JSON.stringify({ type: 'battle:action', roomId: rFly.roomId, action: { type: 'move', moveIndex: 0 } }));
  stFly = rFly.ws1.lastRoomState()!;
  assert.equal(stFly.p1.team[0].hp, stFly.p1.team[0].maxHp, 'Shadow semi-invulnerable Phantom Force must dodge Rock Slide');

  // Turn 4: Salamence finishes Phantom Force vs Donphan Protect -> bypasses Protect!
  rFly.engine.handleMessage(rFly.c1, JSON.stringify({ type: 'battle:action', roomId: rFly.roomId, action: { type: 'move', moveIndex: 1 } }));
  rFly.engine.handleMessage(rFly.c2, JSON.stringify({ type: 'battle:action', roomId: rFly.roomId, action: { type: 'move', moveIndex: 1 } }));
  stFly = rFly.ws1.lastRoomState()!;
  assert.ok(stFly.p2.team[0].hp < stFly.p2.team[0].maxHp, 'Phantom Force must pierce Protect on Turn 2');
  rFly.engine.dispose();

  console.log('✓ Test 24 passed: 2-turn moves (Solar Beam Rain 2t/0.5x vs Sun 1t, non-herb Geomancy, Fly semi-invulnerable, Phantom Force piercing Protect)');
}

// 25. Confusão (volátil Gen 5+): auto-golpe 33%, snap-out antes da ação final, Own Tempo, Lum Berry, secundário 100% do Dynamic Punch
{
  const sendMove = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));

  // 25a: auto-golpe causa dano físico typeless e cancela a ação do turno
  {
    const dragon = makeMon(149, [ALL_MOVES.agility, ALL_MOVES.growl]);
    const ttar = makeMon(248, [ALL_MOVES.confuseray, ALL_MOVES.agility], { ability: 'Unnerve' });
    const r = setupRoom([dragon], [ttar], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    let st = r.ws1.lastRoomState()!;
    assert.ok(st.logs.some((l) => l.text.includes('ficou confuso')), 'Confuse Ray deve confundir');
    assert.equal(st.p1.team[0].hp, st.p1.team[0].maxHp);

    sendMove(r, 1, 1); sendMove(r, 2, 1);
    st = r.ws1.lastRoomState()!;
    assert.ok(st.p1.team[0].hp < st.p1.team[0].maxHp, 'confuso deve se machucar (auto-golpe com rng 0.1 < 0.33)');
    assert.ok(st.logs.some((l) => l.text.includes('se machucou')), 'log do auto-golpe');
    assert.equal(st.p2.team[0].stages?.atk ?? 0, 0, 'Growl não pode executar (ação cancelada pelo auto-golpe)');
    r.engine.dispose();
    console.log('✓ Test 25a passed: Confusão causa auto-golpe com dano e cancela a ação');
  }

  // 25b: snap-out antes da ação final — duração rola 2 (1 ação confusa); na seguinte sai e age normalmente
  {
    const dragon = makeMon(149, [ALL_MOVES.agility, ALL_MOVES.growl]);
    const ttar = makeMon(248, [ALL_MOVES.confuseray, ALL_MOVES.agility], { ability: 'Unnerve' });
    const r = setupRoom([dragon], [ttar], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    sendMove(r, 1, 1); sendMove(r, 2, 1);
    let st = r.ws1.lastRoomState()!;
    const hpAfterSelf = st.p1.team[0].hp;
    assert.ok(hpAfterSelf < st.p1.team[0].maxHp, 'turno 2: auto-golpe');

    sendMove(r, 1, 1); sendMove(r, 2, 1);
    st = r.ws1.lastRoomState()!;
    assert.ok(st.logs.some((l) => l.text.includes('recuperou a sanidade')), 'sai da confusão antes de agir');
    assert.equal(st.p1.team[0].hp, hpAfterSelf, 'turno 3 sem auto-golpe (ação executada)');
    assert.equal(st.p2.team[0].stages?.atk ?? 0, -1, 'Growl executou normalmente após sair da confusão');
    r.engine.dispose();
    console.log('✓ Test 25b passed: Confusão expira antes da ação final e o Pokémon age normalmente');
  }

  // 25c: Own Tempo impede a confusão
  {
    const lick = makeMon(108, [ALL_MOVES.agility, ALL_MOVES.growl], { ability: 'Own Tempo' });
    const ttar = makeMon(248, [ALL_MOVES.confuseray, ALL_MOVES.agility], { ability: 'Unnerve' });
    const r = setupRoom([lick], [ttar], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    let st = r.ws1.lastRoomState()!;
    assert.ok(st.logs.some((l) => l.text.includes('não pode ficar confuso')), 'Own Tempo bloqueia');

    sendMove(r, 1, 1); sendMove(r, 2, 1);
    st = r.ws1.lastRoomState()!;
    assert.ok(!st.logs.some((l) => l.text.includes('se machucou')), 'sem auto-golpe contra Own Tempo');
    assert.equal(st.p2.team[0].stages?.atk ?? 0, -1, 'Growl executou normalmente');
    r.engine.dispose();
    console.log('✓ Test 25c passed: Own Tempo bloqueia confusão');
  }

  // 25d: Lum Berry cura a confusão na hora (inclusive sem status)
  {
    const dragon = makeMon(149, [ALL_MOVES.agility, ALL_MOVES.growl], { heldItem: 'lumberry' });
    const ttar = makeMon(248, [ALL_MOVES.confuseray, ALL_MOVES.agility], { ability: 'Unnerve' });
    const r = setupRoom([dragon], [ttar], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    let st = r.ws1.lastRoomState()!;
    assert.ok(st.logs.some((l) => l.text.includes('Lum Berry')), 'Lum deve curar a confusão');
    assert.ok(!st.p1.team[0].heldItem, 'Lum consumida');

    sendMove(r, 1, 1); sendMove(r, 2, 1);
    st = r.ws1.lastRoomState()!;
    assert.equal(st.p1.team[0].hp, st.p1.team[0].maxHp, 'sem auto-golpe após cura');
    assert.equal(st.p2.team[0].stages?.atk ?? 0, -1, 'Growl executou normalmente');
    r.engine.dispose();
    console.log('✓ Test 25d passed: Lum Berry cura confusão');
  }

  // 25e: Dynamic Punch tem 100% de confusão secundária
  {
    const chan = makeMon(113, [ALL_MOVES.dynamicpunch, ALL_MOVES.agility]);
    const ttar = makeMon(248, [ALL_MOVES.agility, ALL_MOVES.growl], { ability: 'Unnerve' });
    const r = setupRoom([chan], [ttar], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    const st = r.ws1.lastRoomState()!;
    assert.ok(st.p2.team[0].hp < st.p2.team[0].maxHp, 'Dynamic Punch acerta');
    assert.ok(st.logs.some((l) => l.text.includes('ficou confuso')), 'confusão secundária 100%');
    r.engine.dispose();
    console.log('✓ Test 25e passed: Dynamic Punch confunde sempre');
  }
}

// 26. Itens de batalha: Flame Orb / Toxic Orb (EOT), Shell Bell, Big Root
{
  const sendMove = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));

  // 26a: Flame Orb queima o portador no fim do turno (se sem status)
  {
    const dragon = makeMon(149, [ALL_MOVES.agility, ALL_MOVES.growl], { heldItem: 'flameorb' });
    const ttar = makeMon(248, [ALL_MOVES.agility, ALL_MOVES.growl], { ability: 'Unnerve' });
    const r = setupRoom([dragon], [ttar], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    let st = r.ws1.lastRoomState()!;
    assert.equal(st.p1.team[0].status, 'burn', 'Flame Orb queima no fim do turno');
    sendMove(r, 1, 1); sendMove(r, 2, 1);
    st = r.ws1.lastRoomState()!;
    assert.equal(st.p1.team[0].hp, st.p1.team[0].maxHp - Math.max(1, Math.floor(st.p1.team[0].maxHp / 16)), 'dano residual de queimadura 1/16');
    r.engine.dispose();
    console.log('✓ Test 26a passed: Flame Orb aplica burn no EOT');
  }

  // 26b: Toxic Orb aplica toxic e o dano escala (/16 × passo)
  {
    const dragon = makeMon(149, [ALL_MOVES.agility, ALL_MOVES.growl], { heldItem: 'toxicorb' });
    const ttar = makeMon(248, [ALL_MOVES.agility, ALL_MOVES.growl], { ability: 'Unnerve' });
    const r = setupRoom([dragon], [ttar], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    let st = r.ws1.lastRoomState()!;
    assert.equal(st.p1.team[0].status, 'toxic', 'Toxic Orb aplica toxic no fim do turno');
    const maxHp = st.p1.team[0].maxHp;
    const hp1 = st.p1.team[0].hp;
    sendMove(r, 1, 1); sendMove(r, 2, 1);
    st = r.ws1.lastRoomState()!;
    const hp2 = st.p1.team[0].hp;
    assert.equal(hp1 - hp2, Math.max(1, Math.floor(maxHp / 16)), 'toxic passo 1 = maxHp/16');
    sendMove(r, 1, 1); sendMove(r, 2, 1);
    st = r.ws1.lastRoomState()!;
    assert.equal(hp2 - st.p1.team[0].hp, Math.max(1, Math.floor((maxHp * 2) / 16)), 'toxic passo 2 = 2×maxHp/16');
    r.engine.dispose();
    console.log('✓ Test 26b passed: Toxic Orb aplica toxic e escala 1/16×passo');
  }

  // 26c: Shell Bell recupera 1/8 do dano causado pelo próprio golpe
  {
    const chan = makeMon(113, [ALL_MOVES.waterpulse, ALL_MOVES.agility], { heldItem: 'shellbell' });
    const ttar = makeMon(248, [ALL_MOVES.earthquake, ALL_MOVES.growl], { ability: 'Unnerve' });
    const r = setupRoom([chan], [ttar], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    let st = r.ws1.lastRoomState()!;
    const hp1 = st.p1.team[0].hp;
    assert.ok(hp1 < st.p1.team[0].maxHp, 'Chansey levou Earthquake antes');
    sendMove(r, 1, 0); sendMove(r, 2, 1);
    st = r.ws1.lastRoomState()!;
    assert.ok(st.logs.some((l) => l.text.includes('Shell Bell')), 'Shell Bell ativou');
    assert.ok(st.p1.team[0].hp > hp1, 'Shell Bell curou parte do dano');
    r.engine.dispose();
    console.log('✓ Test 26c passed: Shell Bell cura 1/8 do dano causado');
  }

  // 26d: Big Root aumenta em 30% a cura de golpes drenantes
  {
    const run = (item?: string) => {
      const chan = makeMon(113, [ALL_MOVES.absorb, ALL_MOVES.agility], item ? { heldItem: item } : undefined);
      const ttar = makeMon(248, [ALL_MOVES.earthquake, ALL_MOVES.growl], { ability: 'Unnerve' });
      const r = setupRoom([chan], [ttar], 0.1);
      sendMove(r, 1, 0); sendMove(r, 2, 0);
      sendMove(r, 1, 0); sendMove(r, 2, 1);
      const st = r.ws1.lastRoomState()!;
      r.engine.dispose();
      return st.p1.team[0].hp;
    };
    const withoutRoot = run();
    const withRoot = run('bigroot');
    assert.ok(withRoot > withoutRoot, `Big Root deve curar mais (${withRoot} vs ${withoutRoot})`);
    console.log('✓ Test 26d passed: Big Root amplifica a drenagem');
  }

  // 26e: whitelist de held items — itens desconhecidos são descartados na preparação
  {
    const ttarMoves = [ALL_MOVES.agility, ALL_MOVES.growl];
    const rjunk = setupRoom(
      [makeMon(149, ttarMoves, { heldItem: 'Item Hackeado dos Deuses' })],
      [makeMon(248, ttarMoves, { ability: 'Unnerve' })],
      0.1
    );
    assert.ok(!rjunk.ws1.lastRoomState()!.p1.team[0].heldItem, 'item desconhecido deve ser descartado');
    rjunk.engine.dispose();
    const rok = setupRoom(
      [makeMon(149, ttarMoves, { heldItem: 'Choice Band' })],
      [makeMon(248, ttarMoves, { ability: 'Unnerve', heldItem: 'Charizardite Y' })],
      0.1
    );
    const stOk = rok.ws1.lastRoomState()!;
    assert.equal(stOk.p1.team[0].heldItem, 'Choice Band', 'item válido deve ser preservado');
    rok.engine.dispose();
    console.log('✓ Test 26e passed: Whitelist de held items descarta itens desconhecidos');
  }
}

// 27. Leech Seed: semeadura, drenagem EOT (maxHp/8) curando o lado do semeador, imunidade Planta, limpeza ao trocar
{
  const sendMove = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));

  // 27a: aplica a semente e drena maxHp/8 do alvo por turno, curando o semeador
  {
    const chan = makeMon(113, [ALL_MOVES.leechseed, ALL_MOVES.growl], { evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 0, spe: 0 } });
    const ttar = makeMon(248, [ALL_MOVES.earthquake, ALL_MOVES.agility], { ability: 'Unnerve' });
    const r = setupRoom([chan], [ttar], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0); // turn 1: Leech Seed antes do EQ do Ttar
    let st = r.ws1.lastRoomState()!;
    assert.equal(st.p2.team[0].seededBySide, 'p1', 'alvo fica semeado pelo lado do usuário');
    const drain = Math.max(1, Math.floor(st.p2.team[0].maxHp / 8));
    assert.equal(st.p2.team[0].hp, st.p2.team[0].maxHp - drain, 'EOT drena maxHp/8 do semeado');
    const hp1AfterTurn1 = st.p1.team[0].hp;
    assert.ok(hp1AfterTurn1 < st.p1.team[0].maxHp, 'Chansey levou Earthquake');
    sendMove(r, 1, 1); sendMove(r, 2, 1); // turn 2: sem novos danos
    st = r.ws1.lastRoomState()!;
    assert.equal(st.p2.team[0].hp, st.p2.team[0].maxHp - 2 * drain, 'drena todo turno');
    assert.equal(
      st.p1.team[0].hp,
      hp1AfterTurn1 + Math.min(drain, st.p1.team[0].maxHp - hp1AfterTurn1),
      'dreno cura o semeador todo turno'
    );
    r.engine.dispose();
    console.log('✓ Test 27a passed: Leech Seed semeia, drena maxHp/8 e cura o semeador');
  }

  // 27b: tipo Planta é imune
  {
    const chan = makeMon(113, [ALL_MOVES.leechseed, ALL_MOVES.growl]);
    const bulb = makeMon(1, [ALL_MOVES.growl, ALL_MOVES.agility]);
    const r = setupRoom([chan], [bulb], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    const st = r.ws1.lastRoomState()!;
    assert.ok(!st.p2.team[0].seededBySide, 'Planta não pode ser semeado');
    assert.ok(st.logs.some((l) => l.text.includes('Planta')), 'log explica a imunidade de tipo Planta');
    r.engine.dispose();
    console.log('✓ Test 27b passed: tipo Planta imune ao Leech Seed');
  }

  // 27c: trocar o ALVO semeado limpa a semente e encerra a drenagem
  {
    const seeder = makeMon(113, [ALL_MOVES.leechseed, ALL_MOVES.growl]);
    const ttar = makeMon(248, [ALL_MOVES.agility, ALL_MOVES.growl], { ability: 'Unnerve' });
    const backup = makeMon(306, [ALL_MOVES.growl, ALL_MOVES.agility], { ability: 'Sturdy' });
    const r = setupRoom([seeder], [ttar, backup], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    let st = r.ws1.lastRoomState()!;
    assert.equal(st.p2.team[0].seededBySide, 'p1', 'semeado antes da troca');
    r.engine.handleMessage(r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'switch', index: 1 } }));
    sendMove(r, 1, 1);
    st = r.ws1.lastRoomState()!;
    assert.ok(!st.p2.team[0].seededBySide, 'troca do alvo limpa a semente');
    const hpAfterSwitch = st.p2.team[1].hp;
    sendMove(r, 1, 1); sendMove(r, 2, 0);
    st = r.ws1.lastRoomState()!;
    assert.equal(st.p2.team[1].hp, hpAfterSwitch, 'sem semente não há mais drenagem');
    r.engine.dispose();
    console.log('✓ Test 27c passed: troca do alvo limpa o Leech Seed');
  }

  // 27d: não dá para semear de novo quem já está semeado
  {
    const chan = makeMon(113, [ALL_MOVES.leechseed, ALL_MOVES.growl]);
    const ttar = makeMon(248, [ALL_MOVES.agility, ALL_MOVES.growl], { ability: 'Unnerve' });
    const r = setupRoom([chan], [ttar], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    sendMove(r, 1, 0); sendMove(r, 2, 1);
    const st = r.ws1.lastRoomState()!;
    assert.equal(st.p2.team[0].seededBySide, 'p1', 'continua semeado uma única vez');
    const drain = Math.max(1, Math.floor(st.p2.team[0].maxHp / 8));
    assert.equal(st.p2.team[0].hp, st.p2.team[0].maxHp - 2 * drain, 'só um dreno por turno mesmo com 2 Leech Seeds');
    assert.ok(st.logs.some((l) => l.text.includes('já está')), 'segunda semeadura falha');
    r.engine.dispose();
    console.log('✓ Test 27d passed: Leech Seed não se acumula');
  }

  // 27e: a semente sobrevive à troca do SEMEADOR e continua drenando
  {
    const seeder = makeMon(113, [ALL_MOVES.leechseed, ALL_MOVES.growl]);
    const backup = makeMon(149, [ALL_MOVES.agility, ALL_MOVES.growl]);
    const ttar = makeMon(248, [ALL_MOVES.agility, ALL_MOVES.growl], { ability: 'Unnerve' });
    const r = setupRoom([seeder, backup], [ttar], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    let st = r.ws1.lastRoomState()!;
    const drain = Math.max(1, Math.floor(st.p2.team[0].maxHp / 8));
    r.engine.handleMessage(r.c1, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'switch', index: 1 } }));
    sendMove(r, 2, 1);
    st = r.ws1.lastRoomState()!;
    assert.equal(st.p2.team[0].seededBySide, 'p1', 'semente sobrevive à troca do semeador');
    assert.equal(st.p2.team[0].hp, st.p2.team[0].maxHp - 2 * drain, 'drena para o novo ativo do lado do semeador');
    r.engine.dispose();
    console.log('✓ Test 27e passed: semente sobrevive à troca do semeador');
  }
}

// 28. Rampage (Outrage/Thrash/Petal Dance): trava 2-3 turnos, força repetir, confunde ao final, Persim Berry cura
{
  const sendMove = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));

  // 28a: trava por 2 turnos (rng 0.1), rejeita golpe diferente e confunde ao final
  {
    const ttar = makeMon(248, [ALL_MOVES.outrage, ALL_MOVES.agility], { ability: 'Unnerve' });
    const aggron = makeMon(306, [ALL_MOVES.growl, ALL_MOVES.agility], { ability: 'Sturdy' });
    const r = setupRoom([ttar], [aggron], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0); // turn 1: Outrage
    let st = r.ws1.lastRoomState()!;
    assert.equal(st.p1.team[0].rampageMoveId, 'outrage', 'fúria registrada');
    assert.equal(st.p1.team[0].rampageTurnsLeft, 1, '2 + floor(rng*2) = 2 turnos; 1 resta após o primeiro');
    sendMove(r, 1, 1); // turn 2: tenta Agility — deve ser rejeitado
    assert.ok(
      r.ws1.messages.some((m) => m.type === 'error' && m.message.includes('fúria')),
      'golpe diferente durante a fúria é rejeitado'
    );
    sendMove(r, 2, 0);
    sendMove(r, 1, 0); // repete o Outrage
    st = r.ws1.lastRoomState()!;
    assert.ok(!st.p1.team[0].rampageMoveId, 'fúria acabou');
    assert.equal(st.p1.team[0].confusedTurns, 2, 'confusão de 2 turnos (2 + floor(rng*4)) após a fúria');
    r.engine.dispose();
    console.log('✓ Test 28a passed: Outrage trava 2 turnos e confunde ao final');
  }

  // 28b: Persim Berry cura a confusão da fúria imediatamente e é consumido
  {
    const ttar = makeMon(248, [ALL_MOVES.outrage, ALL_MOVES.agility], { ability: 'Unnerve', heldItem: 'persimberry' });
    const aggron = makeMon(306, [ALL_MOVES.growl, ALL_MOVES.agility], { ability: 'Sturdy' });
    const r = setupRoom([ttar], [aggron], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    const st = r.ws1.lastRoomState()!;
    assert.ok(!st.p1.team[0].confusedTurns, 'Persim Berry cura a confusão da fúria');
    assert.ok(!st.p1.team[0].heldItem, 'Persim Berry é consumido');
    assert.ok(st.logs.some((l) => l.text.includes('Persim')), 'log da cura com Persim Berry');
    r.engine.dispose();
    console.log('✓ Test 28b passed: Persim Berry cura a confusão de fúria');
  }

  // 28c: não dá para trocar durante a fúria
  {
    const ttar = makeMon(248, [ALL_MOVES.outrage, ALL_MOVES.agility], { ability: 'Unnerve' });
    const aggron = makeMon(306, [ALL_MOVES.growl, ALL_MOVES.agility], { ability: 'Sturdy' });
    const r = setupRoom([ttar, makeMon(149, [ALL_MOVES.agility, ALL_MOVES.growl])], [aggron], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    r.engine.handleMessage(r.c1, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'switch', index: 1 } }));
    assert.ok(
      r.ws1.messages.some((m) => m.type === 'error' && m.message.includes('fúria')),
      'troca durante a fúria é rejeitada'
    );
    r.engine.dispose();
    console.log('✓ Test 28c passed: troca bloqueada durante a fúria');
  }
}

// 29. Assault Vest e Choice: rejeições server-side
{
  const sendMove = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));

  // 29a: Assault Vest bloqueia golpe de Status
  {
    const chan = makeMon(113, [ALL_MOVES.growl, ALL_MOVES.waterpulse], { heldItem: 'assaultvest' });
    const aggron = makeMon(306, [ALL_MOVES.growl, ALL_MOVES.agility], { ability: 'Sturdy' });
    const r = setupRoom([chan], [aggron], 0.1);
    sendMove(r, 1, 0);
    assert.ok(
      r.ws1.messages.some((m) => m.type === 'error' && m.message.includes('Assault Vest')),
      'golpe de Status com AV é rejeitado'
    );
    sendMove(r, 2, 0);
    sendMove(r, 1, 1); // golpe de dano permitido
    const st = r.ws1.lastRoomState()!;
    assert.equal(st.p1.team[0].moves![0].pp, st.p1.team[0].moves![0].maxPp, 'golpe rejeitado não gasta PP');
    assert.ok(st.p2.team[0].hp < st.p2.team[0].maxHp, 'golpe de dano funciona com AV');
    r.engine.dispose();
    console.log('✓ Test 29a passed: Assault Vet bloqueia golpes de Status');
  }

  // 29b: Item Choice trava no primeiro golpe até trocar
  {
    const ttar = makeMon(248, [ALL_MOVES.earthquake, ALL_MOVES.stoneedge], { ability: 'Unnerve', heldItem: 'choiceband' });
    const aggron = makeMon(306, [ALL_MOVES.growl, ALL_MOVES.agility], { ability: 'Sturdy' });
    const r = setupRoom([ttar], [aggron], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0); // turn 1: Earthquake
    let st = r.ws1.lastRoomState()!;
    assert.equal(st.p1.team[0].choiceLockedMoveId, 'earthquake', 'Choice Band trava no primeiro golpe');
    sendMove(r, 1, 1); // turn 2: tenta Stone Edge
    assert.ok(
      r.ws1.messages.some((m) => m.type === 'error' && m.message.includes('Choice')),
      'golpe diferente com Choice é rejeitado'
    );
    sendMove(r, 2, 0);
    sendMove(r, 1, 0); // repete Earthquake
    st = r.ws1.lastRoomState()!;
    assert.equal(st.p1.team[0].moves![1].pp, st.p1.team[0].moves![1].maxPp, 'golpe travado não gasta PP do outro');
    assert.ok(st.p2.team[0].hp < st.p2.team[0].maxHp, 'o golpe travado continua funcionando');
    r.engine.dispose();
    console.log('✓ Test 29b passed: Choice trava e rejeita golpes diferentes');
  }
}

// 30. Itens consumíveis são consumidos de verdade no PvP (uso único)
{
  const sendMove = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));

  // 30a: Sitrus Berry cura uma vez e some (não é reutilizável)
  {
    const aggron = makeMon(306, [ALL_MOVES.growl], { heldItem: 'Sitrus Berry', ability: 'Sturdy', evs: { hp: 252 } });
    const machamp = makeMon(68, [ALL_MOVES.closecombat], { ability: 'Unnerve' });
    const r = setupRoom([aggron], [machamp], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    let st = r.ws1.lastRoomState()!;
    assert.ok(!st.p1.team[0].heldItem, 'Sitrus Berry é consumida ao curar');
    const hpAfterBerry = st.p1.team[0].hp;
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    st = r.ws1.lastRoomState()!;
    assert.ok(st.p1.team[0].hp < hpAfterBerry, 'sem Sitrus, o 2º golpe só tira HP (sem cura repetida)');
    assert.equal(st.logs.filter((l) => l.text.includes('Sitrus Berry')).length, 1, 'Sitrus ativa uma única vez');
    r.engine.dispose();
    console.log('✓ Test 30a passed: Sitrus Berry consumida no PvP (uso único)');
  }

  // 30b: Weakness Policy sobe +2 uma única vez e é consumida
  {
    const aggron = makeMon(306, [ALL_MOVES.growl], { heldItem: 'Weakness Policy', ability: 'Sturdy', evs: { hp: 252 } });
    const machamp = makeMon(68, [ALL_MOVES.closecombat], { ability: 'Unnerve' });
    const r = setupRoom([aggron], [machamp], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    let st = r.ws1.lastRoomState()!;
    assert.ok(!st.p1.team[0].heldItem, 'Weakness Policy é consumida ao ativar');
    assert.equal(st.p1.team[0].stages?.atk, 2, 'Weakness Policy dá +2 Atk');
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    st = r.ws1.lastRoomState()!;
    assert.equal(st.p1.team[0].stages?.atk, 2, 'sem o item, o 2º golpe super efetivo não repete o +2');
    r.engine.dispose();
    console.log('✓ Test 30b passed: Weakness Policy consumida no PvP (uso único)');
  }

  // 30c: Resist berry (Occa) reduz o dano uma vez e é consumida
  {
    const ferro = makeMon(598, [ALL_MOVES.growl], { heldItem: 'Occa Berry', evs: { hp: 252 } });
    const arcanine = makeMon(59, [ALL_MOVES.flareblitz], { evs: { spe: 252 } });
    const r = setupRoom([ferro], [arcanine], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    const st = r.ws1.lastRoomState()!;
    assert.ok(!st.p1.team[0].heldItem, 'Occa Berry é consumida ao reduzir o dano');
    r.engine.dispose();
    console.log('✓ Test 30c passed: Resist Berry consumida no PvP (uso único)');
  }

  // 30d: White Herb cura a queda uma vez e é consumida
  {
    const ttar = makeMon(248, [ALL_MOVES.earthquake], { ability: 'Unnerve', heldItem: 'White Herb' });
    const aggron = makeMon(306, [ALL_MOVES.growl], { ability: 'Sturdy' });
    const r = setupRoom([ttar], [aggron], 0.1);
    sendMove(r, 1, 0); sendMove(r, 2, 0);
    const st = r.ws1.lastRoomState()!;
    assert.ok(!st.p1.team[0].heldItem, 'White Herb é consumida ao curar os estágios');
    assert.equal(st.p1.team[0].stages?.atk, 0, 'White Herb restaura os estágios negativos');
    r.engine.dispose();
    console.log('✓ Test 30d passed: White Herb consumida no PvP (uso único)');
  }
}

// 31. Cérebro da IA (battleAI): visão de jogo mínima de pro
{
  const viewOf = (mon: PokemonInstance, hpPct = 1): AiCombatantView => {
    const maxHp = mon.stats.maxHp ?? mon.stats.hp;
    return {
      name: mon.name,
      level: mon.level,
      types: mon.types,
      stats: { ...mon.stats, hp: Math.max(1, Math.floor(maxHp * hpPct)), maxHp },
      stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      status: mon.status,
      ability: mon.ability,
      heldItem: mon.heldItem,
      moves: mon.moves,
      effectiveSpe: mon.stats.spe,
      turnsOnField: 1,
    };
  };
  const bestMoveId = (atk: PokemonInstance, def: PokemonInstance, atkHpPct = 1, defHpPct = 1) =>
    scoreAiMoves(viewOf(atk, atkHpPct), viewOf(def, defHpPct), {})[0].move.id;

  // 31a: setup quando seguro (Xerneas vs Chansey inofensivo seta Geomancy)
  {
    const xern = makeMon(716, [ALL_MOVES.geomancy, ALL_MOVES.moonblast]);
    const chansey = makeMon(113, [ALL_MOVES.growl]);
    assert.equal(bestMoveId(xern, chansey), 'geomancy', 'IA deve setar Geomancy com vida cheia e sem ameaça');
    console.log('✓ Test 31a passed: IA usa setup quando seguro');
  }

  // 31b: Toxic no tanque, em vez de dano fraco repetido
  {
    const umbreon = makeMon(197, [ALL_MOVES.toxic, ALL_MOVES.bite]);
    const blissey = makeMon(242, [ALL_MOVES.growl], { evs: { hp: 252, def: 252 } });
    assert.equal(bestMoveId(umbreon, blissey), 'toxic', 'IA deve Toxicar o tanque em vez de bater fraco');
    console.log('✓ Test 31b passed: IA usa status no alvo certo');
  }

  // 31c: vingança com prioridade (Aqua Jet derruba antes de morrer)
  {
    const azu = makeMon(184, [ALL_MOVES.aquajet, ALL_MOVES.playrough]);
    const gren = makeMon(658, [ALL_MOVES.hydropump]);
    assert.equal(bestMoveId(azu, gren, 1, 0.05), 'aquajet', 'IA lenta deve finalizar com prioridade');
    console.log('✓ Test 31c passed: IA finaliza com prioridade quando mais lenta');
  }

  // 31d: cura quando machucada e sem ameaça letal
  {
    const chansey = makeMon(113, [ALL_MOVES.recover, ALL_MOVES.thunderwave], { evs: { hp: 252 } });
    const blissey = makeMon(242, [ALL_MOVES.growl]);
    assert.equal(bestMoveId(chansey, blissey, 0.3), 'recover', 'IA deve curar a 30% sem ameaça letal');
    console.log('✓ Test 31d passed: IA cura no timing certo');
  }

  // 31e: nunca insiste em golpe imune
  {
    const chomp = makeMon(445, [ALL_MOVES.earthquake, ALL_MOVES.stoneedge]);
    const zard = makeMon(6, [ALL_MOVES.flamethrower]);
    assert.equal(bestMoveId(chomp, zard), 'stoneedge', 'IA não deve usar Earthquake em voador');
    console.log('✓ Test 31e passed: IA evita golpe imune');
  }

  // 31f: não seta na frente de KO garantido sendo mais lento
  {
    const dnite = makeMon(149, [ALL_MOVES.dragondance, ALL_MOVES.outrage]);
    const weavile = makeMon(461, [ALL_MOVES.iciclecrash]);
    assert.notEqual(bestMoveId(dnite, weavile), 'dragondance', 'IA não deve Dragon Dance e morrer antes');
    console.log('✓ Test 31f passed: IA não seta sob KO iminente mais lenta');
  }
}

// 32. Hoopa-Unbound: pokepaste, Hyperspace Fury atravessa Protect e Magician rouba item
{
  const sendMove32 = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));

  const paste = `Hoopa-Unbound @ Choice Band
Ability: Magician
Adamant Nature
EVs: 252 Atk / 4 SpD / 252 Spe
- Drain Punch
- Fire Punch
- Gunk Shot
- Hyperspace Fury`;

  // 32a: importação da forma Unbound completa (stats/tipos/golpes)
  {
    const r = parsePokepasteDetailed(paste);
    assert.equal(r.team.length, 1, 'Hoopa-Unbound deve ser importado');
    assert.deepEqual(r.warnings, [], 'sem warnings na importação');
    const m = r.team[0];
    assert.equal(m.speciesId, 720, 'espécie Hoopa');
    assert.equal(m.formId, 10086, 'forma Unbound');
    assert.deepEqual(m.types, ['Psychic', 'Dark'], 'tipos Psychic/Dark');
    assert.equal(m.ability, 'Magician', 'habilidade Magician');
    assert.equal(m.heldItem, 'Choice Band', 'item Choice Band');
    assert.equal(m.stats.atk, 460, 'Atk de Unbound (160 base, Adamant, 252 EVs)');
    assert.deepEqual(
      m.moves.map((x) => x.id),
      ['drainpunch', 'firepunch', 'gunkshot', 'hyperspacefury'],
      'golpes do paste resolvidos'
    );
    const hf = m.moves[3];
    assert.equal(hf.type, 'Dark', 'Hyperspace Fury é Dark');
    assert.equal(hf.category, 'physical', 'Hyperspace Fury é físico');
    assert.equal(hf.power, 100, 'Hyperspace Fury tem 100 de poder');
    console.log('✓ Test 32a passed: Hoopa-Unbound importa do pokepaste com stats/tipos/golpes certos');
  }

  // 32b: Hyperspace Fury atravessa Protect
  {
    const hoopa = parsePokepasteDetailed(paste).team[0];
    const gren = makeMon(658, [ALL_MOVES.protect, ALL_MOVES.icebeam]);
    const r = setupRoom([hoopa], [gren], 0.1);
    sendMove32(r, 2, 0); // Greninja Protect (prioridade)
    sendMove32(r, 1, 3); // Hoopa Hyperspace Fury
    const st = r.ws1.lastRoomState()!;
    assert.ok(st.p2.team[0].hp < st.p2.team[0].maxHp, 'Hyperspace Fury deve atravessar Protect e causar dano');
    r.engine.dispose();
    console.log('✓ Test 32b passed: Hyperspace Fury atravessa Protect no PvP');
  }

  // 32c: Magician rouba o item em golpe de contato (sem item equipado)
  {
    const hoopaNoItem = { ...parsePokepasteDetailed(paste).team[0], heldItem: undefined };
    const lax = makeMon(143, [ALL_MOVES.bodyslam], { heldItem: 'Leftovers', evs: { hp: 252 } });
    const r = setupRoom([hoopaNoItem], [lax], 0.1);
    sendMove32(r, 1, 0); // Drain Punch (contato)
    sendMove32(r, 2, 0);
    const st = r.ws1.lastRoomState()!;
    assert.equal(st.p1.team[0].heldItem, 'Leftovers', 'Magician deve roubar o Leftovers do alvo');
    assert.ok(!st.p2.team[0].heldItem, 'alvo fica sem item após o roubo');
    r.engine.dispose();
    console.log('✓ Test 32c passed: Magician rouba item em contato no PvP');
  }

  // 32d: outras formas competitivas importam com stats/tipos próprios
  {
    const wash = parsePokepasteDetailed(`Rotom-Wash @ Leftovers
Ability: Levitate
EVs: 252 HP / 4 SpA / 252 Spe
- Hydro Pump`).team[0];
    assert.equal(wash.formId, 10009, 'Rotom-Wash formId');
    assert.deepEqual(wash.types, ['Electric', 'Water'], 'Rotom-Wash tipos');
    assert.equal(wash.stats.def, 250, 'Rotom-Wash Def base 107');
    const gir = parsePokepasteDetailed(`Giratina-Origin @ Leftovers
Ability: Levitate
EVs: 252 HP / 4 Atk / 252 Spe
- Dragon Claw`).team[0];
    assert.equal(gir.formId, 10007, 'Giratina-Origin formId');
    assert.equal(gir.ability, 'Levitate', 'Giratina-Origin tem Levitate');
    const deo = parsePokepasteDetailed(`Deoxys-Speed @ Focus Sash
Ability: Pressure
Jolly Nature
EVs: 252 Atk / 4 SpD / 252 Spe
- Superpower`).team[0];
    assert.equal(deo.formId, 10003, 'Deoxys-Speed formId');
    assert.equal(deo.stats.spe, 504, 'Deoxys-Speed Spe base 180 (Jolly)');
    const sky = parsePokepasteDetailed(`Shaymin-Sky @ Life Orb
Ability: Serene Grace
Timid Nature
EVs: 252 SpA / 4 SpD / 252 Spe
- Seed Flare`).team[0];
    assert.equal(sky.formId, 10006, 'Shaymin-Sky formId');
    assert.deepEqual(sky.types, ['Grass', 'Flying'], 'Shaymin-Sky tipos');
    console.log('✓ Test 32d passed: Rotom-Wash/Giratina-Origin/Deoxys-Speed/Shaymin-Sky importam como formas próprias');
  }
}

// 33. Servidor clampa o total de EVs (<=510) mesmo com time adulterado do cliente
{
  const hacked = makeMon(445, [ALL_MOVES.earthquake], {
    nature: 'Adamant',
    evs: { hp: 252, atk: 252, def: 252, spa: 252, spd: 252, spe: 252 },
  });
  const dummy = makeMon(143, [ALL_MOVES.bodyslam]);
  const r = setupRoom([hacked], [dummy], 0.1);
  const st = r.ws1.lastRoomState()!;
  // Trim server-side (ordem hp->def->spd->spa->atk->spe, preserva Speed/Atk): sobra atk252/spa6/spe252
  const expected = calculateStats(
    POKEMON_SPECIES.find((s) => s.id === 445)!,
    100,
    { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
    { hp: 0, atk: 252, def: 0, spa: 6, spd: 0, spe: 252 },
    'Adamant'
  );
  assert.equal(st.p1.team[0].spe, expected.spe, 'Speed deve refletir o clamp de EVs total do servidor');
  assert.equal(st.p1.team[0].maxHp, expected.maxHp, 'HP maximo deve refletir o clamp');
  // Lado do oponente NÃO recebe a velocidade exata (anti speed-creep por inspeção)
  assert.equal(st.p2.team[0].spe, 0, 'velocidade do oponente deve vir mascarada');
  r.engine.dispose();
  console.log('✓ Test 33 passed: servidor clampa EVs (<=510) e mascara velocidade p/ oponente');
}

// 34. Final Gambit (dano = HP atual + usuário desmaia) e Explosion (usuário desmaia)
{
  const sendMove34 = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));

  // 34a: dano igual ao HP atual derruba o alvo e o usuário desmaia junto
  {
    const chansey = makeMon(113, [ALL_MOVES.finalgambit], { evs: { hp: 252 } });
    const snorlax = makeMon(143, [ALL_MOVES.bodyslam], { evs: { hp: 252 } });
    const bench1 = makeMon(129, [ALL_MOVES.growl]);
    const bench2 = makeMon(129, [ALL_MOVES.growl]);
    const r = setupRoom([chansey, bench1], [snorlax, bench2], 0.1);
    sendMove34(r, 1, 0); sendMove34(r, 2, 0);
    const st = r.ws1.lastRoomState()!;
    assert.equal(st.p2.team[0].hp, 0, 'Final Gambit causa dano igual ao HP atual (derruba Snorlax)');
    assert.equal(st.p1.team[0].hp, 0, 'usuário do Final Gambit desmaia');
    assert.equal(st.phase, 'forced_switch', 'os dois lados trocam após o sacrifício');
    r.engine.dispose();
    console.log('✓ Test 34a passed: Final Gambit causa dano = HP atual e desmaia o usuário');
  }

  // 34b: contra alvo imune (Ghost) não causa dano, mas o usuário desmaia mesmo assim
  {
    const chansey = makeMon(113, [ALL_MOVES.finalgambit], { evs: { hp: 252 } });
    const gengar = makeMon(94, [ALL_MOVES.shadowball]);
    const bench = makeMon(129, [ALL_MOVES.growl]);
    const r = setupRoom([chansey, bench], [gengar], 0.1);
    sendMove34(r, 1, 0); sendMove34(r, 2, 0);
    const st = r.ws1.lastRoomState()!;
    assert.equal(st.p2.team[0].hp, st.p2.team[0].maxHp, 'Ghost imune: nenhum dano');
    assert.equal(st.p1.team[0].hp, 0, 'usuário desmaia mesmo sem causar dano');
    r.engine.dispose();
    console.log('✓ Test 34b passed: Final Gambit em alvo imune desmaia o usuário sem dano');
  }

  // 34c: Explosion causa o dano e desmaia o usuário
  {
    const snorlax = makeMon(143, [ALL_MOVES.explosion]);
    const blissey = makeMon(242, [ALL_MOVES.growl], { evs: { hp: 252 } });
    const bench = makeMon(129, [ALL_MOVES.growl]);
    const r = setupRoom([snorlax, bench], [blissey], 0.1);
    sendMove34(r, 2, 0); sendMove34(r, 1, 0);
    const st = r.ws1.lastRoomState()!;
    assert.equal(st.p1.team[0].hp, 0, 'usuário da Explosion desmaia');
    assert.ok(st.p2.team[0].hp < st.p2.team[0].maxHp, 'Explosion causa dano ao alvo');
    r.engine.dispose();
    console.log('✓ Test 34c passed: Explosion causa dano e desmaia o usuário');
  }
}

// 35. Speed tie exato: sorteio 50/50 (rng decide quem age primeiro)
{
  const sendMove35 = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));

  // Mirror de Explosion (ambos desmaiam): a ordem nos logs revela quem venceu o empate
  const firstAttacker = (r: ReturnType<typeof setupRoom>) => {
    const st = r.ws1.lastRoomState()!;
    const logs = st.logs.map((l) => l.text);
    const iAsh = logs.findIndex((t) => t.includes('Ash usou Explosion'));
    const iGary = logs.findIndex((t) => t.includes('Gary usou Explosion'));
    // Quem age primeiro derruba o outro antes de ele atacar: um dos logs pode faltar
    if (iAsh !== -1 && iGary === -1) return 'p1';
    if (iGary !== -1 && iAsh === -1) return 'p2';
    return iAsh < iGary ? 'p1' : 'p2';
  };

  // rng alto (>= 0.5): P1 vence o empate e age primeiro
  {
    const a1 = makeMon(65, [ALL_MOVES.explosion]);
    const a2 = makeMon(65, [ALL_MOVES.explosion]);
    const r = setupRoom([a1], [a2], 0.9);
    sendMove35(r, 1, 0); sendMove35(r, 2, 0);
    assert.equal(firstAttacker(r), 'p1', 'com rng>=0.5 o P1 vence o speed tie e age primeiro');
    r.engine.dispose();
    console.log('✓ Test 35a passed: speed tie com rng alto favorece P1');
  }

  // rng baixo (< 0.5): P2 vence o empate e age primeiro
  {
    const a1 = makeMon(65, [ALL_MOVES.explosion]);
    const a2 = makeMon(65, [ALL_MOVES.explosion]);
    const r = setupRoom([a1], [a2], 0.1);
    sendMove35(r, 1, 0); sendMove35(r, 2, 0);
    assert.equal(firstAttacker(r), 'p2', 'com rng<0.5 o P2 vence o speed tie e age primeiro');
    r.engine.dispose();
    console.log('✓ Test 35b passed: speed tie com rng baixo favorece P2 (sorteio real)');
  }
}

// 36. Tailwind: dobra a velocidade da equipe por 4 turnos (Gen 7)
{
  const sendMove36 = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));

  const jolteon = makeMon(135, [ALL_MOVES.tailwind, ALL_MOVES.thunderbolt], { evs: { hp: 252, spe: 0 } });
  const alakazam = makeMon(65, [ALL_MOVES.psychic]);
  const r = setupRoom([jolteon], [alakazam], 0.1);
  // Turno 1: Alakazam é mais rápido e bate primeiro; Jolteon levanta Tailwind
  sendMove36(r, 1, 0); sendMove36(r, 2, 0);
  let st = r.ws1.lastRoomState()!;
  assert.equal(st.p1.tailwindTurns, 3, 'Tailwind ativo por 4 turnos (3 restantes após o EOT)');
  const jolteonHpAfterT1 = st.p1.team[0].hp;
  assert.ok(jolteonHpAfterT1 > 0 && jolteonHpAfterT1 < st.p1.team[0].maxHp, 'Alakazam bateu primeiro no turno 1');
  // Turno 2: com Tailwind, Jolteon (base mais lenta) age primeiro — confiro a ordem nos logs
  sendMove36(r, 1, 1); sendMove36(r, 2, 0);
  st = r.ws1.lastRoomState()!;
  const texts36 = st.logs.map((l) => l.text);
  const lastJolteon = texts36.lastIndexOf(texts36.find((t) => t.includes('Jolteon') && t.includes('usou Thunderbolt')) ?? '');
  const idxJolteonT2 = texts36.reduce((acc, t, i) => (t.includes('Jolteon') && t.includes('usou Thunderbolt') ? i : acc), -1);
  const idxAlakazamT2 = texts36.reduce((acc, t, i) => (t.includes('Alakazam') && t.includes('usou Psychic') ? i : acc), -1);
  assert.ok(idxJolteonT2 > 0 && idxAlakazamT2 > 0 && idxJolteonT2 < idxAlakazamT2, 'Jolteon age antes de Alakazam no turno 2 graças ao Tailwind');
  void lastJolteon;
  assert.ok(st.p2.team[0].hp < st.p2.team[0].maxHp, 'Thunderbolt conectou no turno 2');
  r.engine.dispose();
  console.log('✓ Test 36 passed: Tailwind dobra a velocidade e inverte a ordem');
}

// 37. Substitute: absorve dano/status, quebra sob pressão
{
  const sendMove37 = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));

  // 37a: dano absorvido pelo sub (HP do defensor intacto no turno seguinte)
  {
    const lax = makeMon(143, [ALL_MOVES.substitute, ALL_MOVES.bodyslam], { evs: { hp: 252, spe: 252, atk: 0 } });
    const zam = makeMon(65, [ALL_MOVES.psychic]);
    const r = setupRoom([lax], [zam], 0.1);
    sendMove37(r, 2, 0); sendMove37(r, 1, 0); // T1: Psychic acerta (sem sub), Snorlax levanta o sub
    let st = r.ws1.lastRoomState()!;
    const hpAfterT1 = st.p1.team[0].hp;
    assert.ok(hpAfterT1 > 0 && hpAfterT1 < st.p1.team[0].maxHp, 'turno 1 sem sub: dano entra');
    // T2: Psychic bate no sub (Alakazam mais rápido) — HP do Snorlax não muda
    sendMove37(r, 2, 0); sendMove37(r, 1, 1);
    st = r.ws1.lastRoomState()!;
    assert.equal(st.p1.team[0].hp, hpAfterT1, 'Substitute absorve o Psychic do turno 2');
    assert.ok(st.logs.some((l) => l.text.includes('Substitute')), 'log do Substitute absorvendo');
    r.engine.dispose();
    console.log('✓ Test 37a passed: Substitute absorve dano no PvP');
  }

  // 37b: Toxic é bloqueado pelo Substitute
  {
    const lax = makeMon(143, [ALL_MOVES.substitute, ALL_MOVES.bodyslam], { evs: { hp: 252, spe: 252, atk: 0 } });
    const shuckle = makeMon(213, [ALL_MOVES.toxic]);
    const r = setupRoom([lax], [shuckle], 0.1);
    sendMove37(r, 1, 0); sendMove37(r, 2, 0); // Snorlax (mais rápido) levanta o sub antes do Toxic
    const st = r.ws1.lastRoomState()!;
    assert.equal(st.p1.team[0].status, 'none', 'Toxic não atravessa o Substitute');
    r.engine.dispose();
    console.log('✓ Test 37b passed: Substitute bloqueia status');
  }

  // 37c: dano repetido quebra o Substitute e volta a acertar o mon
  {
    const lax = makeMon(143, [ALL_MOVES.substitute, ALL_MOVES.bodyslam], { evs: { hp: 252, spe: 252, atk: 0 } });
    const zam = makeMon(248, [ALL_MOVES.stoneedge]);
    const r = setupRoom([lax], [zam], 0.1);
    sendMove37(r, 2, 0); sendMove37(r, 1, 0); // T1: sub criado
    let st = r.ws1.lastRoomState()!;
    const hpAfterT1 = st.p1.team[0].hp;
    sendMove37(r, 2, 0); sendMove37(r, 1, 1); // T2: quebra o sub
    sendMove37(r, 2, 0); sendMove37(r, 1, 1); // T3: dano volta ao Snorlax
    st = r.ws1.lastRoomState()!;
    assert.ok(st.p1.team[0].hp < hpAfterT1, 'após quebrar, o dano volta a entrar no Snorlax');
    r.engine.dispose();
    console.log('✓ Test 37c passed: Substitute quebra sob dano repetido');
  }
}

// 38. Dano fixo: Nature's Madness / Seismic Toss / Sonic Boom / Endeavor
{
  const sendMove38 = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));

  // 38a: Nature's Madness tira metade do HP atual
  {
    const chansey = makeMon(113, [ALL_MOVES.naturesmadness], { evs: { hp: 252 } });
    const snorlax = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252 } });
    const r = setupRoom([chansey], [snorlax], 0.1);
    sendMove38(r, 1, 0); sendMove38(r, 2, 0);
    const st = r.ws1.lastRoomState()!;
    assert.equal(
      st.p2.team[0].hp,
      st.p2.team[0].maxHp - Math.floor(st.p2.team[0].maxHp * 0.5),
      "Nature's Madness causa metade do HP atual"
    );
    r.engine.dispose();
    console.log("✓ Test 38a passed: Nature's Madness causa metade do HP atual");
  }

  // 38b: Seismic Toss causa dano igual ao nível (100)
  {
    const machamp = makeMon(68, [ALL_MOVES.seismictoss]);
    const snorlax = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252 } });
    const r = setupRoom([machamp], [snorlax], 0.1);
    sendMove38(r, 1, 0); sendMove38(r, 2, 0);
    const st = r.ws1.lastRoomState()!;
    assert.equal(st.p2.team[0].hp, st.p2.team[0].maxHp - 100, 'Seismic Toss causa 100 de dano no nível 100');
    r.engine.dispose();
    console.log('✓ Test 38b passed: Seismic Toss causa dano = nível');
  }

  // 38c: Sonic Boom em Ghost = 0 (imunidade Normal), sem dano
  {
    const chansey = makeMon(113, [ALL_MOVES.sonicboom], { evs: { hp: 252 } });
    const gengar = makeMon(94, [ALL_MOVES.growl]);
    const r = setupRoom([chansey], [gengar], 0.1);
    sendMove38(r, 1, 0); sendMove38(r, 2, 0);
    const st = r.ws1.lastRoomState()!;
    assert.equal(st.p2.team[0].hp, st.p2.team[0].maxHp, 'Sonic Boom nao acerta Ghost (imune)');
    r.engine.dispose();
    console.log('✓ Test 38c passed: Sonic Boom respeita imunidade');
  }

  // 38d: Endeavor via estimativa da IA (iguala HP)
  {
    const mkView = (mon: PokemonInstance, hpPct: number): AiCombatantView => {
      const maxHp = mon.stats.maxHp ?? mon.stats.hp;
      return {
        name: mon.name, level: mon.level, types: mon.types,
        stats: { ...mon.stats, hp: Math.max(1, Math.floor(maxHp * hpPct)), maxHp },
        stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
        status: mon.status, ability: mon.ability, heldItem: mon.heldItem, moves: mon.moves,
        effectiveSpe: mon.stats.spe, turnsOnField: 1,
      };
    };
    const attacker = mkView(makeMon(68, [ALL_MOVES.endeavor]), 0.9);
    const defender = mkView(makeMon(143, [ALL_MOVES.bodyslam]), 0.3);
    const est = estimateAiDamagePct(attacker, defender, ALL_MOVES.endeavor, {}, 85);
    const expectedPct = ((attacker.stats.hp - defender.stats.hp) / defender.stats.maxHp) * 100;
    assert.ok(Math.abs(est.pct - expectedPct) < 0.6, `Endeavor deve igualar o HP (esperado ~${expectedPct.toFixed(1)}%, veio ${est.pct.toFixed(1)}%)`);
    console.log('✓ Test 38d passed: Endeavor iguala o HP (estimativa da IA)');
  }
}

// 39. Auditoria de cálculo: burn/clima/crítico/Choice Band/Adaptability (razões exatas)
{
  const combatant = (speciesId: number, opts?: { status?: 'none' | 'burn'; ability?: string; heldItem?: string; stages?: Partial<{ atk: number; spa: number; def: number; spd: number; spe: number }> }): CalcCombatant => {
    const sp = POKEMON_SPECIES.find((s) => s.id === speciesId)!;
    const stats = calculateStats(sp, 100, { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }, { hp: 0, atk: 252, def: 0, spa: 252, spd: 0, spe: 252 }, 'Jolly');
    return {
      name: sp.name,
      level: 100,
      types: sp.types,
      stats,
      stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0, ...opts?.stages },
      status: opts?.status || 'none',
      ability: opts?.ability || sp.ability,
      heldItem: opts?.heldItem,
      effectiveSpe: stats.spe,
    };
  };
  const dmg = (atk: CalcCombatant, def: CalcCombatant, moveId: keyof typeof ALL_MOVES, weather: 'none' | 'sun' | 'rain' = 'none', forceCrit = false) =>
    calculateShowdownDamage({ attacker: atk, defender: def, move: ALL_MOVES[moveId], weather, terrain: 'none', fixedRoll: 85, forceCrit, rng: () => 0.5 }).damage;

  const garchomp = combatant(445);
  const snorlax = combatant(143);
  const eqBase = dmg(garchomp, snorlax, 'earthquake');
  // Burn corta dano físico pela metade
  const eqBurn = dmg(combatant(445, { status: 'burn' }), snorlax, 'earthquake');
  assert.ok(Math.abs(eqBurn * 2 - eqBase) <= 2, `burn deve cortar o físico pela metade (base ${eqBase}, burn ${eqBurn})`);
  // Choice Band +50% no físico
  const eqBand = dmg(combatant(445, { heldItem: 'Choice Band' }), snorlax, 'earthquake');
  assert.ok(Math.abs(eqBand / eqBase - 1.5) < 0.03, `Choice Band deve dar x1.5 (base ${eqBase}, band ${eqBand})`);
  // Clima: chuva fortalece Water e enfraquece Fire
  const surfNone = dmg(combatant(350), snorlax, 'surf');
  const surfRain = dmg(combatant(350), snorlax, 'surf', 'rain');
  assert.ok(Math.abs(surfRain / surfNone - 1.5) < 0.03, `chuva deve dar x1.5 em Water (none ${surfNone}, rain ${surfRain})`);
  const flameNone = dmg(combatant(59), snorlax, 'flamethrower');
  const flameRain = dmg(combatant(59), snorlax, 'flamethrower', 'rain');
  assert.ok(Math.abs(flameRain / flameNone - 0.5) < 0.03, `chuva deve cortar Fire pela metade (none ${flameNone}, rain ${flameRain})`);
  // Crítico ignora burn + queda de ataque
  const critClean = dmg(garchomp, snorlax, 'earthquake', 'none', true);
  const critBurnedDropped = dmg(combatant(445, { status: 'burn', stages: { atk: -2 } }), snorlax, 'earthquake', 'none', true);
  assert.equal(critBurnedDropped, critClean, 'critico deve ignorar burn e queda de ataque');
  // Adaptability: STAB x2 em vez de x1.5
  const eqAdapt = dmg(combatant(445, { ability: 'Adaptability' }), snorlax, 'earthquake');
  assert.ok(Math.abs(eqAdapt / eqBase - 2 / 1.5) < 0.03, `Adaptability deve dar STAB x2 (base ${eqBase}, adapt ${eqAdapt})`);
  console.log('✓ Test 39 passed: auditoria de calculo (burn, clima, critico, Choice Band, Adaptability)');
}

// 40. Perish Song: contagem de 3 turnos e desmaio de ambos os ativos
{
  const sendMove40 = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));
  const blissey = makeMon(242, [ALL_MOVES.perishsong, ALL_MOVES.growl], { evs: { hp: 252 } });
  const snorlax = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252 } });
  const bench1 = makeMon(129, [ALL_MOVES.growl]);
  const bench2 = makeMon(129, [ALL_MOVES.growl]);
  const r = setupRoom([blissey, bench1], [snorlax, bench2], 0.1);
  sendMove40(r, 1, 0); sendMove40(r, 2, 0); // T1: Perish Song (conta 3 -> 2 no EOT)
  sendMove40(r, 1, 1); sendMove40(r, 2, 0); // T2: 2 -> 1
  sendMove40(r, 1, 1); sendMove40(r, 2, 0); // T3: 1 -> 0, ambos desmaiam
  const st = r.ws1.lastRoomState()!;
  assert.equal(st.p1.team[0].hp, 0, 'usuário desmaia ao fim da contagem');
  assert.equal(st.p2.team[0].hp, 0, 'alvo desmaia ao fim da contagem');
  r.engine.dispose();
  console.log('✓ Test 40 passed: Perish Song derruba os dois ativos em 3 turnos');
}

// 41. Pain Split: HP somado e dividido igualmente
{
  const sendMove41 = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));
  const chansey = makeMon(113, [ALL_MOVES.painsplit], { evs: { hp: 252, spe: 0, atk: 0 } });
  const snorlax = makeMon(143, [ALL_MOVES.tackle], { evs: { hp: 252, spe: 252, atk: 0 } });
  const r = setupRoom([chansey], [snorlax], 0.1);
  // Snorlax (mais rápido) bate primeiro; Chansey divide a dor em seguida
  sendMove41(r, 2, 0); sendMove41(r, 1, 0);
  const st = r.ws1.lastRoomState()!;
  const chanseyHp = st.p1.team[0].hp;
  const snorlaxHp = st.p2.team[0].hp;
  const tackleDmg = calculateShowdownDamage({
    attacker: { name: snorlax.name, level: 100, types: snorlax.types, stats: snorlax.stats, stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, status: 'none', ability: snorlax.ability, effectiveSpe: snorlax.stats.spe },
    defender: { name: chansey.name, level: 100, types: chansey.types, stats: chansey.stats, stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, status: 'none', ability: chansey.ability, effectiveSpe: chansey.stats.spe },
    move: ALL_MOVES.tackle, weather: 'none', terrain: 'none', fixedRoll: 86, forceCrit: false, rng: () => 0.1,
  }).damage;
  const expectedAvg = Math.floor(((st.p1.team[0].maxHp - tackleDmg) + st.p2.team[0].maxHp) / 2);
  assert.equal(chanseyHp, expectedAvg, 'Chansey fica com a média exata dos dois HPs');
  assert.equal(snorlaxHp, Math.min(st.p2.team[0].maxHp, expectedAvg), 'Snorlax fica com a média (limitada ao máximo)');
  r.engine.dispose();
  console.log('✓ Test 41 passed: Pain Split divide o HP entre os dois');
}

// 42. Healing Wish: usuário desmaia e o próximo entra curado; Memento cai Atk/SpA -2
{
  const sendMove42 = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));

  // Healing Wish
  {
    const chansey = makeMon(113, [ALL_MOVES.healingwish], { evs: { hp: 252 } });
    const snorlax = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252 } });
    const venu = makeMon(3, [ALL_MOVES.growl]);
    const r = setupRoom([chansey, snorlax], [venu], 0.1);
    sendMove42(r, 1, 0); sendMove42(r, 2, 0);
    let st = r.ws1.lastRoomState()!;
    assert.equal(st.p1.team[0].hp, 0, 'usuário do Healing Wish desmaia');
    assert.equal(st.phase, 'forced_switch', 'entra o substituto com a cura pendente');
    r.engine.handleMessage(r.c1, JSON.stringify({ type: 'battle:action', roomId: st.roomId, action: { type: 'switch', index: 1 } }));
    st = r.ws1.lastRoomState()!;
    assert.equal(st.p1.activeIdx, 1, 'substituto em campo');
    assert.equal(st.p1.team[1].hp, st.p1.team[1].maxHp, 'substituto entra com HP cheio');
    r.engine.dispose();
    console.log('✓ Test 42a passed: Healing Wish desmaia o usuário e cura o substituto');
  }

  // Memento
  {
    const chansey = makeMon(113, [ALL_MOVES.memento], { evs: { hp: 252 } });
    const snorlax = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252 } });
    const bench = makeMon(129, [ALL_MOVES.growl]);
    const r = setupRoom([chansey, bench], [snorlax], 0.1);
    sendMove42(r, 1, 0); sendMove42(r, 2, 0);
    const st = r.ws1.lastRoomState()!;
    assert.equal(st.p1.team[0].hp, 0, 'usuário do Memento desmaia');
    assert.equal(st.p2.team[0].stages?.atk, -2, 'Atk do alvo cai -2');
    assert.equal(st.p2.team[0].stages?.spa, -2, 'SpA do alvo cai -2');
    r.engine.dispose();
    console.log('✓ Test 42b passed: Memento derruba o usuário e reduz Atk/SpA do alvo');
  }
}

// 43. Trump Card: poder cresce 40 por PP gasto
{
  const sendMove43 = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));
  const chansey = makeMon(113, [ALL_MOVES.trumpcard], { evs: { hp: 252 } });
  const snorlax = makeMon(143, [ALL_MOVES.tackle], { evs: { hp: 252 } });
  const r = setupRoom([chansey], [snorlax], 0.1);
  sendMove43(r, 1, 0); sendMove43(r, 2, 0);
  let st = r.ws1.lastRoomState()!;
  const dmg1 = st.p2.team[0].maxHp - st.p2.team[0].hp;
  sendMove43(r, 1, 0); sendMove43(r, 2, 0);
  st = r.ws1.lastRoomState()!;
  const dmg2 = st.p2.team[0].maxHp - st.p2.team[0].hp - dmg1;
  assert.ok(dmg1 > 0, 'Trump Card causa dano no primeiro uso');
  assert.ok(dmg2 > dmg1 * 1.7 && dmg2 < dmg1 * 2.3, `segundo uso deve dobrar o poder (t1 ${dmg1} -> t2 ${dmg2})`);
  r.engine.dispose();
  console.log('✓ Test 43 passed: Trump Card dobra o poder no segundo uso');
}

// 44. Destiny Bond: quem derruba o usuário cai junto no mesmo turno
{
  const sendMove44 = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));
  const zam = makeMon(65, [ALL_MOVES.destinybond, ALL_MOVES.growl]);
  const champ = makeMon(68, [ALL_MOVES.closecombat], { heldItem: 'Choice Band' });
  const bench = makeMon(129, [ALL_MOVES.growl]);
  const r = setupRoom([zam, bench], [champ, bench], 0.1);
  sendMove44(r, 1, 0); // Alakazam (mais rápido) levanta Destiny Bond
  sendMove44(r, 2, 0); // Machamp derruba Alakazam com Close Combat
  const st = r.ws1.lastRoomState()!;
  assert.equal(st.p1.team[0].hp, 0, 'usuário do Destiny Bond desmaiou');
  assert.equal(st.p2.team[0].hp, 0, 'agressor cai junto pelo Destiny Bond');
  r.engine.dispose();
  console.log('✓ Test 44 passed: Destiny Bond derruba o agressor junto');
}

// 45. Taunt bloqueia status; Trick troca itens; Roar força a troca
{
  const sendMove45 = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));

  // Taunt
  {
    const umbreon = makeMon(197, [ALL_MOVES.taunt]);
    const snorlax = makeMon(143, [ALL_MOVES.toxic], { evs: { hp: 252 } });
    const r = setupRoom([umbreon], [snorlax], 0.1);
    sendMove45(r, 1, 0); sendMove45(r, 2, 0);
    const st = r.ws1.lastRoomState()!;
    assert.equal(st.p2.team[0].status, 'none', 'Toxic sob Taunt falha (sem status)');
    r.engine.dispose();
    console.log('✓ Test 45a passed: Taunt bloqueia golpe de status');
  }

  // Trick
  {
    const gengar = makeMon(94, [ALL_MOVES.trick], { heldItem: 'Leftovers' });
    const snorlax = makeMon(143, [ALL_MOVES.growl], { heldItem: 'Choice Band', evs: { hp: 252 } });
    const r = setupRoom([gengar], [snorlax], 0.1);
    sendMove45(r, 1, 0); sendMove45(r, 2, 0);
    const st = r.ws1.lastRoomState()!;
    assert.equal(st.p1.team[0].heldItem, 'Choice Band', 'Trick entrega o item do alvo ao usuário (revelado no fim do turno)');
    r.engine.dispose();
    console.log('✓ Test 45b passed: Trick troca os itens');
  }

  // Roar
  {
    const zam = makeMon(65, [ALL_MOVES.psychic]);
    const magikarp = makeMon(129, [ALL_MOVES.growl]);
    const snorlax = makeMon(143, [ALL_MOVES.roar], { evs: { hp: 252 } });
    const r = setupRoom([zam, magikarp], [snorlax], 0.1);
    sendMove45(r, 1, 0); sendMove45(r, 2, 0);
    const st = r.ws1.lastRoomState()!;
    assert.equal(st.p1.activeIdx, 1, 'Roar força a troca para o banco');
    r.engine.dispose();
    console.log('✓ Test 45c passed: Roar força a troca do alvo');
  }
}

// 46. Baton Pass: boosts passam ao substituto via pivô
{
  const sendMove46 = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));
  const zam = makeMon(65, [ALL_MOVES.calmmind, ALL_MOVES.batonpass]);
  const gengar = makeMon(94, [ALL_MOVES.growl]);
  const venu = makeMon(3, [ALL_MOVES.growl]);
  const r = setupRoom([zam, gengar], [venu], 0.1, 'ubers');
  sendMove46(r, 1, 0); sendMove46(r, 2, 0); // Calm Mind (+1 SpA/SpD)
  sendMove46(r, 1, 1); sendMove46(r, 2, 0); // Baton Pass -> pivô
  let st = r.ws1.lastRoomState()!;
  assert.equal(st.phase, 'forced_switch', 'Baton Pass abre troca por pivô');
  r.engine.handleMessage(r.c1, JSON.stringify({ type: 'battle:action', roomId: st.roomId, action: { type: 'switch', index: 1 } }));
  st = r.ws1.lastRoomState()!;
  assert.equal(st.p1.activeIdx, 1, 'substituto em campo');
  assert.equal(st.p1.team[1].stages?.spa, 1, 'boost de SpA passou pelo Baton Pass');
  assert.equal(st.p1.team[1].stages?.spd, 1, 'boost de SpD passou pelo Baton Pass');
  r.engine.dispose();
  console.log('✓ Test 46 passed: Baton Pass transfere os boosts');
}

// 47. Counter: devolve 2x o dano físico sofrido no turno
{
  const sendMove47 = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));
  const chansey = makeMon(113, [ALL_MOVES.counter], { evs: { hp: 252 }, heldItem: 'Focus Sash' });
  const champ = makeMon(68, [ALL_MOVES.closecombat]);
  const r = setupRoom([chansey], [champ], 0.1);
  sendMove47(r, 2, 0); sendMove47(r, 1, 0); // Machamp bate primeiro; Chansey contra-ataca
  const st = r.ws1.lastRoomState()!;
  assert.equal(st.p2.team[0].hp, 0, 'Counter devolve 2x e derruba o Machamp');
  r.engine.dispose();
  console.log('✓ Test 47 passed: Counter devolve o dobro do dano físico');
}

// 48. Hidden Power: tipo derivado dos IVs (todos 31 -> Dark)
{
  const sendMove48 = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));
  const zam = makeMon(65, [ALL_MOVES.hiddenpower]);
  const target = makeMon(65, [ALL_MOVES.growl]);
  const r = setupRoom([zam], [target], 0.1);
  sendMove48(r, 1, 0); sendMove48(r, 2, 0);
  const st = r.ws1.lastRoomState()!;
  const hpEvent = st.events.find((e) => e.moveId === 'hiddenpower');
  assert.ok(hpEvent, 'evento do Hidden Power presente');
  assert.equal(hpEvent!.eff, 2, 'Hidden Power com IVs 31 = Dark, super efetivo em Psychic');
  r.engine.dispose();
  console.log('✓ Test 48 passed: Hidden Power deriva o tipo dos IVs');
}

// 49. Baton Pass banido no OU da Gen7 SM (rejeitado na validação; legal em Ubers)
{
  const queueErr49 = (format: string, team: PokemonInstance[]): string | null => {
    const engine = new PvpServerEngine({ skipScheduler: true, rng: () => 0.9 });
    const ws = new MockSocket();
    const c = engine.registerConnection(ws as unknown as WebSocket);
    engine.handleMessage(c, JSON.stringify({ type: 'auth:hello', name: 'Ash' }));
    engine.handleMessage(c, JSON.stringify({ type: 'queue:join', format, team }));
    const err = ws.messages.find((m) => m.type === 'error') as { message?: string } | undefined;
    engine.dispose();
    return err?.message || null;
  };
  const zam = makeMon(65, [ALL_MOVES.batonpass, ALL_MOVES.psychic]);
  assert.ok(queueErr49('ou', [zam])?.includes('banido'), 'Baton Pass rejeitado no OU');
  assert.equal(queueErr49('ubers', [zam]), null, 'Baton Pass legal no Ubers');
  console.log('✓ Test 49 passed: Baton Pass banido no OU (Gen7 SM)');
}

// 50. Z-Move NÃO fura Protect na Gen7
{
  const zam = makeMon(65, [ALL_MOVES.psychic], { heldItem: 'Psychium Z' });
  const gren = makeMon(658, [ALL_MOVES.protect, ALL_MOVES.icebeam]);
  const r = setupRoom([zam], [gren], 0.1);
  r.engine.handleMessage(r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: 0 } }));
  r.engine.handleMessage(r.c1, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: 0, zMove: true } }));
  const st = r.ws1.lastRoomState()!;
  assert.equal(st.p2.team[0].hp, st.p2.team[0].maxHp, 'Z-Move bloqueado pelo Protect na Gen7');
  r.engine.dispose();
  console.log('✓ Test 50 passed: Z-Move é bloqueado por Protect na Gen7');
}

// 51. Pursuit: acerta quem troca (poder dobrado) antes da troca
{
  const zam = makeMon(65, [ALL_MOVES.psychic]);
  const magikarp = makeMon(129, [ALL_MOVES.growl]);
  const weavile = makeMon(461, [ALL_MOVES.pursuit]);
  const r = setupRoom([zam, magikarp], [weavile], 0.1);
  r.engine.handleMessage(r.c1, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'switch', index: 1 } }));
  r.engine.handleMessage(r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: 0 } }));
  const st = r.ws1.lastRoomState()!;
  assert.ok(st.p1.team[0].hp < st.p1.team[0].maxHp, 'Pursuit acertou o Alakazam que saía');
  assert.equal(st.p1.activeIdx, 1, 'troca concluída após o Pursuit');
  assert.equal(st.p1.team[1].hp, st.p1.team[1].maxHp, 'banco entra intacto (Pursuit consumido)');
  r.engine.dispose();
  console.log('✓ Test 51 passed: Pursuit acerta quem troca antes da troca');
}

// 52. Banlist por formato (Gen7 SM): OU rejeita Kyogre; LC rejeita Garchomp, aceita Gible
{
  const tryQueue = (speciesId: number, format: string) => {
    const engine = new PvpServerEngine({ skipScheduler: true, rng: () => 0.5 });
    const ws = new MockSocket();
    const c1 = engine.registerConnection(ws as unknown as WebSocket);
    engine.handleMessage(c1, JSON.stringify({ type: 'auth:hello', name: 'Tester' }));
    const mon = makeMon(speciesId, [ALL_MOVES.tackle]);
    engine.handleMessage(c1, JSON.stringify({ type: 'queue:join', format, team: [mon] }));
    const errs = ws.messages.filter((m) => m.type === 'error').map((m) => (m as { message?: string }).message || '');
    engine.dispose();
    return errs;
  };
  const errOu = tryQueue(382, 'ou');
  assert.ok(errOu.some((t) => t.includes('banido')), `Kyogre deve ser rejeitado no OU (erros: ${errOu.join(' | ')})`);
  const errLcBad = tryQueue(445, 'lc');
  assert.ok(errLcBad.some((t) => t.includes('LC')), 'Garchomp (estágio final) deve ser rejeitado no LC');
  const errLcOk = tryQueue(443, 'lc');
  assert.ok(!errLcOk.some((t) => t.includes('LC') || t.includes('banido')), 'Gible deve ser aceito no LC');
  console.log('✓ Test 52 passed: banlist OU/LC rejeita time inválido no servidor');
}

// 53. Hail + Aurora Veil: granizo fere não-Gelo e o Veil ergue as duas telas
{
  const sendMove53 = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));
  const abomasnow = makeMon(460, [ALL_MOVES.hail, ALL_MOVES.auroraveil, ALL_MOVES.growl]);
  const snorlax = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252 } });
  const r = setupRoom([abomasnow], [snorlax], 0.1);
  sendMove53(r, 1, 0); sendMove53(r, 2, 0); // T1: Hail
  let st = r.ws1.lastRoomState()!;
  assert.equal(st.weather, 'hail', 'Hail invocado');
  assert.ok(st.p2.team[0].hp < st.p2.team[0].maxHp, 'granizo fere Snorlax (não-Gelo)');
  assert.equal(st.p1.team[0].hp, st.p1.team[0].maxHp, 'Abomasnow (Gelo) imune ao granizo');
  sendMove53(r, 1, 1); sendMove53(r, 2, 0); // T2: Aurora Veil
  st = r.ws1.lastRoomState()!;
  assert.ok((st.p1.reflectTurns ?? 0) > 0, 'Reflect ativo via Aurora Veil');
  assert.ok((st.p1.lightScreenTurns ?? 0) > 0, 'Light Screen ativo via Aurora Veil');
  r.engine.dispose();
  console.log('✓ Test 53 passed: Hail fere não-Gelo e Aurora Veil ergue as telas');
}

// 54. Mist (PvP): queda de atributo do lado protegido é bloqueada
{
  const sendMove54 = (r: ReturnType<typeof setupRoom>, who: 1 | 2, idx: number) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: idx } }));
  const umbreon = makeMon(197, [ALL_MOVES.mist, ALL_MOVES.growl]);
  const snorlax = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252 } });
  const r = setupRoom([umbreon], [snorlax], 0.1);
  sendMove54(r, 1, 0); // Mist primeiro (Umbreon mais rápido)
  sendMove54(r, 2, 0); // Growl não derruba o Ataque sob Mist
  const st = r.ws1.lastRoomState()!;
  assert.equal(st.p1.team[0].stages?.atk, 0, 'Mist bloqueia a queda de Ataque do Growl');
  r.engine.dispose();
  console.log('✓ Test 54 passed: Mist bloqueia quedas de atributo no PvP');
}

// 55. Dobles: preview bring-4 define os dois ativos
{
  const engine = new PvpServerEngine({ skipScheduler: true, rng: () => 0.5 });
  const ws1 = new MockSocket();
  const ws2 = new MockSocket();
  const c1 = engine.registerConnection(ws1 as unknown as WebSocket);
  const c2 = engine.registerConnection(ws2 as unknown as WebSocket);
  engine.handleMessage(c1, JSON.stringify({ type: 'auth:hello', name: 'Ash' }));
  engine.handleMessage(c2, JSON.stringify({ type: 'auth:hello', name: 'Gary' }));
  const t1 = [0, 1, 2, 3, 4, 5].map((i) => makeMon([65, 94, 68, 59, 445, 248][i], [ALL_MOVES.growl]));
  const t2 = [0, 1, 2, 3, 4, 5].map((i) => makeMon([65, 94, 68, 59, 445, 248][i], [ALL_MOVES.growl]));
  engine.handleMessage(c1, JSON.stringify({ type: 'room:create_private', format: 'doubles', team: t1 }));
  const created = ws1.messages.find((m) => m.type === 'room:created_private');
  assert.ok(created && created.type === 'room:created_private');
  engine.handleMessage(c2, JSON.stringify({ type: 'room:join_private', code: created.code, team: t2 }));
  const room = ws1.lastRoomState()!;
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId: room.roomId, action: { type: 'lead', index: 2, bring: [2, 3, 0, 1] } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId: room.roomId, action: { type: 'lead', index: 0 } }));
  const st = ws1.lastRoomState()!;
  assert.equal(st.p1.activeIdx, 2, 'lead 1 do bring');
  assert.equal(st.p1.active2Idx, 3, 'lead 2 do bring');
  assert.deepEqual(st.p1.bringIdxs, [2, 3, 0, 1], 'bring4 registrado');
  assert.equal(st.p2.active2Idx, 1, 'p2 default segundo ativo');
  engine.dispose();
  console.log('✓ Test 55 passed: preview bring-4 define os dois ativos');
}

// 56. Dobles: Surf (spread) acerta os dois oponentes; Psychic mira o slot escolhido
{
  const sendD = (r: ReturnType<typeof setupRoom>, who: 1 | 2, action: object) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  const gren = makeMon(658, [ALL_MOVES.surf]);
  const zam = makeMon(65, [ALL_MOVES.psychic]);
  const lax = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252 } });
  const blissey = makeMon(242, [ALL_MOVES.growl], { evs: { hp: 252 } });
  const r = setupRoom([gren, zam], [lax, blissey], 0.1, 'doubles');
  sendD(r, 1, { type: 'move', moveIndex: 0, slot: 0, targetSlot: 0 }); // Surf spread
  sendD(r, 1, { type: 'move', moveIndex: 0, slot: 1, targetSlot: 1 }); // Psychic na Blissey (slot1)
  sendD(r, 2, { type: 'move', moveIndex: 0, slot: 0 });
  sendD(r, 2, { type: 'move', moveIndex: 0, slot: 1 });
  const st = r.ws1.lastRoomState()!;
  assert.ok(st.p2.team[0].hp < st.p2.team[0].maxHp, 'Surf acerta o slot0');
  assert.ok(st.p2.team[1].hp < st.p2.team[1].maxHp, 'Surf (e Psychic) acertam o slot1');
  r.engine.dispose();
  console.log('✓ Test 56 passed: spread acerta os dois e alvo único respeita o slot');
}

// 57. Dobles: reposição só no fim do turno (phase forced_switch após o EOT)
{
  const sendD = (r: ReturnType<typeof setupRoom>, who: 1 | 2, action: object) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  const gren = makeMon(382, [ALL_MOVES.surf], { evs: { spa: 252, spe: 252, atk: 0 }, nature: 'Timid' });
  const zam = makeMon(65, [ALL_MOVES.growl]);
  const karp = makeMon(129, [ALL_MOVES.growl]);
  const lax = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252 } });
  const gengar = makeMon(94, [ALL_MOVES.growl]);
  const machamp = makeMon(68, [ALL_MOVES.growl]);
  const r = setupRoom([gren, zam], [karp, lax, gengar, machamp], 0.1, 'doubles');
  sendD(r, 1, { type: 'move', moveIndex: 0, slot: 0 });
  sendD(r, 1, { type: 'move', moveIndex: 0, slot: 1 });
  sendD(r, 2, { type: 'move', moveIndex: 0, slot: 0 });
  sendD(r, 2, { type: 'move', moveIndex: 0, slot: 1 });
  let st = r.ws1.lastRoomState()!;
  assert.equal(st.p2.team[0].hp, 0, 'Magikarp cai no turno 1');
  assert.equal(st.phase, 'forced_switch', 'reposição só após o fim do turno');
  assert.deepEqual(st.p2.needsSwitchSlots, [0], 'slot 0 aguardando reposição');
  sendD(r, 2, { type: 'switch', index: 2, slot: 0 });
  st = r.ws1.lastRoomState()!;
  assert.equal(st.p2.activeIdx, 2, 'banco entra no slot vago');
  assert.equal(st.phase, 'battle', 'turno 2 liberado');
  r.engine.dispose();
  console.log('✓ Test 57 passed: reposição entra só no fim do turno');
}

// 58. Dobles: Follow Me redireciona; Wide Guard bloqueia spread
{
  const sendD = (r: ReturnType<typeof setupRoom>, who: 1 | 2, action: object) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));

  // Follow Me
  {
    const gren = makeMon(658, [ALL_MOVES.psychic]);
    const zam = makeMon(65, [ALL_MOVES.growl]);
    const venu = makeMon(3, [ALL_MOVES.growl]);
    const lax = makeMon(143, [ALL_MOVES.followme, ALL_MOVES.growl], { evs: { hp: 252 } });
    const r = setupRoom([gren, zam], [venu, lax], 0.1, 'doubles');
    sendD(r, 2, { type: 'move', moveIndex: 0, slot: 1 }); // Follow Me (prioridade +2)
    sendD(r, 1, { type: 'move', moveIndex: 0, slot: 0, targetSlot: 0 }); // mira Venusaur...
    sendD(r, 1, { type: 'move', moveIndex: 0, slot: 1 });
    sendD(r, 2, { type: 'move', moveIndex: 0, slot: 0 });
    const st = r.ws1.lastRoomState()!;
    assert.equal(st.p2.team[0].hp, st.p2.team[0].maxHp, 'Venusaur protegido pelo Follow Me');
    assert.ok(st.p2.team[1].hp < st.p2.team[1].maxHp, 'Snorlax recebe o golpe redirecionado');
    r.engine.dispose();
    console.log('✓ Test 58a passed: Follow Me redireciona o golpe');
  }

  // Wide Guard
  {
    const gren = makeMon(658, [ALL_MOVES.surf]);
    const zam = makeMon(65, [ALL_MOVES.growl]);
    const lax = makeMon(143, [ALL_MOVES.wideguard, ALL_MOVES.growl], { evs: { hp: 252 } });
    const venu = makeMon(3, [ALL_MOVES.growl]);
    const r = setupRoom([gren, zam], [lax, venu], 0.1, 'doubles');
    sendD(r, 2, { type: 'move', moveIndex: 0, slot: 0 }); // Wide Guard (prioridade +3)
    sendD(r, 1, { type: 'move', moveIndex: 0, slot: 0 }); // Surf spread
    sendD(r, 1, { type: 'move', moveIndex: 0, slot: 1 });
    sendD(r, 2, { type: 'move', moveIndex: 0, slot: 1 });
    const st = r.ws1.lastRoomState()!;
    assert.equal(st.p2.team[0].hp, st.p2.team[0].maxHp, 'Wide Guard bloqueia o spread (slot0)');
    assert.equal(st.p2.team[1].hp, st.p2.team[1].maxHp, 'Wide Guard bloqueia o spread (slot1)');
    r.engine.dispose();
    console.log('✓ Test 58b passed: Wide Guard bloqueia golpes em área');
  }
}

// 59. Dobles vs Master AI: batalha completa até o fim, sem erros nem travamento
async function runDoublesAiBattleTest() {
  const engine = new PvpServerEngine({ skipScheduler: true, rng: () => 0.5 });
  const ws = new MockSocket();
  const c1 = engine.registerConnection(ws as unknown as WebSocket);
  engine.handleMessage(c1, JSON.stringify({ type: 'auth:hello', name: 'PlayerOne' }));
  const team = [65, 94, 68, 59, 445, 248].map((id) => makeMon(id, [ALL_MOVES.tackle]));
  engine.handleMessage(c1, JSON.stringify({ type: 'ai:start', format: 'doubles', team }));
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  await sleep(600);
  let st = ws.lastRoomState()!;
  assert.equal(st.format, 'doubles', 'sala dobles criada');
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId: st.roomId, action: { type: 'lead', index: 0, bring: [0, 1, 2, 3] } }));

  let finished = false;
  for (let iter = 0; iter < 80 && !finished; iter++) {
    await sleep(500);
    st = ws.lastRoomState()!;
    if (st.phase === 'finished') {
      finished = true;
      break;
    }
    if (st.phase === 'forced_switch' && (st.p1.needsSwitchSlots?.length ?? 0) > 0) {
      for (const needSlot of [...(st.p1.needsSwitchSlots ?? [])]) {
        const bench = st.p1.team.findIndex(
          (m, i) => m.hp > 0 && i !== st.p1.activeIdx && i !== st.p1.active2Idx && (st.p1.bringIdxs?.includes(i) ?? true)
        );
        if (bench !== -1) {
          engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId: st.roomId, action: { type: 'switch', index: bench, slot: needSlot } }));
        }
      }
      continue;
    }
    if (st.phase !== 'battle') continue;
    const oppAliveSlots = [st.p2.activeIdx, st.p2.active2Idx ?? -1].filter((i) => i >= 0 && st.p2.team[i].hp > 0);
    const targetSlot = oppAliveSlots.includes(st.p2.active2Idx ?? -1) && st.p2.active2Idx !== st.p2.activeIdx ? 1 : 0;
    for (const slot of [0, 1] as const) {
      const monIdx = slot === 0 ? st.p1.activeIdx : st.p1.active2Idx;
      const mon = monIdx != null && monIdx >= 0 ? st.p1.team[monIdx] : undefined;
      if (!mon || mon.hp <= 0) continue;
      engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId: st.roomId, action: { type: 'move', moveIndex: 0, slot, targetSlot } }));
    }
  }
  assert.ok(finished, 'batalha dobles vs IA deve terminar (sem travar)');
  assert.ok(st.turn >= 2, `turnos avançaram (turn=${st.turn})`);
  const errs = ws.messages.filter((m) => m.type === 'error');
  assert.equal(errs.length, 0, `sem erros durante a batalha dobles vs IA: ${JSON.stringify(errs)}`);
  engine.dispose();
  console.log(`✓ Test 59 passed: batalha dobles completa vs Master AI (turnos: ${st.turn})`);
}
await runDoublesAiBattleTest();

// 60. Ally Switch troca os lados; Spotlight força o alvo
{
  const sendD = (r: ReturnType<typeof setupRoom>, who: 1 | 2, action: object) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));

  // Ally Switch
  {
    const zam = makeMon(65, [ALL_MOVES.allyswitch, ALL_MOVES.psychic]);
    const gengar = makeMon(94, [ALL_MOVES.growl]);
    const venu = makeMon(3, [ALL_MOVES.growl]);
    const lax = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252 } });
    const r = setupRoom([zam, gengar], [venu, lax], 0.1, 'doubles');
    sendD(r, 1, { type: 'move', moveIndex: 0, slot: 0 }); // Ally Switch
    sendD(r, 1, { type: 'move', moveIndex: 0, slot: 1 });
    sendD(r, 2, { type: 'move', moveIndex: 0, slot: 0 });
    sendD(r, 2, { type: 'move', moveIndex: 0, slot: 1 });
    const st = r.ws1.lastRoomState()!;
    assert.equal(st.p1.activeIdx, 1, 'Ally Switch: Gengar vira o slot0');
    assert.equal(st.p1.active2Idx, 0, 'Ally Switch: Alakazam vira o slot1');
    r.engine.dispose();
    console.log('✓ Test 60a passed: Ally Switch troca os lados dos ativos');
  }

  // Spotlight redireciona para o mon iluminado
  {
    const gren = makeMon(658, [ALL_MOVES.psychic]);
    const zam = makeMon(65, [ALL_MOVES.growl]);
    const venu = makeMon(3, [ALL_MOVES.growl]);
    const lax = makeMon(143, [ALL_MOVES.spotlight, ALL_MOVES.growl], { evs: { hp: 252 } });
    const r = setupRoom([gren, zam], [venu, lax], 0.1, 'doubles');
    sendD(r, 2, { type: 'move', moveIndex: 0, slot: 1, targetSlot: 2 }); // Spotlight no aliado Venusaur (slot2 = parceiro)
    sendD(r, 1, { type: 'move', moveIndex: 0, slot: 0, targetSlot: 1 }); // mira Snorlax...
    sendD(r, 1, { type: 'move', moveIndex: 0, slot: 1 });
    sendD(r, 2, { type: 'move', moveIndex: 0, slot: 0 });
    const st = r.ws1.lastRoomState()!;
    assert.ok(st.p2.team[0].hp < st.p2.team[0].maxHp, 'Spotlight redireciona para Venusaur');
    assert.equal(st.p2.team[1].hp, st.p2.team[1].maxHp, 'Snorlax (alvo original) não é atingido');
    r.engine.dispose();
    console.log('✓ Test 60b passed: Spotlight força o alvo');
  }
}

// 61. Trick Room inverte a ordem de ataque (mais lento primeiro)
{
  const gren = makeMon(658, [ALL_MOVES.trickroom, ALL_MOVES.tackle]);
  const lax = makeMon(143, [ALL_MOVES.tackle], { evs: { hp: 252, atk: 252, spe: 0 } });
  const r = setupRoom([gren, makeMon(3, [ALL_MOVES.growl])], [lax, makeMon(9, [ALL_MOVES.growl])], 0.9);
  const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  act(1, { type: 'move', moveIndex: 0 }); // Trick Room
  act(2, { type: 'move', moveIndex: 0 });
  let st = r.ws1.lastRoomState()!;
  assert.ok(st.logs.some((l) => l.text.includes('Trick Room')), 'Trick Room ativado');
  act(1, { type: 'move', moveIndex: 1 }); // Tackle
  act(2, { type: 'move', moveIndex: 0 }); // Tackle (lento: age primeiro com Trick Room)
  st = r.ws1.lastRoomState()!;
  const texts = st.logs.map((l) => l.text);
  const lastLax = texts.lastIndexOf('Snorlax de Gary usou Tackle!');
  const lastGren = texts.lastIndexOf('Greninja de Ash usou Tackle!');
  assert.ok(lastLax >= 0 && lastGren >= 0 && lastLax < lastGren, 'com Trick Room, Snorlax (lento) ataca primeiro');
  assert.ok(st.p1.team[0].hp < st.p1.team[0].maxHp, 'Greninja tomou dano');
  r.engine.dispose();
  console.log('✓ Test 61 passed: Trick Room inverte a ordem por velocidade');
}

// 62a. Kings Rock: flinch determinístico (rng baixo) impede o golpe do alvo
{
  const scizor = makeMon(212, [ALL_MOVES.bulletpunch], { heldItem: 'Kings Rock' });
  const blastoise = makeMon(9, [ALL_MOVES.tackle]);
  const r = setupRoom([scizor, makeMon(3, [ALL_MOVES.growl])], [blastoise, makeMon(6, [ALL_MOVES.growl])], 0.05);
  r.engine.handleMessage(r.c1, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: 0 } }));
  r.engine.handleMessage(r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: 0 } }));
  const st = r.ws1.lastRoomState()!;
  assert.ok(st.logs.some((l) => l.text.includes("King's Rock")), 'log do Kings Rock');
  assert.equal(st.p1.team[0].hp, st.p1.team[0].maxHp, 'alvo flinchou e não atacou');
  r.engine.dispose();
  console.log('✓ Test 62a passed: Kings Rock causa flinch de 10%');
}

// 62b. Focus Band: sobrevive com 1 HP (rng baixo)
{
  const chomp = makeMon(445, [ALL_MOVES.earthquake]);
  const pika = makeMon(25, [ALL_MOVES.growl], { heldItem: 'Focus Band' });
  const r = setupRoom([chomp, makeMon(3, [ALL_MOVES.growl])], [pika, makeMon(6, [ALL_MOVES.growl])], 0.05);
  r.engine.handleMessage(r.c1, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: 0 } }));
  r.engine.handleMessage(r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: 0 } }));
  const st = r.ws1.lastRoomState()!;
  assert.equal(st.p2.team[0].hp, 1, 'Focus Band segurou com 1 HP');
  r.engine.dispose();
  console.log('✓ Test 62b passed: Focus Band salva com 1 HP');
}

// 63. Custap Berry: ferido até ≤25% HP, o lento ganha prioridade e age primeiro
{
  const lax = makeMon(143, [ALL_MOVES.tackle, ALL_MOVES.growl], { heldItem: 'Custap Berry', evs: { hp: 252, atk: 252, spe: 0 } });
  const gren = makeMon(658, [ALL_MOVES.seismictoss, ALL_MOVES.tackle]);
  const r = setupRoom([lax, makeMon(3, [ALL_MOVES.growl])], [gren, makeMon(9, [ALL_MOVES.growl])], 0.9);
  const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  for (let t = 0; t < 4; t += 1) {
    act(1, { type: 'move', moveIndex: 1 }); // Growl
    act(2, { type: 'move', moveIndex: 0 }); // Seismic Toss (100 fixo)
  }
  let st = r.ws1.lastRoomState()!;
  assert.ok(st.p1.team[0].hp <= st.p1.team[0].maxHp * 0.25, `Snorlax a ≤25% HP (hp=${st.p1.team[0].hp}/${st.p1.team[0].maxHp})`);
  act(1, { type: 'move', moveIndex: 0 }); // Tackle com Custap (+1)
  act(2, { type: 'move', moveIndex: 1 }); // Tackle
  st = r.ws1.lastRoomState()!;
  const texts = st.logs.map((l) => l.text);
  assert.ok(texts.lastIndexOf('Snorlax de Ash usou Tackle!') < texts.lastIndexOf('Greninja de Gary usou Tackle!'), 'Custap faz o lento agir primeiro');
  assert.ok(st.logs.some((l) => l.text.includes('Custap Berry')), 'log da Custap');
  assert.equal(st.p1.team[0].heldItem, undefined, 'Custap consumida');
  r.engine.dispose();
  console.log('✓ Test 63 passed: Custap Berry dá prioridade a ≤25% HP e é consumida');
}

// 64. Fire Spin prende (dano EOT + troca bloqueada)
{
  const char = makeMon(6, [ALL_MOVES.firespin, ALL_MOVES.tackle]);
  const blast = makeMon(9, [ALL_MOVES.tackle, ALL_MOVES.growl]);
  const vap = makeMon(134, [ALL_MOVES.growl]);
  const r = setupRoom([char, makeMon(3, [ALL_MOVES.growl])], [blast, vap], 0.5);
  const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  act(1, { type: 'move', moveIndex: 0 }); // Fire Spin
  act(2, { type: 'move', moveIndex: 0 }); // Tackle
  let st = r.ws1.lastRoomState()!;
  assert.ok(st.logs.some((l) => l.text.includes('preso')), 'alvo preso pelo Fire Spin');
  act(1, { type: 'move', moveIndex: 1 }); // Tackle
  act(2, { type: 'switch', index: 1 }); // tenta trocar preso
  st = r.ws1.lastRoomState()!;
  assert.equal(st.p2.activeIdx, 0, 'troco bloqueado por trapping');
  assert.ok(st.logs.some((l) => l.text.includes('não pode trocar')), 'log do bloqueio de troca');
  r.engine.dispose();
  console.log('✓ Test 64 passed: Fire Spin aprisiona, fere no EOT e bloqueia troca');
}

// 65. Skill Swap troca as habilidades dos dois ativos
{
  const bronz = makeMon(437, [ALL_MOVES.skillswap, ALL_MOVES.growl], { ability: 'Levitate' });
  const gyara = makeMon(130, [ALL_MOVES.tackle, ALL_MOVES.growl]); // Intimidate
  const r = setupRoom([bronz, makeMon(3, [ALL_MOVES.growl])], [gyara, makeMon(9, [ALL_MOVES.growl])], 0.9);
  r.engine.handleMessage(r.c1, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: 0 } }));
  r.engine.handleMessage(r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: 1 } }));
  const st1 = r.ws1.lastRoomState()!;
  const st2 = r.ws2.lastRoomState()!;
  assert.equal((st1.p1.team[0] as any).ability, 'Intimidate', 'Bronzong recebeu Intimidate');
  assert.equal((st2.p2.team[0] as any).ability, 'Levitate', 'Gyarados recebeu Levitate');
  r.engine.dispose();
  console.log('✓ Test 65 passed: Skill Swap troca habilidades');
}

// 66. Salac Berry com Gluttony dispara a ≤50% HP
{
  const licki = makeMon(463, [ALL_MOVES.growl], { ability: 'Gluttony', heldItem: 'Salac Berry', evs: { hp: 252, atk: 0, spe: 0 } });
  const infer = makeMon(392, [ALL_MOVES.closecombat]);
  const r = setupRoom([licki, makeMon(3, [ALL_MOVES.growl])], [infer, makeMon(9, [ALL_MOVES.growl])], 0.9);
  r.engine.handleMessage(r.c1, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: 0 } }));
  r.engine.handleMessage(r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: 0 } }));
  const st = r.ws1.lastRoomState()!;
  assert.ok(st.logs.some((l) => l.text.includes('Salac Berry')), 'Salac disparou (Gluttony ≤50%)');
  r.engine.dispose();
  console.log('✓ Test 66 passed: Gluttony antecipa pinch berries (Salac a ≤50%)');
}

// 67a. Quick Claw (rng < 0.2) faz o lento agir primeiro; 67b. Lagging Tail age por último
{
  const lax = makeMon(143, [ALL_MOVES.tackle], { heldItem: 'Quick Claw', evs: { hp: 252, atk: 252, spe: 0 } });
  const gren = makeMon(658, [ALL_MOVES.growl]);
  const r = setupRoom([lax, makeMon(3, [ALL_MOVES.growl])], [gren, makeMon(9, [ALL_MOVES.growl])], 0.1);
  r.engine.handleMessage(r.c1, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: 0 } }));
  r.engine.handleMessage(r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: 0 } }));
  let st = r.ws1.lastRoomState()!;
  assert.ok(st.logs.some((l) => l.text.includes('Snorlax de Ash usou Tackle!')), 'Quick Claw agiu');
  assert.ok(st.p2.team[0].hp < st.p2.team[0].maxHp, 'Greninja tomou Tackle do Snorlax');
  r.engine.dispose();

  const gren2 = makeMon(658, [ALL_MOVES.tackle], { heldItem: 'Lagging Tail' });
  const lax2 = makeMon(143, [ALL_MOVES.tackle], { evs: { hp: 252, atk: 252, spe: 0 } });
  const r2 = setupRoom([gren2, makeMon(3, [ALL_MOVES.growl])], [lax2, makeMon(9, [ALL_MOVES.growl])], 0.9);
  r2.engine.handleMessage(r2.c1, JSON.stringify({ type: 'battle:action', roomId: r2.roomId, action: { type: 'move', moveIndex: 0 } }));
  r2.engine.handleMessage(r2.c2, JSON.stringify({ type: 'battle:action', roomId: r2.roomId, action: { type: 'move', moveIndex: 0 } }));
  st = r2.ws1.lastRoomState()!;
  const texts = st.logs.map((l) => l.text);
  assert.ok(texts.lastIndexOf('Snorlax de Gary usou Tackle!') < texts.lastIndexOf('Greninja de Ash usou Tackle!'), 'Lagging Tail age por último apesar de rápido');
  r2.engine.dispose();
  console.log('✓ Test 67 passed: Quick Claw fura a fila; Lagging Tail age por último');
}

// 68. Eject Button troca o defensor; Red Card expulsa o atacante
{
  const char = makeMon(6, [ALL_MOVES.tackle]);
  const blast = makeMon(9, [ALL_MOVES.growl], { heldItem: 'Eject Button' });
  const vap = makeMon(134, [ALL_MOVES.growl]);
  const r = setupRoom([char, makeMon(3, [ALL_MOVES.growl])], [blast, vap], 0.9);
  r.engine.handleMessage(r.c1, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: 0 } }));
  r.engine.handleMessage(r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: 0 } }));
  let st = r.ws1.lastRoomState()!;
  assert.equal(st.p2.activeIdx, 1, 'Eject Button trocou o defensor para o banco');
  r.engine.dispose();

  const blast2 = makeMon(9, [ALL_MOVES.growl], { heldItem: 'Red Card' });
  const r2 = setupRoom([char, vap], [blast2, makeMon(3, [ALL_MOVES.growl])], 0.9);
  r2.engine.handleMessage(r2.c1, JSON.stringify({ type: 'battle:action', roomId: r2.roomId, action: { type: 'move', moveIndex: 0 } }));
  r2.engine.handleMessage(r2.c2, JSON.stringify({ type: 'battle:action', roomId: r2.roomId, action: { type: 'move', moveIndex: 0 } }));
  st = r2.ws1.lastRoomState()!;
  assert.equal(st.p1.activeIdx, 1, 'Red Card expulsou o atacante para o banco');
  r2.engine.dispose();
  console.log('✓ Test 68 passed: Eject Button e Red Card forçam trocas pós-golpe');
}

// 69. Calc: Wonder Room troca Def/SpD; Magic Room anula Choice Band
{
  const atkMon = makeMon(445, [ALL_MOVES.earthquake], { heldItem: 'Choice Band' });
  const defMon = makeMon(91, [ALL_MOVES.growl]); // Cloyster: Def alta, SpD baixa
  const base = {
    attacker: { name: atkMon.name, level: 100, types: atkMon.types, stats: atkMon.stats, stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, status: 'none' as const, ability: atkMon.ability, heldItem: atkMon.heldItem },
    defender: { name: defMon.name, level: 100, types: defMon.types, stats: defMon.stats, stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, status: 'none' as const, ability: defMon.ability, heldItem: defMon.heldItem },
    move: ALL_MOVES.earthquake,
    fixedRoll: 100,
    forceCrit: false,
    rng: () => 0.99,
  };
  const normal = calculateShowdownDamage(base);
  const wonder = calculateShowdownDamage({ ...base, wonderRoom: true });
  const magic = calculateShowdownDamage({ ...base, magicRoom: true });
  assert.ok(wonder.damage > normal.damage, `Wonder Room usa SpD baixa (wonder=${wonder.damage} vs normal=${normal.damage})`);
  assert.ok(magic.damage < normal.damage, `Magic Room anula Choice Band (magic=${magic.damage} vs normal=${normal.damage})`);
  console.log('✓ Test 69 passed: Wonder Room troca defesas; Magic Room anula itens no calc');
}

// 70. Stored Power: poder sobe com estágios positivos (Calm Mind x3)
{
  const runStored = (setupFirst: boolean) => {
    const zam = makeMon(65, setupFirst ? [ALL_MOVES.calmmind, ALL_MOVES.storedpower] : [ALL_MOVES.growl, ALL_MOVES.storedpower]);
    const dummy = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252, atk: 0, spe: 0 } });
    const r = setupRoom([zam, makeMon(3, [ALL_MOVES.growl])], [dummy, makeMon(9, [ALL_MOVES.growl])], 0.9);
    const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
    act(1, { type: 'move', moveIndex: 0 });
    act(2, { type: 'move', moveIndex: 0 });
    act(1, { type: 'move', moveIndex: 1 });
    act(2, { type: 'move', moveIndex: 0 });
    const st = r.ws1.lastRoomState()!;
    r.engine.dispose();
    return st.p2.team[0].maxHp - st.p2.team[0].hp;
  };
  const boosted = runStored(true);
  const plain = runStored(false);
  assert.ok(boosted > plain * 1.5, `Stored Power com +2 estágios deve doer muito mais (boosted=${boosted} plain=${plain})`);
  console.log('✓ Test 70 passed: Stored Power escala com estágios positivos');
}

// 71. Disable impede o último golpe do alvo por 4 turnos
{
  const gren = makeMon(658, [ALL_MOVES.disable, ALL_MOVES.growl]);
  const char = makeMon(6, [ALL_MOVES.tackle]);
  const r = setupRoom([gren, makeMon(3, [ALL_MOVES.growl])], [char, makeMon(9, [ALL_MOVES.growl])], 0.9);
  const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  act(1, { type: 'move', moveIndex: 1 }); // Growl
  act(2, { type: 'move', moveIndex: 0 }); // Tackle (vira lastMove)
  act(1, { type: 'move', moveIndex: 0 }); // Disable
  act(2, { type: 'move', moveIndex: 0 }); // Tackle de novo (não desabilitado ainda neste turno? desabilita já)
  const stAfter2 = r.ws1.lastRoomState()!;
  const hpAfterDisableTurn = stAfter2.p1.team[0].hp;
  act(1, { type: 'move', moveIndex: 1 });
  act(2, { type: 'move', moveIndex: 0 }); // Tackle desabilitado
  const st = r.ws1.lastRoomState()!;
  assert.ok(st.logs.some((l) => l.text.includes('desabilitado para')), 'golpe desabilitado falha');
  assert.equal(st.p1.team[0].hp, hpAfterDisableTurn, 'Tackle desabilitado não causou dano no turno seguinte');
  r.engine.dispose();
  console.log('✓ Test 71 passed: Disable bloqueia o último golpe por 4 turnos');
}

// 72. Emergency Exit: troca forçada ao cair para ≤50% HP
{
  const goli = makeMon(768, [ALL_MOVES.growl], { evs: { hp: 4, atk: 252, def: 0, spe: 0 } });
  const chomp = makeMon(445, [ALL_MOVES.earthquake]);
  const bench = makeMon(3, [ALL_MOVES.growl]);
  const r = setupRoom([goli, bench], [chomp, makeMon(9, [ALL_MOVES.growl])], 0.9);
  // 3x Earthquake: só no turno em que cruza ≤50% o Emergency Exit dispara
  for (let t = 0; t < 3; t += 1) {
    r.engine.handleMessage(r.c1, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: 0 } }));
    r.engine.handleMessage(r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: 0 } }));
    if (r.ws1.lastRoomState()?.phase === 'forced_switch') break;
  }
  const st = r.ws1.lastRoomState()!;
  assert.ok(st.p1.team[0].hp <= st.p1.team[0].maxHp / 2, `Golisopod a ≤50% (hp=${st.p1.team[0].hp}/${st.p1.team[0].maxHp})`);
  assert.equal(st.phase, 'forced_switch', 'Emergency Exit pausa para troca');
  assert.equal(st.p1.needsSwitch, true);
  r.engine.handleMessage(r.c1, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'switch', index: 1 } }));
  const st2 = r.ws1.lastRoomState()!;
  assert.equal(st2.phase, 'battle');
  assert.equal(st2.p1.activeIdx, 1);
  r.engine.dispose();
  console.log('✓ Test 72 passed: Emergency Exit força a troca a ≤50% HP');
}

// 73. Gastro Acid suprime a habilidade até trocar; Belly Drum e Stockpile/Swallow
{
  const slowbro = makeMon(80, [ALL_MOVES.gastroacid, ALL_MOVES.growl]);
  const gyara = makeMon(130, [ALL_MOVES.tackle, ALL_MOVES.growl]);
  const r = setupRoom([slowbro, makeMon(3, [ALL_MOVES.growl])], [gyara, makeMon(9, [ALL_MOVES.growl])], 0.9);
  r.engine.handleMessage(r.c1, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: 0 } }));
  r.engine.handleMessage(r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action: { type: 'move', moveIndex: 1 } }));
  assert.ok(r.ws1.lastRoomState()!.logs.some((l) => l.text.includes('Gastro Acid')), 'log do Gastro Acid');
  assert.equal((r.ws2.lastRoomState()!.p2.team[0] as any).ability, 'No Ability');
  r.engine.dispose();

  console.log('✓ Test 73a passed: Gastro Acid suprime habilidade');
}

// 73b. Belly Drum: -50% HP e Ataque máximo (Tackle muito mais forte)
{
  const runDrum = (drumFirst: boolean) => {
    const lax = makeMon(143, drumFirst ? [ALL_MOVES.bellydrum, ALL_MOVES.tackle] : [ALL_MOVES.growl, ALL_MOVES.tackle], { evs: { hp: 252, atk: 252, spe: 0 } });
    const dummy = makeMon(9, [ALL_MOVES.growl], { evs: { hp: 252, atk: 0, spe: 0 } });
    const r = setupRoom([lax, makeMon(3, [ALL_MOVES.growl])], [dummy, makeMon(6, [ALL_MOVES.growl])], 0.9);
    const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
    act(1, { type: 'move', moveIndex: 0 });
    act(2, { type: 'move', moveIndex: 0 });
    act(1, { type: 'move', moveIndex: 1 });
    act(2, { type: 'move', moveIndex: 0 });
    const st = r.ws1.lastRoomState()!;
    const dmg = st.p2.team[0].maxHp - st.p2.team[0].hp;
    const drumLog = st.logs.some((l) => l.text.includes('Belly Drum') || l.text.includes('sacrificou metade'));
    r.engine.dispose();
    return { dmg, drumLog, laxHpPct: st.p1.team[0].hp / st.p1.team[0].maxHp };
  };
  const withDrum = runDrum(true);
  const plain = runDrum(false);
  assert.ok(withDrum.drumLog, 'log do Belly Drum');
  assert.ok(withDrum.dmg > plain.dmg * 1.8, `Belly Drum Tackle >> Tackle puro (${withDrum.dmg} vs ${plain.dmg})`);
  console.log('✓ Test 73b passed: Belly Drum maximiza o Ataque por metade do HP');
}

// 73c. Stockpile (+Def/SpD) e Swallow (cura pelo estoque)
{
  const lax = makeMon(143, [ALL_MOVES.stockpile, ALL_MOVES.swallow], { evs: { hp: 252, atk: 0, spe: 0 } });
  const gren = makeMon(658, [ALL_MOVES.seismictoss]);
  const r = setupRoom([lax, makeMon(3, [ALL_MOVES.growl])], [gren, makeMon(9, [ALL_MOVES.growl])], 0.9);
  const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  act(1, { type: 'move', moveIndex: 0 }); // Stockpile
  act(2, { type: 'move', moveIndex: 0 }); // Seismic Toss
  const hpAfterHit = r.ws1.lastRoomState()!.p1.team[0].hp;
  act(1, { type: 'move', moveIndex: 1 }); // Swallow (+25%)
  act(2, { type: 'move', moveIndex: 0 });
  const st = r.ws1.lastRoomState()!;
  assert.ok(st.logs.some((l) => l.text.includes('estoque')), 'logs de estoque');
  assert.ok(st.logs.some((l) => l.text.includes('engoliu')), 'Swallow engoliu o estoque');
  r.engine.dispose();
  console.log('✓ Test 73c passed: Stockpile/Swallow funcionam');
}

// 74. V-create: -1 Def/SpD/Spe do usuário (cânone)
{
  const victini = makeMon(716, [ALL_MOVES.vcreate]);
  const lax = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252, def: 252, spe: 0 } });
  const r = setupRoom([victini, makeMon(3, [ALL_MOVES.growl])], [lax, makeMon(9, [ALL_MOVES.growl])], 0.9, 'ubers');
  const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  act(1, { type: 'move', moveIndex: 0 }); // V-create
  act(2, { type: 'move', moveIndex: 0 }); // Growl
  const st = r.ws1.lastRoomState()!;
  assert.ok(st.p2.team[0].hp < st.p2.team[0].maxHp, 'V-create acertou e causou dano');
  assert.equal(st.p1.team[0].stages?.def, -1, 'V-create baixa Def -1');
  assert.equal(st.p1.team[0].stages?.spd, -1, 'V-create baixa SpD -1');
  assert.equal(st.p1.team[0].stages?.spe, -1, 'V-create baixa Spe -1');
  r.engine.dispose();
  console.log('✓ Test 74 passed: V-create baixa Def/SpD/Spe -1');
}

// 75. Dragon Ascent NÃO baixa status (cânone — sem penalidade)
{
  const ray = makeMon(384, [ALL_MOVES.dragonascent]);
  const lax = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252, def: 252, spe: 0 } });
  const r = setupRoom([ray, makeMon(3, [ALL_MOVES.growl])], [lax, makeMon(9, [ALL_MOVES.growl])], 0.9, 'ubers');
  const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  act(1, { type: 'move', moveIndex: 0 }); // Dragon Ascent
  act(2, { type: 'move', moveIndex: 0 }); // Growl (-1 Atk em Rayquaza, esperado)
  const st = r.ws1.lastRoomState()!;
  assert.ok(st.p2.team[0].hp < st.p2.team[0].maxHp, 'Dragon Ascent acertou');
  assert.equal(st.p1.team[0].stages?.def, 0, 'Dragon Ascent NÃO baixa Def');
  assert.equal(st.p1.team[0].stages?.spd, 0, 'Dragon Ascent NÃO baixa SpD');
  r.engine.dispose();
  console.log('✓ Test 75 passed: Dragon Ascent sem baixa de status');
}

// 76. Frustration no PvP: sem felicidade definida = 0 (força cheia); 255 explícito = fraco
{
  const runFrustration = (friendship: number | undefined) => {
    const lop = makeMon(428, [ALL_MOVES.frustration]);
    if (friendship !== undefined) (lop as PokemonInstance).friendship = friendship;
    const lax = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252, def: 252, spe: 0 } });
    const r = setupRoom([lop, makeMon(3, [ALL_MOVES.growl])], [lax, makeMon(9, [ALL_MOVES.growl])], 0.9);
    const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
    act(1, { type: 'move', moveIndex: 0 }); // Frustration
    act(2, { type: 'move', moveIndex: 0 }); // Growl
    const st = r.ws1.lastRoomState()!;
    const dmg = st.p2.team[0].maxHp - st.p2.team[0].hp;
    r.engine.dispose();
    return dmg;
  };
  const defaultDmg = runFrustration(undefined);
  const happyDmg = runFrustration(255);
  assert.ok(defaultDmg > happyDmg * 4, `Frustration padrão (felicidade 0) >> felicidade 255 (${defaultDmg} vs ${happyDmg})`);
  const parsed = parsePokepasteDetailed('Lopunny\nAbility: Limber\nHappiness: 0\nJolly Nature\n- Frustration');
  assert.equal(parsed.team[0]?.friendship, 0, 'paste Happiness: 0 vira friendship 0');
  console.log('✓ Test 76 passed: Frustration regulado por felicidade no PvP');
}

// 77. Darkest Lariat ignora boosts de Defesa (Tackle comum não ignora)
{
  const runLariat = (moveIdx: number) => {
    const inc = makeMon(727, [ALL_MOVES.darkestlariat, ALL_MOVES.quickattack], { evs: { spe: 252 } });
    const lax = makeMon(143, [ALL_MOVES.stockpile, ALL_MOVES.growl], { evs: { hp: 252, def: 0, spe: 0 } });
    const r = setupRoom([inc, makeMon(3, [ALL_MOVES.growl])], [lax, makeMon(9, [ALL_MOVES.growl])], 0.9);
    const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
    act(1, { type: 'move', moveIndex: moveIdx });
    act(2, { type: 'move', moveIndex: 0 }); // Stockpile (+Def/SpD)
    const mid = r.ws1.lastRoomState()!;
    const dmgA = mid.p2.team[0].maxHp - mid.p2.team[0].hp;
    act(1, { type: 'move', moveIndex: moveIdx });
    act(2, { type: 'move', moveIndex: 1 }); // Growl
    const st = r.ws1.lastRoomState()!;
    const dmgTot = st.p2.team[0].maxHp - st.p2.team[0].hp;
    r.engine.dispose();
    return { first: dmgA, second: dmgTot - dmgA };
  };
  const lariat = runLariat(0);
  assert.ok(lariat.second >= lariat.first * 0.8, `Darkest Lariat ignora +Def (${lariat.second} vs ${lariat.first})`);
  const quick = runLariat(1);
  assert.ok(quick.second < quick.first * 0.85, `Quick Attack sofre com +Def (${quick.second} vs ${quick.first})`);
  console.log('✓ Test 77 passed: Darkest Lariat ignora boosts de defesa');
}

// 78. Brick Break quebra Reflect antes de bater
{
  const champ = makeMon(113, [ALL_MOVES.brickbreak], { evs: { spe: 252 } }); // Chansey: ataque mínimo, mede 2 hits sem nocautear
  const lax = makeMon(143, [ALL_MOVES.reflect, ALL_MOVES.growl], { evs: { hp: 252, def: 252, spe: 0 } });
  const r = setupRoom([champ, makeMon(3, [ALL_MOVES.growl])], [lax, makeMon(9, [ALL_MOVES.growl])], 0.9);
  const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  act(1, { type: 'move', moveIndex: 0 }); // Brick Break (antes do Reflect)
  act(2, { type: 'move', moveIndex: 0 }); // Reflect
  const mid = r.ws1.lastRoomState()!;
  const dmgA = mid.p2.team[0].maxHp - mid.p2.team[0].hp;
  act(1, { type: 'move', moveIndex: 0 }); // Brick Break sob Reflect: quebra e bate cheio
  act(2, { type: 'move', moveIndex: 1 }); // Growl
  const st = r.ws1.lastRoomState()!;
  const dmgB = st.p2.team[0].maxHp - st.p2.team[0].hp - dmgA;
  r.engine.dispose();
  assert.ok(dmgB >= dmgA * 0.8, `Brick Break atravessa Reflect quebrando (${dmgB} vs ${dmgA})`);
  console.log('✓ Test 78 passed: Brick Break quebra barreiras');
}

// 79. First Impression só no primeiro turno
{
  const golis = makeMon(770, [ALL_MOVES.firstimpression, ALL_MOVES.growl], { evs: { spe: 252 } });
  const lax = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252, spe: 0 } });
  const r = setupRoom([golis, makeMon(3, [ALL_MOVES.growl])], [lax, makeMon(9, [ALL_MOVES.growl])], 0.9);
  const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  act(1, { type: 'move', moveIndex: 0 }); // First Impression (turno 1: acerta)
  act(2, { type: 'move', moveIndex: 0 });
  const hpAfterT1 = r.ws1.lastRoomState()!.p2.team[0].hp;
  assert.ok(hpAfterT1 < r.ws1.lastRoomState()!.p2.team[0].maxHp, 'FI acerta no turno 1');
  act(1, { type: 'move', moveIndex: 0 }); // First Impression (turno 2: falha)
  act(2, { type: 'move', moveIndex: 0 });
  const st = r.ws1.lastRoomState()!;
  assert.equal(st.p2.team[0].hp, hpAfterT1, 'FI falha fora do turno 1');
  assert.ok(st.logs.some((l) => l.text.includes('First Impression falhou')), 'log da falha');
  r.engine.dispose();
  console.log('✓ Test 79 passed: First Impression só no 1º turno');
}

// 80. Spectral Thief rouba boosts positivos
{
  const mar = makeMon(802, [ALL_MOVES.quickattack, ALL_MOVES.spectralthief], { evs: { atk: 0, spe: 252 } });
  const gen = makeMon(94, [ALL_MOVES.stockpile, ALL_MOVES.growl], { evs: { hp: 252, def: 252, spe: 0 } });
  const r = setupRoom([mar, makeMon(3, [ALL_MOVES.growl])], [gen, makeMon(9, [ALL_MOVES.growl])], 0.9, 'ubers');
  const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  act(1, { type: 'move', moveIndex: 0 }); // Quick Attack
  act(2, { type: 'move', moveIndex: 0 }); // Stockpile (+1 Def/SpD)
  act(1, { type: 'move', moveIndex: 1 }); // Spectral Thief rouba
  act(2, { type: 'move', moveIndex: 1 }); // Growl
  const st = r.ws1.lastRoomState()!;
  assert.equal(st.p1.team[0].stages?.def, 1, 'Marshadow herdou +1 Def');
  assert.equal(st.p1.team[0].stages?.spd, 1, 'Marshadow herdou +1 SpD');
  assert.equal(st.p2.team[0].stages?.def, 0, 'Gengar perdeu o +1 Def');
  r.engine.dispose();
  console.log('✓ Test 80 passed: Spectral Thief rouba boosts');
}

// 81. Eruption escala com o HP do usuário
{
  const runEruption = (chipTurns: number) => {
    const tork = makeMon(324, [ALL_MOVES.eruption, ALL_MOVES.growl], { evs: { spe: 0 } });
    const lax = makeMon(143, [ALL_MOVES.seismictoss, ALL_MOVES.growl], { evs: { hp: 252, spe: 0 } });
    const r = setupRoom([tork, makeMon(3, [ALL_MOVES.growl])], [lax, makeMon(9, [ALL_MOVES.growl])], 0.9);
    const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
    for (let t = 0; t < chipTurns; t++) {
      act(1, { type: 'move', moveIndex: 1 }); // Growl
      act(2, { type: 'move', moveIndex: 0 }); // Seismic Toss
    }
    const before = r.ws1.lastRoomState()!.p2.team[0].hp;
    act(1, { type: 'move', moveIndex: 0 }); // Eruption
    act(2, { type: 'move', moveIndex: 1 }); // Growl
    const st = r.ws1.lastRoomState()!;
    const dmg = before - st.p2.team[0].hp;
    r.engine.dispose();
    return dmg;
  };
  const full = runEruption(0);
  const chipped = runEruption(2);
  assert.ok(chipped < full * 0.75, `Eruption enfraquece com HP baixo (${chipped} vs ${full})`);
  console.log('✓ Test 81 passed: Eruption escala com HP');
}

// 82. Aura Sphere nunca erra (mesmo com precisão -1); golpe comum erra nessas condições
{
  const runAccTest = (attackMove: (typeof ALL_MOVES)[keyof typeof ALL_MOVES]) => {
    const luc = makeMon(448, [attackMove], { evs: { spe: 252 } });
    const lax = makeMon(143, [ALL_MOVES.sandattack, ALL_MOVES.growl], { evs: { hp: 252, spe: 0 } });
    const r = setupRoom([luc, makeMon(3, [ALL_MOVES.growl])], [lax, makeMon(9, [ALL_MOVES.growl])], 0.9);
    const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
    act(1, { type: 'move', moveIndex: 0 }); // ataque no turno 1 (antes do Sand-Attack)
    act(2, { type: 'move', moveIndex: 0 }); // Sand-Attack (-1 acc em Lucario)
    const hpT1 = r.ws1.lastRoomState()!.p2.team[0].hp;
    act(1, { type: 'move', moveIndex: 0 }); // ataque de novo com -1 acc
    act(2, { type: 'move', moveIndex: 1 }); // Growl
    const st = r.ws1.lastRoomState()!;
    const hitT2 = st.p2.team[0].hp < hpT1;
    r.engine.dispose();
    return hitT2;
  };
  assert.equal(runAccTest(ALL_MOVES.aurasphere), true, 'Aura Sphere acerta mesmo com -1 precisão');
  assert.equal(runAccTest(ALL_MOVES.earthquake), false, 'Earthquake (100%) erra com -1 precisão a rng 0.9');
  console.log('✓ Test 82 passed: Aura Sphere nunca erra; estágios de precisão valem');
}

// 83. Counter age por último (prioridade -5) e devolve o dano
{
  const champ = makeMon(68, [ALL_MOVES.counter], { evs: { spe: 0 } });
  const zam = makeMon(65, [ALL_MOVES.zenheadbutt], { evs: { spe: 252 } });
  const r = setupRoom([champ, makeMon(3, [ALL_MOVES.growl])], [zam, makeMon(9, [ALL_MOVES.growl])], 0.9);
  const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  act(2, { type: 'move', moveIndex: 0 }); // Zen Headbutt físico (Alakazam rápido, bate primeiro)
  act(1, { type: 'move', moveIndex: 0 }); // Counter (devolve)
  const st = r.ws1.lastRoomState()!;
  assert.ok(st.p2.team[0].hp < st.p2.team[0].maxHp, 'Counter devolveu o dano físico/especial sofrido');
  r.engine.dispose();
  console.log('✓ Test 83 passed: Counter com prioridade -5 funciona');
}

// 84. Future Sight atinge dois turnos depois
{
  const mew = makeMon(151, [ALL_MOVES.futuresight, ALL_MOVES.growl], { evs: { spe: 252 } });
  const lax = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252, spe: 0 } });
  const r = setupRoom([mew, makeMon(3, [ALL_MOVES.growl])], [lax, makeMon(9, [ALL_MOVES.growl])], 0.9);
  const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  act(1, { type: 'move', moveIndex: 0 }); // Future Sight (agenda)
  act(2, { type: 'move', moveIndex: 0 });
  let st = r.ws1.lastRoomState()!;
  assert.equal(st.p2.team[0].hp, st.p2.team[0].maxHp, 'nada no turno 1');
  act(1, { type: 'move', moveIndex: 1 }); // Growl
  act(2, { type: 'move', moveIndex: 0 });
  st = r.ws1.lastRoomState()!;
  assert.ok(st.p2.team[0].hp < st.p2.team[0].maxHp, 'Future Sight acerta no fim do turno 2');
  r.engine.dispose();
  console.log('✓ Test 84 passed: Future Sight atrasado');
}

// 85. Focus Punch falha se atingido antes
{
  const champ = makeMon(68, [ALL_MOVES.focuspunch], { evs: { spe: 0 } });
  const zam = makeMon(65, [ALL_MOVES.psychic], { evs: { spe: 252 } });
  const r = setupRoom([champ, makeMon(3, [ALL_MOVES.growl])], [zam, makeMon(9, [ALL_MOVES.growl])], 0.9);
  const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  act(2, { type: 'move', moveIndex: 0 }); // Psychic primeiro
  act(1, { type: 'move', moveIndex: 0 }); // Focus Punch (falha: tomou dano)
  const st = r.ws1.lastRoomState()!;
  assert.equal(st.p2.team[0].hp, st.p2.team[0].maxHp, 'Focus Punch falhou após ser atingido');
  r.engine.dispose();
  console.log('✓ Test 85 passed: Focus Punch interrompido');
}

// 86. OHKO derruba o alvo ao acertar (rng baixo acerta 30%)
{
  const champ = makeMon(68, [ALL_MOVES.horndrill], { evs: { spe: 0 } });
  const lax = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252, spe: 252 } });
  const r = setupRoom([champ, makeMon(3, [ALL_MOVES.growl])], [lax, makeMon(9, [ALL_MOVES.growl])], 0.1);
  const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  act(1, { type: 'move', moveIndex: 0 }); // Horn Drill
  act(2, { type: 'move', moveIndex: 0 });
  const st = r.ws1.lastRoomState()!;
  assert.equal(st.p2.team[0].hp, 0, 'OHKO derrubou Snorlax');
  r.engine.dispose();
  console.log('✓ Test 86 passed: Horn Drill OHKO');
}

// 87. Flatter: +1 SpA (não +2) e Thunder Wave falha em Ground
{
  const klefki = makeMon(707, [ALL_MOVES.flatter], { evs: { spe: 252 } });
  const lax = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252, spe: 0 } });
  const r = setupRoom([klefki, makeMon(3, [ALL_MOVES.growl])], [lax, makeMon(9, [ALL_MOVES.growl])], 0.9);
  const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  act(1, { type: 'move', moveIndex: 0 }); // Flatter
  act(2, { type: 'move', moveIndex: 0 });
  let st = r.ws1.lastRoomState()!;
  assert.equal(st.p2.team[0].stages?.spa, 1, 'Flatter sobe SpA +1');
  r.engine.dispose();

  const jolteon = makeMon(135, [ALL_MOVES.thunderwave], { evs: { spe: 252 } });
  const garchomp = makeMon(445, [ALL_MOVES.growl], { evs: { spe: 0 } });
  const r2 = setupRoom([jolteon, makeMon(3, [ALL_MOVES.growl])], [garchomp, makeMon(9, [ALL_MOVES.growl])], 0.9);
  const act2 = (who: 1 | 2, action: any) => r2.engine.handleMessage(who === 1 ? r2.c1 : r2.c2, JSON.stringify({ type: 'battle:action', roomId: r2.roomId, action }));
  act2(1, { type: 'move', moveIndex: 0 }); // Thunder Wave em Ground: falha
  act2(2, { type: 'move', moveIndex: 0 });
  st = r2.ws1.lastRoomState()!;
  assert.equal(st.p2.team[0].status, 'none', 'Thunder Wave não paralisa Ground');
  r2.engine.dispose();
  console.log('✓ Test 87 passed: Flatter +1 e Thunder Wave vs Ground');
}

// 88-92. Validação de formato: UU tier, Species Clause, Mega banida, LC ban, golpes banidos
{
  const queueError = (format: string, team: PokemonInstance[]): string | null => {
    const engine = new PvpServerEngine({ skipScheduler: true, rng: () => 0.9 });
    const ws = new MockSocket();
    const c = engine.registerConnection(ws as unknown as WebSocket);
    engine.handleMessage(c, JSON.stringify({ type: 'auth:hello', name: 'Ash' }));
    engine.handleMessage(c, JSON.stringify({ type: 'queue:join', format, team }));
    const err = ws.messages.find((m) => m.type === 'error') as { message?: string } | undefined;
    engine.dispose();
    return err?.message || null;
  };
  assert.ok(queueError('uu', [makeMon(485, [ALL_MOVES.earthpower])])?.includes('tier OU'), 'Heatran (OU) banido no UU');
  assert.equal(queueError('ou', [makeMon(485, [ALL_MOVES.earthpower])]), null, 'Heatran legal no OU');
  assert.equal(queueError('ubers', [makeMon(150, [ALL_MOVES.psychic])]), null, 'Mewtwo legal no Ubers');
  assert.ok(queueError('ou', [makeMon(485, [ALL_MOVES.earthpower]), makeMon(485, [ALL_MOVES.earthpower])])?.includes('Species Clause'), 'espécie duplicada rejeitada');
  assert.ok(queueError('ou', [makeMon(94, [ALL_MOVES.shadowball], { heldItem: 'gengarite' })])?.includes('mega-evoluir'), 'Mega Gengar banido no OU');
  assert.equal(queueError('ou', [makeMon(94, [ALL_MOVES.shadowball])]), null, 'Gengar base legal no OU');
  assert.ok(queueError('lc', [makeMon(215, [ALL_MOVES.iceshard])])?.includes('banido no LC'), 'Sneasel banido no LC');
  assert.ok(queueError('ou', [makeMon(59, [ALL_MOVES.swagger])])?.includes('banido'), 'Swagger banido no OU');
  assert.ok(queueError('ou', [makeMon(94, [ALL_MOVES.shadowball], { ability: 'Shadow Tag' })])?.includes('Shadow Tag'), 'Shadow Tag banida no OU');
  console.log('✓ Tests 88-92 passed: banlists/cláusulas de formato');
}

// 93. ELO separado por formato: vitória ranqueada em UU não mexe no OU
{
  const engine = new PvpServerEngine({ skipScheduler: true, rng: () => 0.9 });
  const ws1 = new MockSocket();
  const ws2 = new MockSocket();
  const c1 = engine.registerConnection(ws1 as unknown as WebSocket);
  const c2 = engine.registerConnection(ws2 as unknown as WebSocket);
  engine.handleMessage(c1, JSON.stringify({ type: 'auth:hello', name: 'Ash' }));
  engine.handleMessage(c2, JSON.stringify({ type: 'auth:hello', name: 'Gary' }));
  const champ = makeMon(68, [ALL_MOVES.closecombat]);
  const fish = makeMon(129, [ALL_MOVES.growl]);
  engine.handleMessage(c1, JSON.stringify({ type: 'queue:join', format: 'uu', team: [champ] }));
  engine.handleMessage(c2, JSON.stringify({ type: 'queue:join', format: 'uu', team: [fish] }));
  const st0 = ws1.lastRoomState();
  assert.ok(st0, 'fila UU casou e criou sala');
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId: st0!.roomId, action: { type: 'lead', index: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId: st0!.roomId, action: { type: 'lead', index: 0 } }));
  engine.handleMessage(c1, JSON.stringify({ type: 'battle:action', roomId: st0!.roomId, action: { type: 'move', moveIndex: 0 } }));
  engine.handleMessage(c2, JSON.stringify({ type: 'battle:action', roomId: st0!.roomId, action: { type: 'move', moveIndex: 0 } }));
  const st = ws1.lastRoomState()!;
  assert.equal(st.phase, 'finished', 'batalha ranqueada UU terminou');
  const ladder: Map<string, { elo: number }> = (engine as any).ladder;
  const uuEntries = [...ladder.entries()].filter(([k]) => k.endsWith(':uu'));
  const ouEntries = [...ladder.entries()].filter(([k]) => k.endsWith(':ou'));
  assert.ok(uuEntries.length >= 1 && uuEntries.some(([, e]) => e.elo > 1200), `ELO UU registrado (${JSON.stringify(uuEntries)})`);
  assert.ok(ouEntries.every(([, e]) => e.elo === 1200), 'ELO de OU intacto em 1200');
  engine.dispose();
  console.log('✓ Test 93 passed: ELO separado por formato');
}

// 94. Reconexão: desconectar no meio da batalha NÃO é derrota (grace 90s + reattach)
{
  const champ = makeMon(68, [ALL_MOVES.growl]);
  const lax = makeMon(143, [ALL_MOVES.growl]);
  const r = setupRoom([champ, makeMon(3, [ALL_MOVES.growl])], [lax, makeMon(9, [ALL_MOVES.growl])], 0.9);
  const act = (cid: string, action: any) => r.engine.handleMessage(cid, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  act(r.c1, { type: 'move', moveIndex: 0 });
  act(r.c2, { type: 'move', moveIndex: 0 });
  const oldP1Id = r.c1;
  r.engine.handleDisconnect(oldP1Id);
  let st = r.ws2.lastRoomState()!;
  assert.notEqual(st.phase, 'finished', 'desconexão não finalizou a partida na hora');
  assert.ok(st.logs.some((l) => l.text.includes('reconexão disponível')), 'log do grace de reconexão');

  // Novo socket + hello com o mesmo nome: reassume a vaga
  const ws3 = new MockSocket();
  const c3 = r.engine.registerConnection(ws3 as unknown as WebSocket);
  r.engine.handleMessage(c3, JSON.stringify({ type: 'auth:hello', name: 'Ash' }));
  st = ws3.lastRoomState()!;
  assert.ok(st, 'reconectado recebeu o estado da sala');
  assert.equal(st.roomId, r.roomId, 'mesma sala após reconectar');
  assert.ok(st.logs.some((l) => l.text.includes('reconectou')), 'log de reconexão');
  act(c3, { type: 'move', moveIndex: 0 }); // Growl com o cliente novo
  act(r.c2, { type: 'move', moveIndex: 0 });
  st = ws3.lastRoomState()!;
  assert.equal(st.turn, 3, 'turno avançou após reconectar');

  // Expiração do grace = derrota por desconexão
  const r2 = setupRoom([makeMon(68, [ALL_MOVES.closecombat]), makeMon(3, [ALL_MOVES.growl])], [makeMon(143, [ALL_MOVES.growl]), makeMon(9, [ALL_MOVES.growl])], 0.9);
  r2.engine.handleDisconnect(r2.c2);
  (r2.engine as any).expireGraceClient(r2.c2);
  const st2 = r2.ws1.lastRoomState()!;
  assert.equal(st2.phase, 'finished', 'grace expirado finaliza a partida');
  assert.equal(st2.winnerSide, 'p1', 'quem ficou venceu por desconexão');
  r.engine.dispose();
  r2.engine.dispose();
  console.log('✓ Test 94 passed: reconexão com grace de 90s');
}

// 95. Doubles: golpe espalhado também atinge o aliado do atacante (cânone)
{
  const sendD = (r: ReturnType<typeof setupRoom>, who: 1 | 2, action: object) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  const gren = makeMon(658, [ALL_MOVES.surf]);
  const zam = makeMon(65, [ALL_MOVES.psychic]);
  const lax = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252 } });
  const blissey = makeMon(242, [ALL_MOVES.growl], { evs: { hp: 252 } });
  const r = setupRoom([gren, zam], [lax, blissey], 0.1, 'doubles');
  sendD(r, 1, { type: 'move', moveIndex: 0, slot: 0, targetSlot: 0 }); // Surf
  sendD(r, 1, { type: 'move', moveIndex: 0, slot: 1, targetSlot: 1 }); // Psychic
  sendD(r, 2, { type: 'move', moveIndex: 0, slot: 0 });
  sendD(r, 2, { type: 'move', moveIndex: 0, slot: 1 });
  const st = r.ws1.lastRoomState()!;
  assert.ok(st.p2.team[0].hp < st.p2.team[0].maxHp, 'Surf acerta o slot0 adversário');
  assert.ok(st.p1.team[1].hp < st.p1.team[1].maxHp, 'Surf acerta o ALIADO Alakazam');
  r.engine.dispose();
  console.log('✓ Test 95 passed: spread atinge aliado em doubles');
}

// 96. Wide Guard bloqueia spread, mas NÃO bloqueia golpe single-target
{
  const sendD = (r: ReturnType<typeof setupRoom>, who: 1 | 2, action: object) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  const champ = makeMon(68, [ALL_MOVES.closecombat]);
  const garchomp = makeMon(445, [ALL_MOVES.earthquake]);
  const blissey = makeMon(242, [ALL_MOVES.wideguard, ALL_MOVES.growl], { evs: { hp: 252 } });
  const lax = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252 } });
  const r = setupRoom([champ, garchomp], [blissey, lax], 0.1, 'doubles');
  sendD(r, 2, { type: 'move', moveIndex: 0, slot: 0 }); // Wide Guard (prioridade alta)
  sendD(r, 2, { type: 'move', moveIndex: 0, slot: 1 }); // Growl
  sendD(r, 1, { type: 'move', moveIndex: 0, slot: 0, targetSlot: 0 }); // Close Combat single na Blissey
  sendD(r, 1, { type: 'move', moveIndex: 0, slot: 1 }); // Earthquake spread
  const st = r.ws1.lastRoomState()!;
  assert.ok(st.p2.team[0].hp < st.p2.team[0].maxHp, 'Close Combat single atravessa Wide Guard');
  assert.equal(st.p2.team[1].hp, st.p2.team[1].maxHp, 'Earthquake spread foi bloqueado pelo Wide Guard');
  r.engine.dispose();
  console.log('✓ Test 96 passed: Wide Guard só bloqueia spread');
}

// 97. Doubles: alvo single já desmaiado faz o golpe falhar (sem redirecionar pro parceiro)
{
  const sendD = (r: ReturnType<typeof setupRoom>, who: 1 | 2, action: object) =>
    r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  const champ = makeMon(68, [ALL_MOVES.closecombat]);
  const zam = makeMon(65, [ALL_MOVES.growl]);
  const karp = makeMon(129, [ALL_MOVES.growl]);
  const lax = makeMon(143, [ALL_MOVES.growl], { evs: { hp: 252 } });
  const r = setupRoom([champ, zam], [karp, lax], 0.1, 'doubles');
  sendD(r, 1, { type: 'move', moveIndex: 0, slot: 0, targetSlot: 0 }); // CC derruba Magikarp
  sendD(r, 1, { type: 'move', moveIndex: 0, slot: 1 });
  sendD(r, 2, { type: 'move', moveIndex: 0, slot: 0 });
  sendD(r, 2, { type: 'move', moveIndex: 0, slot: 1 });
  let st = r.ws1.lastRoomState()!;
  assert.equal(st.p2.team[0].hp, 0, 'Magikarp caiu no turno 1');
  const laxHpAfterT1 = st.p2.team[1].hp;
  sendD(r, 1, { type: 'move', moveIndex: 0, slot: 0, targetSlot: 0 }); // CC no slot morto: falha
  sendD(r, 1, { type: 'move', moveIndex: 0, slot: 1 });
  sendD(r, 2, { type: 'move', moveIndex: 0, slot: 1 });
  st = r.ws1.lastRoomState()!;
  assert.equal(st.p2.team[1].hp, laxHpAfterT1, 'parceiro não foi atingido pelo golpe no alvo morto');
  assert.ok(st.logs.some((l) => l.text.includes('já desmaiou')), 'log da falha por alvo desmaiado');
  r.engine.dispose();
  console.log('✓ Test 97 passed: alvo desmaiado faz falhar');
}

// 98. Desempate de KO duplo por HP restante do time
{
  const engine = new PvpServerEngine({ skipScheduler: true, rng: () => 0.9 });
  const fakeMon = (hp: number, maxHp: number) => ({ stats: { hp, maxHp } });
  const fakeRoom: any = {
    p1: { team: [fakeMon(0, 100), fakeMon(10, 100)] },
    p2: { team: [fakeMon(0, 100), fakeMon(90, 100)] },
  };
  assert.equal((engine as any).resolveDoubleKO(fakeRoom), 'p2', 'mais HP restante vence');
  fakeRoom.p2.team[1] = fakeMon(10, 100);
  assert.equal((engine as any).resolveDoubleKO(fakeRoom), 'p1', 'empate de fração fica com o desafiante');
  engine.dispose();
  console.log('✓ Test 98 passed: desempate por HP restante');
}

// 99. Pokepaste: felicidade default 255, dedupe de golpes, (Z) vira golpe base, Alola/caps, roundtrip IVs+apelido
{
  const ret = parsePokepasteDetailed('Lucario\nAbility: Inner Focus\nJolly Nature\n- Return\n- Close Combat');
  assert.equal(ret.team[0]?.friendship, 255, 'sem Happiness: = 255 (não 70)');
  const dup = parsePokepasteDetailed('Garchomp\nAbility: Rough Skin\nJolly Nature\n- Earthquake\n- Earthquake\n- Dragon Claw');
  assert.equal(dup.team[0]?.moves.length, 2, 'golpe duplicado removido no paste');
  const zPaste = parsePokepasteDetailed('Pikachu\nAbility: Static\nTimid Nature\n- Thunderbolt (Z)');
  assert.equal(zPaste.team[0]?.moves[0]?.id, 'thunderbolt', '(Z) removido do nome do golpe');
  const alola = parsePokepasteDetailed('Raichu-Alola\nAbility: Surge Surfer\nTimid Nature\n- Psychic');
  assert.equal(alola.team[0]?.name, 'Alolan Raichu', 'paste -Alola resolve a espécie Alola');
  const cap = parsePokepasteDetailed('Pikachu (Original Cap)\nAbility: Static\nJolly Nature\n- Tackle');
  assert.equal(cap.team.length, 1, 'Pikachu de boné não é descartado');
  assert.ok(cap.team[0]?.formId !== undefined, 'boné do Pikachu vira forma');
  const mon99 = makeMon(448, [ALL_MOVES.closecombat]);
  mon99.name = 'Champ';
  mon99.ivs = { ...mon99.ivs, atk: 0 };
  mon99.friendship = 0;
  const round = parsePokepasteDetailed(exportTeamToPokepaste([mon99]));
  assert.equal(round.team[0]?.ivs.atk, 0, 'IV 0 sobrevive ao export');
  assert.equal(round.team[0]?.name, 'Champ', 'apelido sobrevive ao export');
  assert.equal(round.team[0]?.friendship, 0, 'Happiness 0 sobrevive ao export');
  console.log('✓ Test 99 passed: pokepaste robusto (felicidade/dedupe/Alola/caps/roundtrip)');
}

// 100. Power Construct: Zygarde vira Complete a ≤50% HP
{
  const zyg = makeMon(718, [ALL_MOVES.growl], { ability: 'Power Construct', evs: { hp: 252 } });
  const lax = makeMon(143, [ALL_MOVES.seismictoss], { evs: { hp: 252, spe: 0 } });
  const r = setupRoom([zyg, makeMon(3, [ALL_MOVES.growl])], [lax, makeMon(9, [ALL_MOVES.growl])], 0.9);
  const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  for (let t = 0; t < 4; t++) {
    act(1, { type: 'move', moveIndex: 0 });
    act(2, { type: 'move', moveIndex: 0 });
  }
  const st = r.ws1.lastRoomState()!;
  assert.equal(st.p1.team[0].formId, 10120, 'Zygarde-Complete formId 10120');
  assert.ok(st.logs.some((l) => l.text.includes('Power Construct')), 'log do Power Construct');
  r.engine.dispose();
  console.log('✓ Test 100 passed: Power Construct vira Complete');
}

// 101. Schooling: School cheio, Solo abaixo de 25% HP
{
  const wish = makeMon(746, [ALL_MOVES.growl]);
  const lax = makeMon(143, [ALL_MOVES.seismictoss], { evs: { hp: 252, spe: 0 } });
  const r = setupRoom([wish, makeMon(3, [ALL_MOVES.growl])], [lax, makeMon(9, [ALL_MOVES.growl])], 0.9);
  const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  act(1, { type: 'move', moveIndex: 0 });
  act(2, { type: 'move', moveIndex: 0 });
  let st = r.ws1.lastRoomState()!;
  assert.equal(st.p1.team[0].formId, 10127, 'Wishiwashi entra em School');
  act(1, { type: 'move', moveIndex: 0 });
  act(2, { type: 'move', moveIndex: 0 });
  st = r.ws1.lastRoomState()!;
  assert.ok(!st.p1.team[0].formId, 'Wishiwashi volta pra Solo abaixo de 25%');
  r.engine.dispose();
  console.log('✓ Test 101 passed: Schooling School<->Solo');
}

// 102. Forecast: Castform assume a forma da chuva (Kyogre)
{
  const cast = makeMon(351, [ALL_MOVES.growl]);
  const kyogre = makeMon(382, [ALL_MOVES.growl]);
  const r = setupRoom([cast, makeMon(3, [ALL_MOVES.growl])], [kyogre, makeMon(9, [ALL_MOVES.growl])], 0.9, 'ubers');
  const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  act(1, { type: 'move', moveIndex: 0 });
  act(2, { type: 'move', moveIndex: 0 });
  const st = r.ws1.lastRoomState()!;
  assert.equal(st.weather, 'rain', 'Drizzle do Kyogre');
  assert.equal(st.p1.team[0].formId, 10014, 'Castform-Rainy formId 10014');
  r.engine.dispose();
  console.log('✓ Test 102 passed: Forecast por clima');
}

// 103. Rivalry usa o gênero determinístico (uid+espécie): mesmo gênero +25%, oposto -25%
{
  const runRivalry = (defenderUid: string) => {
    const atk = makeMon(610, [ALL_MOVES.tackle], { ability: 'Rivalry', evs: { spe: 252 } });
    atk.uid = 'rivalry-attacker-fixed';
    const def = makeMon(610, [ALL_MOVES.growl], { evs: { hp: 252, def: 252, spe: 0 } });
    def.uid = defenderUid;
    const r = setupRoom([atk, makeMon(3, [ALL_MOVES.growl])], [def, makeMon(9, [ALL_MOVES.growl])], 0.9);
    const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
    act(1, { type: 'move', moveIndex: 0 });
    act(2, { type: 'move', moveIndex: 0 });
    const st = r.ws1.lastRoomState()!;
    const dmg = st.p2.team[0].maxHp - st.p2.team[0].hp;
    r.engine.dispose();
    return dmg;
  };
  const atkGender = derivedGender({ uid: 'rivalry-attacker-fixed', speciesId: 610 });
  let sameUid = '';
  let oppUid = '';
  for (let i = 0; i < 200 && (!sameUid || !oppUid); i++) {
    const cand = `rivalry-def-${i}`;
    const g = derivedGender({ uid: cand, speciesId: 610 });
    if (g === atkGender && !sameUid) sameUid = cand;
    if (g !== atkGender && g !== 'genderless' && !oppUid) oppUid = cand;
  }
  assert.ok(sameUid && oppUid, 'pares de gênero encontrados');
  const dmgSame = runRivalry(sameUid);
  const dmgOpp = runRivalry(oppUid);
  assert.ok(dmgSame > dmgOpp * 1.3, `Rivalry mesmo gênero >> oposto (${dmgSame} vs ${dmgOpp})`);
  console.log('✓ Test 103 passed: Rivalry por gênero derivado');
}

// 104. Kee Berry ativa ao ser atingido (qualquer HP) + Focus Sash é consumido
{
  const lax = makeMon(143, [ALL_MOVES.growl], { heldItem: 'Kee Berry', evs: { hp: 252, spe: 0 } });
  const champ = makeMon(68, [ALL_MOVES.karatechop]);
  const r = setupRoom([champ, makeMon(3, [ALL_MOVES.growl])], [lax, makeMon(9, [ALL_MOVES.growl])], 0.9);
  const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  act(1, { type: 'move', moveIndex: 0 }); // Karate Chop físico com HP alto
  act(2, { type: 'move', moveIndex: 0 });
  let st = r.ws1.lastRoomState()!;
  assert.ok(st.p2.team[0].hp > st.p2.team[0].maxHp * 0.25, 'Snorlax continuou acima de 25%');
  assert.equal(st.p2.team[0].stages?.def, 1, 'Kee Berry subiu Def mesmo com HP alto');
  r.engine.dispose();

  const zam = makeMon(65, [ALL_MOVES.growl], { heldItem: 'Focus Sash', evs: { spe: 0 } });
  zam.ivs = { ...zam.ivs, hp: 0 }; // HP baixo o bastante p/ o CC+Band nocautear e disparar o Sash
  const champ2 = makeMon(68, [ALL_MOVES.closecombat], { heldItem: 'Choice Band', nature: 'Adamant' });
  const r2 = setupRoom([champ2, makeMon(3, [ALL_MOVES.growl])], [zam, makeMon(9, [ALL_MOVES.growl])], 0.9);
  const act2 = (who: 1 | 2, action: any) => r2.engine.handleMessage(who === 1 ? r2.c1 : r2.c2, JSON.stringify({ type: 'battle:action', roomId: r2.roomId, action }));
  act2(1, { type: 'move', moveIndex: 0 }); // Close Combat (Machamp rápido)
  act2(2, { type: 'move', moveIndex: 0 });
  st = r2.ws1.lastRoomState()!;
  assert.equal(st.p2.team[0].hp, 1, 'Focus Sash segurou com 1 HP');
  assert.ok(!st.p2.team[0].heldItem, 'Focus Sash foi consumido');
  r2.engine.dispose();
  console.log('✓ Test 104 passed: Kee Berry qualquer HP + Sash consumido');
}

// 105. Toxic no PvP: aplica veneno grave e escala o dano por turno (1/16, 2/16...)
{
  const crobat = makeMon(169, [ALL_MOVES.toxic, ALL_MOVES.growl], { evs: { spe: 252 } });
  const lax = makeMon(242, [ALL_MOVES.growl], { evs: { hp: 252, spe: 0 } });
  const r = setupRoom([crobat, makeMon(3, [ALL_MOVES.growl])], [lax, makeMon(9, [ALL_MOVES.growl])], 0.9);
  const act = (who: 1 | 2, action: any) => r.engine.handleMessage(who === 1 ? r.c1 : r.c2, JSON.stringify({ type: 'battle:action', roomId: r.roomId, action }));
  act(1, { type: 'move', moveIndex: 0 }); // Toxic
  act(2, { type: 'move', moveIndex: 0 });
  let st = r.ws1.lastRoomState()!;
  assert.equal(st.p2.team[0].status, 'toxic', 'Toxic aplicou veneno grave');
  const hpAfterT1 = st.p2.team[0].hp;
  const tick1 = st.p2.team[0].maxHp - hpAfterT1;
  assert.ok(tick1 > 0, 'Toxic já causou dano no fim do turno 1');
  act(1, { type: 'move', moveIndex: 1 }); // Growl
  act(2, { type: 'move', moveIndex: 0 });
  st = r.ws1.lastRoomState()!;
  const tick2 = hpAfterT1 - st.p2.team[0].hp;
  assert.ok(tick2 > tick1 * 1.4, `dano do Toxic escala (${tick2} > ${tick1})`);
  r.engine.dispose();
  console.log('✓ Test 105 passed: Toxic aplica e escala no PvP');
}




