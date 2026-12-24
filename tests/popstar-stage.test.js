import test from 'node:test';
import assert from 'node:assert/strict';
import { drawPopstarStage } from '../src/popstar-stage.js';

function stage(view, reducedMotion) {
  const text = [], c = { fillRect() {}, beginPath() {}, lineTo() {}, moveTo() {}, closePath() {}, fill() {}, save() {}, restore() {}, translate() {}, fillText(value) { text.push(value); } };
  drawPopstarStage({ getContext: () => c }, view, reducedMotion);
  return text;
}

test('the mystery judge’s stage name appears only at Hana’s curtain call', () => {
  // Rejects revealing on the fourth lyric card instead of after the performance.
  for (const reduced of [false, true]) {
    for (const status of ['intro', 'waiting', 'countdown', 'playing', 'paused', 'error']) for (const card of status === 'intro' ? [undefined] : [0, 1, 2, 3]) {
      const text = stage({ singer: 'hana', status, card, clock: 15 }, reduced);
      assert.ok(text.includes('HANA PEC')); assert.ok(text.includes('?')); assert.ok(!text.includes('MILEY CYRUS'));
    }
    assert.ok(stage({ singer: 'hana', status: 'done', card: 3, clock: 35, curtainTime: 3 }, reduced).includes('MILEY CYRUS'));
    for (const status of ['intro', 'playing', 'done']) {
      const text = stage({ singer: 'john', status, card: status === 'intro' ? undefined : 3 }, reduced);
      assert.ok(text.includes('JOHNNY PEC')); assert.ok(!text.includes('MILEY CYRUS'));
    }
  }
});

test('the final lyric points down toward the partner’s audience seat for both singers', () => {
  // Rejects a horizontal gesture toward the onstage mystery judge.
  for (const singer of ['john', 'hana']) {
    let position = { x: 0, y: 0 }; const stack = [], rects = [];
    const c = {
      fillRect(x, y, width, height) { rects.push({ x: x + position.x, y: y + position.y, width, height, color: this.fillStyle }); },
      save() { stack.push({ ...position }); }, restore() { position = stack.pop(); },
      translate(x, y) { position.x += x; position.y += y; },
      beginPath() {}, lineTo() {}, moveTo() {}, closePath() {}, fill() {}, fillText() {},
    };
    drawPopstarStage({ getContext: () => c }, { singer, status: 'playing', card: 3, time: 0, clock: 0 }, false);
    const shirt = rects.find(r => r.color === '#b16ac4' && r.width === 25 && r.height === 24);
    const hand = rects.find(r => r.color === '#e6b59b' && r.width === 7 && r.height === 7);
    const partner = rects.find(r => r.color === '#e5b895' && r.width === 16 && r.height === 15);
    assert.ok(shirt && hand && partner);
    const shoulder = { x: shirt.x, y: shirt.y + 7 }, palm = { x: hand.x + hand.width / 2, y: hand.y + hand.height / 2 };
    assert.ok(palm.y > shoulder.y, 'The hand must point below the shoulder, toward the audience.');
    const atPartner = shoulder.x + (palm.x - shoulder.x) * ((partner.y + partner.height / 2 - shoulder.y) / (palm.y - shoulder.y));
    assert.ok(atPartner >= partner.x && atPartner <= partner.x + partner.width, `Gesture points at ${atPartner}, outside partner seat.`);
  }
});
