import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import * as THREE from 'three';
import { finishConversation, getNearby, step } from '../src/game.js';
import { createSequenceGame } from '../src/sequences.js';
import { createMoment } from '../src/moments.js';

const worldUrl = new URL('../src/world.js', import.meta.url);
const source = readFileSync(worldUrl, 'utf8');
const imports = /^import\s+(\{[^}]*\}|\*\s+as\s+\w+)\s+from\s+'([^']+)';\n/gm;
const bindings = {};
for (const [, names, path] of source.matchAll(imports)) {
  const module = await import(path.startsWith('.') ? new URL(path, worldUrl) : path);
  if (names.startsWith('*')) bindings[names.split(/\s+/).at(-1)] = module;
  else for (const name of names.slice(1, -1).split(',').map(name => name.trim())) bindings[name] = module[name];
}

function fixture(t, width = 1280, height = 720) {
  // Run the real scene construction and update with real Three.js objects.
  // Only raster painting, image loading, and the GPU renderer are replaced.
  // Browser checks still own texture appearance and the visible painted poses.
  const saved = Object.fromEntries(['document', 'window', 'Image', 'Path2D'].map(key => [key, globalThis[key]]));
  let canvases = 0;
  const context = new Proxy({}, { get: (_, name) => name.startsWith('create') ? () => ({ addColorStop() {} }) : () => {} });
  const document = { createElement() { canvases++; return { getContext: () => context }; } };
  const motion = { matches: false };
  const window = { matchMedia: () => motion, devicePixelRatio: 1 };
  const Image = class {};
  const Path2D = class {};
  Object.assign(globalThis, { document, window, Image, Path2D });
  const Renderer = class {
    domElement = { style: {}, setAttribute() {}, remove() {} };
    setClearColor() {} setPixelRatio() {} setSize() {} render() {} dispose() {}
  };
  const scope = { ...bindings, THREE: { ...THREE, WebGLRenderer: Renderer }, document, window, Image, Path2D };
  runInNewContext(source.replace(imports, '').replace(/^export /gm, ''), scope);
  const world = scope.createWorld({ clientWidth: width, clientHeight: height, appendChild() {} });
  let disposed = false;
  const dispose = () => { if (!disposed) { world.dispose(); disposed = true; } };
  t.after(() => { dispose(); Object.assign(globalThis, saved); });
  return { world, motion, dispose, canvases: () => canvases };
}

function settle(world, game, moment = null) {
  for (let i = 0; i < 160; i++) world.update(game, 1 / 60, i / 60, moment);
}

function bounds(object, camera) {
  return [[-.5, 0], [.5, 1]].map(([x, y]) => new THREE.Vector3(x * object.scale.x, y * object.scale.y, 0)
    .applyQuaternion(camera.quaternion).add(object.position).project(camera));
}

test('family dialogue fits above its bottom panel, using real scene entry and interaction', async t => {
  // Rejects the old walking camera, which leaves the feet beneath the panel.
  for (const [width, height] of [[1280, 720], [390, 844], [844, 390]]) {
    await t.test(`${width} × ${height}`, t => {
    const { world } = fixture(t, width, height);
    for (const id of ['john', 'aldo']) {
      const game = createSequenceGame(id, 'en');
      assert.equal(getNearby(game)?.id, id);
      step(game, { interact: true }, .01);
      assert.equal(game.conversation, id);
      const coordinates = { ...game.player };
      settle(world, game);
      for (const name of ['hana', id === 'john' ? 'john' : 'aldo-in-cot']) {
        const object = world.scene.getObjectByName(name);
        assert.ok(object?.visible, `${name} is visible`);
        const [lower, upper] = bounds(object, world.camera);
        assert.ok(lower.x > -.95 && upper.x < .95, `${name} fits horizontally at ${width} × ${height}`);
        assert.ok(lower.y > .02, `${name} stays above the lower 49% at ${width} × ${height}`);
        assert.ok(upper.y < .96, `${name} keeps headroom at ${width} × ${height}`);
      }
      assert.deepEqual(game.player, coordinates, 'Framing never changes the walking coordinates.');
    }
    });
  }
});

test('John conversations keep the figures apart from either approach side', async t => {
  for (const [width, height] of [[1280, 720], [390, 844], [844, 390]]) {
    await t.test(`${width} × ${height}`, t => {
      const { world, motion } = fixture(t, width, height);
      for (const target of [{ x: -7.3, z: 1.3 }, { x: -4.7, z: -1.3 }]) {
        for (const reduced of [false, true]) {
          const game = createSequenceGame('john', 'en');
          // Reach the reported overlap through real movement, not injected state.
          for (let i = 0; i < 1000; i++) {
            const dx = target.x - game.player.x, dz = target.z - game.player.z;
            const distance = Math.hypot(dx, dz);
            if (distance < 1e-8) break;
            step(game, { x: (dx - dz) / distance / Math.SQRT2, y: (dx + dz) / distance / Math.SQRT2 }, Math.min(.02, distance / 5));
          }
          assert.ok(Math.hypot(target.x - game.player.x, target.z - game.player.z) < 1e-8, 'The approach is reachable.');
          assert.equal(getNearby(game)?.id, 'john');
          motion.matches = reduced;
          settle(world, game);
          step(game, { interact: true }, .01);
          assert.equal(game.conversation, 'john');
          const coordinates = { ...game.player };
          settle(world, game);
          const hana = world.scene.getObjectByName('hana'), john = world.scene.getObjectByName('john');
          const [hanaLeft, hanaRight] = bounds(hana, world.camera);
          const [johnLeft, johnRight] = bounds(john, world.camera);
          assert.ok(hanaRight.x < johnLeft.x || johnRight.x < hanaLeft.x, 'The projected figures must not overlap from either approach.');
          assert.deepEqual(game.player, coordinates, 'The visual step cannot move the game position.');
          finishConversation(game);
          settle(world, game);
          assert.ok(Math.hypot(hana.position.x - coordinates.x, hana.position.z - coordinates.z) < .001, 'Leaving returns Hana to her walking position.');
        }
      }
    });
  }
});

test('the trail camera looks ahead, settles on stopping, and the fairy greets a return once', t => {
  const { world, motion } = fixture(t);
  const game = createSequenceGame('start');
  const screenX = () => new THREE.Vector3(game.player.x, .8, game.player.z).project(world.camera).x;
  world.update(game, .05, 0);
  const center = screenX();
  for (let i = 0; i < 19; i++) {
    step(game, { x: 1 }, .05);
    world.update(game, .05, i * .05);
  }
  assert.ok(screenX() < center - .02, 'There is room to see along the trail.');
  step(game, {}, .05);
  settle(world, game);
  assert.ok(Math.abs(screenX() - center) < .001);
  const sparks = () => world.scene.getObjectsByProperty('name', 'fairy-greeting').filter(o => o.visible);
  const approach = () => {
    for (let z = -5; z >= -11; z -= .2) {
      Object.assign(game.player, { x: -23, z });
      world.update(game, .05, 0);
    }
  };
  approach();
  assert.equal(sparks().length, 0, 'The first meeting has its own introduction.');
  game.tears.push('fairy-birch');
  game.learnedSongs.push('woodland');
  approach();
  const greeting = sparks().map(o => o.position.clone());
  assert.ok(greeting.length);
  world.update(game, 0, 0, null, true);
  assert.deepEqual(sparks().map(o => o.position), greeting);
  settle(world, game);
  assert.equal(sparks().length, 0);
  motion.matches = true;
  approach();
  assert.equal(sparks().length, 0);
});

test('conversation framing and its visual stance ease in, freeze, and return to walking', t => {
  const { world, motion } = fixture(t);
  const game = createSequenceGame('john', 'en');
  settle(world, game);
  const walkingCamera = world.camera.position.clone();
  const hana = world.scene.getObjectByName('hana'), walkingPose = hana.position.clone();
  step(game, { interact: true }, .01);
  world.update(game, 1 / 60, 0);
  const firstCamera = world.camera.position.clone(), firstPose = hana.position.clone();
  assert.ok(firstCamera.distanceTo(walkingCamera) > 0 && firstCamera.distanceTo(walkingCamera) < 2, 'The first dialogue frame eases in.');
  assert.ok(firstPose.distanceTo(walkingPose) > 0 && firstPose.distanceTo(walkingPose) < .2, 'The first stance frame eases in.');
  world.update(game, 0, 0, null, true);
  assert.deepEqual(world.camera.position, firstCamera, 'Pause freezes the camera.');
  assert.deepEqual(hana.position, firstPose, 'Pause freezes the visual stance.');
  settle(world, game);
  const closeCamera = world.camera.position.clone(), closePose = hana.position.clone();
  assert.ok(closeCamera.distanceTo(walkingCamera) > 5, 'The family is framed more closely.');
  finishConversation(game);
  world.update(game, 1 / 60, 0);
  assert.ok(world.camera.position.distanceTo(closeCamera) < 2, 'Closing does not jump to the walking camera.');
  assert.ok(hana.position.distanceTo(closePose) < .2, 'Closing does not jump the visual stance.');
  settle(world, game);
  assert.ok(world.camera.position.distanceTo(walkingCamera) < .001);
  assert.ok(hana.position.distanceTo(walkingPose) < .001);
  const another = createSequenceGame('john', 'en');
  settle(world, another); step(another, { interact: true }, .01);
  motion.matches = true; world.update(another, 1 / 60, 0);
  const still = world.camera.position.clone();
  world.update(another, 1 / 60, 0);
  assert.deepEqual(world.camera.position, still, 'Reduced motion settles immediately.');
  finishConversation(another); world.update(another, 1 / 60, 0);
  assert.ok(world.camera.position.distanceTo(walkingCamera) < .001);
  assert.ok(hana.position.distanceTo(walkingPose) < .001);
});

test('household actions frame the station while both endings retain their existing camera', t => {
  const { world, motion } = fixture(t);
  motion.matches = true;
  for (const id of ['prepare', 'cook', 'serve']) {
    const game = createSequenceGame(id, 'en'); world.update(game, 1 / 60, 0);
    const walkingCamera = world.camera.position.clone();
    step(game, { interact: true }, .01);
    assert.equal(game.actionAnimation?.kind, id);
    world.update(game, 1 / 60, 0);
    assert.ok(world.camera.position.distanceTo(walkingCamera) > 5, `${id} moves closer to its station`);
    const [lower, upper] = bounds(world.scene.getObjectByName('hana'), world.camera);
    assert.ok(lower.y > -.7 && upper.y < .9, `${id} keeps Hana inside the scene`);
  }
  for (const ending of ['dance', 'goddess']) {
    const game = createSequenceGame(`ending-${ending}`, 'en');
    world.update(game, 1 / 60, 0);
    const before = world.camera.position.clone();
    world.update(game, 1 / 60, 0, createMoment('john-bowls', 'john'));
    assert.ok(world.camera.position.distanceTo(before) < 1e-10, 'Family framing cannot replace an ending camera.');
  }
});

test('cottage detail is allocated once and its textures and geometry are disposed', t => {
  // Rejects painting a fresh cottage map on each frame or omitting its disposal.
  const { world, dispose, canvases } = fixture(t);
  const game = createSequenceGame('cook', 'en');
  const textures = new Set(), geometry = new Set();
  for (const name of ['cottage-interior', 'painted-cottage']) world.scene.getObjectByName(name).traverse(object => {
    if (object.material?.map) textures.add(object.material.map);
    // Three.js owns the single shared Sprite quad. The world owns its meshes.
    if (object.isMesh) geometry.add(object.geometry);
  });
  const curtains = [];
  world.scene.traverse(object => { if (object.name === 'embroidered-curtain') curtains.push(object); });
  assert.equal(curtains.length, 6);
  assert.equal(new Set(curtains.map(object => object.material.map)).size, 1, 'Every curtain shares its map.');
  const before = canvases(), members = world.scene.getObjectByName('cottage-interior').children.length;
  step(game, { interact: true }, .01); settle(world, game);
  assert.equal(canvases(), before, 'Rendering creates no canvases.');
  assert.equal(world.scene.getObjectByName('cottage-interior').children.length, members, 'Rendering adds no cottage objects.');
  const releasedTextures = new Set(), releasedGeometry = new Set();
  textures.forEach(map => map.addEventListener('dispose', () => releasedTextures.add(map)));
  geometry.forEach(item => item.addEventListener('dispose', () => releasedGeometry.add(item)));
  dispose();
  assert.equal(releasedTextures.size, textures.size);
  assert.equal(releasedGeometry.size, geometry.size);
});
