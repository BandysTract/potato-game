import * as THREE from 'three';
import { BOUNDS, BROOK, CREATURES, OBSTACLES, TRAILS } from './data.js';

const clamp = (n, low = 0, high = 1) => Math.min(high, Math.max(low, n));
const between = (from, to, t) => from + (to - from) * t;
const tau = Math.PI * 2;
const segments = paths => paths.flatMap(path => path.slice(1).map((end, i) => {
  const [x, z] = path[i];
  const dx = end[0] - x, dz = end[1] - z;
  return { x, z, dx, dz, length: Math.hypot(dx, dz) };
}));
const trails = segments(TRAILS);
const brook = segments([BROOK]);
const obstacles = [
  ...OBSTACLES,
  ...CREATURES.map(({ x, z }) => ({ x, z, radius: 5 })),
];

function project(x, z, segment) {
  const { x: sx, z: sz, dx, dz, length } = segment;
  const t = clamp(((x - sx) * dx + (z - sz) * dz) / length ** 2);
  return { x: sx + t * dx, z: sz + t * dz };
}

function fawnRoute(player, dx, dz, clear, random) {
  const lead = 5.8 + random() * 1.65;
  const x = player.x + dx * lead, z = player.z + dz * lead;
  const side = random() < .5 ? 1 : -1;
  const width = 3.2 + random() * .52;
  let best = null, closest = 2.7;
  for (const trail of trails) {
    const center = project(x, z, trail);
    const distance = Math.hypot(center.x - x, center.z - z);
    if (distance >= closest || (center.x - player.x) * dx + (center.z - player.z) * dz < 4.3) continue;
    // Angle the crossing slightly so the fawn never runs straight toward the camera.
    const tx = trail.dx / trail.length, tz = trail.dz / trail.length;
    const slant = (tz + tx) * (tx - tz) < 0 ? -.34 : .34;
    const vx = (tz + tx * slant) * side * width, vz = (-tx + tz * slant) * side * width;
    if (Array.from({ length: 19 }, (_, i) => (i - 9) / 9)
      .some(t => !clear(center.x + t * vx, center.z + t * vz))) continue;
    best = { x: center.x, z: center.z, vx, vz };
    closest = distance;
  }
  return best;
}

export function createTrailLifeMotion({ trunks = [], random = Math.random } = {}) {
  let animal, previous, foxWait, fawnWait, rest;
  const clear = (x, z) => x > BOUNDS.minX + .9 && x < BOUNDS.maxX - .9
    && z > BOUNDS.minZ + .9 && z < BOUNDS.maxZ - .9
    && !obstacles.some(o => Math.hypot(x - o.x, z - o.z) < o.radius + .8)
    && !trunks.some(o => Math.hypot(x - o.x, z - o.z) < .68 + (o.width ?? 5) * .10)
    && !brook.some(segment => {
      const near = project(x, z, segment);
      return Math.hypot(x - near.x, z - near.z) < 2;
    });

  function reset() {
    animal = previous = null;
    foxWait = 1 + random() * 1.5;
    fawnWait = 9 + random() * 7;
    rest = 0;
  }
  reset();

  function update({ game, dt, enabled, frozen, reset: fresh }) {
    if (fresh) reset();
    if (!enabled) {
      if (animal) rest = 7 + random() * 6;
      animal = previous = null;
      return null;
    }
    if (frozen) return animal;
    const { player } = game;
    const dx = previous ? player.x - previous.x : 0;
    const dz = previous ? player.z - previous.z : 0;
    previous = { x: player.x, z: player.z };
    const travel = Math.hypot(dx, dz);
    const walking = player.moving && travel > .001 && travel < 1;
    const hx = walking ? dx / travel : 0, hz = walking ? dz / travel : 0;
    const step = clamp(dt, 0, .06);

    if (animal) {
      animal.age += step;
      if (animal.age >= animal.duration) {
        animal = null;
        rest = 7 + random() * 7;
        return null;
      }
      animal.opacity = clamp(Math.min(animal.age / .36, (animal.duration - animal.age) / .64));
      if (animal.kind === 'fawn') {
        const { route } = animal;
        const t = 2 * animal.age / animal.duration - 1;
        animal.x = route.x + route.vx * t;
        animal.z = route.z + route.vz * t;
        animal.phase = animal.age * 1.9;
        animal.lift = .33 * Math.max(0, Math.sin(animal.phase * tau)) ** 1.2;
      } else {
        const targetX = player.x - hx * 2.45 + hz * animal.side;
        const targetZ = player.z - hz * 2.45 - hx * animal.side;
        const ax = targetX - animal.x, az = targetZ - animal.z;
        const length = Math.hypot(ax, az);
        const pace = walking && length > .09 ? Math.min(length, 5.3 * step) : 0;
        const x = animal.x + ax * pace / (length || 1), z = animal.z + az * pace / (length || 1);
        // A sharp turn or a blocked shortcut ends the visit on clear ground.
        if (walking && (length > 5.5 || !clear(x, z) || Math.hypot(x - player.x, z - player.z) < .85)) {
          animal.duration = Math.min(animal.duration, animal.age + .52);
          animal.retiring = true;
        }
        if (pace > 0 && !animal.retiring) {
          animal.x = x;
          animal.z = z;
          animal.phase += pace * 1.05;
          if (Math.abs(ax - az) > length * .12) animal.facing = Math.sign(ax - az);
        }
        animal.sniff = between(animal.sniff, pace > 0 && !animal.retiring ? 0 : 1, clamp(step * 7));
        const bob = .06 * Math.sin(animal.phase * tau * 2);
        animal.lift = (.065 + bob) * (1 - animal.sniff);
      }
      return animal;
    }

    if (!walking) return null;
    rest = Math.max(0, rest - step);
    if (rest > 0) return null;
    if (game.potatoes.length) foxWait -= step;
    fawnWait -= step;
    const start = (kind, x, z, facing, duration, extra) => ({
      kind, x, z, facing, duration, age: 0, phase: 0, lift: 0, opacity: 0, sniff: 0, ...extra,
    });
    if (foxWait <= 0) {
      const flank = (random() < .5 ? -1 : 1) * (.8 + random() * .55);
      for (const side of [flank, -flank]) {
        const x = player.x - hx * 2.85 + hz * side, z = player.z - hz * 2.85 - hx * side;
        if (!clear(x, z)) continue;
        animal = start('fox', x, z, hx - hz < 0 ? -1 : 1, 5.5 + random() * 2.6, { side });
        foxWait = 22 + random() * 23;
        return animal;
      }
      foxWait = .65;
    }
    if (fawnWait <= 0) {
      const route = fawnRoute(player, hx, hz, clear, random);
      if (route) {
        const { x, z, vx, vz } = route;
        animal = start('fawn', x - vx, z - vz, vx - vz < 0 ? -1 : 1, 1.95 + random() * .55, { route });
        fawnWait = 14 + random() * 26;
        return animal;
      }
      fawnWait = .45;
    }
    return null;
  }

  return { update };
}

const FOX = {
  tail: 'M61 69 C43 65 34 86 13 83 Q6 81 4 78 C6 103 38 107 56 86 L69 81 Z',
  tip: 'M4 78 C11 84 19 85 28 81 Q27 89 34 89 L29 96 Q14 94 9 89 Q6 85 4 78 Z',
  body: 'M51 83 C48 69 57 59 72 61 L90 64 Q106 64 115 56 Q128 63 119 78 Q111 91 96 92 Q79 90 70 95 Q57 96 51 83 Z',
  chest: 'M119 60 Q128 67 117 82 Q104 93 86 91 Q104 87 108 73 Z',
  head: 'M108 60 Q112 49 126 48 Q140 48 146 59 Q155 64 165 66 Q163 75 151 79 Q145 84 137 81 L122 78 Q112 74 108 60 Z',
  cheek: 'M163 68 Q159 77 149 79 L146 82 L138 80 L132 81 Q125 77 120 71 Q133 76 139 71 Q150 67 163 68 Z',
  farEar: 'M132 53 Q128 42 135 28 Q147 40 145 56 Z',
  ear: 'M117 56 Q109 47 110 29 Q124 34 131 51 Z',
  innerEar: 'M117 50 Q114 43 114 35 Q124 42 125 50 Z',
};
const FAWN = {
  tail: 'M53 62 Q38 54 35 64 Q43 77 55 74 Z',
  tip: 'M36 64 Q44 67 53 67 L55 74 Q45 77 36 64 Z',
  body: 'M47 64 C52 48 77 49 92 52 Q104 53 109 40 Q114 29 128 37 Q123 56 119 69 Q114 79 100 80 Q85 74 74 80 Q55 88 47 73 Z',
  chest: 'M126 39 Q126 59 117 72 Q112 81 100 79 Q114 71 116 49 Z',
  head: 'M112 40 Q111 29 125 25 Q138 22 145 34 Q150 42 160 45 Q158 54 145 54 Q134 57 124 50 Q117 46 112 40 Z',
  cheek: 'M156 46 Q159 45 158 50 Q150 56 140 53 Q132 53 126 48 Q138 49 144 47 Q149 45 156 46 Z',
  farEar: 'M130 30 Q137 11 151 14 Q151 26 139 33 Z',
  ear: 'M117 35 Q102 30 98 13 Q114 11 127 29 Z',
  innerEar: 'M117 31 Q107 23 104 17 Q114 17 123 29 Z',
};

function paintAnimal(ctx, state) {
  const fox = state.kind === 'fox';
  const art = fox ? FOX : FAWN;
  const phase = state.phase * tau;
  ctx.clearRect(0, 0, 176, 128);
  ctx.save();
  if (state.facing < 0) { ctx.translate(176, 0); ctx.scale(-1, 1); }
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const edge = fox ? '#70452f' : '#745942';
  const warm = ctx.createLinearGradient(64, 32, 90, 98);
  warm.addColorStop(0, fox ? '#eba45e' : '#d7a268');
  warm.addColorStop(.52, fox ? '#c57539' : '#bb8556');
  warm.addColorStop(1, fox ? '#a65735' : '#946345');
  const fill = (shape, color, outline = null) => {
    const path = new Path2D(shape);
    ctx.fillStyle = color;
    ctx.fill(path);
    if (outline) {
      ctx.lineWidth = 1.15;
      ctx.strokeStyle = outline;
      ctx.stroke(path);
    }
  };
  const oval = (x, y, rx, ry, angle, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, tau);
    ctx.fill();
  };
  const line = (points, width, color) => {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    points.slice(1).forEach(point => ctx.lineTo(...point));
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  };

  function leg(front, far) {
    const hipX = (front ? 112 : 64) + (far ? -7 : 0);
    const hipY = fox ? (front ? 79 : 85) : (front ? 69 : 68);
    const cycle = phase + (front ? 0 : fox ? Math.PI : 2.45) + (far ? fox ? Math.PI : .66 : 0);
    const stride = (fox ? 12 : 21) * Math.sin(cycle) * (1 - state.sniff);
    const lift = (fox ? 9 : 23) * Math.max(0, -Math.cos(cycle)) * (1 - state.sniff);
    const footX = hipX + stride + (front ? 3 : -1);
    const footY = (far ? 111 : 120) - lift;
    const kneeX = hipX + (front ? 2 : -5) + stride * (front ? .47 : .28);
    const kneeY = (hipY + footY) * .5 + (front ? 0 : 1);
    line([[hipX, hipY], [kneeX, kneeY]], fox ? 8 : 9, far ? '#876044' : fox ? '#b76537' : '#b18056');
    line([[kneeX, kneeY], [footX, footY - 2]], fox ? 5 : 4, far ? '#634e3e' : fox ? '#5d423a' : '#896849');
    oval(footX + 1, footY - 1, fox ? 4.5 : 3.8, fox ? 2.4 : 2.8, -.1, far ? '#493d35' : '#473931');
    if (!fox) line([[footX + 2, footY - 2], [footX + 2, footY + .15]], .6, '#af9271');
  }

  ctx.save();
  ctx.translate(54, 68);
  ctx.rotate(Math.sin(phase * (fox ? .5 : 1) + state.age * 2) * (fox ? .10 : .16));
  ctx.translate(-54, -68);
  fill(art.tail, warm, edge);
  fill(art.tip, '#efe2c4');
  ctx.restore();
  leg(false, true);
  leg(true, true);
  leg(false, false);
  leg(true, false);
  fill(art.body, warm, edge);
  fill(art.chest, fox ? '#e5c7a2' : '#e5bf91');
  for (let i = 0; i < 12; i++) {
    const x = 56 + i * 4.1, y = (fox ? 66 : 55) + Math.sin(i * .83) * 2;
    line([[x, y], [x + 2.4, y + 2]], .75, i % 2 ? '#f5d6a36e' : '#6e4a393c');
  }
  if (!fox) {
    const spots = [[55, 62], [65, 57], [75, 58], [86, 59], [96, 59], [62, 70], [72, 66],
      [82, 67], [92, 67], [102, 65], [69, 75], [80, 74]];
    spots.forEach(([x, y], i) => oval(x, y, 2.7 + i % 3 * .32, 1.7, -.24, i % 3 ? '#f4dfb7' : '#ecd09f'));
  }

  ctx.save();
  const pivotY = fox ? 66 : 45;
  ctx.translate(114, pivotY);
  ctx.rotate(fox ? state.sniff * (.62 + .10 * Math.sin(state.age * 13)) : -.055 * Math.sin(phase));
  ctx.translate(-114, -pivotY);
  fill(art.farEar, fox ? '#794c3b' : '#9a6f52', edge);
  fill(art.head, warm, edge);
  ctx.save();
  ctx.translate(119, fox ? 52 : 30);
  ctx.rotate(Math.sin(state.age * 4.8 + phase) * .09);
  ctx.translate(-119, fox ? -52 : -30);
  fill(art.ear, warm, edge);
  fill(art.innerEar, fox ? '#e6ab8e' : '#e5b29b');
  ctx.restore();
  fill(art.cheek, '#f0dabb');
  const eyeX = 139, eyeY = fox ? 60 : 37;
  oval(eyeX - 1, eyeY - 1, 5.3, 3.8, -.29, '#efca98');
  oval(eyeX, eyeY, fox ? 3 : 3.4, fox ? 2.4 : 3.1, -.28, '#3c2e28');
  oval(eyeX + .9, eyeY - .95, .95, .82, 0, '#fff0d3');
  oval(fox ? 163 : 158, fox ? 66.5 : 45.5, 3.1, 2.25, .16, '#44352e');
  if (fox) {
    line([[151, 72], [163, 72]], .7, '#906f54');
    line([[149, 74], [160, 76]], .65, '#906f54');
    oval(151, 69, .65, .65, 0, '#745d44');
  }
  ctx.restore();
  ctx.restore();
}

export function createTrailLife({ outdoors, shadowMap, trunks }) {
  const motion = createTrailLifeMotion({ trunks });
  const views = Object.fromEntries([
    ['fox', 1.88, 1.37],
    ['fawn', 2.22, 1.61],
  ].map(([kind, width, height]) => {
    const canvas = document.createElement('canvas');
    canvas.width = 352;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, alphaTest: .024 }));
    sprite.name = kind === 'fox' ? 'trail-fox-kit' : 'trail-fawn';
    sprite.center.set(.5, 0);
    sprite.scale.set(width, height, 1);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(width * .83, height * .48),
      new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    sprite.visible = shadow.visible = false;
    outdoors.add(shadow, sprite);
    return [kind, { sprite, shadow, ctx, map, lastFrame: -1, facing: 0 }];
  }));

  return {
    update(options) {
      const state = motion.update(options);
      for (const [kind, view] of Object.entries(views)) {
        const { sprite, shadow, ctx, map } = view;
        sprite.visible = shadow.visible = state?.kind === kind && state.opacity > 0;
        if (!sprite.visible) {
          view.lastFrame = -1;
          continue;
        }
        sprite.position.set(state.x, .035 + state.lift, state.z);
        sprite.material.opacity = state.opacity;
        shadow.position.set(state.x, .058, state.z);
        shadow.material.opacity = state.opacity * (.57 - state.lift * .65);
        const frame = Math.floor(state.age * 24);
        if (view.lastFrame !== frame || view.facing !== state.facing) {
          paintAnimal(ctx, state);
          map.needsUpdate = true;
          view.lastFrame = frame;
          view.facing = state.facing;
        }
      }
    },
    dispose() {
      for (const { sprite, shadow, map } of Object.values(views)) {
        outdoors.remove(sprite, shadow);
        sprite.material.dispose();
        shadow.material.dispose();
        shadow.geometry.dispose();
        map.dispose();
      }
    },
  };
}
