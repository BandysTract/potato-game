import * as THREE from 'three';

// Contact points in the 384 px prepared care[3] and aldo[3] artwork.
export const HANA_FINGER = { x: 328 / 384, y: 1 - 163 / 384 };
export const ALDO_HAND = { x: 204 / 384, y: 1 - 154 / 384 };

export function aldoHoldPosition(camera, cot, hana) {
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const handOffset = right.clone().multiplyScalar((HANA_FINGER.x - .5) * hana.scale.x)
    .addScaledVector(up, HANA_FINGER.y * hana.scale.y);
  const babyHand = cot.position.clone().addScaledVector(right, (ALDO_HAND.x - .5) * cot.scale.x)
    .addScaledVector(up, ALDO_HAND.y * cot.scale.y);
  // Put the offered finger on the fist's camera ray, with Hana's soles still
  // on the floor. A flat screen offset would leave a gap as the camera moves.
  const ray = babyHand.sub(camera.position);
  const amount = (hana.position.y + handOffset.y - camera.position.y) / ray.y;
  return ray.multiplyScalar(amount).add(camera.position).sub(handOffset);
}

export function aldoHoldWeight(moment, reducedMotion) {
  if (moment?.kind !== 'aldo-finger') return 0;
  if (reducedMotion) return 1;
  return THREE.MathUtils.smoothstep(moment.elapsed, .28, .84)
    * (1 - THREE.MathUtils.smoothstep(moment.elapsed, moment.duration - .25, moment.duration));
}

export function updateAldoHold(hana, cot, camera, weight, offset, factor) {
  if (weight) offset.copy(aldoHoldPosition(camera, cot, hana)).sub(hana.position).multiplyScalar(weight);
  else offset.multiplyScalar(1 - factor);
  if (offset.lengthSq() < 1e-8) offset.set(0, 0, 0);
  // A fading offset keeps walking responsive when the gesture is interrupted.
  hana.position.add(offset);
}
