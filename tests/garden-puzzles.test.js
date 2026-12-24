import test from 'node:test';
import assert from 'node:assert/strict';
import { actOnGardenPuzzle, cancelSong, chooseSong, createGame, getNearby, setLanguage, step } from '../src/game.js';
import { createSequenceGame } from '../src/sequences.js';
import { SONG_SITES } from '../src/data.js';
import { createPuzzle, gardenKeepsake, isPuzzleSolved, waterReach } from '../src/garden-puzzles.js';
import { gardenPuzzleReady } from '../src/garden-puzzle-ui.js';
import { createSnapshot, decodeRecord, encodeSnapshot, restoreGame, validatePayload } from '../src/save.js';

function open(site, language = 'en') {
  const game = createSequenceGame(`garden-${site}`, language);
  // Prepared scenes are a public game feature. Reach the board through its real interaction.
  assert.equal(getNearby(game).id, site);
  step(game, { interact: true }, .05);
  assert.equal(game.songSite, site);
  assert.deepEqual(game.gardenPuzzles[site], createPuzzle(site));
  return game;
}
const act = (game, action, value) => actOnGardenPuzzle(game, { siteId: game.songSite, action, value });
const moves = {
  woodland: ['owl', 'deer', 'fox'],
  meadow: ['gold1', 'gold2', 'gold3'],
  cottage: [0, 1, 1, 2, 2],
};
function solve(game) {
  for (const value of moves[game.songSite]) assert.equal(act(game, 'move', value), true);
  assert.equal(gardenPuzzleReady(game), true);
}
const rewards = game => JSON.stringify([game.restoredSites, game.potatoes, game.tears, game.learnedSongs, game.gardenWatered]);
function reopen(game) {
  step(game, {}, .05);
  step(game, { interact: true }, .05);
}
function reload(game) {
  const payload = createSnapshot(game, { language: game.language, sound: false, guidance: true }, 'puzzle-check');
  assert.equal(validatePayload(payload), true);
  assert.equal(Object.hasOwn(payload, 'gardenPuzzles'), false);
  const result = decodeRecord(encodeSnapshot(payload));
  assert.equal(result.status, 'valid');
  return restoreGame(result.payload, createGame);
}

test('a garden can be solved through real moves or help, with reward only after its correct song', () => {
  // Rejects rewarding the arrangement itself or accepting the song before arrangement.
  for (const language of ['en', 'cs']) for (const site of SONG_SITES) for (const assisted of [false, true]) {
    const game = open(site.id, language), before = rewards(game);
    assert.equal(chooseSong(game, site.songId), false);
    assert.equal(rewards(game), before);
    if (assisted) assert.equal(act(game, 'help'), true);
    else solve(game);
    assert.equal(gardenPuzzleReady(game), true);
    assert.equal(rewards(game), before);
    const board = structuredClone(game.gardenPuzzles[site.id]);
    assert.equal(chooseSong(game, site.songId), true);
    assert.equal(chooseSong(game, site.songId), false, 'A duplicate start cannot replace the performance.');
    assert.equal(actOnGardenPuzzle(game, { siteId: site.id, action: 'reset' }), false);
    step(game, {}, game.activeSong.duration - .01);
    assert.equal(rewards(game), before);
    step(game, {}, .02);
    if (site.id === 'cottage') {
      assert.equal(rewards(game), before);
      assert.equal(act(game, 'move', 'can'), true);
      assert.equal(game.rainSound, 'can');
    }
    assert.equal(game.restoredSites.filter(id => id === site.id).length, 1);
    if (site.id !== 'cottage') assert.deepEqual(game.gardenPuzzles[site.id], board);
    else assert.deepEqual(game.gardenPuzzles.cottage.turns, board.turns);
    assert.equal(isPuzzleSolved(site.id, game.gardenPuzzles[site.id]), true);
    assert.equal(game.potatoes.includes(site.potatoId), false, 'Restoring does not gather the potato.');
    step(game, {}, 30);
    assert.equal(game.restoredSites.filter(id => id === site.id).length, 1);
  }
});

test('the completion guard refuses an unsolved arrangement even when a live performance bypasses song selection', () => {
  // Rejects guarding chooseSong only. Start a real performance, then mutate the board
  // behind the UI to simulate a future internal caller bypassing the selection gate.
  for (const site of SONG_SITES) {
    const game = open(site.id);
    solve(game);
    assert.equal(chooseSong(game, site.songId), true);
    game.gardenPuzzles[site.id] = createPuzzle(site.id);
    const before = rewards(game);
    step(game, {}, game.activeSong.duration);
    assert.equal(rewards(game), before, `${site.id} must remain unrestored`);
  }
});

test('each of the six invitation orders survives help and can be changed one singer at a time', () => {
  // Rejects sorting the singers, repeating a singer, or replacing the player’s choices on help.
  const singers = ['fox', 'owl', 'deer'];
  for (const first of singers) for (const second of singers.filter(id => id !== first)) {
    const third = singers.find(id => id !== first && id !== second);
    const game = open('woodland'), puzzle = game.gardenPuzzles.woodland;
    for (const invalid of ['', '3', 'unknown', null]) assert.equal(act(game, 'move', invalid), false);
    assert.equal(act(game, 'move', first), true);
    assert.equal(act(game, 'move', first), false);
    assert.equal(act(game, 'move', second), true);
    assert.equal(gardenKeepsake('woodland', puzzle), null);
    assert.equal(act(game, 'help'), true);
    const savedOrder = gardenKeepsake('woodland', puzzle);
    assert.deepEqual(savedOrder, [first, second, third]);
    assert.equal(act(game, 'undo'), true);
    assert.equal(gardenPuzzleReady(game), false);
    assert.deepEqual(savedOrder, [first, second, third], 'The keepsake must not share the editable order.');
    assert.equal(act(game, 'move', third), true);
    assert.deepEqual(gardenKeepsake('woodland', puzzle), [first, second, third]);
  }
});

test('each meadow path needs three connected steps and keeps its flowers even with help', () => {
  // Rejects skipping a blossom, changing paths mid-step, or silently choosing blue on help.
  for (const color of ['gold', 'blue']) {
    const game = open('meadow'), puzzle = game.gardenPuzzles.meadow;
    const other = color === 'blue' ? 'gold' : 'blue';
    for (const invalid of [1, 'blue2', 'gold3', 'red1', '', 'blue01', null]) assert.equal(act(game, 'move', invalid), false);
    assert.equal(act(game, 'move', color + '1'), true);
    for (const invalid of [color + '1', color + '3', other + '2']) assert.equal(act(game, 'move', invalid), false);
    assert.equal(gardenKeepsake('meadow', puzzle), null);
    act(game, 'help');
    assert.equal(gardenKeepsake('meadow', puzzle), color);
    for (let i = 0; i < 3; i++) assert.equal(act(game, 'undo'), true);
    assert.equal(act(game, 'undo'), false);
    for (const step of [1, 2, 3]) assert.equal(act(game, 'move', other + step), true);
    assert.equal(gardenKeepsake('meadow', puzzle), other);
    act(game, 'undo');
    assert.equal(gardenPuzzleReady(game), false);
  }
});

test('only a full rain song opens the overflow, and only one outlet completes the garden', () => {
  for (const choice of ['spout', 'can']) {
    const game = open('cottage'), puzzle = game.gardenPuzzles.cottage, before = rewards(game);
    act(game, 'help');
    assert.equal(waterReach(puzzle), 3);
    assert.equal(gardenKeepsake('cottage', puzzle), null, 'Help only joins the channels.');
    assert.equal(act(game, 'move', choice), false);
    assert.equal(chooseSong(game, 'rain'), true);
    step(game, {}, game.activeSong.duration - .01);
    cancelSong(game);
    reopen(game);
    assert.equal(act(game, 'move', choice), false);
    assert.equal(chooseSong(game, 'rain'), true);
    step(game, {}, game.activeSong.duration);
    assert.equal(game.songSite, 'cottage');
    assert.equal(chooseSong(game, 'rain'), false);
    assert.equal(gardenKeepsake('cottage', puzzle), null);
    assert.equal(game.rainSound, null);
    assert.equal(rewards(game), before);
    cancelSong(game);
    reopen(game);
    assert.equal(act(game, 'move', 0), false);
    assert.equal(act(game, 'help'), false);
    assert.equal(act(game, 'move', choice), true);
    assert.equal(game.songSite, null);
    const other = choice === 'spout' ? 'can' : 'spout';
    assert.equal(actOnGardenPuzzle(game, { siteId: 'cottage', action: 'move', value: other }), false);
    assert.equal(gardenKeepsake('cottage', puzzle), choice);
    assert.equal(game.rainSound, choice);
    assert.equal(game.gardenWatered, true);
    assert.equal(game.restoredSites.filter(id => id === 'cottage').length, 1);
    assert.equal(reload(game).rainSound, choice);
  }
});

test('water follows joined ends and the overflow choice requires a connected garden', () => {
  // Rejects giving a keepsake for channels alone or restoring an outlet after breaking the channel.
  const game = open('cottage'), puzzle = game.gardenPuzzles.cottage;
  assert.equal(act(game, 'move', 'can'), false);
  assert.equal(waterReach(puzzle), 0);
  act(game, 'move', 0);
  assert.equal(waterReach(puzzle), 1);
  act(game, 'move', 2); act(game, 'move', 2);
  assert.equal(waterReach(puzzle), 1, 'An aligned last channel gets no water across the gap.');
  act(game, 'move', 1);
  assert.equal(waterReach(puzzle), 1);
  act(game, 'move', 1);
  assert.equal(waterReach(puzzle), 3);
  assert.equal(gardenPuzzleReady(game), true);
  assert.equal(isPuzzleSolved('cottage', puzzle), false);
  assert.equal(gardenKeepsake('cottage', puzzle), null);
  for (const choice of ['spout', 'can']) assert.equal(act(game, 'move', choice), false);
  act(game, 'move', 1);
  assert.equal(gardenPuzzleReady(game), false);
  assert.equal(waterReach(puzzle), 1.5);
  for (let i = 0; i < 3; i++) act(game, 'move', 1);
  assert.equal(waterReach(puzzle), 3);
  assert.equal(gardenPuzzleReady(game), true);
});

test('hints are progressive and bounded, reset is local, and stale or closed-board actions are refused', () => {
  for (const site of SONG_SITES) {
    const game = open(site.id), before = rewards(game);
    for (const count of [1, 2, 3, 3]) { assert.equal(act(game, 'hint'), true); assert.equal(game.gardenPuzzles[site.id].hints, count); }
    assert.equal(gardenPuzzleReady(game), false);
    assert.equal(act(game, 'help'), true);
    assert.equal(act(game, 'help'), true);
    assert.equal(rewards(game), before);
    assert.equal(act(game, 'reset'), true);
    assert.deepEqual(game.gardenPuzzles[site.id], { ...createPuzzle(site.id), notice: 'reset' });
    assert.equal(actOnGardenPuzzle(game, { siteId: 'stale', action: 'help' }), false);
    assert.equal(act(game, 'unknown'), false);
    cancelSong(game);
    const closed = structuredClone(game);
    assert.equal(actOnGardenPuzzle(game, { siteId: site.id, action: 'help' }), false);
    assert.deepEqual(game, closed);
  }
});

test('close, language changes, and wrong songs preserve arrangements, while reload and prepared scenes restart unfinished boards', () => {
  for (const site of SONG_SITES) {
    const game = open(site.id);
    act(game, 'move', moves[site.id][0]);
    const partial = structuredClone(game.gardenPuzzles[site.id]);
    cancelSong(game); reopen(game);
    assert.deepEqual(game.gardenPuzzles[site.id], partial);
    const afterReload = reload(game);
    assert.deepEqual(afterReload.gardenPuzzles, {});
    reopen(afterReload);
    assert.deepEqual(afterReload.gardenPuzzles[site.id], createPuzzle(site.id));
    assert.deepEqual(createSequenceGame(`garden-${site.id}`).gardenPuzzles, {});
    act(game, 'reset'); solve(game);
    const solved = structuredClone(game.gardenPuzzles[site.id]);
    setLanguage(game, 'cs');
    assert.deepEqual(game.gardenPuzzles[site.id], solved);
    const before = rewards(game), wrong = site.songId === 'woodland' ? 'rain' : 'woodland';
    assert.equal(chooseSong(game, wrong), true);
    step(game, {}, game.activeSong.duration);
    assert.equal(game.messageKey, site.learnedClue);
    assert.equal(rewards(game), before);
    reopen(game);
    assert.deepEqual(game.gardenPuzzles[site.id], solved);
    assert.equal(chooseSong(game, site.songId), true);
    step(game, {}, game.activeSong.duration);
    if (site.id === 'cottage') assert.equal(act(game, 'move', 'spout'), true);
    const restored = reload(game);
    assert.deepEqual(restored.gardenPuzzles, {}, 'Version-1 saves contain completed gardens, not boards.');
    assert.ok(restored.restoredSites.includes(site.id));
    reopen(restored);
    assert.equal(restored.songSite, null, 'An old restored garden cannot ask for its puzzle again.');
  }
});
