// 29장 "평행 전류 사이의 힘" 시뮬레이션(공용 틀 core/simshell.js). 1 cm 모눈 판 위에 종이 면에 수직인 긴 평행 도선 a(왼쪽), b(오른쪽)의 단면이 거리 d만큼 떨어져 있다.
// 전류 i > 0은 종이 면에서 나오는 쪽(⊙)이다. 자기장선은 두 전류가 함께 만드는 자기장의 선이고 A 간격이 일정해서 선 간격이 1/B에 비례한다(magfield.js).
// 도선 b 자리에 도선 a가 만드는 자기장 B_a (29.2.1)를 보라 화살표로, 두 도선이 받는 단위 길이당 힘 F_ba/L과 F_ab/L (29.2.3)을 주황 화살표로 그린다.
// 두 힘은 크기가 같고 방향이 반대다. 같은 방향 전류는 서로를 향하고(끌림) 반대 방향이면 바깥을 향한다(밀림).
// 힘 화살표는 1 mN/m가 장면 높이의 0.6배, B_a 화살표는 100 μT가 장면 높이의 0.24배다. 서로를 향할 때 두 힘 화살표는 위아래로 조금 비켜 그린다.
// 도선 b를 좌우로 끌어도 d가 바뀐다. 읽기 칸은 B_a와 F_ba/L이다.
import { wiresA, wiresB, fieldAtB, forceBA } from './magfield.js';
import { sig } from './fieldlines.js';
import { tex } from '../../core/simkit.js';
import { stage, bigArrow } from '../../core/simshell.js';
import { paints, board, wireDot, sym, note, draggable, fieldLines, BF, INK } from './scenery.js';

const RW = 0.3, DA = 2e-7 * 10 * 0.3, FORCE = '#D55E00';
const $ = id => document.getElementById(id);
const ia = () => Number($('ia').value), ib = () => Number($('ib').value), d = () => Number($('d').value);
let S = null;

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.7, h / 320)), s = Math.min((w - 60) / 16, h / 8.5), cx = w / 2, cy = h / 2 + 10 * K;
  const X = x => cx + x * s, Y = y => cy - y * s;
  paints(el);
  board(el, w, h, X, Y, -w / 2 / s, w / 2 / s, -h / s, h / s);
  S = { k, el, set: k.set, K, w, h, s, X, Y, cx, cy };
  S.lines = el('g'); S.wires = el('g');
  const ab = { bw: 7 * K, hl: 17 * K, hw: 20 * K };
  S.Ba = bigArrow(k, BF, ab); S.Fba = bigArrow(k, FORCE, ab); S.Fab = bigArrow(k, FORCE, ab);
  S.lBa = sym(el, BF, 'B', 'a', 21 * K); S.lFba = sym(el, FORCE, 'F', 'ba', 21 * K); S.lFab = sym(el, FORCE, 'F', 'ab', 21 * K);
  S.lia = sym(el, INK, 'i', 'a', 21 * K); S.lib = sym(el, INK, 'i', 'b', 21 * K);
  S.na = note(el, el('g'), 0, 0, 16 * Math.sqrt(K), '도선 a'); S.nb = note(el, el('g'), 0, 0, 16 * Math.sqrt(K), '도선 b');
  S.grab = el('circle', { r: 24 * K, fill: '#ffffff', 'fill-opacity': 0.01 });
  draggable($('scene'), S.grab, k.toSvg, { cursor: 'ew-resize', move: p => {
    const nd = Math.max(2, Math.min(10, Math.round(4 * Math.abs(p.x - cx) / s) / 2));   // 두 도선은 가운데에 대칭
    if (nd !== d()) { $('d').value = nd; update(); }
  } });
  update();
});

function update() { drawLines(); draw(); }

function drawLines() {
  if (!S) return;
  const { el, X, Y, s, w, h, K } = S, W = [{ x: -d() / 2, y: 0, i: ia() }, { x: d() / 2, y: 0, i: ib() }].filter(q => q.i !== 0);
  S.lines.replaceChildren();
  if (!W.length) return;
  const toA = (x, y) => wiresA(W.map(q => ({ ...q, x: q.x / 100, y: q.y / 100 })), x / 100, y / 100);
  fieldLines(el, S.lines, { A: toA, Bdir: (x, y) => wiresB(W, x, y), X, Y, x0: (0 - S.cx) / s, x1: (w - S.cx) / s, y0: (S.cy - h) / s, y1: S.cy / s,
    nx: Math.round(w / 4), ny: Math.round(h / 4), dA: DA, arrow: 9 * Math.sqrt(K), skip: (x, y) => W.some(q => Math.hypot(x - q.x, y - q.y) < RW * 1.2) });
}

function draw() {
  if (!S) return;
  const { el, set, K, X, Y, s, h } = S, A = ia(), Bc = ib(), D = d();
  const xa = X(-D / 2), xb = X(D / 2), y0 = Y(0), r = RW * s;
  S.wires.replaceChildren(); wireDot(el, S.wires, xa, y0, r, A); wireDot(el, S.wires, xb, y0, r, Bc);
  set(S.grab, { cx: xb, cy: y0 });
  const Ba = fieldAtB(A, D / 100) * 1e6, f = forceBA(A, Bc, 1, D / 100) * 1e3;   // μT, mN/m (f > 0 끌림)
  // B_a는 도선 b에서 위(i_a > 0) 또는 아래
  const LB = Ba / 100 * 0.24 * h, up = A >= 0 ? -1 : 1;
  S.Ba.set(xb, y0 + up * (r + 2), xb, y0 + up * (r + 2 + LB));
  S.lBa.style.display = LB < 1 ? 'none' : '';
  // 이름 자리. B_a 화살표는 도선 b의 위나 아래(up), 힘 화살표는 가로선 위에 있다. 힘 이름은 B_a 반대쪽(fy), 전류 이름은 B_a 쪽에서
  // 그 도선의 힘 화살표와 반대 가로쪽, B_a 이름은 B_a 끝에서 F_ba 쪽 가로로 비킨다.
  const LF = Math.abs(f) * 0.6 * h, att = f > 0, off = att ? 6 * K : 0, sb = att ? -1 : 1, fy = -up;
  set(S.lBa, { x: xb + sb * 24 * K, y: y0 + up * (r + 2 + Math.max(LB, 10 * K)) + 7 * K });
  S.Fba.set(xb + sb * (r + 2), y0 - off, xb + sb * (r + 2 + LF), y0 - off);
  S.Fab.set(xa - sb * (r + 2), y0 + off, xa - sb * (r + 2 + LF), y0 + off);
  const show = LF >= 1;
  S.lFba.style.display = S.lFab.style.display = show ? '' : 'none';
  // 서로를 향하면 두 화살표 끝이 엇갈리므로 이름을 각 도선의 바깥쪽에 둔다. 밀면 화살표 끝에 둔다.
  const tipB = att ? xb + r + 22 * K : xb + r + 2 + Math.max(LF, 12 * K), tipA = att ? xa - r - 22 * K : xa - r - 2 - Math.max(LF, 12 * K);
  set(S.lFba, { x: tipB, y: y0 + fy * 26 * K + 7 * K });
  set(S.lFab, { x: tipA, y: y0 + fy * 26 * K + 7 * K });
  set(S.lia, { x: xa + sb * (r + 14 * K), y: y0 + up * (r + 12 * K) + 7 * K });
  set(S.lib, { x: xb - sb * (r + 14 * K), y: y0 + up * (r + 12 * K) + 7 * K });
  set(S.na, { x: xa, y: y0 + fy * 62 * K + 7 }); set(S.nb, { x: xb, y: y0 + fy * 62 * K + 7 });   // B_a 반대쪽
  const sgn = v => (v > 0 ? ' ' + tex('\\odot') : v < 0 ? ' ' + tex('\\otimes') : '');
  $('iaval').innerHTML = tex(`${sig(A)}\\ \\mathrm{A}`) + sgn(A);
  $('ibval').innerHTML = tex(`${sig(Bc)}\\ \\mathrm{A}`) + sgn(Bc);
  $('dval').innerHTML = tex(`${sig(D)}\\ \\mathrm{cm}`);
  $('Bval').innerHTML = tex(`B_a = ${sig(Ba)}\\ \\mu\\mathrm{T}`);
  $('Fval').innerHTML = tex(`\\textcolor{#840025}{F_{ba}/L = ${sig(Math.abs(f))}\\ \\mathrm{mN/m}}`);
}
for (const id of ['ia', 'ib', 'd']) $(id).addEventListener('input', update);
