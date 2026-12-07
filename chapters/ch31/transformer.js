// 31장 "변압기" 시뮬레이션(공용 틀 core/simshell.js). 이상적인 변압기(교재 그림 31.6.1). 철심 왼쪽 기둥에 N_p바퀴 감은 1차 코일을 60 Hz 교류 발전기에,
// 오른쪽 기둥에 N_s바퀴 감은 2차 코일을 스위치 S를 거쳐 부하 저항 R에 잇는다. V_p, V_s, I_p, I_s는 진폭이고 v_p = V_p sin ωt, v_s = V_s sin ωt,
// i_p = I_p sin ωt, i_s = I_s sin ωt로 그린다(이상적인 변압기와 저항 부하, 교재처럼 자화 전류는 무시).
// 계산은 ac.js의 transformer(31.6.3, 31.6.4, 31.6.6)다. 철심 속 선속 Φ_B는 v_p = N_p dΦ_B/dt에서 −cos ωt에 비례하고 위아래 기둥의 분홍 화살표로 보인다.
// 코일은 40바퀴를 한 번으로 그리고(높이가 감은 수에 비례) 코일 위끝 손잡이를 위아래로 끌면 감은 수가 바뀐다. 발전기 옆에 R_eq를 적는다. 스위치를 누르면 열리고 닫힌다.
// 오른쪽은 같은 시간축의 v-t(실선 v_p, 점선 v_s), i-t(실선 i_p, 점선 i_s) 그래프이고 창 폭 50 ms(세 주기)를 다 쓰면 다음 창으로 넘긴다.
import { transformer } from './ac.js';
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow, span } from '../../core/simshell.js';
import { paints, wire, resistor, generator, sym, sub, halo, num, numText, scope, clamp, dragger, setSlider, BFLD, CUR, VOLT, SERIF, it } from './scenery.js';

const F = 60, W = 2 * Math.PI * F, WIN = 0.05, PER = 40;
const $ = id => document.getElementById(id);
const par = () => ({ Np: +$('Np').value, Ns: +$('Ns').value, Vp: +$('Vp').value, R: +$('R').value, S: $('S').checked });
const drag = dragger($('scene'));
let t = 0, S = null, G = null;

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h / 330, w / 640), 0.85, 1.5), q = Math.sqrt(K);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  const card = document.querySelector('.readout'), cardR = card.offsetLeft + card.offsetWidth;
  // 왼쪽부터 발전기(카드 오른쪽), 철심, 스위치와 부하 저항. 두 회로의 위아래 도선은 yA, yB 높이로 지난다
  const tk = 34 * K, gr = 28 * K, gx = Math.max(cardR + 36 * K, 0.06 * w + gr), cx0 = gx + gr + 58 * K;
  const cx1 = Math.min(cx0 + Math.max(0.32 * w, 220 * K), w - 132 * K), cy0 = 18 * K, cy1 = h - 18 * K;
  const top = cy0 + tk + 8 * K, bot = cy1 - tk - 8 * K, mid = (top + bot) / 2, pitch = (bot - top) / (1000 / PER);
  const yA = mid - 0.36 * (bot - top), yB = mid + 0.36 * (bot - top), gy = mid;
  S = { el, set: k.set, K, q, w, h, tk, cx0, cx1, cy0, cy1, top, bot, mid, pitch, yA, yB, g: { gx, gy, gr } };
  S.wires = el('g');
  generator(el, gx, gy, gr, K);
  const gl = el('text', { x: gx - gr - 8 * K, y: gy - 4 * K, 'font-size': 14 * q, fill: '#1a1a1a', 'text-anchor': 'end' });
  gl.textContent = `${F} Hz`;
  S.Req = halo(el('text', { x: gx - gr - 8 * K, y: gy + 16 * K, 'font-size': 14 * q, fill: '#1a1a1a', 'text-anchor': 'end' }), 3);
  // 철심(겹친 철판 무늬)
  el('path', { d: `M${cx0},${cy0} H${cx1} V${cy1} H${cx0} Z M${cx0 + tk},${cy0 + tk} V${cy1 - tk} H${cx1 - tk} V${cy0 + tk} Z`, fill: 'url(#iron)', 'fill-rule': 'evenodd', stroke: '#3c4248', 'stroke-width': 1.5 });
  for (let j = 1; j < 6; j++) {
    const d = tk * j / 6;
    el('path', { d: `M${cx0 + d},${cy0 + d} H${cx1 - d} V${cy1 - d} H${cx0 + d} Z`, fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.18, 'stroke-width': 1 });
  }
  S.flux = [bigArrow(k, BFLD, { bw: 9 * K, hl: 16 * K, hw: 22 * K }), bigArrow(k, BFLD, { bw: 9 * K, hl: 16 * K, hw: 22 * K })];
  S.fl = halo(sym(el, sub('Φ', 'B'), { 'font-size': 19 * q, fill: BFLD, 'text-anchor': 'middle', 'font-style': 'normal' }));
  S.coils = el('g');
  S.lab = { p: halo(el('text', { 'font-size': 15 * q, fill: '#1a1a1a' }), 3), s: halo(el('text', { 'font-size': 15 * q, fill: '#1a1a1a', 'text-anchor': 'end' }), 3) };
  S.grips = { p: el('circle', { r: 8 * K, fill: '#ffffff', stroke: '#7c3e16', 'stroke-width': 3 }), s: el('circle', { r: 8 * K, fill: '#ffffff', stroke: '#7c3e16', 'stroke-width': 3 }) };
  for (const key of ['p', 's']) drag(S.grips[key], (x, y) => setSlider($(key === 'p' ? 'Np' : 'Ns'), PER * 2 * (S.mid - y) / S.pitch));
  // 2차 회로. 스위치와 부하 저항(오른쪽)
  const rx = Math.min(w - 30 * K, cx1 + 120 * K);
  S.sw = { x1: cx1 + 30 * K, x2: cx1 + 68 * K, rx };
  S.swg = el('g', { style: 'cursor: pointer' });
  S.swg.addEventListener('click', () => { $('S').checked = !$('S').checked; $('S').dispatchEvent(new Event('change')); });
  S.Ip = bigArrow(k, CUR, { bw: 6 * K, hl: 14 * K, hw: 17 * K });
  S.Is = bigArrow(k, CUR, { bw: 6 * K, hl: 14 * K, hw: 17 * K });
  S.Ipl = halo(sym(el, sub('i', 'p'), { 'font-size': 18 * q, fill: CUR, 'text-anchor': 'middle' }));
  S.Isl = halo(sym(el, sub('i', 's'), { 'font-size': 18 * q, fill: CUR, 'text-anchor': 'middle' }));
  build(); draw();
});
stage($('graphs'), k => {
  G = scope(k, { x: 0, y: 0, w: k.w, h: k.h, panels: [
    { key: 'v', series: [{ key: 'vp', color: VOLT, name: `${it('v')}<tspan baseline-shift="sub" font-size="0.7em" font-style="italic">p</tspan> (V)` }, { key: 'vs', color: VOLT, dash: '7 5', name: `${it('v')}<tspan baseline-shift="sub" font-size="0.7em" font-style="italic">s</tspan> (V)` }] },
    { key: 'i', series: [{ key: 'ip', color: CUR, name: `${it('i')}<tspan baseline-shift="sub" font-size="0.7em" font-style="italic">p</tspan> (A)` }, { key: 'is', color: CUR, dash: '7 5', name: `${it('i')}<tspan baseline-shift="sub" font-size="0.7em" font-style="italic">s</tspan> (A)` }] },
  ] });
  G.window(WIN, 0); ranges(); draw();
});

function ranges() {
  if (!G) return;
  const p = par(), r = transformer(p.Vp, p.Np, p.Ns, p.R, p.S);
  G.range('v', ...span(-Math.max(p.Vp, r.Vs), Math.max(p.Vp, r.Vs), 1));
  const im = Math.max(r.Ip, r.Is);
  G.range('i', ...(im > 0 ? span(-im, im, 0.01) : [-1, 1]));
}

// 감은 수와 스위치에 따라 코일, 도선, 스위치를 다시 그린다. 코일은 기둥 가운데(mid)를 중심으로 감은 수에 비례하는 높이다.
function build() {
  if (!S) return;
  const p = par(), { el, K, q, tk, cx0, cx1, mid, pitch, yA, yB } = S, g = S.coils;
  g.replaceChildren(); S.wires.replaceChildren(); S.swg.replaceChildren();
  const coil = (xc, N) => {
    const n = Math.max(1, Math.round(N / PER)), hgt = pitch * N / PER, y0 = mid - hgt / 2, r = tk / 2 + 7 * K, st = hgt / n;
    for (let j = 0; j < n; j++) {
      const ya = y0 + st * j + st * 0.15, yb = ya + st * 0.55;
      el('path', { d: `M${xc - r},${ya} Q${xc},${(ya + yb) / 2 + 3 * K} ${xc + r},${yb}`, fill: 'none', stroke: 'url(#copper)', 'stroke-width': Math.min(6 * K, st * 0.7 + 1.5), 'stroke-linecap': 'round' }, g);
    }
    return { y0, y1: mid + hgt / 2, r };
  };
  const P = coil(cx0 + tk / 2, p.Np), Sx = coil(cx1 - tk / 2, p.Ns);
  S.P = P; S.Sx = Sx;
  // 1차 도선. 코일 두 끝에서 왼쪽으로 나와 세로 도선(xb)을 타고 yA, yB 높이로 가서 발전기 위아래 단자에 잇는다
  const { gx, gy, gr } = S.g, xl = cx0 + tk / 2 - P.r, xb = xl - 16 * K;
  wire(el, [[xl, P.y0 + 2 * K], [xb, P.y0 + 2 * K], [xb, yA], [gx, yA], [gx, gy - gr]], K, S.wires);
  wire(el, [[xl, P.y1 - 2 * K], [xb + 0.01, P.y1 - 2 * K], [xb + 0.01, yB], [gx, yB], [gx, gy + gr]], K, S.wires);
  // 2차 도선. 코일 두 끝에서 오른쪽으로 나와 yA 높이의 스위치, 저항, yB 높이로 돌아온다
  const xr = cx1 - tk / 2 + Sx.r, xc = xr + 16 * K, { x1, x2, rx } = S.sw, ry = (yA + yB) / 2, rl = Math.min(100 * K, 0.5 * (yB - yA));
  wire(el, [[xr, Sx.y0 + 2 * K], [xc, Sx.y0 + 2 * K], [xc, yA], [x1, yA]], K, S.wires);
  wire(el, [[x2, yA], [rx, yA], [rx, ry - rl / 2]], K, S.wires);
  wire(el, [[rx, ry + rl / 2], [rx, yB], [xc + 0.01, yB], [xc + 0.01, Sx.y1 - 2 * K], [xr, Sx.y1 - 2 * K]], K, S.wires);
  resistor(el, rx, ry, rl, K, true, S.wires);
  halo(sym(el, 'R', { x: rx - 16 * K, y: ry + 6, 'font-size': 18 * q, fill: '#1a1a1a', 'text-anchor': 'end' }, S.wires), 3);
  // 칼날 스위치. 받침 둘, 날은 닫히면 수평, 열리면 40° 들림
  const sg = S.swg, ya = yA;
  for (const x of [x1, x2]) el('rect', { x: x - 5 * K, y: ya - 3 * K, width: 10 * K, height: 9 * K, rx: 2, fill: '#3c4248' }, sg);
  const ang = p.S ? 0 : -40 * Math.PI / 180, L = x2 - x1;
  el('line', { x1, y1: ya, x2: x1 + L * Math.cos(ang), y2: ya + L * Math.sin(ang), stroke: '#9aa4ae', 'stroke-width': 5 * K, 'stroke-linecap': 'round' }, sg);
  el('circle', { cx: x1, cy: ya, r: 4 * K, fill: '#1a1a1a' }, sg);
  el('rect', { x: x1 - 6 * K, y: ya - 30 * K, width: L + 12 * K, height: 40 * K, fill: 'transparent' }, sg);
  halo(sym(el, 'S', { x: (x1 + x2) / 2, y: ya + 26 * K, 'font-size': 17 * q, fill: '#1a1a1a', 'text-anchor': 'middle' }, sg), 3);
  // 감은 수 이름(철심 창 안쪽, 코일 위끝 옆)과 손잡이(코일 위끝). Φ_B 이름은 창 아래쪽 가운데
  const yMin = S.cy0 + tk + 18 * K;
  S.set(S.lab.p, { x: cx0 + tk + 9 * K, y: Math.max(yMin, P.y0 - 6 * K) });
  S.lab.p.innerHTML = `<tspan font-family="${SERIF}" font-style="italic" font-size="1.15em">N</tspan><tspan baseline-shift="sub" font-size="0.7em" font-family="${SERIF}" font-style="italic">p</tspan> = ${p.Np}`;
  S.set(S.lab.s, { x: cx1 - tk - 9 * K, y: Math.max(yMin, Sx.y0 - 6 * K) });
  S.lab.s.innerHTML = `<tspan font-family="${SERIF}" font-style="italic" font-size="1.15em">N</tspan><tspan baseline-shift="sub" font-size="0.7em" font-family="${SERIF}" font-style="italic">s</tspan> = ${p.Ns}`;
  // 두 이름이 겹치면(창이 좁고 두 코일 높이가 비슷할 때) 2차 이름을 한 줄 아래로 내린다
  const a = S.lab.p.getBBox(), b = S.lab.s.getBBox();
  if (a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height) S.set(S.lab.s, { y: a.y + a.height + b.height - 2 });
  S.set(S.grips.p, { cx: cx0 + tk / 2, cy: P.y0 });
  S.set(S.grips.s, { cx: cx1 - tk / 2, cy: Sx.y0 });
  const r = transformer(p.Vp, p.Np, p.Ns, p.R, p.S);
  S.Req.innerHTML = `<tspan font-family="${SERIF}" font-style="italic" font-size="1.15em">R</tspan><tspan baseline-shift="sub" font-size="0.7em">eq</tspan> = ${numText(r.Req)} Ω`;
}

function draw() {
  if (!S || !G) return;
  const p = par(), r = transformer(p.Vp, p.Np, p.Ns, p.R, p.S), { set, K, tk, cx0, cx1, cy0, cy1 } = S;
  const sn = Math.sin(W * t), ph = -Math.cos(W * t);
  // 선속 화살표. 위 기둥은 오른쪽, 아래 기둥은 왼쪽이 Φ_B > 0(시계 방향)
  const xm = (cx0 + cx1) / 2, al = 0.5 * (cx1 - cx0 - 2 * tk) * ph;
  S.flux[0].set(xm - al / 2, cy0 + tk / 2, xm + al / 2, cy0 + tk / 2);
  S.flux[1].set(xm + al / 2, cy1 - tk / 2, xm - al / 2, cy1 - tk / 2);
  set(S.fl, { x: xm, y: cy1 - tk - 12 * K });
  // 전류 화살표. 1차는 발전기와 철심 사이 위 도선, 2차는 스위치와 저항 사이 위 도선. 길이는 두 전류 진폭 중 큰 쪽에 맞춘 비율
  const im = Math.max(r.Ip, r.Is, 1e-9), gx = S.g.gx, xb = cx0 + tk / 2 - S.P.r - 16 * K, yA = S.yA;
  const lp = 0.85 * (xb - gx - 14 * K) * (r.Ip / im) * sn, xp = (gx + xb) / 2;
  S.Ip.set(xp + lp / 2, yA - 16 * K, xp - lp / 2, yA - 16 * K);   // i_p > 0이면 위 도선에서 발전기 쪽(왼쪽)으로
  set(S.Ipl, { x: xp, y: yA - 31 * K });
  S.Ipl.style.display = Math.abs(lp) < 8 ? 'none' : '';
  const xs = (S.sw.x2 + S.sw.rx) / 2, ls = 0.85 * (S.sw.rx - S.sw.x2) * (r.Is / im) * sn;
  S.Is.set(xs - ls / 2, yA - 16 * K, xs + ls / 2, yA - 16 * K);
  set(S.Isl, { x: xs, y: yA - 31 * K });
  S.Isl.style.display = Math.abs(ls) < 8 ? 'none' : '';
  G.draw((key, u) => { const s = Math.sin(W * u); return { vp: p.Vp, vs: r.Vs, ip: r.Ip, is: r.Is }[key] * s; }, t);
  $('Vsval').innerHTML = tex(`\\textcolor{#840025}{V_s = ${num(r.Vs)}\\ \\mathrm{V}}`);
  $('Isval').innerHTML = tex(`I_s = ${num(r.Is)}\\ \\mathrm{A}`);
  $('Ipval').innerHTML = tex(`I_p = ${num(r.Ip)}\\ \\mathrm{A}`);
  $('tval').innerHTML = tex(`t = ${num(t * 1e3)}\\ \\mathrm{ms}`);
  $('Npval').innerHTML = tex(`${p.Np}`);
  $('Nsval').innerHTML = tex(`${p.Ns}`);
  $('Vpval').innerHTML = tex(`${p.Vp}\\ \\mathrm{V}`);
  $('Rval').innerHTML = tex(`${p.R}\\ \\Omega`);
}

clock({ step(dt) { t += dt; draw(); return true; }, reset() { t = 0; G?.window(WIN, 0); draw(); } });
for (const id of ['Np', 'Ns', 'Vp', 'R']) $(id).addEventListener('input', () => { ranges(); build(); draw(); });
$('S').addEventListener('change', () => { ranges(); build(); draw(); });
draw();
