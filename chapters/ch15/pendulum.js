// 15장 "진자" 시뮬레이션(공용 틀 core/simshell.js). 받침대 팔의 회전축에 매단 길이 L인 줄 끝의 추를 각 θ_m에서 가만히 놓는다(교재 그림 15.4.1).
// 왼쪽 장면은 받침대, 줄, 추, 연직 점선과 각 θ, 추에 작용하는 중력 F_g(주황)와 그 접선 성분 F_g sin θ(노랑), 오른쪽은 θ-t 그래프다.
// 운동은 sin θ를 θ로 두지 않은 −L(mg sin θ) = Iα, I = mL² (15.4.2)를 4차 Runge–Kutta(간격 0.5 ms)로 적분해 얻는다(oscillation.js).
// 그래프에는 같은 θ_m에서 놓은 단순 조화 운동 θ_m cos(2πt/T), T = 2π√(L/g) (15.4.5)를 점선으로 겹치고 t = T 자리에 세로 점선을 긋는다.
// 읽기 칸은 T(빨강), 지금 각 θ, 적분한 운동이 놓은 자리로 처음 돌아오기까지 걸린 시간이다.
// 추를 끌어 놓는 각과 쪽을 정하고(1° 단위, 60°까지) 놓으면 재생한다. 줄 길이, 질량, 각을 바꾸면 t = 0부터 다시 한다.
// 질량은 추의 크기와 F_g 화살표 길이만 바꾼다(운동 방정식에서 m이 지워진다). 추 반지름은 질량의 세제곱근에 비례한다.
// 장면 축척은 1.6 m 줄이 60° 기울어도 추와 줄이 장면 안, 읽기 칸 밖에 있도록 정한다. 배율 K로 추·화살표·글자를 함께 키운다.
import { G as g, smallPeriod, swing, thetaAt, cycleTime } from './oscillation.js';
import { sym, panels, draggable } from './draw.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, timeGraphs, bigArrow, qty } from '../../core/simshell.js';

const T_END = 8, L_MIN = 0.4, L_MAX = 1.6, TH_MAX = 60, YEL = '#E69F00';
const CARD = { x2: 12 + 268, y2: 10 + 112 };   // 왼쪽 위 읽기 칸(글자 20 px 세 줄)이 차지하는 곳(px)
const $ = id => document.getElementById(id);
const Lm = () => +$('L').value, M = () => +$('m').value;
let side = 1;   // 놓는 쪽. +1이면 연직선 오른쪽, −1이면 왼쪽
const th0 = () => side * +$('th').value * Math.PI / 180;
let t = 0, S = null, G = null, GK = null, path = null, RNG = 20;
const deg = r => r * 180 / Math.PI;
const radius = m => (5 + 6 * Math.cbrt(m)) * S.K;   // 추 반지름(px). 배율 1에서 0.2 kg 8.5 px, 1 kg 11 px
path = swing(Lm(), th0(), T_END);

// 회전축 자리(cx, py)와 축척 SC(px/m). 회전축을 위쪽에 두는 것과 읽기 칸 아래에 두는 것 가운데 축척이 큰 쪽을 고른다.
// 줄과 추(반지름 RB)가 어떤 L과 θ에서도 읽기 칸에 닿지 않고, 가장 긴 줄의 추 밑으로 F_g 화살표(FM)가 들어가야 한다.
function layout(w, h, K) {
  const RB = 11 * K, FM = 40 * K, right = w - 36 * K, sn = Math.sin(TH_MAX * Math.PI / 180);
  const clear = (cx, py, SC) => {
    if (py - 16 * K < CARD.y2 + 4 && cx - 14 * K < CARD.x2 + 8) return false;   // 팔과 죔쇠
    for (let L = L_MIN; L <= L_MAX + 1e-9; L += 0.1) for (let d = -TH_MAX; d <= TH_MAX; d += 3) {
      const a = d * Math.PI / 180, bx = cx + L * SC * Math.sin(a), by = py + L * SC * Math.cos(a);
      if (Math.hypot(bx - Math.min(bx, CARD.x2), by - Math.min(by, CARD.y2)) < RB + 6) return false;
      for (let s = 0; s <= 1; s += 0.05) if (cx + s * (bx - cx) < CARD.x2 + 4 && py + s * (by - py) < CARD.y2 + 4) return false;
    }
    return true;
  };
  let best = { SC: 10, cx: w / 2, py: CARD.y2 + 20 };
  for (const py of [34 * K, CARD.y2 + 10]) {
    for (let SC = (h - py - RB - FM - 8) / L_MAX; SC > 10; SC *= 0.97) {
      const half = L_MAX * SC * sn + RB;
      if (2 * half > right - 10) continue;
      const cx = right - half;
      if (clear(cx, py, SC)) { if (SC > best.SC) best = { SC, cx, py }; break; }
    }
  }
  return { ...best, RB, FM, right };
}

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.8, h / 240, w / 320)), { SC, cx, py, FM } = layout(w, h, K), PX = w - 22 * K;
  el('defs').innerHTML = `
    <linearGradient id="pen-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3eef9"/><stop offset="1" stop-color="#f7fafd"/></linearGradient>
    <linearGradient id="pen-pole" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d97a1"/><stop offset="0.5" stop-color="#dfe4e9"/><stop offset="1" stop-color="#7f8994"/></linearGradient>
    <linearGradient id="pen-arm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe4e9"/><stop offset="1" stop-color="#8a949e"/></linearGradient>
    <radialGradient id="pen-brass" cx="0.35" cy="0.32" r="0.75"><stop offset="0" stop-color="#fff3c4"/><stop offset="0.35" stop-color="#e2b748"/><stop offset="1" stop-color="#7a5510"/></radialGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#pen-sky)' });
  // 받침대. 바닥판, 기둥, 회전축까지 뻗은 팔, 회전축 죔쇠
  el('rect', { x: PX - 40 * K, y: h - 10 * K, width: Math.min(62 * K, w - PX + 40 * K - 4), height: 10 * K, rx: 2 * K, fill: '#5d6670' });
  el('rect', { x: PX - 4.5 * K, y: py - 16 * K, width: 9 * K, height: h - 10 * K - py + 16 * K, fill: 'url(#pen-pole)', stroke: '#5d6670' });
  el('rect', { x: cx - 14 * K, y: py - 13 * K, width: PX - cx + 14 * K, height: 7 * K, rx: 2 * K, fill: 'url(#pen-arm)', stroke: '#5d6670' });
  el('rect', { x: cx - 8 * K, y: py - 15 * K, width: 16 * K, height: 13 * K, rx: 2.5 * K, fill: '#6b7580', stroke: '#3e464e' });
  S = { k, el, set: k.set, K, w, h, SC, cx, py, FM,
    vert: el('line', { stroke: '#7a828a', 'stroke-width': 1.5, 'stroke-dasharray': '6 5' }),
    arc: el('path', { fill: 'none', stroke: '#8a8a8a', 'stroke-width': 1.5, 'stroke-dasharray': '2 6', 'stroke-linecap': 'round' }),
    ang: el('path', { fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.5 }),
    string: el('line', { stroke: '#2b2b2b', 'stroke-width': 1.8 }),
    bob: el('g', { class: 'bob' }),
    proj: el('line', { stroke: '#8a8a8a', 'stroke-width': 1.3, 'stroke-dasharray': '4 4', 'pointer-events': 'none' }),
    Fg: bigArrow(k, COLOR.b, { bw: 6 * K, hl: 14 * K, hw: 17 * K }), Ft: bigArrow(k, YEL, { bw: 6 * K, hl: 14 * K, hw: 17 * K }) };
  el('circle', { cx, cy: py, r: 4 * K, fill: '#dfe4e9', stroke: '#3e464e', 'stroke-width': 1.5 });
  for (const e of [S.Fg.g, S.Ft.g, S.string]) e.style.pointerEvents = 'none';   // 추 위에 겹친 화살표가 끌기를 가로채지 않게 한다
  S.lth = sym(k, COLOR.ink, 'θ', '', 18 * K);
  S.lFg = sym(k, COLOR.b, 'F', 'g', 19 * K);
  S.lFt = sym(k, '#b07500', 'F', 'g', 19 * K, '<tspan font-style="normal" font-family="Times New Roman, serif"> sin </tspan>θ');
  for (const e of [S.lth, S.lFg, S.lFt]) e.style.pointerEvents = 'none';
  // 추를 끌어 놓는 각을 정한다(1° 단위). 연직선의 어느 쪽에 놓았는지도 기억한다.
  draggable(k, S.bob, {
    down() { ck.stop(); t = 0; draw(); },
    move(p) {
      const d = Math.round(deg(Math.atan2(p.x - S.cx, Math.max(1, p.y - S.py))));
      const s = d < 0 ? -1 : 1, a = Math.max(1, Math.min(TH_MAX, Math.abs(d)));
      if (s !== side || a !== +$('th').value) { side = s; $('th').value = a; changed(); }
    },
    up() { ck.start(); },
  });
  drawBob(); draw();
});
stage($('graphs'), k => {
  const over = k.el('g');
  G = timeGraphs(k, { x: 0, y: 0, w: k.w, h: k.h, tEnd: T_END, panels: [{ key: 'th', name: qty('θ', '°'), color: COLOR.c }] });
  GK = { el: k.el, w: k.w, h: k.h, over };
  G.range('th', -RNG, RNG);
  overlay(); draw();
});

// 추. 놋쇠 공과 줄을 거는 고리. (0, 0)이 공 가운데다.
function drawBob() {
  if (!S) return;
  const r = radius(M()), e = S.el, b = S.bob;
  b.replaceChildren();
  e('circle', { cx: 0, cy: -r - 2.5 * S.K, r: 3 * S.K, fill: 'none', stroke: '#5a4210', 'stroke-width': 1.6 }, b);
  e('circle', { cx: 0, cy: 0, r, fill: 'url(#pen-brass)', stroke: '#5a4210', 'stroke-width': 1.5 }, b);
}

// 축 구간(°). θ_m을 담는 2, 5, 10, 20, 40, 60 가운데 가장 작은 값이다.
function setRange() {
  RNG = [2, 5, 10, 20, 40, 60].find(v => v >= +$('th').value - 1e-9);
  G?.range('th', -RNG, RNG);
}

// 점선 θ_m cos(2πt/T)와 t = T 세로선, 칸 위 오른쪽의 점선 이름
function overlay() {
  if (!GK) return;
  const P = panels({ w: GK.w, h: GK.h, n: 1, tEnd: T_END }), e = GK.el, o = GK.over, T = smallPeriod(Lm()), a = deg(th0());
  o.replaceChildren();
  const pts = [];
  for (let i = 0; i <= 400; i++) { const u = T_END * i / 400; pts.push(`${P.gx(u).toFixed(1)},${P.gy(0, -RNG, RNG, a * Math.cos(2 * Math.PI * u / T)).toFixed(1)}`); }
  e('polyline', { points: pts.join(' '), fill: 'none', stroke: '#6f6f6f', 'stroke-width': 1.8, 'stroke-dasharray': '7 5' }, o);
  const X = P.gx(T);
  e('line', { x1: X, y1: P.top, x2: X, y2: P.bottom, stroke: '#9a9a9a', 'stroke-dasharray': '2 5', 'stroke-width': 1.5 }, o);
  e('text', { x: X + 5, y: 16, 'font-size': 16 }, o).innerHTML = qty('T');
  const lg = e('text', { x: P.R, y: 16, 'text-anchor': 'end', 'font-size': 16, 'font-family': 'Times New Roman, serif' }, o);
  lg.innerHTML = `${side < 0 ? '−' : ''}<tspan font-style="italic">θ</tspan><tspan font-style="italic" font-size="0.7em" dy="3">m</tspan><tspan dy="-3"> cos(2π</tspan><tspan font-style="italic">t</tspan>/<tspan font-style="italic">T</tspan>)`;
  const x0 = P.R - lg.getComputedTextLength() - 8;
  e('line', { x1: x0 - 30, y1: 11, x2: x0, y2: 11, stroke: '#6f6f6f', 'stroke-width': 1.8, 'stroke-dasharray': '7 5' }, o);
}

function draw() {
  if (!S || !G) return;
  const { set, K, cx, py, SC } = S, th = thetaAt(path, t), Ls = Lm() * SC, bx = cx + Ls * Math.sin(th), by = py + Ls * Math.cos(th), r = radius(M());
  set(S.vert, { x1: cx, y1: py, x2: cx, y2: py + Ls + r + 14 * K });
  const a0 = th0(), sx = cx + Ls * Math.sin(a0), sy = py + Ls * Math.cos(a0), ex = cx - Ls * Math.sin(a0);
  S.arc.setAttribute('d', `M${sx.toFixed(1)},${sy.toFixed(1)} A${Ls.toFixed(1)},${Ls.toFixed(1)} 0 0 ${a0 > 0 ? 1 : 0} ${ex.toFixed(1)},${sy.toFixed(1)}`);
  set(S.string, { x1: cx, y1: py, x2: bx - r * Math.sin(th), y2: by - r * Math.cos(th) });
  set(S.bob, { transform: `translate(${bx.toFixed(1)},${by.toFixed(1)}) rotate(${(-deg(th)).toFixed(1)})` });
  // 각 θ. 연직 점선에서 줄까지 호를 긋고 그 가운데 바깥에 θ를 단다. 각이 작으면 숨긴다.
  const ra = Math.min(44 * K, 0.45 * Ls), big = Math.abs(deg(th)) >= 12;
  S.ang.setAttribute('d', `M${cx},${(py + ra).toFixed(1)} A${ra.toFixed(1)},${ra.toFixed(1)} 0 0 ${th > 0 ? 0 : 1} ${(cx + ra * Math.sin(th)).toFixed(1)},${(py + ra * Math.cos(th)).toFixed(1)}`);
  set(S.lth, { x: cx + (ra + 12 * K) * Math.sin(th / 2), y: py + (ra + 12 * K) * Math.cos(th / 2) + 6 * K });
  S.ang.style.display = S.lth.style.display = big ? '' : 'none';
  // 중력 F_g(아래)와 접선 성분 F_g sin θ(평형 쪽). 화살표 길이는 1 kg의 F_g가 FM이 되는 비율이다.
  const f = S.FM / g, Fg = M() * g, len = f * Fg, tl = f * Fg * Math.abs(Math.sin(th)), dir = th > 0 ? -1 : 1;
  const ux = dir * Math.cos(th), uy = -dir * Math.sin(th), tx = bx + tl * ux, ty = by + tl * uy;
  S.Fg.set(bx, by, bx, by + len);
  S.Ft.set(bx, by, tx, ty);
  if (tl < 3 * K) S.Ft.g.style.display = 'none';   // 추 안에 묻히는 짧은 화살표는 숨긴다
  set(S.proj, { x1: bx, y1: by + len, x2: tx, y2: ty });
  S.proj.style.display = tl > 4 ? '' : 'none';
  set(S.lFg, { x: bx - dir * 8 * K, y: by + len + 4 * K });
  S.lFg.setAttribute('text-anchor', dir > 0 ? 'end' : 'start');
  set(S.lFt, { x: tx + ux * 8 * K, y: ty + uy * 8 * K + 6 * K });
  S.lFt.setAttribute('text-anchor', ux < 0 ? 'end' : 'start');
  S.lFt.style.display = tl > 6 * K ? '' : 'none';
  const n = Math.max(1, Math.ceil(t * 60)), pts = [];
  for (let i = 0; i <= n; i++) { const u = t * i / n; pts.push([u, deg(thetaAt(path, u))]); }
  G.draw({ th: pts }, t);
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('Lval').innerHTML = tex(`${fmt(Lm(), 2)}\\ \\mathrm{m}`);
  $('mval').innerHTML = tex(`${fmt(M())}\\ \\mathrm{kg}`);
  $('thval').innerHTML = tex(`${+$('th').value}^\\circ`);
  $('Tval').innerHTML = tex(`\\textcolor{#840025}{T = 2\\pi\\sqrt{L/g} = ${fmt(smallPeriod(Lm()), 2)}\\ \\mathrm{s}}`);
  $('thnow').innerHTML = tex(`\\theta = ${fmt(deg(th))}^\\circ`);
  $('cyc').innerHTML = `한 번 진동한 시간 ${tex(`${fmt(cycleTime(path), 2)}\\ \\mathrm{s}`)}`;
}

function changed() {
  t = 0; path = swing(Lm(), th0(), T_END);
  setRange(); overlay(); drawBob(); draw();
}
const ck = clock({
  step(dt) {
    t = Math.min(T_END, t + dt);
    if (T_END - t < 1e-9) t = T_END;
    draw();
    return t < T_END;
  },
  reset() { t = 0; draw(); },
  ended: () => t >= T_END,
});
for (const id of ['L', 'm', 'th']) $(id).addEventListener('input', changed);
changed();
