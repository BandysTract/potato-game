import { paintCast, cueIndex, currentReply } from './family-poses.js';
import { SINGERS as singers } from './garden-puzzles.js';

export function createStory() {
  return { opening: 0, called: [], help: false, revealed: false, solo: '', turn: 0, line: [], cues: [], elapsed: 0 };
}

// Only the walk owns saved choices. A window performance can be played again
// from the supper checkpoint, including walks saved before there were singers.
export function storyAction(story, game, action, value) {
  function respond(cues = []) {
    story.elapsed = 0;
    story.cues = cues;
    story.turn++;
    return { cues };
  }
  if (game.phase === 'playing' && game.scene === 'outdoors') {
    if (action === 'story-walk') return { next: 'walk' };
    if (action !== ['story-step', 'story-stop', 'story-paw'][story.opening]) return {};
    story.opening++;
    story.elapsed = 0;
    return action === 'story-step' ? { cues: ['knock'] } : {};
  }
  if (game.phase === 'playing' && game.scene === 'house') {
    if (action !== 'story-cook' || value !== String(game.houseStep) || ![2, 3, 4].includes(game.houseStep)) return {};
    story.elapsed = 0;
    story.cues = [];
    if (game.houseStep === 3 && game.rainSound) return { next: 'cook', cues: [game.rainSound] };
    return { next: 'cook' };
  }
  if (game.phase !== 'won') return {};
  if (action === 'story-end') return { next: 'ending' };

  const { called } = story;
  const next = game.singers[called.length];
  if (called.length < 3) {
    const before = called.length;
    if (action === 'story-help' && next) story.help = !story.help;
    else if (action === 'story-assist' || action === 'story-free') {
      for (const id of next ? game.singers : singers) if (!called.includes(id)) called.push(id);
    } else if (action === 'story-call' && singers.includes(value) && !called.includes(value)) {
      if (next && next !== value) story.help = true;
      else called.push(value);
    }
    if (action === 'story-free') {
      story.revealed = true;
      return respond();
    }
    if (called.length > before) {
      const cues = called.slice(before);
      if (called.length === 3) cues.push('percy');
      return respond(cues);
    }
  } else if (!story.revealed) {
    if (action === 'story-reveal') story.revealed = true;
  } else if (action === 'story-pet') {
    story.solo = 'pet';
    return respond(['percy']);
  } else if (action === 'story-clear') {
    story.line = [];
    story.solo = '';
    return respond();
  } else if (action === 'story-replay' && story.line.length) {
    story.solo = story.line.at(-1);
    return respond(story.line);
  } else if (action === 'story-step' || action === 'story-call' && [...singers, 'percy'].includes(value)) {
    story.solo = action === 'story-step' ? 'knock' : value;
    story.line = [...story.line.slice(-3), story.solo];
    return respond([story.solo]);
  }
  return {};
}

const words = language => (en, cs) => language === 'en' ? en : cs;
const picture = id => `<img alt="" draggable="false" src="/assets/story/${id}.webp">`;
const portrait = id => picture(id + '0');
const button = (action, text, value = '', extra = '') =>
  `<button type="button" data-action="story-${action}" data-value="${value}" ${extra}>${text}</button>`;

export function storybookMarkup(language) {
  const t = words(language);
  const titles = {
    opening: t('At the kitchen window', 'U kuchyňského okna'),
    kitchen: t('In the kitchen', 'V kuchyni'),
    supper: t('Supper at home', 'Doma u večeře'),
  };
  return Object.entries(titles).map(([id, title]) => `
    <section class="overlay storybook" data-overlay="${id}" role="dialog" aria-modal="true" aria-labelledby="${id}-title" aria-describedby="${id}-art" hidden>
      <div class="story-book">
        <div class="story-scene">
          <div class="story-cast" aria-hidden="true"></div>
          <div class="visually-hidden" id="${id}-art"></div>
          <h2 class="story-flag" id="${id}-title">${title}</h2>
          <button type="button" class="sound-button" data-action="sound" aria-label="${t('Sound', 'Zvuk')}"></button>
          ${id === 'supper' ? `<button type="button" class="story-title" data-action="title" data-title-action data-hana-only>${t('Back to the title', 'Zpět na úvod')}</button>` : ''}
        </div>
        <div class="story-page">
          <div class="story-voice" role="status" aria-atomic="true" tabindex="-1" data-initial-focus></div>
          <div class="story-play"></div>
          <div class="story-footer">
            <button type="button" data-action="language" lang="${t('cs', 'en')}">${t('Česky', 'English')}</button>
            <span class="story-heart" aria-hidden="true">♥</span>
            <div class="story-tools"></div>
          </div>
          <div class="story-error" role="status"></div>
          ${id === 'supper' ? '<div data-supper-save-status></div>' : ''}
        </div>
      </div>
    </section>`).join('');
}

function actor(id, x, bottom, height, style = '') {
  const role = id.startsWith('arm') ? Number(id[3]) >= 5 ? 'john' : 'hana'
    : id.startsWith('sing') ? 'hana' : id.startsWith('cot') ? 'aldo' : id.slice(0, -1);
  return `<span class="story-actor ${style}" data-actor="${role}" style="left:${x}%;bottom:${bottom}%;height:${height}%">${picture(id)}<canvas width="384" height="384"></canvas></span>`;
}

function opening(step, t) {
  const cast = actor('hana0', step ? 26 : 22, 6, 79)
    + actor('arm7', 76, 7, 79, 'turn')
    + actor(step === 1 ? 'cot5' : 'cot0', 46, 3, 41)
    + actor(step === 3 ? 'percy4' : 'percy0', 63, 4, 27);
  const [who, say, how, action, label] = [
    ['John', t('“He knows your footsteps. Watch.”', '„Pozná tě podle kroků. Dívej.“'),
      t('Hold an arrow key or tap below to take a step.', 'Podrž šipku nebo ťukni na tlačítko a udělej krok.'), 'step', t('Take a step', 'Udělat krok')],
    ['Aldo', t('One step. Two little feet kick.', 'Jeden krok. Dvě nožky vykopnou.'),
      t('Let go of the key or tap below to stop.', 'Pusť šipku nebo ťukni na tlačítko a zastav se.'), 'stop', t('Stop', 'Zastavit se')],
    ['John', t('“You stop, he stops. Your turn, Percy.”', '„Ty se zastavíš a on taky. Teď ty, Percy.“'),
      t('Will a paw do the trick?', 'Zabere i tlapka?'), 'paw', t('Try a paw', 'Zkusit tlapku')],
    ['Percy', t('One paw. Nothing. Percy has a good stretch.', 'Jedna tlapka. Nic. Percy se pořádně protáhne.'),
      t('Hana needs six potatoes for supper.', 'Hana potřebuje na večeři šest brambor.'), 'walk', t('Head into the woods', 'Vyrazit do lesa')],
  ][step];
  const tools = step < 3 ? button('walk', t('Skip to the walk', 'Rovnou do lesa')) : '';
  return { cast, who, say, how, play: button(action, label), tools };
}

function bouquet(color) {
  if (!color) return '';
  const petals = color === 'blue' ? '#78b6ff' : '#ffc947';
  const flowers = [[16,31,-12],[68,27,17],[32,14,-5],[53,46,8],[28,50,-15]];
  return `<svg class="story-jar" viewBox="0 0 84 120">
    <ellipse cx="42" cy="114" rx="31" ry="5" fill="#47200699"/>
    ${flowers.map(([x, y, angle]) => `<path d="M${x} ${y}Q43 60 41 108" stroke="#525d23" stroke-width="3" fill="none"/>
      <g transform="translate(${x} ${y}) rotate(${angle})" fill="${petals}" stroke="#714b21"><path d="M0 -7C6 -23 18 -13 8 -3C26 -4 19 13 6 6C11 24 -8 19 -4 7C-19 18 -22 2 -8 0C-27 -6 -9 -20 0 -7"/>
      <circle r="5" fill="#ffef97"/></g>`).join('')}
    <path d="M23 58H61V66Q69 69 69 78V106Q68 116 42 116T15 106V78Q15 70 23 66Z" fill="#aad0cd88" stroke="#ffffffaf" stroke-width="3"/>
    <path d="M21 63H63M22 79V102" stroke="#fff9cd" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

function pot(step) {
  return `<svg class="story-pot" viewBox="0 0 300 180">
    <defs>
      <linearGradient id="story-enamel">
        <stop stop-color="#111930"/><stop offset=".23" stop-color="#517492"/><stop offset=".54" stop-color="#29456a"/><stop offset=".92" stop-color="#1b2540"/><stop offset="1" stop-color="#3b516a"/>
      </linearGradient>
      <radialGradient id="story-broth"><stop stop-color="#ffe29a"/><stop offset="1" stop-color="#b25b1c"/></radialGradient>
    </defs>
    <ellipse cx="150" cy="159" rx="123" ry="16" fill="#36180899"/>
    <path d="M72 69Q-28 29 60 102M230 69Q328 29 240 102" stroke="#1b273d" stroke-width="18" fill="none"/>
    <path d="M50 49Q41 110 68 144C91 169 209 169 232 144Q259 110 250 49Z" fill="url(#story-enamel)" stroke="#211421" stroke-width="4"/>
    <path d="M61 75C76 94 224 94 239 75M67 128C91 157 209 157 233 128" fill="none" stroke="#e7c779" stroke-width="3"/>
    <ellipse cx="150" cy="49" rx="104" ry="25" fill="#291b19" stroke="#d3a86b" stroke-width="7"/>
    <ellipse cx="150" cy="54" rx="96" ry="16" fill="${step === 2 ? '#654437' : 'url(#story-broth)'}"/>
    ${step === 3 ? [91, 126, 158, 194, 110, 178].map((x, i) => `<ellipse style="--delay:${i * 65}ms" class="spud" cx="${x}" cy="${i < 4 ? 40 : 51}" rx="18" ry="13" fill="#edb45f" stroke="#954e1c" stroke-width="2"/>`).join('') : ''}
    ${step === 4 ? `<g class="spoon"><path d="M145 53L-10 26" stroke="#502713" stroke-width="15" stroke-linecap="round"/><path d="M143 50L-10 24" stroke="#cc8b45" stroke-width="9" stroke-linecap="round"/></g>
      <g fill="none" stroke="#fff4dd" stroke-width="11" stroke-linecap="round" opacity=".8" class="steam"><path d="M123 16C82 -19 159 -36 121 -83M160 -8Q138 -26 161 -55T159 -114M202 6C166 -30 226 -46 198 -76"/></g>` : ''}
    ${[98,150,202].map((x, i) => `<g transform="translate(${x} ${i === 1 ? 117 : 110})">
      <path d="M0 -6C11 -36 33 -4 8 -1C37 10 5 31 1 7C-12 30 -32 4 -8 0C-34 -11 -3 -28 0 -6" fill="#faeac7"/><circle r="5" fill="#d88428"/></g>`).join('')}
  </svg>`;
}

const singerName = (id, t) => ({ knock: t('Step', 'Krok'), fox: t('Fox', 'Liška'), owl: t('Owl', 'Sova'), deer: t('Deer', 'Srna'), percy: 'Percy' })[id];
const reach = id => id ? `<span class="story-patch">${portrait(id)}</span>` : '';

function kitchen({ game, graduated }, t) {
  const { houseStep: step, rainSound, singers: order } = game;
  const cast = actor(step === 2 ? 'hana0' : 'arm2', step === 2 ? 26 : 22, 6, 76)
    + actor(['arm5', 'arm6', 'arm7'][step - 2], 69, 8, 76, step === 3 ? '' : 'turn')
    + '<span class="story-table"></span>' + pot(step)
    + (step === 3 ? '<span class="story-basket"></span>' : '')
    + (step === 4 ? '<span class="story-bowls"><i></i><i></i></span>' + reach(order[0]) : '')
    + actor(['cot0', 'cot3', 'cot5'][step - 2], 76, 1, 29);
  const rain = rainSound === 'can' ? t('The soup taps like rain on the watering can.', 'Polévka ťuká jako déšť na plechovou konev.')
    : rainSound === 'spout' ? t('The soup gurgles like the wooden spout.', 'Polévka zurčí jako voda v dřevěném žlábku.')
      : t('The soup bubbles. Aldo waves.', 'Polévka bublá. Aldo mává.');
  const [who, say, how, label] = [
    graduated ? ['Hana', t('“Did the potatoes enjoy the ride?”', '„Tak co, líbila se bramborám projížďka?“'),
      t('Hana looks from John’s riding certificate to her basket.', 'Hana se podívá na Johnův diplom z motorky a pak na svůj košík.')]
      : ['John', t('“Six potatoes. How many bowls?”', '„Šest brambor. Kolik misek?“'),
        t('Tip the potatoes into the pot.', 'Vysyp brambory do hrnce.')],
    ['Hana', t('“Two bowls will do. Our guests came to sing.”', '„Stačí dvě misky. Naši hosté přišli zpívat.“'),
      t('John sets out the bowls. Give the soup a stir.', 'John chystá misky. Zamíchej polévku.'), t('Stir the soup', 'Zamíchat polévku')],
    [t('At the stove', 'U kamen'), rain,
      order[0] ? t('Aldo reaches for the first singer’s picture.', 'Aldo se natahuje po obrázku prvního zpěváka.') : t('The table’s ready.', 'Stůl je prostřený.'),
      t('Serve supper', 'Podávat večeři')],
  ][step - 2];
  return { cast, who, say, how, play: button('cook', label || t('Tip the basket', 'Vysypat košík'), step),
    tools: `<button type="button" data-action="close">${t('Back to the room', 'Zpět do světnice')}</button>` };
}

function supper({ story, game }, t) {
  const { called, revealed, help, solo } = story;
  const order = game.singers;
  const next = order[called.length];
  const last = called.at(-1);
  const inviting = called.length < 3;
  const shut = (revealed ? solo : last) === 'owl';
  const petting = solo === 'pet';
  const reply = currentReply(story);
  const arrivals = {
    fox: t('The fox sings about a hen. It’s a very short song.', 'Liška zpívá o slepici. Je to moc krátká písnička.'),
    owl: t('The owl sings with her eyes shut. Aldo tries it, too.', 'Sova při zpěvu zavře oči. Aldo to zkusí taky.'),
    deer: t('The deer sings so softly that John puts down his spoon.', 'Srna zpívá tak tiše, že John odloží lžíci.'),
    percy: t('Percy holds one note until somebody offers him a chair.', 'Percy drží jeden tón, dokud mu někdo nenabídne židli.'),
    knock: t('One step. Two little feet kick.', 'Jeden krok. Dvě nožky vykopnou.'),
    double: t('Two steps. Aldo kicks twice and waits for a third.', 'Dva kroky. Aldo dvakrát kopne a čeká na třetí.'),
    interrupt: t('The owl shuts her eyes. Percy takes over.', 'Sova zavře oči. Percy se ujme slova.'),
    sleep: t('The deer and the owl have put Aldo to sleep.', 'Srna se sovou Alda uspaly.'),
    echo: t('“An echo?” John listens for a third call.', '„Ozvěna?“ John čeká, jestli se ozve potřetí.'),
    laugh: t('Percy purrs. Hana steps. Aldo laughs so hard he gets the hiccups.', 'Percy přede. Hana udělá krok. Aldo se směje, až z toho škytá.'),
    pet: t('Hana scratches Percy’s ears. His purr rattles the spoons.', 'Hana drbe Percyho za ušima. Jak přede, cinkají lžíce.'),
  };
  let cast = actor(petting ? 'arm1' : last ? 'arm2' : 'sing3', 22, 6, 79)
    + actor('arm5', 76, 7, 79, 'turn')
    + actor(shut || !last && !next ? 'cot0' : revealed ? 'cot5' : 'cot3', 46, 3, 40);
  if (!last) cast += reach(next);
  if (game.talked.includes('badger')) cast += actor('badger0', petting ? 63 : 34, 3, 21);
  if (revealed) cast += actor(petting || solo === 'percy' ? 'percy1' : 'percy0', petting ? 36 : 63, 4, petting ? 30 : 27, solo ? '' : 'arrive');
  called.forEach((id, i) => {
    const active = !revealed && id === last;
    const frame = id === solo || id === 'owl' && shut ? { fox: 1, owl: 2, deer: 4 }[id] : 0;
    cast += actor(id + frame, 39 + i * 11, 46.8, 24, `peek ${i === 2 && id !== 'owl' ? 'turn' : ''} ${active ? 'arrive' : ''}`);
  });
  const name = id => singerName(id, t);
  let who, say, how, play = '', tools = '', announce = '';
  if (inviting) {
    who = last ? t('At the window', 'U okna') : 'John';
    say = arrivals[last] || t('“He’s been listening for your footsteps all afternoon.”', '„Celé odpoledne poslouchá, kdy uslyší tvoje kroky.“');
    how = help ? t('The star marks the next singer.', 'Hvězdička ukazuje, kdo je na řadě.')
      : next ? t('Call the singers in the order you chose in the woods.', 'Zavolej zpěváky ve stejném pořadí jako v lese.')
        : t('Call the singers in any order.', 'Zavolej zpěváky v libovolném pořadí.');
    if (help) {
      play = `<div class="story-stitches" aria-hidden="true">${order.map(id => `<span>${portrait(id)}</span>`).join('')}</div>`;
      announce = t('Singing order. ', 'Pořadí zpěváků. ') + order.map(name).join(', ') + '.';
    }
    if (next) tools += button('help', help ? t('Hide order', 'Skrýt pořadí') : t('Show order', 'Ukázat pořadí'));
    tools += button('assist', t('Call everyone', 'Zavolat všechny'));
    tools += button('free', t('Conduct freely', 'Dirigovat po svém'));
  } else if (!revealed) {
    who = 'John';
    say = t('“You said three. I can hear a fourth.”', '„Říkalas tři. Já slyším ještě čtvrtého.“');
    how = {
      fox: t('The fox pricks up her ears. A purr comes from under the table.', 'Liška nastraží uši. Pod stolem někdo přede.'),
      owl: t('The owl falls silent. The purring goes on.', 'Sova ztichne. Předení je pořád slyšet.'),
      deer: t('The deer lowers her head. Someone under the table is purring.', 'Srna skloní hlavu. Pod stolem někdo přede.'),
    }[last];
    play = button('reveal', t('Look under the table', 'Podívat se pod stůl'));
  } else {
    who = reply === 'laugh' ? 'Aldo' : solo ? t('One more verse', 'Ještě jednu sloku') : 'Hana';
    say = arrivals[reply] || t('“Percy, we agreed you’d wait for the chorus.”', '„Percy, domluvili jsme se, že počkáš na refrén.“');
    how = reply === 'laugh' || reply === 'deer' ? t('Try the deer, then the owl.', 'Zkus srnu a po ní sovu.')
      : reply === 'sleep' || reply === 'owl' ? t('Who’ll wake him up? Try Percy.', 'Kdo ho vzbudí? Zkus Percyho.')
      : reply === 'knock' ? t('What happens if you take another step?', 'Co se stane, když uděláš ještě jeden krok?')
      : reply === 'percy' || reply === 'interrupt' ? t('Now take a step, like you did this morning.', 'Teď udělej krok jako ráno.')
      : t('Call anyone. Try a step right after Percy.', 'Zavolej, koho chceš. Hned po Percym zkus krok.');
    tools = button('pet', t('Pet Percy', 'Pohladit Percyho'));
  }
  if (revealed || inviting) {
    play += (revealed ? [...called, 'percy'] : singers).map((id, i) => {
      const used = inviting && called.includes(id);
      const lit = inviting && help && next === id;
      const label = name(id) + (lit && inviting ? t(', next', ', další') : used ? t(', already here', ', už je tady') : '');
      const key = revealed ? `<kbd aria-hidden="true">${i + 1}</kbd>` : '';
      return button('call', portrait(id) + name(id) + (lit ? ' ✦' : used ? ' ✓' : '') + key, id,
        `class="story-call${lit ? ' lit' : ''}" aria-label="${label}" ${revealed ? `aria-keyshortcuts="${i + 1}"` : ''} ${used ? 'disabled' : ''}`);
    }).join('');
  }
  if (revealed) {
    const boot = '<svg aria-hidden="true" viewBox="0 0 42 42"><g transform="rotate(-22 21 21)" fill="#88432e" stroke="#542f25" stroke-width="1.5"><path d="M14 24C9 10 14 4 20 4Q32 4 27 24Z"/><path d="M15 28H27V34Q21 39 15 34Z"/></g></svg>';
    play += button('step', boot + name('knock') + '<kbd aria-hidden="true">↑</kbd>', 'knock', 'class="story-call" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"');
    const slots = Array.from({ length: 4 }, (_, i) => {
      const id = story.line[i];
      return `<span>${!id ? '' : id === 'knock' ? boot : portrait(id)}</span>`;
    });
    const disabled = story.line.length ? '' : 'disabled';
    play += `<div class="story-line"><div class="story-stitches" aria-hidden="true">${slots.join('')}</div>
      ${button('replay', t('Play it back', 'Přehrát'), '', disabled)}
      ${button('clear', t('Clear', 'Smazat'), '', disabled)}</div>`;
    if (story.line.length) announce = t('Last calls. ', 'Poslední hlasy. ') + story.line.map(name).join(', ') + '.';
  }
  tools += button('end', t('Choose an ending', 'Vybrat závěr'));
  return { cast, who, say, how, announce, play, tools };
}

// Keep the focused control and the animated illustrations intact between turns.
const rendered = new WeakMap();
export function renderStorybook(root, view, language) {
  const { story, game, overlay, graduated } = view;
  const panel = root.querySelector(`[data-overlay="${overlay}"]`);
  const error = panel.querySelector('.story-error');
  const warning = [view.soundError, overlay !== 'supper' && view.storage?.status].filter(Boolean).join(' ');
  if (error.textContent !== warning) error.textContent = warning;
  const previous = rendered.get(panel);
  const captionIndex = overlay === 'supper' && story.solo && story.cues.length > 1 ? cueIndex(story) : -1;
  function caption(scene) {
    panel.querySelector('.story-voice').innerHTML = `<strong>${scene.who}</strong><div>${scene.say}</div><p>${scene.how}</p><span class="visually-hidden">${scene.announce || ''}</span>`;
  }
  const key = [language, story.opening, game.houseStep, graduated, story.help, story.called.length, story.revealed, story.turn].join();
  if (previous?.story === story && previous.key === key) {
    if (previous.captionIndex !== captionIndex) {
      previous.captionIndex = captionIndex;
      caption(supper(view, words(language)));
    }
    return paintCast(previous, view);
  }
  const t = words(language);
  const scene = overlay === 'opening' ? opening(story.opening, t) : overlay === 'kitchen' ? kitchen(view, t) : supper(view, t);
  const focused = root.ownerDocument?.activeElement;
  const active = focused?.dataset;
  const certificate = graduated ? '<span class="story-certificate">John</span>' : '';
  const flowers = overlay === 'opening' ? '' : bouquet(game.meadowFlowers);
  panel.querySelector('.story-cast').innerHTML = certificate + flowers + scene.cast;
  const details = [];
  if (certificate) details.push(t('John’s riding certificate hangs on the wall.', 'Na zdi visí Johnův diplom z motorky.'));
  if (flowers) details.push(game.meadowFlowers === 'blue'
    ? t('Blue flowers from the meadow fill John’s jar.', 'V Johnově sklenici jsou modré květiny z louky.')
    : t('Golden flowers from the meadow fill John’s jar.', 'V Johnově sklenici jsou zlaté květiny z louky.'));
  if (overlay === 'supper' && game.talked.includes('badger')) details.push(t('The badger joins the audience.', 'K posluchačům se přidá jezevec.'));
  if (panel.querySelector('.story-patch')) details.push(t('Aldo’s picture shows the ', 'Na Aldově obrázku je ') + singerName(game.singers[0], t).toLowerCase() + '.');
  panel.querySelector(`#${overlay}-art`).textContent = details.join(' ');
  caption(scene);
  panel.querySelector('.story-play').innerHTML = scene.play;
  panel.querySelector('.story-tools').innerHTML = scene.tools;
  const cast = {
    story, key, captionIndex,
    actors: [...panel.querySelectorAll('[data-actor]')].map(node => ({ node, role: node.dataset.actor, canvas: node.querySelector('canvas') })),
    buttons: panel.querySelectorAll('.story-call'),
    slots: [...panel.querySelectorAll('.story-line .story-stitches span')].slice(0, story.line.length),
  };
  rendered.set(panel, cast);
  paintCast(cast, view);
  if (active?.action?.startsWith('story-') && !focused.isConnected) {
    const same = [...panel.querySelectorAll('button:not([disabled])')].find(b => b.dataset.action === active.action && b.dataset.value === active.value);
    const hint = story.help && !story.revealed && active.action === 'story-call' && panel.querySelector('.story-call.lit');
    (hint || same || panel.querySelector('.story-play button:not([disabled])'))?.focus({ preventScroll: true });
  }
}
