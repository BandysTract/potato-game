import { CURTAIN_SECONDS, judgeRevealed } from './popstar.js';

// Original stage art, painted at a fixed pixel resolution.
export function drawPopstarStage(canvas, view, reducedMotion) {
  const c = canvas.getContext('2d');
  if (!c) return;
  const done = view.status === 'done';
  const curtain = done ? reducedMotion ? CURTAIN_SECONDS : view.curtainTime || 0 : 0;
  const time = reducedMotion ? 0 : (view.clock || 0) + curtain;
  const hana = view.singer === 'hana';
  const bow = done && curtain >= 2;
  const live = ['countdown', 'playing', 'done'].includes(view.status) && !bow;
  const adjustingWig = view.status === 'playing' && view.card === 1 && view.time < .6 && !reducedMotion;
  const pointing = view.status === 'playing' && view.card === 3;
  const r = (x, y, w, h, color) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const polygon = (points, color) => {
    c.fillStyle = color; c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(Math.round(x), y) : c.moveTo(Math.round(x), y)); c.closePath(); c.fill();
  };
  r(0, 0, 320, 180, '#160e30');
  for (let x = 6; x < 320; x += 13) { r(x, 0, 6, 122, x < 45 || x > 275 ? '#623265' : '#24163e'); r(x + 6, 0, 3, 122, '#311b49'); }
  polygon([[44, 20], [59, 20], [146 + Math.sin(time) * 30, 132], [72, 132]], '#70512e');
  polygon([[261, 20], [277, 20], [253, 132], [165 + Math.sin(time + 2) * 25, 132]], '#583656');
  if (hana && done) polygon([[76, 20], [88, 20], [119, 132], [51, 132]], '#927044');
  r(0, 0, 320, 5, '#e9bb66'); r(0, 8, 320, 2, '#884d71');
  for (let x = 12; x < 320; x += 18) r(x, 14, 4, 4, '#ffe7a0');
  r(103, 25, 114, 30, '#110d26'); r(105, 27, 110, 26, '#eebc67'); r(108, 30, 104, 20, '#3e234c');
  c.fillStyle = '#fff1b7'; c.font = 'bold 12px monospace'; c.textAlign = 'center'; c.fillText(hana ? 'HANA PEC' : 'JOHNNY PEC', 160, 44);
  for (const x of [28, 268]) {
    r(x, 90, 24, 42, '#100f21'); r(x + 3, 94, 18, 12, '#302c47'); r(x + 5, 111, 14, 15, '#3c3456'); r(x + 8, 115, 8, 8, '#17172c');
  }
  r(20, 132, 280, 8, '#b07988'); r(12, 140, 296, 5, '#e9bb66');
  for (let x = 20; x < 300; x += 20) r(x, 133, 2, 5, '#f6d78c');
  const bounce = live && !reducedMotion ? Math.round(Math.sin(time * 8) * 2) : 0;
  c.save(); c.translate(156, 80 + bounce);
  r(-9, 31, 7, 21, '#ddd3f6'); r(3, 31, 7, 21, '#ddd3f6'); r(-11, 50, 10, 4, '#f5cc74'); r(3, 50, 12, 4, '#f5cc74');
  r(-12, 9, 25, 24, '#b16ac4'); r(-10, 12, 21, 3, '#eed09b'); r(-3, 15, 7, 12, '#fff1be'); r(-12, 30, 25, 3, '#e2b052');
  if (hana) { r(-14, 28, 29, 10, '#b16ac4'); r(-14, 36, 29, 2, '#e2b052'); }
  if (adjustingWig) { r(-18, -11, 6, 28, '#db9b7e'); r(-18, -13, 12, 6, '#e6b59b'); }
  else if (pointing) { r(-22, 16, 10, 6, '#db9b7e'); r(-28, 21, 10, 6, '#db9b7e'); r(-34, 26, 10, 6, '#db9b7e'); r(-37, 29, 7, 7, '#e6b59b'); }
  else r(-18, 14, 6, 18, '#db9b7e');
  r(13, live ? 6 : 15, 6, 18, '#db9b7e'); r(15, live ? 2 : 13, 8, 6, '#e6b59b');
  r(17, live ? -2 : 10, 4, 7, '#716b8f'); r(15, live ? -6 : 6, 8, 5, '#e6dbea');
  c.save(); if (bow) c.translate(4, 6);
  r(-8, -11, 18, 21, '#e6b59b'); r(-9, -13, 20, 6, '#b79363'); r(-9, -8, 4, hana ? 21 : 6, '#b79363');
  if (hana) r(9, -8, 5, 23, '#d8b264');
  r(-5, -2, 2, 2, '#302439'); r(5, -2, 2, 2, '#302439');
  if (!hana) r(-6, 5, 14, 5, '#936c51');
  r(-1, 4, 5, live ? 4 : 2, '#6b3246');
  const wig = done || view.card >= 1;
  if (wig) {
    c.save(); if (adjustingWig) c.translate(0, -Math.round((1 - view.time / .6) * 8));
    r(-12, -16, 26, 7, '#f9da69'); r(-13, -11, 6, 23, '#e8b946'); r(9, -11, 7, 27, '#ffe58a'); r(-5, -12, 7, 5, '#ffe58a');
    c.restore();
  }
  c.restore();
  c.restore();
  if (!wig) { r(219, 100, 3, 32, '#b4a4cb'); r(210, 130, 22, 2, '#b4a4cb'); r(209, 76, 22, 7, '#f9da69'); r(207, 82, 6, 28, '#e8b946'); r(227, 82, 6, 30, '#ffe58a'); r(214, 83, 12, 12, '#f9da69'); }
  if (hana) {
    // The guest stays in shadow until the curtain call.
    const revealed = judgeRevealed(view, reducedMotion);
    r(68, 98, 32, 28, revealed ? '#ded2b5' : '#211934');
    r(72, 77, 24, 27, revealed ? '#cda66c' : '#211934');
    if (revealed) { r(76, 82, 16, 19, '#e8b59c'); r(71, 78, 26, 7, '#d9b77f'); r(72, 84, 5, 23, '#d9b77f'); r(91, 84, 6, 23, '#d9b77f'); r(79, 89, 2, 2, '#302439'); r(87, 89, 2, 2, '#302439'); r(81, 96, 7, 2, '#9a4f65'); }
    r(54, 111, 60, 21, '#3d2b50'); r(56, 113, 56, 17, '#b79861');
    c.save(); c.fillStyle = '#251532'; c.font = revealed ? 'bold 7px monospace' : 'bold 12px monospace'; c.fillText(revealed ? 'MILEY CYRUS' : '?', 84, 124); c.restore();
    r(66, 150, 19, 30, '#41616b'); r(67, 137, 16, 15, '#e5b895'); r(65, 134, 20, 7, '#98744e'); r(67, 147, 16, 7, '#936c51'); r(64, 154, 24, 8, '#7894a2');
  } else {
    r(66, 150, 19, 30, '#7f4474'); r(67, 137, 16, 15, '#e5b895'); r(65, 134, 20, 7, '#dbb96b'); r(80, 140, 5, 21, '#e7c57b'); r(64, 151, 24, 11, '#9fbbd3');
  }
  const cheering = !reducedMotion && view.cheer > 0;
  const hop = reducedMotion || bow ? 0 : Math.round(Math.sin(time * (cheering ? 18 : 6)) * (cheering ? 4 : 1));
  c.save(); c.translate(0, hop);
  for (const [x, color] of [[108, '#d17c4b'], [143, '#918099'], [196, '#ab8b6b'], [244, '#8e97a7']]) { r(x, 157, 21, 23, color); r(x - 2, 152, 25, 19, color); r(x, 148, 6, 8, color); r(x + 15, 148, 6, 8, color); r(x + 5, 158, 3, 3, '#211b35'); r(x + 15, 158, 3, 3, '#211b35'); }
  r(111, 164, 16, 5, '#f3d5ad'); r(147, 155, 6, 9, '#ead3af'); r(157, 155, 6, 9, '#ead3af'); r(206, 143, 2, 12, '#d2b68c'); r(199, 145, 15, 2, '#d2b68c'); r(247, 154, 5, 16, '#29283b'); r(259, 154, 5, 16, '#29283b');
  if (cheering) for (const x of [108, 143, 196, 244]) { r(x + 7, 137, 7, 3, '#f9da69'); r(x + 9, 135, 3, 7, '#f9da69'); }
  c.restore();
  if (done && !reducedMotion && curtain < CURTAIN_SECONDS) for (let i = 0; i < 28; i++) { const x = (i * 47) % 316; const y = (i * 23) % 100 + curtain * 55; r(x, y, 3, 3, ['#f9da69', '#d09cde', '#9fcfc2'][i % 3]); }
}
