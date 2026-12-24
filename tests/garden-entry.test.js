import test from 'node:test';
import assert from 'node:assert/strict';
import { createSequenceGame } from '../src/sequences.js';
import { SONG_SITES } from '../src/data.js';
import { isPuzzleReady } from '../src/garden-puzzles.js';
import { createSnapshot, encodeSnapshot, decodeRecord } from '../src/save.js';
import { createFakeIndexedDB } from './fake-indexeddb.js';
import { entryPoint, jumpTo, plain, trusted } from './entry-harness.js';

const quiet = async idb => { await idb.idle(); await idb.idle(); };
function openGarden(app, time = 0) {
  app.frame(time);
  app.window.fire('keydown', { code: 'KeyE' });
  app.frame(time + 50);
  app.window.fire('keyup', { code: 'KeyE' });
  assert.equal(app.view.overlay, 'songs');
  return time + 50;
}
function finishPerformance(app, time) {
  assert.equal(app.game.activeSong?.kind, 'restore');
  for (let i = 0; i < 400 && app.game.activeSong; i++) app.frame(time += 50);
  assert.equal(app.game.activeSong, null);
  return time;
}

test('all three garden panels reach the real puzzle actions and award only after a completed song', async () => {
  // Rejects integrating the new markup without forwarding its actions to the model.
  for (const site of SONG_SITES) {
    const idb = createFakeIndexedDB();
    const app = entryPoint({ idb });
    try {
      await quiet(idb);
      jumpTo(app, `garden-${site.id}`);
      const time = openGarden(app);
      app.action('chooseSong', site.songId);
      assert.equal(app.game.activeSong, null, 'Unsolved arrangements cannot start restoration.');
      app.action('gardenPuzzle', { siteId: site.id, action: 'help' });
      assert.equal(isPuzzleReady(site.id, app.game.gardenPuzzles[site.id]), true);
      assert.equal(app.game.restoredSites.includes(site.id), false, 'Help arranges objects but awards nothing.');
      app.action('chooseSong', site.songId);
      finishPerformance(app, time);
      if (site.id === 'cottage') {
        assert.equal(app.game.restoredSites.includes(site.id), false);
        assert.equal(app.view.overlay, 'songs');
        app.action('gardenPuzzle', { siteId: site.id, action: 'move', value: 'spout' });
        assert.equal(app.game.rainSound, 'spout');
        assert.equal(app.view.overlay, null);
      }
      assert.equal(app.game.restoredSites.includes(site.id), true);
      assert.match(app.view.storage.status, /isn’t saved|neukládá|neukládají/);
      await quiet(idb);
      assert.equal(idb.count('put'), 0, 'A prepared garden is still an unsaved study.');
    } finally { app.dispose(); }
  }
});

test('closing a garden and switching language retain its arrangement while stale site actions do nothing', async () => {
  const idb = createFakeIndexedDB();
  const app = entryPoint({ idb });
  try {
    await quiet(idb);
    jumpTo(app, 'garden-woodland');
    let time = openGarden(app);
    app.action('gardenPuzzle', { siteId: 'woodland', action: 'move', value: 'fox' });
    const arrangement = plain(app.game.gardenPuzzles.woodland);
    assert.deepEqual(arrangement.order, ['fox']);
    app.action('language', 'en');
    assert.deepEqual(plain(app.game.gardenPuzzles.woodland), arrangement);
    app.action('gardenPuzzle', { siteId: 'cottage', action: 'help' });
    assert.deepEqual(plain(app.game.gardenPuzzles.woodland), arrangement);
    app.action('close');
    assert.equal(app.view.overlay, null);
    app.action('gardenPuzzle', { siteId: 'woodland', action: 'help' });
    assert.deepEqual(plain(app.game.gardenPuzzles.woodland), arrangement, 'Hidden controls cannot change the board.');
    time = openGarden(app, time + 50);
    assert.deepEqual(plain(app.game.gardenPuzzles.woodland), arrangement);
    app.window.fire('blur');
    assert.equal(app.view.overlay, 'pause');
    assert.deepEqual(plain(app.game.gardenPuzzles.woodland), arrangement);
  } finally { app.dispose(); }
});

test('returning to the title waits for a restored garden checkpoint and a new visit restores it without its temporary board', async () => {
  const idb = createFakeIndexedDB();
  const game = createSequenceGame('garden-woodland', 'en');
  const raw = encodeSnapshot(createSnapshot(game, { language: 'en', sound: false, guidance: true }, 'garden-before'));
  assert.equal(decodeRecord(raw).status, 'valid');
  idb.seed('pec-adventure', { stores: { walks: { current: raw } } });
  const app = entryPoint({ idb });
  let next;
  try {
    await quiet(idb);
    app.action('continue', undefined, trusted);
    const time = openGarden(app);
    app.action('gardenPuzzle', { siteId: 'woodland', action: 'help' });
    const gate = idb.holdNextCommit();
    app.action('chooseSong', 'woodland');
    finishPerformance(app, time);
    await gate.reached;
    assert.equal(idb.value(), raw, 'The completed live garden is not yet committed.');
    app.action('pause');
    app.action('title', app.view.storage.titleToken, trusted);
    await quiet(idb);
    assert.equal(app.game.phase, 'playing', 'Pending persistence keeps the current walk alive.');
    gate.release();
    await quiet(idb);
    assert.equal(app.game.phase, 'intro');
    assert.equal(decodeRecord(idb.value()).payload.restoredSites.includes('woodland'), true);
    next = entryPoint({ idb });
    await quiet(idb);
    next.action('continue', undefined, trusted);
    assert.equal(next.game.restoredSites.includes('woodland'), true);
    assert.deepEqual(Object.keys(next.game.gardenPuzzles), [], 'Completed gardens do not need a serialized puzzle board.');
  } finally { app.dispose(); next?.dispose(); }
});
