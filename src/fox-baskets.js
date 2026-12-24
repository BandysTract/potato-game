const baskets = [1, 2, 3];
const pick = choices => choices[Math.floor(Math.random() * choices.length)];

export function dealBasket() {
  return { potato: pick(baskets), first: null, empty: null, final: null };
}

export function chooseBasket(deal, basket) {
  if (!baskets.includes(basket) || deal.final || deal.empty === basket) return;
  if (!deal.first) {
    deal.first = basket;
    deal.empty = pick(baskets.filter(n => n !== basket && n !== deal.potato));
  } else deal.final = basket;
}

function drawing(open, potato) {
  return `<svg viewBox="0 0 110 76" aria-hidden="true" fill="#ce8540" stroke="#69391f" stroke-width="2.5">
    <path d="M27 39C28 0 82 0 83 39h-5C76 8 34 8 32 39Z" fill="#e4a95c"/>
    <path d="M10 32L22 64Q55 74 88 64L100 32Z"/>
    <path d="M15 43Q55 55 95 43M19 54Q55 66 91 54M27 38L34 67M45 42L47 69M65 42L63 69M84 38L76 67" stroke="#965229" fill="none"/>
    <ellipse cx="55" cy="33" rx="46" ry="11" fill="#62351f" stroke="#e9b568" stroke-width="4"/>
    ${potato ? '<path d="M32 36C25 22 47 20 57 13Q84 7 78 35Q68 46 32 36Z" fill="#ffc15a"/><path d="M42 31l4-1M59 20l5-2M67 30l-3 2"/>' : ''}
    ${open ? '' : '<path d="M7 32Q28 14 55 20Q85 13 103 32L95 45Q83 41 74 48Q57 40 46 49Q32 41 18 47Z" fill="#b9432b"/><path d="M18 29L90 39M25 25L91 32M39 22L37 42M56 23L54 43M73 22L71 43" stroke="#ffdfaa" fill="none"/>'}
  </svg>`;
}

export function basketRound(deal, local) {
  const { first, empty, final, potato } = deal;
  const line = final
    ? (final === potato ? local('You found it.', 'Našla jsi ji.') : local('A bare basket.', 'Prázdný košík.'))
      + ' ' + local('Which choice wins more often?', 'Která volba vyhraje častěji?')
    : first ? local(`I opened basket ${empty}. It’s empty. Keep yours or swap?`, `Košík číslo ${empty} je prázdný. Necháš si svůj, nebo ho vyměníš?`)
      : local('I hid one potato. Pick a basket.', 'Schovala jsem bramboru. Vyber si košík.');
  return `<p tabindex="-1" role="status">${line}</p>
    <div class="fox-baskets">${baskets.map(n => {
      const open = n === empty || final;
      const label = final ? n === potato ? local('Potato', 'Brambora') : local('Empty', 'Prázdný')
        : n === empty ? local('Empty', 'Prázdný') : !first ? local('Pick', 'Vybrat')
          : n === first ? local('Keep', 'Nechat') : local('Swap', 'Vyměnit');
      return `<button type="button" data-pick="${n}" ${open ? 'disabled' : ''} class="${n === (final || first) ? 'my-basket' : ''}">
        ${drawing(open, final && n === potato)}<span>${n} · ${label}</span></button>`;
    }).join('')}</div>
    ${final ? `<button type="button" class="text-button" data-pick="again">${local('Another round', 'Ještě jedno kolo')}</button>` : ''}`;
}

export function compareBaskets(first, local) {
  return `<table class="basket-odds">
    <caption>${local(`If you pick basket ${first} first`, `Když si nejdřív vybereš košík číslo ${first}`)}</caption>
    <thead><tr><th>${local('Hiding place', 'Úkryt')}</th><th>${local('Keep', 'Nechat')}</th><th>${local('Swap', 'Vyměnit')}</th></tr></thead>
    <tbody>${baskets.map(n => `<tr><th>${local('Basket', 'Košík')} ${n}</th>${[n === first, n !== first].map(win =>
      `<td>${win ? `<b>${local('Win', 'Výhra')}</b>` : local('Empty', 'Prázdný')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
