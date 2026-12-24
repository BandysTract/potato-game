import { t } from './i18n.js';

export const COURSE = { minX: -8, maxX: 24.8, minZ: -38.4, maxZ: -32, x: 8.4, z: -35.2 };
export const TOMMY = { x: -6.7, z: -33.5 };
export const MAX_BIKE_SPEED = 5;
export const STOP_SPEED = .15;
export const STOP_DWELL = .4;
const MAX_STEP = .05;
const ACCELERATION = 12;
const COAST_DECELERATION = 8;
const BRAKE_DECELERATION = 18;
const HOP_DURATION = .55;
let nextSession = 0;

const gate = (id, number, x, z) => ({ id, number, x, z, width: 2.4, normal: { x: 1, z: 0 } });
export const LESSONS = [
  {
    titleKey: 'Stop with dignity',
    instructionKey: 'Ride through gate 1, then hold Brake while stopped inside the box.',
    reactionKey: 'Good stop. Now let’s see you steer around those potatoes.',
    start: { x: -6.7, z: -36 },
    gates: [gate('stop-gate', 1, 5, -36)],
    stopBox: { x: 22.3, z: -36, width: 4, depth: 3 },
  },
  {
    titleKey: 'The potato slalom',
    instructionKey: 'Ride through gates 1, 2, and 3 in the arrow’s direction.',
    reactionKey: 'Nicely done. Let’s try a little jump.',
    start: { x: -6.7, z: -37 },
    gates: [gate('slalom-1', 1, -1, -37), gate('slalom-2', 2, 9, -33.7), gate('slalom-3', 3, 21, -37)],
  },
  {
    titleKey: 'A very small leap',
    instructionKey: 'Ride through the approach gate and ramp, land, then brake inside the finish box.',
    reactionKey: 'Nice landing, John. You’ve earned your certificate.',
    start: { x: -6.7, z: -36 },
    gates: [gate('approach-gate', 1, 0, -36), { ...gate('ramp', 2, 12, -36), ramp: true }],
    landing: { x: 14.5, z: -36, width: 3, depth: 2.8 },
    stopBox: { x: 22.3, z: -36, width: 4, depth: 3 },
  },
];

function token(ride) { return `${ride.sessionId}:${ride.lesson}:${ride.revision}`; }
function resetLesson(game, stage, placeAtStart = true) {
  const ride = game.ride;
  if (placeAtStart) game.player = { ...LESSONS[ride.lesson].start, facing: 1, direction: 0, moving: false };
  else game.player.moving = false;
  Object.assign(ride, {
    stage, nextGate: 0, speed: 0, velocity: { x: 0, z: 0 }, dwell: 0,
    hop: null, elapsed: 0, hintKey: 'Go through gate {number} in the arrow’s direction',
    hintValues: { number: 1 }, awaitRelease: true, landingMissed: false, bumped: false,
  });
  game.interactionHeld = false;
}

export function initializeDirtbike(game) {
  game.adventure = 'john';
  game.phase = 'playing';
  game.scene = 'outdoors';
  game.ride = { sessionId: ++nextSession, revision: 0, lesson: 0, passed: 0 };
  resetLesson(game, 'briefing');
  return game;
}

// Prepared scenes use the normal constructor and the same lesson reset.
export function prepareDirtbikeLesson(game, lesson) {
  if (game.adventure !== 'john' || !Number.isInteger(lesson) || lesson < 0 || lesson > LESSONS.length) return false;
  game.ride.lesson = Math.min(lesson, LESSONS.length - 1);
  game.ride.passed = lesson;
  game.ride.revision += 1;
  resetLesson(game, lesson === LESSONS.length ? 'graduated' : 'briefing');
  return true;
}

export function startDirtbikeLesson(game, actionToken) {
  const ride = game.ride;
  if (game.adventure !== 'john' || game.phase !== 'playing' || !ride || ride.stage !== 'briefing' || actionToken !== token(ride)) return false;
  ride.revision += 1;
  resetLesson(game, 'riding');
  return true;
}

export function retryDirtbikeLesson(game, actionToken) {
  const ride = game.ride;
  if (game.adventure !== 'john' || game.phase !== 'playing' || !ride || ride.stage !== 'riding' || actionToken !== token(ride)) return false;
  ride.revision += 1;
  resetLesson(game, 'riding');
  return true;
}

export function freezeDirtbike(game) {
  if (game.adventure !== 'john' || !game.ride) return;
  if (!game.ride.hop || game.ride.hop.landed) game.ride.velocity = { x: 0, z: 0 };
  game.ride.speed = 0;
  game.ride.awaitRelease = true;
  game.player.moving = false;
  game.interactionHeld = false;
}

function inBox(point, box) {
  return Math.abs(point.x - box.x) <= box.width / 2 && Math.abs(point.z - box.z) <= box.depth / 2;
}

function crossesGate(previous, current, target) {
  const before = (previous.x - target.x) * target.normal.x + (previous.z - target.z) * target.normal.z;
  const after = (current.x - target.x) * target.normal.x + (current.z - target.z) * target.normal.z;
  if (before >= 0 || after < 0) return false;
  const fraction = -before / (after - before);
  const x = previous.x + (current.x - previous.x) * fraction - target.x;
  const z = previous.z + (current.z - previous.z) * fraction - target.z;
  return Math.abs(x * -target.normal.z + z * target.normal.x) <= target.width / 2;
}

function completeLesson(game) {
  const ride = game.ride;
  ride.passed = ride.lesson + 1;
  ride.revision += 1;
  if (ride.passed === LESSONS.length) {
    ride.stage = 'graduated';
    freezeDirtbike(game);
  } else {
    ride.lesson += 1;
    resetLesson(game, 'briefing', false);
  }
}

function setHint(ride, key, values = {}) {
  ride.hintKey = key;
  ride.hintValues = values;
}

export function stepDirtbike(game, input = {}, dt = 0, movePlayer) {
  const ride = game.ride;
  if (game.phase !== 'playing' || ride.stage !== 'riding') return game;
  const elapsed = Number.isFinite(dt) ? Math.max(0, dt) : 0;
  const seconds = Math.min(MAX_STEP, elapsed);
  if (!seconds) return game;
  game.messageTime = Math.max(0, game.messageTime - elapsed);
  if (!game.messageTime) { game.message = ''; game.messageKey = ''; game.messageValues = {}; }
  const screenX = Number.isFinite(input.x) ? input.x : 0;
  const screenY = Number.isFinite(input.y) ? input.y : 0;
  const brake = Boolean(input.interact || input.brake);
  if (ride.awaitRelease) {
    if (input.fresh) ride.awaitRelease = false;
    else {
      if (!brake && Math.hypot(screenX, screenY) <= .01) ride.awaitRelease = false;
      return game;
    }
  }
  ride.elapsed += seconds;
  game.elapsed += seconds;
  game.interactionHeld = brake;
  const magnitude = Math.max(1, Math.hypot(screenX, screenY));
  const x = screenX / magnitude, y = screenY / magnitude;
  const moving = Math.hypot(x, y) > .01;
  const desired = moving && !brake
    ? { x: (x + y) * Math.SQRT1_2 * MAX_BIKE_SPEED, z: (-x + y) * Math.SQRT1_2 * MAX_BIKE_SPEED }
    : { x: 0, z: 0 };
  const changeX = desired.x - ride.velocity.x, changeZ = desired.z - ride.velocity.z;
  const difference = Math.hypot(changeX, changeZ);
  const acceleration = brake ? BRAKE_DECELERATION : moving ? ACCELERATION : COAST_DECELERATION;
  const amount = difference ? Math.min(1, acceleration * seconds / difference) : 0;
  ride.velocity.x += changeX * amount;
  ride.velocity.z += changeZ * amount;
  const previous = { x: game.player.x, z: game.player.z };
  const dx = ride.velocity.x * seconds, dz = ride.velocity.z * seconds;
  movePlayer(game, dx, dz);
  const actualX = game.player.x - previous.x, actualZ = game.player.z - previous.z;
  ride.speed = Math.hypot(actualX, actualZ) / seconds;
  const bumped = Math.hypot(actualX - dx, actualZ - dz) > .00001;
  if (bumped) ride.velocity = { x: 0, z: 0 };
  if (bumped || ride.speed > STOP_SPEED) ride.bumped = bumped;
  if (moving && !brake) {
    if (x) game.player.facing = Math.sign(x);
    game.player.direction = y < -.1 ? (x < 0 ? 3 : 2) : (x < 0 ? 1 : 0);
  }
  const lesson = LESSONS[ride.lesson];
  const activeGate = lesson.gates[ride.nextGate];
  let startedHop = false;
  if (activeGate && crossesGate(previous, game.player, activeGate)) {
    ride.nextGate += 1;
    if (activeGate.ramp) {
      ride.hop = { elapsed: 0, duration: HOP_DURATION, progress: 0, height: 0, landed: false };
      ride.landingMissed = false;
      startedHop = true;
    }
    if (!lesson.stopBox && ride.nextGate === lesson.gates.length) {
      completeLesson(game);
      return game;
    }
  }
  if (ride.hop && !ride.hop.landed) {
    // The ramp frame starts the hop. Later active frames advance it.
    if (!startedHop) ride.hop.elapsed = Math.min(ride.hop.duration, ride.hop.elapsed + seconds);
    ride.hop.progress = ride.hop.elapsed / ride.hop.duration;
    ride.hop.height = Math.sin(ride.hop.progress * Math.PI) * .55;
    if (ride.hop.progress >= 1) {
      if (inBox(game.player, lesson.landing)) ride.hop.landed = true;
      else {
        ride.nextGate = lesson.gates.findIndex(target => target.ramp);
        ride.hop = null;
        ride.landingMissed = true;
        ride.dwell = 0;
        setHint(ride, 'The hop missed the landing area. Return to the ramp.');
        return game;
      }
    }
  }
  const gateTarget = lesson.gates[ride.nextGate];
  if (gateTarget) {
    ride.dwell = 0;
    if (gateTarget.ramp && ride.landingMissed) setHint(ride, 'The hop missed the landing area. Return to the ramp.');
    else setHint(ride, 'Go through gate {number} in the arrow’s direction', { number: gateTarget.number });
  } else if (lesson.landing && !ride.hop?.landed) {
    setHint(ride, 'Land inside the marked area');
  } else if (lesson.stopBox) {
    if (!inBox(game.player, lesson.stopBox)) {
      ride.dwell = 0;
      setHint(ride, 'Stop inside the box');
    } else if (!brake) {
      ride.dwell = 0;
      setHint(ride, 'Hold Brake to finish');
    } else if (ride.speed > STOP_SPEED) {
      ride.dwell = 0;
      setHint(ride, 'Keep holding Brake');
    } else {
      ride.dwell = Math.min(STOP_DWELL, ride.dwell + seconds);
      setHint(ride, 'Keep holding Brake');
      if (ride.dwell >= STOP_DWELL - .000001) completeLesson(game);
    }
  }
  if (ride.bumped && ride.stage === 'riding') setHint(ride, 'The bike hit an obstacle. Try another direction, or retry the lesson.');
  return game;
}

export function getDirtbikeView(game) {
  if (game.adventure !== 'john' || !game.ride) return null;
  const ride = game.ride, lesson = LESSONS[ride.lesson];
  const activeGate = lesson.gates[ride.nextGate] || null;
  const target = activeGate || (lesson.landing && !ride.hop?.landed ? lesson.landing : lesson.stopBox) || COURSE;
  const goalKey = activeGate ? activeGate.ramp ? 'The ramp' : 'Gate {number}'
    : lesson.landing && !ride.hop?.landed ? 'The landing area' : lesson.stopBox ? 'The finish box' : 'Tommy’s course';
  const goal = { x: target.x, z: target.z, type: 'course', label: t(game.language, goalKey, { number: activeGate?.number }), distance: Math.hypot(game.player.x - target.x, game.player.z - target.z) };
  return {
    token: token(ride), lesson: ride.lesson, passed: ride.passed, stage: ride.stage,
    titleKey: lesson.titleKey, instructionKey: lesson.instructionKey,
    reactionKey: ride.passed ? LESSONS[ride.passed - 1].reactionKey : '',
    hintKey: ride.hintKey, hintValues: ride.hintValues,
    gates: lesson.gates, activeGate, stopBox: lesson.stopBox || null,
    landing: lesson.landing || null, ramp: lesson.gates.find(target => target.ramp) || null,
    dwell: ride.dwell, dwellProgress: ride.dwell / STOP_DWELL, hop: ride.hop, goal,
    outsideCourse: game.player.x < COURSE.minX || game.player.x > COURSE.maxX || game.player.z < COURSE.minZ || game.player.z > COURSE.maxZ,
  };
}
