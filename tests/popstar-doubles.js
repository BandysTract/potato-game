export const flush = async () => { for (let n = 0; n < 8; n++) await Promise.resolve(); };
export function deferred() { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; }
export function fakeStream() {
  const track = new EventTarget();
  Object.assign(track, { stops: 0, muted: false, readyState: 'live', stop() { this.stops++; this.readyState = 'ended'; } });
  return { track, getTracks: () => [track], getAudioTracks: () => [track] };
}
export function concertDoubles() {
  const contexts = [], requests = [], order = [];
  let volume = .005, focused = true, contextState = 'running', audioError = false, resumeHold = null;
  function node(kind) {
    const param = { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} };
    return { kind, gain: { ...param }, frequency: { ...param }, links: [], disconnected: false, connect(other) { this.links.push(other); }, disconnect() { this.disconnected = true; }, start() {}, stop() {}, getFloatTimeDomainData(array) { array.fill(volume); } };
  }
  const options = {
    focused: () => focused,
    createContext() {
      order.push('create');
      if (audioError) throw new Error('No audio');
      const nodes = [], destination = { kind: 'speaker' };
      const make = kind => { const result = node(kind); nodes.push(result); return result; };
      const context = { state: contextState, currentTime: 0, destination, nodes, closed: 0,
        resume() { order.push('resume'); return resumeHold?.promise || Promise.resolve(); },
        close() { this.closed++; this.state = 'closed'; return Promise.resolve(); },
        createGain: () => make('gain'), createOscillator: () => make('oscillator'), createAnalyser: () => make('analyser'), createMediaStreamSource: () => make('microphone'),
      };
      contexts.push(context); return context;
    },
    getMicrophone(constraints) { order.push('microphone'); const pending = deferred(); requests.push({ ...pending, constraints }); return pending.promise; },
  };
  return { options, contexts, requests, order,
    volume(value) { volume = value; }, focus(value) { focused = value; }, audioError(value) { audioError = value; }, state(value) { contextState = value; }, holdResume(value) { resumeHold = value; },
  };
}
