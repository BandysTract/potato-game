import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createGame, startGame } from '../src/game.js';
import { createPopstar } from '../src/popstar.js';
import { popstarText } from '../src/popstar-ui.js';
import { concertDoubles, fakeStream, flush } from './popstar-doubles.js';

// Reuse the existing small DOM. Real keyboard defaults, layout, and paint are browser checks.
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
context.Element.prototype.getContext = () => null;
runInNewContext(source.replace(imports, '').replace(/^export /gm, '') + '\nglobalThis.factory = createUI;', context);
const click = { isTrusted: true };
const tick = (concert, seconds) => { for (let n = 0; n < seconds * 20; n++) concert.tick(.05); };
function fixture(language) {
  context.document.activeElement = null;
  const root = new context.Element('div', { id: 'ui' }), ui = context.factory(root, () => {});
  const doubles = concertDoubles(), concert = createPopstar(doubles.options), game = startGame(createGame(language));
  concert.open();
  const draw = (overrides = {}) => ui.update(game, { overlay: 'popstar', popstar: { ...concert.view(), ...overrides }, storage: {} });
  draw();
  return { root, ui, doubles, concert, draw, dispose() { concert.dispose(); ui.dispose(); } };
}

for (const reason of ['paused', 'allowed']) test(`Czech recovery addresses either singer without a gendered ready adjective (${reason})`, async () => {
  for (const singer of ['hana', 'john']) {
    const f = fixture('cs');
    try {
      f.concert.setSinger(singer); f.concert.start('mic', click);
      if (reason === 'allowed') f.doubles.focus(false);
      f.doubles.requests[0].resolve(fakeStream()); await flush();
      if (reason === 'paused') { tick(f.concert, 1); f.concert.blur(); }
      f.draw();
      assert.equal(f.concert.view().status, 'paused');
      assert.equal(f.concert.view().reason, reason);
      const message = f.root.querySelector('[data-popstar-message]').textContent;
      assert.equal(message, reason === 'allowed'
        ? 'Mikrofon byl povolen. Začni, až budeš chtít. Do té doby je mikrofon vypnutý.'
        : 'Koncert je pozastavený. Mikrofon je vypnutý. Zvol „Zpívat s mikrofonem“, až budeš chtít začít.');
    } finally { f.dispose(); }
  }
});

test('returning from the title concert restores keyboard focus after enabling its launch button', () => {
  const f = fixture('en');
  try {
    const button = f.root.querySelector('[data-action="popstarTitle"]');
    // A disabled browser button rejects focus while the hidden dialog can retain it.
    button.focus = function () { if (!this.disabled) context.document.activeElement = this; };
    const title = () => f.ui.update(createGame('en'), { overlay: 'intro', storage: { offerConcert: true, concertStartToken: 'title-2' } });
    title(); button.focus(); f.draw({ fromTitle: true });
    assert.equal(button.disabled, true);
    f.root.querySelector('[data-action="popstarBack"]').focus();
    title();
    assert.equal(context.document.activeElement, button);
  } finally { f.dispose(); }
});

for (const language of ['en', 'cs']) {
  for (const mode of ['manual', 'mic']) test(`Hana’s mystery judge stays unnamed until completion and resets for replay (${language}, ${mode})`, async () => {
    const f = fixture(language);
    const noReveal = () => {
      assert.doesNotMatch(f.root.querySelector('[data-popstar-done-title]').textContent, /Miley/);
      assert.doesNotMatch(f.root.querySelector('[data-popstar-curtain-line]').textContent, /Miley/);
      assert.doesNotMatch(f.root.querySelector('[data-popstar-judge]').textContent, /Miley/);
    };
    try {
      assert.ok(f.root.querySelector('[data-action="popstarHana"]'));
      f.concert.setSinger('hana'); f.draw(); noReveal();
      assert.equal(f.root.querySelector('[data-action="popstarHana"]').getAttribute('aria-pressed'), 'true');
      assert.equal(f.root.querySelector('[data-popstar-judge]').hidden, false);
      f.concert.start(mode, click); if (mode === 'mic') f.doubles.requests.at(-1).resolve(fakeStream()); await flush(); f.draw(); noReveal();
      tick(f.concert, 3); f.doubles.volume(.1); f.concert.hold('test', true);
      for (let card = 0; card < 4; card++) {
        f.draw(); noReveal(); assert.equal(f.root.querySelector('[data-popstar-singers]').hidden, true);
        if (mode === 'manual') assert.match(f.root.querySelector('[data-popstar-mode]').textContent, language === 'en' ? /John controls applause/ : /John ovládá potlesk/);
        if (card === 3) {
          assert.equal(f.root.querySelector('[data-popstar-lyric]').textContent, 'John, you’re my favorite place to go.');
          assert.match(f.root.querySelector('[data-popstar-cue]').textContent, language === 'en' ? /John/ : /Johna/);
        }
        tick(f.concert, 8);
      }
      f.draw(); assert.equal(f.concert.view().status, 'done');
      assert.equal(f.root.querySelector('[data-popstar-done-title]').textContent, popstarText(language, 'done'));
      tick(f.concert, 1); f.draw();
      assert.match(f.root.querySelector('[data-popstar-curtain-line]').textContent, /Miley Cyrus/);
      assert.equal(f.root.querySelector('[data-popstar-judge]').hidden, true);
      f.concert.start(mode, click); if (mode === 'mic') f.doubles.requests.at(-1).resolve(fakeStream()); await flush(); f.draw(); noReveal();
      assert.equal(f.concert.view().singer, 'hana');
    } finally { f.dispose(); }
  });

  test(`Hana’s guest is revealed even when no applause stars are earned (${language})`, async () => {
    const f = fixture(language);
    try {
      assert.ok(f.root.querySelector('[data-action="popstarHana"]'));
      f.concert.setSinger('hana'); f.concert.start('manual', click); await flush(); tick(f.concert, 36); f.draw();
      assert.deepEqual(f.concert.view().stars, [false, false, false, false]);
      assert.match(f.root.querySelector('[data-popstar-curtain-line]').textContent, /Miley Cyrus/);
    } finally { f.dispose(); }
  });

  test(`the title shortcut and concert copy identify the correct entry and return target (${language})`, () => {
    const f = fixture(language);
    try {
      const button = f.root.querySelector('[data-action="popstarTitle"]'); assert.ok(button);
      assert.equal(button.disabled, true);
      f.ui.update(createGame(language), { overlay: 'intro', storage: { offerConcert: true, concertStartToken: 'title-2' } });
      assert.equal(button.disabled, false); assert.equal(button.dataset.popstarToken, 'title-2');
      f.draw({ fromTitle: true });
      assert.equal(f.root.querySelector('[data-popstar-reveal]').textContent, language === 'en' ? 'John’s taking the stage.' : 'John přichází na pódium.');
      assert.equal(f.root.querySelector('[data-action="popstarBack"]').textContent, language === 'en' ? 'Back to the title' : 'Zpět na úvod');
      f.draw();
      assert.equal(f.root.querySelector('[data-popstar-reveal]').textContent, popstarText(language, 'reveal'));
      assert.equal(f.root.querySelector('[data-action="popstarBack"]').textContent, popstarText(language, 'back'));
    } finally { f.dispose(); }
  });

  test(`paused no-mic play focuses its own primary action and names it in the recovery message (${language})`, async () => {
    const f = fixture(language);
    try {
      f.concert.start('manual', click); await flush(); tick(f.concert, 3); f.concert.hold('test', true); tick(f.concert, 10); f.draw();
      assert.equal(f.concert.view().stars[0], true);
      f.concert.blur(); f.draw();
      assert.equal(context.document.activeElement.dataset.action, 'popstarManual');
      assert.equal(f.root.querySelector('[data-action="popstarManual"]').classList.contains('popstar-secondary'), false);
      assert.match(f.root.querySelector('[data-popstar-message]').textContent, new RegExp(popstarText(language, 'manual')));
      assert.equal(f.doubles.requests.length, 0);
    } finally { f.dispose(); }
  });

  test(`waiting and count-in keep a visible heading focused, and instructions have a live region (${language})`, async () => {
    const f = fixture(language);
    try {
      f.root.querySelector('[data-action="popstarMic"]').focus(); f.concert.start('mic', click); f.draw();
      assert.equal(context.document.activeElement.getAttribute('id'), 'popstar-title');
      f.doubles.requests[0].resolve(fakeStream()); await flush(); f.draw();
      assert.equal(context.document.activeElement.getAttribute('id'), 'popstar-title');
      assert.equal(f.root.querySelector('[data-popstar-count-copy]').getAttribute('aria-live'), 'polite');
    } finally { f.dispose(); }
  });

  test(`a repeated single-note echo leaves the retry screen and reaches microphone play (${language})`, async () => {
    const f = fixture(language);
    try {
      f.concert.start('mic', click); f.doubles.requests[0].resolve(fakeStream()); await flush();
      for (let reading = 0; reading < 3; reading++) {
        f.doubles.volume(.002); tick(f.concert, 1); f.doubles.volume(.02); tick(f.concert, .1); f.doubles.volume(.002); tick(f.concert, 1.9); f.draw();
        if (reading < 2) {
          const expected = language === 'en'
            ? ['Measuring the room again. Stay quiet until the countdown ends.', 'One final count-in. Stay quiet until the countdown ends.']
            : ['Znovu měříme hluk v místnosti. Zůstaňte potichu, dokud odpočítávání neskončí.', 'Poslední odpočítávání. Zůstaňte potichu, dokud odpočítávání neskončí.'];
          assert.equal(f.root.querySelector('[data-popstar-count-copy]').textContent, expected[reading]);
          assert.equal(f.root.querySelector('[data-popstar-count]').hidden, false);
        }
      }
      assert.equal(f.root.querySelector('[data-overlay="popstar"]').dataset.status, 'playing');
      assert.equal(f.root.querySelector('[data-popstar-count]').hidden, true);
      assert.equal(f.root.querySelector('[data-popstar-performance]').hidden, false);
      assert.equal(f.root.querySelector('[data-popstar-message]').hidden, true);
    } finally { f.dispose(); }
  });

  test(`microphone meter puts the scoring threshold halfway across and describes its side (${language})`, async () => {
    const f = fixture(language);
    try {
      f.concert.start('mic', click); f.doubles.requests[0].resolve(fakeStream()); await flush(); tick(f.concert, 3);
      for (const volume of [.01, .025]) {
        f.doubles.volume(volume); tick(f.concert, .1); f.draw();
        const view = f.concert.view(), meter = f.root.querySelector('[data-popstar-meter]');
        assert.ok(Math.abs(meter.value - Math.min(1, volume / (2 * view.threshold))) < .001);
        assert.equal(f.root.querySelector('[data-popstar-threshold]').hidden, false);
        assert.equal(meter.getAttribute('aria-valuetext'), popstarText(language, volume > view.threshold ? 'above' : 'below'));
      }
    } finally { f.dispose(); }
  });

  test(`audio interruption describes stopped sound in no-mic mode, and an unstarted pause promises no earned stars (${language})`, async () => {
    const f = fixture(language);
    try {
      f.concert.start('manual', click); await flush(); tick(f.concert, 3); f.draw();
      f.doubles.contexts[0].state = 'suspended'; f.doubles.contexts[0].onstatechange(); f.draw();
      assert.match(f.root.querySelector('[data-popstar-message]').textContent, language === 'en' ? /sound stopped/ : /Zvuk koncertu se zastavil/);
      assert.match(f.root.querySelector('[data-popstar-message]').textContent, new RegExp(popstarText(language, 'manual')));
      f.concert.close(); f.concert.open(); f.draw(); f.concert.start('mic', click); f.concert.blur(true); f.draw();
      assert.doesNotMatch(f.root.querySelector('[data-popstar-message]').textContent, language === 'en' ? /stars stay/ : /Hvězdy.*zůstanou/);
    } finally { f.dispose(); }
  });
}

for (const language of ['en', 'cs']) {
  test(`count-in previews the current lyric outside live regions, including after a pause (${language})`, async () => {
    const f = fixture(language);
    try {
      f.concert.start('mic', click); f.doubles.requests[0].resolve(fakeStream()); await flush(); f.draw();
      const preview = f.root.querySelector('[data-popstar-preview]'); assert.ok(preview);
      assert.equal(f.root.querySelector('[data-popstar-preview-lyric]').textContent, 'Pec by day, pop star by night.');
      for (let node = preview; node; node = node.parentElement) {
        assert.ok(!['polite', 'assertive'].includes(node.getAttribute('aria-live')));
        assert.notEqual(node.getAttribute('role'), 'status');
      }
      assert.match(f.root.querySelector('[data-popstar-count-copy]').textContent, language === 'en' ? /silently/ : /potichu/);
      tick(f.concert, 13); f.concert.pause(); f.concert.start('mic', click); f.doubles.requests[1].resolve(fakeStream()); await flush(); f.draw();
      assert.equal(f.root.querySelector('[data-popstar-preview-lyric]').textContent, 'Blonde wig on, I’m stealing the light.');
      assert.equal(f.root.querySelector('[data-popstar-preview-translation]').hidden, language !== 'cs');
    } finally { f.dispose(); }
  });

  test(`Hana’s curtain call keeps a stable focused heading and reveals the judge in a live region (${language})`, async () => {
    const f = fixture(language);
    try {
      f.concert.setSinger('hana'); f.concert.start('manual', click); await flush(); tick(f.concert, 35); f.draw();
      const heading = f.root.querySelector('[data-popstar-done-title]'), line = f.root.querySelector('[data-popstar-curtain-line]');
      assert.equal(heading.textContent, popstarText(language, 'done'));
      assert.equal(context.document.activeElement, heading); assert.doesNotMatch(line.textContent, /Miley/);
      assert.equal(line.getAttribute('aria-live'), 'polite');
      tick(f.concert, 1); f.draw();
      assert.equal(heading.textContent, popstarText(language, 'done')); assert.equal(context.document.activeElement, heading);
      assert.equal(line.textContent.match(/Miley Cyrus/g)?.length, 1);
      f.root.querySelector('[data-action="popstarSwitch"]').focus(); f.concert.switchSinger(); f.draw();
      assert.equal(context.document.activeElement, f.root.querySelector('[data-action="popstarJohn"]'));
      assert.equal(f.root.querySelector('[data-popstar-reveal]').textContent, popstarText(language, 'revealTitle'));
      assert.doesNotMatch(line.textContent, /Miley/);
    } finally { f.dispose(); }
  });

  for (const mode of ['manual', 'mic']) test(`star feedback is visible but automatically announced only without a microphone (${language}, ${mode})`, async () => {
    const f = fixture(language);
    try {
      f.concert.start(mode, click); if (mode === 'mic') f.doubles.requests[0].resolve(fakeStream()); await flush(); tick(f.concert, 3); f.draw();
      const earned = f.root.querySelector('[data-popstar-earned]');
      assert.equal(earned.getAttribute('aria-live'), mode === 'manual' ? 'polite' : 'off');
      f.doubles.volume(.1); f.concert.hold('test', true); tick(f.concert, 2); f.draw();
      assert.equal(earned.textContent, popstarText(language, 'earned', { n: 1 })); assert.doesNotMatch(earned.textContent, /[☆★]/);
      const text = earned.textContent; tick(f.concert, .2); f.draw(); assert.equal(earned.textContent, text);
    } finally { f.dispose(); }
  });
}

for (const language of ['en', 'cs']) {
  test(`reopening a finished show preserves return focus instead of treating it as a singer switch (${language})`, async () => {
    const f = fixture(language);
    try {
      f.concert.start('manual', click); await flush(); tick(f.concert, 35); f.draw({ fromTitle: true });
      const back = f.root.querySelector('[data-action="popstarBack"]'); back.focus();
      f.concert.close(); f.ui.update(createGame(language), { overlay: 'intro', popstar: null, storage: { offerConcert: true } });
      f.concert.open(); f.draw({ fromTitle: true });
      assert.equal(context.document.activeElement?.dataset.action, 'popstarBack');
    } finally { f.dispose(); }
  });

  test(`no-mic applause announces earned stars without an empty-star message between lines or on replay (${language})`, async () => {
    const f = fixture(language);
    try {
      f.concert.start('manual', click); await flush(); tick(f.concert, 3); f.draw();
      const earned = f.root.querySelector('[data-popstar-earned]'), announcements = [];
      for (let card = 0; card < 4; card++) {
        assert.equal(earned.textContent, '');
        f.concert.hold('test', true); tick(f.concert, 2); f.draw(); announcements.push(earned.textContent);
        tick(f.concert, 6); f.draw();
      }
      assert.deepEqual(announcements, [1, 2, 3, 4].map(n => popstarText(language, 'earned', { n })));
      f.concert.start('manual', click); await flush(); tick(f.concert, 3); f.draw(); assert.equal(earned.textContent, '');
    } finally { f.dispose(); }
  });
}
