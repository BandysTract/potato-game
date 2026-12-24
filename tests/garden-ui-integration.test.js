import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createSequenceGame } from '../src/sequences.js';
import { SONG_SITES } from '../src/data.js';
import { DIALOGUES } from '../src/dialogues.js';
import { isPuzzleReady, isPuzzleSolved } from '../src/garden-puzzles.js';
import { createSnapshot, encodeSnapshot, decodeRecord } from '../src/save.js';
import { t } from '../src/i18n.js';
import { entryPoint, jumpTo, plain, walkAppTo } from './entry-harness.js';
import { createFakeIndexedDB } from './fake-indexeddb.js';

// Real UI markup and delegated clicks drive the real entry point. The existing
// small DOM checks content and focus identity, while browser layout is separate.
const guard = readFileSync(new URL('./design-guards.test.js', import.meta.url), 'utf8');
const begin = guard.indexOf('const VOID ='), end = guard.indexOf('const context =');
assert.ok(begin >= 0 && end > begin);
const url = new URL('../src/ui.js', import.meta.url), source = readFileSync(url, 'utf8');
const imports = /^import\s+(?:(\{[^}]*\}|\*\s+as\s+\w+)\s+from\s+)?'([^']+)';\n/gm;
const bindings = {};
for (const [, names, path] of source.matchAll(imports)) {
  if (!names) continue;
  const module = await import(new URL(path, url));
  for (const name of names.slice(1, -1).split(',').map(part => part.trim()).filter(Boolean)) bindings[name] = module[name];
}
const context = { AbortController, console, ...bindings };
runInNewContext(guard.slice(begin, end) + `
  Element.prototype.matches = function(selector) { return matcher(selector)(this); };
  globalThis.dom = { Element, document, window };`, context);
Object.assign(context, context.dom);
runInNewContext(source.replace(imports, '').replace(/^export /gm, '') + '\nglobalThis.factory = createUI;', context);
const quiet = async idb => { await idb.idle(); await idb.idle(); };
const solutions = { woodland: ['owl', 'deer', 'fox'], meadow: ['gold1', 'gold2', 'gold3'], cottage: [0, 1, 1, 2, 2] };

function mount(app) {
  context.document.activeElement = null;
  const root = new context.Element('div', { id: 'ui' });
  root.ownerDocument = context.document;
  const ui = context.factory(root, app.action);
  const draw = () => ui.update(app.game, app.view);
  const find = selector => { const node = root.querySelector(selector); assert.ok(node, selector); return node; };
  const click = selector => {
    const node = find(selector);
    assert.equal(node.closest('[hidden]'), null, `The control must be visible: ${selector}`);
    assert.equal(node.disabled, false, `The control must be enabled: ${selector}`);
    node.focus(); node.click(); draw();
    return node;
  };
  const key = (name, repeat = false) => {
    const event = { target: context.document.activeElement, key: name, repeat, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; } };
    for (let node = event.target; node && !event.stopped; node = node.parent) {
      for (const handler of node.listeners.get('keydown') || []) handler(event);
    }
    if (name === 'Enter' && !event.prevented) event.target.click();
    draw();
    return event;
  };
  draw();
  return { root, ui, draw, find, click, key };
}
function interact(app, time = 0) {
  app.frame(time);
  app.window.fire('keydown', { code: 'KeyE' }); app.frame(time + 50);
  app.window.fire('keyup', { code: 'KeyE' });
  return time + 50;
}
function finish(app, time) {
  assert.equal(app.game.activeSong?.kind, 'restore');
  for (let frame = 0; frame < 400 && app.game.activeSong; frame++) app.frame(time += 50);
  assert.equal(app.game.activeSong, null);
  return time;
}
const tool = action => `[data-garden-action="${action}"]`;
const move = (site, value) => `[data-garden-action="move"][data-garden-site="${site}"][data-garden-value="${value}"]`;

for (const language of ['en', 'cs']) test(`all garden controls reach the model, preserve focus, and reject hidden actions (${language})`, async () => {
  for (const site of SONG_SITES) {
    const idb = createFakeIndexedDB(), app = entryPoint({ idb });
    let panel;
    try {
      await quiet(idb);
      app.action('language', language);
      jumpTo(app, `garden-${site.id}`);
      let time = interact(app);
      assert.equal(app.view.overlay, 'songs');
      panel = mount(app);
      const before = plain([app.game.restoredSites, app.game.potatoes, app.game.tears]);
      const song = panel.find(`[data-song-choice="${site.songId}"]`);
      assert.equal(song.disabled, true);
      assert.equal(panel.find('.songs-dialog .song-choices').hidden, true);
      song.click(); panel.draw();
      assert.equal(app.game.activeSong, null);
      assert.equal(panel.find('[data-garden-save-status]').textContent, t(language, 'Scene study. Progress here isn’t saved.'));
      const hint = panel.click(tool('hint'));
      assert.equal(app.game.gardenPuzzles[site.id].hints, 1);
      assert.equal(panel.find('[data-garden-hint]').hidden, false);
      assert.equal(context.document.activeElement, hint);
      panel.draw(); assert.equal(context.document.activeElement, hint);
      panel.click(move(site.id, solutions[site.id][0]));
      const progressed = plain(app.game.gardenPuzzles[site.id]);
      assert.notEqual(progressed.notice, 'hint', 'A real move must reach the board.');
      if (site.id === 'woodland') assert.equal(panel.find(move(site.id, 'owl')).hidden, true);
      if (site.id === 'meadow') assert.equal(panel.find(move(site.id, 'blue2')).disabled, true);
      if (site.id === 'cottage') assert.ok(panel.find(move(site.id, 'can')).closest('[hidden]'));
      const help = panel.click(tool('help'));
      assert.equal(isPuzzleReady(site.id, app.game.gardenPuzzles[site.id]), true);
      assert.equal(panel.find(`[data-song-choice="${site.songId}"]`).disabled, false);
      assert.equal(panel.find('.songs-dialog .song-choices').hidden, false);
      assert.equal(help.hidden, true);
      assert.equal(context.document.activeElement, panel.find('[data-song-choice]:not([disabled])'), 'Focus moves from the finished help action to the song list.');
      assert.deepEqual(plain([app.game.restoredSites, app.game.potatoes, app.game.tears]), before);
      const reset = panel.click(tool('reset'));
      assert.equal(context.document.activeElement, reset);
      assert.equal(isPuzzleReady(site.id, app.game.gardenPuzzles[site.id]), false);
      assert.equal(panel.find(`[data-song-choice="${site.songId}"]`).disabled, true);
      for (const value of solutions[site.id]) panel.click(move(site.id, value));
      assert.equal(isPuzzleReady(site.id, app.game.gardenPuzzles[site.id]), true);
      if (site.id === 'woodland') assert.match(panel.find('[data-garden-order]').textContent, language === 'en' ? /Owl, Deer, Fox/ : /Sova, Srna, Liška/);
      if (site.id === 'meadow') assert.match(panel.find('[data-garden-request]').textContent, language === 'en' ? /gold/i : /zlat/i);
      if (site.id === 'cottage') {
        assert.equal(panel.find('.garden-outlets').hidden, true);
        assert.equal(panel.find('.garden-roots').classList.contains('is-wet'), false);
      }
      assert.deepEqual(plain([app.game.restoredSites, app.game.potatoes, app.game.tears]), before, 'Solving through buttons grants no reward.');
      const arranged = plain(app.game.gardenPuzzles[site.id]);
      panel.click('[data-overlay="songs"] [data-action="language"]');
      assert.equal(app.game.language, language === 'en' ? 'cs' : 'en');
      assert.deepEqual(plain(app.game.gardenPuzzles[site.id]), arranged);
      assert.equal(context.document.activeElement.dataset.action, 'language');
      assert.equal(panel.find('[data-garden-save-status]').textContent, t(app.game.language, 'Scene study. Progress here isn’t saved.'));
      const allBoards = plain(app.game.gardenPuzzles);
      const other = SONG_SITES.find(item => item.id !== site.id);
      panel.find(move(other.id, solutions[other.id][0])).click();
      assert.deepEqual(plain(app.game.gardenPuzzles), allBoards, 'A hidden board button cannot change any board.');
      const staleHelp = panel.find(tool('help'));
      panel.click('[data-overlay="songs"] [data-action="close"]');
      assert.equal(app.view.overlay, null);
      staleHelp.click(); panel.draw();
      assert.deepEqual(plain(app.game.gardenPuzzles), allBoards, 'A closed panel cannot handle a stale click.');
      time = interact(app, time + 50); panel.draw();
      assert.equal(app.view.overlay, 'songs');
      assert.deepEqual(plain(app.game.gardenPuzzles[site.id]), arranged);
      if (site.id === 'cottage') {
        panel.click('[data-song-choice="rain"]');
        time = finish(app, time); panel.draw();
        assert.equal(app.game.rainSound, null);
        assert.equal(panel.find('.garden-outlets').hidden, false);
        assert.equal(panel.find('.garden-roots').classList.contains('is-wet'), true);
        assert.equal(panel.find('.songs-dialog .song-choices').hidden, true);
        assert.equal(panel.find('.garden-tools').hidden, true);
        panel.click('[data-overlay="songs"] [data-action="close"]');
        interact(app, time + 50); panel.draw();
        panel.click(move('cottage', 'can'));
        assert.equal(app.view.overlay, null);
        assert.equal(app.game.rainSound, 'can');
      }
      await quiet(idb);
      assert.equal(idb.count('put'), 0, 'Study moves, hints, assistance, and language changes never save a walk.');
    } finally { panel?.ui.dispose(); app.dispose(); }
  }
});

test('holding Enter never chooses the next singer or starts a song after the last invitation', async () => {
  // Rejects letting a held key activate each new button as focus advances.
  const idb = createFakeIndexedDB(), app = entryPoint({ idb });
  let panel;
  try {
    await quiet(idb);
    jumpTo(app, 'garden-woodland');
    interact(app);
    panel = mount(app);
    panel.find(move('woodland', 'fox')).focus();
    for (const count of [1, 2, 3]) {
      panel.key('Enter');
      panel.key('Enter', true);
      assert.equal(app.game.gardenPuzzles.woodland.order.length, count);
      assert.equal(app.game.activeSong, null);
    }
    panel.key('Enter');
    assert.equal(app.game.activeSong?.kind, 'restore');
  } finally { panel?.ui.dispose(); app.dispose(); }
});

test('the meadow can be walked with arrows and reversed without drawing', async () => {
  // Rejects a path where keys shift focus but only pointer input advances the deer.
  const idb = createFakeIndexedDB(), app = entryPoint({ idb });
  let panel;
  try {
    await quiet(idb);
    jumpTo(app, 'garden-meadow');
    interact(app);
    panel = mount(app);
    const key = name => assert.equal(panel.key(name).prevented, true);
    key('ArrowDown');
    key('ArrowRight');
    assert.equal(app.game.gardenPuzzles.meadow.route, 'gold');
    assert.equal(app.game.gardenPuzzles.meadow.steps, 2);
    key('ArrowLeft');
    key('ArrowLeft');
    key('ArrowUp');
    key('ArrowRight');
    key('ArrowRight');
    assert.equal(app.game.gardenPuzzles.meadow.route, 'blue');
    assert.equal(isPuzzleSolved('meadow', app.game.gardenPuzzles.meadow), true);
    key('ArrowLeft');
    assert.equal(app.game.gardenPuzzles.meadow.steps, 2);
    key('ArrowRight');
    assert.equal(app.game.gardenPuzzles.meadow.steps, 3);
  } finally { panel?.ui.dispose(); app.dispose(); }
});

test('rendered garden save status follows held, committed, and failed records without claiming a pending restoration was saved', async () => {
  for (const failed of [false, true]) {
    const saved = createSequenceGame('garden-woodland', 'en');
    // A reachable walk with both distant gardens unfinished lets the player inspect
    // another garden while the woodland checkpoint is held at the commit boundary.
    saved.restoredSites = saved.restoredSites.filter(id => id !== 'meadow');
    saved.potatoes = saved.potatoes.filter(id => id !== 'potato-5');
    const raw = encodeSnapshot(createSnapshot(saved, { language: 'en', sound: false, guidance: true }, 'garden-ui'));
    assert.equal(decodeRecord(raw).status, 'valid');
    const idb = createFakeIndexedDB(); idb.seed('pec-adventure', { stores: { walks: { current: raw } } });
    const app = entryPoint({ idb });
    let panel, gate;
    try {
      await quiet(idb); panel = mount(app);
      panel.click('[data-overlay="intro"] [data-action="continue"]');
      let time = interact(app); panel.draw();
      assert.equal(panel.find('[data-garden-save-status]').textContent, '');
      panel.click(tool('help'));
      if (failed) idb.failNextCommit('QuotaExceededError');
      else gate = idb.holdNextCommit();
      panel.click('[data-song-choice="woodland"]');
      time = finish(app, time);
      if (gate) await gate.reached;
      else await quiet(idb);
      assert.equal(decodeRecord(idb.value()).payload.restoredSites.includes('woodland'), false);
      walkAppTo(app, SONG_SITES.find(site => site.id === 'meadow'));
      time = interact(app, time + 50); panel.draw();
      assert.equal(app.view.overlay, 'songs');
      const warning = failed ? 'Progress couldn’t be saved. Closing the tab will lose unsaved progress. Keep it open to finish the walk.' : '';
      assert.equal(panel.find('[data-garden-save-status]').textContent, warning);
      assert.notEqual(app.view.storage.helpStatus, 'Your completed steps are saved in this browser.');
      if (gate) {
        gate.release(); await quiet(idb); panel.draw();
        assert.equal(decodeRecord(idb.value()).payload.restoredSites.includes('woodland'), true);
        assert.equal(app.view.storage.helpStatus, 'Your completed steps are saved in this browser.');
        assert.equal(panel.find('[data-garden-save-status]').textContent, '');
      }
    } finally { gate?.release(); panel?.ui.dispose(); app.dispose(); }
  }
});

for (const language of ['en', 'cs']) test(`family choices and replies use the indoor treatment only (${language})`, async () => {
  for (const id of ['john', 'aldo']) {
    const idb = createFakeIndexedDB(), app = entryPoint({ idb });
    let panel;
    try {
      await quiet(idb); app.action('language', language); jumpTo(app, id);
      interact(app); panel = mount(app);
      assert.equal(app.view.overlay, 'dialogue');
      assert.equal(panel.root.classList.contains('has-family-encounter'), true);
      assert.equal(panel.find('.opening-line').hidden, false);
      assert.equal(panel.find('[data-dialogue-opening]').textContent, DIALOGUES[id].opening[language]);
      for (const index of [0, 1]) assert.equal(panel.find(`[data-choice="${index}"]`).textContent, DIALOGUES[id].choices[index][language]);
      panel.click('[data-dialogue-choice="1"]');
      assert.equal(panel.find('.opening-line').hidden, true);
      assert.equal(panel.find('.dialogue-choices').hidden, true);
      assert.equal(panel.find('.dialogue-result').hidden, false);
      assert.equal(panel.find('[data-reply]').textContent, DIALOGUES[id].choices[1].reply[language]);
      assert.equal(context.document.activeElement, panel.find('.dialogue-result'));
      jumpTo(app, 'fox'); panel.draw();
      assert.equal(app.game.scene, 'outdoors');
      assert.equal(panel.root.classList.contains('has-family-encounter'), false);
      assert.equal(panel.find('[data-overlay="dialogue"]').classList.contains('family-encounter'), false);
    } finally { panel?.ui.dispose(); app.dispose(); }
  }
});
