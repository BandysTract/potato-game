// The concert owns no DOM nodes, saved progress, recordings, or network output.
export const LYRIC_CARDS = [
  { lyric: 'Pec by day, pop star by night.', cs: 'Ve dne Pec, v noci popová hvězda.', cue: ['Sing brightly, then turn to the crowd.', 'Zpívej vesele a otoč se k publiku.'] },
  { lyric: 'Blonde wig on, I’m stealing the light.', cs: 'S blond parukou mi patří světla.', cue: ['Put on the wig and put a hand on your heart.', 'Nasaď si paruku a dej si ruku na srdce.'] },
  { lyric: 'Six potatoes, one sold-out show.', cs: 'Šest brambor, vyprodaný sál.', cue: ['Sing the chorus as big as you can.', 'Zazpívej refrén co nejvelkolepěji.'] },
  { lyric: 'Hana, you’re my favorite place to go.', cs: 'Hano, nejradši se vracím k tobě.', cue: ['Hold the last note and point at Hana.', 'Podrž poslední tón a ukaž na Hanu.'] },
];

export const HANA_LYRIC_CARDS = LYRIC_CARDS.map((card, index) => index === 3 ? {
  lyric: 'John, you’re my favorite place to go.', cs: 'Johne, nejradši se vracím k tobě.',
  cue: ['Hold the last note and point at John.', 'Podrž poslední tón a ukaž na Johna.'],
} : card);

export const CURTAIN_SECONDS = 3;
export const JUDGE_REVEAL_SECONDS = .8;
export const judgeRevealed = (view, reducedMotion) => view.status === 'done' && (reducedMotion || view.curtainTime >= JUDGE_REVEAL_SECONDS);

export function createPerformance(mode) {
  return { mode, status: 'countdown', time: 0, clock: 0, card: 0, applause: [0, 0, 0, 0], stars: [false, false, false, false], cheer: 0, volume: 0, threshold: .012, calibration: [], retries: 0 };
}

export function advancePerformance(state, elapsed, volume, held) {
  if (!['countdown', 'playing'].includes(state.status)) return;
  const dt = Math.max(0, Math.min(.05, elapsed));
  if (!dt) return;
  state.clock += dt;
  state.time += dt;
  state.volume = volume;
  state.cheer = Math.max(0, state.cheer - dt);
  if (state.status === 'countdown') {
    if (state.mode === 'mic') state.calibration.push(volume);
    if (state.time + 1e-8 < 3) return;
    if (state.mode === 'mic') {
      const levels = state.calibration.sort((a, b) => a - b);
      const peak = levels.at(-1) || 0;
      const typical = levels[Math.floor(levels.length / 2)] || 0;
      const spikeLevel = Math.max(.012, typical * 3);
      // Give a burst in either reading a fresh count-in, without an endless echo loop.
      if (state.retries < 2 && peak + 1e-8 >= spikeLevel) {
        state.retries += 1;
        state.calibration = [];
        state.time = 0;
        return;
      }
      state.threshold = Math.max(.012, peak * 1.6 + .006);
      state.calibration = [];
    }
    state.status = 'playing';
    state.time = 0;
    return;
  }
  if (state.mode === 'manual' ? held : volume > state.threshold) state.applause[state.card] += dt;
  if (!state.stars[state.card] && state.applause[state.card] + 1e-8 >= 2) {
    state.stars[state.card] = true;
    state.cheer = .75;
  }
  if (state.time + 1e-8 < 8) return;
  state.time = 0;
  if (state.card === 3) state.status = 'done';
  else state.card += 1;
}

const melody = [72, 76, 79, 76, 74, 79, 81, 79, 76, 72, 74, 76, 79, 76, 74, 71,
  72, 76, 79, 84, 83, 79, 81, 79, 76, 74, 72, 76, 74, 71, 72, 79];
const stopStream = stream => stream?.getTracks().forEach(track => track.stop());

export function createPopstar({
  createContext = () => new (globalThis.AudioContext || globalThis.webkitAudioContext)(),
  getMicrophone = constraints => navigator.mediaDevices.getUserMedia(constraints),
  focused = () => !document.hidden && document.hasFocus(),
  onChange = () => {},
} = {}) {
  let state = { status: 'closed', mode: null }, serial = 0, attempt = 0, resource = null, sound = true, singer = 'john';
  const held = new Set();
  // This latch outlives a card, completion, and even an exit until keyup.
  let spaceCaught = false;
  function stopCapture(engine) {
    for (const [track, handler] of engine.listeners) {
      track.removeEventListener('ended', handler);
      track.removeEventListener('mute', handler);
    }
    engine.listeners = [];
    stopStream(engine.stream);
    engine.source?.disconnect(); engine.analyser?.disconnect();
    engine.stream = engine.source = engine.analyser = engine.buffer = null;
  }
  function release() {
    attempt += 1;
    held.clear();
    const old = resource;
    resource = null;
    if (!old) return;
    stopCapture(old);
    old.context.onstatechange = null;
    for (const oscillator of old.notes) { try { oscillator.stop(); } catch {} oscillator.onended?.(); }
    old.master?.disconnect();
    try { Promise.resolve(old.context.close()).catch(() => {}); } catch {}
  }
  function pause(reason = 'paused') {
    if (!['waiting', 'countdown', 'playing'].includes(state.status)) return;
    release();
    state = { ...state, status: 'paused', reason, volume: 0 };
    onChange();
  }
  function fail(reason) {
    release();
    state = { ...state, status: 'error', reason, volume: 0 };
    onChange();
  }
  function begin(mode, event) {
    if (!event?.isTrusted || !focused() || state.status === 'closed') return;
    // A pause retries the current line after calibration and keeps earned applause.
    const resume = ['paused', 'error'].includes(state.status) && state.mode === mode && state.stars
      ? { card: state.card, stars: [...state.stars], applause: [...state.applause] } : null;
    release();
    const identity = attempt;
    state = { ...resume, status: 'waiting', mode, reason: '' };
    let engine, ready;
    // Both browser requests happen in the click, before any await or promise callback.
    try {
      const context = createContext();
      engine = { context, notes: new Set(), listeners: [], step: -1 };
      resource = engine;
      ready = Promise.resolve(context.resume()).then(() => {
        if (context.state !== 'running') throw new Error('audio');
      });
    } catch { ready = Promise.reject(new Error('audio')); }
    let microphone = Promise.resolve(null);
    if (mode === 'mic') {
      try {
        microphone = Promise.resolve(getMicrophone({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false }, video: false })).then(stream => {
          if (!engine) { stopStream(stream); throw new Error('audio'); }
          if (identity !== attempt || !focused()) {
            stopStream(stream);
            if (identity === attempt) pause('allowed');
            return null;
          }
          engine.stream = stream;
          for (const track of stream.getTracks()) {
            const lost = () => { if (identity === attempt) pause('lost'); };
            track.addEventListener('ended', lost); track.addEventListener('mute', lost);
            engine.listeners.push([track, lost]);
          }
          if (!stream.getAudioTracks().length || stream.getAudioTracks().some(track => track.muted || track.readyState === 'ended')) pause('lost');
          return stream;
        });
      } catch (error) { microphone = Promise.reject(error); }
    }
    onChange();
    Promise.all([ready, microphone]).then(([, stream]) => {
      if (identity !== attempt) return;
      if (!focused()) { pause(mode === 'mic' ? 'allowed' : 'paused'); return; }
      if (mode === 'mic' && !stream) return;
      if (engine.context.state !== 'running') throw new Error('audio');
      engine.master = engine.context.createGain();
      engine.master.gain.value = sound ? .13 : 0;
      engine.master.connect(engine.context.destination);
      engine.context.onstatechange = () => {
        if (identity === attempt && engine.context.state !== 'running') {
          if (state.status === 'done') release();
          else pause('interrupted');
        }
      };
      if (stream) {
        engine.source = engine.context.createMediaStreamSource(stream);
        engine.analyser = engine.context.createAnalyser();
        engine.analyser.fftSize = 2048;
        engine.buffer = new Float32Array(engine.analyser.fftSize);
        // Deliberately no connection from microphone/analyser to speaker output.
        engine.source.connect(engine.analyser);
      }
      state = { ...createPerformance(mode), ...resume };
      onChange();
    }).catch(error => {
      if (identity !== attempt) return;
      if (mode === 'manual') {
        release(); state = { ...createPerformance(mode), ...resume, reason: 'silent' }; onChange();
      } else fail(error.message === 'audio' || !engine ? 'audio' : error.name === 'NotAllowedError' || error.name === 'SecurityError' ? 'blocked' : error.name === 'NotFoundError' ? 'missing' : error.name === 'NotSupportedError' ? 'unsupported' : 'device');
    });
  }
  function note(pitch, bass = false) {
    const engine = resource, context = engine.context;
    const oscillator = context.createOscillator(), gain = context.createGain();
    oscillator.type = bass ? 'triangle' : 'square';
    oscillator.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    const now = context.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(bass ? .6 : .35, now + .008);
    gain.gain.exponentialRampToValueAtTime(.001, now + .17);
    oscillator.connect(gain); gain.connect(engine.master);
    engine.notes.add(oscillator);
    oscillator.onended = () => { engine.notes.delete(oscillator); oscillator.disconnect(); gain.disconnect(); };
    oscillator.start(now); oscillator.stop(now + .18);
  }
  return {
    open() { release(); serial += 1; singer = 'john'; state = { status: 'intro', mode: null }; },
    close() { release(); state = { status: 'closed', mode: null }; },
    start: begin,
    setSinger(next) {
      if (state.status !== 'intro' || !['john', 'hana'].includes(next) || singer === next) return;
      singer = next;
      onChange();
    },
    switchSinger() {
      if (state.status !== 'done') return;
      release(); serial += 1;
      singer = singer === 'john' ? 'hana' : 'john';
      state = { status: 'intro', mode: null, switched: true };
      onChange();
    },
    pause,
    blur(hidden = false) {
      held.clear();
      if (state.status === 'done') { release(); return; }
      if (state.status === 'waiting' && !hidden && !resource?.stream) return;
      pause();
    },
    releaseHeld() { held.clear(); },
    hold(source, down) { if (state.status === 'playing' && state.mode === 'manual') { if (down) held.add(source); else held.delete(source); } },
    key(event, down, active) {
      if (event.code !== 'Space') return false;
      const playing = active && state.status === 'playing' && state.mode === 'manual';
      if (!playing && !spaceCaught) return false;
      event.preventDefault();
      if (down) {
        spaceCaught = true;
        if (!event.repeat && playing) held.add('space');
      } else { spaceCaught = false; held.delete('space'); }
      return true;
    },
    setSound(next) {
      if (sound === next) return;
      sound = next;
      if (resource?.master) resource.master.gain.value = next ? .13 : 0;
      if (state.mode === 'mic' && ['countdown', 'playing'].includes(state.status)) {
        state = { ...state, status: 'countdown', time: 0, calibration: [], retries: 0 };
        held.clear();
        onChange();
      }
    },
    tick(elapsed) {
      if (state.status === 'done') {
        if (!focused()) { release(); return; }
        if (state.curtainTime >= CURTAIN_SECONDS) return;
        state.curtainTime = Math.min(CURTAIN_SECONDS, state.curtainTime + Math.max(0, Math.min(.05, elapsed)));
        if (state.curtainTime + 1e-8 >= CURTAIN_SECONDS) {
          state.curtainTime = CURTAIN_SECONDS; release();
        } else if (resource?.master && sound) {
          const beat = Math.floor(state.curtainTime * 4);
          if (beat !== resource.step && beat < 8) {
            resource.step = beat;
            note([72, 76, 79, 84, 79, 83, 84, 84][beat]);
            if (beat === 0 || beat === 6) note(48, true);
          }
        }
        return;
      }
      if (!['countdown', 'playing'].includes(state.status)) return;
      if (!focused()) { pause(); return; }
      let volume = 0;
      if (resource?.analyser) {
        resource.analyser.getFloatTimeDomainData(resource.buffer);
        volume = Math.sqrt(resource.buffer.reduce((sum, value) => sum + value * value, 0) / resource.buffer.length);
      }
      advancePerformance(state, elapsed, volume, held.size > 0);
      if (state.status === 'done') {
        held.clear(); state.volume = 0; state.cheer = 0; state.curtainTime = 0;
        if (resource) { stopCapture(resource); resource.step = -1; }
      }
      else if (resource?.master && sound) {
        const beat = Math.floor(state.clock * 4);
        if (beat !== resource.step) {
          resource.step = beat;
          note(melody[beat % melody.length]);
          if (beat % 2 === 0) note([48, 53, 57, 55][Math.floor(beat / 8) % 4], true);
        }
      }
    },
    view() { return { ...state, singer, token: `${serial}:${attempt}`, held: held.size > 0, sound }; },
    dispose() { release(); state = { status: 'closed', mode: null }; spaceCaught = false; },
  };
}
