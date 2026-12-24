import { BOUNDS, HOUSE_BOUNDS, HOUSE_OBSTACLES, LANDMARKS, OBSTACLES, PRACTICE_SPOTS, SONG_SITES, TRAILS } from './data.js';
import { getGoal, getNearby, PLAYER_RADIUS } from './game.js';
import { placeName } from './i18n.js';

// Keep both choices local to a walk. A tap never changes a landmark or the save.
const walks = new WeakMap();
const landmarks = new WeakMap();
export const destinations = [...LANDMARKS, ...PRACTICE_SPOTS,
  ...SONG_SITES.map(site => ({ ...site, id: `garden-${site.id}` }))];
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const samePlace = (a, b) => a && a.x === b.x && a.z === b.z;

function segmentDistanceSquared(point, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const fraction = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return (a.x + fraction * dx - point.x) ** 2 + (a.z + fraction * dz - point.z) ** 2;
}

// Sample a ring just outside each solid object. The chords between neighboring
// points must clear the same player radius used by movePlayer.
function layout(bounds, solids) {
  const obstacles = solids.map(o => ({ ...o, radius: o.radius + PLAYER_RADIUS }));
  const corners = obstacles.flatMap(o => Array.from({ length: 12 }, (_, i) => {
    const r = (o.radius + .16) / Math.cos(Math.PI / 12);
    return { x: o.x + Math.cos(i * Math.PI / 6) * r, z: o.z + Math.sin(i * Math.PI / 6) * r };
  })).filter(p => p.x >= bounds.minX + PLAYER_RADIUS && p.x <= bounds.maxX - PLAYER_RADIUS
    && p.z >= bounds.minZ + PLAYER_RADIUS && p.z <= bounds.maxZ - PLAYER_RADIUS);
  function clear(a, b) {
    return obstacles.every(o => segmentDistanceSquared(o, a, b) >= o.radius ** 2 - 1e-8);
  }
  return { corners, clear };
}
const outdoors = layout(BOUNDS, OBSTACLES);
const house = layout(HOUSE_BOUNDS, HOUSE_OBSTACLES);
const trails = new Map();
for (const trail of TRAILS) {
  let last;
  for (const [x, z] of trail) {
    const key = `${x},${z}`;
    if (!trails.has(key)) trails.set(key, { x, z, next: new Set() });
    const point = trails.get(key);
    if (last) { last.next.add(point); point.next.add(last); }
    last = point;
  }
}

// Find the cheapest chain of clear segments. For a chosen landmark favor the
// marked paths. A tap on a visible object takes the shortest available route.
function routeTo(game, target, followTrail) {
  const { corners, clear } = game.scene === 'house' ? house : outdoors;
  const start = { x: game.player.x, z: game.player.z };
  if (!followTrail && clear(start, target)) return [target];
  const remaining = new Set([start, target, ...corners, ...(followTrail ? trails.values() : [])]);
  const costs = new Map([[start, 0]]), previous = new Map();
  while (remaining.size) {
    let best, cost = Infinity;
    for (const point of remaining) {
      if (costs.get(point) < cost) { best = point; cost = costs.get(point); }
    }
    if (!best) return [];
    if (best === target) break;
    remaining.delete(best);
    for (const point of remaining) {
      const next = cost + distance(best, point) * (best.next?.has(point) ? .45 : 1);
      if (next >= costs.get(point) || !clear(best, point)) continue;
      costs.set(point, next);
      previous.set(point, best);
    }
  }
  const route = [];
  for (let point = target; point !== start; point = previous.get(point)) route.unshift({ x: point.x, z: point.z });
  return route;
}

export function stopWalking(game) { walks.delete(game); }

export function walkTo(game, target) {
  if (!target || game.adventure !== 'hana' || game.phase !== 'playing' || game.activeSong
      || game.actionAnimation || game.conversation || game.songSite) return;
  const route = routeTo(game, target, false);
  if (route.length) walks.set(game, route);
}

export function walkingInput(game, x, y, interact) {
  const route = walks.get(game);
  if (!route) return { x, y };
  if (x || y || interact || samePlace(getNearby(game), route.at(-1)) || distance(game.player, route.at(-1)) < .14) {
    stopWalking(game);
    return { x, y };
  }
  if (route.length > 1 && distance(game.player, route[0]) < .14) route.shift();
  const dx = route[0].x - game.player.x, dz = route[0].z - game.player.z;
  const scale = Math.SQRT1_2 / Math.hypot(dx, dz);
  return { x: (dx - dz) * scale, y: (dx + dz) * scale };
}

export function selectLandmark(game, id) {
  if (game.adventure !== 'hana' || game.scene !== 'outdoors' || game.phase !== 'playing') return false;
  if (id === 'nearest') { landmarks.delete(game); return true; }
  const target = destinations.find(place => place.id === id);
  if (!target) return false;
  landmarks.set(game, { target });
  return true;
}

export function landmarkRoute(game) {
  const pin = landmarks.get(game);
  if (!pin) return null;
  if (game.scene !== 'outdoors' || samePlace(getNearby(game), pin.target)) {
    landmarks.delete(game);
    return null;
  }
  // Rejoin a trail from a detour. Keep a stable turn ahead between junctions.
  if (!pin.route || segmentDistanceSquared(game.player, pin.start, pin.route[0]) > 9 || !outdoors.clear(game.player, pin.route[0])) {
    pin.start = { ...game.player };
    pin.route = routeTo(game, pin.target, true);
    if (!pin.route.length) pin.route = [pin.target];
  }
  while (pin.route.length > 1 && distance(game.player, pin.route[0]) < 1.4 && outdoors.clear(game.player, pin.route[1])) pin.start = pin.route.shift();
  return pin;
}

export function guidedGoal(game) {
  const pin = landmarkRoute(game);
  if (!pin) return getGoal(game);
  return { ...pin.target, label: placeName(game.language, pin.target.name), type: 'landmark',
    distance: distance(game.player, pin.target), route: pin.route };
}
