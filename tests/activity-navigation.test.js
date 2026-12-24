import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, startGame, getGoal } from '../src/game.js';
import { POTATOES, regionAt } from '../src/data.js';
import { getDirtbikeView } from '../src/dirtbike.js';
import { createSequenceGame } from '../src/sequences.js';
import { createSnapshot, encodeSnapshot, decodeRecord, restoreGame } from '../src/save.js';
import { t } from '../src/i18n.js';
import { createFakeIndexedDB } from './fake-indexeddb.js';
import { entryPoint, walkAppTo, jumpTo, plain, trusted } from './entry-harness.js';

const prefs = { language: 'en', sound: false, guidance: true };
const quiet = async idb => { await idb.idle(); await idb.idle(); };
function record(game) { return encodeSnapshot(createSnapshot(game, prefs, 'navigation-seed')); }
function database(raw) {
  const idb = createFakeIndexedDB();
  if (raw !== undefined) idb.seed('pec-adventure', { stores: { walks: { current: raw } } });
  return idb;
}
async function opened(raw) {
  const idb = database(raw), app = entryPoint({ idb, reducedMotion: true });
  await quiet(idb);
  app.action('language', 'en');
  app.action(raw ? 'continue' : 'newWalk');
  await quiet(idb);
  if (!raw) app.action('story-walk');
  app.frame(0);
  return { app, idb };
}
function gather(app) {
  walkAppTo(app, POTATOES[0]);
  let time = 1000;
  app.window.fire('keydown', { code: 'KeyE' }); app.frame(time += 50); app.window.fire('keyup', { code: 'KeyE' });
  assert.equal(app.game.actionAnimation?.kind, 'gather');
  for (let i = 0; i < 30 && app.game.actionAnimation; i++) app.frame(time += 50);
  assert.ok(app.game.potatoes.includes(POTATOES[0].id));
}
function leave(app) { app.action('title', app.view.storage.titleToken); }
function confirm(app) { app.action('titleConfirm', app.view.storage.titleToken); }
function cancel(app) { app.action('titleCancel', app.view.storage.titleToken); }

// Rejects using the live game to label a record that Continue loads, and leaving the
// store in normal/study mode so later activities become inaccessible.
test('normal return keeps a validated checkpoint, its summary, and all three activities usable', async () => {
  const { app, idb } = await opened();
  try {
    gather(app); await quiet(idb);
    const raw = idb.value(), saved = restoreGame(decodeRecord(raw).payload, createGame);
    app.action('pause'); leave(app); await quiet(idb);
    assert.equal(app.view.overlay, 'intro');
    assert.equal(app.view.storage.offerContinue, true);
    assert.deepEqual(plain(app.view.storage.savedWalk), {
      location: t('en', regionAt(saved.player)), counts: '1 of 6 potatoes · 0 of 3 fairy tears', next: `Next: ${getGoal(saved).label}`,
    });
    const writes = idb.count('put');
    app.action('johnStart', app.view.storage.johnStartToken);
    assert.equal(app.view.overlay, 'johnBriefing');
    app.action('johnTitle', getDirtbikeView(app.game).token);
    assert.equal(app.view.overlay, 'intro');
    assert.equal(app.view.storage.offerContinue, true);
    app.action('popstarTitle', app.view.storage.concertStartToken);
    assert.equal(app.view.overlay, 'popstar');
    app.action('popstarBack', app.concert.view().token);
    assert.equal(app.view.overlay, 'intro');
    assert.equal(app.view.storage.offerContinue, true);
    assert.equal(app.view.storage.offerJohn, true);
    app.action('continue');
    assert.equal(app.game.phase, 'playing');
    assert.deepEqual(plain(app.game.player), plain(saved.player));
    assert.deepEqual([...app.game.potatoes], saved.potatoes);
    await quiet(idb);
    assert.equal(idb.value(), raw);
    assert.equal(idb.count('put'), writes);
  } finally { app.dispose(); }
});

// Rejects setMode before settle, and claiming state.saved means the latest step committed.
test('return waits for a held checkpoint and queued preference write before discarding the walk', async () => {
  const { app, idb } = await opened();
  try {
    const old = idb.value(), gate = idb.holdNextCommit();
    gather(app); await gate.reached;
    app.action('guidance'); // queues behind the held completed-step checkpoint
    app.action('pause');
    assert.notEqual(app.view.storage.helpStatus, 'Your completed steps are saved in this browser.');
    const game = app.game, token = app.view.storage.titleToken;
    leave(app); leave(app);
    assert.equal(app.view.overlay, 'leaveTitle');
    assert.equal(app.view.storage.titleReturn.waiting, true);
    assert.equal(app.game, game);
    assert.equal(idb.value(), old);
    app.action('titleConfirm', app.view.storage.titleToken);
    assert.equal(app.view.overlay, 'leaveTitle', 'No leave confirmation exists while saving.');
    gate.release(); await quiet(idb);
    assert.equal(app.view.overlay, 'intro');
    const saved = decodeRecord(idb.value()).payload;
    assert.deepEqual(saved.potatoes, ['potato-1']);
    assert.equal(saved.preferences.guidance, false);
    app.action('continue');
    app.action('title', token);
    assert.equal(app.game.phase, 'playing', 'An old title button cannot leave a later walk.');
    assert.equal(app.view.guidance, false);
  } finally { app.dispose(); }
});

for (const successor of ['pause', 'study']) test(`cancelling a pending return retains ${successor} and rejects its late completion`, async () => {
  const { app, idb } = await opened();
  try {
    const gate = idb.holdNextCommit(); gather(app); await gate.reached;
    app.action('pause'); const current = app.game;
    leave(app); const oldToken = app.view.storage.titleToken;
    cancel(app);
    assert.equal(app.view.overlay, 'pause');
    assert.equal(app.game, current);
    assert.deepEqual([...app.game.potatoes], ['potato-1']);
    if (successor === 'study') jumpTo(app, 'john');
    const kept = app.game;
    if (successor === 'study') assert.equal(kept.scene, 'house');
    gate.release(); await quiet(idb);
    app.action('titleConfirm', oldToken);
    assert.equal(app.game, kept);
    assert.equal(app.view.overlay, successor === 'study' ? null : 'pause', 'The cancelled completion cannot discard the retained scene.');
  } finally { app.dispose(); }
});

for (const cause of ['failed', 'conflict']) test(`${cause} checkpoint explains the loss, allows staying, and preserves the stored walk`, async () => {
  const { app, idb } = await opened();
  try {
    let expected = idb.value();
    if (cause === 'failed') idb.failNextCommit('QuotaExceededError');
    else {
      expected = record(createSequenceGame('john', 'en'));
      idb.database().stores.get('walks').set('current', expected);
    }
    gather(app); await quiet(idb); app.action('pause');
    const current = app.game;
    leave(app); await quiet(idb);
    assert.equal(app.view.overlay, 'leaveTitle');
    assert.equal(app.view.storage.titleReturn.waiting, false);
    assert.match(app.view.storage.titleReturn.text, cause === 'failed' ? /Saving failed/ : /Another tab saved/);
    assert.match(app.view.storage.titleReturn.text, /Leaving loses progress/);
    const cancelledToken = app.view.storage.titleToken;
    cancel(app);
    assert.equal(app.view.overlay, 'pause'); assert.equal(app.game, current);
    leave(app); await quiet(idb);
    app.action('titleConfirm', cancelledToken);
    assert.equal(app.view.overlay, 'leaveTitle', 'A cancelled confirmation cannot approve another return.');
    confirm(app);
    assert.equal(app.view.overlay, 'intro');
    assert.equal(app.view.storage.offerContinue, false, 'Returning must not clear failure or conflict latches.');
    assert.equal(app.view.storage.offerJohn, true); assert.equal(app.view.storage.offerConcert, true);
    assert.equal(idb.value(), expected);
  } finally { app.dispose(); }
});

test('study return discards only the study and summarizes the record Continue actually loads', async () => {
  const raw = record(createSequenceGame('john', 'en'));
  const { app, idb } = await opened(raw);
  try {
    jumpTo(app, 'garden-woodland');
    app.action('pause'); leave(app); await quiet(idb);
    assert.match(app.view.storage.titleReturn.text, /study scene/);
    confirm(app);
    assert.equal(app.view.storage.savedWalk.location, 'Inside the cottage');
    assert.equal(app.view.storage.savedWalk.counts, '6 of 6 potatoes · 3 of 3 fairy tears');
    assert.equal(app.view.storage.savedWalk.next, `Next: ${getGoal(restoreGame(decodeRecord(raw).payload, createGame)).label}`);
    app.action('continue');
    assert.equal(app.game.scene, 'house'); assert.equal(app.game.houseStep, 0);
    assert.equal(idb.value(), raw);
  } finally { app.dispose(); }
});

test('deliberate unsaved play can stay or leave without claiming the saved walk is readable', async () => {
  const idb = database(record(startGame(createGame('en'))));
  const gate = idb.holdNextOpen();
  const app = entryPoint({ idb });
  try {
    app.action('playUnsaved'); app.action('story-walk'); app.action('language', 'en'); app.frame(0); gather(app);
    app.action('pause'); leave(app); await quiet(idb);
    assert.match(app.view.storage.titleReturn.text, /Leaving loses progress/);
    app.window.fire('keydown', { code: 'Escape' });
    assert.equal(app.view.overlay, 'pause');
    assert.deepEqual([...app.game.potatoes], ['potato-1']);
    leave(app); await quiet(idb); confirm(app);
    gate.release(); await quiet(idb);
    assert.equal(app.view.overlay, 'intro');
    assert.equal(app.view.storage.offerContinue, false);
    assert.equal(app.view.storage.offerJohn, true); assert.equal(app.view.storage.offerConcert, true);
    assert.equal(idb.count('put'), 0);
  } finally { app.dispose(); }
});

for (const ending of [null, 'goddess', 'dance']) test(`saved supper returns from ${ending || 'the ending choice'} and Continue reopens supper`, async () => {
  const raw = record(createSequenceGame('ending-goddess', 'en'));
  const { app, idb } = await opened(raw);
  try {
    assert.equal(app.view.overlay, 'supper');
    app.action('story-end');
    assert.equal(app.view.overlay, 'endingChoice');
    if (ending) app.action('ending', ending);
    assert.equal(app.view.overlay, ending === 'goddess' ? 'win' : ending === 'dance' ? 'dance' : 'endingChoice');
    leave(app); await quiet(idb);
    assert.equal(app.view.overlay, 'intro');
    assert.equal(app.view.storage.savedWalk.next, 'Supper is on the table.');
    app.action('continue');
    assert.equal(app.view.overlay, 'supper');
    app.action('story-end');
    assert.equal(app.view.overlay, 'endingChoice');
    assert.equal(app.game.ending, null);
    assert.equal(idb.value(), raw);
  } finally { app.dispose(); }
});

test('serving supper queues its checkpoint, and return waits before offering to resume supper', async () => {
  const { app, idb } = await opened(record(createSequenceGame('serve', 'en')));
  try {
    const gate = idb.holdNextCommit();
    assert.equal(app.view.overlay, 'kitchen');
    app.action('story-cook', '4');
    assert.equal(app.view.overlay, 'supper');
    await gate.reached;
    leave(app); assert.equal(app.view.overlay, 'leaveTitle');
    gate.release(); await quiet(idb);
    assert.equal(app.view.overlay, 'intro');
    assert.equal(decodeRecord(idb.value()).payload.checkpoint, 'supper');
    app.action('continue'); assert.equal(app.view.overlay, 'supper');
    app.action('story-end'); assert.equal(app.view.overlay, 'endingChoice');
  } finally { app.dispose(); }
});

test('explicit language, sound, and guidance survive Hana, John, and the concert without reload', async () => {
  const { app, idb } = await opened();
  try {
    app.action('language', 'en'); app.action('guidance');
    // The new normal walk starts with sound wanted; an explicit off wins for the visit.
    app.action('sound', undefined, trusted); app.action('sound', undefined, trusted);
    await quiet(idb);
    app.action('pause'); leave(app); await quiet(idb);
    const before = idb.value();
    app.action('johnStart', app.view.storage.johnStartToken);
    assert.equal(app.view.overlay, 'johnBriefing');
    app.action('johnTitle', getDirtbikeView(app.game).token);
    assert.equal(app.view.overlay, 'intro');
    app.action('popstarTitle', app.view.storage.concertStartToken);
    assert.equal(app.view.overlay, 'popstar');
    app.action('popstarBack', app.concert.view().token);
    assert.equal(app.view.overlay, 'intro');
    app.action('continue');
    assert.equal(app.game.phase, 'playing');
    assert.equal(app.game.language, 'en'); assert.equal(app.view.guidance, false); assert.equal(app.view.soundState, 'idle');
    assert.equal(idb.value(), before);
  } finally { app.dispose(); }
});


test('a failed supper save warns before leaving and keeps the prior household checkpoint', async () => {
  const raw = record(createSequenceGame('serve', 'en'));
  const { app, idb } = await opened(raw);
  try {
    idb.failNextCommit('QuotaExceededError');
    assert.equal(app.view.overlay, 'kitchen');
    app.action('story-cook', '4');
    await quiet(idb);
    assert.equal(app.view.overlay, 'supper');
    leave(app); await quiet(idb);
    assert.match(app.view.storage.titleReturn.text, /Saving failed/);
    cancel(app); assert.equal(app.view.overlay, 'supper');
    app.action('story-end'); app.action('ending', 'goddess');
    leave(app); await quiet(idb); confirm(app);
    assert.equal(app.view.overlay, 'intro'); assert.equal(idb.value(), raw);
    assert.equal(app.view.storage.offerContinue, false);
  } finally { app.dispose(); }
});
