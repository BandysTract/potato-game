import test from 'node:test';
import assert from 'node:assert/strict';
import { createJohnGame, step } from '../src/game.js';
import { LESSONS, MAX_BIKE_SPEED, getDirtbikeView, startDirtbikeLesson } from '../src/dirtbike.js';

test('each lesson provides at least five seconds of riding distance at full speed', () => {
  // Rejects the former one-second drills without relying on deliberate pauses.
  for (const lesson of LESSONS) {
    const points = [lesson.start, ...lesson.gates, ...(lesson.stopBox ? [lesson.stopBox] : [])];
    const length = points.slice(1).reduce((sum, point, index) => sum + Math.hypot(point.x - points[index].x, point.z - points[index].z), 0);
    assert.ok(length / MAX_BIKE_SPEED >= 5, `${lesson.titleKey}: ${length / MAX_BIKE_SPEED} seconds at full speed`);
  }
});

test('the first gate leaves three seconds to prepare for braking, and the box tolerates a delayed brake', () => {
  const game = createJohnGame('en'), lesson = LESSONS[0];
  startDirtbikeLesson(game, getDirtbikeView(game).token);
  step(game, {}, .02);
  while (game.ride.nextGate === 0 && game.ride.elapsed < 10) step(game, { x: 1, y: 1 }, .02);
  assert.equal(game.ride.nextGate, 1);
  const crossedAt = game.ride.elapsed;
  const boxStart = lesson.stopBox.x - lesson.stopBox.width / 2;
  while (game.player.x < boxStart && game.ride.elapsed < 20) step(game, { x: 1, y: 1 }, .02);
  assert.ok(game.ride.elapsed - crossedAt >= 3, 'There is time after the gate to find the brake.');
  for (let i = 0; i < 20; i++) step(game, { x: 1, y: 1 }, .02);
  for (let i = 0; i < 50; i++) step(game, { x: 1, y: 1, brake: true }, .02);
  assert.equal(game.ride.passed, 1, 'Braking 0.4 seconds after entering the box still completes the stop.');
});
