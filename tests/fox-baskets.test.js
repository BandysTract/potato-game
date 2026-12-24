import test from 'node:test';
import assert from 'node:assert/strict';
import { dealBasket, chooseBasket, compareBaskets } from '../src/fox-baskets.js';

test('the fox always opens a different, empty basket and swapping wins in two of three cases', () => {
  for (const first of [1, 2, 3]) {
    let wins = 0;
    for (const potato of [1, 2, 3]) {
      const deal = { ...dealBasket(), potato };
      chooseBasket(deal, first);
      assert.notEqual(deal.empty, first);
      assert.notEqual(deal.empty, potato);
      chooseBasket(deal, deal.empty);
      assert.equal(deal.final, null);
      const swap = 6 - first - deal.empty;
      chooseBasket(deal, swap);
      assert.equal(deal.final, swap);
      chooseBasket(deal, first);
      assert.equal(deal.final, swap);
      if (deal.final === potato) wins++;
    }
    assert.equal(wins, 2);
    const table = compareBaskets(first, en => en);
    const rows = [...table.matchAll(/<th>Basket (\d)<\/th><td>(.*?)<\/td><td>(.*?)<\/td>/g)];
    assert.equal(rows.length, 3);
    for (const [, hiding, keep, swap] of rows) {
      assert.equal(keep.includes('Win'), Number(hiding) === first);
      assert.equal(swap.includes('Win'), Number(hiding) !== first);
    }
  }
});
