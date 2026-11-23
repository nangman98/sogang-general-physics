// 6장 "마찰력" 시뮬레이션(공용 틀 core/simshell.js). 콘크리트 바닥 위에 멈춰 있는 나무 상자(질량 m)를 왼쪽에서 수평 힘 F로 민다.
// 바닥이 상자를 떠받치는 수직항력은 F_N = mg이고 정지 마찰력의 최댓값은 f_s,max = μ_s F_N (6.1.1)이다.
// 상자가 멈춰 있는 동안 정지 마찰력 f_s는 F와 크기가 같고 방향이 반대다. F가 f_s,max를 넘으면 상자가 미끄러지기 시작하고
// 마찰력은 운동 마찰력 f_k = μ_k F_N (6.1.2)로 줄어 미끄러지는 동안 일정하다. 미끄러지던 상자가 멈추면 다시 정지 마찰력이 된다.
// 왼쪽 장면은 바닥 위 상자와 F(주황), 바닥이 상자 밑면에 주는 마찰력 f(진한 빨강), 상자의 속도 v(파랑) 화살표다.
// 바닥에는 f 화살표 끝이 f_s,max, f_k일 때 오는 자리에 점선 눈금을 긋는다. 화면은 상자를 따라가고 바닥 이음매(1 m마다)가 지나간다.
// 오른쪽은 같은 시간축의 F·f-t, v-t 그래프이고 F·f 칸에 f_s,max, f_k 높이의 점선을 긋는다(교재 그림 6.1.1g처럼 f가 F를 따라 커지다 떨어진다).
// F는 slider나 F 화살표 꼬리의 손잡이로 바꾼다(0.5 N 단위). 재생 중에 바꿔도 멈추지 않고, 멈춰 있을 때 손잡이를 잡으면 재생이 시작된다.
// μ_k는 μ_s보다 크지 않게 맞춘다(교재 6.1, 보통 f_k가 f_s,max보다 작다). m, μ_s, μ_k를 바꾸면 처음으로 돌아간다.
// 힘 화살표는 30 N이 ARROW px이다. 상자·화살표·글자는 장면 높이에 맞춰 함께 키운다(배율 K).
// 한 프레임 안에서 F가 일정하므로 가속도도 일정하다. 감속하던 상자가 멈추는 시각은 따로 풀어 그 자리에서 멈춘다(forces.js slide).
import { frictionAt, slide } from './forces.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, timeGraphs, bigArrow, span, qty } from '../../core/simshell.js';
import { paints, crate, sym, gsub, panel, guide } from './scenery.js';

const T_END = 10, F_MAX = 30, PXM = 50;   // PXM은 배율 1에서 1 m의 화면 길이(px), 바닥 이음매 간격이다
const MAX = 's,<tspan font-style="normal">max</tspan>';   // f_s,max의 아래 첨자. max는 바로 쓴다
const $ = id => document.getElementById(id);
const F = () => Number($('F').value), m = () => Number($('m').value), mus = () => Number($('mus').value), muk = () => Number($('muk').value);
const side = () => (40 + 18 * Math.cbrt(m())) * (S?.K ?? 1);   // 상자 한 변(px). 배율 1에서 1 kg 58 px, 3 kg 66 px
let t = 0, x = 0, v = 0, hist = [{ t: 0, F: 0, f: 0, v: 0 }], grab = false;
const R = { f: [0, 20], v: [0, 5] };
let S = null, GR = null;   // 장면과 그래프. 화면 크기가 바뀌면 stage가 다시 만든다.

stage($('scene'), k => {
  const { el, set, w, h } = k;
  const K = Math.max(1, Math.min(1.8, h / 240)), GY = h - 52 * K;
  const ARROW = Math.min(0.37 * w, 130 * K), XL = 14 + 30 * K + ARROW;   // XL은 상자 왼쪽 면. 왼쪽에 가장 긴 F 화살표와 이름이 들어간다
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: GY, fill: 'url(#sky6)' });
  el('rect', { x: 0, y: GY, width: w, height: h - GY, fill: 'url(#slab6)' });
  const grit = el('rect', { x: -30, y: GY, width: w + 60, height: h - GY, fill: 'url(#grit6)' });
  const seams = el('g');
  el('line', { x1: 0, y1: GY, x2: w, y2: GY, stroke: '#6f675b', 'stroke-width': 2.5 });
  // 마찰력 눈금. f 화살표 끝이 f_s,max(진한 빨강), f_k(회색)일 때 오는 자리.
  const tick = c => el('line', { y1: GY + 2, y2: GY + 14 * K, stroke: c, 'stroke-width': 2, 'stroke-dasharray': '4 3' });
  const ts = Math.round(17 * Math.sqrt(K));
  S = { el, set, toSvg: k.toSvg, K, w, h, GY, KF: ARROW / F_MAX, XL, PX: PXM * K, grit, seams, crate: el('g'),
    tk: { s: tick(COLOR.c), k: tick('#5d5d5d') },
    tl: { s: sym(k, COLOR.c, 'f', MAX, ts), k: sym(k, '#5d5d5d', 'f', 'k', ts) },
    AR: { f: bigArrow(k, COLOR.c, { bw: 8 * K, hl: 18 * K, hw: 22 * K }), F: bigArrow(k, COLOR.b, { bw: 8 * K, hl: 18 * K, hw: 22 * K }),
      v: bigArrow(k, COLOR.vel, { bw: 6 * K, hl: 15 * K, hw: 18 * K }) },
    LB: { f: sym(k, COLOR.c, 'f', '', 20 * K), F: sym(k, COLOR.b, 'F', '', 20 * K), v: sym(k, COLOR.vel, 'v', '', 20 * K) } };
  S.LB.f.setAttribute('text-anchor', 'end'); S.LB.F.setAttribute('text-anchor', 'end'); S.LB.v.setAttribute('text-anchor', 'start');
  // F 화살표 꼬리 손잡이. 누르면 장면 svg가 포인터를 잡아, 끄는 동안 장면을 다시 그려도 끌기가 이어진다.
  S.grip = el('circle', { r: 9 * K, fill: '#ffffff', 'fill-opacity': 0.35, stroke: COLOR.b, 'stroke-width': 3, style: 'cursor: ew-resize' });
  S.grip.addEventListener('pointerdown', ev => {
    ev.preventDefault(); grab = true; $('scene').setPointerCapture(ev.pointerId);
    if (!ck.running) ck.start();
  });
  drawCrate(); draw();
});
// 끄는 동안 F는 손잡이와 상자 왼쪽 면 사이 거리로 정한다(0.5 N 단위).
$('scene').addEventListener('pointermove', ev => {
  if (!grab || !S) return;
  const f = Math.max(0, Math.min(F_MAX, Math.round((S.XL - S.toSvg(ev).x) / S.KF * 2) / 2));
  if (f !== F()) { $('F').value = f; $('F').dispatchEvent(new Event('input')); }
});
for (const e of ['pointerup', 'pointercancel']) $('scene').addEventListener(e, () => { grab = false; });

stage($('graphs'), k => {
  const it = s => `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em"${s}</tspan>`;
  GR = timeGraphs(k, { x: 0, y: 0, w: k.w, h: k.h, tEnd: T_END, panels: [
    { key: 'f', name: `${it(` fill="${COLOR.b}">F`)}<tspan fill="${COLOR.ink}">, </tspan>${it('>f')} <tspan fill="${COLOR.ink}">(N)</tspan>`, color: COLOR.c },
    { key: 'v', name: qty('v', 'm/s'), color: COLOR.vel },
  ] });
  GR.k = k;
  // F 선은 f 선 아래에 굵게 깐다. 멈춰 있는 동안 두 선이 겹쳐도 둘 다 보인다.
  GR.Fline = k.el('polyline', { fill: 'none', stroke: COLOR.b, 'stroke-width': 6, 'stroke-linejoin': 'round', 'stroke-opacity': 0.75 });
  GR.Fline.parentNode.insertBefore(GR.Fline, GR.Fline.parentNode.querySelector('polyline'));
  const g = panel({ w: k.w, h: k.h, n: 2, i: 0, tEnd: T_END }, 0, 1);
  GR.gs = guide(k, COLOR.c, gsub('f', MAX), g);
  GR.gk = guide(k, '#5d5d5d', gsub('f', 'k'), g, true);
  for (const key in R) GR.range(key, ...R[key]);
  draw();
});

function drawCrate() {
  if (!S) return;
  crate(S.el, S.crate, side(), `${fmt(m())} kg`, 13 * S.K);
}

// 지금의 F가 끝까지 유지될 때 남은 시간 동안 v가 지나는 구간과, F·f·f_s,max를 담는 구간으로 축을 정한다. fresh가 아니면 좁히지 않는다.
function setRanges(fresh) {
  const s = frictionAt(F(), m(), mus(), muk(), v), rest = T_END - t;
  const vEnd = s.sliding && s.a > 0 ? v + s.a * rest : v;
  const fTop = Math.max(F(), s.fsMax, ...hist.map(p => Math.max(p.F, p.f)));
  const want = { f: span(0, fTop), v: span(0, Math.max(vEnd, ...hist.map(p => p.v))) };
  for (const key in R) {
    const r = fresh ? want[key] : [Math.min(R[key][0], want[key][0]), Math.max(R[key][1], want[key][1])];
    if (r[0] !== R[key][0] || r[1] !== R[key][1]) { R[key] = r; GR?.range(key, ...r); }
  }
}

function draw() {
  if (!S || !GR) return;
  const st = frictionAt(F(), m(), mus(), muk(), v), { K, KF, XL, GY, PX, el, set } = S, s = side(), show = (e, on) => { e.style.display = on ? '' : 'none'; };
  // 바닥 이음매와 모래알 무늬. 상자가 x만큼 움직이면 바닥이 그만큼 왼쪽으로 지나간다.
  S.seams.replaceChildren();
  const XC = XL + s / 2;
  for (let n = Math.floor(x - XC / PX) - 1; n <= Math.ceil(x + (S.w - XC) / PX) + 1; n++) {
    const X = XC + (n - x) * PX;
    el('line', { x1: X, y1: GY, x2: X - 10 * K, y2: S.h, stroke: '#9d958a', 'stroke-width': 1.5 }, S.seams);
  }
  S.grit.setAttribute('transform', `translate(${(-((x * PX) % 23)).toFixed(1)},0)`);
  set(S.crate, { transform: `translate(${XL.toFixed(1)},${(GY - s).toFixed(1)})` });
  // 미는 힘 F(꼬리 손잡이, 머리가 상자 왼쪽 면)와 바닥이 밑면에 주는 마찰력 f(상자 밑 모서리에서 왼쪽으로).
  const yF = GY - 0.5 * s, yf = GY - 5.5 * K, tail = XL - F() * KF, head = XL - st.f * KF;
  S.AR.F.set(tail, yF, XL, yF);
  set(S.grip, { cx: tail, cy: yF });
  set(S.LB.F, { x: tail - 13 * K, y: yF + 7 * K });
  S.AR.f.set(XL, yf, head, yf);
  set(S.LB.f, { x: head - 8 * K, y: yf + 6 * K }); show(S.LB.f, st.f * KF >= 1);
  for (const [key, val, row] of [['s', st.fsMax, 30], ['k', st.fk, 47]]) {
    const X = XL - val * KF;
    set(S.tk[key], { x1: X, x2: X }); set(S.tl[key], { x: X, y: GY + row * K });
  }
  // 상자의 속도 v. 상자 위에서 오른쪽으로, 축 구간 끝값이 100K px.
  const yv = GY - s - 24 * K, len = 100 * K * v / R.v[1];
  S.AR.v.set(XC, yv, XC + len, yv);
  set(S.LB.v, { x: XC + len + 8 * K, y: yv + 7 * K }); show(S.LB.v, len >= 1);
  // F와 f는 프레임마다 일정했으므로 계단으로 잇는다. 시작 전에는 지금 값 한 점이다.
  const steps = key => hist.length > 1 ? hist.slice(1).flatMap((p, i) => [[hist[i].t, p[key]], [p.t, p[key]]]) : [[0, key === 'F' ? F() : st.f]];
  GR.draw({ f: steps('f'), v: hist.map(p => [p.t, p.v]) }, t);
  const g = panel({ w: GR.k.w, h: GR.k.h, n: 2, i: 0, tEnd: T_END }, ...R.f);
  GR.Fline.setAttribute('points', steps('F').map(([u, q]) => `${g.gx(u).toFixed(1)},${g.gy(q).toFixed(1)}`).join(' '));
  GR.gs.set(g.gy(st.fsMax)); GR.gk.set(g.gy(st.fk));
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('Fval').innerHTML = tex(`${fmt(F())}\\ \\mathrm{N}`);
  $('mval').innerHTML = tex(`${fmt(m())}\\ \\mathrm{kg}`);
  $('musval').innerHTML = tex(fmt(mus(), 2));
  $('mukval').innerHTML = tex(fmt(muk(), 2));
  $('smax').innerHTML = tex(`\\textcolor{#840025}{f_{s,\\max} = ${fmt(st.fsMax, 2)}\\ \\mathrm{N}}`);
  $('nval').innerHTML = tex(`F_N = mg = ${fmt(st.FN, 2)}\\ \\mathrm{N}`);
  $('fval').innerHTML = tex(`f_${st.sliding ? 'k' : 's'} = ${fmt(st.f, 2)}\\ \\mathrm{N}`);
}

function reset() {
  t = 0; x = 0; v = 0;
  hist = [{ t: 0, F: F(), f: frictionAt(F(), m(), mus(), muk(), 0).f, v: 0 }];
  setRanges(true); draw();
}
const ck = clock({
  step(dt) {
    dt = Math.min(dt, T_END - t);
    for (const p of slide(x, v, F(), m(), mus(), muk(), dt)) { t += p.h; x = p.x; v = p.v; hist.push({ t, F: F(), f: p.f, v }); }
    if (T_END - t < 1e-9) t = T_END;
    draw();
    return t < T_END;
  },
  reset,
  ended: () => t >= T_END,
});
$('F').addEventListener('input', () => {
  if (t >= T_END) return reset();
  if (t === 0) hist[0] = { t: 0, F: F(), f: frictionAt(F(), m(), mus(), muk(), 0).f, v: 0 };
  setRanges(t === 0 && !ck.running); draw();
});
$('m').addEventListener('input', () => { ck.stop(); drawCrate(); reset(); });
// μ_k ≤ μ_s를 지킨다. μ_s를 μ_k 아래로 내리면 μ_k도 함께 내려가고, μ_k는 μ_s 위로 올라가지 않는다.
$('mus').addEventListener('input', () => { if (muk() > mus()) $('muk').value = mus(); ck.stop(); reset(); });
$('muk').addEventListener('input', () => { if (muk() > mus()) $('muk').value = mus(); ck.stop(); reset(); });
reset();
