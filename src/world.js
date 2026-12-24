import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BOUNDS, BROOK, START, HOME, POTATOES, FAIRIES, CREATURES, TRAILS, OBSTACLES, HOUSE_BOUNDS, HOUSE_TARGETS, HOUSE_OBSTACLES, SONG_SITES, HOUSE_CAT, PRACTICE_SPOTS, musicZoneAt } from './data.js';
import { createDirtbikeTextures, createSpriteTextures } from './sprites.js';
import { createPaintedCharacters } from './characters.js';
import { createTrailLife } from './trail-life.js';
import { getNearby } from './game.js';
import { landmarkRoute } from './navigation.js';
import { canopyTexture, barkTexture, treeTrunkGeometry, tearTexture, tearJarTexture, breezeAt } from './forest-art.js';
import { TUNES, songPhrase } from './songs.js';
import { createFamilyFinale } from './finale-scene.js';
import { encounterFrame, householdFrame, presentationSubject } from './framing.js';
import { actionFrame, createAnimatedMaterial, cycleFrame, updateAnimatedMap } from './animation.js';
import { CHAPTERS, chapterFor, createPalette } from './palette.js';
import { cottageValue, createRestorationState, LATE_CAP, restorationTarget, settleRestoration } from './restoration.js';
import { QUIZ_PROPS, partMotion, partVisible, quizPropState, revealAmount } from './quiz-props.js';
import { createCottageTextures, createPropAtlas, createRidgeTexture } from './prop-art.js';
import { BROOK_ART, COTTAGE_ART, GROVE, MEADOW, MEADOW_TUFTS, PRACTICE_ART, SCREEN_RIGHT, TOWARD_CAMERA, WINDOW_CALLBACKS, WOODLAND_MUSHROOMS, inMeadowOpening } from './clearings.js';
import { COURSE, LESSONS, TOMMY, getDirtbikeView } from './dirtbike.js';
import { aldoHoldWeight, updateAldoHold } from './aldo-hold.js';

const phrases = Object.fromEntries(Object.keys(TUNES).map(id => [id, songPhrase(id)]));

const COLORS = { grass: '#789368', rim: '#677e53', water: '#639c9b' };

export function overlapsScenery(point, base, top, halfWidth, kind) {
  if (!point) return false;
  const height = (point.y - base.y) / (top.y - base.y);
  const taper = kind === 'fir' ? 1 - .65 * THREE.MathUtils.clamp((height - .38) / .6, 0, 1) : 1;
  return Boolean(Math.abs(base.x - point.x) < halfWidth * taper
    && point.y > base.y - .04 && point.y < top.y + .04);
}

function randomSource(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function distanceToSegment(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = THREE.MathUtils.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1);
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
}

function pathDistance(x, z) {
  let result = Infinity;
  for (const path of TRAILS) for (let i = 1; i < path.length; i++) result = Math.min(result, distanceToSegment(x, z, path[i - 1], path[i]));
  return result;
}

function groundTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const c = canvas.getContext('2d'), rng = randomSource(84), unit = canvas.width / 180;
  c.fillStyle = COLORS.grass; c.fillRect(0, 0, canvas.width, canvas.height);
  c.translate(canvas.width / 2, canvas.height / 2); c.scale(unit, unit);
  function wash(x, z, rx, rz, color, angle = 0) {
    c.save(); c.translate(x, z); c.rotate(angle); c.scale(rx, rz);
    const fill = c.createRadialGradient(-.1, -.06, 0, 0, 0, 1);
    fill.addColorStop(0, color);
    fill.addColorStop(.18, color);
    fill.addColorStop(1, `${color.slice(0, 7)}00`);
    c.fillStyle = fill; c.fillRect(-1, -1, 2, 2); c.restore();
  }
  // Thin washes overlap, from blue-green shade to the dry gold of the meadow.
  for (const [x, z, rx, rz, color] of [
    [-26, -13, 23, 24, '#436b58df'], [21, -4, 25, 30, '#557b68cb'],
    [-4, -7, 15, 20, '#4d745cc4'], [-4, 15, 15, 12, '#a3a869c9'],
    [6, 18, 12, 11, '#b8af74b8'], [5, -34, 24, 18, '#b2bd75ff'],
    [14, -30, 13, 8, '#d4c77abd'], [-24, -18, 7, 8, '#b2b781ae'],
    [22, -3, 5, 6, '#92b783a6'],
  ]) wash(x, z, rx, rz, color, -.46);
  const pigments = ['#2d594980', '#59744b6d', '#a7af686d', '#d2c38262', '#e3d7a24a'];
  for (let i = 0; i < 470; i++) {
    const x = -56 + rng() * 112, z = -62 + rng() * 109, meadow = inMeadowOpening(x, z);
    wash(x, z, 1.3 + rng() * 5.3, .5 + rng() * 2.4, pigments[meadow ? 2 + i % 3 : i % 5], -.8 + rng() * 1.2);
  }
  // Each clump shares pigment and brush direction, with some paper showing through.
  const shaded = ['#2e584699', '#476c518f', '#91aa739e', '#abc18a93'];
  const sunny = ['#6e803c9e', '#8e984a9c', '#c4c56fbd', '#e3d993bc'];
  for (let i = 0; i < 1450; i++) {
    const x = -48 + rng() * 96, z = -53 + rng() * 93;
    const sun = inMeadowOpening(x, z) || Math.hypot(x - 1, z - 16) < 11;
    const paint = sun ? sunny : shaded, rx = .25 + rng() * 1.65, rz = .21 + rng() * .8;
    const lean = (rng() - .28) * .5, blades = 7 + Math.floor(rng() * 14);
    for (let n = 0; n < blades; n++) {
      const angle = rng() * Math.PI * 2, r = Math.sqrt(rng());
      const px = x + Math.cos(angle) * r * rx, pz = z + Math.sin(angle) * r * rz;
      const height = .14 + rng() * .45, tip = lean + (rng() - .5) * .35;
      const width = .035 + rng() * .075;
      c.fillStyle = paint[(i + n % 3) % paint.length];
      c.beginPath(); c.moveTo(px - width, pz);
      c.quadraticCurveTo(px - .05, pz - height * .7, px + tip, pz - height);
      c.quadraticCurveTo(px + tip * .45 + width, pz - height * .38, px + width, pz);
      c.fill();
      if (sun && i % 17 === 0 && n % 4 === 0) {
        c.fillStyle = i % 3 ? '#f5e1a6c4' : '#9d9cc3a6';
        c.beginPath(); c.ellipse(px + tip, pz - height, .09, .058, tip, 0, Math.PI * 2); c.fill();
      }
    }
  }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return map;
}

const TRAIL_PAINT_SIZE = 64, TRAIL_PAINT_Z = -7;

function trailTexture(paths) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext('2d'), rng = randomSource(659), unit = canvas.width / TRAIL_PAINT_SIZE;
  c.translate(canvas.width / 2, canvas.height / 2 - TRAIL_PAINT_Z * unit); c.scale(unit, unit);
  const routes = paths.map(([points, width]) => {
    const samples = [];
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1], dx = points[i][0] - x, dz = points[i][1] - z;
      const steps = Math.ceil(Math.hypot(dx, dz) / .32);
      for (let j = 0; j < steps; j++) samples.push([x + dx * j / steps, z + dz * j / steps]);
    }
    samples.push(points.at(-1));
    return samples.map(([x, z], i) => {
      const before = samples[Math.max(0, i - 1)], after = samples[Math.min(samples.length - 1, i + 1)];
      const dx = after[0] - before[0], dz = after[1] - before[1], length = Math.hypot(dx, dz);
      return { x, z, nx: -dz / length, nz: dx / length, half: width / 2,
        edge: 1 + .065 * Math.sin(x * 1.13 + z * .86) + .035 * Math.sin(x * 4.1 - z * 2.63),
        drift: .048 * Math.sin(x * 2.29 + z * 2.81) + .06 * Math.sin(x * .81 - z * 1.14) };
    });
  });
  // Several translucent coats stain the grass into loose shoulders and packed earth.
  for (const [spread, color] of [
    [1.36, '#665d361c'], [1.26, '#7b714837'], [1.14, '#a58a5b67'],
    [1.02, '#b39b6aab'], [.94, '#c6ad7cbe'], [.84, '#d3b787a9'], [.66, '#d7bf915c'],
  ]) {
    c.beginPath();
    for (const route of routes) {
      const at = (point, side) => {
        const offset = point.half * spread * point.edge * side + point.drift;
        return [point.x + point.nx * offset, point.z + point.nz * offset];
      };
      const cap = (point, side) => {
        const angle = Math.atan2(point.nz * side, point.nx * side);
        c.arc(point.x + point.nx * point.drift, point.z + point.nz * point.drift,
          point.half * spread * point.edge, angle, angle - Math.PI, true);
      };
      c.moveTo(...at(route[0], 1));
      for (let i = 1; i < route.length; i++) c.lineTo(...at(route[i], 1));
      cap(route.at(-1), 1);
      for (let i = route.length - 2; i >= 0; i--) c.lineTo(...at(route[i], -1));
      cap(route[0], -1); c.closePath();
    }
    c.fillStyle = color; c.fill();
  }
  // Earth shows through in scuffs, small stones, and darker patches of wear.
  const strokes = ['#9b79554f', '#a28c634d', '#a48c5f78', '#e9d3a271', '#f0dcb17a'];
  for (const route of routes) for (const point of route) {
    for (let i = 0; i < 3; i++) {
      const across = (rng() - .5) * 1.52 * point.half + point.drift, along = (rng() - .5) * .32;
      const x = point.x + point.nx * across + point.nz * along, z = point.z + point.nz * across - point.nx * along;
      const angle = Math.atan2(-point.nx, point.nz) + (rng() - .5) * 1.7;
      c.fillStyle = strokes[Math.floor(rng() * strokes.length)];
      c.beginPath(); c.ellipse(x, z, .065 + rng() * .28, .026 + rng() * .041, angle, 0, Math.PI * 2); c.fill();
    }
  }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return map;
}

// Shared repeating material maps add wood grain, plaster, soil, and woven cloth at startup.
function surfaceTexture(kind, illustrations) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d'), rng = randomSource(kind === 'wood' ? 332 : 781);
  c.fillStyle = kind === 'wood' ? '#c8a177' : kind === 'plaster' ? '#dfd0ad' : kind === 'path' ? '#c8ba8c' : kind === 'window' ? '#b9cbb3' : '#a95f4e';
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1900; i++) {
    const x = rng() * 512, y = rng() * 512;
    c.fillStyle = i % 2 ? '#fff0cd16' : '#3e3f2b12';
    c.fillRect(x, y, kind === 'wood' ? 1 : 1 + rng() * 3, kind === 'wood' ? 15 + rng() * 60 : 1 + rng() * 2);
  }
  if (kind === 'wood') {
    for (let i = 0; i < 26; i++) {
      const x = rng() * 512;
      c.strokeStyle = '#765b3f35'; c.lineWidth = 1.3;
      c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 12, 170, x - 8, 390, x + 5, 512); c.stroke();
    }
    for (const [x, y] of [[74, 122], [288, 340], [448, 231]]) {
      for (let r = 6; r < 20; r += 4) { c.strokeStyle = '#795e4235'; c.beginPath(); c.ellipse(x, y, r * .35, r, .1, 0, Math.PI * 2); c.stroke(); }
    }
  }
  if (kind === 'cloth') {
    for (let i = 0; i < 512; i += 4) {
      c.fillStyle = '#eed3a61a'; c.fillRect(i, 0, 1, 512); c.fillRect(0, i, 512, 1);
    }
    c.strokeStyle = '#e3c699'; c.lineWidth = 3;
    for (const y of [44, 468]) {
      c.beginPath(); c.moveTo(20, y); c.lineTo(492, y); c.stroke();
      for (let x = 26; x < 492; x += 24) {
        c.beginPath(); c.moveTo(x - 7, y); c.lineTo(x, y - 8); c.lineTo(x + 7, y); c.lineTo(x, y + 8); c.closePath(); c.stroke();
      }
    }
    for (const y of [135, 256, 377]) for (let x = 64; x < 470; x += 96) {
      c.strokeStyle = '#d4be9180'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x, y + 31); c.quadraticCurveTo(x - 5, y + 3, x, y - 20); c.stroke();
      for (let n = 0; n < 6; n++) {
        c.fillStyle = n % 2 ? '#e1c696' : '#849575';
        c.beginPath(); c.ellipse(x + (n % 2 ? -11 : 11), y + 22 - n * 8, 10, 3.5, n % 2 ? -.5 : .5, 0, Math.PI * 2); c.fill();
      }
    }
  }
  if (kind === 'plaster') {
    for (let i = 0; i < 9; i++) {
      const x = rng() * 512, y = rng() * 512, r = 45 + rng() * 110;
      const wash = c.createRadialGradient(x, y, 0, x, y, r);
      wash.addColorStop(0, i % 2 ? '#b8b18c22' : '#fff0cb30'); wash.addColorStop(1, '#dfd0ad00');
      c.fillStyle = wash; c.fillRect(0, 0, 512, 512);
    }
  }
  if (kind === 'window') {
    c.fillStyle = '#98ad83'; c.fillRect(0, 340, 512, 172);
    c.drawImage(illustrations.fir[0].image, -30, 80, 285, 420);
    c.drawImage(illustrations.birch[0].image, 204, 30, 300, 440);
    c.fillStyle = '#e2ebca33'; c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#fff2d335'; c.beginPath(); c.moveTo(0, 0); c.lineTo(270, 0); c.lineTo(0, 440); c.fill();
  }
  if (kind === 'path') {
    // Broad broken furrows on the garden mounds read even from the trail.
    for (let y = 16; y < 512; y += 38) {
      for (let x = 0; x < 512; x += 16) {
        const rise = 4 * Math.sin(x * .045 + y * .1) + rng() * 5;
        c.fillStyle = '#63331960';
        c.fillRect(x, y + rise, 17, 15);
        c.fillStyle = '#fff4bd75';
        c.fillRect(x, y + rise - 7, 17, 7);
      }
    }
    for (let i = 0; i < 370; i++) {
      const x = rng() * 512, y = rng() * 512;
      c.fillStyle = i % 2 ? '#eee0b76b' : '#887e5852'; c.beginPath(); c.ellipse(x, y, 2 + rng() * 5, 1 + rng() * 3, rng(), 0, Math.PI * 2); c.fill();
    }
  }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; return map;
}

export function createWorld(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#b7c9b0');
  scene.fog = new THREE.Fog('#b7c9b0', 68, 122);
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 180);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setClearColor('#b7c9b0');
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = 'world-canvas';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);
  const maps = createSpriteTextures();
  const painted = createPaintedCharacters();
  const materials = new Set();
  const geometries = new Set();
  const outdoors = new THREE.Group(), house = new THREE.Group(), people = new THREE.Group();
  house.name = 'cottage-interior';
  scene.add(outdoors, house, people);
  house.visible = false;
  let activeGroup = outdoors;
  const rng = randomSource(7729);
  // New clearing art draws from its own sequence, so every seeded tree and plant stays where it was.
  const artRng = randomSource(5113);
  const atlas = createPropAtlas(), ridgeMap = createRidgeTexture(), cottageMaps = createCottageTextures();
  const palette = createPalette();
  // Characters, glows, and anything recolored on each frame keep their own colors.
  const unpainted = new Set();
  const keep = (...objects) => { objects.flat().forEach(object => object && unpainted.add(object)); return objects[0]; };
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const motionRng = randomSource(1384), windSprites = [];
  const coursePlants = [];
  const inCourse = (x, z) => x >= COURSE.minX && x <= COURSE.maxX && z >= COURSE.minZ && z <= COURSE.maxZ;
  scene.add(new THREE.HemisphereLight('#fff2d0', '#8fa57f', 1.2));
  const sunlight = new THREE.DirectionalLight('#fff1cb', 1.4);
  sunlight.position.set(-25, 40, 20); scene.add(sunlight);

  function material(color, options = {}) {
    const value = new THREE.MeshBasicMaterial({ color, ...options });
    materials.add(value); return value;
  }
  function solidMaterial(color, options = {}) {
    const value = new THREE.MeshLambertMaterial({ color, ...options });
    materials.add(value); return value;
  }
  function mesh(geometry, mat, x, y, z) {
    geometries.add(geometry);
    const object = new THREE.Mesh(geometry, mat);
    object.position.set(x, y, z); activeGroup.add(object); return object;
  }
  function sprite(map, x, z, width, height, y = .04, options = {}) {
    const { animated = false, ...appearance } = options;
    const settings = { map, transparent: true, depthWrite: false, alphaTest: .025, ...appearance };
    const mat = animated ? createAnimatedMaterial(settings) : new THREE.SpriteMaterial(settings);
    materials.add(mat);
    const object = new THREE.Sprite(mat);
    object.center.set(.5, 0);
    object.scale.set(width, height, 1);
    object.position.set(x, y, z);
    activeGroup.add(object); return object;
  }
  function sway(object, kind = 'plant') {
    object.name = kind === 'plant' ? 'wind-foliage' : 'wind-tree';
    windSprites.push({ object, phase: motionRng() * Math.PI * 2, speed: .65 + motionRng() * .45,
      amount: kind === 'birch' ? .017 : kind === 'fir' ? .012 : .047 });
    return object;
  }
  function foliage(map, x, z, width, height) {
    const object = sway(sprite(map, x, z, width, height));
    if (inCourse(x, z)) coursePlants.push(object);
    return object;
  }
  function flatDisc(x, z, radius, color, y = .03, opacity = 1) {
    const disc = mesh(new THREE.CircleGeometry(radius, 32),
      material(color, { transparent: opacity < 1, opacity, depthWrite: opacity === 1 }), x, y, z);
    disc.rotation.x = -Math.PI / 2; return disc;
  }
  function irregularPatch(x, z, rx, rz, color, y = .03) {
    const outline = new THREE.Shape();
    for (let i = 0; i <= 32; i++) {
      const angle = i / 32 * Math.PI * 2;
      const edge = 1 + Math.sin(angle * 5 + x) * .06 + Math.cos(angle * 9 + z) * .035;
      const px = Math.cos(angle) * rx * edge, pz = Math.sin(angle) * rz * edge;
      if (i) outline.lineTo(px, pz); else outline.moveTo(px, pz);
    }
    const object = mesh(new THREE.ShapeGeometry(outline), material(color), x, y, z);
    object.rotation.x = -Math.PI / 2; return object;
  }
  function shadow(x, z, width, depth, opacity = .65) {
    const object = mesh(new THREE.PlaneGeometry(width, depth), material('#ffffff', { map: maps.shadow, transparent: true, opacity, depthWrite: false }), x, .055, z);
    object.rotation.x = -Math.PI / 2; return object;
  }
  const floorMap = groundTexture();
  const woodMap = surfaceTexture('wood'), plasterMap = surfaceTexture('plaster'), clothMap = surfaceTexture('cloth'), pathMap = surfaceTexture('path'), windowMap = surfaceTexture('window', maps);
  const firBark = barkTexture(), birchBark = barkTexture(true), tearMap = tearTexture();
  const jarMaps = Array.from({ length: 4 }, (_, count) => [tearJarTexture(count), tearJarTexture(count, true)]);
  const ground = mesh(new THREE.PlaneGeometry(180, 180), material('#ffffff', { map: floorMap }), 0, 0, 0);
  ground.rotation.x = -Math.PI / 2;

  // Rounded ribbons give the brook and narrow details a flat, solid outline.
  function ribbon(points, width, color, elevation) {
    const vertices = [], indices = [];
    points.forEach((point, i) => {
      const before = points[Math.max(0, i - 1)], after = points[Math.min(points.length - 1, i + 1)];
      const dx = after[0] - before[0], dz = after[1] - before[1], length = Math.hypot(dx, dz);
      vertices.push(point[0] - dz / length * width / 2, elevation, point[1] + dx / length * width / 2,
        point[0] + dz / length * width / 2, elevation, point[1] - dx / length * width / 2);
      if (i) { const n = i * 2; indices.push(n - 2, n - 1, n, n - 1, n + 1, n); }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setIndex(indices); geo.computeVertexNormals();
    mesh(geo, material(color, { side: THREE.DoubleSide }), 0, 0, 0);
    for (const [x, z] of points) flatDisc(x, z, width / 2, color, elevation + .001);
  }
  const paintedTrails = [
    ...TRAILS.map(trail => [trail, 1.88]),
    [[[0, 18], [-3, 15], [-4, 12]], 1.25],
    [[[23, -14], [27, -14]], 1.4],
  ];
  for (const target of [...POTATOES, ...FAIRIES, ...CREATURES]) {
    if (pathDistance(target.x, target.z) > 1.4) {
      let nearest = TRAILS[0][0], distance = Infinity;
      for (const trail of TRAILS) for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1], b = trail[i], dx = b[0] - a[0], dz = b[1] - a[1];
        const fraction = THREE.MathUtils.clamp(((target.x - a[0]) * dx + (target.z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1);
        const point = [a[0] + fraction * dx, a[1] + fraction * dz];
        const d = Math.hypot(target.x - point[0], target.z - point[1]);
        if (d < distance) { nearest = point; distance = d; }
      }
      paintedTrails.push([[[target.x, target.z], nearest], 1.05]);
    }
  }
  const trailMap = trailTexture(paintedTrails);
  const trails = mesh(new THREE.PlaneGeometry(TRAIL_PAINT_SIZE, TRAIL_PAINT_SIZE),
    material('#ffffff', { map: trailMap, transparent: true, depthWrite: false }), 0, .024, TRAIL_PAINT_Z);
  trails.rotation.x = -Math.PI / 2;
  trails.renderOrder = -2;
  // Tapering tufts break the ruler-straight visual path edges.
  for (const trail of TRAILS) for (let segment = 1; segment < trail.length; segment++) {
    const a = trail[segment - 1], b = trail[segment], dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    for (let j = 0; j < Math.floor(length * 1.5); j++) {
      const t = (j + rng() * .6) / (length * 1.5), side = j % 2 ? -1 : 1;
      const x = a[0] + dx * t - dz / length * (1.03 + rng() * .26) * side;
      const z = a[1] + dz * t + dx / length * (1.03 + rng() * .26) * side;
      if (allTargetsNearPath(x, z)) continue;
      foliage(j % 5 === 0 ? maps.flowers : maps.grasses, x, z, .38 + rng() * .2, .28 + rng() * .24);
    }
  }
  function allTargetsNearPath(x, z) {
    return [...POTATOES, ...FAIRIES, ...CREATURES, HOME].some(t => Math.hypot(x - t.x, z - t.z) < 1.7);
  }
  // The brook stays east of the trail. A small wooden bridge leads into its bank.
  ribbon(BROOK, 3.4, '#77946d', .032);
  ribbon(BROOK, 2.65, COLORS.water, .039);
  // Short ripples follow the brook in one draw call and remain inside its banks.
  const brookSegments = [], rippleCount = 24, rippleSeeds = [];
  let brookLength = 0;
  for (let i = 1; i < BROOK.length; i++) {
    const [x, z] = BROOK[i - 1], dx = BROOK[i][0] - x, dz = BROOK[i][1] - z, length = Math.hypot(dx, dz);
    brookSegments.push({ x, z, dx: dx / length, dz: dz / length, length, start: brookLength });
    brookLength += length;
  }
  for (let i = 0; i < rippleCount; i++) rippleSeeds.push({ distance: (i + motionRng()) / rippleCount * brookLength,
    speed: .5 + motionRng() * .22, offset: (motionRng() - .5) * 1.4, width: .23 + motionRng() * .17, phase: motionRng() * Math.PI * 2 });
  const ripplePositions = new Float32Array(rippleCount * 18), rippleGeo = new THREE.BufferGeometry();
  geometries.add(rippleGeo); rippleGeo.setAttribute('position', new THREE.BufferAttribute(ripplePositions, 3));
  const rippleMat = new THREE.LineBasicMaterial({ color: '#e3ead6', transparent: true, opacity: .6, depthWrite: false });
  materials.add(rippleMat);
  const ripples = new THREE.LineSegments(rippleGeo, rippleMat); ripples.name = 'brook-ripples';
  ripples.frustumCulled = false; outdoors.add(ripples);
  const boardMat = solidMaterial('#c5aa7f', { map: woodMap }), boardAlt = solidMaterial('#ddc394', { map: woodMap }), railMat = solidMaterial('#9c855b', { map: woodMap });
  for (let i = 0; i < 12; i++) mesh(new THREE.BoxGeometry(.33, .13, 2.15), i % 3 ? boardMat : boardAlt, 26.9 + i * .34, .16, -14.1);
  for (const x of [26.8, 30.9]) for (const z of [-15.1, -13.1]) mesh(new THREE.BoxGeometry(.12, .8, .12), railMat, x, .48, z);
  for (const z of [-15.1, -13.1]) mesh(new THREE.BoxGeometry(4.2, .1, .11), railMat, 28.85, .74, z);
  const reedStem = new THREE.CylinderGeometry(.018, .026, 1, 4);
  const reedHead = new THREE.CylinderGeometry(.055, .055, .22, 6);
  const reedGreen = solidMaterial('#7b915d'), reedBrown = solidMaterial('#88724b');
  for (const [bx, bz] of [[28, -30], [28, -23], [26.7, -18], [27.5, -9], [29.1, -3]]) {
    for (let i = 0; i < 5; i++) {
      const x = bx + Math.sin(i * 2.4) * .3, z = bz + Math.cos(i * 2.4) * .3, h = .7 + i * .12;
      const stem = mesh(reedStem, reedGreen, x, h / 2, z); stem.scale.y = h;
      mesh(reedHead, reedBrown, x, h, z);
    }
  }

  const occluders = [];
  const trunkGeometry = treeTrunkGeometry();
  const crownGeometry = new THREE.IcosahedronGeometry(1, 1);
  geometries.add(trunkGeometry); geometries.add(crownGeometry);
  function tree(x, z, kind, size = 1, random = rng) {
    const isBirch = kind === 'birch';
    const height = (isBirch ? 7.3 : 7.8) * size;
    const width = (isBirch ? 4.9 : 5.2) * size;
    shadow(x + .25, z + .15, width * .8, width * .46, .55);
    shadow(x + 1.1, z + .4, width * 1.35, width * .8, .3);
    const object = new THREE.Group(); object.position.set(x, 0, z); outdoors.add(object);
    const bark = solidMaterial('#ffffff', { map: isBirch ? birchBark : firBark, transparent: true });
    const trunk = new THREE.Mesh(trunkGeometry, bark); trunk.scale.set(size, height * .94, size);
    trunk.name = 'tree-trunk'; object.add(trunk);
    const crowns = 5;
    const branches = [];
    const fadeMaterials = [bark];
    for (let i = 0; i < crowns; i++) {
      const radius = isBirch ? width * (.24 + random() * .07) : width * (.46 - i * .07);
      const leafMat = new THREE.SpriteMaterial({ map: painted.foliage[(isBirch ? 2 : 0) + i % 2], transparent: true, alphaTest: .1, depthWrite: false });
      materials.add(leafMat); fadeMaterials.push(leafMat);
      // Lower boughs catch the dark green of their neighbors. The tips
      // catch the warmer sky, with a different lean for each tree.
      leafMat.color.set(isBirch ? '#adc58e' : '#83aba1').lerp(new THREE.Color('#fff5cc'), .15 + i * .2);
      const spray = new THREE.Sprite(leafMat);
      spray.position.set(isBirch ? Math.sin(i * 2.4) * width * .2 : Math.sin(x * 13 + z + i * 2.4) * width * .068,
        isBirch ? height * (.52 + i * .08) : height * (.38 + i * .15),
        isBirch ? Math.cos(i * 2.4) * width * .16 : 0);
      if (isBirch) {
        // Painted inner boughs give the crown depth without opaque green lumps.
        const innerMat = leafMat.clone(); innerMat.color.set('#a5b583');
        materials.add(innerMat); fadeMaterials.push(innerMat);
        const crown = new THREE.Sprite(innerMat);
        crown.position.copy(spray.position);
        crown.position.y += height * .06;
        crown.scale.set(radius * 2, radius * 2.1, 1);
        object.add(crown);
        branches.push({ object: crown, x: crown.position.x, z: crown.position.z });
      }
      spray.scale.set(radius * (isBirch ? 2.7 : 2.9), radius * (isBirch ? 2.7 : 2.2), 1);
      object.add(spray);
      branches.push({ object: spray, x: spray.position.x, z: spray.position.z });
    }
    occluders.push({ object, x, z, height, width, kind, fadeMaterials, branches, phase: random() * 6.28 });
    return object;
  }
  // Collision props use the shared obstacle positions. Other trees leave trails clear.
  for (const obstacle of OBSTACLES) {
    if (obstacle.type === 'tree') tree(obstacle.x, obstacle.z, obstacle.x < -8 ? 'birch' : 'fir', .85 + rng() * .2);
    if (obstacle.type === 'rock') {
      shadow(obstacle.x, obstacle.z, 2.4, 1.7, .55);
      const rock = mesh(crownGeometry, solidMaterial('#7d8d7c', { flatShading: true }), obstacle.x, .45, obstacle.z);
      rock.scale.set(1.12, .72, .84); rock.rotation.y = .7;
    }
  }
  const allTargets = [...POTATOES, ...FAIRIES, ...CREATURES, ...SONG_SITES, HOME, START];
  function clearForTree(x, z) {
    if (pathDistance(x, z) < 4.0) return false;
    if (allTargets.some(target => Math.hypot(x - target.x, z - target.z) < 5.0)) return false;
    if (Math.hypot(x, z - 21) < 6.5) return false;
    if (x > 26 && x < 34 && z > -42 && z < 16) return false;
    return !occluders.some(t => Math.hypot(x - t.x, z - t.z) < 3.4) && !skippedTrees.some(t => Math.hypot(x - t.x, z - t.z) < 3.4);
  }
  // A tree left out of the open meadow, or off a practice spot, still claims its
  // place and its random numbers (6 for a birch, 1 for a fir). Every other tree
  // therefore grows exactly where it did before.
  const skippedTrees = [];
  const openGround = (x, z) => inMeadowOpening(x, z) || PRACTICE_SPOTS.some(spot => Math.hypot(x - spot.x, z - spot.z) < 3.2);
  function skipTree(x, z, kind) {
    skippedTrees.push({ x, z });
    for (let n = kind === 'birch' ? 6 : 1; n > 0; n--) rng();
  }
  for (let i = 0; i < 450; i++) {
    const x = BOUNDS.minX - 11 + rng() * (BOUNDS.maxX - BOUNDS.minX + 22), z = BOUNDS.minZ - 11 + rng() * (BOUNDS.maxZ - BOUNDS.minZ + 22);
    if (!clearForTree(x, z)) continue;
    const kind = x < -13 && z > -25 ? 'birch' : 'fir', size = .72 + rng() * .42;
    if (openGround(x, z)) skipTree(x, z, kind);
    else tree(x, z, kind, size);
  }
  // Low, uneven clusters link trunks to the painted ground without
  // changing any collision shapes, routes, or later scenery placement.
  const fernRng = randomSource(798);
  for (const tree of occluders) {
    if (tree.z < -43 || Math.abs(tree.x) > 36 || inCourse(tree.x, tree.z)) continue;
    const angle = fernRng() * Math.PI * 2;
    for (let i = 0; i < 3; i++) {
      const x = tree.x + Math.cos(angle + i * .78) * (1 + fernRng() * .41);
      const z = tree.z + Math.sin(angle + i * .78) * (1 + fernRng() * .41);
      if (pathDistance(x, z) < 1.5 || allTargetsNearPath(x, z) || openGround(x, z)) continue;
      const scale = .66 + fernRng() * .94;
      const plant = sprite(i === 2 ? maps.grasses : maps.fern, x, z, scale * 1.4, scale);
      plant.material.color.set(i ? '#bfc58d' : '#88ab8b');
      if (inCourse(x, z)) coursePlants.push(plant);
    }
  }
  // Distant woods and rounded ridges conceal the edge of the walking area.
  for (let i = 0; i < 90; i++) {
    const angle = rng() * Math.PI * 2, radius = 53 + rng() * 24;
    const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius, size = 1 + rng() * .65;
    if (inMeadowOpening(x, z)) skipTree(x, z, 'fir');
    else tree(x, z, 'fir', size);
  }
  // In the meadow the painted ridge takes over from the far hills and northern banks,
  // which fade out as it fades in. They draw first among see-through objects.
  const farHills = [];
  for (let i = 0; i < 11; i++) {
    const x = -72 + i * 14, z = -58 - rng() * 13;
    const hill = mesh(new THREE.SphereGeometry(12 + rng() * 9, 24, 12), solidMaterial(i % 2 ? '#a9bd9c' : '#b6c6a2', { transparent: true }), x, -1, z);
    hill.scale.set(1.5, .5 + rng() * .3, 1);
    farHills.push(hill);
  }
  // Raised banks sit outside the walking bounds, with no hidden collision edges.
  const bankGeometry = new THREE.SphereGeometry(1, 16, 8);
  const bankMaterial = solidMaterial('#91a778', { map: floorMap }), northBankMaterial = solidMaterial('#91a778', { map: floorMap, transparent: true });
  for (const [x, z, sx, sz] of [[-40, -24, 6, 13], [-40, 10, 6, 12], [-21, -46, 13, 6], [11, -46, 12, 6], [42, 9, 7, 13]]) {
    const bank = mesh(bankGeometry, z < -40 ? northBankMaterial : bankMaterial, x, -.35, z); bank.scale.set(sx, 2.2, sz);
    if (z < -40) farHills.push(bank);
  }
  for (const hill of farHills) hill.renderOrder = -2;

  const newArtSpots = [
    ...PRACTICE_SPOTS.map(spot => [spot.x, spot.z, 1.75]),
    ...Object.values(PRACTICE_ART).flatMap(art => [[...art.marker, 1], ...Object.values(art.response).map(point => [...point, 1.2])]),
    ...WOODLAND_MUSHROOMS.map(([x, z]) => [x, z, .8]),
    ...MEADOW_TUFTS.map(({ x, z }) => [x, z, .6]),
    [...COTTAGE_ART.can, 1], ...BROOK_ART.roots.map(point => [...point, 1.4]),
  ];
  // Varied low plants deepen the woodland while keeping the walking route clear.
  for (let i = 0; i < 620; i++) {
    const x = BOUNDS.minX - 5 + rng() * (BOUNDS.maxX - BOUNDS.minX + 10), z = BOUNDS.minZ - 4 + rng() * (BOUNDS.maxZ - BOUNDS.minZ + 8);
    if (pathDistance(x, z) < 1.4 || allTargets.some(t => Math.hypot(x - t.x, z - t.z) < 1.75)) continue;
    if (x > 27 && z < 9) continue;
    const map = i % 13 === 0 ? maps.stone : i % 7 === 0 ? maps.mushrooms : i % 4 === 0 ? maps.blueFlowers : i % 3 === 0 ? maps.flowers : i % 2 === 0 ? maps.fern : maps.grasses;
    const size = .48 + rng() * .68;
    // New clearing pieces keep their ground clear. The skip follows the size roll, so later plants don't move.
    if (newArtSpots.some(([px, pz, clearance]) => Math.hypot(x - px, z - pz) < clearance)) continue;
    const object = sprite(map, x, z, size * 1.7, size * (map === maps.stone ? 1.05 : 1.3));
    if (inCourse(x, z)) coursePlants.push(object);
    if (map !== maps.stone && map !== maps.mushrooms) sway(object);
  }
  for (const [x, z, size] of [[-26, -20, 1], [-20, -19, .7], [22, -19, .8], [-6, 16, .8], [6, 17, 1], [-2, -30, .8]]) {
    sprite(maps.mushrooms, x, z, size * 1.6, size * 1.3);
  }

  for (const [x, z] of [[-7, 19], [-24, -22], [11, -19], [18, 12], [-11, -33]]) {
    if (!allTargets.some(t => Math.hypot(x - t.x, z - t.z) < 3)) {
      shadow(x, z, 1.7, 1.3, .4); sprite(maps.stump, x, z, 1.5, 1.45);
      foliage(maps.fern, x - .8, z + .2, 1.6, 1.3);
    }
  }
  // Hana's cottage faces into the clearing, with a stepping-stone doorstep.
  shadow(0, 21, 9, 5.4, .75);
  const cottageSite = OBSTACLES.find(obstacle => obstacle.type === 'cottage');
  const cottage = new THREE.Group(); cottage.position.set(cottageSite.x, 0, cottageSite.z); outdoors.add(cottage);
  cottage.name = 'painted-cottage';
  const cottageMats = [];
  function cottagePart(geo, color, x, y, z, map) {
    geometries.add(geo);
    const mat = solidMaterial(color, { transparent: true, ...(map ? { map } : {}) }); cottageMats.push(mat);
    const part = new THREE.Mesh(geo, mat); part.position.set(x, y, z); cottage.add(part); return part;
  }
  cottagePart(new RoundedBoxGeometry(5.5, 3.6, 4, 2, .08), '#fff6df', 0, 1.8, 0, cottageMaps.plaster);
  for (const side of [-1, 1]) {
    const roof = cottagePart(new RoundedBoxGeometry(3.7, .22, 4.9, 2, .06), '#ffffff', side * 1.45, 4.35, 0, cottageMaps.roof);
    roof.rotation.z = -side * .46;
  }
  const gableShape = new THREE.Shape(); gableShape.moveTo(-2.75, 3.6); gableShape.lineTo(0, 5.04); gableShape.lineTo(2.75, 3.6); gableShape.closePath();
  cottagePart(new THREE.ExtrudeGeometry(gableShape, { depth: 4, bevelEnabled: false }), '#f2e5ca', 0, 0, -2, cottageMaps.plaster);
  for (const x of [-2.75, 2.75]) for (const z of [-2.04, 2.04]) cottagePart(new THREE.BoxGeometry(.14, 3.6, .14), '#796244', x, 1.8, z, woodMap);
  for (const z of [-2.05, 2.05]) cottagePart(new THREE.BoxGeometry(5.55, .15, .15), '#796244', 0, .2, z, woodMap);
  cottagePart(new RoundedBoxGeometry(.55, 2.2, .65, 2, .05), '#c6bda2', 1.65, 4.6, .7, cottageMaps.plaster);
  cottagePart(new RoundedBoxGeometry(1.1, 2.2, .12, 2, .035), '#648879', 0, 1.1, -2.08, cottageMaps.wood);
  // Matching door on the camera-facing side makes the cottage entrance legible.
  cottagePart(new RoundedBoxGeometry(1.1, 2.2, .12, 2, .035), '#648879', 0, 1.1, 2.08, cottageMaps.wood);
  for (const side of [-1, 1]) for (const front of [-1, 1]) {
    cottagePart(new THREE.BoxGeometry(1.1, 1.1, .16), '#ecdec0', side * 1.65, 2, front * 2.08, windowMap);
    cottagePart(new THREE.BoxGeometry(.07, 1.16, .2), '#f7eac5', side * 1.65, 2, front * 2.1);
    cottagePart(new THREE.BoxGeometry(1.16, .07, .2), '#f7eac5', side * 1.65, 2, front * 2.1);
    cottagePart(new THREE.BoxGeometry(1.35, .23, .35), '#806242', side * 1.65, 1.35, front * 2.14, woodMap);
    for (const edge of [-1, 1]) cottagePart(new THREE.BoxGeometry(.2, .99, .035), '#ffffff', side * 1.65 + edge * .42, 2, front * 2.175, cottageMaps.curtain);
  }
  // The kitchen window faces Hana's first potato bed. Keep the trim and
  // geraniums in the cottage's fade group when Hana passes behind it.
  function trim(w, h, depth, color, x, y, z, map) {
    const part = cottagePart(new THREE.BoxGeometry(depth, h, w), color, x, y, z, map);
    part.material.emissive.set(color).multiplyScalar(.24);
    return part;
  }
  trim(4, .18, .16, '#79563b', 2.75, .22, 0, woodMap);
  trim(4.3, .19, .23, '#79563b', 2.77, 3.42, 0, woodMap);
  trim(.76, .2, .7, '#aa5035', 1.65, 5.72, .7);
  trim(1.86, 1.67, .13, '#744932', 2.8, 2, 0);
  trim(1.64, 1.49, .08, '#6598ab', 2.9, 2, 0, windowMap);
  for (const side of [-1, 1]) {
    trim(.29, 1.41, .05, '#fff0d6', 2.95, 2, side * .65, cottageMaps.curtain);
    trim(.63, 1.58, .12, '#438573', 2.84, 2, side * 1.29, woodMap);
    for (const y of [1.49, 2.51]) trim(.6, .08, .04, '#90a87e', 2.92, y, side * 1.29);
    const star = trim(.18, .18, .04, '#ffdc96', 2.92, 2, side * 1.29);
    star.rotation.x = Math.PI / 4;
  }
  for (const z of [-.84, 0, .84]) trim(.08, 1.52, .08, '#ffefc2', 3, 2, z);
  for (const y of [1.23, 2, 2.77]) trim(1.8, .075, .09, '#ffefc2', 3, y, 0);
  trim(2.12, .13, .43, '#f4cd91', 2.96, 2.91, 0);
  trim(2, .33, .45, '#a44a30', 3.04, 1.09, 0);
  trim(2.06, .08, .49, '#e8965b', 3.04, 1.27, 0);
  for (let i = 0; i < 9; i++) {
    const leaf = cottagePart(new THREE.IcosahedronGeometry(.2, 1), i % 2 ? '#74943a' : '#446c3e', 3.08, 1.32, (i - 4) * .22);
    leaf.scale.set(1, .77, 1.25);
    const bloom = cottagePart(new THREE.IcosahedronGeometry(.115, 1), '#ff6653', 3.15, 1.49 + Math.sin(i * 5) * .07, (i - 4) * .22);
    bloom.material.emissive.set(i % 3 ? '#cd3522' : '#ffe38c');
  }
  occluders.push({ object: cottage, x: cottageSite.x, z: cottageSite.z, height: 5.6, width: 6.4, fadeMaterials: cottageMats, fadedOpacity: .22 });
  for (let i = 0; i < 4; i++) {
    const stone = flatDisc(.05 + Math.sin(i * 2) * .2, 20 - i * .65, .42, '#b7b495', .06);
    stone.scale.set(1.25, .8, 1);
  }
  // The rain darkens the fence, so it keeps its own colors rather than the chapter's.
  const fence = [];
  for (let i = 0; i < 5; i++) {
    const x = 3.5 + i * .55;
    fence.push(mesh(new THREE.BoxGeometry(.09, .65, .1), material('#a3996f'), x, .34, 20.5));
  }
  fence.push(mesh(new THREE.BoxGeometry(2.7, .09, .08), material('#bbaf81'), 4.6, .54, 20.5));
  fence.push(mesh(new THREE.BoxGeometry(2.7, .09, .08), material('#bbaf81'), 4.6, .26, 20.5));
  const fenceColors = fence.map(part => ({ dry: part.material.color.clone(), wet: part.material.color.clone().multiplyScalar(.72) }));
  keep(fence);
  foliage(maps.flowers, -3.8, 21, 1.5, 1.3);
  foliage(maps.flowers, 3.5, 21.8, 1.5, 1.3);
  // A Czech trail blaze: white, blue, white bands on an upright trail post.
  const postMat = material('#8b7953'), white = material('#f7f0d5'), blue = material('#4c8ca5');
  for (const [x, z] of [[-2.5, 7.8], [-20, -6.6], [-9, -29], [18, -24], [18.5, 3]]) {
    mesh(new THREE.BoxGeometry(.2, 1.6, .2), postMat, x, .8, z);
    for (let band = 0; band < 3; band++) mesh(new THREE.BoxGeometry(.31, .1, .25), band === 1 ? blue : white, x, 1.25 - band * .1, z);
    const sign = mesh(new THREE.BoxGeometry(1.1, .24, .13), material('#d7c89b'), x + .34, 1.52, z);
    sign.rotation.y = -.35;
  }

  // Repeat the white and blue blaze along the player's chosen turn.
  const arrow = new THREE.Shape();
  arrow.moveTo(-.55, -.43); arrow.lineTo(0, .05); arrow.lineTo(.55, -.43);
  arrow.lineTo(.55, -.08); arrow.lineTo(0, .4); arrow.lineTo(-.55, -.08); arrow.closePath();
  const chevron = new THREE.ShapeGeometry(arrow);
  const trailBlue = material('#17649b');
  const blazes = Array.from({ length: 6 }, () => {
    const edge = keep(mesh(chevron, white, 0, .088, 0));
    const middle = keep(mesh(chevron, trailBlue, 0, .095, 0));
    middle.scale.set(.84, .68, 1);
    edge.rotation.x = middle.rotation.x = -Math.PI / 2;
    return [edge, middle];
  });
  function markRoute(player, route) {
    let start = player, i = 0, offset = 1.65;
    for (const pair of blazes) {
      let end = route?.[i];
      while (end && offset > Math.hypot(end.x - start.x, end.z - start.z)) {
        offset -= Math.hypot(end.x - start.x, end.z - start.z);
        start = end;
        end = route[++i];
      }
      for (const mark of pair) {
        mark.visible = Boolean(end);
        if (!end) continue;
        const angle = Math.atan2(start.x - end.x, start.z - end.z);
        mark.position.x = start.x - Math.sin(angle) * offset;
        mark.position.z = start.z - Math.cos(angle) * offset;
        mark.rotation.z = angle;
      }
      offset += 1.45;
    }
  }

  const potatoObjects = POTATOES.map((target, i) => {
    irregularPatch(target.x, target.z, 1.9, 1.32, '#a99564', .04);
    irregularPatch(target.x - .2, target.z + .1, 1.5, .94, '#b09b69', .043);
    for (let row = -1; row <= 1; row++) ribbon([[target.x - 1.1, target.z + row * .5], [target.x + 1.1, target.z + row * .5]], .09, '#8e8056', .047);
    const plants = [foliage(maps.potatoLeaves, target.x - .7, target.z - .35, 1.7, 1.25),
      foliage(maps.potatoLeaves, target.x + .6, target.z - .1, 1.9, 1.42)];
    const soil = mesh(new THREE.SphereGeometry(1, 16, 8), solidMaterial('#dcc8aa', { map: pathMap }), target.x, -.13, target.z);
    soil.scale.set(1.75, .25, 1.05);
    for (const side of [-1, 1]) {
      const rim = mesh(new RoundedBoxGeometry(3.5, .19, .16, 2, .07), solidMaterial('#c5a77e', { map: woodMap }), target.x, .08, target.z + side * 1.05);
      rim.rotation.y = side * .04;
    }
    const glow = sprite(maps.glow, target.x, target.z + .1, 3.3, 3.3, .1, { color: '#ffe6a6', blending: THREE.AdditiveBlending, opacity: .22 });
    glow.center.set(.5, .5); glow.position.y = .65;
    // Keep the first potato clear of Hana's silhouette on the cottage path.
    const offset = i === 0 ? .54 : 0;
    const item = sprite(maps.potato, target.x - offset, target.z + .25 + offset, 1.35, 1.18, .22);
    glow.position.x = item.position.x;
    glow.position.z = item.position.z;
    const halo = mesh(new THREE.RingGeometry(.85, .89, 40), material('#fff1ba', { transparent: true, opacity: .65, side: THREE.DoubleSide, depthWrite: false }), target.x, .07, target.z);
    halo.rotation.x = -Math.PI / 2;
    return { id: target.id, item, glow, halo, plants, soil, index: i };
  });
  const siteObjects = SONG_SITES.map(site => {
    const brambles = [], flowers = [];
    let bed;
    const ring = mesh(new THREE.RingGeometry(1.4, 1.46, 48), material('#dcd0aa', { transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false }), site.x, .08, site.z);
    ring.rotation.x = -Math.PI / 2;
    if (site.id === 'cottage') {
      irregularPatch(site.x, site.z, 1.93, 1.38, '#947354', .045);
      bed = mesh(new THREE.SphereGeometry(1, 25, 10), solidMaterial('#907757', { map: pathMap }), site.x, -.14, site.z);
      bed.scale.set(1.87, .28, 1.23);
      bed.name = 'dry-cottage-garden';
    }
    for (let i = 0; i < 6; i++) {
      const angle = i / 6 * Math.PI * 2;
      const x = site.x + Math.cos(angle) * 1.25, z = site.z + Math.sin(angle) * .85;
      const blossom = sprite(i % 2 ? maps.flowers : maps.blueFlowers, x, z, 1, 1.05, .08);
      flowers.push(blossom);
      if (site.id === 'woodland') {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(x - site.x, 0, z - site.z),
          new THREE.Vector3(Math.cos(angle + .9) * .8, .7, Math.sin(angle + .9) * .7),
          new THREE.Vector3(Math.cos(angle + 1.6) * 1.2, .3, Math.sin(angle + 1.6) * .8),
        ]);
        const vine = mesh(new THREE.TubeGeometry(curve, 12, .055, 5, false), solidMaterial('#625742'), site.x, .1, site.z);
        brambles.push(vine);
      }
    }
    return { ...site, brambles, flowers, ring, bed, bloom: 0 };
  });
  const rainSite = SONG_SITES.find(site => site.songId === 'rain');
  const rainPositions = new Float32Array(144 * 3), rainSeeds = Array.from({ length: 144 }, () => [rng() * 3.4 - 1.7, rng() * 3, rng() * 2.2 - 1.1]);
  const rainGeo = new THREE.BufferGeometry(); geometries.add(rainGeo);
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.PointsMaterial({ color: '#b9e8f1', size: .17, transparent: true, opacity: .85 }); materials.add(rainMat);
  const rain = new THREE.Points(rainGeo, rainMat); rain.position.set(rainSite.x, 0, rainSite.z); rain.frustumCulled = false; outdoors.add(rain);
  const tearLights = [0, 1, 2].map(i => sprite(maps.glow, rainSite.x + (i - 1) * .65, rainSite.z, .55, .85, 2.7, { color: '#9fdcea', opacity: .65 }));
  const fairyObjects = FAIRIES.map((target, i) => {
    irregularPatch(target.x, target.z, 2.8, 2.25, i === 1 ? '#aeb37b' : '#91ab72', .028);
    for (let p = 0; p < 14; p++) {
      const angle = p / 14 * Math.PI * 2;
      foliage(p % 2 ? maps.fern : maps.grasses, target.x + Math.cos(angle) * 2.65, target.z + Math.sin(angle) * 2.12, .56, .42);
    }
    for (let p = 0; p < 8; p++) {
      const angle = p / 8 * Math.PI * 2;
      foliage(p % 2 ? maps.blueFlowers : maps.flowers, target.x + Math.cos(angle) * 2.1, target.z + Math.sin(angle) * 2.1, .75, .65);
    }
    const glow = sprite(maps.glow, target.x - .2, target.z - .2, 4.5, 4.5, 1.9, { color: target.color, blending: THREE.AdditiveBlending, opacity: .23 });
    glow.center.set(.5, .5);
    const object = sprite(painted.fairies[i][0], target.x, target.z, 2.4, 2.4, 1.0, { animated: true });
    object.name = 'fairy';
    const halo = mesh(new THREE.RingGeometry(1.15, 1.19, 48), material(target.color, { transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false }), target.x, .07, target.z);
    halo.rotation.x = -Math.PI / 2;
    shadow(target.x, target.z, 1.6, 1, .38);
    const tear = sprite(tearMap, target.x, target.z, .48, .62, 2.5);
    tear.name = 'fairy-tear'; tear.center.set(.5, .5); tear.visible = false;
    const tearGlow = sprite(maps.glow, target.x, target.z, 1.1, 1.1, 2.5, { color: '#c5f5ff', opacity: 0, blending: THREE.AdditiveBlending });
    tearGlow.center.set(.5, .5); tearGlow.visible = false;
    const sparks = Array.from({ length: 5 }, () => {
      const spark = sprite(atlas.cell('wetGlint'), target.x, target.z, .42, .42, 3.2);
      spark.name = 'fairy-greeting';
      spark.visible = false;
      spark.center.set(.5, .5);
      return spark;
    });
    return { id: target.id, object, glow, halo, tear, tearGlow, sparks, wave: 2, waiting: false, index: i, from: new THREE.Vector3() };
  });
  const homeHalo = mesh(new THREE.RingGeometry(1.2, 1.26, 48), material('#fff0bb', { transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false }), HOME.x, .07, HOME.z);
  homeHalo.rotation.x = -Math.PI / 2;

  const creatureObjects = CREATURES.map((target, i) => {
    const kind = target.id;
    const height = kind === 'deer' ? 3.5 : kind === 'badger' ? 2.8 : 2.5;
    const object = sprite(painted.creatures[i][0], target.x, target.z, height, height, .04, { animated: true });
    const contactShadow = shadow(target.x, target.z, 1.8, 1, .6);
    const indicatorHeight = kind === 'badger' ? 1.6 : height;
    const indicator = sprite(maps.conversation, target.x, target.z, .75, .75, indicatorHeight + .15);
    return { ...target, object, contactShadow, indicator, indicatorHeight, height, index: i, width: height };
  });
  for (const target of potatoObjects) keep(target.item, target.glow, target.halo, target.plants);
  for (const site of siteObjects) keep(site.ring, site.bed, site.flowers);
  for (const target of fairyObjects) keep(target.object, target.glow, target.halo, target.tear, target.tearGlow);
  for (const target of creatureObjects) keep(target.object, target.indicator);
  keep(rain, tearLights, homeHalo);

  // Each clearing has its own light. The pools and shafts take the chapter's light color.
  const prop = (cell, x, z, width, height, y = .03, options = {}) => sprite(atlas.cell(cell), x, z, width, height, y, options);
  const fox = CREATURES.find(animal => animal.id === 'fox');
  const foxReply = keep(prop('noteClean', fox.x + .9, fox.z - .9, .8, .8, 2.2));
  // The trunks and a reflecting pool are on opposite sides of the first fork.
  const forkRng = randomSource(306);
  for (const [x, z, size] of [[-7.3, 8.6, .72], [-9.1, 7, .56]]) {
    const birch = tree(x, z, 'birch', size, forkRng);
    const bark = birch.getObjectByName('tree-trunk').material;
    bark.emissiveMap = birchBark;
    bark.emissive.set('#fcf7f0');
  }
  irregularPatch(3.2, 5.4, 2.1, 1.55, '#748759', .035);
  irregularPatch(3.2, 5.4, 1.8, 1.3, COLORS.water, .045);
  const glints = [[2.3, 5.1], [3.7, 5.8], [4.1, 5.1]].map(([x, z]) => keep(prop('wetGlint', x, z, .47, .36, .07)));
  prop('brookRoots', 2.05, 4.1, 2.1, .9);
  function lightPool({ x, z, width, depth }) {
    const pool = mesh(new THREE.PlaneGeometry(width, depth), material('#ffffff', { map: maps.glow, transparent: true, opacity: .2, depthWrite: false }), x, .045, z);
    pool.rotation.x = -Math.PI / 2; return keep(pool);
  }
  const lightPools = [lightPool(GROVE.light), lightPool(MEADOW.light)];
  // Birch grove: pale trunks stand behind the trail, around soft shafts of light.
  for (const [x, z, size] of GROVE.birches) tree(x, z, 'birch', size, artRng);
  const shafts = GROVE.shafts.map(([x, z], i) => keep(prop('sunRays', x, z, 2.3 + i * .35, 5.4, .05, { opacity: .32 })));
  // Brook: dark roots on the trail-side bank and a few still reflections on the water.
  for (const [x, z] of BROOK_ART.roots) prop('brookRoots', x, z, 2.7, 1.35, .02);
  BROOK_ART.reflections.forEach(([x, z, size], i) => {
    const sheen = mesh(new THREE.PlaneGeometry(size * 1.7, size * .6), material('#eef5e8', { map: maps.glow, transparent: true, opacity: .2, depthWrite: false }), x, .056, z);
    sheen.rotation.set(-Math.PI / 2, 0, -.55 + i * .25);
  });

  // Practice spots: a song stone beside each one, and a single answering response.
  const practiceArt = PRACTICE_SPOTS.map(spot => {
    const art = PRACTICE_ART[spot.id];
    const ring = keep(mesh(new THREE.RingGeometry(.9, .94, 40), material('#fff0bb', { transparent: true, opacity: .4, side: THREE.DoubleSide, depthWrite: false }), spot.x, .07, spot.z));
    ring.rotation.x = -Math.PI / 2;
    prop('songStone', art.marker[0], art.marker[1], 1, 1, .02);
    const entry = { spot, ring };
    if (art.response.birch) {
      const [x, z] = art.response.birch;
      tree(x, z, 'birch', .62, artRng);
      // The bird perches on the camera side of the crown, in front of its leaves.
      entry.singer = keep(prop('birdPerched', x + .95, z + .95, .82, .82, 1.75));
      entry.note = keep(prop('noteClean', x + .95, z + .95, .44, .44, 2.45, { opacity: 0 }));
      entry.voice = 'birdSinging'; entry.note.renderOrder = 1;
    } else if (art.response.animal) {
      const [x, z] = art.response.animal;
      shadow(x, z, .9, .5, .4);
      entry.singer = keep(prop('hare', x, z, 1.05, 1.05, .02));
      entry.note = keep(prop('noteWobbly', x + .1, z + .1, .46, .46, 1.05, { opacity: 0 }));
    } else {
      const [x, z] = art.response.water;
      entry.bloom = keep(mesh(new THREE.PlaneGeometry(2.4, 1.6), material('#ffffff', { map: atlas.cell('reflectionBloom'), transparent: true, opacity: 0, depthWrite: false }), x, .058, z));
      entry.bloom.rotation.x = -Math.PI / 2; entry.bloom.visible = false;
    }
    for (const object of [entry.singer, entry.note]) if (object) object.userData.base = object.position.clone();
    return entry;
  });

  // Garden pieces that answer each restoration song. They keep their own colors.
  const mushrooms = WOODLAND_MUSHROOMS.map(([x, z, size]) => ({
    size,
    stem: keep(prop('stem', x, z, .26 * size, .72 * size, .02)),
    cap: keep(prop('capBrown', x, z + .02, .64 * size, .64 * size, .02)),
  }));
  const tufts = MEADOW_TUFTS.map(({ x, z }) => {
    const object = keep(sprite(maps.grasses, x, z, .78, .62, .03));
    if (inCourse(x, z)) coursePlants.push(object);
    return object;
  });
  keep(prop('wateringCan', COTTAGE_ART.can[0], COTTAGE_ART.can[1], .9, .9, .02));
  const canGlint = keep(prop('wetGlint', COTTAGE_ART.can[0] + .12, COTTAGE_ART.can[1] + .12, .34, .34, .52, { opacity: 0 }));
  const sprouts = COTTAGE_ART.sprouts.map(([x, z]) => keep(sprite(maps.potatoLeaves, x, z, .8, .62, .1)));
  const sproutDrops = COTTAGE_ART.sprouts.map(([x, z]) => keep(prop('drip', x + .16, z + .08, .15, .15, .46, { opacity: 0 })));
  const fenceGlints = COTTAGE_ART.fenceGlints.map(([x, z]) => keep(prop('wetGlint', x, z + .1, .26, .26, .5, { opacity: 0 })));
  canGlint.visible = false;
  const restorations = siteObjects.map(site => {
    const tuftU = site.id === 'meadow' ? MEADOW_TUFTS.map(tuft => tuft.u) : [];
    return { site, target: createRestorationState(site.id, tuftU), display: createRestorationState(site.id, tuftU) };
  });
  const dryBed = new THREE.Color('#907757'), wetBed = new THREE.Color('#52633b');
  const dryPlant = new THREE.Color('#9f9470'), freshPlant = new THREE.Color('#ffffff'), dryFlower = new THREE.Color('#918366');

  // Quiz props, one group per question, shown only inside their own encounter.
  const quizGroups = Object.fromEntries(Object.entries(QUIZ_PROPS).map(([quizId, parts]) => {
    const group = keep(new THREE.Group()); group.name = `quiz-props-${quizId}`; group.visible = false; outdoors.add(group);
    const pieces = parts.map(part => {
      const mat = new THREE.SpriteMaterial({ map: atlas.cell(part.cell), transparent: true, depthWrite: false, alphaTest: .02,
        ...(part.glow ? { blending: THREE.AdditiveBlending } : {}) });
      materials.add(mat);
      const object = new THREE.Sprite(mat); object.center.set(.5, 0);
      const x = part.x * SCREEN_RIGHT[0] + (part.d || 0) * TOWARD_CAMERA[0], z = part.x * SCREEN_RIGHT[1] + (part.d || 0) * TOWARD_CAMERA[1];
      object.position.set(x, part.y || 0, z); group.add(object);
      return { part, object, x, z, cell: atlas.cell(part.cell), alt: part.alt ? atlas.cell(part.alt) : null, still: part.still ? atlas.cell(part.still) : null };
    });
    return [quizId, { group, pieces }];
  }));
  const partPose = { dx: 0, dy: 0, scaleX: 1, opacity: 1, useAlt: false, useStill: false };
  let shownQuiz = null, revealTime = 0;
  const quizView = { animalId: null, quizId: null, answered: false };

  // Gathering: a hand-to-ground puff, a little lifted soil, and a landing in the basket.
  const gatherDust = keep(prop('dustPuff', 0, 0, .95, .48, .03, { opacity: 0 }));
  const gatherSoil = keep(prop('soilCrumbs', 0, 0, 1.05, .52, .06, { opacity: 0 }));
  const basketLanding = keep(prop('wetGlint', 0, 0, .34, .34, 1, { opacity: 0, color: '#fff1c4' }));
  gatherDust.visible = gatherSoil.visible = basketLanding.visible = false;
  let landingAge = 1;
  // The gather pose always faces screen right: the hand meets the ground to the right of
  // Hana's feet, and the basket rides at her other side. Offsets are screen right, height.
  const GATHER_HAND = .8, BASKET_RIM = [-.37, 1.2];

  // The fixed camera never reaches the horizon, so the meadow's distant ridge is
  // a painted band fixed to the view: the top fifth, set where its lower edge meets the ground.
  scene.add(camera);
  const ridgeMaterial = new THREE.MeshBasicMaterial({ map: ridgeMap, transparent: true, opacity: 0, fog: false, depthWrite: false });
  materials.add(ridgeMaterial); palette.add(ridgeMaterial);
  const ridgeGeometry = new THREE.PlaneGeometry(1, 1); geometries.add(ridgeGeometry);
  const ridge = new THREE.Mesh(ridgeGeometry, ridgeMaterial);
  ridge.name = 'mountain-backdrop'; ridge.renderOrder = -1; ridge.frustumCulled = false; ridge.visible = false;
  camera.add(ridge);
  const RIDGE_ANGLE = THREE.MathUtils.degToRad(19.5), CAMERA_PITCH = Math.PI / 6, RIDGE_PEAK = 1180 / 2048;
  let ridgeOpacity = 0;
  const peekCorner = new THREE.Vector3();
  function overlapsProjector(slot) {
    const bounds = familyFinale.projectorBounds();
    if (!(bounds.width > 0 && bounds.height > 0)) return false;
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (let corner = 0; corner < 4; corner++) {
      peekCorner.set(slot.x + (corner % 2 - .5) * slot.size, slot.y + (corner > 1 ? slot.size : 0), HOUSE_BOUNDS.minZ + .36).project(camera);
      const sx = (peekCorner.x + 1) * width / 2, sy = (1 - peekCorner.y) * height / 2;
      left = Math.min(left, sx); right = Math.max(right, sx); top = Math.min(top, sy); bottom = Math.max(bottom, sy);
    }
    return right > bounds.left && left < bounds.left + bounds.width && bottom > bounds.top && top < bounds.top + bounds.height;
  }

  // The front and right walls are cut away so every family member stays visible.
  activeGroup = house;
  const roomWood = solidMaterial('#f1d8b1', { map: cottageMaps.wood }), roomEdge = solidMaterial('#a28d72', { map: cottageMaps.wood });
  const plaster = material('#ffffff', { map: cottageMaps.plaster }), linen = solidMaterial('#e9dcc0');
  const roomWidth = HOUSE_BOUNDS.maxX - HOUSE_BOUNDS.minX;
  const roomDepth = HOUSE_BOUNDS.maxZ - HOUSE_BOUNDS.minZ;
  mesh(new THREE.BoxGeometry(roomWidth + .6, .35, roomDepth + .6), roomEdge, 0, -.19, 0);
  for (let row = 0; row < 24; row++) {
    const z = HOUSE_BOUNDS.minZ + (row + .5) * roomDepth / 24;
    mesh(new THREE.BoxGeometry(roomWidth, .07, roomDepth / 24 - .035), material(row % 3 ? '#e5cfac' : '#f5dfbd', { map: cottageMaps.wood }), 0, -.01, z);
    for (const x of [-6 + row % 3 * 2, 3 + row % 4]) mesh(new THREE.BoxGeometry(.025, .012, roomDepth / 24 - .06), roomEdge, x, .03, z);
  }
  mesh(new THREE.BoxGeometry(roomWidth + .3, 4.4, .28), plaster, 0, 2.2, HOUSE_BOUNDS.minZ - .14);
  mesh(new THREE.BoxGeometry(.28, 4.4, roomDepth), plaster, HOUSE_BOUNDS.minX - .14, 2.2, 0);
  for (const y of [.2, 4.25]) {
    mesh(new THREE.BoxGeometry(roomWidth + .4, .18, .33), roomWood, 0, y, HOUSE_BOUNDS.minZ);
    mesh(new THREE.BoxGeometry(.33, .18, roomDepth + .2), roomWood, HOUSE_BOUNDS.minX, y, 0);
  }
  for (const x of [-9.85, 9.85]) mesh(new THREE.BoxGeometry(.22, 4.45, .38), roomWood, x, 2.2, -8);
  mesh(new THREE.BoxGeometry(.34, 4.45, .24), roomWood, -10, 2.2, 7.85);
  function windowAt(x, z, side = false) {
    const frame = mesh(new THREE.BoxGeometry(2.8, 1.9, .14), roomWood, x, 2.65, z);
    const glass = mesh(new THREE.BoxGeometry(2.45, 1.55, .16), material('#ffffff', { map: windowMap }), x, 2.65, z + .03);
    const upright = mesh(new THREE.BoxGeometry(.1, 1.65, .2), linen, x, 2.65, z + .1);
    const cross = mesh(new THREE.BoxGeometry(2.5, .1, .2), linen, x, 2.65, z + .1);
    const sill = mesh(new THREE.BoxGeometry(3.05, .14, .5), roomWood, x, 1.65, z + .15);
    const rod = mesh(new THREE.CylinderGeometry(.035, .035, 3.25, 8), roomEdge, x, 3.75, z + .24);
    rod.rotation.z = Math.PI / 2;
    const curtains = [-1, 1].map(edge => {
      const geometry = new THREE.PlaneGeometry(.64, 2.05, 12, 12), points = geometry.attributes.position;
      for (let i = 0; i < points.count; i++) {
        const px = points.getX(i), py = points.getY(i), gather = Math.exp(-(((py + .25) / .38) ** 2));
        points.setXYZ(i, px * (1 - gather * .35) + edge * gather * .12, py, Math.cos(px * 38) * .045);
      }
      geometry.computeVertexNormals();
      const curtain = mesh(geometry, solidMaterial('#fff5df', { map: cottageMaps.curtain, side: THREE.DoubleSide }), x + edge * 1.2, 2.7, z + .23);
      curtain.name = 'embroidered-curtain'; return curtain;
    });
    if (side) for (const object of [frame, glass, upright, cross, sill, rod, ...curtains]) {
      object.rotation.y = Math.PI / 2;
      const offset = object.position.x - x;
      object.position.x = x + (object.position.z - z);
      object.position.z = z - offset;
    }
  }
  windowAt(-3.4, -7.79); windowAt(6.2, -7.79); windowAt(-9.79, 2.5, true);
  // Painted pools of window light stay on the floor and leave all aisles open.
  // Window light is cool beside the stove's warm glow.
  for (const [x, z] of [[-3.4, -5.3], [6.2, -5.3], [-7.2, 2.5]]) {
    const beam = new THREE.Shape();
    beam.moveTo(-1.1, -1.8); beam.lineTo(1.1, -1.8); beam.lineTo(2.7, 2.4); beam.lineTo(.2, 2.4); beam.closePath();
    const light = mesh(new THREE.ShapeGeometry(beam), material('#dde8e4', { transparent: true, opacity: .2, depthWrite: false }), x, .042, z);
    light.rotation.x = -Math.PI / 2;
  }
  // Animals answered on the walk may look in at supper, behind the family.
  const windowPeeks = Object.entries(WINDOW_CALLBACKS).map(([id, slot]) => {
    const cell = `peek${id[0].toUpperCase()}${id.slice(1)}`;
    const peek = mesh(new THREE.PlaneGeometry(slot.size, slot.size), material('#e6ece0', { map: atlas.cell(cell), transparent: true, alphaTest: .05, depthWrite: false }),
      slot.x, slot.y + slot.size / 2, HOUSE_BOUNDS.minZ + .36);
    peek.name = `window-${id}`; peek.visible = false;
    return { id, cell, slot, peek };
  });
  let disposed = false;
  painted.ready.then(() => {
    if (disposed) return;
    for (const { id, cell, slot } of windowPeeks) atlas.paintPeek(cell, painted.creatures[CREATURES.findIndex(creature => creature.id === id)][0].image, slot.flip);
  }).catch(() => {});
  // Woven rug and embroidered bands echo the cottage's blue and red colors.
  const rug = mesh(new THREE.PlaneGeometry(8.8, 5.6), material('#ffffff', { map: clothMap }), 0, .055, 2.3);
  rug.rotation.x = -Math.PI / 2;
  for (const z of [-.15, .18, 4.42, 4.75]) ribbon([[-4.2, z], [4.2, z]], .08, '#e7cea0', .06);
  for (let x = -3.7; x <= 3.7; x += .75) {
    const diamond = mesh(new THREE.PlaneGeometry(.34, .34), material('#e9d2a5'), x, .065, 2.3);
    diamond.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
  }
  const welcomeMat = mesh(new THREE.PlaneGeometry(3.2, 1.1), material('#728b7b'), 0, .06, 7.25);
  welcomeMat.rotation.x = -Math.PI / 2;
  const furniture = Object.fromEntries(HOUSE_OBSTACLES.map(item => [item.id, item]));
  const john = HOUSE_TARGETS[0], cot = furniture.cot;
  const johnFigure = sprite(painted.actions[9], john.x, john.z, 3.3, 3.3, .07, { animated: true });
  johnFigure.name = 'john';
  const johnShadow = shadow(john.x, john.z, 1.7, 1, .6);
  const aldoCot = sprite(painted.aldo[0], cot.x, cot.z, cot.radius * 2, cot.radius * 2, .07, { animated: true });
  aldoCot.name = 'aldo-in-cot';
  const blanket = mesh(new RoundedBoxGeometry(.8, .12, .6, 2, .04), material('#b9cfc0', { map: cottageMaps.curtain }), cot.x + 1.6, .085, cot.z - .6);
  blanket.name = 'folded-baby-blanket';
  const trayX = john.x - 1.6, trayZ = john.z + .1;
  const tray = mesh(new RoundedBoxGeometry(1.5, .1, .85, 2, .04), roomEdge, trayX, .95, trayZ);
  tray.name = 'john-bowl-tray';
  for (const x of [-.55, .55]) for (const z of [-.25, .25]) mesh(new THREE.BoxGeometry(.1, .9, .1), roomEdge, trayX + x, .45, trayZ + z);
  const bowlProps = [0, 1].map(i => mesh(new THREE.CylinderGeometry(.3, .2, .18, 24), linen, trayX, 1.1 + i * .15, trayZ));
  const cotShadow = shadow(cot.x, cot.z, cot.radius * 2.35, cot.radius * 1.72, .45);
  const familyIndicator = sprite(maps.conversation, john.x, john.z, .65, .65, 3.05);
  const percy = sprite(painted.cat[0], HOUSE_CAT.x, HOUSE_CAT.z, 1.05, 1.05, .03, { animated: true });
  const percyShadow = shadow(HOUSE_CAT.x, HOUSE_CAT.z, 1, .65, .5);
  const catRug = mesh(new THREE.CylinderGeometry(.65, .65, .035, 32), material('#aa7354'), HOUSE_CAT.x, .02, HOUSE_CAT.z);
  catRug.scale.z = .7;
  const prep = furniture.worktop, stove = furniture.stove, table = furniture.table;
  // Illustrated furniture stays centered on the shared walking obstacle positions.
  shadow(prep.x, prep.z, 2.8, 1.7, .55);
  mesh(new RoundedBoxGeometry(2.6, 1.4, 1.4, 2, .045), roomWood, prep.x, .76, prep.z);
  mesh(new RoundedBoxGeometry(2.9, .17, 1.65, 2, .06), roomEdge, prep.x, 1.52, prep.z);
  for (const x of [-.66, .66]) {
    mesh(new RoundedBoxGeometry(1.15, 1.12, .05, 1, .02), solidMaterial('#b0b490', { map: cottageMaps.wood }), prep.x + x, .78, prep.z + .73);
    mesh(new THREE.SphereGeometry(.055, 8, 6), linen, prep.x + x * .3, .91, prep.z + .79);
  }
  const board = mesh(new RoundedBoxGeometry(1.2, .09, .72, 2, .035), solidMaterial('#f1d9b1', { map: cottageMaps.wood }), prep.x, 1.59, prep.z);
  board.rotation.y = -.2;
  const prepPotatoes = [];
  for (let i = 0; i < 3; i++) {
    const item = mesh(new THREE.SphereGeometry(.17, 16, 12), solidMaterial('#bc955a'), prep.x - .3 + i * .27, 1.72, prep.z + .04);
    item.scale.set(1.2, .7, .85); prepPotatoes.push(item);
  }
  mesh(new THREE.BoxGeometry(.6, .04, .1), solidMaterial('#aab6a2'), prep.x + .2, 1.67, prep.z - .25);
  mesh(new THREE.BoxGeometry(.24, .07, .13), roomEdge, prep.x + .58, 1.68, prep.z - .25);
  // A crock and two wooden spoons sit on the existing worktop, behind its action.
  const pottery = solidMaterial('#d4bb8b', { map: cottageMaps.plaster });
  mesh(new THREE.CylinderGeometry(.19, .15, .38, 20), pottery, prep.x - 1, 1.78, prep.z - .25);
  mesh(new THREE.CylinderGeometry(.145, .145, .012, 20), material('#66543d'), prep.x - 1, 1.974, prep.z - .25);
  for (const side of [-1, 1]) {
    const handle = mesh(new THREE.CylinderGeometry(.025, .025, .58, 8), roomWood, prep.x - 1 + side * .075, 2.03, prep.z - .25);
    handle.rotation.z = side * .16;
    const spoon = mesh(new THREE.SphereGeometry(.085, 12, 8), roomWood, prep.x - 1 - side * .015, 2.31, prep.z - .25);
    spoon.scale.set(1, 1.35, .45);
  }
  shadow(stove.x, stove.z, 2.7, 1.6, .5);
  const tile = solidMaterial('#a1c2b2', { map: cottageMaps.plaster }), iron = solidMaterial('#465953');
  mesh(new RoundedBoxGeometry(2, 1.8, 1.5, 2, .08), tile, stove.x, .94, stove.z);
  mesh(new RoundedBoxGeometry(2.12, .12, 1.62, 2, .04), iron, stove.x, 1.9, stove.z);
  for (let y = .35; y < 1.8; y += .38) mesh(new THREE.BoxGeometry(2.02, .018, .03), linen, stove.x, y, stove.z + .76);
  mesh(new THREE.BoxGeometry(.8, .65, .06), iron, stove.x, .75, stove.z + .79);
  const stoveFire = mesh(new THREE.BoxGeometry(.55, .35, .02), material('#e5aa5f'), stove.x, .76, stove.z + .83);
  mesh(new THREE.CylinderGeometry(.13, .13, 2.5, 12), iron, stove.x, 3.05, stove.z - .54);
  mesh(new THREE.CylinderGeometry(.42, .32, .45, 20), solidMaterial('#b7a675'), stove.x, 2.17, stove.z + .12);
  mesh(new THREE.TorusGeometry(.39, .035, 8, 24), linen, stove.x, 2.42, stove.z + .12).rotation.x = Math.PI / 2;
  const steam = [0, 1, 2].map(i => {
    const object = sprite(maps.glow, stove.x - .25 + i * .25, stove.z, .65, .9, 2.08 + i * .22, { color: '#fff1d2', opacity: .22 });
    object.center.set(.5, .5); return object;
  });
  const stoveGlow = mesh(new THREE.PlaneGeometry(4.6, 3.2), material('#ffc684', { map: maps.glow, transparent: true, opacity: .14, depthWrite: false }), stove.x, .045, stove.z + 1.9);
  stoveGlow.rotation.x = -Math.PI / 2;
  const hearthLight = new THREE.PointLight('#ffce91', 3, 8, 2);
  hearthLight.position.set(stove.x, 1.3, stove.z + 1); house.add(hearthLight);
  shadow(table.x, table.z, 2.9, 1.8, .5);
  mesh(new RoundedBoxGeometry(3.25, .18, 1.85, 2, .07), roomWood, table.x, 1.4, table.z);
  for (const x of [-1.3, 1.3]) for (const z of [-.65, .65]) mesh(new THREE.BoxGeometry(.16, 1.35, .16), roomEdge, table.x + x, .7, table.z + z);
  mesh(new THREE.BoxGeometry(.55, .025, 1.88), material('#ffffff', { map: cottageMaps.curtain }), table.x, 1.51, table.z);
  for (const x of [-2, 2]) {
    mesh(new THREE.BoxGeometry(.9, .14, .9), roomWood, table.x + x, .78, table.z);
    mesh(new THREE.BoxGeometry(.14, 1.55, .9), roomEdge, table.x + x * 1.2, 1.04, table.z);
    for (const z of [-.33, .33]) mesh(new THREE.BoxGeometry(.12, .74, .12), roomEdge, table.x + x, .37, table.z + z);
  }
  const dinner = [], supperSteam = [];
  for (const x of [-.65, .65]) {
    const plate = mesh(new THREE.CylinderGeometry(.32, .29, .05, 32), linen, table.x + x, 1.51, table.z);
    const meal = mesh(new THREE.SphereGeometry(.23, 16, 10), solidMaterial('#d7bb78'), table.x + x, 1.57, table.z);
    meal.scale.set(1, .35, 1); dinner.push(meal);
    const vapor = sprite(maps.glow, table.x + x, table.z, .34, .62, 1.7, { color: '#fff6e8', opacity: 0 });
    vapor.center.set(.5, .5); vapor.visible = false; supperSteam.push(vapor);
    mesh(new THREE.CylinderGeometry(.13, .1, .23, 24), solidMaterial('#9ab3a1'), table.x + x, 1.63, table.z - .46);
    plate.rotation.y = .15;
  }
  // A shelf, drying herbs, and a wall cloth give the small room a lived-in feel.
  mesh(new RoundedBoxGeometry(2.7, .12, .5, 2, .035), roomWood, -7.2, 3, -7.6);
  for (const x of [-8.1, -7.5, -6.9]) {
    mesh(new THREE.CylinderGeometry(.17, .14, .35, 20), linen, x, 3.25, -7.55);
    mesh(new THREE.TorusGeometry(.1, .025, 8, 16), linen, x + .18, 3.24, -7.55);
  }
  const herbDark = solidMaterial('#637f5c'), herbPale = solidMaterial('#9aa77a');
  for (const x of [-1.6, 1.65]) {
    mesh(new THREE.CylinderGeometry(.018, .018, .9, 6), roomEdge, x, 3.1, -7.66);
    for (let leaf = 0; leaf < 8; leaf++) {
      const herb = mesh(new THREE.SphereGeometry(.12, 10, 6), leaf % 2 ? herbDark : herbPale, x + (leaf % 2 ? -.13 : .13), 3.4 - Math.floor(leaf / 2) * .19, -7.59);
      herb.scale.set(.75, 1.7, .35); herb.rotation.z = leaf % 2 ? -.65 : .65;
    }
  }
  mesh(new THREE.BoxGeometry(.04, 1.7, 1.1), material('#fff3d8', { map: clothMap }), -9.8, 2.65, -2);
  for (const y of [1.96, 2.1, 3.25, 3.39]) mesh(new THREE.BoxGeometry(.06, .08, 1.04), material('#af5949'), -9.76, y, -2);
  const houseMarker = mesh(new THREE.RingGeometry(.82, .91, 48), material('#fff2bc', { side: THREE.DoubleSide, transparent: true, opacity: .85, depthWrite: false }), -6, .075, 0);
  houseMarker.rotation.x = -Math.PI / 2;

  activeGroup = people;
  const hana = sprite(painted.actions[0], START.x, START.z, 3.15, 3.15, .07, { animated: true });
  hana.name = 'hana';
  const apron = document.createElement('canvas');
  apron.width = 288; apron.height = 96;
  const embroidery = new THREE.CanvasTexture(apron);
  embroidery.colorSpace = THREE.SRGBColorSpace;
  const stitches = sprite(embroidery, 0, 0, .68, .225);
  stitches.renderOrder = 1;
  let stitchedOrder = '', artReady = false;
  painted.ready.then(() => { artReady = true; }, () => {});
  function stitchSingers(singers) {
    const context = apron.getContext('2d');
    context.clearRect(0, 0, apron.width, apron.height);
    singers.forEach((singer, i) => {
      const image = painted.creatures[CREATURES.findIndex(animal => animal.id === singer)][0].image;
      const x = 48 + i * 96;
      context.beginPath(); context.arc(x, 48, 44, 0, Math.PI * 2);
      context.fillStyle = '#ffdb91'; context.fill();
      context.strokeStyle = '#a95631'; context.lineWidth = 6; context.setLineDash([6, 3]); context.stroke();
      context.drawImage(image, x - 39, 8, 78, 78);
    });
    embroidery.needsUpdate = true;
  }
  const tearJar = sprite(jarMaps[0][0], START.x, START.z, .7, .88, 1.05);
  tearJar.name = 'tear-jar'; tearJar.visible = false;
  const songMotes = Array.from({ length: 4 }, () => {
    const mote = sprite(maps.glow, START.x, START.z, .16, .16, 2.2, { color: '#fff1c4', opacity: 0, blending: THREE.AdditiveBlending });
    mote.name = 'song-mote'; mote.center.set(.5, .5); mote.visible = false; return mote;
  });
  const hanaShadow = shadow(START.x, START.z, 1.7, 1, .8);
  const radiance = sprite(maps.glow, START.x, START.z, 5.8, 6.2, 1.8, { color: FAIRIES[0].color, blending: THREE.AdditiveBlending, opacity: 0 });
  radiance.center.set(.5, .5);
  const crownHalo = sprite(maps.glow, START.x, START.z, 3.2, 3.2, 2.7, { color: FAIRIES[1].color, blending: THREE.AdditiveBlending, opacity: 0 });
  crownHalo.center.set(.5, .5);
  const crownPetals = FAIRIES.map((fairy, i) => {
    const petal = sprite(maps.glow, START.x, START.z, .22, .38, 2.7, { color: fairy.color, opacity: .8 });
    petal.name = 'forest-crown-accent'; return petal;
  });
  // The blouse's embroidery opens into a branch-and-star frame for the reveal, then fades once.
  const embroideryFrame = Array.from({ length: 9 }, (_, i) => {
    const kind = i % 3 === 1 ? 'emBranch' : i % 3 === 2 ? 'emFlower' : 'emStar';
    const angle = Math.PI * (-.12 + i / 8 * 1.24);
    const piece = sprite(atlas.cell(kind), START.x, START.z, kind === 'emBranch' ? .78 : .6, kind === 'emBranch' ? .78 : .6, 1.6,
      { color: FAIRIES[i % 3].color, opacity: 0 });
    piece.name = 'goddess-embroidery'; piece.center.set(.5, .5); piece.visible = false; piece.renderOrder = 1;
    piece.material.rotation = kind === 'emBranch' ? angle - Math.PI / 2 : 0;
    return { piece, angle, size: piece.scale.x };
  });
  const familyFinale = createFamilyFinale(scene, painted, maps.shadow);
  activeGroup = outdoors;
  // Soft motes use one draw call, even on small screens.
  const moteCount = 72, motePositions = new Float32Array(moteCount * 3), moteOrigins = [];
  for (let i = 0; i < moteCount; i++) {
    const x = BOUNDS.minX + rng() * (BOUNDS.maxX - BOUNDS.minX), z = BOUNDS.minZ + rng() * (BOUNDS.maxZ - BOUNDS.minZ), y = .6 + rng() * 5;
    moteOrigins.push({ x, y, z, phase: rng() * 6.28 });
    motePositions.set([x, y, z], i * 3);
  }
  const moteGeo = new THREE.BufferGeometry(); geometries.add(moteGeo);
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({ map: maps.glow, color: '#fff4c4', size: .28, transparent: true, opacity: .7, depthWrite: false, blending: THREE.AdditiveBlending });
  materials.add(moteMat); const motes = new THREE.Points(moteGeo, moteMat); outdoors.add(motes);
  const butterflies = [];
  const wingGeometry = new THREE.SphereGeometry(1, 6, 4);
  const wingMaterial = solidMaterial('#edca78');
  for (const [x, z] of [[3, -29], [8, -34], [14, -29], [-21, -8]]) {
    const insect = new THREE.Group(); insect.position.set(x, .9, z); outdoors.add(insect);
    const wings = [-1, 1].map(side => {
      geometries.add(wingGeometry);
      const wing = new THREE.Mesh(wingGeometry, wingMaterial);
      wing.scale.set(.14, .025, .09); wing.position.x = side * .1; insect.add(wing); return wing;
    });
    butterflies.push({ insect, wings, x, z });
  }
  const shadeMap = canopyTexture(occluders, randomSource(761), 96);
  const canopy = mesh(new THREE.PlaneGeometry(96, 96), material('#ffffff', {
    map: shadeMap, transparent: true, opacity: .78, depthWrite: false,
  }), 0, .029, 0);
  canopy.rotation.x = -Math.PI / 2;
  canopy.renderOrder = -1;
  // Record every outdoor scenery color once. Chapter changes then derive from these bases.
  (function paint(object) {
    if (unpainted.has(object)) return;
    if (object.material && object.material.blending !== THREE.AdditiveBlending) palette.add(object.material);
    object.children.forEach(paint);
  })(outdoors);
  const trailLife = createTrailLife({ outdoors, shadowMap: maps.shadow, trunks: occluders });
  const outdoorSky = palette.addColor(new THREE.Color('#b7c9b0')), indoorSky = new THREE.Color('#c3ad8b');

  const focus = new THREE.Vector3(-8, 0, 18);
  const desiredFocus = new THREE.Vector3();
  const lastPosition = new THREE.Vector2(), lead = new THREE.Vector2(), ahead = new THREE.Vector2();
  let hanaStance = 0;
  const aldoHoldOffset = new THREE.Vector3();
  const cameraOffset = new THREE.Vector3();
  const projectedInteraction = new THREE.Vector3(), projectedEdge = new THREE.Vector3();
  const projectedPlayer = new THREE.Vector3(), projectedBase = new THREE.Vector3(), projectedTop = new THREE.Vector3();
  const tearDestination = new THREE.Vector3();
  const fireLight = new THREE.Color('#e5aa5f');
  let width = 1, height = 1, cameraDistance = 32, elapsedWalk = 0;
  let previousScene = 'outdoors', previousPhase = 'intro', previousDance = false, transformationTime = 0;
  let previousGame = null;
  let sceneTime = 0;

  function resize() {
    width = Math.max(container.clientWidth, 1); height = Math.max(container.clientHeight, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height; camera.updateProjectionMatrix();
  }
  resize();

  // Use the current camera, including a zoom or a resize. Furniture and the
  // cottage map back to their reachable interaction spots, never their centers.
  function targetAt(game, clientX, clientY) {
    if (game !== previousGame || game.scene !== previousScene || game.phase !== 'playing' || game.adventure !== 'hana') return null;
    const rect = renderer.domElement.getBoundingClientRect();
    const px = clientX - rect.left, py = clientY - rect.top;
    const point = new THREE.Vector3();
    let best = null, score = 1;
    function check(target, { x, z }, y, rx, ry) {
      point.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
      const scale = -rect.height * camera.projectionMatrix.elements[5] / (2 * point.z);
      point.applyMatrix4(camera.projectionMatrix);
      if (Math.abs(point.x) > 1 || Math.abs(point.y) > 1 || Math.abs(point.z) > 1) return;
      const dx = (px - rect.width * (.5 + point.x / 2)) / Math.max(22, rx * scale);
      const dy = (py - rect.height * (.5 - point.y / 2)) / Math.max(22, ry * scale);
      if (dx * dx + dy * dy < score) { score = dx * dx + dy * dy; best = target; }
    }
    if (game.scene === 'house') {
      const positions = [johnFigure.position, cot, prep, stove, table];
      HOUSE_TARGETS.forEach((target, i) => {
        check(target, positions[i], i === 0 ? 1.55 : 1, 1.5, i < 2 ? 1.85 : 1.2);
        check(target, target, .08, .95, .6);
      });
      check(HOUSE_CAT, percy.position, .5, .65, .6);
    } else {
      check(HOME, cottageSite, 2.5, 3.3, 3.2);
      check(HOME, HOME, .08, 1.4, .8);
      for (const [i, potato] of potatoObjects.entries()) {
        if (potato.item.visible) check(POTATOES[i], POTATOES[i], .6, 1.8, 1.2);
      }
      for (const target of SONG_SITES) check(target, target, .45, 1.9, 1.15);
      for (const [i, fairy] of fairyObjects.entries()) check(FAIRIES[i], FAIRIES[i], fairy.object.position.y + 1.1, 1.2, 1.65);
      for (const target of creatureObjects) {
        check(target, target, target.height / 2, target.width / 2, target.height * .6);
        check(target, target.indicator.position, target.indicator.position.y + .35, .45, .45);
      }
      for (const { spot, singer } of practiceArt) {
        check(spot, spot, .7, 1.15, 1.15);
        if (singer) check(spot, singer.position, singer.position.y + .45, .65, .65);
      }
    }
    return best;
  }

  let dirtbikeArt = null, dirtbikeMaps = null, dirtbikeCourse = null;
  let riderFigure, riderShadow, tommyFigure, bikeWheels, bikeDust, lessonArt;
  let wheelAngle = 0, lastRideTime = 0, lastRideSession = null;
  function prepareDirtbike() {
    if (dirtbikeArt) return dirtbikeArt.ready;
    dirtbikeArt = painted.loadDirtbike();
    // Entry owns the visible error state. The lazy update path shares its promise.
    dirtbikeArt.ready.catch(() => {});
    dirtbikeMaps = createDirtbikeTextures();
    dirtbikeCourse = new THREE.Group(); dirtbikeCourse.name = 'john-dirtbike-course';
    dirtbikeCourse.visible = false; outdoors.add(dirtbikeCourse);
    const previousGroup = activeGroup; activeGroup = dirtbikeCourse;
    riderFigure = sprite(dirtbikeArt.rider[0], 0, 0, 3.1, 3.1, .07, { animated: true });
    riderFigure.name = 'john-rider';
    riderShadow = shadow(0, 0, 2.6, 1.4, .7);
    tommyFigure = sprite(dirtbikeArt.tommy[0], TOMMY.x, TOMMY.z, 3.1, 3.1, .07, { animated: true });
    tommyFigure.name = 'tommy-coach'; shadow(TOMMY.x, TOMMY.z, 1.5, .9, .65);
    bikeWheels = [0, 1].map(() => {
      const wheel = sprite(dirtbikeMaps.spokes, 0, 0, .6, .6, .1, { opacity: .26 });
      wheel.center.set(.5, .5); wheel.name = 'bike-wheel-spokes'; return wheel;
    });
    bikeDust = [0, 1, 2].map(() => {
      const dust = sprite(maps.glow, 0, 0, .5, .2, .1, { color: '#d4bd89', opacity: .2 });
      dust.center.set(.5, .5); dust.name = 'bike-dust'; return dust;
    });
    const courseBox = (box, landing = false) => {
      const group = new THREE.Group(); activeGroup.add(group);
      const previous = activeGroup; activeGroup = group;
      const fill = mesh(new THREE.PlaneGeometry(box.width, box.depth), material(landing ? '#f4e3af' : '#d2b87d',
        { transparent: true, opacity: landing ? .13 : .22, depthWrite: false }), box.x, .034, box.z);
      fill.rotation.x = -Math.PI / 2;
      const border = material(landing ? '#fcf0cc' : '#fff2ca');
      for (const side of [-1, 1]) {
        mesh(new THREE.BoxGeometry(box.width, .025, .07), border, box.x, .05, box.z + side * box.depth / 2);
        mesh(new THREE.BoxGeometry(.07, .025, box.depth), border, box.x + side * box.width / 2, .05, box.z);
      }
      if (landing) {
        for (const side of [-1, 1]) mesh(new THREE.BoxGeometry(.8, .025, .07), border, box.x, .055, box.z + side * .18);
      } else {
        const brake = mesh(new THREE.RingGeometry(.25, .34, 8), material('#4a5840', { side: THREE.DoubleSide }), box.x, .055, box.z);
        brake.rotation.x = -Math.PI / 2;
        mesh(new THREE.BoxGeometry(.34, .025, .08), border, box.x, .06, box.z);
      }
      activeGroup = previous;
      return group;
    };
    lessonArt = LESSONS.map((lesson, index) => {
      const group = new THREE.Group(); group.name = `dirtbike-lesson-${index + 1}`; dirtbikeCourse.add(group);
      activeGroup = group;
      const route = [lesson.start, ...lesson.gates, ...(lesson.stopBox ? [lesson.stopBox] : [])];
      for (let leg = 1; leg < route.length; leg++) {
        const from = route[leg - 1], to = route[leg];
        const dx = to.x - from.x, dz = to.z - from.z;
        const length = Math.hypot(dx, dz);
        const lane = mesh(new THREE.PlaneGeometry(length, 1.8), material('#bd9b65',
          { transparent: true, opacity: .28, depthWrite: false }), (from.x + to.x) / 2, .025, (from.z + to.z) / 2);
        lane.rotation.set(-Math.PI / 2, 0, -Math.atan2(dz, dx));
        for (let distance = 3; distance < length - 1; distance += 3) {
          const arrow = mesh(new THREE.PlaneGeometry(.65, .65), material('#ffffff',
            { map: dirtbikeMaps.arrow, transparent: true, opacity: .65, depthWrite: false }),
          from.x + dx * distance / length, .04, from.z + dz * distance / length);
          arrow.rotation.set(-Math.PI / 2, 0, -Math.atan2(dz, dx));
        }
      }
      const gates = lesson.gates.map(gate => {
        const entry = new THREE.Group(); group.add(entry); activeGroup = entry;
        const post = solidMaterial('#896b46', { map: woodMap });
        for (const side of [-1, 1]) mesh(new THREE.BoxGeometry(.1, .72, .1), post, gate.x, .36, gate.z + side * gate.width / 2);
        const sign = sprite(dirtbikeMaps.signs[gate.number - 1], gate.x, gate.z - gate.width / 2, 1.05, .86, .65);
        sign.name = `gate-${gate.number}-number`;
        const arrow = mesh(new THREE.PlaneGeometry(.8, .8), material('#ffffff', { map: dirtbikeMaps.arrow, transparent: true, depthWrite: false }), gate.x - .55, .06, gate.z);
        arrow.rotation.x = -Math.PI / 2;
        const stripe = mesh(new THREE.BoxGeometry(.055, .02, gate.width), material('#f6e3af', { transparent: true }), gate.x, .045, gate.z);
        if (gate.ramp) {
          const ramp = mesh(new THREE.BoxGeometry(.9, .14, 1.5), solidMaterial('#b79360', { map: woodMap }), gate.x - .15, .16, gate.z);
          ramp.rotation.z = .16; ramp.name = 'low-dirtbike-ramp';
          for (const x of [-.4, -.2, 0, .2]) {
            const slat = mesh(new THREE.BoxGeometry(.035, .018, 1.4), solidMaterial('#765c3e'), gate.x + x - .15, .24 + x * .16, gate.z);
            slat.rotation.z = .16;
          }
        }
        activeGroup = group;
        return { group: entry, sign, arrow, stripe };
      });
      const landing = lesson.landing ? courseBox(lesson.landing, true) : null;
      const stopBox = lesson.stopBox ? courseBox(lesson.stopBox) : null;
      return { group, gates, landing, stopBox };
    });
    activeGroup = previousGroup;
    return dirtbikeArt.ready;
  }

  function updateDirtbike(game, frozen) {
    const riding = game.adventure === 'john';
    for (const plant of coursePlants) plant.visible = !riding;
    if (!riding) { if (dirtbikeCourse) dirtbikeCourse.visible = false; return; }
    prepareDirtbike(); dirtbikeCourse.visible = true;
    const ride = game.ride, view = getDirtbikeView(game), player = game.player;
    if (lastRideSession !== ride.sessionId || ride.elapsed < lastRideTime) wheelAngle = 0;
    else wheelAngle += Math.max(0, ride.elapsed - lastRideTime) * ride.speed * 3;
    lastRideTime = ride.elapsed; lastRideSession = ride.sessionId;
    const direction = player.direction || 0;
    const hop = ride.hop && !ride.hop.landed;
    const lean = !reducedMotion.matches && ride.speed > .5 && Math.abs(ride.velocity.z) > .2;
    const row = reducedMotion.matches ? 0 : hop ? 8 : lean ? 4 : 0;
    const cell = row + [0, 12, 2, 14][direction];
    const pose = dirtbikeArt.rider[cell];
    const lift = hop ? ride.hop.height * (reducedMotion.matches ? .18 : 1) : 0;
    riderFigure.position.set(player.x, .07 + lift, player.z);
    riderShadow.position.set(player.x, .055, player.z);
    riderShadow.material.opacity = .7 - lift * .3;
    updateAnimatedMap(riderFigure.material, pose, ride.elapsed, reducedMotion.matches || frozen);
    updateAnimatedMap(tommyFigure.material, dirtbikeArt.tommy[view.stage === 'graduated' ? 2 : view.stage === 'briefing' ? 1 : 0], ride.elapsed, reducedMotion.matches || frozen);
    bikeWheels.forEach((wheel, index) => {
      const contact = pose.userData.wheels?.[index]; wheel.visible = Boolean(contact) && !reducedMotion.matches;
      if (!contact) return;
      const across = contact.x * 3.1;
      wheel.position.set(player.x + across * SCREEN_RIGHT[0] + .012, .07 + lift + contact.y * 3.1, player.z + across * SCREEN_RIGHT[1] + .012);
      wheel.scale.set(contact.radius * 6.2 * .72, contact.radius * 6.2, 1);
      wheel.material.rotation = wheelAngle * (direction % 2 ? -1 : 1);
    });
    bikeDust.forEach((dust, index) => {
      dust.visible = !reducedMotion.matches && !frozen && ride.speed > .6 && !hop;
      const age = (ride.elapsed * 1.7 + index / 3) % 1, speed = Math.max(ride.speed, .001);
      dust.position.set(player.x - ride.velocity.x / speed * (.5 + age * .6), .12 + age * .15,
        player.z - ride.velocity.z / speed * (.5 + age * .6));
      dust.material.opacity = (1 - age) * .22;
      dust.scale.set(.35 + age * .45, .16 + age * .2, 1);
    });
    lessonArt.forEach((art, index) => {
      art.group.visible = index === ride.lesson && view.stage !== 'graduated';
      art.gates.forEach((entry, gateIndex) => {
        const passed = gateIndex < ride.nextGate, active = gateIndex === ride.nextGate;
        entry.sign.material.opacity = passed ? .4 : 1;
        entry.arrow.material.opacity = passed ? .25 : active ? 1 : .65;
        entry.stripe.material.opacity = passed ? .25 : active ? 1 : .5;
      });
    });
  }

  function update(game, dt, time, moment = null, frozen = false, covered = false) {
    if (!frozen) sceneTime += dt;
    time = sceneTime;
    const resetPerformance = previousGame !== game;
    previousGame = game;
    const player = game.player || START;
    const johnRide = game.adventure === 'john';
    const motionTime = reducedMotion.matches ? 0 : time;
    for (const { insect, wings, x, z } of butterflies) {
      insect.position.set(x + Math.sin(motionTime * .7 + x) * .8, .9 + Math.sin(motionTime * 1.4 + z) * .3, z + Math.cos(motionTime * .5 + z) * .5);
      wings.forEach((wing, i) => { wing.rotation.z = (i ? 1 : -1) * Math.sin(motionTime * 14) * .8; });
    }
    const intro = game.phase === 'intro';
    const indoors = game.scene === 'house';
    const won = game.phase === 'won' && indoors;
    const dancing = won && game.ending === 'dance';
    const goddess = won && game.ending === 'goddess';
    const mobile = width <= 700;
    const exploring = !johnRide && !indoors && game.phase === 'playing' && !game.conversation
      && !game.activeSong && !game.actionAnimation && !moment;
    trailLife.update({ game, dt, enabled: exploring && !reducedMotion.matches, frozen, reset: resetPerformance });
    outdoors.visible = !indoors; house.visible = indoors;
    markRoute(player, !indoors && !johnRide && !intro ? landmarkRoute(game)?.route : null);
    glints.forEach((glint, i) => { glint.material.opacity = .68 + .32 * Math.sin(motionTime * 2.5 + i * 2); });
    foxReply.visible = game.potatoes.length === 1 && game.messageKey === 'Knock. One potato in the basket. The fox answers up the path.'
      && game.messageTime < 4.6 && game.messageTime > 2.6;
    foxReply.position.y = 2.2 + (reducedMotion.matches ? 0 : (4.6 - game.messageTime) * .5);
    // Outdoor light follows restored gardens. Nothing changes until the chapter does.
    const chapter = chapterFor(game);
    if (palette.apply(chapter)) {
      const light = CHAPTERS[chapter];
      for (const pool of lightPools) { pool.material.color.set(light.pool); pool.material.opacity = light.poolOpacity; }
      for (const shaft of shafts) shaft.material.color.set(light.pool);
    }
    scene.background.copy(indoors ? indoorSky : outdoorSky);
    scene.fog.color.copy(scene.background);
    desiredFocus.set(intro ? (mobile ? 0 : -2) : player.x,
      won ? -2.8 : .8, // Keep supper above the chooser, with the same focus throughout the reveal.
      intro ? 15 : player.z - .4);
    if (dancing) desiredFocus.set(0, mobile ? 2.4 : 3.4, 0);
    const animal = !indoors && CREATURES.find(subject => subject.id === game.conversation);
    const fairyId = game.activeSong?.kind === 'learn' ? game.activeSong.targetId
      : moment?.kind === 'fairy-gift' && !moment.focusReleased ? moment.subjectId : null;
    const care = indoors && !game.conversation && moment?.kind.startsWith('aldo-');
    const watchingJohn = indoors && moment?.kind === 'john-bowls' && !player.moving && Math.hypot(player.x - john.x, player.z - john.z) < 2.3;
    const subject = animal || FAIRIES.find(subject => subject.id === fairyId) || (!indoors && presentationSubject(moment));
    const framing = householdFrame(game, moment, width, height)
      || (!won && subject ? encounterFrame(player, subject, width, height, Boolean(animal)) : null);
    if (framing) desiredFocus.set(framing.x, framing.y, framing.z);
    const changedScene = resetPerformance || previousScene !== (indoors ? 'house' : 'outdoors') || (intro && previousPhase !== 'intro') || dancing !== previousDance;
    const factor = frozen && !resetPerformance && !reducedMotion.matches ? 0 : reducedMotion.matches || changedScene ? 1 : 1 - Math.exp(-Math.min(dt, .1) * (intro ? 2 : 5));
    // Ease toward the actual direction of travel, including click-to-walk.
    // Keep dialogue, the house, and the motorcycle course in their own framing.
    const walkingView = !intro && !indoors && !johnRide;
    ahead.set(player.x, player.z).sub(lastPosition);
    lastPosition.set(player.x, player.z);
    if (!walkingView || changedScene || framing || reducedMotion.matches) lead.set(0, 0);
    else if (!frozen) {
      if (!exploring || !player.moving || ahead.length() > 1) ahead.set(0, 0);
      else ahead.setLength(mobile ? 1.45 : 2.05);
      lead.lerp(ahead, 1 - Math.exp(-dt * 3.3));
    }
    desiredFocus.x += lead.x;
    desiredFocus.z += lead.y;
    focus.lerp(desiredFocus, factor);
    const danceDistance = Math.max(22, 9.8 / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect));
    const targetDistance = framing ? framing.distance : dancing ? danceDistance : intro ? (mobile ? 36 : 38) : won ? 27
      : walkingView ? (mobile ? 26 : 26.5) : mobile ? 28 : 32;
    cameraDistance = THREE.MathUtils.lerp(cameraDistance, targetDistance, factor);
    scene.fog.near = indoors || johnRide ? 68 : cameraDistance + 1;
    scene.fog.far = indoors || johnRide ? 122 : cameraDistance + 33;
    canopy.position.x = Math.sin(motionTime * .62) * .12;
    canopy.position.z = Math.sin(motionTime * .45) * .08;
    cameraOffset.set(cameraDistance * Math.cos(Math.PI / 6) * Math.SQRT1_2, cameraDistance * .5,
      cameraDistance * Math.cos(Math.PI / 6) * Math.SQRT1_2);
    camera.position.copy(focus).add(cameraOffset); camera.lookAt(focus); camera.updateMatrixWorld();
    hana.position.set(player.x, .07, player.z);
    hanaShadow.position.set(player.x, .055, player.z);
    // Ease the visible stance while leaving walking and interaction coordinates alone.
    const stance = framing?.stance ?? (animal ? (player.x - player.z <= animal.x - animal.z ? -.6 : .6) : 0);
    hanaStance = THREE.MathUtils.lerp(hanaStance, stance, factor);
    hana.position.x += hanaStance; hana.position.z -= hanaStance;
    hanaShadow.position.x = hana.position.x; hanaShadow.position.z = hana.position.z;
    if (player.moving && !reducedMotion.matches) elapsedWalk += dt;
    const walkPhase = elapsedWalk * 1.5;
    const frame = player.moving && !reducedMotion.matches ? Math.floor(walkPhase * painted.walkFrameCount) % painted.walkFrameCount : 0;
    if (resetPerformance) transformationTime = 0;
    transformationTime = goddess ? Math.min(3.2, transformationTime + Math.max(0, dt)) : 0;
    const transformation = goddess ? reducedMotion.matches ? 1 : transformationTime / 3.2 : 0;
    const lift = THREE.MathUtils.smoothstep(transformation, .2, .8) * .64;
    const transformed = transformation >= .65;
    const direction = player.direction || 0;
    const idleFrame = reducedMotion.matches ? 0 : motionTime % 5.3 > 5.13 ? 1 : Math.floor(motionTime / 3) % 2 ? 2 : 0;
    const action = game.actionAnimation;
    const actionPose = action?.kind === 'prepare' ? 5 : action?.kind === 'cook' ? 6 : action?.kind === 'serve' ? 7 : 0;
    const petFacesLeft = HOUSE_CAT.x - player.x - (HOUSE_CAT.z - player.z) < 0;
    const actionMap = action?.kind === 'gather' ? painted.gather[actionFrame(action.progress, painted.gather.length)]
      : action?.kind === 'pet' ? painted.pet[actionFrame(action.progress, painted.petFrameCount) + (petFacesLeft ? painted.petFrameCount : 0)]
      : painted.actions[actionPose];
    const performance = game.activeSong;
    const phrase = performance ? phrases[performance.songId] : null;
    const responseTime = performance && performance.phase !== 'call' && performance.kind !== 'preview' ? performance.elapsed : -1;
    const note = phrase?.notes.find(note => responseTime >= note.at && responseTime < note.at + note.duration);
    const sounding = note?.note != null;
    const singFrame = !sounding ? (responseTime < 0 ? 0 : painted.singFrameCount - 1) : reducedMotion.matches ? 2 : cycleFrame(responseTime, 3, painted.singFrameCount);
    const songTarget = performance && (performance.kind === 'learn' ? FAIRIES : performance.kind === 'restore' ? SONG_SITES : PRACTICE_SPOTS).find(target => target.id === performance.targetId);
    const singLeft = songTarget && songTarget.x - songTarget.z < player.x - player.z;
    const careFrame = care ? reducedMotion.matches ? 3 : Math.min(3, Math.floor(moment.elapsed / .28)) : 0;
    const hanaMap = transformed ? painted.actions[8] : won ? painted.actions[7] : care ? painted.care[careFrame] : watchingJohn ? painted.idle[6] : animal ? painted.idle[player.x - player.z <= animal.x - animal.z ? 0 : 6] : performance ? painted.sing[singFrame + (singLeft ? painted.singFrameCount : 0)]
      : action ? actionMap : player.moving || direction > 1 ? painted.walk[direction * painted.walkFrameCount + frame] : painted.idle[idleFrame + (direction === 1 ? 6 : 0)];
    updateAnimatedMap(hana.material, hanaMap, time, reducedMotion.matches || resetPerformance || frozen);
    if (player.moving && !reducedMotion.matches) hana.position.y += Math.abs(Math.sin(walkPhase * Math.PI * 2)) * .045;
    hana.position.y += lift;
    const goddessScale = 1 + THREE.MathUtils.smoothstep(transformation, .45, .9) * .12;
    const breath = reducedMotion.matches ? 0 : Math.sin(motionTime * 1.8) * .004;
    const hanaSize = walkingView ? 3.38 : 3.15 * goddessScale;
    hana.scale.set(hanaSize, hanaSize * (1 + breath), 1);
    stitches.visible = Boolean(artReady && game.singers?.length && !johnRide && !won && !performance && !action && !care && !animal && !watchingJohn && direction < 2);
    if (stitches.visible) {
      if (stitchedOrder !== game.singers.join(',')) {
        stitchSingers(game.singers);
        stitchedOrder = game.singers.join(',');
      }
      const side = direction === 1 ? -1 : 1;
      stitches.position.set(hana.position.x + side * .11, hana.position.y + 1.28, hana.position.z - side * .11);
    }
    hana.material.rotation = sounding && !reducedMotion.matches ? Math.sin(responseTime * 2.2) * .012 : 0;
    const holdWeight = care ? aldoHoldWeight(moment, reducedMotion.matches) : 0;
    if (changedScene) aldoHoldOffset.set(0, 0, 0);
    updateAldoHold(hana, aldoCot, camera, holdWeight, aldoHoldOffset, factor);
    hanaShadow.position.x = hana.position.x; hanaShadow.position.z = hana.position.z;
    songMotes.forEach((mote, i) => {
      mote.visible = Boolean(sounding && !indoors && !reducedMotion.matches);
      const travel = (Math.max(0, responseTime) * .7 + i / 4) % 1;
      const side = singLeft ? -1 : 1;
      mote.position.set(player.x + side * (.2 + travel * .95) * Math.SQRT1_2, 2.5 + travel * .7, player.z - side * (.2 + travel * .95) * Math.SQRT1_2);
      mote.material.opacity = Math.sin(travel * Math.PI) * .65;
    });
    // John takes his seat at the table as soon as Hana starts serving.
    const seated = won || action?.kind === 'serve';
    updateAnimatedMap(johnFigure.material, seated ? painted.actions[11]
      : moment?.kind === 'john-bowls' ? painted.bowls[reducedMotion.matches ? 3 : actionFrame(moment.elapsed / moment.duration, 4)]
      : game.conversation === 'john' ? painted.actions[10] : painted.idle[3 + idleFrame], time, reducedMotion.matches || resetPerformance);
    const aldoFrame = moment?.kind === 'aldo-finger'
      ? reducedMotion.matches ? 3 : moment.elapsed < .7 ? 1 : moment.elapsed < 1.6 ? 2 : 3
      : game.conversation === 'aldo' || moment?.kind === 'aldo-lullaby' || game.houseStep < 2 && !won ? 1 : 0;
    updateAnimatedMap(aldoCot.material, painted.aldo[aldoFrame], time, reducedMotion.matches || resetPerformance || frozen);
    const bowlsProgress = moment?.kind === 'john-bowls' ? reducedMotion.matches ? 1 : moment.elapsed / moment.duration : game.houseStep > 0 ? 1 : 0;
    bowlProps.forEach(bowl => { bowl.visible = bowlsProgress >= .75; });
    johnFigure.scale.y = 3.3 * (1 + breath);
    johnFigure.position.set(seated ? table.x - 2 : john.x, .07, seated ? table.z + .4 : john.z);
    const catNear = Math.hypot(player.x - HOUSE_CAT.x, player.z - HOUSE_CAT.z) < 3;
    const catFrame = reducedMotion.matches ? 0 : game.actionAnimation?.kind === 'pet' ? 2
      : catNear ? (motionTime % 5 > 4.8 ? 1 : 0) : Math.floor(motionTime / 8) % 3 === 0 ? 3 : 0;
    updateAnimatedMap(percy.material, painted.cat[catFrame], time, reducedMotion.matches || resetPerformance);
    percy.scale.y = 1.05 * (1 + breath * 1.4);
    hanaShadow.material.opacity = .8 - transformation * .32;
    hanaShadow.scale.set(1 - transformation * .2, 1 - transformation * .2, 1);
    radiance.visible = crownHalo.visible = goddess;
    hana.visible = hanaShadow.visible = johnFigure.visible = johnShadow.visible = aldoCot.visible = cotShadow.visible = percy.visible = percyShadow.visible = !dancing;
    if (johnRide) hana.visible = hanaShadow.visible = false;
    updateDirtbike(game, frozen);
    familyFinale.update(game, camera, width, height, reducedMotion.matches);
    // Paint the light before Hana so her face and embroidery retain their colors.
    radiance.renderOrder = crownHalo.renderOrder = won ? 1 : 0;
    hana.renderOrder = won ? 2 : 0;
    radiance.position.set(player.x, 1.65 + lift, player.z - .12);
    crownHalo.position.set(player.x, 2.7 + lift, player.z - .16);
    radiance.material.opacity = THREE.MathUtils.smoothstep(transformation, 0, .5) * .26;
    crownPetals.forEach((petal, i) => {
      petal.visible = goddess && transformed;
      petal.position.set(player.x + (i - 1) * .24, 2.85 + lift + (i === 1 ? .12 : 0), player.z - (i - 1) * .24);
    });
    crownHalo.material.opacity = THREE.MathUtils.smoothstep(transformation, .35, 1) * .3;
    const houseStep = Math.max(0, Math.min(HOUSE_TARGETS.length - 1, game.houseStep || 0));
    const station = HOUSE_TARGETS[houseStep];
    houseMarker.position.set(station.x, .075, station.z);
    houseMarker.visible = indoors && !won;
    houseMarker.material.opacity = .82 + Math.sin(motionTime * 1.4) * .1;
    familyIndicator.visible = indoors && houseStep < 2 && !won;
    familyIndicator.position.set(station.x, houseStep === 0 ? 3.05 : 3, houseStep === 0 ? station.z : cot.z);
    stoveFire.visible = houseStep >= 3;
    stoveFire.material.color.set('#ce8244').lerp(fireLight, reducedMotion.matches ? 1 : .5 + Math.sin(motionTime * 4) * .5);
    prepPotatoes.forEach(item => { item.visible = houseStep < 3; });
    dinner.forEach(item => { item.visible = won; });
    steam.forEach((object, i) => {
      object.visible = houseStep >= 3;
      object.position.y = 2.1 + i * .24 + Math.sin(motionTime * .9 + i) * .1;
    });
    const collectedPotatoes = game.potatoes || [], collectedTears = game.tears || [];
    const jarSide = direction % 2 ? -1 : 1;
    // The free-hand side stays separate from the potato basket.
    tearJar.position.set(player.x + jarSide * .52 + .12, 1.05, player.z - jarSide * .52 + .12);
    let jarAge = 4;
    let receivingTear = false;
    for (const target of potatoObjects) {
      const site = SONG_SITES.find(site => site.potatoId === target.id);
      const restored = !site || game.restoredSites.includes(site.id);
      const lifted = action?.kind === 'gather' && action.targetId === target.id && action.progress >= painted.gatherPickupProgress;
      const visible = !collectedPotatoes.includes(target.id) && restored && !lifted;
      target.plants.forEach(plant => { plant.material.color.set(restored ? '#ffffff' : '#928068'); plant.scale.y = restored ? 1.3 : .62; });
      target.soil.position.y = restored ? -.06 : -.13;
      target.item.visible = target.glow.visible = target.halo.visible = visible && !johnRide;
      target.item.position.y = .26 + Math.sin(motionTime * 1.8 + target.index) * .075;
      target.glow.material.opacity = .22 + Math.sin(motionTime * 1.8 + target.index) * .06;
    }
    for (const target of fairyObjects) {
      const learned = collectedTears.includes(target.id);
      const giftAge = moment?.kind === 'fairy-gift' && moment.subjectId === target.id ? moment.elapsed : 4;
      jarAge = Math.min(jarAge, giftAge);
      target.from.set(FAIRIES[target.index].x, 2.85, FAIRIES[target.index].z);
      const gift = giftAge / 2.8;
      target.tear.visible = target.tearGlow.visible = !indoors && gift < 1 && !reducedMotion.matches;
      if (target.tear.visible) {
        const flight = THREE.MathUtils.smoothstep(gift, .22, .88);
        if (gift < .88 && !reducedMotion.matches) receivingTear = true;
        if (reducedMotion.matches) target.tear.position.set(FAIRIES[target.index].x, 2.6, FAIRIES[target.index].z);
        else {
          tearDestination.copy(tearJar.position); tearDestination.y += .68;
          target.tear.position.copy(target.from).lerp(tearDestination, flight);
          target.tear.position.y -= Math.sin(Math.min(1, gift / .3) * Math.PI / 2) * .45 * (1 - flight);
          target.tear.position.y += Math.sin(flight * Math.PI) * .55;
        }
        target.tear.material.opacity = reducedMotion.matches ? 1 : 1 - THREE.MathUtils.smoothstep(gift, .82, 1);
        target.tearGlow.position.copy(target.tear.position);
        target.tearGlow.material.opacity = target.tear.material.opacity * .42;
      }
      target.object.visible = target.glow.visible = !johnRide;
      target.halo.visible = !learned && !johnRide;
      target.object.position.y = 1 + Math.sin(motionTime * 1.7 + target.index * 2) * .18;
      target.glow.position.y = 2 + Math.sin(motionTime * 1.7 + target.index * 2) * .18;
      target.glow.material.opacity = .23 + Math.sin(motionTime * 1.3 + target.index) * .05;
      // Returning from another clearing prompts one greeting. The bright
      // trail follows the wand hand and answers its two quick waves.
      const distance = Math.hypot(player.x - target.from.x, player.z - target.from.z);
      if (resetPerformance || !learned || !exploring || reducedMotion.matches) {
        target.waiting = learned && distance > 10;
        target.wave = 2;
      } else if (!frozen) {
        if (distance > 10) target.waiting = true;
        if (target.waiting && distance < (mobile ? 5 : 8)) {
          target.wave = 0;
          target.waiting = false;
        }
        target.wave = Math.min(2, target.wave + dt);
      }
      const lift = .55 * Math.sin(target.wave * Math.PI / 2);
      target.object.position.y += lift;
      target.glow.position.y += lift;
      target.glow.material.opacity += lift * .26;
      target.sparks.forEach((star, i) => {
        const age = target.wave - i * .074;
        star.visible = age > 0 && age < 1.65;
        if (!star.visible) return;
        const arc = Math.sin(age * Math.PI * 2.5);
        const side = -.49 + arc * .42;
        star.position.set(target.from.x + side * SCREEN_RIGHT[0], target.object.position.y + 2.16 + .26 * (1 - arc * arc), target.from.z + side * SCREEN_RIGHT[1]);
        star.material.opacity = Math.sin(age * Math.PI / 1.65) * (1 - .13 * i);
      });
      const fairyFrame = reducedMotion.matches ? 0 : cycleFrame(target.wave < 2 ? target.wave : motionTime + target.index / 5, target.wave < 2 ? .4 : .8, painted.fairies[target.index].length);
      const fairyMap = painted.fairies[target.index][fairyFrame];
      updateAnimatedMap(target.object.material, fairyMap, time, reducedMotion.matches || resetPerformance);
      const near = distance < 3.5;
      target.halo.material.opacity = near ? .65 + (game.activeSong?.progress || 0) * .3 : .4;
    }
    const jarCount = Math.max(0, Math.min(3, collectedTears.length - Number(receivingTear)));
    tearJar.material.map = jarMaps[jarCount][Number(receivingTear)];
    tearJar.visible = !indoors && jarAge < 3.5;
    const tuck = reducedMotion.matches ? 0 : THREE.MathUtils.smoothstep(jarAge, 2.8, 3.5);
    tearJar.position.x = THREE.MathUtils.lerp(tearJar.position.x, player.x + .12, tuck);
    tearJar.position.z = THREE.MathUtils.lerp(tearJar.position.z, player.z + .12, tuck);
    tearJar.position.y += tuck * .22;
    tearJar.scale.set(.7 * (1 - tuck * .3), .88 * (1 - tuck * .3), 1);
    tearJar.material.opacity = 1 - tuck;
    // Each garden follows its song note by note. An interrupted song eases back.
    for (const { site, target: goal, display } of restorations) {
      restorationTarget(goal, site, game, moment, reducedMotion.matches);
      settleRestoration(display, goal, dt, reducedMotion.matches, changedScene);
      const restored = game.restoredSites.includes(site.id);
      site.bloom = reducedMotion.matches || changedScene ? Number(restored) : THREE.MathUtils.lerp(site.bloom, Number(restored), 1 - Math.exp(-dt * 3));
      site.ring.material.color.set(restored ? '#c6dc9b' : '#dcd0aa');
      site.ring.visible = !johnRide;
      if (site.id === 'woodland') {
        site.brambles.forEach((vine, i) => {
          const open = display.vines[i];
          vine.scale.set(1 + open * .7, 1 - open * .93, 1 + open * .7);
          vine.rotation.y = open * (i % 2 ? .3 : -.3);
        });
        mushrooms.forEach(({ size, stem, cap }, j) => {
          const grow = display.grow[j], tip = display.tip[j];
          const stemHeight = .72 * size * Math.max(.04, grow);
          stem.scale.y = stemHeight; stem.visible = grow > .02;
          const capSize = .64 * size * (.62 + grow * .38);
          cap.scale.set(capSize, capSize, 1);
          // The cap's painted rim sits 30% up its cell, so it overlaps the stem's top.
          cap.position.y = .02 + (grow > .02 ? stemHeight * .86 : 0) - capSize * .32 + tip * .07;
          cap.material.rotation = tip * (j % 2 ? -.22 : .22);
        });
      } else if (site.id === 'meadow') {
        tufts.forEach((tuft, i) => {
          const grass = display.grass[i];
          tuft.scale.y = .62 * (.45 + grass * .75);
          tuft.material.color.copy(dryPlant).lerp(freshPlant, grass);
          tuft.material.rotation = -.42 * display.bend[i];
        });
      } else if (site.id === 'cottage') {
        const wet = cottageValue(display, 'bed'), fenceWet = cottageValue(display, 'fence'), leaves = cottageValue(display, 'leaves'), filled = cottageValue(display, 'can');
        site.bed.material.color.copy(dryBed).lerp(wetBed, wet);
        fence.forEach((part, i) => part.material.color.copy(fenceColors[i].dry).lerp(fenceColors[i].wet, fenceWet));
        const twinkle = reducedMotion.matches ? 1 : .75 + Math.sin(motionTime * 2.4) * .25;
        fenceGlints.forEach((glint, i) => { glint.visible = fenceWet > .02; glint.material.opacity = fenceWet * (reducedMotion.matches ? .7 : .55 + Math.sin(motionTime * 2 + i * 1.7) * .3); });
        sprouts.forEach((sprout, i) => {
          sprout.scale.set(.8 * (.55 + wet * .45), .62 * (.4 + wet * .6), 1);
          sprout.material.color.copy(dryPlant).lerp(freshPlant, wet);
          sproutDrops[i].visible = leaves > .02;
          sproutDrops[i].material.opacity = leaves * (restored ? .55 : .9) * twinkle;
        });
        canGlint.visible = filled > .02; canGlint.material.opacity = filled * .8 * twinkle;
        rainMat.opacity = .85 * cottageValue(display, 'rain');
        rain.visible = rainMat.opacity > .01;
      }
      const flowerOpen = site.id === 'meadow' ? null : site.bloom;
      site.flowers.forEach((flower, j) => {
        const open = flowerOpen ?? display.flowers[j];
        flower.scale.y = .35 + open * .8;
        flower.material.color.copy(dryFlower).lerp(freshPlant, open);
      });
    }
    const watering = game.activeSong?.kind === 'restore' && game.activeSong.targetId === 'cottage' && game.activeSong.songId === 'rain' && collectedTears.length === 3;
    tearLights.forEach(light => { light.visible = Boolean(watering); });
    if (rain.visible) {
      for (let i = 0; i < rainSeeds.length; i++) {
        const [x, y, z] = rainSeeds[i];
        rainGeo.attributes.position.setXYZ(i, x, reducedMotion.matches ? y : (y + 3 - motionTime * 1.8 % 3) % 3, z);
      }
      rainGeo.attributes.position.needsUpdate = true;
    }
    homeHalo.material.opacity = collectedPotatoes.length === POTATOES.length && collectedTears.length === FAIRIES.length && game.restoredSites.length === SONG_SITES.length ? .7 : .25;
    homeHalo.visible = !johnRide;
    for (const target of creatureObjects) {
      // The meadow deer stands in front of the expanded slalom.
      target.object.visible = target.contactShadow.visible = !johnRide || target.id !== 'deer';
      const near = Math.hypot(player.x - target.x, player.z - target.z) < 5;
      const turn = near ? (player.x - player.z > target.x - target.z ? 1 : -1) : 1;
      target.object.scale.set(target.width, target.height * (1 + (reducedMotion.matches ? 0 : Math.sin(motionTime * (target.id === 'badger' ? 1.3 : 2) + target.index) * .012)), 1);
      const duration = near ? 2 : 6;
      const frame = reducedMotion.matches ? 0 : cycleFrame(motionTime + target.index * duration / 3, duration, painted.creatureFrameCount);
      updateAnimatedMap(target.object.material, painted.creatures[target.index][frame + (turn < 0 ? painted.creatureFrameCount : 0)], time, reducedMotion.matches || resetPerformance);
      target.indicator.material.opacity = (game.talked || []).includes(target.id) ? .32 : .9;
      target.indicator.visible = !johnRide;
      target.indicator.position.y = target.indicatorHeight + .15 + Math.sin(motionTime * 1.6 + target.index) * .06;
    }
    // Quiz props stand 1.5 units in front of whichever of Hana and the animal is nearer the camera.
    // On a short landscape screen the panel takes most of the view, so they stand closer.
    const quiz = quizPropState(game, quizView), quizId = quiz?.quizId ?? null;
    if (quizId !== shownQuiz) {
      if (shownQuiz) quizGroups[shownQuiz].group.visible = false;
      shownQuiz = quizId; revealTime = 0;
    }
    if (quiz) {
      const { group, pieces } = quizGroups[quiz.quizId];
      const creature = CREATURES.find(subject => subject.id === quiz.animalId);
      revealTime = quiz.answered ? revealTime + dt : 0;
      const reveal = revealAmount(quiz.answered, revealTime, reducedMotion.matches);
      const across = (hana.position.x * SCREEN_RIGHT[0] + hana.position.z * SCREEN_RIGHT[1] + creature.x * SCREEN_RIGHT[0] + creature.z * SCREEN_RIGHT[1]) / 2;
      const depth = Math.max(hana.position.x * TOWARD_CAMERA[0] + hana.position.z * TOWARD_CAMERA[1], creature.x * TOWARD_CAMERA[0] + creature.z * TOWARD_CAMERA[1]) + (height < 520 ? .85 : 1.5);
      group.position.set(across * SCREEN_RIGHT[0] + depth * TOWARD_CAMERA[0], 0, across * SCREEN_RIGHT[1] + depth * TOWARD_CAMERA[1]);
      group.visible = true;
      for (const piece of pieces) {
        const { part, object } = piece;
        object.visible = partVisible(part, quiz.answered);
        if (!object.visible) continue;
        partMotion(part, motionTime, reducedMotion.matches, partPose);
        object.material.map = partPose.useStill ? piece.still : partPose.useAlt ? piece.alt : piece.cell;
        object.material.opacity = partPose.opacity * (part.phase === 'after' ? reveal : 1);
        object.scale.set(part.w * partPose.scaleX, part.h, 1);
        object.position.set(piece.x + partPose.dx * SCREEN_RIGHT[0], (part.y || 0) + partPose.dy + (part.lift ? reveal * .22 : 0), piece.z + partPose.dx * SCREEN_RIGHT[1]);
      }
    }
    // A finished practice phrase gets one answer: a bird, a hare's wobbly note, or a bloom on the water.
    for (const entry of practiceArt) {
      const preview = performance?.kind === 'preview' && performance.targetId === entry.spot.id;
      const responding = !indoors && moment?.kind === 'practice-response' && moment.subjectId === entry.spot.id;
      const age = preview ? performance.progress * 1.9 : responding ? moment.elapsed : -1;
      const near = Math.hypot(player.x - entry.spot.x, player.z - entry.spot.z) < 3;
      entry.ring.material.opacity = game.activeSong?.targetId === entry.spot.id ? .8 : near ? .6 : .38;
      entry.ring.visible = !johnRide;
      if (entry.singer) {
        const singing = (responding || preview) && age > .15 && age < 1.95;
        const rise = reducedMotion.matches ? .45 : THREE.MathUtils.clamp((age - .25) / 1.6, 0, 1);
        if (entry.voice) entry.singer.material.map = atlas.cell(singing && (reducedMotion.matches || Math.floor(age / .28) % 2 === 0) ? 'birdSinging' : 'birdPerched');
        else entry.singer.material.rotation = singing && !reducedMotion.matches ? Math.sin(age * 9) * .07 : 0;
        entry.note.visible = singing;
        entry.note.position.y = entry.note.userData.base.y + rise * .75;
        entry.note.material.opacity = reducedMotion.matches ? 1 : Math.sin(rise * Math.PI) * .95;
        // The hare's note can't hold its pitch and sags as it drifts away.
        if (!entry.voice) entry.note.material.rotation = reducedMotion.matches ? -.3 : Math.sin(age * 6) * .1 - rise * .35;
      } else {
        entry.bloom.visible = responding;
        if (responding) {
          const open = reducedMotion.matches ? 1 : THREE.MathUtils.smoothstep(age, 0, .9);
          entry.bloom.scale.set(.45 + open * .55, .45 + open * .55, 1);
          entry.bloom.material.opacity = .9 * (reducedMotion.matches ? 1 : open * (1 - THREE.MathUtils.smoothstep(age, 1.6, 2.4)));
        }
      }
    }
    // Gathering: the hand meets the ground, a little soil lifts, then the potato lands in the basket.
    const gatherTarget = !indoors && action?.kind === 'gather' ? POTATOES.find(potato => potato.id === action.targetId) : null;
    const contact = gatherTarget ? (action.progress - .27) / .23 : -1, soil = gatherTarget ? (action.progress - .36) / .24 : -1;
    gatherDust.visible = contact > 0 && contact < 1;
    gatherSoil.visible = soil > 0 && soil < 1;
    if (gatherTarget) {
      const x = hana.position.x + GATHER_HAND * SCREEN_RIGHT[0] + .1, z = hana.position.z + GATHER_HAND * SCREEN_RIGHT[1] + .1;
      // Lifted clear of the bed's front plank.
      gatherDust.position.set(x, .1, z);
      gatherDust.material.opacity = Math.sin(contact * Math.PI) * .8;
      gatherDust.scale.set(.95 * (.7 + contact * .5), .48 * (.7 + contact * .5), 1);
      gatherSoil.position.set(x, .08 + (reducedMotion.matches ? .08 : Math.sin(soil * Math.PI) * .22), z + .05);
      gatherSoil.material.opacity = reducedMotion.matches ? .9 : Math.sin(soil * Math.PI) * .95;
    }
    // The potato settles into the basket over the pose's last frames.
    if (resetPerformance) landingAge = 1;
    if (gatherTarget && action.progress >= .84) landingAge = (action.progress - .84) * action.duration;
    else if (landingAge < 1) landingAge += Math.max(0, dt);
    basketLanding.visible = !indoors && (gatherTarget ? action.progress >= .84 : landingAge < .3);
    if (basketLanding.visible) {
      basketLanding.position.set(hana.position.x + BASKET_RIM[0] * SCREEN_RIGHT[0] + .05, BASKET_RIM[1], hana.position.z + BASKET_RIM[0] * SCREEN_RIGHT[1] + .05);
      const pulse = reducedMotion.matches ? 1 : Math.sin(Math.min(1, landingAge / .3) * Math.PI);
      basketLanding.material.opacity = reducedMotion.matches ? .85 : pulse;
      basketLanding.scale.set(.2 + pulse * .2, .2 + pulse * .2, 1);
    }
    // Answered animals look in through the back windows at supper. In the dance, any
    // that would overlap the video stay hidden.
    for (const { id, slot, peek } of windowPeeks) {
      peek.visible = won && (game.talked || []).includes(id) && !(dancing && overlapsProjector(slot));
      if (peek.visible) peek.position.y = slot.y + slot.size / 2 + (reducedMotion.matches ? 0 : Math.sin(motionTime * 1.3 + slot.x) * .025);
    }
    supperSteam.forEach((vapor, i) => {
      vapor.visible = won;
      const cycle = reducedMotion.matches ? .4 : (motionTime * .45 + i * .5) % 1;
      vapor.position.y = 1.72 + cycle * .55;
      vapor.material.opacity = reducedMotion.matches ? .2 : Math.sin(cycle * Math.PI) * .28;
    });
    stoveGlow.material.opacity = houseStep >= 3 || won ? .3 : .14;
    hearthLight.intensity = houseStep >= 3 || won ? 3 : .7;
    // The embroidery frame opens from the blouse, holds, then fades once to the final still.
    const frameOpen = THREE.MathUtils.smoothstep(transformation, .1, .55), frameFade = 1 - THREE.MathUtils.smoothstep(transformation, .68, .98);
    for (const { piece, angle, size } of embroideryFrame) {
      piece.visible = goddess && frameOpen > 0 && frameFade > 0;
      if (!piece.visible) continue;
      const radius = .35 + frameOpen * 1.55, across = Math.cos(angle) * radius;
      piece.position.set(player.x + across * SCREEN_RIGHT[0], 1.75 + lift + Math.sin(angle) * radius * 1.12, player.z + across * SCREEN_RIGHT[1]);
      piece.material.opacity = Math.min(1, frameOpen * 1.6) * frameFade * .92;
      piece.scale.set(size * (.55 + frameOpen * .45), size * (.55 + frameOpen * .45), 1);
    }
    // The meadow's ridge fades in north of the meadow line, fixed to the top fifth of the view.
    const north = !indoors && !intro && musicZoneAt(player) === 'growth';
    ridgeOpacity = reducedMotion.matches || changedScene ? Number(north) : THREE.MathUtils.clamp(ridgeOpacity + (north ? 1 : -1) * Math.max(0, dt) / 1.2, 0, 1);
    ridge.visible = ridgeOpacity > .001;
    if (ridge.visible) {
      const forward = camera.position.y * Math.cos(CAMERA_PITCH - RIDGE_ANGLE) / Math.sin(RIDGE_ANGLE);
      const halfView = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const bottom = forward * Math.tan(CAMERA_PITCH - RIDGE_ANGLE), top = forward * halfView * 1.03, halfWidth = forward * halfView * camera.aspect * 1.03;
      ridge.position.set(0, (bottom + top) / 2, -forward);
      ridge.scale.set(halfWidth * 2, top - bottom, 1);
      // Wide views stretch the painting a little. Narrow ones crop around Sněžka.
      const span = Math.min(1, halfWidth * 2 / (top - bottom) / 6);
      ridgeMap.repeat.x = span; ridgeMap.offset.x = THREE.MathUtils.clamp(RIDGE_PEAK - span / 2, 0, 1 - span);
      ridgeMaterial.opacity = ridgeOpacity;
      ridgeMaterial.depthWrite = ridgeOpacity > .5;
    }
    for (const hill of farHills) {
      hill.visible = ridgeOpacity < .999;
      hill.material.opacity = 1 - ridgeOpacity;
      hill.material.depthWrite = ridgeOpacity < .5;
    }
    // Each sprite pivots at its existing bottom center, leaving feet and roots fixed.
    for (const target of windSprites) {
      const gust = breezeAt(motionTime, target.object.position.x, target.object.position.z);
      target.object.material.rotation = reducedMotion.matches ? 0 : target.amount *
        (.15 + gust * .85) * (Math.sin(motionTime * target.speed + target.phase) + gust * .65);
    }
    for (let i = 0; i < rippleCount; i++) {
      const ripple = rippleSeeds[i], distance = (ripple.distance + motionTime * ripple.speed) % brookLength;
      let segment = brookSegments[brookSegments.length - 1];
      for (const candidate of brookSegments) {
        if (distance < candidate.start + candidate.length) { segment = candidate; break; }
      }
      const along = distance - segment.start, nx = -segment.dz, nz = segment.dx;
      const x = segment.x + segment.dx * along + nx * ripple.offset, z = segment.z + segment.dz * along + nz * ripple.offset;
      const span = ripple.width * (.75 + Math.sin(motionTime * .8 + ripple.phase) * .2);
      for (let piece = 0; piece < 3; piece++) for (let end = 0; end < 2; end++) {
        const across = (piece + end) / 3 * 2 - 1, bend = (1 - across * across) * .07;
        const vertex = i * 6 + piece * 2 + end;
        rippleGeo.attributes.position.setXYZ(vertex, x + nx * across * span + segment.dx * bend, .053, z + nz * across * span + segment.dz * bend);
      }
    }
    rippleGeo.attributes.position.needsUpdate = true;
    // Fade solid scenery only where it obscures Hana or the nearby interaction.
    projectedPlayer.copy(hana.position); projectedPlayer.y += 1.3; projectedPlayer.project(camera);
    const nearbyTarget = getNearby(game);
    const projectedTarget = nearbyTarget ? projectedInteraction.set(nearbyTarget.x, 1, nearbyTarget.z).project(camera) : null;
    for (const target of occluders) {
      projectedBase.set(target.x, .04, target.z).project(camera);
      projectedTop.set(target.x, target.height, target.z).project(camera);
      const inFront = target.x * cameraOffset.x + target.z * cameraOffset.z > player.x * cameraOffset.x + player.z * cameraOffset.z + .4;
      projectedEdge.set(target.x + target.width * .7 * Math.SQRT1_2, target.height * .5, target.z - target.width * .7 * Math.SQRT1_2).project(camera);
      const horizontal = Math.abs(projectedEdge.x - projectedBase.x);
      const overlaps = point => overlapsScenery(point, projectedBase, projectedTop, horizontal, target.kind);
      const targetInFront = nearbyTarget && target.x + target.z > nearbyTarget.x + nearbyTarget.z + .4;
      const covers = !intro && !indoors && (inFront && overlaps(projectedPlayer) || targetInFront && overlaps(projectedTarget));
      for (const mat of target.fadeMaterials) {
        mat.opacity = THREE.MathUtils.lerp(mat.opacity, covers ? (target.fadedOpacity || .12) : 1, factor);
        mat.depthWrite = mat.opacity > .99 && !mat.isSpriteMaterial;
      }
      if (target.branches) {
        const gust = reducedMotion.matches ? 0 : breezeAt(motionTime, target.x, target.z);
        // Keep the trunk rooted. More flexible branch tips catch the passing gust.
        for (const [i, branch] of target.branches.entries()) {
          const bend = gust * (.045 + i * .018) * (.65 + Math.sin(motionTime * 1.5 + target.phase + i * .6) * .35);
          branch.object.position.x = branch.x + bend;
          branch.object.position.z = branch.z + bend * .35;
          branch.object.material.rotation = bend * .18;
        }
      }
    }
    if (!reducedMotion.matches) {
      for (let i = 0; i < moteCount; i++) {
        const origin = moteOrigins[i];
        motePositions[i * 3] = origin.x + Math.sin(time * .22 + origin.phase) * .6;
        motePositions[i * 3 + 1] = origin.y + Math.sin(time * .4 + origin.phase) * .3;
      }
      moteGeo.attributes.position.needsUpdate = true;
    }
    previousScene = indoors ? 'house' : 'outdoors';
    previousPhase = game.phase;
    previousDance = dancing;
    // The full-page story covers the entire 3D view. Its camera still
    // settles in the background so leaving the page doesn't jump.
    if (!covered) renderer.render(scene, camera);
  }

  function dispose() {
    disposed = true;
    trailLife.dispose(); shadeMap.dispose();
    familyFinale.dispose(); atlas.dispose(); ridgeMap.dispose(); cottageMaps.dispose();
    firBark.dispose(); birchBark.dispose(); tearMap.dispose(); embroidery.dispose();
    jarMaps.flat().forEach(map => map.dispose());
    geometries.forEach(geometry => geometry.dispose()); materials.forEach(mat => mat.dispose());
    maps.dispose(); painted.dispose(); dirtbikeMaps?.dispose(); floorMap.dispose(); trailMap.dispose(); woodMap.dispose(); plasterMap.dispose(); clothMap.dispose(); pathMap.dispose(); windowMap.dispose(); renderer.dispose(); renderer.domElement.remove();
  }
  return { update, resize, targetAt, dispose, prepareDirtbike, renderer, scene, camera, ready: painted.ready, get storyArt() { return artReady ? painted : null; }, projectorBounds: familyFinale.projectorBounds };
}
