// Only the finished choice goes home. The editable board lasts for one walk.
export const SINGERS = ['fox', 'owl', 'deer'];
export const ROUTES = ['blue', 'gold'];
export const OUTLETS = ['spout', 'can'];
const DIRECTIONS = ['N', 'E', 'S', 'W'];

export function createPuzzle(siteId) {
  const common = { hints: 0, notice: 'start' };
  if (siteId === 'woodland') return { ...common, order: [] };
  if (siteId === 'meadow') return { ...common, route: null, steps: 0 };
  if (siteId === 'cottage') return { ...common, turns: [1, 0, 2], watered: false, outlet: null };
  return null;
}

export function channelEnds(puzzle, index) {
  const base = index === 0 ? [3, 1] : [0, 1];
  return base.map(direction => DIRECTIONS[(direction + puzzle.turns[index]) % 4]);
}

export function waterReach(puzzle) {
  const joins = [['W', 'E'], ['W', 'S'], ['N', 'E']];
  let reached = 0;
  for (let index = 0; index < joins.length; index++) {
    const ends = channelEnds(puzzle, index);
    if (!ends.includes(joins[index][0])) break;
    reached = index + 0.5;
    if (!ends.includes(joins[index][1])) break;
    reached = index + 1;
  }
  return reached;
}

export function awaitingOutlet(puzzle) {
  return Boolean(puzzle?.watered && !puzzle.outlet);
}

export function isPuzzleReady(siteId, puzzle) {
  if (siteId === 'cottage') return Boolean(puzzle && !puzzle.watered && waterReach(puzzle) === 3);
  return isPuzzleSolved(siteId, puzzle);
}

export function isPuzzleSolved(siteId, puzzle) {
  if (!puzzle) return false;
  if (siteId === 'woodland') return puzzle.order.length === 3 && SINGERS.every(id => puzzle.order.includes(id));
  if (siteId === 'meadow') return puzzle.steps === 3 && ROUTES.includes(puzzle.route);
  return siteId === 'cottage' && puzzle.watered && OUTLETS.includes(puzzle.outlet) && waterReach(puzzle) === 3;
}

export function gardenKeepsake(siteId, puzzle) {
  if (!isPuzzleSolved(siteId, puzzle)) return null;
  if (siteId === 'woodland') return [...puzzle.order];
  return siteId === 'meadow' ? puzzle.route : puzzle.outlet;
}

// All inputs, including a drawn path, advance one visible step at a time.
export function applyPuzzleAction(siteId, puzzle, action, value) {
  if (!puzzle) return false;
  if (siteId === 'cottage' && puzzle.watered) {
    if (action !== 'move' || !OUTLETS.includes(value) || puzzle.outlet || waterReach(puzzle) !== 3) return false;
    puzzle.outlet = value;
    return true;
  }
  if (action === 'reset') { Object.assign(puzzle, createPuzzle(siteId)); puzzle.notice = 'reset'; return true; }
  if (action === 'hint') { puzzle.hints = Math.min(3, puzzle.hints + 1); puzzle.notice = 'hint'; return true; }
  if (action === 'help') {
    if (siteId === 'woodland') puzzle.order.push(...SINGERS.filter(id => !puzzle.order.includes(id)));
    if (siteId === 'meadow') { puzzle.route ??= 'blue'; puzzle.steps = 3; }
    if (siteId === 'cottage') puzzle.turns = [0, 2, 0];
    puzzle.notice = 'help';
    return true;
  }
  if (action === 'undo') {
    if (siteId === 'woodland' && puzzle.order.length) puzzle.order.pop();
    else if (siteId === 'meadow' && puzzle.steps) {
      puzzle.steps--;
      if (!puzzle.steps) puzzle.route = null;
    } else return false;
  } else if (action !== 'move') return false;
  else if (siteId === 'woodland') {
    if (!SINGERS.includes(value) || puzzle.order.includes(value)) return false;
    puzzle.order.push(value);
  } else if (siteId === 'meadow') {
    const route = ROUTES.find(id => value === id + (puzzle.steps + 1));
    if (!route || puzzle.steps >= 3 || (puzzle.route && route !== puzzle.route)) return false;
    puzzle.route = route;
    puzzle.steps++;
  } else if (siteId === 'cottage') {
    if (!/^[0-2]$/.test(String(value))) return false;
    const index = Number(value);
    puzzle.turns[index] = (puzzle.turns[index] + 1) % 4;
  } else return false;
  puzzle.notice = action;
  return true;
}
