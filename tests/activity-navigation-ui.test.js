import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createStory, storyAction } from '../src/storybook.js';
import { createSequenceGame } from '../src/sequences.js';
import { t } from '../src/i18n.js';
import { entryPoint } from './entry-harness.js';
import { createFakeIndexedDB } from './fake-indexeddb.js';
import { createSnapshot, encodeSnapshot } from '../src/save.js';

// Reuse the existing small DOM. Browser layout remains an integration check.
const guard = readFileSync(new URL('./design-guards.test.js', import.meta.url), 'utf8');
const begin = guard.indexOf('const VOID ='), end = guard.indexOf('const context =');
assert.ok(begin >= 0 && end > begin);
const url = new URL('../src/ui.js', import.meta.url), source = readFileSync(url, 'utf8');
const imports = /^import\s+(?:(\{[^}]*\}|\*\s+as\s+\w+)\s+from\s+)?'([^']+)';\n/gm;
const bindings = {};
for (const [, names, path] of source.matchAll(imports)) {
  if (!names) continue;
  const module = await import(new URL(path, url));
  for (const name of names.slice(1, -1).split(',').map(s => s.trim()).filter(Boolean)) bindings[name] = module[name];
}
const context = { AbortController, console, ...bindings };
runInNewContext(guard.slice(begin, end) + '\nglobalThis.dom = { Element, document, window };', context);
Object.assign(context, context.dom);
runInNewContext(source.replace(imports, '').replace(/^export /gm, '') + '\nglobalThis.factory = createUI;', context);

for (const language of ['en', 'cs']) test(`a replay captions Aldo’s laugh on his step, including mid-line (${language})`, () => {
  const root = new context.Element('div', { id: 'ui' }), ui = context.factory(root, () => {});
  try {
    const game = createSequenceGame('ending-goddess', language);
    const story = createStory();
    const speak = (action, id) => storyAction(story, game, 'story-' + action, id);
    const draw = elapsed => { story.elapsed = elapsed; ui.update(game, { overlay: 'supper', story, storage: {} }); };
    speak('free');
    draw(0);
    // The small DOM parses tags but discards text between them. Observe
    // writes to the actual live region, including unwanted repeat writes.
    const voice = root.querySelector('[data-overlay="supper"] .story-voice');
    const captions = [];
    Object.defineProperty(voice, 'innerHTML', { set(value) { captions.push(value); } });
    const laugh = language === 'en' ? /Aldo laughs/ : /Aldo se směje/;
    speak('call', 'percy');
    speak('step');
    for (const extra of [false, true]) {
      if (extra) speak('call', 'fox');
      speak('replay');
      draw(0);
      assert.doesNotMatch(captions.at(-1), laugh);
      const count = captions.length;
      draw(.35);
      assert.equal(captions.length, count);
      draw(.54);
      assert.match(captions.at(-1), laugh);
      if (extra) {
        draw(1.09);
        assert.match(captions.at(-1), language === 'en' ? /fox sings/ : /Liška zpívá/);
      }
    }
  } finally { ui.dispose(); }
});

for (const language of ['en', 'cs']) test(`the real title renders saved counts and the next task beside Continue (${language})`, async () => {
  const saved = createSequenceGame('ending-goddess', language);
  const raw = encodeSnapshot(createSnapshot(saved, { language, sound: false, guidance: true }, 'menu-summary'));
  const idb = createFakeIndexedDB(); idb.seed('pec-adventure', { stores: { walks: { current: raw } } });
  const app = entryPoint({ idb });
  context.document.activeElement = null;
  const root = new context.Element('div', { id: 'ui' }), ui = context.factory(root, app.action);
  try {
    ui.update(app.game, app.view);
    // Browsers drop focus when the initially focused New walk becomes disabled.
    if (context.document.activeElement?.disabled) context.document.activeElement = null;
    await idb.idle(); await idb.idle();
    ui.update(app.game, app.view);
    const find = selector => root.querySelector(selector);
    assert.equal(find('[data-saved-walk]').hidden, false);
    assert.equal(find('[data-saved-location]').textContent, t(language, 'Inside the cottage'));
    assert.equal(find('[data-saved-counts]').textContent, t(language, '{potatoes} of 6 potatoes · {tears} of 3 fairy tears', { potatoes: 6, tears: 3 }));
    assert.equal(find('[data-saved-next]').textContent, t(language, 'Supper is on the table.'));
    assert.equal(find('[data-action="continue"]').getAttribute('aria-describedby'), 'saved-walk-summary');
    assert.equal(find('[data-action="continue"]').classList.contains('primary'), true);
    assert.equal(find('[data-action="newWalk"]').classList.contains('secondary'), true);
    assert.equal(context.document.activeElement, find('[data-action="continue"]'));
    for (const action of ['johnStart', 'popstarTitle']) assert.equal(find(`[data-action="${action}"]`).disabled, false);
    // Counted summary and loading action share the production entry path.
    find('[data-action="continue"]').click();
    assert.equal(app.view.overlay, 'supper');
    ui.update(app.game, app.view);
    find('[data-action="story-end"]').click();
    assert.equal(app.view.overlay, 'endingChoice');
  } finally { ui.dispose(); app.dispose(); }
});

for (const language of ['en', 'cs']) test(`pause and completed Hana surfaces expose return, and the loss panel focuses Stay (${language})`, () => {
  const root = new context.Element('div', { id: 'ui' });
  const actions = [];
  const ui = context.factory(root, (...args) => actions.push(args));
  try {
    const game = createSequenceGame('serve', language);
    for (const overlay of ['pause', 'supper', 'endingChoice', 'win']) {
      game.phase = overlay === 'pause' ? 'playing' : 'won';
      ui.update(game, { overlay, story: createStory(), storage: { titleToken: '7' } });
      const button = root.querySelector(`[data-overlay="${overlay}"] [data-action="title"]`);
      assert.ok(button);
      assert.equal(button.hidden, false); assert.equal(button.disabled, false);
      button.click();
      assert.deepEqual(actions.at(-1).slice(0, 2), ['title', '7']);
    }
    ui.update(game, { overlay: 'leaveTitle', storage: { titleToken: '8', busy: true, titleReturn: { waiting: true, text: t(language, 'Finishing the save before leaving.') } } });
    assert.equal(root.querySelector('[data-action="titleConfirm"]').hidden, true);
    assert.equal(context.document.activeElement.dataset.action, 'titleCancel');
    assert.equal(root.querySelector('[data-action="titleCancel"]').disabled, false);
    ui.update(game, { overlay: 'leaveTitle', storage: { titleToken: '8', titleReturn: { waiting: false, text: 'Progress will be lost.' } } });
    assert.equal(root.querySelector('[data-action="titleConfirm"]').hidden, false);
    root.querySelector('[data-action="titleCancel"]').click();
    assert.deepEqual(actions.at(-1).slice(0, 2), ['titleCancel', '8']);
  } finally { ui.dispose(); }
});

for (const language of ['en', 'cs']) for (const conflict of [true, false]) {
  test(`kitchen reports a late ${conflict ? 'conflict' : 'save failure'} in the active scene (${language})`, async () => {
    const idb = createFakeIndexedDB();
    const game = createSequenceGame('prepare', language);
    const raw = encodeSnapshot(createSnapshot(game, { language, sound: false, guidance: true }, 'before'));
    idb.seed('pec-adventure', { stores: { walks: { current: raw } } });
    const app = entryPoint({ idb }), other = conflict ? entryPoint({ idb }) : null;
    const root = new context.Element('div', { id: 'ui' }), ui = context.factory(root, app.action);
    try {
      await idb.idle(); await idb.idle();
      app.action('continue');
      assert.equal(app.view.overlay, 'kitchen');
      if (other) {
        other.action('continue');
        other.action('story-cook', '2');
        await idb.idle(); await idb.idle();
        assert.notEqual(idb.value(), raw);
      } else idb.failNextCommit('QuotaExceededError');
      const current = idb.value();
      app.action('story-cook', '2');
      ui.update(app.game, app.view);
      const dialog = root.querySelector('[data-overlay="kitchen"]');
      const warning = dialog.querySelector('.story-error');
      assert.equal(warning.textContent, '');
      await idb.idle(); await idb.idle();
      ui.update(app.game, app.view);
      assert.equal(dialog.hidden, false);
      assert.equal(app.game.houseStep, 3);
      assert.equal(idb.value(), current);
      assert.ok(app.view.storage.status);
      assert.equal(warning.textContent, app.view.storage.status);
    } finally { ui.dispose(); app.dispose(); other?.dispose(); }
  });
}

for (const language of ['en', 'cs']) test(`the touch button distinguishes listening from answering Běla (${language})`, () => {
  const root = new context.Element('div', { id: 'ui' }), ui = context.factory(root, () => {});
  try {
    const game = createSequenceGame('fairy-birch', language);
    const nearby = { id: 'fairy-birch', name: 'Běla', type: 'fairy', learned: false };
    const check = expected => {
      ui.update(game, { nearby, overlay: null });
      const action = root.querySelector('.touch-action');
      assert.equal(action.disabled, false);
      assert.equal(action.querySelector('span').textContent, expected);
      assert.equal(action.getAttribute('aria-label'), expected);
    };
    check(language === 'en' ? 'Listen' : 'Poslouchat');
    game.pendingCalls.push('woodland');
    check(language === 'en' ? 'Answer' : 'Odpovědět');
  } finally { ui.dispose(); }
});

for (const choice of ['grove', 'nearest']) test(`map choice ${choice} leaves automatic guidance off`, async () => {
  const idb = createFakeIndexedDB(), app = entryPoint({ idb });
  const root = new context.Element('div', { id: 'ui' }), ui = context.factory(root, app.action);
  try {
    await idb.idle(); await idb.idle();
    app.action('newWalk'); await idb.idle(); await idb.idle();
    app.action('story-walk');
    app.action('guidance');
    await idb.idle(); await idb.idle();
    const previous = idb.value();
    assert.equal(JSON.parse(previous).preferences.guidance, false);
    app.action('map');
    app.action('landmark', choice);
    await idb.idle(); await idb.idle();
    assert.equal(app.view.overlay, null);
    assert.equal(app.view.guidance, false);
    assert.equal(idb.value(), previous);
    ui.update(app.game, app.view);
    assert.equal(root.querySelector('.destination').hidden, choice === 'nearest');
    assert.equal(root.querySelector('.control-legend').hidden, true);
  } finally { ui.dispose(); app.dispose(); }
});

test('only the final outlet saves the cottage, even if the player leaves between turns', async () => {
  const idb = createFakeIndexedDB();
  const game = createSequenceGame('garden-cottage', 'en');
  const raw = encodeSnapshot(createSnapshot(game, { language: 'en', sound: false, guidance: true }, 'rain'));
  idb.seed('pec-adventure', { stores: { walks: { current: raw } } });
  const app = entryPoint({ idb });
  let time = 0;
  const interact = () => {
    app.window.fire('keydown', { code: 'KeyE' });
    app.frame(time += 50);
    app.window.fire('keyup', { code: 'KeyE' });
    assert.equal(app.view.overlay, 'songs');
  };
  const move = value => app.action('gardenPuzzle', { siteId: 'cottage', action: 'move', value });
  try {
    await idb.idle(); await idb.idle();
    app.action('continue'); app.frame(time);
    interact();
    app.action('gardenPuzzle', { siteId: 'cottage', action: 'help' });
    move('can');
    assert.equal(app.game.gardenPuzzles.cottage.outlet, null);
    app.action('chooseSong', 'rain');
    move('can');
    assert.ok(app.game.activeSong);
    app.frame(time += 20000);
    assert.equal(app.view.overlay, 'songs');
    app.action('close');
    await idb.idle(); await idb.idle();
    assert.equal(idb.value(), raw);
    assert.equal(app.game.gardenWatered, false);
    const root = new context.Element('div', { id: 'ui' }), ui = context.factory(root, app.action);
    try {
      ui.update(app.game, app.view);
      assert.equal(root.querySelector('.touch-action').getAttribute('aria-label'), 'Send water');
      assert.match(root.querySelector('[data-interaction-detail]').textContent, /water/);
      assert.match(app.view.goal.label, /water/);
      assert.equal(root.querySelector('[data-map-site="cottage"] .map-site-status').textContent, 'Send water');
    } finally { ui.dispose(); }
    interact();
    move('can');
    move('spout');
    assert.equal(app.view.overlay, null);
    await idb.idle(); await idb.idle();
    const saved = JSON.parse(idb.value());
    assert.equal(saved.rainSound, 'can');
    assert.ok(saved.restoredSites.includes('cottage'));
    assert.equal(idb.count('put'), 1);
  } finally { app.dispose(); }
});
