import { HOUSE_OBSTACLES, HOUSE_TARGETS, SONG_SITES } from './data.js';
import { PRACTICE_ART } from './clearings.js';

// A finished restoration frames its garden, and a practice reply its responder, until Hana moves.
const RESPONDERS = Object.fromEntries(Object.entries(PRACTICE_ART).map(([id, art]) => {
  const [x, z] = Object.values(art.response)[0];
  return [id, { x, z }];
}));
const GARDENS = Object.fromEntries(SONG_SITES.map(site => [site.id, { x: site.x, z: site.z }]));
export function presentationSubject(moment) {
  if (!moment || moment.focusReleased !== false) return null;
  if (moment.kind === 'restoration-finish') return GARDENS[moment.subjectId] || null;
  if (moment.kind === 'practice-response') return RESPONDERS[moment.subjectId] || null;
  return null;
}

// Fit the pair above the interaction panel at the existing camera angle.
export function encounterFrame(player, subject, width, height, dialogue = false) {
  const aspect = width / height;
  const span = Math.abs((player.x - subject.x - player.z + subject.z) * Math.SQRT1_2) + 4.6;
  const distance = Math.max(dialogue ? 19 : 17, span / (2 * Math.tan(35 * Math.PI / 360) * aspect * .82));
  return { x: (player.x + subject.x) / 2, z: (player.z + subject.z) / 2,
    y: 1.9 - distance * Math.tan(35 * Math.PI / 360) * (dialogue ? .48 : .18) / Math.cos(Math.PI / 6), distance };
}

const FURNITURE = Object.fromEntries(HOUSE_OBSTACLES.map(item => [item.id, item]));
const JOHN = HOUSE_TARGETS.find(target => target.id === 'john');

// Family dialogue leaves the lower 49% for its text panel. Ordinary household
// actions use the same gentle framing without reserving the dialogue space.
export function householdFrame(game, moment, width, height) {
  if (game.scene !== 'house' || game.phase === 'won') return null;
  const player = game.player;
  const dialogue = game.conversation === 'john' || game.conversation === 'aldo';
  let subject = game.conversation === 'john' ? JOHN : game.conversation === 'aldo' ? FURNITURE.cot : null;
  if (!subject && moment?.kind.startsWith('aldo-')) subject = FURNITURE.cot;
  if (!subject && moment?.kind === 'john-bowls' && !player.moving && Math.hypot(player.x - JOHN.x, player.z - JOHN.z) < 2.3) subject = JOHN;
  const action = game.actionAnimation?.kind;
  if (!subject && action === 'prepare') subject = FURNITURE.worktop;
  if (!subject && action === 'cook') subject = FURNITURE.stove;
  if (!subject && action === 'serve') subject = FURNITURE.table;
  if (!subject) return null;
  // John stands behind his interaction point. The same small visual step used
  // while watching him place bowls also separates their conversation poses.
  const stance = subject === JOHN ? (player.x - player.z <= JOHN.x - JOHN.z ? -1.3 : 1.3) : 0;
  const posedPlayer = stance ? { x: player.x + stance, z: player.z - stance } : player;
  return { ...encounterFrame(posedPlayer, subject, width, height, dialogue), stance };
}
