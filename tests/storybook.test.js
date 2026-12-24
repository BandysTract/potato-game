import test from 'node:test';
import assert from 'node:assert/strict';
import { HOME, HOUSE_TARGETS } from '../src/data.js';
import { getNearby } from '../src/game.js';
import { walkTo } from '../src/navigation.js';
import { performance, reaction } from '../src/family-poses.js';
import { entryPoint, jumpTo } from './entry-harness.js';

function player() {
  const app = entryPoint({ reducedMotion: true });
  let time = 0;
  app.frame(time);
  function until(done) {
    for (let i = 0; i < 500 && !done(); i++) app.frame(time += 50);
    assert.ok(done(), 'The current activity should finish.');
  }
  function interact(target) {
    if (target) {
      walkTo(app.game, target);
      until(() => getNearby(app.game)?.id === target.id);
    }
    app.window.fire('keydown', { code: 'KeyE' });
    app.frame(time += 50);
    app.window.fire('keyup', { code: 'KeyE' });
  }
  return { app, interact, until };
}

// Reject advancing twice on repeats or stopping while a second walking key is down.
test('Aldo starts and stops with Hana, then Percy gets a turn', () => {
  const { app } = player();
  try {
    app.action('playUnsaved');
    assert.equal(app.view.overlay, 'opening');
    app.window.fire('keydown', { code: 'ArrowUp' });
    app.window.fire('keydown', { code: 'ArrowUp', repeat: true });
    app.window.fire('keydown', { code: 'KeyW' });
    app.window.fire('keyup', { code: 'ArrowUp' });
    assert.equal(app.view.story.opening, 1);
    assert.deepEqual(app.audio.effects, [['knock']]);
    app.window.fire('keyup', { code: 'KeyW' });
    assert.equal(app.view.story.opening, 2);
    app.action('story-paw');
    assert.equal(app.view.story.opening, 3);
    app.action('story-walk');
    assert.equal(app.view.overlay, null);
  } finally { app.dispose(); }
});

// Start at a playable garden and follow the real return path into the kitchen.
// A constant singer order or an unconditional tin-can cue breaks these journeys.
function comeHome(id, choices, song, outlet) {
  const { app, interact, until } = player();
  jumpTo(app, 'garden-' + id);
  interact();
  for (const value of choices) app.action('gardenPuzzle', { siteId: id, action: 'move', value });
  app.action('chooseSong', song);
  assert.equal(app.game.activeSong?.kind, 'restore');
  until(() => !app.game.activeSong);
  if (id === 'cottage') {
    assert.equal(app.view.overlay, 'songs');
    assert.equal(app.game.gardenWatered, false);
    assert.equal(app.game.rainSound, null);
    app.action('gardenPuzzle', { siteId: id, action: 'move', value: outlet });
    assert.equal(app.view.overlay, null);
    assert.equal(app.game.gardenWatered, true);
    assert.equal(app.game.rainSound, outlet);
  }
  if (id === 'woodland') {
    interact();
    until(() => !app.game.actionAnimation);
  }
  interact(HOME);
  assert.equal(app.game.scene, 'house');
  for (const person of HOUSE_TARGETS.slice(0, 2)) {
    interact(person);
    assert.equal(app.game.conversation, person.id);
    app.action('dialogueFinish');
  }
  assert.equal(app.view.overlay, 'kitchen');
  return app;
}

for (const outlet of ['spout', 'can']) test(`stirring once recalls the ${outlet} and stale turns cannot serve supper`, () => {
  const app = comeHome('cottage', [0, 1, 1, 2, 2], 'rain', outlet);
  try {
    const count = app.audio.effects.length;
    app.action('story-cook', '2');
    app.action('story-cook', '2');
    assert.equal(app.game.houseStep, 3);
    app.action('story-cook', '3');
    app.action('story-cook', '3');
    assert.equal(app.game.houseStep, 4);
    assert.equal(app.view.overlay, 'kitchen');
    assert.deepEqual(app.audio.effects.slice(count), [[outlet]]);
    app.action('story-cook', '4');
    assert.equal(app.view.overlay, 'supper');
    app.action('story-end');
    assert.equal(app.view.overlay, 'endingChoice');
  } finally { app.dispose(); }
});

test('the forest order survives a missed turn, help, a language change, and an encore', () => {
  const order = ['deer', 'fox', 'owl'];
  const app = comeHome('woodland', order, 'woodland');
  try {
    for (const n of ['2', '3', '4']) app.action('story-cook', n);
    assert.equal(app.view.overlay, 'supper');
    const count = app.audio.effects.length;
    app.action('story-call', 'owl');
    assert.equal(app.view.story.help, true);
    assert.deepEqual(app.view.story.called, []);
    app.action('story-call', 'deer');
    app.action('language', 'en');
    assert.deepEqual(app.view.story.called, ['deer']);
    app.action('story-assist');
    assert.deepEqual(app.view.story.called, order);
    app.action('story-pet');
    assert.equal(app.view.story.solo, '');
    app.action('story-reveal');
    // Looking under the table must not cut off the remaining guests with a new purr.
    assert.deepEqual(app.audio.effects.slice(count), [['deer'], ['fox', 'owl', 'percy']]);
    app.action('story-call', 'owl');
    assert.equal(app.view.story.solo, 'owl');
    app.action('story-pet');
    assert.equal(app.view.story.solo, 'pet');
    assert.deepEqual(app.audio.effects.slice(count), [['deer'], ['fox', 'owl', 'percy'], ['owl'], ['percy']]);
    assert.deepEqual(app.game.singers, order);
    assert.equal(app.view.overlay, 'supper');
  } finally { app.dispose(); }
});

test('conducting from the start keeps four calls, honors repeats and steps, and leaves the walk unchanged', () => {
  const order = ['deer', 'fox', 'owl'];
  const app = comeHome('woodland', order, 'woodland');
  try {
    for (const n of ['2', '3', '4']) app.action('story-cook', n);
    app.action('story-free');
    assert.equal(app.view.story.revealed, true);
    for (const code of ['Digit1', 'Digit3', 'Digit3', 'Digit4', 'ArrowUp']) {
      app.window.fire('keydown', { code });
      app.window.fire('keydown', { code, repeat: true });
      app.window.fire('keyup', { code });
    }
    const line = ['owl', 'owl', 'percy', 'knock'];
    assert.deepEqual(app.view.story.line, line);
    app.action('language', 'en');
    app.action('story-replay');
    assert.deepEqual(app.audio.effects.at(-1), line);
    app.action('story-clear');
    assert.deepEqual(app.view.story.line, []);
    const count = app.audio.effects.length;
    app.action('story-replay');
    assert.equal(app.audio.effects.length, count);
    assert.deepEqual(app.game.singers, order);
    app.action('story-end');
    assert.equal(app.view.overlay, 'endingChoice');
  } finally { app.dispose(); }
});

test('the family responds to each replayed guest, including a delayed grin, even with sound off', () => {
  const { app, interact } = player();
  try {
    jumpTo(app, 'serve');
    interact();
    app.action('story-cook', '4');
    app.action('story-free');
    for (const id of ['deer', 'owl', 'percy']) app.action('story-call', id);
    app.action('story-step');
    if (app.view.sound) app.action('sound');
    assert.equal(app.view.sound, false);
    app.action('story-replay');
    const scene = () => performance({ ...app.view, game: app.game, reducedMotion: false });
    assert.equal(scene().cue, 'deer');
    assert.equal(scene().faces.aldo.gaze, app.view.story.called.indexOf('deer'));
    app.frame(956);
    assert.equal(scene().faces.aldo.frame, 0, 'Aldo shuts his eyes after the owl.');
    app.window.fire('blur');
    app.frame(1956);
    assert.equal(scene().cue, 'owl', 'Pause holds the painted pose.');
    app.window.fire('focus');
    app.frame(1956); // First visible frame resumes the story clock.
    app.frame(2256);
    assert.equal(scene().cue, 'percy');
    assert.equal(scene().faces.aldo.laughs, false, 'The joke waits for the step.');
    app.frame(2856);
    assert.equal(scene().cue, 'knock');
    assert.equal(scene().faces.aldo.laughs, true);
    assert.equal(scene().faces.john.frame, 3);
    app.frame(3500);
    assert.equal(scene().faces.john.frame, 5);
    const still = () => performance({ ...app.view, game: app.game, reducedMotion: true }).faces;
    const final = still();
    assert.equal(final.aldo.frame, 6);
    app.frame(11200);
    assert.deepEqual(still(), final);
    app.action('story-pet');
    assert.equal(scene().faces.aldo.laughs, false);
    assert.deepEqual(app.view.story.line, ['deer', 'owl', 'percy', 'knock']);
    assert.equal(reaction(['owl', 'percy']), 'interrupt');
    assert.equal(reaction(['deer', 'owl']), 'sleep');
    assert.equal(reaction(['knock', 'knock']), 'double');
    assert.equal(reaction(['fox', 'fox']), 'echo');
  } finally { app.dispose(); }
});

test('a suspended tab with no frames does not advance through a whole replay on focus', () => {
  const { app, interact } = player();
  try {
    jumpTo(app, 'serve');
    interact();
    app.action('story-cook', '4');
    app.action('story-free');
    app.action('story-call', 'owl');
    app.action('story-step');
    app.action('story-replay');
    app.frame(180);
    const before = app.view.story.elapsed;
    app.window.fire('blur');
    app.window.fire('focus');
    app.frame(12180);
    assert.equal(app.view.story.elapsed, before);
    app.frame(12700);
    assert.equal(performance({ ...app.view, game: app.game }).cue, 'knock');
  } finally { app.dispose(); }
});

test('the numeric keypad conducts once per press', () => {
  const { app, interact } = player();
  try {
    jumpTo(app, 'serve');
    interact();
    app.action('story-cook', '4');
    app.action('story-free');
    app.window.fire('keydown', { code: 'Numpad4', key: '4' });
    app.window.fire('keydown', { code: 'Numpad4', key: '4', repeat: true });
    app.window.fire('keydown', { code: 'Numpad1', key: 'End' });
    assert.deepEqual(app.view.story.line, ['percy']);
  } finally { app.dispose(); }
});

test('Hana takes the opening step at supper, including a distinct still pose', () => {
  const { app, interact } = player();
  try {
    jumpTo(app, 'serve');
    interact();
    app.action('story-cook', '4');
    app.action('story-free');
    app.action('story-call', 'percy');
    const hana = reducedMotion => performance({ ...app.view, game: app.game, reducedMotion }).faces.hana;
    assert.equal(hana(true).sheet, 'sing');
    app.action('story-step');
    const step = hana(false);
    assert.equal(step.sheet, 'walk');
    const still = hana(true);
    assert.equal(still.sheet, 'walk');
    app.frame(325);
    assert.notEqual(hana(false).frame, step.frame);
    assert.deepEqual(hana(true), still);
  } finally { app.dispose(); }
});

// Without invitations, never require the player to remember a made-up order.
test('a supper without saved singers lets the player choose freely at the window', () => {
  const { app, interact } = player();
  try {
    jumpTo(app, 'serve');
    interact();
    app.action('story-cook', '4');
    assert.equal(app.view.overlay, 'supper');
    for (const id of ['owl', 'owl', 'fox', 'deer']) app.action('story-call', id);
    assert.deepEqual(app.view.story.called, ['owl', 'fox', 'deer']);
    assert.deepEqual(app.game.singers, []);
    assert.deepEqual(app.audio.effects.slice(-3), [['owl'], ['fox'], ['deer', 'percy']]);
    app.action('story-end');
    assert.equal(app.view.overlay, 'endingChoice');
  } finally { app.dispose(); }
});

for (const scene of ['opening', 'songs', 'kitchen', 'supper']) test(`the existing score continues while lingering in ${scene}`, () => {
  const { app, interact } = player();
  try {
    if (scene === 'opening') app.action('playUnsaved');
    else {
      jumpTo(app, scene === 'songs' ? 'garden-woodland' : 'serve');
      interact();
      if (scene === 'supper') app.action('story-cook', '4');
    }
    assert.equal(app.view.overlay, scene);
    app.frame(2500);
    const count = app.audio.ticks.length;
    app.frame(3000);
    assert.ok(app.audio.ticks.length > count && !app.audio.ticks.at(-1).paused);
    app.window.fire('blur');
    app.frame(3200);
    assert.equal(app.audio.paused, true);
    app.window.fire('focus');
    if (scene === 'songs') {
      assert.equal(app.view.overlay, 'pause');
      app.action('resume');
      interact();
    }
    const before = app.audio.ticks.length;
    app.frame(5200);
    assert.equal(app.view.overlay, scene);
    assert.ok(app.audio.ticks.length > before && !app.audio.ticks.at(-1).paused);
  } finally { app.dispose(); }
});
