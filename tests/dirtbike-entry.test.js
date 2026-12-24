import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, startGame, step } from '../src/game.js';
import { getDirtbikeView } from '../src/dirtbike.js';
import { createSnapshot, encodeSnapshot, decodeRecord } from '../src/save.js';
import { POTATOES } from '../src/data.js';
import { createFakeIndexedDB } from './fake-indexeddb.js';
import { entryPoint, walkAppTo, plain } from './entry-harness.js';

const preferences = { language: 'en', sound: false, guidance: false };
const quiet = async idb => { await idb.idle(); await idb.idle(); };
const token = app => getDirtbikeView(app.game).token;
function database(raw) {
  const idb = createFakeIndexedDB();
  if (raw !== undefined) idb.seed('pec-adventure', { stores: { walks: { current: raw } } });
  return idb;
}
function savedWalk() {
  const game = startGame(createGame('en', () => 0));
  walkAppTo({ game }, POTATOES[0]);
  step(game, { interact: true }, .05);
  while (game.actionAnimation) step(game, {}, .05);
  assert.deepEqual(game.potatoes, ['potato-1']);
  return encodeSnapshot(createSnapshot(game, preferences, 'john-test-seed'));
}
function clock(app) {
  let time = 0;
  app.frame(time);
  return () => app.frame(time += 50);
}
function startJohn(app) {
  app.gesture(event => app.action('johnStart', app.view.storage.johnStartToken, event));
  assert.equal(app.game.adventure, 'john');
  assert.equal(app.view.overlay, 'johnBriefing');
}
function startLesson(app, tick) {
  app.action('johnLessonStart', token(app));
  assert.equal(app.view.overlay, null);
  tick(); // The newly entered lesson requires released controls first.
}
function rideEast(app, tick, until, limit = 200) {
  app.action('touchMove', { x: Math.SQRT1_2, y: Math.SQRT1_2 });
  for (let frame = 0; frame < limit && !until(); frame++) tick();
  assert.ok(until(), 'The real riding controls reach the target.');
  app.action('touchMove', { x: 0, y: 0 });
}

test('John waits for saved preferences, writes nothing, and Continue preserves them through the next Hana checkpoint', async () => {
  const raw = savedWalk(), idb = database(raw), hold = idb.holdNextOpen();
  const app = entryPoint({ idb, gestureAudio: true });
  try {
    assert.equal(app.view.storage.offerJohn, false);
    app.action('johnStart', app.view.storage.johnStartToken);
    assert.equal(app.game.adventure, 'hana');
    assert.equal(app.game.phase, 'intro');
    hold.release(); await quiet(idb);
    assert.equal(app.view.storage.offerJohn, true);
    assert.equal(app.game.language, 'en');
    assert.equal(app.view.guidance, false);
    startJohn(app);
    const tick = clock(app);
    startLesson(app, tick);
    rideEast(app, tick, () => app.game.player.x >= 22);
    app.action('touchInteract', true);
    for (let n = 0; n < 30 && !app.view.overlay; n++) tick();
    assert.equal(app.game.ride.passed, 1);
    assert.equal(app.view.overlay, 'johnBriefing');
    app.action('johnTitle', token(app));
    assert.equal(app.view.overlay, 'johnLeave');
    app.action('johnLeaveCancel', token(app));
    assert.equal(app.view.overlay, 'johnBriefing');
    assert.equal(app.game.ride.passed, 1);
    app.action('johnTitle', token(app));
    app.action('johnLeaveConfirm', token(app));
    assert.equal(app.game.phase, 'intro');
    assert.equal(app.view.storage.offerContinue, true);
    await quiet(idb);
    assert.equal(idb.count('put'), 0);
    assert.equal(idb.value(), raw);
    app.gesture(event => app.action('continue', undefined, event));
    assert.equal(app.game.adventure, 'hana');
    assert.deepEqual([...app.game.potatoes], ['potato-1']);
    walkAppTo(app, POTATOES[1]);
    app.window.fire('keydown', { code: 'KeyE' }); tick();
    app.window.fire('keyup', { code: 'KeyE' });
    for (let n = 0; n < 40 && app.game.actionAnimation; n++) tick();
    await quiet(idb);
    assert.ok(app.game.potatoes.includes('potato-2'));
    assert.deepEqual(decodeRecord(idb.value()).payload.preferences, preferences);
    assert.equal(idb.count('put'), 1);
  } finally { app.dispose(); }
});

test('John can start after empty, invalid, unsupported, or unavailable reads without claiming or replacing a Hana record', async () => {
  for (const raw of [undefined, '{invalid', 123, savedWalk()]) {
    const idb = database(raw), app = entryPoint({ idb });
    try {
      await quiet(idb);
      assert.equal(app.view.storage.offerJohn, true);
      const titleToken = app.view.storage.johnStartToken;
      startJohn(app);
      for (const action of ['newWalk', 'playUnsaved', 'continue', 'confirmWalk', 'restart']) app.action(action);
      app.action('language', 'en'); app.action('guidance'); app.action('sound');
      app.action('admin'); app.action('jump', 'home');
      assert.equal(app.game.adventure, 'john');
      app.action('jump', 'john-graduation');
      assert.equal(app.view.overlay, 'johnGraduation');
      app.action('johnAgain', token(app));
      app.action('johnTitle', token(app));
      await quiet(idb);
      assert.equal(app.game.phase, 'intro');
      app.action('johnStart', titleToken);
      assert.equal(app.game.phase, 'intro', 'An old title event cannot start a new session.');
      assert.equal(idb.count('put'), 0);
      assert.equal(idb.value(), raw);
    } finally { app.dispose(); }
  }
  const app = entryPoint();
  try {
    assert.equal(app.view.storage.pending, false);
    startJohn(app);
  } finally { app.dispose(); }
});

test('John admission cannot race an empty-slot commit or an existing-save replacement preparation', async () => {
  for (const raw of [undefined, savedWalk()]) {
    const idb = database(raw), app = entryPoint({ idb });
    try {
      await quiet(idb);
      const preparation = idb.holdNextCommit();
      app.gesture(event => app.action('newWalk', undefined, event));
      await preparation.reached;
      app.action('johnStart', app.view.storage.johnStartToken);
      assert.equal(app.game.adventure, 'hana');
      let replacement;
      if (raw !== undefined) {
        preparation.release();
        await quiet(idb);
        assert.equal(app.view.overlay, 'confirmWalk');
        app.action('johnStart', app.view.storage.johnStartToken);
        assert.equal(app.game.adventure, 'hana');
        replacement = idb.holdNextCommit();
        app.action('confirmWalk');
      } else {
        // Preparation has its own read-only commit before the replacement write.
        replacement = idb.holdNextCommit();
        preparation.release();
      }
      await replacement.reached;
      assert.equal(app.view.storage.offerJohn, false);
      app.action('johnStart', app.view.storage.johnStartToken);
      assert.equal(app.game.adventure, 'hana');
      replacement.release(); await quiet(idb);
      assert.equal(app.game.phase, 'playing');
      assert.equal(app.game.adventure, 'hana');
    } finally { app.dispose(); }
  }
});

test('Escape and stale actions cannot dismiss Tommy panels, start another lesson, or leave a later John session', async () => {
  const idb = database(), app = entryPoint({ idb });
  try {
    await quiet(idb); startJohn(app);
    const original = token(app);
    for (const id of ['john-lesson-1', 'john-lesson-2', 'john-graduation']) {
      app.action('admin'); app.action('jump', id);
      const expected = app.view.overlay;
      app.window.fire('keydown', { code: 'Escape' });
      app.action('resume'); app.action('close');
      assert.equal(app.view.overlay, expected);
      assert.notEqual(app.game.ride.stage, 'riding');
      app.action('johnLessonStart', original);
      assert.equal(app.view.overlay, expected);
    }
    app.action('johnAgain', token(app));
    const nextSession = app.game.ride.sessionId;
    app.action('johnTitle', original);
    app.action('johnLeaveConfirm', original);
    assert.equal(app.game.ride.sessionId, nextSession);
    assert.equal(app.view.overlay, 'johnBriefing');
  } finally { app.dispose(); }
});

test('overlays, focus loss, and hidden tabs freeze real riding and retry invalidates old controls without touching saves', async () => {
  for (const surface of ['pause', 'help', 'map', 'admin', 'blur', 'hidden']) {
    const raw = savedWalk(), idb = database(raw), app = entryPoint({ idb });
    try {
      await quiet(idb); startJohn(app);
      const state = ['map', 'hidden'].includes(surface) ? 'hop' : ['help', 'admin'].includes(surface) ? 'dwell' : 'ride';
      if (state === 'hop') { app.action('admin'); app.action('jump', 'john-lesson-3'); }
      const tick = clock(app); startLesson(app, tick);
      if (state === 'hop') rideEast(app, tick, () => app.game.ride.hop?.progress > .1);
      else if (state === 'dwell') {
        rideEast(app, tick, () => app.game.player.x >= 22);
        app.action('touchInteract', true);
        for (let n = 0; n < 30 && !app.game.ride.dwell; n++) tick();
        assert.ok(app.game.ride.dwell > 0 && app.game.ride.dwell < .4);
      } else rideEast(app, tick, () => app.game.player.x > 18);
      assert.ok(app.game.ride.elapsed > .1);
      if (surface === 'blur') { app.document.focused = false; app.window.fire('blur'); }
      else if (surface === 'hidden') { app.document.hidden = true; app.document.fire('visibilitychange'); }
      else app.action(surface);
      const before = plain({ player: app.game.player, ride: app.game.ride });
      for (let n = 0; n < 10; n++) tick();
      assert.deepEqual(plain({ player: app.game.player, ride: app.game.ride }), before, surface);
      if (surface === 'blur' || surface === 'hidden') {
        app.action('resume');
        const unfocused = plain({ player: app.game.player, ride: app.game.ride });
        for (let n = 0; n < 4; n++) tick();
        assert.deepEqual(plain({ player: app.game.player, ride: app.game.ride }), unfocused, 'A queued resume cannot advance an unfocused ride.');
      }
      if (surface === 'blur') { app.document.focused = true; app.window.fire('focus'); }
      if (surface === 'hidden') { app.document.hidden = false; app.document.fire('visibilitychange'); }
      if (app.view.overlay === 'pause') app.action('resume');
      else app.action('close');
      tick();
      app.action('touchMove', { x: Math.SQRT1_2, y: Math.SQRT1_2 }); tick();
      assert.ok(app.game.ride.elapsed > before.ride.elapsed);
      app.action('pause');
      const stale = token(app), passed = app.game.ride.passed;
      app.action('johnRetry', stale);
      assert.equal(app.view.overlay, null);
      assert.equal(app.game.ride.passed, passed);
      assert.equal(app.game.ride.nextGate, 0);
      assert.equal(app.game.ride.elapsed, 0);
      app.action('johnTitle', stale);
      assert.equal(app.view.overlay, null);
      await quiet(idb);
      assert.equal(idb.count('put'), 0);
      assert.equal(idb.value(), raw);
    } finally { app.dispose(); }
  }
});

test('a competing tab keeps its newer Hana record while John changes settings, studies scenes, and exits', async () => {
  const raw = savedWalk(), idb = database(raw), app = entryPoint({ idb });
  try {
    await quiet(idb); startJohn(app);
    const newer = encodeSnapshot({ ...decodeRecord(raw).payload, revision: 'other-tab-newer' });
    idb.database().stores.get('walks').set('current', newer);
    app.action('language', 'cs'); app.action('guidance'); app.action('sound');
    app.action('admin'); app.action('jump', 'john-lesson-3');
    app.action('johnTitle', token(app));
    app.action('johnLeaveConfirm', token(app));
    await quiet(idb);
    assert.equal(idb.count('put'), 0);
    assert.equal(idb.value(), newer);
  } finally { app.dispose(); }
});

test('fresh input works on the first riding frame while a held key cannot carry across pause', async () => {
  const idb = database(), app = entryPoint({ idb });
  try {
    await quiet(idb); startJohn(app);
    const tick = clock(app);
    app.action('johnLessonStart', token(app));
    const start = app.game.player.x;
    app.action('touchMove', { x: Math.SQRT1_2, y: Math.SQRT1_2 }); tick();
    assert.ok(app.game.player.x > start, 'A new direction after Start must work immediately.');
    app.action('pause'); app.action('resume');
    const paused = plain(app.game.player);
    for (let n = 0; n < 4; n++) { app.window.fire('keydown', { code: 'KeyD', repeat: true }); tick(); }
    assert.deepEqual(plain(app.game.player), paused, 'Repeats from a held key aren’t fresh input.');
    app.window.fire('keyup', { code: 'KeyD' });
    app.window.fire('keydown', { code: 'KeyD', repeat: false }); tick();
    assert.notEqual(app.game.player.x, paused.x);
  } finally { app.dispose(); }
});

test('Czech John scene selection translates the replacement note without repeating the save notice', async () => {
  const idb = database(), app = entryPoint({ idb });
  try {
    await quiet(idb); startJohn(app); app.action('admin');
    assert.equal(app.game.language, 'cs');
    assert.equal(app.view.storage.selectorNote, 'Výběr jiné lekce nahradí současnou jízdu.');
  } finally { app.dispose(); }
});

test('pause during a real hop allows idle recovery time and still lands and graduates', async () => {
  const idb = database(), app = entryPoint({ idb });
  try {
    await quiet(idb); startJohn(app);
    app.action('admin'); app.action('jump', 'john-lesson-3');
    const tick = clock(app); startLesson(app, tick);
    rideEast(app, tick, () => app.game.ride.hop?.progress > 0);
    assert.ok(app.game.ride.hop.progress < .2);
    app.action('pause');
    const progress = app.game.ride.hop.progress, position = plain(app.game.player);
    for (let n = 0; n < 8; n++) tick();
    assert.equal(app.game.ride.hop.progress, progress);
    assert.deepEqual(plain(app.game.player), position);
    app.action('resume');
    for (let n = 0; n < 6; n++) tick();
    app.action('touchMove', { x: Math.SQRT1_2, y: Math.SQRT1_2 });
    for (let n = 0; n < 20 && app.game.ride.hop && !app.game.ride.hop.landed; n++) tick();
    assert.equal(app.game.ride.hop?.landed, true);
    assert.equal(app.game.ride.landingMissed, false);
    assert.notEqual(app.game.ride.hintKey, 'The hop missed the landing area. Return to the ramp.');
    rideEast(app, tick, () => app.game.player.x >= 22.3);
    app.action('touchMove', { x: 0, y: 0 }); app.action('touchInteract', true);
    for (let n = 0; n < 40 && !app.view.overlay; n++) tick();
    assert.equal(app.view.overlay, 'johnGraduation');
    assert.equal(app.game.ride.passed, 3);
  } finally { app.dispose(); }
});

test('John’s temporary audio fallback message freezes with pause and then expires during active play', async () => {
  const idb = database(), app = entryPoint({ idb });
  try {
    await quiet(idb); startJohn(app);
    const tick = clock(app); startLesson(app, tick);
    app.audio.failPendingSamples();
    assert.equal(app.game.messageTime, 7);
    app.action('pause');
    for (let n = 0; n < 40; n++) tick();
    assert.equal(app.game.messageTime, 7);
    app.action('resume');
    for (let n = 0; n < 160; n++) tick();
    assert.equal(app.game.messageTime, 0);
    assert.equal(app.game.message, '');
    assert.equal(app.game.messageKey, '');
    assert.deepEqual(Object.keys(app.game.messageValues), []);
    assert.ok(app.view.sampleFallback, 'The factual persistent sound status remains available.');
  } finally { app.dispose(); }
});
