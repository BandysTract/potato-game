import test from 'node:test';
import assert from 'node:assert/strict';
import { BOUNDS, OBSTACLES } from '../src/data.js';
import { createGame, createJohnGame, getGoal, getNearby, setLanguage, setMessage, step } from '../src/game.js';
import { COURSE, LESSONS, MAX_BIKE_SPEED, STOP_DWELL, STOP_SPEED, freezeDirtbike, getDirtbikeView, retryDirtbikeLesson, startDirtbikeLesson } from '../src/dirtbike.js';
import { JOHN_SEQUENCES, SEQUENCES, createSequenceGame } from '../src/sequences.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const brake = { interact: true };
const tick = (game, input = {}, seconds = .02) => step(game, input, seconds);
function frames(game, count, input = {}, seconds = .02) { for (let i = 0; i < count; i++) tick(game, input, seconds); }
function start(game) {
  assert.equal(startDirtbikeLesson(game, getDirtbikeView(game).token), true);
  tick(game); // The player releases controls after the instruction panel.
}
function clearOfObstacles(game) {
  assert.ok(game.player.x >= BOUNDS.minX + .45 && game.player.x <= BOUNDS.maxX - .45);
  assert.ok(game.player.z >= BOUNDS.minZ + .45 && game.player.z <= BOUNDS.maxZ - .45);
  for (const obstacle of OBSTACLES) assert.ok(distance(game.player, obstacle) >= obstacle.radius + .44999);
}

// Use the same eight screen directions and brake as keyboard or touch input.
// Brake before each waypoint so the next leg does not depend on injected velocity.
function rideTo(game, target, tolerance = .16) {
  for (let i = 0; i < 3000; i++) {
    const dx = target.x - game.player.x, dz = target.z - game.player.z;
    const remaining = Math.hypot(dx, dz), speed = game.ride.speed;
    if (remaining < tolerance && speed < .05) return;
    const sx = (dx - dz) * Math.SQRT1_2, sy = (dx + dz) * Math.SQRT1_2;
    const angle = Math.atan2(sy, sx), octant = Math.round(angle / (Math.PI / 4));
    const x = Math.round(Math.cos(octant * Math.PI / 4)), y = Math.round(Math.sin(octant * Math.PI / 4));
    tick(game, remaining < speed * speed / 36 + .055 ? brake : { x, y });
    clearOfObstacles(game);
    assert.ok(game.ride.speed <= MAX_BIKE_SPEED + .00001);
    if (game.ride.stage !== 'riding') return;
  }
  assert.fail(`Ride could not reach ${JSON.stringify(target)} from ${JSON.stringify(game.player)}`);
}
function passStopLesson(game) {
  rideTo(game, LESSONS[0].stopBox);
  frames(game, 25, brake);
}
function passSlalom(game) {
  for (const gate of LESSONS[1].gates) {
    rideTo(game, { x: gate.x - 1, z: gate.z });
    rideTo(game, { x: gate.x + .6, z: gate.z });
  }
}
function passLeap(game) {
  // Keep riding through the automatic hop, then use the normal brake.
  for (let i = 0; i < 1000 && game.player.x < LESSONS[2].stopBox.x; i++) tick(game, { x: 1, y: 1 });
  frames(game, 60, brake);
}
function prepared(index) {
  const game = createSequenceGame(`john-lesson-${index + 1}`, 'en');
  start(game);
  return game;
}

test('John starts beside Tommy with no Hana prerequisites and waits for a fresh input', () => {
  const game = createJohnGame('en');
  assert.equal(createGame().adventure, 'hana');
  assert.equal(game.adventure, 'john');
  assert.equal(game.phase, 'playing');
  assert.equal(game.scene, 'outdoors');
  assert.deepEqual(game.player, { ...LESSONS[0].start, facing: 1, direction: 0, moving: false });
  assert.equal(getNearby(game), null);
  const original = structuredClone(game);
  frames(game, 50, { x: 1, y: 1, interact: true });
  assert.deepEqual(game, original, 'A briefing cannot ride, dwell, or start from held controls.');
  assert.equal(startDirtbikeLesson(game, getDirtbikeView(game).token), true);
  frames(game, 25, { x: 1, y: 1, interact: true });
  assert.deepEqual(game.player, original.player);
  tick(game); tick(game, { x: 1, y: 1 });
  assert.ok(game.player.x > original.player.x);
  assert.equal(getGoal(game).type, 'course');
  assert.equal(game.activeSong, null);
  assert.equal(game.conversation, null);
});

test('all three lessons pass through actual screen movement, collision, and brake input', () => {
  const game = createJohnGame('en');
  start(game); passStopLesson(game);
  assert.equal(game.ride.stage, 'briefing');
  assert.equal(game.ride.passed, 1);
  assert.equal(game.ride.lesson, 1);
  assert.equal(getDirtbikeView(game).reactionKey, LESSONS[0].reactionKey);
  assert.ok(distance(game.player, LESSONS[0].stopBox) < .3, 'The next Start button owns the move to the following start.');
  start(game); passSlalom(game);
  assert.equal(game.ride.stage, 'briefing');
  assert.equal(game.ride.passed, 2);
  assert.equal(game.ride.lesson, 2);
  start(game); passLeap(game);
  assert.equal(game.ride.stage, 'graduated');
  assert.equal(game.ride.passed, 3);
  assert.equal(game.phase, 'playing', 'Graduation must not start Hana’s supper or ending.');
  assert.equal(game.scene, 'outdoors');
  assert.deepEqual(game.potatoes, []);
  assert.deepEqual(game.tears, []);
  const graduated = structuredClone(game);
  frames(game, 100, { x: 1, y: 1, interact: true });
  assert.deepEqual(game, graduated, 'Completion is consumed once.');
});

test('gate order rejects crossing gate 2 before gate 1 through a reachable detour', () => {
  // Rejects testing every gate independently instead of only the next gate.
  const game = prepared(1);
  rideTo(game, { x: LESSONS[1].start.x, z: LESSONS[1].gates[1].z });
  rideTo(game, { x: LESSONS[1].gates[1].x + .6, z: LESSONS[1].gates[1].z });
  assert.equal(game.ride.nextGate, 0);
  assert.equal(game.ride.passed, 1);
  assert.equal(game.ride.hintValues.number, 1);
});

test('gate direction rejects a reverse crossing and proximity on the same route', () => {
  // Rejects counting a two-way line intersection as a directed gate.
  const game = prepared(0);
  const gate = LESSONS[0].gates[0];
  rideTo(game, { x: LESSONS[0].start.x, z: gate.z + 3 });
  rideTo(game, { x: gate.x + 1, z: gate.z + 3 });
  rideTo(game, { x: gate.x + 1, z: gate.z });
  assert.equal(game.ride.nextGate, 0, 'Being beside the gate does not pass it.');
  rideTo(game, { x: gate.x - .7, z: gate.z });
  assert.equal(game.ride.nextGate, 0, 'The wrong direction does not pass it.');
  assert.equal(game.ride.hintValues.number, 1);
  rideTo(game, { x: gate.x + 1, z: gate.z });
  assert.equal(game.ride.nextGate, 1, 'The same gate remains recoverable in its intended direction.');
});

test('stop requires the gate, box, brake, actual low speed, and the full dwell', () => {
  const game = prepared(0);
  frames(game, 40, brake);
  assert.equal(game.ride.nextGate, 0);
  assert.equal(game.ride.dwell, 0);
  rideTo(game, { x: LESSONS[0].gates[0].x + 1.2, z: LESSONS[0].start.z });
  frames(game, 40, brake);
  assert.equal(game.ride.nextGate, 1);
  assert.equal(game.ride.hintKey, 'Stop inside the box');
  assert.equal(game.ride.dwell, 0);
  rideTo(game, LESSONS[0].stopBox);
  tick(game); frames(game, 30);
  assert.equal(game.ride.stage, 'riding');
  assert.equal(game.ride.hintKey, 'Hold Brake to finish');
  assert.equal(game.ride.dwell, 0);
  tick(game, { x: 1, y: 1 }, .02);
  tick(game, brake, .001);
  assert.ok(game.ride.speed > STOP_SPEED, 'This brake frame still has actual travel above the stop threshold.');
  assert.equal(game.ride.dwell, 0);
  tick(game, brake, .02);
  assert.ok(game.ride.speed <= STOP_SPEED);
  assert.ok(game.ride.dwell > 0);
  frames(game, 5, brake, .02);
  assert.ok(game.ride.dwell < STOP_DWELL);
  assert.ok(getDirtbikeView(game).dwellProgress > 0 && getDirtbikeView(game).dwellProgress < 1);
  assert.equal(game.ride.stage, 'riding');
  frames(game, 20, brake);
  assert.equal(game.ride.stage, 'briefing');
});

test('skipping the approach cannot start the hop or finish lesson 3', () => {
  const game = prepared(2);
  const approach = LESSONS[2].gates[0];
  rideTo(game, { x: LESSONS[2].start.x, z: approach.z + 3 });
  rideTo(game, { x: approach.x + 1, z: approach.z + 3 });
  rideTo(game, { x: approach.x + 1, z: approach.z });
  rideTo(game, LESSONS[2].stopBox);
  frames(game, 30, brake);
  assert.equal(game.ride.nextGate, 0);
  assert.equal(game.ride.hop, null);
  assert.equal(game.ride.dwell, 0);
  assert.equal(game.ride.stage, 'riding');
});

test('the hop needs active time and landing, and a missed landing preserves the approach', () => {
  const game = prepared(2);
  for (let i = 0; i < 1000 && !game.ride.hop; i++) tick(game, { x: 1, y: 1 });
  assert.equal(game.ride.nextGate, 2);
  assert.equal(game.ride.hop.progress, 0);
  assert.equal(game.ride.hop.landed, false);
  tick(game, { x: 1, y: 1 });
  assert.ok(game.ride.hop.progress > 0 && game.ride.hop.progress < 1);
  assert.equal(game.ride.passed, 2);
  // Brake immediately after takeoff, so the ground position misses the landing.
  frames(game, 40, brake);
  assert.equal(game.ride.nextGate, 1);
  assert.equal(game.ride.hop, null);
  assert.equal(game.ride.passed, 2);
  assert.equal(game.ride.dwell, 0);
  assert.equal(game.ride.stage, 'riding');
  assert.equal(game.ride.hintKey, 'The hop missed the landing area. Return to the ramp.');
  rideTo(game, { x: LESSONS[2].gates[1].x - 1.5, z: LESSONS[2].start.z });
  passLeap(game);
  assert.equal(game.ride.stage, 'graduated', 'The active ramp can be retried without repeating the approach gate.');
});

test('freeze stops coasting and preserves hop and dwell until fresh controls resume', () => {
  // The application owns stopping simulation while overlays are open.
  // Rejects accepting held controls or discarding a partially completed hop.
  const game = prepared(2);
  for (let i = 0; i < 1000 && !game.ride.hop; i++) tick(game, { x: 1, y: 1 });
  tick(game, { x: 1, y: 1 });
  const momentum = { ...game.ride.velocity };
  freezeDirtbike(game);
  assert.equal(game.ride.speed, 0);
  assert.deepEqual(game.ride.velocity, momentum, 'A frozen automatic hop retains its horizontal momentum.');
  const frozen = structuredClone(game);
  frames(game, 5, { x: 1, y: 1 });
  assert.deepEqual(game, frozen, 'Held controls cannot propel John after a panel closes.');
  tick(game); tick(game, { x: 1, y: 1 });
  assert.ok(game.ride.hop.progress > frozen.ride.hop.progress);
  assert.ok(game.player.x > frozen.player.x);
  const stop = prepared(0);
  rideTo(stop, LESSONS[0].stopBox); tick(stop); frames(stop, 5, brake);
  assert.ok(stop.ride.dwell > 0 && stop.ride.dwell < STOP_DWELL);
  const dwell = stop.ride.dwell;
  freezeDirtbike(stop);
  assert.equal(stop.ride.dwell, dwell);
  tick(stop); frames(stop, 20, brake);
  assert.equal(stop.ride.stage, 'briefing');
  const ground = prepared(0);
  frames(ground, 5, { x: 1, y: 1 });
  assert.ok(ground.ride.speed > 0);
  freezeDirtbike(ground);
  assert.deepEqual(ground.ride.velocity, { x: 0, z: 0 }, 'A ground pause still stops coasting.');
});

test('a paused automatic hop still lands after six idle resume frames and fresh direction', () => {
  // Rejects losing airborne momentum when a panel clears held controls.
  const game = prepared(2);
  for (let i = 0; i < 1000 && (game.ride.hop?.progress || 0) < .1; i++) tick(game, { x: 1, y: 1 });
  assert.ok(game.ride.hop.progress >= .1 && game.ride.hop.progress < .2);
  freezeDirtbike(game);
  frames(game, 6, {}, .05);
  for (let i = 0; i < 30 && game.ride.hop && !game.ride.hop.landed; i++) tick(game, { x: 1, y: 1, fresh: true }, .05);
  assert.equal(game.ride.nextGate, 2);
  assert.equal(game.ride.hop?.landed, true);
  frames(game, 40, brake);
  assert.equal(game.ride.stage, 'riding', 'The landing is separate from the finish box.');
  passLeap(game);
  assert.equal(game.ride.stage, 'graduated');
});

test('John’s informational messages expire during active play using the existing message clock', () => {
  // The real audio fallback callback uses this public message producer.
  const game = createJohnGame('en');
  const key = 'The instruments couldn’t load. Music will use synthesized sounds. You can keep exploring.';
  setMessage(game, key, {}, 7);
  tick(game, {}, 10);
  assert.equal(game.messageTime, 7, 'The instruction panel does not consume the message clock.');
  start(game);
  assert.ok(game.messageTime < 7);
  const remaining = game.messageTime;
  for (const seconds of [-1, 0, NaN, Infinity]) tick(game, {}, seconds);
  assert.equal(game.messageTime, remaining);
  freezeDirtbike(game);
  assert.equal(game.messageTime, remaining, 'Clearing held controls does not consume paused time.');
  tick(game, {}, 8);
  assert.equal(game.messageTime, 0, 'A long active frame expires informational copy without extending travel time.');
  assert.equal(game.message, '');
  assert.equal(game.messageKey, '');
  assert.deepEqual(game.messageValues, {});
  assert.equal(game.ride.elapsed, 0, 'The release frame does not move the bike or award drill time.');
});

test('stalled frames cannot teleport, finish a hop, or award unseen dwell', () => {
  const game = prepared(0), previous = { ...game.player };
  tick(game, { x: 1, y: 1 }, 100);
  assert.ok(distance(game.player, previous) <= MAX_BIKE_SPEED * .05);
  assert.equal(game.ride.elapsed, .05);
  assert.equal(game.elapsed, .05);
  const after = structuredClone(game);
  for (const seconds of [-1, 0, NaN, Infinity]) tick(game, { x: 1, y: 1 }, seconds);
  assert.deepEqual(game, after);
  const leap = prepared(2);
  for (let i = 0; i < 1000 && !leap.ride.hop; i++) tick(leap, { x: 1, y: 1 });
  tick(leap, { x: 1, y: 1 }, 100);
  assert.ok(leap.ride.hop.progress < 1);
  const stop = prepared(0);
  rideTo(stop, LESSONS[0].stopBox); tick(stop);
  tick(stop, brake, 100);
  assert.equal(stop.ride.dwell, .05);
  assert.equal(stop.ride.stage, 'riding');
});

test('retry rejects stale actions, resets active movement and hop, and preserves earlier passes', () => {
  const game = prepared(2);
  const startToken = getDirtbikeView(game).token;
  for (let i = 0; i < 1000 && !game.ride.hop; i++) tick(game, { x: 1, y: 1 });
  assert.ok(game.ride.hop);
  assert.equal(retryDirtbikeLesson(game, startToken), true);
  assert.equal(game.ride.stage, 'riding');
  assert.equal(game.ride.passed, 2);
  assert.equal(game.ride.nextGate, 0);
  assert.equal(game.ride.hop, null);
  assert.equal(game.ride.dwell, 0);
  assert.deepEqual(game.ride.velocity, { x: 0, z: 0 });
  assert.equal(retryDirtbikeLesson(game, startToken), false);
  assert.equal(startDirtbikeLesson(game, startToken), false);
  const other = createJohnGame('en');
  assert.equal(startDirtbikeLesson(other, getDirtbikeView(game).token), false);
  const first = createJohnGame('en'), initial = getDirtbikeView(first).token;
  start(first); passStopLesson(first);
  assert.equal(startDirtbikeLesson(first, initial), false, 'A previous instruction cannot start the following drill.');
  assert.equal(retryDirtbikeLesson(first, getDirtbikeView(first).token), false, 'A briefing waits for its Start button.');
});

test('bike bumps use the walking collision boundary and remain recoverable by retry', () => {
  const game = prepared(0);
  rideTo(game, { x: 25, z: -36 });
  for (let i = 0; i < 300; i++) { tick(game, { x: 1, y: 1 }); clearOfObstacles(game); }
  assert.ok(Math.abs(game.player.x - (BOUNDS.maxX - .45)) < .01);
  assert.equal(game.ride.hintKey, 'The bike hit an obstacle. Try another direction, or retry the lesson.');
  assert.deepEqual(game.ride.velocity, { x: 0, z: 0 });
  tick(game);
  assert.equal(game.ride.hintKey, 'The bike hit an obstacle. Try another direction, or retry the lesson.');
  assert.equal(getDirtbikeView(game).outsideCourse, true);
  assert.equal(retryDirtbikeLesson(game, getDirtbikeView(game).token), true);
  assert.equal(getDirtbikeView(game).outsideCourse, false);
  assert.ok(game.player.x >= COURSE.minX);
  tick(game);
  const tree = OBSTACLES.find(obstacle => obstacle.x === 14 && obstacle.z === -20);
  rideTo(game, { x: tree.x, z: tree.z - 2.5 });
  for (let i = 0; i < 100; i++) { tick(game, { x: -1, y: 1 }); clearOfObstacles(game); }
  assert.ok(game.player.z < tree.z, 'A ground-plane hop or bike cannot cross a solid tree.');
  assert.ok(Math.abs(distance(game.player, tree) - tree.radius - .45) < .01);
  assert.equal(game.ride.hintKey, 'The bike hit an obstacle. Try another direction, or retry the lesson.');
});

test('John’s prepared catalog uses fresh normal lesson states and language changes retain progress', () => {
  assert.equal(SEQUENCES.length, 23, 'Hana’s catalog remains separate.');
  assert.deepEqual(JOHN_SEQUENCES.map(entry => entry.id), ['john-lesson-1', 'john-lesson-2', 'john-lesson-3', 'john-graduation']);
  for (let i = 0; i < JOHN_SEQUENCES.length; i++) {
    const game = createSequenceGame(JOHN_SEQUENCES[i].id, 'en');
    assert.equal(game.adventure, 'john');
    assert.equal(game.ride.passed, i);
    assert.equal(game.ride.stage, i === 3 ? 'graduated' : 'briefing');
    assert.deepEqual(game.potatoes, []);
    assert.deepEqual(game.learnedSongs, []);
    clearOfObstacles(game);
  }
  const game = prepared(1);
  rideTo(game, { x: LESSONS[1].gates[0].x + .6, z: LESSONS[1].gates[0].z });
  const before = structuredClone(game.ride);
  setLanguage(game, 'cs');
  assert.deepEqual(game.ride, before);
  assert.equal(game.language, 'cs');
  assert.equal(createSequenceGame('john-lesson-4'), null);
});
