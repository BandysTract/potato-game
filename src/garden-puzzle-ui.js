import { SINGERS, ROUTES, OUTLETS, channelEnds, isPuzzleReady, waterReach } from './garden-puzzles.js';
import { SONG_SITES } from './data.js';
import { t } from './i18n.js';

const COPY = {
  en: {
    fox: 'Fox', owl: 'Owl', deer: 'Deer', blue: 'Blue flowers', gold: 'Gold flowers',
    order: 'Singing order', hint: 'Hint', help: 'Ask Hana to finish', reset: 'Reset', undo: 'Undo',
    resetNotice: 'You’ve started over.', helped: 'Hana helped you finish.', ready: 'Choose a song for the garden.',
    temporary: 'If you reload before the garden is restored, you’ll start the puzzle over.',
    woodland: [
      '“Let’s give Aldo a concert. Who sings first?”', '“There goes the first branch. Who’s next?”',
      '“One more voice and the path is clear.”', '“Three singers and one very small audience.”',
    ],
    invite: 'Tap the animals in any order to lift the branches.',
    meadow: ['“Which flowers shall we save for John’s jam jar?”', '“There she goes. Mind the petals.”', '“One more step, little deer.”'],
    bouquet: { blue: '“Blue flowers for the table.”', gold: '“Gold flowers for the table.”' },
    trail: 'Draw or tap a path from 1 to 3. Use ↑ or ↓ to start and → to step.',
    rain: '“The potatoes are thirsty. Can you hear them?”',
    flow: 'Turn the channels to bring the rain to the roots.',
    reached: 'Water reaches channel', turn: 'Turn channel', sides: { N: 'top', E: 'right', S: 'bottom', W: 'left' },
    spill: '“The roots have had a drink. Where shall the rest go?”',
    send: 'Choose where the extra water goes.', spout: 'Wooden spout', can: 'Tin watering can',
    joined: '“The channels are ready. Now we need rain.”',
    hints: {
      woodland: ['Each animal lifts one branch.', 'The first singer gets the first turn at the window.', 'Pick each animal once. Use Undo to change the order.'],
      meadow: ['The deer follows one color at a time.', 'Start on the left. The top path saves blue flowers and the bottom path saves gold.', 'Follow 1, 2, and 3 along one path. Use ← to step back.'],
      cottage: ['Start beside the raindrop. Follow the blue stream.', 'Turn the first channel across and the second one down.', 'Join left to right, then left to bottom, then top to right.'],
    },
  },
  cs: {
    fox: 'Liška', owl: 'Sova', deer: 'Srna', blue: 'Modré květy', gold: 'Zlaté květy',
    order: 'Pořadí zpěváků', hint: 'Nápověda', help: 'Požádat Hanu o pomoc', reset: 'Znovu', undo: 'Zpět',
    resetNotice: 'Začínáme znovu.', helped: 'Hana ti pomohla.', ready: 'Vyber píseň pro zahrádku.',
    temporary: 'Pokud obnovíš stránku dřív, než zahrádka ožije, začneš hádanku znovu.',
    woodland: [
      '„Uspořádáme Aldovi koncert. Kdo začne zpívat?“', '„První větev je pryč. Kdo je na řadě?“',
      '„Ještě jeden hlas a cesta bude volná.“', '„Tři zpěváci a jeden maličký posluchač.“',
    ],
    invite: 'Ťukni na zvířátka v libovolném pořadí a větve se zvednou.',
    meadow: ['„Které květiny schováme Johnovi do skleničky od marmelády?“', '„Už běží. Pozor na kvítky.“', '„Ještě krůček, srnko.“'],
    bouquet: { blue: '„Na stůl dáme modré květy.“', gold: '„Na stůl dáme zlaté květy.“' },
    trail: 'Táhni nebo ťukej od 1 do 3. Začni šipkou ↑ nebo ↓ a pokračuj šipkou →.',
    rain: '„Brambory mají žízeň. Slyšíš je?“',
    flow: 'Otáčej žlábky a doveď déšť ke kořenům.',
    reached: 'Voda dosáhne ke žlábku', turn: 'Otočit žlábek', sides: { N: 'nahoru', E: 'doprava', S: 'dolů', W: 'doleva' },
    spill: '„Kořeny už se napily. Kam pošleme zbytek?“',
    send: 'Vyber, kam poteče zbytek vody.', spout: 'Dřevěný chrlič', can: 'Plechová konev',
    joined: '„Žlábky jsou připravené. Teď potřebujeme déšť.“',
    hints: {
      woodland: ['Každé zvířátko zvedne jednu větev.', 'Kdo začne tady, zazpívá jako první i u okna.', 'Ťukni na každé zvířátko jednou. Tlačítkem Zpět můžeš pořadí změnit.'],
      meadow: ['Srna se drží jedné barvy.', 'Začni vlevo. Horní cestou zachráníš modré květy, spodní zlaté.', 'Na jedné cestě vyber postupně 1, 2 a 3. Šipkou ← se vrátíš o krok zpět.'],
      cottage: ['Začni u kapky. Sleduj modrý proud.', 'První žlábek veď napříč a druhý dolů.', 'Veď vodu zleva doprava, pak zleva dolů a nakonec shora doprava.'],
    },
  },
};

const picture = key => `<img alt="" draggable="false" src="/assets/story/${key}.webp">`;
const move = (site, value, content, extra) => `<button type="button" data-garden-action="move" data-garden-site="${site}" data-garden-value="${value}" ${extra}>${content}</button>`;
const placements = [[33, 73], [50, 56], [67, 75]];
const branches = [
  ['M302 323 Q379 289 450 307 T670 292', 'M437 304Q413 286 407 263M592 308Q566 333 544 334', 408, 262, 545, 334, 30],
  ['M361 198 Q490 222 553 224 T698 273', 'M460 214Q453 187 429 178M622 234Q649 228 662 208', 429, 178, 662, 208, 66],
  ['M316 278 Q421 257 523 296 T691 347', 'M382 270Q370 247 345 239M588 319Q599 351 630 367', 345, 239, 630, 367, 33],
];

function twig(index) {
  const [main, fork, ax, ay, bx, by, offset] = branches[index];
  const bark = [[17, '#51311d', 0], [12, '#8e552b', -1], [5, '#c38b4e', -4], [1.5, '#f8cb7a', -5]];
  const leaves = (x, y, angle) => `<g transform="translate(${x} ${y}) rotate(${angle})">
    <path d="M0 0Q-25 8 -36 -14Q-12 -20 0 0" fill="#435726" stroke="#30441c" stroke-width="2"/>
    <path d="M0 0Q-17 -23 2 -38Q15 -15 0 0" fill="#839338" stroke="#455326" stroke-width="2"/>
    <path d="M-32 -12L0 0L2 -33" stroke="#dfc562" stroke-width="1.8" fill="none"/>
    <circle cx="7" cy="2" r="6" fill="#af4221"/><circle cx="13" cy="-6" r="5" fill="#eb6f2e"/><circle cx="6" cy="0" r="1.8" fill="#ffe89b"/>
  </g>`;
  return `<g transform="translate(0 ${offset})">
    ${bark.map(([w, color, shift]) => `<g transform="translate(0 ${shift})" stroke="${color}" stroke-linecap="round" fill="none"><path stroke-width="${w}" d="${main}"/><path stroke-width="${w * .46}" d="${fork}"/></g>`).join('')}
    ${leaves(ax, ay, -10)}${leaves(bx, by, 120)}
  </g>`;
}

function woodland(c) {
  return `<div class="garden-board" data-garden-board="woodland" hidden>
    <div data-garden-cast aria-hidden="true"></div>
    <svg class="garden-boughs" viewBox="0 0 1000 480" preserveAspectRatio="none" aria-hidden="true"></svg>
    ${SINGERS.map((id, i) => move('woodland', id, `<span class="garden-coin">${picture(id + '0')}</span><span class="garden-name">${c[id]}</span>`,
      `class="garden-pick" style="left:${placements[i][0]}%;top:${placements[i][1]}%"`)).join('')}
  </div>`;
}

const actor = (key, left, bottom, height, style = '') => `<div class="garden-actor ${style}" style="left:${left}%;bottom:${bottom}%;height:${height}%">${picture(key)}</div>`;
const trails = { blue: [[34, 51], [50, 41], [66, 51]], gold: [[34, 79], [50, 85], [66, 79]] };

function meadow(c) {
  return `<div class="garden-board" data-garden-board="meadow" hidden>
    ${actor('hana0', 18, 8, 63)}${actor('ridge0', 81, 26, 47, 'garden-fairy garden-flip')}
    <div data-trail-deer aria-hidden="true">${picture('deer0')}</div>
    ${ROUTES.map(route => {
      const petals = route === 'gold' ? 8 : 10;
      const shape = route === 'gold' ? 'M50 47Q21 -1 50 6Q79 -1 50 47' : 'M50 48Q26 10 41 8L49 2L58 8Q72 10 50 48';
      const flower = `<svg viewBox="0 0 100 100" aria-hidden="true">${Array.from({ length: petals }, (_, k) => `<path transform="rotate(${k * 360 / petals} 50 50)" d="${shape}"/>`).join('')}<circle cx="50" cy="50" r="25"/></svg>`;
      return `<div class="garden-route ${route}"><svg class="garden-track" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${trails[route].join(' ')}"/></svg>
        ${trails[route].map(([x, y], i) => move('meadow', route + (i + 1), flower + '<span></span>', `class="garden-bloom" aria-label="${c[route]} ${i + 1}" style="left:${x}%;top:${y}%"`)).join('')}
      </div>`;
    }).join('')}
  </div>`;
}

const drop = '<path fill="#66bcd6" stroke="#164e65" stroke-width="3" d="M50 7Q5 62 26 82A34 34 0 0 0 77 78Q92 57 50 7Z"/><path fill="#e1fcff" d="M41 38Q21 60 33 73L39 66Q32 61 41 38"/>';
const roots = '<path d="M49 49L28 75M53 40L68 78M50 46V91M54 68L75 61M47 64L28 56" stroke="#8e5126" stroke-width="5" stroke-linecap="round" fill="none"/><path fill="#789735" stroke="#355625" stroke-width="3" d="M50 49Q8 52 5 17Q46 12 50 49Q52 4 95 8Q91 47 50 49"/>';

function rain() {
  const channel = '<svg viewBox="0 0 100 100" aria-hidden="true"><path class="channel-bank"/><path class="channel-wood"/><path class="channel-bed"/><path class="channel-water"/><path class="channel-ripple"/></svg>';
  return `<div class="garden-board" data-garden-board="cottage" hidden>
    ${actor('hana0', 18, 5, 65)}${actor('stream0', 81, 28, 48, 'garden-fairy garden-flip')}
    <div class="garden-channels">
      <svg class="garden-coin garden-inlet" viewBox="0 0 100 100" aria-hidden="true">${drop}</svg>
      ${[0, 1, 2].map(i => move('cottage', i, channel + `<span>${i + 1} ↻</span>`, `class="garden-channel turn-${i}"`)).join('')}
      <svg class="garden-coin garden-roots" viewBox="0 0 100 100" aria-hidden="true">${roots}</svg>
    </div>
  </div>`;
}

export function gardenPuzzleMarkup(language = 'cs') {
  const c = COPY[language];
  return `<div class="garden-puzzle" data-garden-puzzle>
    <button type="button" data-action="sound" class="sound-button garden-sound"></button>
    <div class="garden-scene">${woodland(c)}${meadow(c)}${rain()}</div>
    <div class="garden-story" role="status" aria-atomic="true" aria-live="polite">
      <strong data-garden-title></strong>
      <p data-garden-request></p><p data-garden-instruction></p>
      <div class="garden-ribbon" aria-hidden="true" hidden></div>
      <span class="visually-hidden" data-garden-order></span>
      <p data-garden-hint hidden></p>
    </div>
    <div class="garden-outlets" hidden>${OUTLETS.map(id => move('cottage', id, c[id], '')).join('')}</div>
    <div class="garden-tools">${['undo', 'reset', 'hint', 'help'].map(action => `<button type="button" data-garden-action="${action}" data-garden-site="">${c[action]}</button>`).join('')}</div>
    <p class="garden-temporary">${c.temporary}</p>
  </div>`;
}

export function gardenPuzzleReady(game) {
  return isPuzzleReady(game.songSite, game.gardenPuzzles?.[game.songSite]);
}

function showChoir(panel, c, order) {
  const count = order.length;
  const cast = actor(['hana0', 'sing3', 'sing6', 'hana0'][count], 19, 7, 69)
    + actor(count % 2 ? 'fairy3' : 'fairy0', 81, 25, 48, 'garden-fairy garden-flip');
  panel.querySelector('[data-garden-cast]').innerHTML = cast + order.map((id, i) => {
    const x = (count === 3 ? [38.5, 50, 61.5] : [35, 65])[i];
    return actor(id + '0', x, 47, 22, `garden-singer ${x > 50 && id !== 'owl' ? 'garden-flip' : ''}`);
  }).join('');
  panel.querySelector('.garden-boughs').innerHTML = SINGERS.map((id, i) => {
    const invited = order.includes(id);
    panel.querySelector(`[data-garden-value="${id}"]`).hidden = invited;
    return invited ? '' : twig(i);
  }).join('');
  panel.querySelector('.garden-ribbon').innerHTML = SINGERS.map((_, i) => `<span>${order[i] ? picture(order[i] + '0') : ''}</span>`).join('');
  return count ? c.order + '. ' + order.map(id => c[id]).join(', ') + '.' : '';
}

function showTrail(panel, c, { steps, route }) {
  for (const id of ROUTES) {
    const lane = panel.querySelector('.garden-route.' + id);
    lane.classList.toggle('is-muted', Boolean(route && id !== route));
    for (const [i, bloom] of [...lane.querySelectorAll('button')].entries()) {
      const visited = route === id && i < steps;
      bloom.disabled = Boolean(route && id !== route) || i !== steps;
      bloom.classList.toggle('is-visited', visited);
      bloom.querySelector('span').textContent = visited ? '✓' : String(i + 1);
    }
  }
  const deer = panel.querySelector('[data-trail-deer]');
  const [x, y] = steps ? trails[route][steps - 1] : [29, 65];
  deer.style.left = x + '%';
  deer.style.bottom = (steps ? 100 - y + 10 : 55) + '%';
  return steps ? `${c[route]}, ${steps}/3.` : '';
}

function showWater(panel, c, puzzle, reach) {
  const points = { N: '50 0', E: '100 50', S: '50 100', W: '0 50' };
  const incoming = ['W', 'W', 'N'];
  for (const [i, channel] of [...panel.querySelectorAll('.garden-channel')].entries()) {
    const ends = channelEnds(puzzle, i);
    if (ends[1] === incoming[i]) ends.reverse();
    const [start, end] = ends.map(side => points[side]);
    const path = i === 0 ? `M${start} L${end}` : `M${start} Q50 50 ${end}`;
    for (const stroke of channel.querySelectorAll('path')) stroke.setAttribute('d', path);
    channel.classList.toggle('is-wet', reach > i);
    channel.disabled = puzzle.watered;
    const direction = ends.map(side => c.sides[side]).join(', ');
    channel.setAttribute('aria-label', `${c.turn} ${i + 1}. ${direction}.`);
  }
  panel.querySelector('.garden-roots').classList.toggle('is-wet', puzzle.watered);
}

const lastRender = new WeakMap();
export function updateGardenPuzzle(root, game) {
  const panel = root.querySelector('[data-garden-puzzle]');
  if (!panel) return;
  const site = game.songSite, puzzle = game.gardenPuzzles?.[site];
  const key = puzzle && JSON.stringify([site, puzzle, game.language, game.learnedSongs, game.tears.length]);
  if (lastRender.get(panel) === key) return;
  lastRender.set(panel, key);
  panel.hidden = !puzzle;
  if (!puzzle) return;

  const c = COPY[game.language], solved = gardenPuzzleReady(game);
  const focus = root.ownerDocument?.activeElement;
  const dialog = panel.closest('.songs-dialog');
  const board = panel.querySelector(`[data-garden-board="${site}"]`);
  for (const item of panel.querySelectorAll('[data-garden-board]')) item.hidden = item !== board;
  for (const tool of panel.querySelectorAll('.garden-tools button')) tool.dataset.gardenSite = site;
  const undo = panel.querySelector('[data-garden-action="undo"]');
  undo.hidden = site === 'cottage';
  undo.disabled = !puzzle.order?.length && !puzzle.steps;
  panel.querySelector('[data-garden-action="help"]').hidden = solved;
  panel.querySelector('.garden-ribbon').hidden = site !== 'woodland';
  panel.querySelector('.garden-tools').hidden = Boolean(puzzle.watered);
  panel.querySelector('.garden-outlets').hidden = !puzzle.watered;
  dialog.querySelector('.song-choices').hidden = !solved;
  dialog.querySelector('[data-song-stop]').hidden = !solved;

  let speaker, line, instruction, progress = '';
  if (site === 'woodland') {
    progress = showChoir(panel, c, puzzle.order);
    speaker = 'Běla';
    line = c.woodland[puzzle.order.length];
    instruction = c.invite;
  } else if (site === 'meadow') {
    progress = showTrail(panel, c, puzzle);
    speaker = 'Jitřenka';
    line = solved ? c.bouquet[puzzle.route] : c.meadow[puzzle.steps];
    instruction = c.trail;
  } else {
    const reach = waterReach(puzzle);
    showWater(panel, c, puzzle, reach);
    speaker = 'Rusalka';
    line = puzzle.watered ? c.spill : solved ? c.joined : c.rain;
    instruction = puzzle.watered ? c.send : `${c.flow}${reach > 0 ? ' ' + c.reached + ' ' + Math.ceil(reach) + '.' : ''}`;
  }
  const location = SONG_SITES.find(item => item.id === site);
  if (solved) {
    instruction = c.ready;
    if (!game.learnedSongs.includes(location.songId)) instruction = t(game.language, location.clue);
    else if (site === 'cottage' && game.tears.length < 3) instruction = t(game.language, 'The garden needs all 3 fairy tears. Visit the remaining fairies first.');
  }
  panel.querySelector('[data-garden-title]').textContent = solved ? 'Hana' : speaker;
  panel.querySelector('[data-garden-request]').textContent = line;
  panel.querySelector('[data-garden-instruction]').textContent = instruction;
  const feedback = puzzle.notice === 'help' ? c.helped : puzzle.notice === 'reset' ? c.resetNotice : '';
  panel.querySelector('[data-garden-order]').textContent = [feedback, progress].filter(Boolean).join(' ');
  const hint = panel.querySelector('[data-garden-hint]');
  hint.hidden = puzzle.notice !== 'hint';
  hint.textContent = hint.hidden ? '' : solved ? t(game.language, game.learnedSongs.includes(location.songId) ? location.learnedClue : location.clue) : c.hints[site][puzzle.hints - 1];

  // Keep the keyboard in the scene when a portrait disappears or a step is taken.
  if (panel.contains(focus) && (focus.disabled || focus.hidden)) {
    if (site === 'meadow' && solved && board.contains(focus)) { undo.focus(); return; }
    const next = solved ? dialog.querySelector('[data-song-choice]:not([disabled])') : board.querySelector('button:not([disabled]):not([hidden])');
    (next || panel.querySelector('[data-garden-action="reset"]')).focus();
  }
}

export function bindGardenControls(root, onAction, signal) {
  const dialog = root.querySelector('.songs-dialog');
  const field = dialog.querySelector('[data-garden-board="meadow"]');
  const step = value => onAction('gardenPuzzle', { siteId: 'meadow', action: 'move', value });
  dialog.addEventListener('keydown', event => {
    // A held Enter must not activate the next singer or song as focus moves.
    if (event.repeat && event.key === 'Enter') { event.preventDefault(); return; }
    if (field.closest('[hidden]') || event.target.closest('[data-song-choice]') || event.metaKey || event.altKey || event.ctrlKey) return;
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'ArrowLeft') {
      onAction('gardenPuzzle', { siteId: 'meadow', action: 'undo' });
      return;
    }
    const route = event.key === 'ArrowUp' ? '.blue ' : event.key === 'ArrowDown' ? '.gold ' : '';
    const next = field.querySelector(route + 'button:not([disabled])');
    if (next) { next.focus({ preventScroll: true }); step(next.dataset.gardenValue); }
  }, { signal });

  // Capture on the board, since each blossom becomes disabled as the deer passes it.
  let drawing = null;
  const trace = event => {
    if (event.pointerId !== drawing || field.closest('[hidden]')) return;
    const bloom = root.ownerDocument.elementFromPoint(event.clientX, event.clientY)?.closest('.garden-bloom');
    if (bloom && !bloom.disabled && field.contains(bloom)) {
      bloom.focus({ preventScroll: true });
      step(bloom.dataset.gardenValue);
    }
  };
  field.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || field.closest('[hidden]')) return;
    event.preventDefault();
    drawing = event.pointerId;
    field.setPointerCapture(drawing);
    trace(event);
  }, { signal });
  field.addEventListener('pointermove', trace, { signal });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    field.addEventListener(name, event => {
      if (event.pointerId === drawing) drawing = null;
    }, { signal });
  }
}
