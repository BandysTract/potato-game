import test from 'node:test';
import assert from 'node:assert/strict';
import { CREATURES, HOUSE_OBSTACLES, HOUSE_TARGETS, POTATOES, TRAILS } from '../src/data.js';
import { createGame, createJohnGame, getGoal, getNearby, PLAYER_RADIUS, setLanguage, startGame, step } from '../src/game.js';
import { createSequenceGame } from '../src/sequences.js';
import { destinations, guidedGoal, selectLandmark, stopWalking, walkingInput, walkTo } from '../src/navigation.js';

const start = () => startGame(createGame('en', () => 0));
function followTap(game, target, onMove = () => {}) {
  walkTo(game, target);
  for (let i = 0; i < 400; i++) {
    step(game, walkingInput(game, 0, 0, false), .05);
    if (!game.player.moving) break;
    onMove(game.player);
  }
  assert.equal(game.player.moving, false, 'The walk must stop on its own.');
  assert.equal(getNearby(game)?.id, target.id, 'The next action must address the chosen object.');
}

test('a tap stops within reach, with the player still in charge of the action', () => {
  // Rejects tapping to collect or open a question automatically.
  const game = start();
  followTap(game, POTATOES[0]);
  assert.equal(game.actionAnimation, null);
  step(game, { interact: true }, .05);
  assert.equal(game.actionAnimation?.targetId, POTATOES[0].id);
  step(game, {}, 2);
  assert.deepEqual(game.potatoes, [POTATOES[0].id]);
  followTap(game, CREATURES[0]);
  assert.equal(game.conversation, null);
});

test('the walk from Aldo to the table turns before colliding with the cot', () => {
  // Rejects aiming straight through furniture and relying on the collision slide.
  const game = createSequenceGame('aldo', 'en');
  const cot = HOUSE_OBSTACLES.find(item => item.id === 'cot');
  const table = HOUSE_TARGETS.find(item => item.id === 'serve');
  let clearance = Infinity;
  followTap(game, table, p => { clearance = Math.min(clearance, Math.hypot(p.x - cot.x, p.z - cot.z) - cot.radius - PLAYER_RADIUS); });
  assert.ok(clearance > .001 && clearance < 1, `Closest clearance was ${clearance}`);
});

test('manual input and clearing controls both cancel a tap, including after release', () => {
  // Rejects a suspended walk resuming when the player releases the keys or closes a guide.
  for (const [x, y, interact] of [[1, 0, false], [0, -1, false], [0, 0, true], [0, 0, false]]) {
    const game = start();
    walkTo(game, POTATOES[0]);
    step(game, walkingInput(game, 0, 0, false), .05);
    assert.ok(game.player.moving);
    if (!x && !y && !interact) stopWalking(game);
    assert.deepEqual(walkingInput(game, x, y, interact), { x, y });
    assert.deepEqual(walkingInput(game, 0, 0, false), { x: 0, y: 0 });
  }
});

test('a chosen landmark survives another tap, language change, and detour until arrival or replacement', () => {
  // Rejects falling back to the nearest potato at an intermediate stop.
  const game = start();
  assert.equal(selectLandmark(game, 'brook'), true);
  followTap(game, POTATOES[0]);
  assert.equal(guidedGoal(game).label, 'Silver brook');
  setLanguage(game, 'cs');
  assert.equal(guidedGoal(game).label, 'Stříbrný potok');
  assert.equal(selectLandmark(game, 'unknown'), false);
  assert.equal(guidedGoal(game).id, 'brook');
  assert.equal(selectLandmark(game, 'grove'), true);
  assert.equal(guidedGoal(game).label, 'Březový háj');
  assert.equal(selectLandmark(game, 'nearest'), true);
  assert.deepEqual(guidedGoal(game), getGoal(game));
  assert.equal(selectLandmark(createJohnGame(), 'grove'), false);
  assert.equal(selectLandmark(createSequenceGame('john'), 'grove'), false);
});

test('both fork arms lead to their signs, and every marked walk ends in reach', () => {
  // Rejects a straight line through the woods, directions that loop after the fork,
  // and a pin that stays active after arrival at a colocated garden or fairy.
  for (const target of destinations) {
    const game = start();
    assert.ok(selectLandmark(game, target.id));
    const initial = guidedGoal(game);
    assert.equal(initial.type, 'landmark');
    if (['grove', 'brook'].includes(target.id)) {
      const [x, z] = TRAILS[0].at(target.id === 'grove' ? 2 : -2);
      assert.ok(initial.route.some(p => p.x === x && p.z === z), `Wrong fork for ${target.name}`);
    }
    for (let i = 0; i < 500; i++) {
      const goal = guidedGoal(game);
      if (goal.type !== 'landmark') break;
      const dx = goal.route[0].x - game.player.x, dz = goal.route[0].z - game.player.z;
      step(game, { x: dx - dz, y: dx + dz }, .05);
    }
    const nearby = getNearby(game);
    assert.deepEqual([nearby?.x, nearby?.z], [target.x, target.z], target.name);
    assert.deepEqual(guidedGoal(game), getGoal(game), target.name);
  }
});
