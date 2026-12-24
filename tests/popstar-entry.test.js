import test from 'node:test';
import assert from 'node:assert/strict';
import { entryPoint, jumpTo, quizAnswer, plain } from './entry-harness.js';
import { openQuiz } from '../src/game.js';
import { QUIZZES } from '../src/quizzes.js';
import { concertDoubles, fakeStream, flush } from './popstar-doubles.js';
import { createGame, startGame } from '../src/game.js';
import { createSnapshot, encodeSnapshot } from '../src/save.js';
import { createFakeIndexedDB } from './fake-indexeddb.js';

const click = { isTrusted: true, type: 'click' };
const act = (app, action, event = click) => app.action(action, app.view.popstar?.token, event);
function clock(app) { let time = 0; app.frame(time); return (seconds = .05) => { for (let n = 0; n < seconds * 20; n++) app.frame(time += 50); }; }

test('Hana can sing from the fox concert, keeps her choice across language changes, and returns to the quiz', async () => {
  const doubles = concertDoubles(), app = entryPoint({ concertOptions: doubles.options });
  try {
    jumpTo(app, 'fox:0'); quizAnswer(app); app.action('popstarOpen'); act(app, 'popstarHana');
    assert.equal(app.view.popstar.singer, 'hana');
    act(app, 'popstarManual'); await flush(); const tick = clock(app); tick(3);
    app.action('language', 'en'); assert.equal(app.view.popstar.singer, 'hana');
    act(app, 'popstarJohn'); assert.equal(app.view.popstar.singer, 'hana');
    app.window.fire('keydown', { code: 'Space' }); tick(32); app.window.fire('keyup', { code: 'Space' });
    assert.equal(app.view.popstar.status, 'done'); assert.ok(app.view.popstar.stars.every(Boolean));
    act(app, 'popstarBack'); assert.equal(app.view.overlay, 'dialogue'); assert.equal(app.view.concertAvailable, true);
  } finally { app.dispose(); }
});

test('the title concert returns to the title, ignores stale launches, and leaves the fox discovery available', async () => {
  const doubles = concertDoubles(), app = entryPoint({ concertOptions: doubles.options });
  try {
    const before = plain(app.game), original = app.view.storage.concertStartToken;
    app.action('popstarTitle', original, click);
    assert.equal(app.view.overlay, 'popstar'); assert.equal(app.view.popstar.fromTitle, true);
    assert.deepEqual(plain(app.game), before); assert.equal(doubles.requests.length, 0);
    act(app, 'popstarManual'); await flush(); clock(app)(35);
    assert.equal(app.view.popstar.status, 'done'); act(app, 'popstarBack');
    assert.equal(app.view.overlay, 'intro'); assert.deepEqual(plain(app.game), before);
    app.action('popstarTitle', original, click); assert.equal(app.view.overlay, 'intro');
    app.action('popstarTitle', app.view.storage.concertStartToken, click);
    app.window.fire('keydown', { code: 'Escape' }); assert.equal(app.view.overlay, 'intro');
    jumpTo(app, 'fox:0'); quizAnswer(app); app.action('popstarOpen'); assert.equal(app.view.overlay, 'popstar');
    assert.equal(app.view.popstar.fromTitle, false); act(app, 'popstarBack'); assert.equal(app.view.overlay, 'dialogue');
  } finally { app.dispose(); }
});

test('the title concert waits for saved preferences and never replaces Hana’s saved walk', async () => {
  const raw = encodeSnapshot(createSnapshot(startGame(createGame('en')), { language: 'en', sound: false, guidance: false }, 'concert-title-seed'));
  const idb = createFakeIndexedDB(); idb.seed('pec-adventure', { stores: { walks: { current: raw } } });
  const hold = idb.holdNextOpen(), app = entryPoint({ idb });
  try {
    assert.equal(app.view.storage.offerConcert, false);
    app.action('popstarTitle', app.view.storage.concertStartToken, click); assert.equal(app.view.overlay, 'intro');
    hold.release(); await idb.idle(); await idb.idle();
    assert.equal(app.view.storage.offerConcert, true); assert.equal(app.game.language, 'en');
    app.action('popstarTitle', app.view.storage.concertStartToken, click);
    assert.equal(app.view.overlay, 'popstar'); assert.equal(app.view.popstar.sound, false);
    app.action('language', 'cs'); act(app, 'popstarSound'); act(app, 'popstarBack');
    await idb.idle(); assert.equal(idb.log.filter(row => row.op === 'put').length, 0);
    assert.equal(idb.value(), raw);
    assert.equal(app.view.storage.offerContinue, true);
    app.action('continue', undefined, click); await idb.idle(); await idb.idle();
    assert.equal(app.game.phase, 'playing'); assert.equal(app.game.adventure, 'hana');
    assert.equal(idb.log.filter(row => row.op === 'put').length, 0);
    assert.equal(idb.value(), raw);
  } finally { app.dispose(); }
});

test('leaving the title concert stops a late microphone grant and returns to the title', async () => {
  const doubles = concertDoubles(), app = entryPoint({ concertOptions: doubles.options });
  try {
    app.action('popstarTitle', app.view.storage.concertStartToken, click); act(app, 'popstarMic');
    assert.equal(app.view.overlay, 'popstar'); assert.equal(doubles.requests.length, 1);
    act(app, 'popstarBack'); assert.equal(app.view.overlay, 'intro');
    const stream = fakeStream(); doubles.requests[0].resolve(stream); await flush();
    assert.equal(stream.track.stops, 1); assert.equal(doubles.contexts[0].closed, 1);
    assert.equal(app.view.overlay, 'intro');
  } finally { app.dispose(); }
});

test('every correct fox variant leaves the explanation visible and lets the player open the concert', () => {
  for (let index = 0; index < 3; index++) {
    const app = entryPoint();
    try {
      jumpTo(app, `fox:${index}`);
      const quiz = QUIZZES.fox[index], before = plain(app.game);
      quizAnswer(app);
      assert.equal(app.view.overlay, 'dialogue');
      assert.equal(app.view.concertAvailable, true);
      app.action('popstarOpen');
      assert.equal(app.view.overlay, 'popstar'); assert.equal(app.view.popstar.status, 'intro');
      assert.equal(app.game.quizSession.answerId, quiz.correctOptionId);
      assert.deepEqual(plain(app.game.potatoes), before.potatoes); assert.deepEqual(plain(app.game.quizCompleted), before.quizCompleted);
      app.action('dialogueFinish'); app.action('admin'); app.action('resume');
      app.window.fire('keydown', { code: 'F2' }); assert.equal(app.view.overlay, 'popstar');
      const original = app.view.popstar.token;
      app.window.fire('keydown', { code: 'Escape' });
      assert.equal(app.view.overlay, 'dialogue'); assert.equal(app.view.concertAvailable, true);
      assert.equal(app.view.dialogue.quiz.answerId, quiz.correctOptionId);
      app.action('popstarOpen'); assert.equal(app.view.overlay, 'popstar');
      app.action('popstarBack', original); assert.equal(app.view.overlay, 'popstar', 'Stale concert actions cannot close the reopened show.');
      act(app, 'popstarBack'); app.action('dialogueFinish'); assert.equal(app.view.overlay, null);
      assert.equal(app.game.dialogueNext.fox, (index + 1) % 3);
      assert.ok(app.game.quizCompleted.includes(quiz.id)); assert.equal(app.view.concertAvailable, false);
      app.action('popstarOpen'); assert.equal(app.view.overlay, null);
    } finally { app.dispose(); }
  }
});

test('wrong answers, other animals, duplicate answers, and later fox quizzes cannot launch another show', () => {
  for (const animal of ['fox', 'owl', 'deer', 'badger']) {
    const app = entryPoint();
    try {
      jumpTo(app, `${animal}:0`); quizAnswer(app, animal !== 'fox'); assert.equal(app.view.overlay, 'dialogue');
      quizAnswer(app, true); assert.equal(app.view.overlay, 'dialogue');
    } finally { app.dispose(); }
  }
  const app = entryPoint();
  try {
    jumpTo(app, 'fox:0'); quizAnswer(app); app.action('popstarOpen'); act(app, 'popstarBack');
    quizAnswer(app); assert.equal(app.view.overlay, 'dialogue');
    app.action('dialogueFinish'); openQuiz(app.game, 'fox'); clock(app)(); quizAnswer(app);
    app.action('popstarOpen');
    assert.equal(app.view.overlay, 'dialogue', 'The second fox question in the same loaded walk must not relaunch.');
    app.action('admin'); app.action('jump', 'fox:2'); quizAnswer(app); app.action('popstarOpen'); assert.equal(app.view.overlay, 'popstar', 'Replacing the loaded walk resets the transient discovery.');
  } finally { app.dispose(); }
});

test('the real loop freezes the forest, handles both language rebuilds, and stops capture on hidden tabs and graphics failure', async () => {
  for (const mode of ['manual', 'mic']) {
    const doubles = concertDoubles(), app = entryPoint({ concertOptions: doubles.options });
    try {
      jumpTo(app, 'fox:0'); quizAnswer(app); app.action('popstarOpen'); const tick = clock(app), before = plain(app.game);
      act(app, mode === 'mic' ? 'popstarMic' : 'popstarManual');
      const stream = fakeStream(); if (mode === 'mic') doubles.requests[0].resolve(stream); await flush();
      tick(3.2); assert.equal(app.view.popstar.status, 'playing');
      app.window.fire('keydown', { code: 'Space' });
      app.action('language', 'en'); assert.equal(app.view.popstar.held, false);
      const time = app.view.popstar.time; tick(.2); assert.ok(app.view.popstar.time > time);
      assert.deepEqual(plain(app.game.player), before.player); assert.deepEqual(plain(app.game.potatoes), before.potatoes);
      app.document.hidden = true; app.document.focused = false; doubles.focus(false); app.document.fire('visibilitychange');
      tick(1); assert.equal(app.view.popstar.status, 'paused');
      if (mode === 'mic') assert.equal(stream.track.stops, 1);
      act(app, 'popstarMic'); assert.equal(doubles.requests.length, mode === 'mic' ? 1 : 0, 'Unfocused starts are ignored.');
      app.document.hidden = false; app.document.focused = true; doubles.focus(true); app.document.fire('visibilitychange');
      act(app, 'popstarMic'); const next = fakeStream(); doubles.requests.at(-1).resolve(next); await flush();
      app.renderer.fire('webglcontextlost'); assert.equal(next.track.stops, 1); assert.equal(doubles.contexts.at(-1).closed, 1);
    } finally { app.dispose(); }
  }
});

test('pending microphone cancellation and development disposal reach the real controller', async () => {
  for (const exit of ['back', 'dispose']) {
    const doubles = concertDoubles(), app = entryPoint({ concertOptions: doubles.options });
    jumpTo(app, 'fox:0'); quizAnswer(app); app.action('popstarOpen'); act(app, 'popstarMic');
    if (exit === 'back') act(app, 'popstarBack'); else app.dispose();
    const stream = fakeStream(); doubles.requests[0].resolve(stream); await flush(); assert.equal(stream.track.stops, 1);
    assert.equal(doubles.contexts[0].closed, 1); if (exit === 'back') app.dispose();
  }
});

test('sound preference carries into the show without starting forest audio, and John’s ride ignores concert actions', async () => {
  const doubles = concertDoubles(), app = entryPoint({ concertOptions: doubles.options });
  try {
    app.action('sound', undefined, click); // Default intent is on, so a second toggle ensures off.
    if (app.view.soundState !== 'idle') app.action('sound', undefined, click);
    jumpTo(app, 'fox:0'); quizAnswer(app); app.action('popstarOpen'); assert.equal(app.view.popstar.sound, false);
    const calls = app.audio.enableCalls.length;
    act(app, 'popstarManual'); await flush(); clock(app)(3.1);
    act(app, 'popstarSound'); assert.equal(app.view.popstar.sound, true); assert.equal(app.audio.enableCalls.length, calls);
    act(app, 'popstarBack'); app.action('admin'); app.action('jump', 'john-lesson-1');
    assert.equal(app.game.adventure, 'hana', 'Hana’s Scene select rejects a John lesson.');
  } finally { app.dispose(); }
  const john = entryPoint();
  try {
    john.action('johnStart', john.view.storage.johnStartToken, click); assert.equal(john.game.adventure, 'john');
    for (const action of ['popstarOpen', 'popstarMic', 'popstarManual', 'popstarBack']) john.action(action);
    assert.equal(john.view.overlay, 'johnBriefing');
  } finally { john.dispose(); }
});

for (const entry of ['title', 'fox']) test(`switching singers keeps the ${entry} return, rejects stale actions, and leaves game state intact`, async () => {
  const doubles = concertDoubles(), app = entryPoint({ concertOptions: doubles.options });
  try {
    if (entry === 'title') app.action('popstarTitle', app.view.storage.concertStartToken, click);
    else { jumpTo(app, 'fox:0'); quizAnswer(app); app.action('popstarOpen'); }
    const game = plain(app.game), tick = clock(app);
    act(app, 'popstarManual'); await flush(); tick(3);
    app.window.fire('keydown', { code: 'Space' }); tick(32);
    const token = app.view.popstar.token; act(app, 'popstarSwitch');
    assert.equal(app.view.popstar.status, 'intro'); assert.equal(app.view.popstar.singer, 'hana');
    assert.equal(app.view.popstar.fromTitle, entry === 'title'); assert.equal(app.view.popstar.held, false);
    app.action('popstarMic', token, click); assert.equal(doubles.requests.length, 0);
    app.action('popstarBack', token, click); assert.equal(app.view.overlay, 'popstar');
    app.window.fire('keyup', { code: 'Space' }); assert.equal(app.view.popstar.status, 'intro');
    assert.deepEqual(plain(app.game), game);
    act(app, 'popstarManual'); await flush(); tick(36);
    assert.equal(app.view.popstar.singer, 'hana'); assert.equal(app.view.popstar.status, 'done');
    act(app, 'popstarBack'); assert.equal(app.view.overlay, entry === 'title' ? 'intro' : 'dialogue');
    assert.deepEqual(plain(app.game), game);
  } finally { app.dispose(); }
});
