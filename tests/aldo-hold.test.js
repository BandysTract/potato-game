import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { aldoHoldPosition, aldoHoldWeight, updateAldoHold, HANA_FINGER, ALDO_HAND } from '../src/aldo-hold.js';
import { createMoment } from '../src/moments.js';
import { createSequenceGame } from '../src/sequences.js';
import { getNearby } from '../src/game.js';
import { encounterFrame } from '../src/framing.js';

function screenPoint(sprite, anchor, camera, width, height) {
  const offset = new THREE.Vector3((anchor.x - .5) * sprite.scale.x, anchor.y * sprite.scale.y, 0)
    .applyQuaternion(camera.quaternion);
  const point = sprite.position.clone().add(offset).project(camera);
  return new THREE.Vector2(point.x * width / 2, point.y * height / 2);
}

test('the offered finger meets Aldo’s fist from each approach while both feet stay grounded', () => {
  // Rejects retaining the walking position, or using a flat offset that ignores perspective.
  for (const [width, height] of [[1440, 900], [390, 844], [844, 390]]) {
    for (const player of [{x:6,z:.7}, {x:7.5,z:.7}, {x:4.5,z:.7}]) {
      const game = createSequenceGame('aldo', 'en'); game.player = {...game.player, ...player};
      assert.equal(getNearby(game)?.id, 'aldo', 'The interaction is reachable from the test position');
      const cot = new THREE.Sprite(); cot.position.set(6, .07, -2.2); cot.scale.set(2.9, 2.9, 1);
      const hana = new THREE.Sprite(); hana.position.set(player.x, .07, player.z); hana.scale.set(3.15, 3.15, 1);
      const frame = encounterFrame(player, {x:6,z:-2.2}, width, height);
      const camera = new THREE.PerspectiveCamera(35, width / height, .1, 180);
      for (const distance of [32, (32 + frame.distance) / 2, frame.distance]) {
        const focus = new THREE.Vector3(frame.x, frame.y, frame.z);
        camera.position.copy(focus).add(new THREE.Vector3(distance * Math.cos(Math.PI / 6) * Math.SQRT1_2, distance * .5, distance * Math.cos(Math.PI / 6) * Math.SQRT1_2));
        camera.lookAt(focus); camera.updateMatrixWorld();
        hana.position.set(player.x, .07, player.z);
        const cotBefore = cot.position.clone();
        hana.position.copy(aldoHoldPosition(camera, cot, hana));
        assert.ok(Math.abs(hana.position.y - .07) < 1e-12, 'Hana stays on the floor');
        assert.deepEqual(cot.position, cotBefore, 'The cot never moves');
        const gap = screenPoint(hana, HANA_FINGER, camera, width, height)
          .distanceTo(screenPoint(cot, ALDO_HAND, camera, width, height));
        assert.ok(gap < .01, `Hand gap is ${gap}px at ${width} by ${height}`);
      }
    }
  }
});

test('interrupting the hold eases back while walking, freezes on pause, and clears with reduced motion', () => {
  // Rejects clearing the visual offset in one frame when main.js removes the moment.
  const hana = new THREE.Sprite(), cot = new THREE.Sprite();
  const offset = new THREE.Vector3(-.6, 0, -3.4), initial = offset.clone();
  const factor = 1 - Math.exp(-5 / 60);
  hana.position.set(6.1, .07, 2);
  updateAldoHold(hana, cot, null, 0, offset, factor);
  assert.ok(offset.length() > initial.length() * .9);
  assert.ok(hana.position.clone().sub(new THREE.Vector3(6.1, .07, 2)).distanceTo(offset) < 1e-12);
  const paused = offset.clone();
  hana.position.set(6.1, .07, 2); updateAldoHold(hana, cot, null, 0, offset, 0);
  assert.deepEqual(offset, paused);
  for (let i = 1; i < 36; i++) {
    hana.position.set(6.1 + i / 60, .07, 2); updateAldoHold(hana, cot, null, 0, offset, factor);
  }
  assert.ok(offset.length() < initial.length() * .05);
  for (let i = 0; i < 120; i++) {
    hana.position.set(7, .07, 2); updateAldoHold(hana, cot, null, 0, offset, factor);
  }
  assert.equal(offset.length(), 0);
  offset.copy(initial); hana.position.set(7, .07, 2);
  updateAldoHold(hana, cot, null, 0, offset, 1);
  assert.equal(offset.length(), 0);
  assert.deepEqual(hana.position.toArray(), [7, .07, 2]);
});

test('only the finger gesture eases into contact and releases before it ends', () => {
  const moment = createMoment('aldo-finger', 'aldo', 2);
  assert.equal(aldoHoldWeight(moment, false), 0);
  moment.elapsed = .56; assert.ok(aldoHoldWeight(moment, false) > 0 && aldoHoldWeight(moment, false) < 1);
  moment.elapsed = 1.7; assert.equal(aldoHoldWeight(moment, false), 1);
  moment.elapsed = moment.duration - .125; assert.ok(aldoHoldWeight(moment, false) > 0 && aldoHoldWeight(moment, false) < 1);
  moment.elapsed = moment.duration; assert.equal(aldoHoldWeight(moment, false), 0);
  moment.elapsed = 0; assert.equal(aldoHoldWeight(moment, true), 1);
  for (const other of [null, createMoment('aldo-lullaby','aldo',2), createMoment('john-bowls','john')]) {
    assert.equal(aldoHoldWeight(other, false), 0);
    assert.equal(aldoHoldWeight(other, true), 0);
  }
});
