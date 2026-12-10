import assert from 'node:assert/strict';
import test from 'node:test';
import {
  areAtSamePokecenter,
  cleanTradeOffer,
  getTradeCompletionClaim,
  isPresenceFresh,
  PRESENCE_TTL_MS,
} from './multiplayer.ts';

test('presence expires after its heartbeat lease', () => {
  assert.equal(isPresenceFresh({ lastSeen: 80_001 }, 100_000), true);
  assert.equal(isPresenceFresh({ lastSeen: 100_000 - PRESENCE_TTL_MS }, 100_000), false);
  assert.equal(isPresenceFresh({ lastSeen: Number.NaN }, 100_000), false);
});

test('trade completion requires fresh presences in the same PokéCenter instance', () => {
  const first = { zoneId: 'int:kanto_pallet:pal_center', lastSeen: 99_000 };
  assert.equal(areAtSamePokecenter(first, { ...first }, 100_000), true);
  assert.equal(
    areAtSamePokecenter(first, { zoneId: 'int:kanto_vermilion:ver_center', lastSeen: 99_000 }, 100_000),
    false
  );
  assert.equal(areAtSamePokecenter(first, { ...first, zoneId: 'kanto_pallet' }, 100_000), false);
  assert.equal(
    areAtSamePokecenter(first, { ...first, lastSeen: 100_000 - PRESENCE_TTL_MS - 1 }, 100_000),
    false
  );
});

test('Pokémon offers remain Firestore objects and omit undefined nested values', () => {
  const offer = {
    uid: 'pokemon-1',
    name: 'Pikachu',
    speciesId: 25,
    level: 10,
    customData: { visible: true, transient: undefined },
  } as unknown as Parameters<typeof cleanTradeOffer>[0];
  const clean = cleanTradeOffer(offer);
  assert.equal(typeof clean, 'object');
  assert.deepEqual((clean as unknown as { customData: object }).customData, { visible: true });
});

test('trade completion claims are unique per participant and finish after both claims', () => {
  const trade = {
    fromUid: 'from',
    toUid: 'to',
    status: 'confirmed',
    fromAccept: true,
    toAccept: true,
    fromApplied: false,
    toApplied: false,
  };
  assert.deepEqual(getTradeCompletionClaim(trade, 'from'), {
    appliedField: 'fromApplied',
    status: 'confirmed',
  });
  assert.equal(getTradeCompletionClaim({ ...trade, fromApplied: true }, 'from'), null);
  assert.deepEqual(getTradeCompletionClaim({ ...trade, fromApplied: true }, 'to'), {
    appliedField: 'toApplied',
    status: 'done',
  });
  assert.equal(getTradeCompletionClaim(trade, 'other'), null);
});
