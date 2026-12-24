import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createGame, createJohnGame, step } from '../src/game.js';
import { getDirtbikeView, startDirtbikeLesson, retryDirtbikeLesson, prepareDirtbikeLesson } from '../src/dirtbike.js';

// Use the existing small DOM. Actual art, layout, and touch are browser checks.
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

for (const language of ['en', 'cs']) test(`leaving the real course shows a return arrow with guidance off, then retry hides it (${language})`, () => {
  const root = new context.Element('div', { id: 'ui' }), ui = context.factory(root, () => {});
  const game = createJohnGame(language);
  startDirtbikeLesson(game, getDirtbikeView(game).token);
  step(game, {}, .05);
  const draw = () => ui.update(game, { overlay: null, storage: {}, guidance: false });
  try {
    draw();
    assert.equal(root.querySelector('[data-john-return]').hidden, true);
    for (let i = 0; i < 200 && game.player.x < 26; i++) step(game, { x: Math.SQRT1_2, y: Math.SQRT1_2 }, .05);
    assert.equal(getDirtbikeView(game).outsideCourse, true);
    draw();
    assert.equal(root.querySelector('[data-john-return]').hidden, false);
    const angle = Number(root.querySelector('[data-john-return-arrow]').style.transform.match(/rotate\((.+)rad\)/)[1]);
    assert.ok(Number.isFinite(angle) && Math.cos(angle) < 0, 'The arrow points back toward the course on the left.');
    retryDirtbikeLesson(game, getDirtbikeView(game).token); draw();
    assert.equal(root.querySelector('[data-john-return]').hidden, true);
  } finally { ui.dispose(); }
});

for (const language of ['en', 'cs']) test(`new John sessions focus Start and Ride again after leaving through Back (${language})`, () => {
  // Rejects remembering the secondary action across sessions, which makes Enter leave again.
  context.document.activeElement = null;
  const root = new context.Element('div', { id: 'ui' }), ui = context.factory(root, () => {});
  const draw = (game, overlay) => ui.update(game, { overlay, storage: {} });
  try {
    const first = createJohnGame(language);
    draw(first, 'johnBriefing');
    root.querySelector('[data-overlay="johnBriefing"] [data-action="johnTitle"]').focus();
    draw(createGame(language), 'intro');
    const next = createJohnGame(language);
    draw(next, 'johnBriefing');
    assert.equal(context.document.activeElement.dataset.action, 'johnLessonStart');
    prepareDirtbikeLesson(next, 3);
    draw(next, 'johnGraduation');
    root.querySelector('[data-overlay="johnGraduation"] [data-action="johnTitle"]').focus();
    draw(createGame(language), 'intro');
    const replay = createJohnGame(language);
    prepareDirtbikeLesson(replay, 3);
    draw(replay, 'johnGraduation');
    assert.equal(context.document.activeElement.dataset.action, 'johnAgain');
  } finally { ui.dispose(); }
});

test('the John lesson replacement note has explicit Czech copy', () => {
  assert.equal(bindings.t('cs', 'Choosing another lesson replaces the current ride.'), 'Výběr jiné lekce nahradí současnou jízdu.');
});

test('John’s title portrait keeps the proportions of its half of the portrait sheet', () => {
  const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
  const rule = css.match(/\.john-title-portrait\s*\{([^}]+)\}/)[1];
  const width = Number(rule.match(/\bwidth:\s*(\d+)px/)[1]);
  const height = Number(rule.match(/\bheight:\s*(\d+)px/)[1]);
  const sheet = readFileSync(new URL('../public/assets/characters/portraits.png', import.meta.url));
  const portraitRatio = (sheet.readUInt32BE(16) / 2) / sheet.readUInt32BE(20);
  assert.equal(width / height, portraitRatio, 'John’s portrait must not be stretched');
});
