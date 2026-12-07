// 29장 "솔레노이드" 시뮬레이션(공용 틀 core/simshell.js). 지름 D = 4 cm인 솔레노이드를 축을 지나는 면으로 자른 단면을 1 cm 모눈 판 위에서 본다.
// 위 줄 도선은 종이 면에서 나오는 전류(⊙), 아래 줄은 들어가는 전류(⊗)이고(i > 0) 단위 길이당 n번 감았다. 도선은 길이 방향으로 1/n 간격이다.
// 자기장선은 두 줄을 단위 길이당 전류 in인 전류 판으로 본 2차원 모형의 A 등고선이고 A 간격이 일정해서 선 간격이 1/B에 비례한다(magfield.js solenoidA).
// 길면 안쪽 선이 고르고 밖에는 거의 없다. 짧으면 끝 근처 선이 성기고 밖으로 퍼진다. 안쪽 굵은 B 화살표는 이상적인 B = μ0 i n (29.4.3)에 비례한다(6.28 mT가 6 cm).
// 직사각형 앙페르 고리 abcda는 아래 변 ab가 솔레노이드 안, 위 변 cd가 밖에 있다. 고리 안을 끌면 옮겨지고 꼭짓점 c를 끌면 길이 h와 높이가 바뀐다.
// 고리 변은 도선 간격 1/n의 격자에 맞춰서 둘러싼 감은 수가 nh와 같다. 고리는 솔레노이드 길이 안에 머문다. 읽기 칸은 B와 nh다.
import { solenoidA, solenoidB } from './magfield.js';
import { sig } from './fieldlines.js';
import { tex } from '../../core/simkit.js';
import { stage, bigArrow } from '../../core/simshell.js';
import { paints, board, wireDot, sym, note, draggable, fieldLines, chevron, grip, BF, INK } from './scenery.js';

const D = 4, DA = 3.5e-6, BTOP = 2 * Math.PI * 1e-3, YB_MIN = -0.5, YT_MAX = 4.6;   // cm, T·m, T
const $ = id => document.getElementById(id);
const I = () => Number($('i').value), N = () => Number($('n').value), LEN = () => Number($('len').value);
let lp = { x: -3, h: 2, yb: 0.6, yt: 3.4 };   // 고리: 왼쪽 x, 길이 h, 아래 변 높이, 위 변 높이 (cm)
let S = null;

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.7, h / 320)), rb = readBox();
  const s = Math.min((w - 40) / 27, (h - rb.b - 20) / (YT_MAX + 0.4 + 3.2)), cx = w / 2, cy = Math.max(h / 2, rb.b + 10 + (YT_MAX + 0.4) * s);
  const X = x => cx + x * s, Y = y => cy - y * s;
  paints(el);
  board(el, w, h, X, Y, -cx / s, (w - cx) / s, (cy - h) / s, cy / s);
  S = { k, el, set: k.set, K, w, h, s, X, Y, cx, cy, toCm: p => ({ x: (p.x - cx) / s, y: (cy - p.y) / s }), x0: -cx / s, x1: (w - cx) / s, y0: (cy - h) / s, y1: cy / s };
  S.lines = el('g'); S.coil = el('g'); S.loopG = el('g');
  S.Barrow = bigArrow(k, BF, { bw: 8 * K, hl: 18 * K, hw: 22 * K }); S.lB = sym(el, BF, 'B', '', 22 * K);
  S.lab = ['a', 'b', 'c', 'd'].map(c => note(el, el('g'), 0, 0, 18 * Math.sqrt(K), c));
  S.lh = sym(el, INK, 'h', '', 20 * K);
  S.move = el('rect', { fill: '#ffffff', 'fill-opacity': 0.01 });
  S.cgrip = grip(el, el('g'), 9 * K);
  let p0 = null, l0 = null;
  draggable($('scene'), S.move, k.toSvg, { cursor: 'move', start: p => { p0 = S.toCm(p); l0 = { ...lp }; }, move: p => {
    const q = S.toCm(p), st = 1 / N(), dx = Math.round((q.x - p0.x) / st) * st, dy = Math.round((q.y - p0.y) * 10) / 10;
    lp = clampLoop({ ...l0, x: l0.x + dx, yb: l0.yb + dy, yt: l0.yt + dy }, true); draw();
  } });
  draggable($('scene'), S.cgrip, k.toSvg, { cursor: 'nesw-resize', move: p => {
    const q = S.toCm(p), st = 1 / N();
    lp = clampLoop({ ...lp, h: Math.max(st, Math.round((q.x - lp.x) / st) * st), yt: Math.round(q.y * 10) / 10 }, false); draw();
  } });
  lp = clampLoop(lp, false);
  drawLines(); draw();
});
function readBox() {
  const a = document.querySelector('.readout').getBoundingClientRect(), b = $('scene').getBoundingClientRect();
  return { r: a.right - b.left, b: a.bottom - b.top };
}

// 고리를 솔레노이드 길이 안, 아래 변은 안쪽(−0.5…1.6 cm), 위 변은 위 줄 밖(2.4…4.6 cm)에 둔다. 옮길 때는 높이 차를 지킨다.
function clampLoop(l, keep) {
  const st = 1 / N(), half = LEN() / 2, snap = v => -half + Math.round((v + half) / st) * st;
  let h = Math.min(Math.max(st, Math.round(l.h / st) * st), LEN());
  let x = Math.max(-half, Math.min(half - h, snap(l.x)));
  let yb = l.yb, yt = l.yt;
  if (keep) {
    const dh = yt - yb, lo = Math.max(YB_MIN, 2.4 - dh), hi = Math.min(D / 2 - 0.4, YT_MAX - dh);
    yb = Math.max(lo, Math.min(hi, yb)); yt = yb + dh;
  } else { yb = Math.max(YB_MIN, Math.min(D / 2 - 0.4, yb)); yt = Math.max(D / 2 + 0.4, Math.min(YT_MAX, yt)); }
  return { x, h, yb, yt };
}

function drawLines() {
  if (!S) return;
  const { el, X, Y, w, h, K } = S, i = I(), n = N() * 100, len = LEN() / 100, d = D / 100;
  S.lines.replaceChildren();
  if (i === 0) return;
  const B = (x, y) => { const e = 1e-5; return [(solenoidA(i, n, len, d, x, y + e) - solenoidA(i, n, len, d, x, y - e)) / (2 * e), -(solenoidA(i, n, len, d, x + e, y) - solenoidA(i, n, len, d, x - e, y)) / (2 * e)]; };
  fieldLines(el, S.lines, { A: (x, y) => solenoidA(i, n, len, d, x / 100, y / 100), Bdir: (x, y) => B(x / 100, y / 100), X, Y,
    x0: S.x0, x1: S.x1, y0: S.y0, y1: S.y1, nx: Math.round(w / 4), ny: Math.round(h / 4), dA: DA, width: 1.5, arrow: 9 * Math.sqrt(K), maxLevels: 100 });
  // 코일 단면. 종이 관(심) 위에 구리 도선.
  S.coil.replaceChildren();
  const s = S.s, half = LEN() / 2, nn = Math.round(N() * LEN()), r = Math.min(0.42 * s / N(), 0.28 * s);
  for (const y of [D / 2, -D / 2]) el('rect', { x: X(-half) - 2, y: Y(y) - 0.13 * s + (y > 0 ? r + 1 : -r - 1) * 0, width: LEN() * s + 4, height: 0.26 * s, rx: 2, fill: 'url(#tube29)', stroke: '#9a8058', 'stroke-width': 0.8 }, S.coil);
  for (let j = 0; j < nn; j++) {
    const x = -half + (j + 0.5) / N();
    wireDot(el, S.coil, X(x), Y(D / 2), r, i, r < 6);
    wireDot(el, S.coil, X(x), Y(-D / 2), r, -i, r < 6);
  }
}

function draw() {
  if (!S) return;
  const { el, set, K, X, Y, s } = S, i = I(), n = N(), B = solenoidB(i, n * 100);
  // 안쪽 B 화살표. 아래쪽(y = −1 cm), 솔레노이드 가운데.
  const L = Math.abs(B) / BTOP * 6 * s, dir = Math.sign(i), ya = Y(-1.05);
  S.Barrow.set(X(0) - dir * L / 2, ya, X(0) + dir * L / 2, ya);
  S.lB.style.display = L < 1 ? 'none' : '';
  set(S.lB, { x: X(0) + dir * (L / 2 + 16 * K), y: ya + 7 * K });
  // 고리
  const { x, h, yb, yt } = lp, xa = X(x), xb = X(x + h), ya2 = Y(yb), yc = Y(yt);
  S.loopG.replaceChildren();
  el('rect', { x: xa, y: yc, width: xb - xa, height: ya2 - yc, fill: '#0072B2', 'fill-opacity': 0.06, stroke: INK, 'stroke-width': 2.6 }, S.loopG);
  const ch = 13 * Math.sqrt(K), mx = (xa + xb) / 2, my = (ya2 + yc) / 2;
  if (xb - xa > 34) { chevron(el, S.loopG, mx, ya2, 1, 0, ch, INK); chevron(el, S.loopG, mx, yc, -1, 0, ch, INK); }
  chevron(el, S.loopG, xb, my, 0, -1, ch, INK); chevron(el, S.loopG, xa, my, 0, 1, ch, INK);
  set(S.move, { x: xa + 6, y: yc + 6, width: Math.max(4, xb - xa - 12), height: ya2 - yc - 12 });
  set(S.cgrip, { cx: xb, cy: yc });
  const o = 12 * K;
  set(S.lab[0], { x: xa - o, y: ya2 + o + 4 }); set(S.lab[1], { x: xb + o, y: ya2 + o + 4 });
  set(S.lab[2], { x: xb + o + 6, y: yc - o + 2 }); set(S.lab[3], { x: xa - o, y: yc - o + 2 });
  // h는 아래 변 바로 아래 가운데. 고리가 좁으면 숨긴다.
  S.lh.style.display = xb - xa > 30 * K ? '' : 'none';
  set(S.lh, { x: mx + 14 * K, y: ya2 + 22 * K });
  const nh = Math.round(n * h);
  $('ival').innerHTML = tex(`${sig(i)}\\ \\mathrm{A}`);
  $('nval').innerHTML = tex(`${n}\\ \\mathrm{cm^{-1}}`);
  $('lenval').innerHTML = tex(`${LEN()}\\ \\mathrm{cm}`);
  $('Bval').innerHTML = tex(`\\textcolor{#840025}{B = \\mu_0 i n = ${sig(Math.abs(B) * 1e3)}\\ \\mathrm{mT}}`);
  $('nhval').innerHTML = tex(`nh = (${n}\\ \\mathrm{cm^{-1}})(${sig(h)}\\ \\mathrm{cm}) = ${nh}`);
}
$('i').addEventListener('input', () => { drawLines(); draw(); });
for (const id of ['n', 'len']) $(id).addEventListener('input', () => { lp = clampLoop(lp, false); drawLines(); draw(); });
