// 28장 "전류가 흐르는 도선이 받는 자기력" 시뮬레이션(측정 도우미 lab.js, 계산 magnet.js, 2026-12-08 고침).
// 학생이 알아내는 것: 도선이 받는 힘은 전류 i, 자기장 속 도선 길이 L, 자기장 B에 각각 비례하고(28.6.3), 도선이 B와 나란하면 0이다.
// 장면(앞에서 본 전류 천칭): 천장 받침에 건 용수철 저울에 ㄷ자 구리 도선 틀을 매달고, 틀의 아래 가로 도선(길이 L)이 자석 극면 앞의
// 자기장 영역(B는 종이에서 나오는 쪽, 분홍 ⊙)에 놓인다. 가로 도선의 전류는 i > 0이면 오른쪽으로 흐르고 F = iL × B는 아래쪽이다.
// 세로 도선 두 가닥은 자기장 영역 밖이다. 자석은 세로축 둘레로 돌릴 수 있고 도선과 B 사이 각 ϕ는 오른쪽 위 "위에서 본 모습"에 보인다.
// 틀(질량 50.0 g)은 용수철(k = 20.0 N/m)에 매달려 감쇠 진동하다 멈추고, 저울 눈금은 전류가 0일 때를 0으로 맞춘 용수철 힘의 변화
// F = k × (늘어난 길이의 변화)다(아래로 당기면 +). 그래서 값을 바꾸면 바늘이 흔들리다 자리를 잡는다.
// "기록"은 연속 기록이다. 켜 두면 0.3 s마다 (가로축 값, 저울 F)를 오른쪽 그래프에 찍는다(이미 찍은 설정은 건너뛴다). 가로축은 i, L, B, ϕ 가운데 고르고, 나머지 셋이 지금과 같은 점은 채운다.
// 기준선은 F_B = iLB sin ϕ (28.6.3)를 가로축의 함수로 그린 것이다(체크로 켬, 처음에 꺼 둠). ↺는 기록을 지우고 처음 설정으로 돌린다.
// (2026-12-09) 바늘이 흔들리는 동안(속력이나 알짜힘이 남아 있는 동안)은 점을 찍지 않고, 기록이 켜져 있으면 이유를 적는다.
import { sinD, cosD } from './magnet.js';
import { tex } from '../../core/simkit.js';
import { stage, bigArrow } from '../../core/simshell.js';
import { scaleOf, BFLD, VEL, FORCE, INK } from './view.js';
import { autoRecord } from '../../core/autorec.js';
import { num, numTxt, numShort, upTo, halo, italic, recPlot, legend, readoutBox, GREEN, MONO } from './lab.js';

const START = { i: 5, L: 8, B: 0.5, phi: 90, axis: 'i' }, MASS = 0.05, KSP = 20, ZETA = 0.12;
const AX = { i: { min: -10, max: 10, name: `${italic('i')} (A)` }, L: { min: 0, max: 10, name: `${italic('L')} (cm)` }, B: { min: 0, max: 1, name: `${italic('B')} (T)` }, phi: { min: 0, max: 180, name: `${italic('ϕ')} (°)` } };
const $ = id => document.getElementById(id);
const val = id => Number($(id).value), now = () => ({ i: val('i'), L: val('L'), B: val('B'), phi: val('phi') });
const Fof = c => c.i * (c.L / 100) * c.B * sinD(c.phi);   // 아래쪽 +
let S = null, G = null, y = Fof(now()) / KSP, vy = 0, recs = [], last = 0;   // y: 용수철이 늘어난 길이의 변화(m), 아래 +

const reading = () => KSP * y;
// 바늘이 멈췄는가. 틀의 속력과 알짜힘(용수철 힘과 자기력의 차)이 저울 눈금으로 읽히지 않을 만큼 작아야 한다.
const settled = () => Math.abs(vy) * KSP < 2e-3 && Math.abs(Fof(now()) - KSP * y) < 2e-3;
const rad = d => d * Math.PI / 180;

fill();
stage($('scene'), k => {
  const { el, w, h } = k, K = scaleOf(w, h), q = Math.sqrt(K), rb = readoutBox($('scene'));
  el('defs').innerHTML = `<linearGradient id="wall28w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9eef4"/><stop offset="1" stop-color="#f7f9fb"/></linearGradient>
    <linearGradient id="pole28w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d3d8de"/><stop offset="1" stop-color="#8f99a3"/></linearGradient>
    <linearGradient id="body28w" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c84a3c"/><stop offset="0.5" stop-color="#e98377"/><stop offset="1" stop-color="#a5362b"/></linearGradient>
    <linearGradient id="tube28w" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b7bfc6"/><stop offset="0.5" stop-color="#f1f3f5"/><stop offset="1" stop-color="#99a2aa"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#wall28w)' });
  // 기준 크기. 가로 도선 10 cm가 W10 px, 용수철 1 cm가 U px
  // 좁은 화면(2026-12-18)은 장치를 가운데에 두고 읽기 칸 아래부터 그린다(예전에는 읽기 칸 오른쪽에 두어 장치 오른쪽이 잘렸다).
  const nar = w < 500, off = nar ? rb.y + rb.height + 6 : 0, Hh = h - off;
  const cx = nar ? 0.5 * w : Math.max(rb.x + rb.width + 0.2 * w, 0.52 * w), W10 = Math.min(0.42 * w, 300 * q), U = 0.022 * Hh;
  const top = off + 14 * q, yHang = top + 0.36 * Hh, yBot = h - 0.17 * Hh;
  // 천장 받침과 저울 몸통(투명한 관 속 용수철과 바늘), 눈금
  el('rect', { x: cx - 70 * q, y: off, width: 140 * q, height: 14 * q, fill: '#6c737a' });
  const tw = 34 * q, ty0 = top + 4, ty1 = yHang - 6 * q;
  el('rect', { x: cx - tw / 2, y: ty0, width: tw, height: ty1 - ty0, rx: 6, fill: 'url(#tube28w)', stroke: '#5f666d', 'stroke-width': 1.2 });
  const sc = el('g');
  S = { k, el, K, q, cx, W10, U, top, yHang, yBot, ty0, ty1, tw, sc };
  // 눈금(저울 관 오른쪽, N). 바늘 0은 전류 0일 때 자리
  S.y0 = ty0 + 0.55 * (ty1 - ty0);
  const perN = U * 100 / KSP;   // 1 N에 늘어나는 길이(px)
  for (let f = -1.2; f <= 1.2 + 1e-9; f += 0.1) {
    const Y = S.y0 + f * perN; if (Y < ty0 + 6 || Y > ty1 - 4) continue;
    const big = Math.abs(f * 2 - Math.round(f * 2)) < 1e-6;
    el('line', { x1: cx + tw / 2, x2: cx + tw / 2 + (big ? 12 : 6) * q, y1: Y, y2: Y, stroke: INK, 'stroke-width': 1 }, sc);
    if (big) el('text', { x: cx + tw / 2 + 15 * q, y: Y + 4 * q, 'font-size': 11 * q, fill: '#333333' }, sc).textContent = numShort(+f.toFixed(1)).replace('-', '−');
  }
  el('text', { x: cx + tw / 2 + 15 * q, y: ty0 + 2 * q, 'font-size': 11 * q, fill: '#333333' }, sc).textContent = 'N';
  halo(el('text', { x: cx - tw / 2 - 8 * q, y: ty1 - 6 * q, 'text-anchor': 'end', 'font-size': 13 * q, fill: '#333333' }), 3).textContent = '용수철 저울';   // 관 아래쪽 왼편(읽기 칸 아래)
  S.spring = el('polyline', { fill: 'none', stroke: '#5a6068', 'stroke-width': 2.2 * q, 'stroke-linejoin': 'round' });
  S.needle = el('path', { fill: '#D55E00', stroke: '#000000', 'stroke-width': 0.8 });
  // 자석(극면과 몸통). 극면 너비 12 cm, 가로 도선 둘레
  const pw = W10 * 1.2, ph = 0.2 * Hh;
  el('rect', { x: cx - pw / 2 - 24 * q, y: yBot - ph / 2 - 10 * q, width: pw + 48 * q, height: ph + 20 * q, rx: 10, fill: 'url(#body28w)', stroke: '#5a1d16', 'stroke-width': 1.2 });
  el('rect', { x: cx - pw / 2, y: yBot - ph / 2, width: pw, height: ph, rx: 4, fill: 'url(#pole28w)', stroke: '#4b5258', 'stroke-width': 1 });
  S.marks = el('g'); S.pw = pw; S.ph = ph;
  S.lbB = halo(el('text', { x: cx + pw / 2 - 8 * q, y: yBot - ph / 2 + 20 * q, 'text-anchor': 'end', 'font-size': 20 * q, 'font-weight': 700, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: BFLD }), 3);
  S.lbB.textContent = 'B';
  S.frame = el('g'); S.I = bigArrow(k, VEL, { bw: 5 * q, hl: 12 * q, hw: 15 * q }); S.F = bigArrow(k, FORCE, { bw: 7 * q, hl: 16 * q, hw: 20 * q });
  S.li = halo(el('text', { 'font-size': 20 * q, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: VEL, 'text-anchor': 'middle' }), 3); S.li.textContent = 'i';
  S.lF = halo(el('text', { 'font-size': 20 * q, 'font-weight': 700, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: FORCE }), 3);
  S.lF.innerHTML = 'F<tspan font-size="0.7em" dy="0.3em">B</tspan>';
  S.lL = halo(el('text', { 'font-size': 16 * q, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: INK, 'text-anchor': 'middle' }), 3);
  // 위에서 본 모습(오른쪽 위): 가로 도선과 B 방향
  const r0 = Math.min(56 * q, 0.12 * w), ix = w - r0 - 14 * q, iy = (nar ? off : 0) + r0 + 34 * q;
  el('circle', { cx: ix, cy: iy, r: r0 + 8 * q, fill: '#ffffff', stroke: '#c5c5c5' });
  el('text', { x: ix, y: iy - r0 - 14 * q, 'text-anchor': 'middle', 'font-size': 12 * q, fill: '#444444' }).textContent = '위에서 본 모습';
  el('line', { x1: ix - r0 * 0.8, x2: ix + r0 * 0.8, y1: iy, y2: iy, stroke: '#b26a2a', 'stroke-width': 4 * q, 'stroke-linecap': 'round' });
  S.top = { ix, iy, r0, B: bigArrow(k, BFLD, { bw: 4 * q, hl: 11 * q, hw: 13 * q }), arc: el('path', { fill: 'none', stroke: INK, 'stroke-width': 1.3 }),
    phi: halo(el('text', { 'font-size': 15 * q, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: INK, 'text-anchor': 'middle' }), 3) };
  S.top.phi.textContent = 'ϕ';
  draw();
});

stage($('graphs'), k => {
  const { w, h } = k, T = 54;
  G = { k, P: recPlot(k, { L: 70, T, R: w - 18, B: h - 50, xname: '', yname: `저울 ${italic('F')} (N)`, id: 'clip28w' }) };
  legend(k, w - 18, T - 32, [{ kind: 'now', text: '지금' }, { kind: 'dot', text: '기록' }]);
  G.refKey = legend(k, w - 148, T - 32, [{ kind: 'line', color: GREEN, text: `${italic('i')}${italic('L')}${italic('B')} sin ${italic('ϕ')} (28.6.3)` }]);
  drawGraph();
});

function drawGraph() {
  if (!G) return;
  const ax = $('axis').value, A = AX[ax], c = now();
  G.P.xn.innerHTML = A.name;
  const others = d => Object.keys(c).every(key => key === ax || d[key] === c[key]);
  const f = x => Fof({ ...c, [ax]: x });
  let ext = Math.max(Math.abs(f(A.min)), Math.abs(f(A.max)), Math.abs(f((A.min + A.max) / 2)), ...recs.map(d => Math.abs(d.F)), Math.abs(reading()), 0.05);
  const top = upTo(ext * 1.1), neg = Math.min(f(A.min), f(A.max), reading(), ...recs.map(d => d.F)) < -1e-9;
  const on = $('ref').checked;
  G.refKey.style.display = on ? '' : 'none';
  G.P.draw({ xr: [A.min, A.max], yr: [neg ? -top : 0, top], curves: on ? [{ f, color: GREEN }] : [],
    pts: recs.map(d => ({ x: d[ax], y: d.F, on: others(d) })), cur: { x: c[ax], y: reading() } });
}

function fill() {
  $('Fval').innerHTML = `저울 ${tex(`\\textcolor{#840025}{F = ${num(reading(), true)}\\ \\mathrm{N}}`)}`;
  $('iv').innerHTML = tex(`${num(val('i'))}\\ \\mathrm{A}`);
  $('Lv').innerHTML = tex(`${num(val('L'))}\\ \\mathrm{cm}`);
  $('Bv').innerHTML = tex(`${num(val('B'))}\\ \\mathrm{T}`);
  $('phiv').innerHTML = tex(`${val('phi')}^\\circ`);
}

function draw() {
  fill(); drawGraph();
  if (!S) return;
  const { el, q, cx, W10, U, ty0, yHang, yBot, frame } = S, c = now(), dyp = y * 100 * U;
  // 용수철과 바늘
  const yEnd = S.y0 + dyp, n = 16, pts = [[cx, ty0 + 2]];
  for (let j = 1; j < n; j++) pts.push([cx + (j % 2 ? -1 : 1) * 9 * q, ty0 + 8 + (yEnd - ty0 - 14) * j / n]);
  pts.push([cx, yEnd - 4], [cx, yEnd]);
  S.spring.setAttribute('points', pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' '));
  S.needle.setAttribute('d', `M${cx - 6 * q},${yEnd} L${cx + S.tw / 2 + 10 * q},${yEnd - 3 * q} L${cx + S.tw / 2 + 10 * q},${yEnd + 3 * q} Z`);
  // 도선 틀(늘어난 만큼 내려간다)
  frame.replaceChildren();
  const yt = yHang + dyp, yb = yBot + dyp, half = W10 * c.L / 20;
  const cu = d => { el('path', { d, fill: 'none', stroke: '#6b4520', 'stroke-width': 6 * q, 'stroke-linejoin': 'round' }, frame); el('path', { d, fill: 'none', stroke: '#c8823f', 'stroke-width': 4 * q, 'stroke-linejoin': 'round' }, frame); };
  el('line', { x1: cx, y1: S.y0 + dyp, x2: cx, y2: yt, stroke: '#5a6068', 'stroke-width': 2 * q }, frame);
  el('rect', { x: cx - Math.max(half, 30 * q) - 6 * q, y: yt - 5 * q, width: 2 * Math.max(half, 30 * q) + 12 * q, height: 10 * q, rx: 3, fill: '#e8e2d2', stroke: '#6f6650' }, frame);   // 절연 막대
  cu(`M${cx - half},${yt + 5 * q} V${yb} H${cx + half} V${yt + 5 * q}`);
  for (const s of [-1, 1]) el('path', { d: `M${cx + s * half},${yt + 5 * q} q${s * 30 * q},${-30 * q} ${s * 70 * q},${-20 * q}`, fill: 'none', stroke: s < 0 ? '#D55E00' : '#000000', 'stroke-width': 1.8 * q }, frame);   // 전원으로 가는 가는 선
  // 자기장 표시. sin ϕ가 0이 아니면 ⊙(앞으로 나오는 성분)
  S.marks.replaceChildren();
  const sn = sinD(c.phi), nx = 6, ny = 3;
  for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
    const X = cx - S.pw / 2 + S.pw * (a + 0.5) / nx, Y = yBot - S.ph / 2 + S.ph * (b + 0.5) / ny, r = 6 * q, op = c.B > 0 ? 0.25 + 0.6 * Math.abs(sn) : 0.15;
    el('circle', { cx: X, cy: Y, r, fill: 'none', stroke: BFLD, 'stroke-width': 1.6, 'stroke-opacity': op }, S.marks);
    if (sn >= 0) el('circle', { cx: X, cy: Y, r: 1.8 * q, fill: BFLD, 'fill-opacity': op }, S.marks);
    else el('path', { d: `M${X - r * 0.6},${Y - r * 0.6} L${X + r * 0.6},${Y + r * 0.6} M${X + r * 0.6},${Y - r * 0.6} L${X - r * 0.6},${Y + r * 0.6}`, stroke: BFLD, 'stroke-width': 1.4, 'stroke-opacity': op }, S.marks);
  }
  // 전류와 힘 화살표
  // 전류 화살표는 가로 도선 아래 왼쪽 절반, 힘 화살표는 오른쪽 절반에서 나온다. i 이름은 전류 화살표 왼쪽 끝 밖.
  const ic = cx - half * 0.5, al = Math.min(half * 0.7, 50 * q) * Math.sign(c.i);
  S.I.set(ic - al / 2, yb + 16 * q, ic + al / 2, yb + 16 * q);
  S.li.setAttribute('x', ic - Math.abs(al) / 2 - 12 * q); S.li.setAttribute('y', yb + 22 * q); S.li.style.display = c.i && c.L ? '' : 'none';
  if (!c.L) S.I.g.style.display = 'none';
  const F = Fof(c), fl = Math.max(-100 * q, Math.min(100 * q, F * 140 * q));
  S.F.set(cx + half * 0.5, yb, cx + half * 0.5, yb + fl);
  S.lF.setAttribute('x', cx + Math.max(half * 0.5 + 12 * q, 18 * q)); S.lF.setAttribute('y', yb + fl / 2 + 6 * q); S.lF.style.display = Math.abs(fl) > 12 * q ? '' : 'none';
  S.lL.textContent = 'L'; S.lL.setAttribute('x', cx - half * 0.5); S.lL.setAttribute('y', yb - 8 * q); S.lL.style.display = c.L >= 3 ? '' : 'none';
  // 위에서 본 모습: B는 도선(가로)과 ϕ를 이룬다
  const T = S.top, bl = T.r0 * 0.85 * (c.B > 0 ? 1 : 0), pr = rad(c.phi);
  T.B.set(T.ix, T.iy, T.ix + bl * Math.cos(pr), T.iy + bl * Math.sin(pr));
  const ra = T.r0 * 0.35, ap = [];
  for (let j = 0; j <= 20; j++) ap.push(`${(T.ix + ra * Math.cos(pr * j / 20)).toFixed(1)},${(T.iy + ra * Math.sin(pr * j / 20)).toFixed(1)}`);
  T.arc.setAttribute('d', 'M' + ap.join(' L')); T.arc.style.display = c.phi > 3 && c.B > 0 ? '' : 'none';
  T.phi.setAttribute('x', T.ix + (ra + 11 * q) * Math.cos(pr / 2)); T.phi.setAttribute('y', T.iy + (ra + 11 * q) * Math.sin(pr / 2) + 5 * q);
  T.phi.style.display = T.arc.style.display;
}
// 용수철 운동. 아래 + 방향 m y'' = F − k y − c y'. 화면 시간 그대로 진행한다(작은 걸음).
function tick(t) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
  const F = Fof(now()), w0 = Math.sqrt(KSP / MASS), c = 2 * ZETA * w0 * MASS;
  const before = [y, vy];
  for (let j = 0; j < 10; j++) { const a = (F - KSP * y - c * vy) / MASS; vy += a * dt / 10; y += vy * dt / 10; }
  if (Math.abs(F - KSP * y) < 1e-6 && Math.abs(vy) < 1e-6) { y = F / KSP; vy = 0; }
  if (before[0] !== y || before[1] !== vy) draw();
  requestAnimationFrame(tick);
}
requestAnimationFrame(t => { last = t; tick(t); });

$('reset').addEventListener('click', () => { for (const key in START) $(key).value = START[key]; $('ref').checked = false; recs = []; y = Fof(now()) / KSP; vy = 0; draw(); });
for (const id of ['i', 'L', 'B', 'phi']) $(id).addEventListener('input', draw);
$('axis').addEventListener('change', drawGraph);
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 바늘이 멈춰 있는 동안 0.3 s마다 지금 설정을 찍는다. 이미 찍은 설정은 건너뛰므로 가만히 있으면 점이 늘지 않는다.
autoRecord({ every: 0.3, ready: () => (settled() ? '' : '바늘이 멈춘 뒤 기록됨'), take() {
  const c = now();
  if (recs.some(d => d.i === c.i && d.L === c.L && d.B === c.B && d.phi === c.phi)) return false;
  recs.push({ ...c, F: reading() }); if (recs.length > 120) recs.shift();
  drawGraph(); return true;
} });
