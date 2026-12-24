import test from 'node:test';
import assert from 'node:assert/strict';
import { createPerformance, advancePerformance, createPopstar } from '../src/popstar.js';
import { concertDoubles, fakeStream, deferred, flush } from './popstar-doubles.js';

const click = { isTrusted: true };
const advance = (state, seconds, volume = .005, held = false) => { for (let i = 0; i < seconds * 20; i++) advancePerformance(state, .05, volume, held); };
const tick = (concert, seconds) => { for (let i = 0; i < seconds * 20; i++) concert.tick(.05); };
async function mic() {
  const doubles = concertDoubles(), concert = createPopstar(doubles.options);
  concert.open(); concert.start('mic', click);
  const stream = fakeStream(); doubles.requests[0].resolve(stream); await flush();
  return { doubles, concert, stream };
}

test('Hana’s singer choice survives capture, pauses, and replay, and can change only before a show', async () => {
  const doubles = concertDoubles(), concert = createPopstar(doubles.options);
  concert.open(); assert.equal(concert.view().singer, 'john');
  concert.setSinger('unknown'); assert.equal(concert.view().singer, 'john');
  concert.setSinger('hana'); assert.equal(concert.view().singer, 'hana');
  concert.start('mic', click); concert.setSinger('john'); assert.equal(concert.view().singer, 'hana');
  doubles.requests[0].resolve(fakeStream()); await flush(); tick(concert, 3);
  concert.pause(); concert.setSinger('john'); assert.equal(concert.view().singer, 'hana');
  concert.start('manual', click); await flush(); tick(concert, 35);
  assert.equal(concert.view().status, 'done'); assert.equal(concert.view().singer, 'hana');
  concert.start('manual', click); await flush(); assert.equal(concert.view().singer, 'hana');
  concert.close(); concert.open(); assert.equal(concert.view().singer, 'john'); concert.dispose();
});

test('calibration rejects background, while soft voice and breaths accumulate applause in each card', () => {
  // Rejects a fixed threshold, resetting time on breaths, and applause from calibration itself.
  for (const baseline of [.002, .015, .04]) {
    const background = createPerformance('mic'); advance(background, 3, baseline); advance(background, 32, baseline);
    assert.equal(background.status, 'done'); assert.deepEqual(background.stars, [false, false, false, false]);
  }
  const voice = createPerformance('mic'); advance(voice, 3, .002);
  for (let card = 0; card < 4; card++) {
    for (let second = 0; second < 8; second++) { advance(voice, .3, .025); advance(voice, .7, .002); }
  }
  assert.deepEqual(voice.stars, [true, true, true, true]);
});

test('a 300-millisecond laugh in either of the first two count-ins gets a fresh reading before voice scoring', () => {
  // Rejects using the single peak forever, which would make later voice at the same level score zero.
  const state = createPerformance('mic');
  advance(state, 1, .005); advance(state, .3, .2); advance(state, 1.7, .005);
  assert.equal(state.status, 'countdown'); assert.equal(state.retries, 1); assert.equal(state.time, 0);
  advance(state, 3, .005); advance(state, 8, .2); assert.equal(state.stars[0], true);
  for (const firstPeak of [.02, .2]) {
    const second = createPerformance('mic');
    advance(second, 1, .002); advance(second, .1, firstPeak); advance(second, 1.9, .002);
    advance(second, 1, .002); advance(second, .3, .2); advance(second, 1.7, .002);
    assert.equal(second.status, 'countdown'); assert.equal(second.retries, 2);
    advance(second, 3, .002); advance(second, 32, .2);
    assert.equal(second.status, 'done'); assert.deepEqual(second.stars, [true, true, true, true]);
  }
});

test('band beats followed by a second-count-in burst cannot lock out later singing', () => {
  // The old one-retry cap accepted the burst as background and earned no stars.
  for (const dt of [.05, 1 / 60]) for (const duration of [.05, .3, .6]) {
    const state = createPerformance('mic');
    for (let frame = 0; frame < Math.round(9 / dt); frame++) {
      const time = frame * dt, band = frame % Math.round(.25 / dt) === 0 ? .02 : .002;
      advancePerformance(state, dt, time >= 4 && time < 4 + duration ? .2 : band, false);
    }
    assert.equal(state.status, 'playing'); assert.equal(state.retries, 2);
    for (let frame = 0; frame < Math.round(32 / dt); frame++) advancePerformance(state, dt, frame % Math.round(1 / dt) < Math.round(.4 / dt) ? .2 : .002, false);
    assert.equal(state.status, 'done'); assert.deepEqual(state.stars, [true, true, true, true]);
  }
});

test('single-note echo has at most two retries, then background stays below applause while voice can score', () => {
  // One short note every 2 seconds reproduces the rejected narrow-band speaker echo.
  for (const dt of [.05, 1 / 60]) for (const peak of [.02, .08]) for (const singing of [false, true]) {
    const state = createPerformance('mic'), period = Math.round(2 / dt), pulse = Math.round(.1 / dt);
    for (let frame = 0; frame < Math.round(41 / dt); frame++) {
      const background = frame % period < pulse ? peak : .002;
      const voice = singing && frame >= Math.round(9 / dt) && frame % period < Math.round(.6 / dt);
      advancePerformance(state, dt, voice ? peak * 2 + .02 : background, false);
      if (frame === Math.round(9 / dt) - 1) {
        assert.equal(state.status, 'playing'); assert.equal(state.retries, 2);
      }
    }
    assert.equal(state.status, 'done');
    assert.deepEqual(state.stars, Array(4).fill(singing));
  }
});

test('the repeated count-in uses a fresh peak and rejects its full background level', () => {
  // Rejects retaining an older reading after the retry.
  for (const peaks of [[.02, .2, .02], [.2, .02, .2]]) {
    const state = createPerformance('mic');
    for (const peak of peaks) { advance(state, 1, .002); advance(state, .3, peak); advance(state, 1.7, .002); }
    assert.equal(state.status, 'playing');
    assert.equal(state.retries, 2);
    assert.ok(Math.abs(state.threshold - (peaks[2] * 1.6 + .006)) < 1e-8);
    assert.deepEqual(state.calibration, []);
    advance(state, 8, peaks[2]); assert.equal(state.stars[0], false);
    for (let second = 0; second < 8; second++) { advance(state, .3, peaks[2] * 2 + .02); advance(state, .7, .002); }
    assert.equal(state.stars[1], true);
  }
});

test('a louder background during the retry never earns applause from an outdated first reading', () => {
  // Rejects using the first peak below a newer steady or typical background level.
  for (const pulsed of [false, true]) {
    const state = createPerformance('mic');
    advance(state, 1, .002); advance(state, .1, .02); advance(state, 1.9, .002);
    const background = frame => pulsed ? frame % 20 < 6 ? .2 : .04 : .05;
    for (let frame = 0; frame < 60; frame++) advancePerformance(state, .05, background(frame), false);
    if (pulsed) {
      assert.equal(state.status, 'countdown'); assert.equal(state.retries, 2);
      for (let frame = 0; frame < 60; frame++) advancePerformance(state, .05, background(frame), false);
    }
    assert.equal(state.status, 'playing');
    assert.ok(Math.abs(state.threshold - (pulsed ? .326 : .086)) < 1e-8);
    for (let frame = 0; frame < 640; frame++) advancePerformance(state, .05, background(frame), false);
    assert.equal(state.status, 'done'); assert.deepEqual(state.stars, [false, false, false, false]);
  }
});

test('quiet interruptions retry, and recurring band beats reach play within three readings', () => {
  // Rejects a .04 spike floor, unbounded retries, and applause from band peaks.
  for (const baseline of [.002, .005]) for (const burst of [.015, .025, .039, .2]) {
    const state = createPerformance('mic');
    advance(state, 1, baseline); advance(state, .3, burst); advance(state, 1.7, baseline);
    assert.equal(state.retries, 1, `${baseline} background and ${burst} interruption`);
    advance(state, 3, baseline);
    for (let card = 0; card < 4; card++) for (let second = 0; second < 8; second++) { advance(state, .3, burst); advance(state, .7, baseline); }
    assert.deepEqual(state.stars, [true, true, true, true]);
  }
  const laugh = createPerformance('mic'); advance(laugh, 1, .002);
  for (let syllable = 0; syllable < 3; syllable++) { advance(laugh, .05, .025); advance(laugh, .05, .002); }
  advance(laugh, 1.7, .002); assert.equal(laugh.retries, 1, 'Short gaps must not skip the one quiet retry.');
  for (const dt of [.05, 1 / 60]) for (const phase of [0, 1, 3]) {
    const state = createPerformance('mic'), beatFrames = Math.round(.25 / dt), pulseFrames = Math.round(.05 / dt);
    for (let frame = 0; frame < Math.round(41 / dt); frame++) {
      const volume = (frame + phase) % beatFrames < pulseFrames ? .05 : .002;
      advancePerformance(state, dt, volume, false);
      if (frame === Math.round(9 / dt) - 1) { assert.equal(state.status, 'playing'); assert.equal(state.retries, 2); }
    }
    assert.equal(state.status, 'done'); assert.deepEqual(state.stars, [false, false, false, false]);
  }
});

test('three sustained spoken bursts get a quiet retry before voice scoring', () => {
  // Rejects accepting sustained speech as the permanent background threshold.
  for (const dt of [.05, 1 / 60]) for (const volume of [.02, .1]) {
    const state = createPerformance('mic'), period = Math.round(1 / dt), spoken = Math.round(.35 / dt);
    for (let frame = 0; frame < Math.round(3 / dt); frame++) advancePerformance(state, dt, frame % period < spoken ? volume : .002, false);
    assert.equal(state.retries, 1); assert.equal(state.status, 'countdown');
    advance(state, 3, .002);
    for (let second = 0; second < 8; second++) { advance(state, .3, volume); advance(state, .7, .002); }
    assert.equal(state.stars[0], true);
  }
});

test('manual applause uses the same four 8-second cards, and a stalled frame cannot skip a lyric', () => {
  const state = createPerformance('manual'); advance(state, 3);
  advancePerformance(state, 20, 0, true); assert.equal(state.time, .05); assert.equal(state.card, 0);
  advance(state, 31.95, 0, true); assert.equal(state.status, 'done'); assert.deepEqual(state.stars, [true, true, true, true]);
});

test('microphone and audio resume are requested in the click, and only a running engine starts play', async () => {
  const doubles = concertDoubles(), concert = createPopstar(doubles.options);
  concert.open(); concert.start('mic', {}); assert.equal(doubles.requests.length, 0);
  const hold = deferred(); doubles.holdResume(hold);
  concert.start('mic', click);
  assert.deepEqual(doubles.order, ['create', 'resume', 'microphone']);
  assert.deepEqual(doubles.requests[0].constraints, { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false }, video: false });
  const stream = fakeStream(); doubles.requests[0].resolve(stream); await flush();
  assert.equal(concert.view().status, 'waiting'); tick(concert, 4); assert.equal(concert.view().status, 'waiting');
  hold.resolve(); await flush(); assert.equal(concert.view().status, 'countdown');
  const context = doubles.contexts[0], source = context.nodes.find(n => n.kind === 'microphone');
  assert.deepEqual(source.links.map(n => n.kind), ['analyser']); assert.equal(source.links[0].links.length, 0);
  concert.close(); assert.equal(stream.track.stops, 1); assert.equal(context.closed, 1);
  assert.ok(context.nodes.every(n => n.disconnected));
  const blocked = concertDoubles(), waiting = createPopstar(blocked.options); blocked.state('suspended');
  waiting.open(); waiting.start('mic', click); const unheard = fakeStream(); blocked.requests[0].resolve(unheard); await flush();
  assert.equal(waiting.view().status, 'error'); assert.equal(waiting.view().reason, 'audio'); assert.equal(unheard.track.stops, 1);
  waiting.dispose();
});

test('notes follow capped visible time even when the browser audio clock jumps ahead', async () => {
  const { doubles, concert } = await mic();
  doubles.contexts[0].currentTime = 100;
  concert.tick(20); assert.equal(concert.view().clock, .05);
  const lead = doubles.contexts[0].nodes.find(node => node.kind === 'oscillator');
  assert.ok(Math.abs(lead.frequency.value - 440 * 2 ** ((72 - 69) / 12)) < .001);
  doubles.contexts[0].currentTime = 200;
  concert.tick(.05); assert.equal(doubles.contexts[0].nodes.filter(node => node.kind === 'oscillator').length, 2);
  concert.dispose();
});

test('cancel, fallback, and replacement stop late grants and cannot revive old attempts', async () => {
  for (const transition of ['close', 'fallback', 'replace', 'hidden']) {
    const doubles = concertDoubles(), concert = createPopstar(doubles.options);
    concert.open(); concert.start('mic', click);
    if (transition === 'close') concert.close();
    if (transition === 'fallback') { concert.start('manual', click); await flush(); }
    if (transition === 'replace') { concert.close(); concert.open(); concert.start('manual', click); await flush(); }
    if (transition === 'hidden') { doubles.focus(false); concert.blur(true); }
    const before = concert.view().status, stream = fakeStream();
    doubles.requests[0].resolve(stream); await flush();
    assert.equal(stream.track.stops, 1, transition); assert.equal(concert.view().status, before, transition);
    assert.equal(doubles.contexts[0].closed, 1); concert.dispose();
  }
});

test('permission-dialog blur survives pending work, but a grant while unfocused releases capture and needs a click', async () => {
  const doubles = concertDoubles(), concert = createPopstar(doubles.options);
  concert.open(); concert.start('mic', click); doubles.focus(false); concert.blur();
  assert.equal(concert.view().status, 'waiting');
  const stream = fakeStream(); doubles.requests[0].resolve(stream); await flush();
  assert.equal(stream.track.stops, 1); assert.equal(concert.view().reason, 'allowed');
  doubles.focus(true); tick(concert, 5); assert.equal(concert.view().status, 'paused');
  concert.start('mic', click); const next = fakeStream(); doubles.requests[1].resolve(next); await flush();
  assert.equal(concert.view().status, 'countdown'); assert.equal(next.track.stops, 0); concert.dispose(); assert.equal(next.track.stops, 1);
});

test('capture granted before audio readiness is still released on blur', async () => {
  const doubles = concertDoubles(), concert = createPopstar(doubles.options), hold = deferred(); doubles.holdResume(hold);
  concert.open(); concert.start('mic', click); const stream = fakeStream(); doubles.requests[0].resolve(stream); await flush();
  doubles.focus(false); concert.blur(); assert.equal(stream.track.stops, 1);
  hold.resolve(); await flush(); assert.equal(concert.view().status, 'paused'); concert.dispose();
});

test('audio readiness is rechecked when a pending microphone grant returns, and failure can recover', async () => {
  const doubles = concertDoubles(), concert = createPopstar(doubles.options);
  concert.open(); concert.start('mic', click); await flush(); doubles.contexts[0].state = 'suspended';
  const stream = fakeStream(); doubles.requests[0].resolve(stream); await flush();
  assert.equal(concert.view().status, 'error'); assert.equal(concert.view().reason, 'audio');
  assert.equal(stream.track.stops, 1); assert.equal(doubles.contexts[0].closed, 1);
  concert.start('mic', click); const next = fakeStream(); doubles.requests[1].resolve(next); await flush();
  assert.equal(concert.view().status, 'countdown'); concert.dispose();
});

test('returning focus before a pending grant permits that attempt, and mute changes only the backing track', async () => {
  const doubles = concertDoubles(), concert = createPopstar(doubles.options);
  concert.open(); concert.start('mic', click); doubles.focus(false); concert.blur(); doubles.focus(true);
  const stream = fakeStream(); doubles.requests[0].resolve(stream); await flush();
  assert.equal(doubles.requests.length, 1); assert.equal(concert.view().status, 'countdown');
  concert.setSound(false); doubles.volume(.02); tick(concert, .1);
  assert.ok(concert.view().volume > 0); assert.equal(stream.track.stops, 0);
  assert.equal(doubles.contexts[0].nodes.find(n => n.kind === 'gain').gain.value, 0);
  concert.dispose();
});

test('track loss, mute, engine interruption, completion, and disposal release capture', async () => {
  for (const ending of ['ended', 'mute', 'audio', 'blur', 'completion', 'dispose']) {
    const { doubles, concert, stream } = await mic();
    tick(concert, 3); assert.equal(concert.view().status, 'playing');
    if (['ended', 'mute'].includes(ending)) stream.track.dispatchEvent(new Event(ending));
    if (ending === 'audio') { doubles.contexts[0].state = 'suspended'; doubles.contexts[0].onstatechange(); }
    if (ending === 'blur') { doubles.focus(false); concert.blur(); }
    if (ending === 'completion') tick(concert, 32);
    if (ending === 'dispose') concert.dispose();
    assert.equal(stream.track.stops, 1, ending); assert.equal(doubles.contexts[0].closed, ending === 'completion' ? 0 : 1, ending);
    const before = concert.view().clock; tick(concert, 3); assert.equal(concert.view().clock, before, ending);
    assert.equal(doubles.contexts[0].closed, 1, ending); concert.dispose();
  }
});

test('a click after pause reacquires capture, counts in again, and keeps the current line and earned stars', async () => {
  const { doubles, concert, stream } = await mic();
  tick(concert, 3); doubles.volume(.1); tick(concert, 10);
  assert.equal(concert.view().card, 1); assert.equal(concert.view().stars[0], true);
  concert.blur(); assert.equal(stream.track.stops, 1);
  concert.start('mic', click); doubles.focus(false); concert.blur();
  const late = fakeStream(); doubles.requests[1].resolve(late); await flush(); assert.equal(late.track.stops, 1);
  doubles.focus(true); concert.start('mic', click);
  const next = fakeStream(); doubles.requests[2].resolve(next); doubles.volume(.005); await flush();
  assert.equal(concert.view().status, 'countdown'); tick(concert, 3);
  assert.equal(concert.view().card, 1); assert.equal(concert.view().time, 0); assert.equal(concert.view().stars[0], true);
  concert.dispose(); assert.equal(next.track.stops, 1);
});

test('a failed microphone resume retains the lyric and stars for the next try', async () => {
  const { doubles, concert } = await mic(); tick(concert, 3); doubles.volume(.1); tick(concert, 10); concert.blur();
  concert.start('mic', click); doubles.requests[1].reject(Object.assign(new Error('Busy'), { name: 'NotReadableError' })); await flush();
  assert.equal(concert.view().status, 'error'); assert.equal(concert.view().stars[0], true);
  concert.start('mic', click); const next = fakeStream(); doubles.requests[2].resolve(next); doubles.volume(.005); await flush(); tick(concert, 3);
  assert.equal(concert.view().card, 1); assert.equal(concert.view().stars[0], true); concert.dispose();
});

test('sound changes recalibrate a microphone lyric against speaker leakage and preserve existing applause', async () => {
  const doubles = concertDoubles();
  const base = doubles.options.createContext;
  doubles.options.createContext = () => {
    const context = base(), analyse = context.createAnalyser;
    context.createAnalyser = () => {
      const node = analyse();
      node.getFloatTimeDomainData = array => array.fill(.005 + (context.nodes.find(n => n.kind === 'gain').gain.value ? .035 : 0));
      return node;
    };
    return context;
  };
  const concert = createPopstar(doubles.options); concert.setSound(false); concert.open(); concert.start('mic', click);
  const stream = fakeStream(); doubles.requests[0].resolve(stream); await flush(); tick(concert, 3); tick(concert, 1);
  assert.equal(concert.view().status, 'playing');
  concert.setSound(true); assert.equal(concert.view().status, 'countdown'); assert.equal(concert.view().card, 0); assert.equal(stream.track.stops, 0);
  tick(concert, 3); tick(concert, 8); assert.equal(concert.view().stars[0], false);
  concert.setSound(false); assert.equal(concert.view().status, 'countdown'); assert.equal(concert.view().card, 1);
  concert.dispose();
});

test('sound changes discard pending retry samples before measuring the new background', async () => {
  const { doubles, concert, stream } = await mic();
  doubles.volume(.002); tick(concert, 1); doubles.volume(.02); tick(concert, .3); doubles.volume(.002); tick(concert, 1.7);
  assert.equal(concert.view().retries, 1);
  tick(concert, 1); doubles.volume(.2); tick(concert, .1);
  assert.ok(concert.view().calibration.some(volume => volume > .19));
  concert.setSound(false);
  assert.deepEqual(concert.view().calibration, []); assert.equal(concert.view().retries, 0);
  doubles.volume(.04); tick(concert, 3);
  assert.equal(concert.view().status, 'playing'); assert.ok(Math.abs(concert.view().threshold - .07) < .000001);
  tick(concert, 32); assert.deepEqual(concert.view().stars, [false, false, false, false]);
  assert.equal(stream.track.stops, 1); concert.dispose();
});

test('runtime audio interruption has its own reason in both modes', async () => {
  for (const mode of ['manual', 'mic']) {
    const doubles = concertDoubles(), concert = createPopstar(doubles.options); concert.open(); concert.start(mode, click);
    if (mode === 'mic') doubles.requests[0].resolve(fakeStream()); await flush(); tick(concert, 3);
    doubles.contexts[0].state = 'suspended'; doubles.contexts[0].onstatechange();
    assert.equal(concert.view().status, 'paused'); assert.equal(concert.view().reason, 'interrupted'); concert.dispose();
  }
});

test('denial, missing devices, and audio failure recover without blocking manual play or leaking late tracks', async () => {
  for (const [name, reason] of [['NotAllowedError', 'blocked'], ['NotFoundError', 'missing'], ['NotReadableError', 'device'], ['NotSupportedError', 'unsupported']]) {
    const doubles = concertDoubles(), concert = createPopstar(doubles.options); concert.open(); concert.start('mic', click);
    doubles.requests[0].reject(Object.assign(new Error('failure'), { name })); await flush();
    assert.equal(concert.view().reason, reason); assert.equal(doubles.contexts[0].closed, 1);
    concert.blur(); assert.equal(concert.view().reason, reason, 'Focus changes retain the actionable error.');
    doubles.audioError(true); concert.start('manual', click); await flush();
    assert.equal(concert.view().status, 'countdown'); tick(concert, 35); assert.equal(concert.view().status, 'done'); concert.dispose();
  }
  const doubles = concertDoubles(), concert = createPopstar(doubles.options); doubles.audioError(true);
  concert.open(); concert.start('mic', click); const stream = fakeStream(); doubles.requests[0].resolve(stream); await flush();
  assert.equal(stream.track.stops, 1); assert.equal(concert.view().reason, 'audio');
});

test('Space suppresses repeats and keyup through completion and exit, while clearing applause on language or blur', async () => {
  // Rejects blocking native Space only during play, which clicks a curtain-call button on release.
  const doubles = concertDoubles(), concert = createPopstar(doubles.options);
  concert.open(); concert.start('manual', click); await flush(); tick(concert, 3);
  const key = (down, repeat = false, active = true) => {
    const event = { code: 'Space', repeat, preventDefault() { this.prevented = true; } };
    concert.key(event, down, active); return event;
  };
  assert.equal(key(true).prevented, true); assert.equal(concert.view().held, true);
  concert.releaseHeld(); assert.equal(concert.view().held, false);
  key(true, true); assert.equal(concert.view().held, false);
  key(false); key(true); tick(concert, 32); assert.equal(concert.view().status, 'done');
  assert.equal(key(true, true).prevented, true); assert.equal(key(false).prevented, true); assert.equal(key(false).prevented, undefined);
  concert.start('manual', click); await flush(); tick(concert, 3); key(true); concert.close();
  assert.equal(key(false, false, false).prevented, true); concert.dispose();
});
