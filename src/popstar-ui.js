import { LYRIC_CARDS, HANA_LYRIC_CARDS, judgeRevealed } from './popstar.js';
import { drawPopstarStage } from './popstar-stage.js';

const copy = {
  menuTitle: ['Secret concert', 'Tajný koncert'],
  singer: ['Who’s singing?', 'Kdo bude zpívat?'],
  title: ['John’s secret show', 'Johnova tajná show'], eyebrow: ['Pec world tour · One night only', 'Světové turné z Pece · Jediný večer'],
  titleHana: ['Hana’s secret show', 'Hanina tajná show'],
  billing: ['Hana + her forest friends', 'Hana a její lesní přátelé'],
  billingHana: ['John + the forest friends', 'John a lesní přátelé'],
  reveal: ['Hana got it right. John got a record deal.', 'Hana odpověděla správně. John získal nahrávací smlouvu.'],
  revealTitle: ['John’s taking the stage.', 'John přichází na pódium.'],
  revealHana: ['Hana got it right. Now she gets the spotlight.', 'Hana odpověděla správně. Teď patří pódium jí.'],
  revealHanaTitle: ['Hana’s taking the stage.', 'Hana přichází na pódium.'],
  backTitle: ['Back to the title', 'Zpět na úvod'],
  joke: ['Hannah Montana had Malibu. John has six potatoes.', 'Hannah Montana měla Malibu. John má šest brambor.'],
  jokeHana: ['Hannah Montana had Malibu. Hana has Pec.', 'Hannah Montana měla Malibu. Hana má Pec.'],
  intro: ['John sings, Hana watches. Make up the tune for four English lines, and give each one your best pop-star pose.', 'John zpívá anglicky, Hana se dívá. Melodii si vymysli. Čtyři verše mají český překlad a ke každému patří pořádná póza.'],
  introHana: ['Hana sings, John watches. Make up the tune for four English lines, and give each one your best pop-star pose.', 'Hana zpívá anglicky, John se dívá. Melodii si vymysli. Čtyři verše mají český překlad a ke každému patří pořádná póza.'],
  judgeMystery: ['A mystery guest is judging tonight.', 'V porotě dnes sedí tajemný host.'],
  judgeLine: ['Miley Cyrus: “Hana, I’m borrowing the wig for my next tour.”', 'Miley Cyrus: „Hano, tvoji paruku si půjčím na příští turné.“'],
  privacy: ['The game measures your volume on your device. Nothing is recorded or sent.', 'Hra měří hlasitost přímo v zařízení. Nic nenahrává ani neodesílá.'],
  mic: ['Sing with microphone', 'Zpívat s mikrofonem'], manual: ['Play without microphone', 'Hrát bez mikrofonu'], back: ['Back to the fox', 'Zpět k lišce'], reopen: ['Back to the concert', 'Zpět na koncert'],
  waiting: ['Waiting for microphone and concert sound. Allow access in the browser prompt, or play without a microphone.', 'Čeká se na mikrofon a zvuk koncertu. Povol přístup ve výzvě prohlížeče, nebo hraj bez mikrofonu.'],
  waitingManual: ['Starting concert sound.', 'Spouští se zvuk koncertu.'],
  quiet: ['Read the line silently. Start singing when the countdown ends.', 'Přečtěte si verš potichu. Zpívat začněte, až odpočítávání skončí.'],
  retry: ['Measuring the room again. Stay quiet until the countdown ends.', 'Znovu měříme hluk v místnosti. Zůstaňte potichu, dokud odpočítávání neskončí.'],
  retryLast: ['One final count-in. Stay quiet until the countdown ends.', 'Poslední odpočítávání. Zůstaňte potichu, dokud odpočítávání neskončí.'],
  count: ['On stage in {n}', 'Na pódium za {n}'],
  countManual: ['John, get ready to sing. Hana, get ready to applaud.', 'Johne, připrav se zpívat. Hano, připrav se tleskat.'],
  countManualHana: ['Hana, get ready to sing. John, get ready to applaud.', 'Hano, připrav se zpívat. Johne, připrav se tleskat.'],
  manualNote: ['Microphone off. Hana controls applause. Hold the button or Space while John sings.', 'Mikrofon je vypnutý. Hana ovládá potlesk. Drž tlačítko nebo mezerník, zatímco John zpívá.'],
  manualNoteHana: ['Microphone off. John controls applause. Hold the button or Space while Hana sings.', 'Mikrofon je vypnutý. John ovládá potlesk. Drž tlačítko nebo mezerník, zatímco Hana zpívá.'],
  micNote: ['Volume-based applause. Sing for 2 seconds per line to earn a star. Other sounds can count.', 'Potlesk podle hlasitosti. Za 2 sekundy zpěvu v každém verši získáš hvězdu. Započítat se mohou i jiné zvuky.'],
  preview: ['Your next line', 'Tvůj příští verš'], switch: ['Switch singer', 'Vystřídat zpěváka'],
  earned: ['Star {n} earned', 'Hvězda {n} získána'], space: ['Space', 'Mezerník'],
  hold: ['Hold to applaud', 'Drž pro potlesk'], line: ['Lyric {n} of 4', 'Verš {n} ze 4'], volume: ['Volume', 'Hlasitost'], applause: ['Applause for the line', 'Potlesk za verš'],
  volumeHint: ['Volume · sing past the mark', 'Hlasitost · zpívej nad značkou'], above: ['Above the mark', 'Nad značkou'], below: ['Below the mark', 'Pod značkou'],
  done: ['The forest wants an encore.', 'Les chce přídavek.'], score: ['{n} of 4 applause stars', '{n} ze 4 hvězd za potlesk'],
  hana: ['Hana: “I married the whole world tour.”', 'Hana: „Vzala jsem si celé světové turné.“'], again: ['Sing again', 'Zpívat znovu'],
  paused: ['The concert paused. The microphone is off.', 'Koncert je pozastavený. Mikrofon je vypnutý.'],
  start: ['Choose “{action}” when you’re ready.', 'Zvol „{action}“, až budeš chtít začít.'],
  resume: ['Choose “{action}” to start the line again. Your applause stars stay.', 'Zvol „{action}“ a začni verš znovu. Hvězdy za potlesk ti zůstanou.'],
  interrupted: ['Concert sound stopped, so the concert paused. The microphone is off.', 'Zvuk koncertu se zastavil, takže je koncert pozastavený. Mikrofon je vypnutý.'],
  allowed: ['Microphone allowed. Start when you’re ready. The microphone is off until you start again.', 'Mikrofon byl povolen. Začni, až budeš chtít. Do té doby je mikrofon vypnutý.'],
  lost: ['The microphone stopped sending sound. The concert paused. Try again, or play without a microphone.', 'Mikrofon přestal posílat zvuk. Koncert je pozastavený. Zkus to znovu, nebo hraj bez mikrofonu.'],
  blocked: ['The microphone is blocked, so the game can’t hear you. Allow microphone access in the browser’s site settings and your computer’s privacy settings, or play without a microphone.', 'Mikrofon je zablokovaný, takže tě hra neslyší. Povol mikrofon v nastavení webu v prohlížeči a v nastavení soukromí počítače, nebo hraj bez mikrofonu.'],
  missing: ['No microphone was found, so the game can’t hear you. Connect a microphone and try again, or play without a microphone.', 'Mikrofon nebyl nalezen, takže tě hra neslyší. Připoj mikrofon a zkus to znovu, nebo hraj bez mikrofonu.'],
  unsupported: ['The browser doesn’t support microphone capture, so the game can’t hear you. Try another browser, or play without a microphone.', 'Prohlížeč nepodporuje přístup k mikrofonu, takže tě hra neslyší. Zkus jiný prohlížeč, nebo hraj bez mikrofonu.'],
  device: ['The microphone couldn’t start, so the game can’t hear you. Check whether another app is using it, then try again, or play without a microphone.', 'Mikrofon se nespustil, takže tě hra neslyší. Zkontroluj, jestli ho nepoužívá jiná aplikace, a zkus to znovu, nebo hraj bez mikrofonu.'],
  audio: ['Concert sound couldn’t start, so microphone play is unavailable. Try again, or play without a microphone.', 'Zvuk koncertu se nespustil, takže hra s mikrofonem není dostupná. Zkus to znovu, nebo hraj bez mikrofonu.'],
  silent: ['Concert sound is unavailable. Keep singing and use the applause button.', 'Zvuk koncertu není dostupný. Zpívej dál a použij tlačítko potlesku.'],
  soundOn: ['Sound on', 'Zvuk zapnutý'], soundOff: ['Sound off', 'Zvuk vypnutý'],
};
export function popstarText(language, key, values = {}) {
  return copy[key][language === 'cs' ? 1 : 0].replace(/\{(\w+)\}/g, (_, name) => values[name]);
}

export function popstarMarkup(language, languageButton) {
  const p = key => popstarText(language, key);
  return `<section class="overlay popstar-overlay" data-overlay="popstar" role="dialog" aria-modal="true" aria-labelledby="popstar-title" hidden>
    <div class="popstar-panel">
      <header class="popstar-header"><div><p class="popstar-eyebrow">${p('eyebrow')}</p><h2 id="popstar-title" tabindex="-1" data-initial-focus>${p('title')}</h2></div>${languageButton}</header>
      <div class="popstar-art"><canvas data-popstar-stage width="320" height="180" aria-hidden="true"></canvas><p class="popstar-billing"><span data-popstar-artist>JOHNNY PEC</span> <span class="popstar-star">★</span> <span data-popstar-billing>${p('billing')}</span></p></div>
      <div class="popstar-body">
        <div data-popstar-intro><h3 data-popstar-reveal>${p('reveal')}</h3><p data-popstar-joke>${p('joke')}</p><p data-popstar-intro-copy>${p('intro')}</p><p class="popstar-small">${p('privacy')}</p></div>
        <div class="popstar-singers" data-popstar-singers role="group" aria-label="${p('singer')}"><span>${p('singer')}</span><button class="popstar-button popstar-secondary" data-action="popstarJohn" data-own-gesture type="button" aria-pressed="true">John</button><button class="popstar-button popstar-secondary" data-action="popstarHana" data-own-gesture type="button" aria-pressed="false">Hana</button></div>
        <p class="popstar-small" data-popstar-judge hidden></p>
        <div data-popstar-message role="status" aria-live="polite" aria-atomic="true" hidden></div>
        <div data-popstar-count hidden><strong data-popstar-count-number></strong><p data-popstar-count-copy role="status" aria-live="polite" aria-atomic="true"></p><div class="popstar-preview" data-popstar-preview><span class="popstar-small">${p('preview')}</span><h3 data-popstar-preview-lyric lang="en"></h3><p data-popstar-preview-translation lang="cs" hidden></p></div></div>
        <div data-popstar-performance hidden><div class="popstar-line-top"><span data-popstar-line></span><span data-popstar-stars aria-hidden="true"></span></div>
          <div class="popstar-lyric-card" aria-live="polite" aria-atomic="true"><h3 data-popstar-lyric lang="en"></h3><p data-popstar-translation lang="cs" hidden></p><p data-popstar-cue></p></div>
          <div class="popstar-track" role="progressbar" data-popstar-progress aria-label="${popstarText(language, 'line', { n: 1 })}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div>
          <p class="popstar-small" data-popstar-mode></p><div class="popstar-meter-label"><span data-popstar-meter-label></span><span data-popstar-earned aria-live="off" aria-atomic="true"></span></div>
          <div class="popstar-meter-wrap"><meter data-popstar-meter min="0" max="1" value="0" aria-label="${p('volume')}"></meter><span data-popstar-threshold class="popstar-threshold" aria-hidden="true" hidden></span></div>
          <button class="popstar-button popstar-applause" data-popstar-applause type="button" aria-pressed="false" hidden>${p('hold')} <kbd>${p('space')}</kbd></button>
        </div>
        <div data-popstar-done hidden><h3 data-popstar-done-title tabindex="-1" aria-describedby="popstar-score">${p('done')}</h3><p id="popstar-score" class="popstar-score" data-popstar-score></p><p class="popstar-curtain-line" data-popstar-curtain-line aria-live="polite" aria-atomic="true"></p></div>
        <div class="popstar-start-actions"><button class="popstar-button" data-action="popstarMic" data-own-gesture type="button">${p('mic')}</button><button class="popstar-button popstar-secondary" data-action="popstarManual" data-own-gesture type="button">${p('manual')}</button><button class="popstar-button" data-action="popstarAgain" data-own-gesture type="button" hidden>${p('again')}</button><button class="popstar-button popstar-secondary" data-action="popstarSwitch" type="button" hidden>${p('switch')}</button></div>
      </div>
      <footer class="popstar-footer"><button class="popstar-button popstar-secondary" data-action="popstarSound" data-own-gesture type="button" aria-pressed="true">${p('soundOn')}</button><button class="popstar-button popstar-secondary" data-action="popstarBack" type="button">${p('back')}</button></footer>
    </div>
  </section>`;
}

export function updatePopstar(root, view, language, reducedMotion) {
  if (!view) return;
  const panel = root.querySelector('[data-overlay="popstar"]');
  const find = selector => panel.querySelector(selector);
  const text = (selector, value) => { const node = find(selector); if (node.textContent !== value) node.textContent = value; };
  const p = (key, values) => popstarText(language, key, values);
  const hana = view.singer === 'hana', roleText = key => p(hana ? `${key}Hana` : key);
  text('#popstar-title', roleText('title'));
  text('[data-popstar-artist]', hana ? 'HANA PEC' : 'JOHNNY PEC');
  text('[data-popstar-billing]', roleText('billing'));
  text('[data-popstar-joke]', roleText('joke'));
  text('[data-popstar-intro-copy]', roleText('intro'));
  text('[data-popstar-reveal]', p(hana ? view.fromTitle || view.switched ? 'revealHanaTitle' : 'revealHana' : view.fromTitle || view.switched ? 'revealTitle' : 'reveal'));
  text('[data-action="popstarBack"]', p(view.fromTitle ? 'backTitle' : 'back'));
  const active = view.status === 'playing', countdown = view.status === 'countdown', done = view.status === 'done';
  find('[data-popstar-singers]').hidden = view.status !== 'intro';
  find('[data-action="popstarJohn"]').setAttribute('aria-pressed', String(!hana));
  find('[data-action="popstarHana"]').setAttribute('aria-pressed', String(hana));
  text('[data-popstar-judge]', hana && !done ? p('judgeMystery') : '');
  find('[data-popstar-judge]').hidden = !hana || done;
  text('[data-popstar-done-title]', p('done'));
  text('[data-popstar-curtain-line]', done && (!hana || judgeRevealed(view, reducedMotion)) ? p(hana ? 'judgeLine' : 'hana') : '');
  const previous = panel.dataset.status;
  panel.dataset.status = view.status;
  panel.dataset.mode = view.mode || '';
  panel.dataset.cheering = String(!reducedMotion && view.cheer > 0);
  for (const control of panel.querySelectorAll('[data-action], [data-popstar-applause]')) control.dataset.popstarToken = view.token;
  find('[data-popstar-intro]').hidden = view.status !== 'intro';
  find('[data-popstar-count]').hidden = !countdown;
  find('[data-popstar-performance]').hidden = !active;
  find('[data-popstar-done]').hidden = !done;
  find('[data-action="popstarMic"]').hidden = active || countdown || done || view.status === 'waiting';
  find('[data-action="popstarManual"]').hidden = active || countdown || done;
  find('[data-action="popstarAgain"]').hidden = !done;
  find('[data-action="popstarSwitch"]').hidden = !done;
  const recovering = ['paused', 'error'].includes(view.status);
  const keepsApplause = recovering && view.stars && (view.card > 0 || view.applause.some(time => time > 0));
  const sameMode = view.mode === 'manual' ? 'popstarManual' : 'popstarMic';
  for (const action of ['popstarMic', 'popstarManual']) find(`[data-action="${action}"]`).classList.toggle('popstar-secondary', action !== (recovering ? sameMode : 'popstarMic'));
  let message = ['waiting', 'paused', 'error'].includes(view.status) ? p(view.status === 'waiting' ? view.mode === 'mic' ? 'waiting' : 'waitingManual' : view.reason || 'paused') : view.reason === 'silent' ? p('silent') : '';
  if (keepsApplause) message += ` ${p('resume', { action: p(view.mode === 'manual' ? 'manual' : 'mic') })}`;
  else if (view.status === 'paused' && view.reason !== 'allowed') message += ` ${p('start', { action: p(view.mode === 'manual' ? 'manual' : 'mic') })}`;
  text('[data-popstar-message]', message); find('[data-popstar-message]').hidden = !message;
  if (countdown) {
    const next = (hana ? HANA_LYRIC_CARDS : LYRIC_CARDS)[view.card];
    text('[data-popstar-preview-lyric]', next.lyric);
    text('[data-popstar-preview-translation]', next.cs);
    find('[data-popstar-preview-translation]').hidden = language !== 'cs';
    text('[data-popstar-count-number]', p('count', { n: Math.max(1, 3 - Math.floor(view.time)) }));
    text('[data-popstar-count-copy]', view.mode === 'manual' ? roleText('countManual') : p(view.retries === 2 ? 'retryLast' : view.retries ? 'retry' : 'quiet'));
  }
  if (active) {
    const card = (hana ? HANA_LYRIC_CARDS : LYRIC_CARDS)[view.card];
    text('[data-popstar-line]', p('line', { n: view.card + 1 }));
    text('[data-popstar-stars]', view.stars.map(star => star ? '★' : '☆').join(' '));
    text('[data-popstar-lyric]', card.lyric);
    text('[data-popstar-translation]', card.cs); find('[data-popstar-translation]').hidden = language !== 'cs';
    text('[data-popstar-cue]', card.cue[language === 'cs' ? 1 : 0]);
    text('[data-popstar-mode]', view.mode === 'manual' ? roleText('manualNote') : p('micNote'));
    const progress = find('[data-popstar-progress]');
    progress.setAttribute('aria-label', p('line', { n: view.card + 1 }));
    progress.setAttribute('aria-valuenow', String(Math.round(view.time / 8 * 100)));
    progress.querySelector('span').style.width = `${view.time / 8 * 100}%`;
    text('[data-popstar-meter-label]', p(view.mode === 'manual' ? 'applause' : 'volumeHint'));
    find('[data-popstar-earned]').setAttribute('aria-live', view.mode === 'manual' ? 'polite' : 'off');
    text('[data-popstar-earned]', view.stars[view.card] ? p('earned', { n: view.card + 1 }) : '');
    const meter = find('[data-popstar-meter]');
    meter.value = view.mode === 'manual' ? Math.min(1, view.applause[view.card] / 2) : Math.min(1, view.volume / (view.threshold * 2));
    meter.setAttribute('aria-label', p(view.mode === 'manual' ? 'applause' : 'volume'));
    meter.setAttribute('aria-valuetext', view.mode === 'mic' ? p(view.volume > view.threshold ? 'above' : 'below') : `${Math.round(meter.value * 100)}%`);
    find('[data-popstar-threshold]').hidden = view.mode !== 'mic';
    find('[data-popstar-applause]').hidden = view.mode !== 'manual';
    find('[data-popstar-applause]').setAttribute('aria-pressed', String(view.held));
  }
  if (done) text('[data-popstar-score]', p('score', { n: view.stars.filter(Boolean).length }));
  text('[data-action="popstarSound"]', p(view.sound ? 'soundOn' : 'soundOff'));
  find('[data-action="popstarSound"]').setAttribute('aria-pressed', String(view.sound));
  if (previous !== view.status) {
    if (done) find('[data-popstar-done-title]').focus({ preventScroll: true });
    else if (view.status === 'intro' && previous === 'done' && view.switched) find(`[data-action="${hana ? 'popstarHana' : 'popstarJohn'}"]`).focus({ preventScroll: true });
    else if (active && view.mode === 'manual') find('[data-popstar-applause]').focus({ preventScroll: true });
    else if (['paused', 'error'].includes(view.status)) find(`[data-action="${sameMode}"]`).focus({ preventScroll: true });
    else if (['waiting', 'countdown', 'playing'].includes(view.status)) find('#popstar-title').focus({ preventScroll: true });
  }
  drawPopstarStage(find('[data-popstar-stage]'), view, reducedMotion);
}
