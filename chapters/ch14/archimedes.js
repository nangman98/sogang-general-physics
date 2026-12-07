// 14장 "아르키메데스 원리" 시뮬레이션(공용 틀 core/simshell.js). 스탠드 팔에 매단 용수철저울 아래에 한 변 10 cm인 정육면체 블록(질량 m)을 줄로 단다.
// 팔을 내리면 블록이 바닥 30 cm × 30 cm인 수조의 물(교재 표 14.1.1의 물 밀도)에 잠긴다. 잠긴 부피만큼 물이 밀려나 수면이 오르고,
// 처음 수면(점선)과 지금 수면 사이의 띠가 밀어낸 물이다. 그 질량 m_f로 부력 F_b = m_f g (14.5.1)를 정한다.
// 블록에는 부력 F_b(위), 중력 F_g = mg(아래), 줄의 장력 T(위)가 작용하고 늘 F_b + T = F_g다. 저울 눈금 T가 겉보기 무게(14.5.4)다.
// 세 힘은 수조와 스탠드 사이에 블록의 자유물체도로 그리고, T 화살표를 F_b 화살표 끝에 이어 두 화살표 길이의 합이 F_g와 같음을 보인다.
// 블록이 물보다 가벼우면 F_b = F_g가 되는 깊이에서 뜨고(14.5.2) 그보다 팔을 더 내리면 줄이 느슨해져 저울이 0을 읽는다.
// 줄이 3 cm 늘어질 만큼 내린 뒤로는 팔이 더 내려가지 않는다(저울이 떠 있는 블록에 닿지 않게).
// "물이 누르는 힘"을 켜면 잠긴 면마다 물이 누르는 힘(계기 압력 ρgh에 비례, 초록)을 그린다. 깊은 아래면의 힘이 위면보다 크고 옆면 힘은 서로 비긴다.
// 오른쪽 그래프는 블록 아래면이 수면에서 잠긴 깊이 h(0–15 cm)에 따른 F_b(빨강)와 F_g(주황 점선)이다. F_b는 h = 10 cm(다 잠김)까지 직선으로 커지고 그 뒤로 일정하다.
// 둘 사이 세로 간격이 겉보기 무게다. 팔 높이는 slider나 블록, 저울을 위아래로 끌어 바꾼다. 장면 축척은 실제 cm를 px로 옮긴 것이고 가로세로가 같다.
// 힘 화살표는 20 N이 0.32 × 장면 높이다. 읽기 칸은 F_b(빨간 식), F_g, 겉보기 무게다.
import { G, LIQUIDS, dip } from './fluids.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, bigArrow, minus, qty } from '../../core/simshell.js';
import { paints, sym, draggable } from './scene.js';

const RHO = LIQUIDS.water.rho, L = 10, TW = 30, WATER = 18, TANKH = 26, U_MAX = 21, F_TOP = 20, HX = 15;   // cm, N
const BODY = 14, HOOK = 3, STR = 4, YC0 = WATER + 1 + 6 + L + STR + HOOK + BODY + 2;   // 팔이 가장 높을 때(내린 거리 0) 블록 아래면이 수면 위 6 cm
const $ = id => document.getElementById(id);
const u = () => Number($('u').value), m = () => Number($('m').value);
let S = null;

// 블록이 뜨기 시작하는 내린 거리(cm). 그보다 줄이 느슨해질 만큼(STR − 1 cm)만 더 내릴 수 있다. 뜨지 않으면 U_MAX.
function uLimit() {
  const k = (L / TW) ** 2, dF = m() / (RHO * (L / 100) ** 2) * 100;
  return dF < L ? Math.min(U_MAX, dF * (1 - k) + 6 + STR - 1) : U_MAX;
}
// 지금 상태. 블록 아래면이 처음 수면보다 깊이 u − 6(cm)만큼 아래로 가려 한다.
function state() {
  const r = dip(m(), L / 100, RHO, (Math.min(u(), uLimit()) - 6) / 100, (TW / 100) ** 2);
  const surf = 1 + WATER + r.rise * 100, yc = YC0 - Math.min(u(), uLimit());
  const bottom = r.floating ? surf - r.d * 100 : yc - 2 - BODY - HOOK - STR - L;
  return { ...r, surf, yc, bottom, h: surf - bottom };
}

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.8, Math.min(h, 0.6 * w) / 240));
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#room14)' });
  readout();
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const cr = rb.right - box.left, cb = rb.bottom - box.top, narrow = w < 700, fs = 13 * Math.sqrt(K);
  // 배치. 넓은 화면은 장치 | 그래프를 나란히, 좁은 화면은 장치 위, 그래프 아래. 장치 세계 범위는 가로 −14(글자 자리)…TW + 24 cm(스탠드 받침),
  // 세로 0…YC0 + 4 cm. 스탠드는 수조 오른쪽에 두고, 매단 저울이 읽기 칸 오른쪽에 오게 한다.
  const WL = narrow ? 22 : 14, WR = TW + 24, WH = YC0 + 4, xa = TW / 2;
  let s, X0, floor, gx0, gx1, gy0, gy1;
  if (!narrow) {
    floor = h - 24 * K;
    s = Math.min((floor - 14) / WH, (w - 60 - 320 - 60 * K) / (WL + WR));
    X0 = Math.max(cr + 14 - (xa - 3) * s, WL * s + 20);
    gx0 = X0 + WR * s + 60 * K; gx1 = Math.min(w - 30, gx0 + 540); gy0 = Math.max(cb + 40, floor - 0.62 * (floor - 20)); gy1 = floor - 2.6 * fs - 8;
  } else {
    const gh = 180;
    floor = h - gh - 3.4 * fs - 64;
    s = Math.min((floor - cb - 16) / WH, (w - 24) / (WL + WR));
    X0 = (w - (WL + WR) * s) / 2 + WL * s;
    gx0 = 52; gx1 = w - 20; gy0 = floor + 40; gy1 = gy0 + gh;
  }
  el('rect', { x: 0, y: floor, width: w, height: narrow ? 8 : h - floor, fill: 'url(#floor14)' });
  el('line', { x1: 0, y1: floor, x2: w, y2: floor, stroke: '#9c8a6c', 'stroke-width': 2 });
  const X = x => X0 + x * s, Y = y => floor - y * s;
  S = { k, el, set: k.set, K, w, h, s, X, Y, fs, gx0, gx1, gy0, gy1, KF: 0.32 * (floor - 20) / F_TOP };
  // 수조(유리)와 스탠드 받침, 기둥. 물과 움직이는 것은 층을 나눠 매번 다시 그린다.
  S.water = el('g');
  el('path', { d: `M${X(-1)},${Y(TANKH)} L${X(-1)},${Y(0)} L${X(TW + 1)},${Y(0)} L${X(TW + 1)},${Y(TANKH)}`, fill: 'none', stroke: '#8fa4b8', 'stroke-width': Math.max(3, s), 'stroke-linejoin': 'round' });
  const tl = el('text', { x: X(-2), y: Y(5), 'text-anchor': 'end', 'font-size': fs, fill: '#4a3f30' });
  tl.innerHTML = `<tspan x="${X(-2).toFixed(1)}">수조 바닥</tspan><tspan x="${X(-2).toFixed(1)}" dy="1.25em">${TW} cm × ${TW} cm</tspan>`;
  el('rect', { x: X(TW + 6), y: Y(1.5), width: 18 * s, height: 1.5 * s, rx: 2, fill: '#4c565f' });
  el('rect', { x: X(TW + 14.4), y: Y(YC0 + 4), width: 1.2 * s, height: (YC0 + 2.5) * s, fill: 'url(#steel14)', stroke: '#5c6570', 'stroke-width': 0.8 });
  S.move = el('g'); S.forces = el('g'); S.graph = el('g');
  S.FB = bigArrow(k, COLOR.b, { bw: 7 * K, hl: 16 * K, hw: 19 * K }); S.FG = bigArrow(k, COLOR.b, { bw: 7 * K, hl: 16 * K, hw: 19 * K }); S.FT = bigArrow(k, COLOR.b, { bw: 7 * K, hl: 16 * K, hw: 19 * K });
  for (const a of [S.FB, S.FG, S.FT]) S.forces.appendChild(a.g);
  S.lb = sym(el, COLOR.b, 'F', 'b', 20 * K, S.forces); S.lg = sym(el, COLOR.b, 'F', 'g', 20 * K, S.forces); S.lt = sym(el, COLOR.b, 'T', '', 20 * K, S.forces);
  // 끌기. 블록과 저울(투명한 큰 사각형)을 위아래로 끌면 팔 높이가 바뀐다.
  S.grab = el('rect', { fill: '#ffffff', 'fill-opacity': 0.01 });
  let y0 = 0, u0 = 0;
  S.grab.addEventListener('pointerdown', ev => { y0 = k.toSvg(ev).y; u0 = u(); });
  draggable($('scene'), S.grab, k.toSvg, { cursor: 'ns-resize', move: p => {
    const v = Math.max(0, Math.min(uLimit(), Math.round((u0 + (p.y - y0) / S.s) * 5) / 5));
    if (v !== u()) { $('u').value = v; draw(); }
  } });
  draw();
});

// 블록 색. 가벼우면 밝은 나무, 물만큼이면 짙은 나무, 무거우면 회색 돌.
function blockFill(rho) {
  const mix = (a, b, f) => '#' + [0, 2, 4].map(i => Math.round(parseInt(a.slice(1 + i, 3 + i), 16) * (1 - f) + parseInt(b.slice(1 + i, 3 + i), 16) * f).toString(16).padStart(2, '0')).join('');
  return rho <= 1000 ? mix('#f1d9a8', '#a8743f', Math.max(0, (rho - 100) / 900)) : mix('#a8743f', '#8a8f96', Math.min(1, (rho - 1000) / 1000));
}

function draw() {
  if (!S) return;
  const { el, set, K, s, X, Y, fs } = S, st = state(), q = st.Fg, ink = '#1a1a1a';
  // 물. 지금 수면까지. 처음 수면 점선과 밀어낸 물의 띠.
  S.water.replaceChildren();
  el('rect', { x: X(0), y: Y(st.surf), width: TW * s, height: (st.surf - 1) * s, fill: 'url(#water14)', opacity: 0.85 }, S.water);
  el('rect', { x: X(-1), y: Y(1), width: (TW + 2) * s, height: s, fill: '#8fa4b8' }, S.water);
  if (st.rise > 1e-5) {
    el('rect', { x: X(0), y: Y(st.surf), width: TW * s, height: st.rise * 100 * s, fill: '#1f77b4', 'fill-opacity': 0.35 }, S.water);
    el('line', { x1: X(0), y1: Y(st.surf - st.rise * 50), x2: X(-2.5), y2: Y(st.surf - st.rise * 50), stroke: '#1d4f7a', 'stroke-width': 1.2 }, S.water);
    const t = el('text', { x: X(-3), y: Y(st.surf - st.rise * 50) + fs * 0.35, 'text-anchor': 'end', 'font-size': fs, fill: '#1d4f7a', stroke: '#ffffff', 'stroke-width': 3, 'paint-order': 'stroke' }, S.water);
    t.innerHTML = `${'<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.2em">m</tspan><tspan font-style="italic" font-family="Times New Roman, serif" dy="4" font-size="0.85em">f</tspan>'}<tspan dy="-4"> = ${fmt(st.mf, 2)} kg</tspan>`;
  }
  el('line', { x1: X(0), y1: Y(1 + WATER), x2: X(TW), y2: Y(1 + WATER), stroke: '#1d4f7a', 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }, S.water);
  // 움직이는 것. 팔(집게), 저울, 줄, 블록
  S.move.replaceChildren();
  const g = S.move, yc = st.yc, xa = TW / 2, cx = X(xa);
  el('rect', { x: X(TW + 13.2), y: Y(yc + 1.5), width: 3.6 * s, height: 3 * s, rx: 2, fill: '#3b4248' }, g);
  el('rect', { x: X(xa - 1), y: Y(yc + 0.6), width: (TW + 14 - xa + 1) * s, height: 1.2 * s, fill: 'url(#steelv14)', stroke: '#5c6570', 'stroke-width': 0.8 }, g);
  el('line', { x1: cx, y1: Y(yc), x2: cx, y2: Y(yc - 2), stroke: '#555555', 'stroke-width': 1.5 }, g);
  // 저울. 몸통에 0–20 N 눈금, 빨간 지시 바늘이 T를 가리킨다.
  const bt = yc - 2, bb = bt - BODY, bw = 4.2, read = st.T;
  el('rect', { x: X(xa - bw / 2), y: Y(bt), width: bw * s, height: BODY * s, rx: 1.2 * s, fill: '#f2f4f6', stroke: '#5c6570', 'stroke-width': 1.2 }, g);
  const s0 = bt - 2, s1 = bb + 2, yT = v => s0 - (s0 - s1) * v / F_TOP;
  for (let v = 0; v <= F_TOP; v++) {
    const yy = Y(yT(v)), big = v % 5 === 0;
    el('line', { x1: cx - (big ? 1.4 : 0.8) * s, y1: yy, x2: cx, y2: yy, stroke: '#333333', 'stroke-width': big ? 1.2 : 0.7 }, g);
    if (big && s > 4) el('text', { x: cx + 0.5 * s, y: yy + 0.35 * Math.min(fs, 1.3 * s), 'font-size': Math.min(fs * 0.85, 1.3 * s), fill: '#333333' }, g).textContent = String(v);
  }
  el('rect', { x: cx - 1.9 * s, y: Y(yT(read)) - 1.2, width: 1.9 * s, height: 2.4, fill: COLOR.c }, g);
  el('line', { x1: cx, y1: Y(bb), x2: cx, y2: Y(bb - HOOK + 0.6), stroke: '#555555', 'stroke-width': 1.8 }, g);
  el('path', { d: `M${cx},${Y(bb - HOOK + 0.6)} a${0.6 * s},${0.6 * s} 0 1 0 ${0.01},0`, fill: 'none', stroke: '#555555', 'stroke-width': 1.6 }, g);
  const hookY = Y(bb - HOOK), topY = Y(st.bottom + L);
  if (st.floating) el('path', { d: `M${cx},${hookY} Q${cx + 2.4 * s},${(hookY + topY) / 2} ${cx},${topY}`, fill: 'none', stroke: '#6b5a40', 'stroke-width': 1.5 }, g);
  else el('line', { x1: cx, y1: hookY, x2: cx, y2: topY, stroke: '#6b5a40', 'stroke-width': 1.5 }, g);
  const bx = X(xa - L / 2), by = Y(st.bottom + L), side = L * s, rho = m() / 1e-3, press = $('press').checked, sub = Math.min(L, Math.max(0, st.surf - st.bottom));
  el('rect', { x: bx, y: by, width: side, height: side, fill: blockFill(rho), stroke: '#4a3a28', 'stroke-width': 1.5 }, g);
  if (rho < 1000) for (let i = 1; i < 4; i++) el('line', { x1: bx + 2, y1: by + side * i / 4, x2: bx + side - 2, y2: by + side * i / 4, stroke: '#00000022', 'stroke-width': 1 }, g);
  const ml = el('text', { x: bx + side / 2, y: by + side * 0.28 + 5 * Math.sqrt(K), 'text-anchor': 'middle', 'font-size': Math.min(14 * Math.sqrt(K), side / 3.4), 'font-weight': 700, fill: '#2b2015',
    stroke: '#ffffffcc', 'stroke-width': 3, 'paint-order': 'stroke' }, g);
  ml.textContent = `${fmt(m(), 2)} kg`;
  const dl = el('text', { x: bx - 4, y: by - 6, 'text-anchor': 'end', 'font-size': fs * 0.9, fill: '#4a3a28', stroke: '#ffffff', 'stroke-width': 3, 'paint-order': 'stroke' }, g);
  dl.textContent = `한 변 ${L} cm`;
  set(S.grab, { x: cx - Math.max(bw, L) * s / 2 - 8, y: Y(bt) - 6, width: Math.max(bw, L) * s + 16, height: Math.max(Y(st.bottom), Y(bt)) - Y(bt) + 12 });
  S.move.appendChild(S.grab);
  // 물이 누르는 힘. 잠긴 면마다 계기 압력 ρgh에 비례(1 kPa에 12K px). 위아래 면은 두 개, 옆면은 높이를 셋으로 나눈 곳.
  const kp = 12 * K / 1000;
  if (press && sub > 0.05) {
    const pr = d => RHO * G * Math.max(0, d) / 100, arr = (x1, y1, x2, y2) => { const a = bigArrow(S.k, COLOR.water, { bw: 3.5 * K, hl: 8 * K, hw: 10 * K }); g.appendChild(a.g); a.set(x1, y1, x2, y2); };
    for (const f of [0.3, 0.7]) {
      const xb = bx + side * f, lb = kp * pr(st.surf - st.bottom);
      if (lb > 1) arr(xb, Y(st.bottom) + lb, xb, Y(st.bottom));
      if (sub >= L - 1e-6) { const lt = kp * pr(st.surf - st.bottom - L); if (lt > 1) arr(xb, by - lt, xb, by); }
    }
    for (let i = 0; i < 3; i++) {
      const yy = st.bottom + sub * (i + 0.5) / 3, l = kp * pr(st.surf - yy), Yy = Y(yy);
      if (l > 1) { arr(bx - l, Yy, bx, Yy); arr(bx + side + l, Yy, bx + side, Yy); }
    }
  }
  // 블록의 자유물체도. 수조와 기둥 사이, 블록 가운데 높이의 점. 중력은 아래로, 부력은 위로, 장력은 부력 끝에 이어 위로 그려
  // 위로 향한 두 화살표의 길이 합이 중력 화살표 길이와 같다(F_b + T = F_g).
  // 점은 블록 가운데 높이에 두되 중력 화살표가 바닥 위에 머물게 올린다.
  const KF = S.KF, fx = X(TW + 8), my0 = by + side / 2, my = Math.min(my0, Y(0) - KF * st.Fg - 8), tipB = my - KF * st.Fb;
  el('line', { x1: bx + side, y1: my0, x2: fx, y2: my, stroke: '#8a8a8a', 'stroke-width': 1, 'stroke-dasharray': '3 4' }, g);
  el('circle', { cx: fx, cy: my, r: 4.5 * Math.sqrt(K), fill: COLOR.ink }, g);
  S.FG.set(fx, my, fx, my + KF * st.Fg);
  S.FB.set(fx, my, fx, tipB);
  S.FT.set(fx, tipB, fx, tipB - KF * st.T);
  set(S.lg, { x: fx + 22 * K, y: my + KF * st.Fg - 4 * K });
  set(S.lb, { x: fx - 20 * K, y: (my + tipB) / 2 + 7 * K }); S.lb.style.display = st.Fb > 0.6 ? '' : 'none';
  // 두 화살표가 짧아 T 이름이 F_b 이름에 닿으면 T 이름을 화살표 오른쪽으로 옮긴다(오른쪽 F_g 이름은 아래 끝에 있다).
  const lyT = tipB - KF * st.T / 2 + 7 * K, lyB = (my + tipB) / 2 + 7 * K, near = st.Fb > 0.6 && Math.abs(lyT - lyB) < 24 * K;
  set(S.lt, { x: fx + (near ? 18 : -18) * K, y: lyT }); S.lt.style.display = st.T > 0.6 ? '' : 'none';
  // 그래프. 아래면 깊이 h(0–15 cm)에 따른 F_b와 F_g. 지금 점과 겉보기 무게 간격.
  S.graph.replaceChildren();
  const G2 = S.graph, { gx0, gx1, gy0, gy1 } = S, gx = x => gx0 + (gx1 - gx0) * x / HX, gy = v => gy1 - (gy1 - gy0) * v / F_TOP;
  el('rect', { x: gx0, y: gy0, width: gx1 - gx0, height: gy1 - gy0, fill: '#ffffff', stroke: ink, 'stroke-width': 1.2 }, G2);
  for (let x = 0; x <= HX; x += 5) {
    el('line', { x1: gx(x), y1: gy1, x2: gx(x), y2: gy1 + 5, stroke: ink }, G2);
    el('text', { x: gx(x), y: gy1 + 7 + fs, 'text-anchor': 'middle', 'font-size': fs, fill: '#555555' }, G2).textContent = String(x);
  }
  for (let v = 0; v <= F_TOP; v += 5) {
    el('line', { x1: gx0 - 5, y1: gy(v), x2: gx0, y2: gy(v), stroke: ink }, G2);
    el('text', { x: gx0 - 8, y: gy(v) + fs * 0.35, 'text-anchor': 'end', 'font-size': fs, fill: '#555555' }, G2).textContent = String(v);
  }
  el('text', { x: gx1, y: gy1 + 10 + 2.2 * fs, 'text-anchor': 'end', 'font-size': 15 * Math.sqrt(K) }, G2).innerHTML = qty('h', 'cm');
  el('text', { x: gx0, y: gy0 - 10, 'font-size': 15 * Math.sqrt(K) }, G2).innerHTML = qty('F', 'N');
  const fb = x => RHO * G * (L / 100) ** 2 * Math.min(x, L) / 100;
  el('polyline', { points: [[0, 0], [L, fb(L)], [HX, fb(L)]].map(([x, v]) => `${gx(x).toFixed(1)},${gy(v).toFixed(1)}`).join(' '), fill: 'none', stroke: COLOR.c, 'stroke-width': 3 }, G2);
  el('line', { x1: gx0, y1: gy(q), x2: gx1, y2: gy(q), stroke: COLOR.b, 'stroke-width': 2, 'stroke-dasharray': '7 5' }, G2);
  const t1 = sym(el, COLOR.c, 'F', 'b', 17 * K, G2); set(t1, { x: gx(HX) - 20 * K, y: gy(fb(L)) + (q > fb(L) ? 24 : -10) * K });
  // F_g 이름은 F_b 선과 반대쪽에 둔다. 아래에 둘 자리가 그래프 칸 밖(가벼운 블록)이면 위에 둔다(가로축 숫자, 이름과 겹치지 않게).
  const yg = q > fb(L) || gy(q) + 24 * K > gy1 - 4 ? gy(q) - 10 * K : gy(q) + 24 * K;
  const t2 = sym(el, COLOR.b, 'F', 'g', 17 * K, G2); set(t2, { x: gx(HX) - 20 * K, y: yg });
  const hx = Math.max(0, Math.min(HX, st.h)), ny = gy(st.Fb);
  if (st.T > 0.05) {
    el('line', { x1: gx(hx), y1: ny, x2: gx(hx), y2: gy(q), stroke: '#555555', 'stroke-width': 1.5 }, G2);
    for (const yy of [ny, gy(q)]) el('line', { x1: gx(hx) - 5, y1: yy, x2: gx(hx) + 5, y2: yy, stroke: '#555555', 'stroke-width': 1.5 }, G2);
    const lab = el('text', { x: gx(hx) + 9, y: (ny + gy(q)) / 2 + fs * 0.35, 'font-size': fs, fill: '#333333', stroke: '#ffffff', 'stroke-width': 3, 'paint-order': 'stroke' }, G2);
    lab.textContent = '겉보기 무게';
    if (gx(hx) + 9 + 6 * fs > gx1) { lab.setAttribute('x', gx(hx) - 9); lab.setAttribute('text-anchor', 'end'); }
  }
  el('circle', { cx: gx(hx), cy: ny, r: 6 * Math.sqrt(K), fill: COLOR.c, stroke: '#ffffff', 'stroke-width': 1.5 }, G2);
  if (u() > uLimit() + 1e-9) $('u').value = uLimit();   // 떠 있는 블록 위로 저울을 더 내리지 않는다
  $('uval').innerHTML = tex(`${fmt(u(), 1)}\\ \\mathrm{cm}`);
  $('mval').innerHTML = tex(`${fmt(m(), 2)}\\ \\mathrm{kg}`);
  readout();
}

// 읽기 칸. 부력(빨간 식), 중력, 겉보기 무게(저울 눈금).
function readout() {
  const st = state();
  $('Fbval').innerHTML = tex(`\\textcolor{#840025}{F_b = m_f g = ${fmt(st.Fb, 2)}\\ \\mathrm{N}}`);
  $('Fgval').innerHTML = tex(`F_g = mg = ${fmt(st.Fg, 2)}\\ \\mathrm{N}`);
  $('Tval').innerHTML = `겉보기 무게 ${tex(`T = ${fmt(st.T, 2)}\\ \\mathrm{N}`)}`;
}

for (const id of ['u', 'm']) $(id).addEventListener('input', draw);
$('press').addEventListener('change', draw);
