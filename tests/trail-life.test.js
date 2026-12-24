import test from 'node:test';
import assert from 'node:assert/strict';
import { BOUNDS, CREATURES, OBSTACLES, POTATOES, TRAILS } from '../src/data.js';
import { createGame, startGame, step } from '../src/game.js';
import { createTrailLifeMotion } from '../src/trail-life.js';

const dt = .05;

function walk(random = 0, trunks = []) {
  const game = startGame(createGame('en'));
  const motion = createTrailLifeMotion({ random: () => random, trunks });
  function tick(input, options) {
    step(game, input, dt);
    const state = motion.update({ game, dt, enabled: true, ...options });
    return state && { ...state };
  }
  function visit(x, z, observe = () => {}) {
    for (let i = 0; i < 170; i++) {
      const dx = x - game.player.x, dz = z - game.player.z;
      const distance = Math.hypot(dx, dz);
      if (distance < .11) return;
      const factor = Math.min(1 / distance, 1 / (5 * dt)) * Math.SQRT1_2;
      const state = tick({ x: (dx - dz) * factor, y: (dx + dz) * factor });
      if (state) observe(state);
    }
    assert.fail(`Couldn't walk to ${x}, ${z}.`);
  }
  return { game, motion, tick, visit };
}

test('the kit follows Hana after gathering, sniffs in place, and holds its pose during pause', () => {
  const { game, motion, tick, visit } = walk();
  const first = POTATOES[0];
  const before = [];
  visit(9, 8, state => { if (state.kind === 'fox') before.push(state); });
  visit(first.x, first.z, state => { if (state.kind === 'fox') before.push(state); });
  assert.equal(before.length, 0, 'No kit follows Hana before she has a potato.');
  tick({ interact: true });
  for (let i = 0; i < 24; i++) tick({});
  assert.deepEqual(game.potatoes, [first.id]);

  const seen = [];
  visit(7, 9, state => { if (state.kind === 'fox') seen.push({ ...state, playerX: game.player.x }); });
  const a = seen[0], b = seen.at(-1);
  assert.ok(seen.length >= 12, 'A fox follows for multiple walking frames.');
  assert.ok(b.x > a.x + 1 && b.phase > a.phase, 'The kit trots with the player.');
  assert.ok(b.x < b.playerX - 1, 'The kit stays behind the player.');
  const sniff = Array.from({ length: 10 }, () => tick({})).at(-1);
  assert.equal(sniff.x, b.x, 'The kit stops moving when Hana does.');
  assert.ok(sniff.sniff > .85, 'A stopped kit lowers its head.');
  const frozen = motion.update({ game, dt, enabled: true, frozen: true });
  assert.deepEqual(frozen, sniff);
  assert.equal(motion.update({ game, dt, enabled: false }), null);
});

function ring(random, trunks = []) {
  const { visit, tick } = walk(random, trunks);
  const seen = [];
  const record = state => { if (state?.kind === 'fawn') seen.push(state); };
  for (const [x, z] of TRAILS[0].slice(1)) visit(x, z, record);
  for (let i = 0; i < 50; i++) record(tick({}));
  return seen;
}

test('the fawn bounds along clear crossings that vary between walks', () => {
  const first = ring(0), second = ring(.82);
  for (const seen of [first, second]) {
    assert.ok(seen.length > 22, 'The walk reaches and sees a crossing.');
    assert.ok(seen.some(state => state.lift > .22), 'The fawn rises off the ground in a bound.');
    const { route } = seen[0];
    const side = state => (state.x - route.x) * route.vx + (state.z - route.z) * route.vz;
    assert.ok(side(seen[0]) < 0 && seen.some(state => state.route === route && side(state) > 0),
      'The same fawn reaches both sides of the trail.');
    assert.ok(seen.every(state => state.x > BOUNDS.minX && state.x < BOUNDS.maxX
      && state.z > BOUNDS.minZ && state.z < BOUNDS.maxZ));
    for (const state of seen) {
      assert.ok(OBSTACLES.every(o => Math.hypot(state.x - o.x, state.z - o.z) > o.radius));
      assert.ok(CREATURES.every(o => Math.hypot(state.x - o.x, state.z - o.z) > 5));
    }
  }
  assert.notDeepEqual(first[0].route, second[0].route);
  // The endpoint of this crossing brushes a possible tree site off the marked trail.
  const trunk = { x: -7.32, z: -23.88, width: 5 };
  const reachesTrunk = state => Math.hypot(state.x - trunk.x, state.z - trunk.z) < 1.17;
  assert.ok(ring(.31).some(reachesTrunk), 'The unblocked crossing reaches the tree site.');
  const blocked = ring(.31, [trunk]);
  assert.ok(blocked.length > 22, 'The same walk still reaches a clear crossing.');
  assert.ok(!blocked.some(reachesTrunk),
    'A rendered tree trunk cancels a crossing through its position.');
});
