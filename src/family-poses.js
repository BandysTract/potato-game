// The painted sheets use the same registration as the walking characters.
// A single clock lets the family answer in turn, even with sound switched off.
export const CALL_GAP = .52;

export function reaction(line) {
  const last = line.at(-1), before = line.at(-2);
  if (last === 'knock' && before === 'percy') return 'laugh';
  if (last === 'owl' && before === 'deer') return 'sleep';
  if (last === 'percy' && before === 'owl') return 'interrupt';
  if (last === 'knock' && before === 'knock') return 'double';
  if (last && last === before) return 'echo';
  return last;
}

const animals = ['fox', 'owl', 'deer', 'badger'];
const pose = (sheet, frame, extra = {}) => ({ sheet, frame, ...extra });

export const cueIndex = story => Math.min(Math.floor(story.elapsed / CALL_GAP), story.cues.length - 1);

export function currentReply(story) {
  if (story.solo === 'pet') return 'pet';
  return reaction(story.cues.length > 1 ? story.line.slice(0, cueIndex(story) + 1) : story.line);
}

export function performance({ story, overlay, game, reducedMotion }) {
  const { elapsed, cues, opening, solo } = story;
  const index = cueIndex(story);
  const age = elapsed - Math.max(0, index) * CALL_GAP;
  const live = index >= 0 && age < CALL_GAP;
  const cue = cues[index];
  const supper = overlay === 'supper', window = overlay === 'opening';
  const laughs = supper && currentReply(story) === 'laugh';
  const t = reducedMotion ? Infinity : age;
  const beat = (frames, step, still) => reducedMotion ? still : frames[Math.min(frames.length - 1, Math.floor(t / step))];
  const blink = (period, start) => !reducedMotion && (elapsed + period - start) % period < .16;
  const happy = laughs || cue === 'percy' || window && opening === 3;
  const faces = {};
  const stepPose = () => pose('walk', reducedMotion ? 3 : Math.min(5, Math.floor(t * 11)));
  if (window) {
    faces.hana = opening === 1 && (reducedMotion || t < .55) ? stepPose()
      : pose('idle', blink(4.4, 1.4) ? 1 : opening === 2 ? 2 : 0);
    const kick = reducedMotion ? 6 : [4, 6, 5, 6, 4, 5][Math.floor(t * 7) % 6];
    faces.aldo = pose('aldo', opening === 1 ? kick : opening ? 1 : 0);
    faces.percy = pose('cat', opening === 3 ? beat([0, 5, 4, 4, 5, 2], .24, 4) : blink(5.1, 2.8) ? 1 : 0);
  } else if (supper) {
    const pet = solo === 'pet';
    faces.hana = cue === 'knock' && (reducedMotion || t < .55) ? stepPose()
      : pet ? pose('pet', reducedMotion ? 6 : Math.min(9, Math.floor(t * 11)))
      : pose('sing', cue ? beat([1, 2, 3, 5, 6, 7, 8, 9, 10, 11], .1, 5) : 0);
    faces.percy = pose('cat', pet ? 1 : happy ? beat([2, 2, 1, 1, 0], .24, 1) : blink(5.1, 2.8) ? 1 : 0);
    let baby = game.singers.length ? 2 : 0;
    if (laughs) baby = beat([1, 4, 6, 5, 6, 4, 6, 5, 6], .14, 6);
    else if (cue === 'owl') baby = beat([2, 1, 0], .16, 0);
    else if (cue === 'knock') baby = beat([4, 6, 5, 4, 6, 5, 4], .13, 4);
    else if (cue) baby = beat([1, 3, 2, 5, 2], .18, 5);
    faces.aldo = pose('aldo', baby, { gaze: story.called.indexOf(cue), laughs });
    animals.forEach((id, i) => {
      const active = cue === id;
      faces[id] = pose(i, active ? beat([0, 1, 2, 3, 4, 5], .105, id === 'owl' ? 3 : 1)
        : blink(4.3 + i, 1 + .6 * i) ? 3 : 0);
    });
  } else {
    const step = game.houseStep;
    faces.hana = step === 2 ? pose('idle', blink(4.4, 1.4) ? 1 : 0)
      : pose('care', step === 3 ? beat([1, 2, 3], .22, 3) : beat([3, 2, 3], .4, 3));
    faces.john = pose('bowls', step === 2 ? 0 : step === 3 ? beat([0, 1, 2], .23, 2) : 3, { flip: step !== 3 || t < .23 });
    faces.aldo = pose('aldo', step === 2 ? 0 : step === 3 ? beat([0, 1, 3], .24, 3) : beat([3, 2, 5, 2, 5], .25, 5));
  }
  if (!faces.john) {
    faces.john = window && !opening && t < 1.2 ? pose('actions', 10)
      : pose('idle', happy ? beat([3, 3, 4, 4, 5], .18, 5) : blink(5.3, 2.4) ? 4 : 3, { flip: true });
  }
  return { faces, cue, live, index };
}

function drawEyes(context, gaze) {
  // Aldo's head is tilted. Follow each window seat along his eye line.
  for (const [x, y] of [[124, 180], [139, 167]]) {
    context.save();
    context.translate(x, y);
    context.rotate(-.64);
    context.beginPath();
    context.ellipse(0, 0, 4.7, 3.2, 0, 0, 2 * Math.PI);
    context.clip();
    context.fillStyle = '#fff0d6';
    context.fill();
    context.beginPath();
    context.arc((gaze - 1) * 1.7, -.75, 3.2, 0, 2 * Math.PI);
    context.fillStyle = '#38221d';
    context.fill();
    context.fillStyle = 'white';
    context.fillRect((gaze - 1) * 1.7, -2.5, 1.5, 1.5);
    context.restore();
  }
}

export function paintCast(cast, view) {
  const { faces, cue, live, index } = performance(view);
  if (cast.active !== (live ? index : -1)) {
    cast.active = live ? index : -1;
    for (const item of cast.buttons) item.classList.toggle('playing', live && item.dataset.value === cue);
    for (const [i, slot] of cast.slots.entries()) {
      slot.classList.toggle('playing', live && view.story.solo !== 'pet' && i === cast.slots.length - view.story.cues.length + index);
    }
  }
  if (!view.storyArt) return;
  for (const item of cast.actors) {
    const { role, canvas, node } = item;
    const { sheet, frame, flip, gaze, laughs } = faces[role];
    const poses = typeof sheet === 'number' ? view.storyArt.creatures[sheet] : view.storyArt[sheet];
    const image = poses[frame].image;
    if (item.image === image && item.gaze === gaze && item.laughs === laughs) continue;
    item.image = image;
    item.gaze = gaze;
    item.laughs = laughs;
    const context = canvas.getContext('2d');
    context.clearRect(0, 0, 384, 384);
    context.drawImage(image, 0, 0, 384, 384);
    if (gaze >= 0 && frame !== 0) drawEyes(context, gaze);
    if (role === 'john') node.classList.toggle('turn', Boolean(flip));
    node.classList.toggle('laugh', Boolean(laughs));
    node.classList.add('painted');
  }
}
