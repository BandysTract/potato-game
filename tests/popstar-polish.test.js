import test from 'node:test';
import assert from 'node:assert/strict';
import { createPopstar } from '../src/popstar.js';
import { drawPopstarStage } from '../src/popstar-stage.js';
import { concertDoubles, fakeStream, flush } from './popstar-doubles.js';
const click = { isTrusted: true };
const tick = (concert, seconds) => { for (let n = 0; n < seconds * 20; n++) concert.tick(.05); };
async function finish(mode = 'mic') {
  const doubles = concertDoubles(), concert = createPopstar(doubles.options), stream = fakeStream();
  concert.open(); concert.start(mode, click);
  if (mode === 'mic') doubles.requests[0].resolve(stream);
  await flush(); tick(concert, 3); doubles.volume(.1); concert.hold('test', true); tick(concert, 32);
  return { doubles, concert, stream };
}

test('curtain call releases capture immediately, animates without scoring, and closes the existing output within 3 seconds', async () => {
  // Rejects the old frozen finish, capture retained for the flourish, and a never-ending audio tail.
  const { doubles, concert, stream } = await finish();
  try {
    const engine = doubles.contexts[0], before = concert.view();
    assert.equal(before.status, 'done'); assert.equal(stream.track.stops, 1);
    assert.ok(engine.nodes.filter(n => ['microphone', 'analyser'].includes(n.kind)).every(n => n.disconnected));
    assert.equal(engine.closed, 0, 'Only output remains for the finishing flourish.');
    const notes = engine.nodes.filter(n => n.kind === 'oscillator').length;
    tick(concert, .5);
    assert.ok(concert.view().curtainTime >= .49);
    assert.equal(concert.view().clock, before.clock); assert.equal(concert.view().time, before.time);
    assert.deepEqual(concert.view().stars, before.stars); assert.deepEqual(concert.view().applause, before.applause);
    assert.ok(engine.nodes.filter(n => n.kind === 'oscillator').length > notes);
    assert.equal(doubles.requests.length, 1); assert.equal(doubles.contexts.length, 1);
    tick(concert, 3); assert.equal(concert.view().curtainTime, 3); assert.equal(engine.closed, 1);
    tick(concert, 3); assert.equal(concert.view().curtainTime, 3); assert.equal(engine.closed, 1);
  } finally { concert.dispose(); }
});

for (const end of ['blur', 'close', 'dispose', 'replay', 'switch', 'interruption']) test(`curtain-call output stops on ${end} and never reacquires capture by itself`, async () => {
  const { doubles, concert, stream } = await finish();
  try {
    tick(concert, .25); const engine = doubles.contexts[0];
    assert.equal(engine.closed, 0, 'Exercise a live flourish before interrupting it.');
    if (end === 'blur') { doubles.focus(false); concert.blur(); }
    if (end === 'close') concert.close();
    if (end === 'dispose') concert.dispose();
    if (end === 'replay') { concert.start('manual', click); await flush(); }
    if (end === 'switch') concert.switchSinger();
    if (end === 'interruption') { engine.state = 'suspended'; engine.onstatechange(); }
    assert.equal(engine.closed, 1); assert.equal(stream.track.stops, 1); assert.equal(doubles.requests.length, 1);
    if (['blur', 'interruption'].includes(end)) {
      assert.equal(concert.view().status, 'done');
      doubles.focus(true); tick(concert, 4); assert.equal(doubles.contexts.length, 1);
    }
  } finally { concert.dispose(); }
});

test('switch singer returns to setup with the opposite singer, fresh actions, and no implicit microphone choice', async () => {
  const { doubles, concert } = await finish('manual');
  try {
    const before = concert.view(); concert.setSound(false); concert.switchSinger();
    const setup = concert.view();
    assert.equal(setup.status, 'intro'); assert.equal(setup.singer, 'hana'); assert.equal(setup.sound, false);
    assert.notEqual(setup.token, before.token); assert.equal(setup.mode, null); assert.equal(setup.held, false);
    assert.equal(doubles.requests.length, 0); assert.equal(doubles.contexts.length, 1);
    concert.switchSinger(); assert.equal(concert.view().singer, 'hana', 'The action only works at completion.');
    concert.start('manual', click); await flush(); tick(concert, 35); concert.switchSinger();
    assert.equal(concert.view().singer, 'john');
  } finally { concert.dispose(); }
});

test('a muted ending creates no flourish notes and unavailable audio still reaches a settled curtain call', async () => {
  for (const unavailable of [false, true]) {
    const doubles = concertDoubles(), concert = createPopstar(doubles.options);
    doubles.audioError(unavailable); concert.open(); concert.setSound(false); concert.start('manual', click); await flush();
    tick(concert, 35); assert.equal(concert.view().status, 'done'); tick(concert, 4);
    assert.equal(concert.view().curtainTime, 3);
    assert.equal(doubles.contexts.flatMap(c => c.nodes).filter(n => n.kind === 'oscillator').length, 0);
    concert.dispose();
  }
});

function paint(view, reduced = false) {
  const calls = [], c = { fillStyle: '', fillRect(...args) { calls.push(['rect', this.fillStyle, ...args]); }, beginPath() {}, lineTo() {}, moveTo() {}, closePath() {}, fill() {}, save() {}, restore() {}, translate(...args) { calls.push(['translate', ...args]); }, fillText(text) { calls.push(['text', text]); } };
  drawPopstarStage({ getContext: () => c }, view, reduced); return calls;
}
test('the wig stays off its stand while a later lyric recalibrates or recovers', () => {
  const stand = calls => calls.some(c => c[0] === 'rect' && c[1] === '#b4a4cb' && c[2] === 219);
  assert.equal(stand(paint({ status: 'intro', singer: 'john' })), true);
  for (const status of ['countdown', 'paused', 'error', 'waiting']) {
    assert.equal(stand(paint({ status, singer: 'john', card: 2, time: 0, clock: 0 })), false, status);
  }
});

test('the judge, confetti, and bow follow the bounded curtain clock, with an immediate still result under reduced motion', () => {
  const base = { status: 'done', singer: 'hana', card: 3, clock: 35, curtainTime: 0 };
  const start = paint(base), reveal = paint({ ...base, curtainTime: 1 }), settled = paint({ ...base, curtainTime: 3 });
  assert.ok(!start.some(c => c.includes('MILEY CYRUS')));
  assert.ok(reveal.some(c => c.includes('MILEY CYRUS'))); assert.notDeepEqual(start, reveal); assert.notDeepEqual(reveal, settled);
  const reduced = paint(base, true); assert.ok(reduced.some(c => c.includes('MILEY CYRUS')));
  assert.deepEqual(reduced, paint({ ...base, curtainTime: 2 }, true));
});
