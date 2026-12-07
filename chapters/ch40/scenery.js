// 40장 시뮬레이션 장면 공용 부품. 기호 글자, 흰 테두리 글자, 끌기 관리, 그래프 칸 틀, 유효숫자 3자리 표기, 광자 물결.
// 그래프 칸 틀은 core/simshell.js의 timeGraphs와 같은 모양이다(20장 scenery.js와 같은 꼴을 이 장 안에 둔다).
import { COLOR } from '../../core/simkit.js';
import { stepOf, minus } from '../../core/simshell.js';

export const SERIF = 'Times New Roman, serif';
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// 기울인 기호와 아래 첨자(SVG text 안쪽 내용). 예 it('E') + sb('1')
export const it = (s, size = '1.12em') => `<tspan font-style="italic" font-family="${SERIF}" font-size="${size}">${s}</tspan>`;
export const sb = s => `<tspan baseline-shift="sub" font-size="0.7em">${s}</tspan>`;
export const halo = (t, w = 4) => { t.setAttribute('stroke', '#ffffff'); t.setAttribute('stroke-width', w); t.setAttribute('paint-order', 'stroke'); t.setAttribute('stroke-linejoin', 'round'); return t; };

// 유효숫자 3자리. 절댓값이 10⁴ 이상이거나 10⁻² 미만이면 지수 표기. 음수는 U+2212.
export function sig(x, tex = true) {
  if (x === 0) return '0';
  const a = Math.abs(x), e = Math.floor(Math.log10(a) + 1e-12);
  if (a >= 1e4 || a < 1e-2) {
    let m = +(x / 10 ** e).toFixed(2), k = e;
    if (Math.abs(m) >= 10) { m /= 10; k += 1; }
    const ms = m.toFixed(2).replace('-', '−');
    return tex ? `${ms}\\times10^{${String(k).replace('-', '−')}}` : `${ms}×10${String(k).replace('-', '⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}`;
  }
  const d = Math.max(0, 2 - e);
  return (+x.toPrecision(3)).toFixed(d).replace('-', '−');
}

// svg 하나의 끌기 관리. 등록한 요소를 누르면 svg가 포인터를 잡고 움직일 때마다 move(X, Y)를 부른다(SVG 좌표).
export function dragger(svg) {
  let cur = null;
  const toSvg = ev => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointermove', ev => { if (!cur) return; const q = toSvg(ev); cur(q.x, q.y); });
  for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) svg.addEventListener(e, () => { cur = null; });
  return (node, move) => node.addEventListener('pointerdown', ev => {
    ev.preventDefault(); cur = move; svg.setPointerCapture(ev.pointerId);
    const q = toSvg(ev); move(q.x, q.y);
  });
}
// slider 값을 바꾸고 input 사건을 낸다.
export function setSlider(input, v) {
  const s = Number(input.step) || 1, lo = Number(input.min), hi = Number(input.max);
  const x = +clamp(lo + Math.round((v - lo) / s) * s, lo, hi).toFixed(6);
  if (x !== Number(input.value)) { input.value = x; input.dispatchEvent(new Event('input')); }
}

// 그래프 칸 하나. 4변 테두리, 바깥 눈금, 칸 위 왼쪽에 세로축 이름, 아래 오른쪽에 가로축 이름. 안쪽은 clip 층 g에 그린다.
let clipId = 0;
export function plotFrame(k, { x, y, w, h, xr, yr, xname, yname, color = COLOR.ink, xticks, yticks, K = 1, xfmt = minus, yfmt = minus, gx: gxf }) {
  const { el } = k, fs = 13 * K, big = 16 * K, tk = 5 * K;
  const L = x + 46 + 12 * K, R = x + w - 18 * K, T = y + 10 + 1.3 * big, B = y + h - 27 - 1.9 * fs;
  const gx = gxf ? v => gxf(v, L, R) : v => L + (R - L) * (v - xr[0]) / (xr[1] - xr[0]);
  const gy = v => B - (B - T) * (v - yr[0]) / (yr[1] - yr[0]);
  const ticks = (r, t) => t ?? (() => { const s = stepOf(r[0], r[1]), out = []; for (let v = Math.ceil(r[0] / s - 1e-9) * s; v <= r[1] + 1e-9; v += s) out.push(+v.toPrecision(12)); return out; })();
  const small = { 'font-size': fs, fill: '#555555' };
  el('rect', { x: L, y: T, width: R - L, height: B - T, fill: '#ffffff', stroke: 'none' });
  for (const v of ticks(xr, xticks)) {
    el('line', { x1: gx(v), y1: B, x2: gx(v), y2: B + tk, stroke: COLOR.ink });
    el('text', { x: gx(v), y: B + tk + fs + 1, 'text-anchor': 'middle', ...small }).textContent = xfmt(v);
  }
  for (const v of ticks(yr, yticks)) {
    el('line', { x1: L - tk, y1: gy(v), x2: L, y2: gy(v), stroke: COLOR.ink });
    el('text', { x: L - tk - 4, y: gy(v) + fs * 0.35, 'text-anchor': 'end', ...small }).textContent = yfmt(v);
  }
  if (xname) el('text', { x: R, y: B + tk + fs + 1 + 1.25 * big, 'text-anchor': 'end', 'font-size': big }).innerHTML = xname;
  if (yname) el('text', { x: L, y: T - 0.65 * big, 'font-size': big, fill: color }).innerHTML = yname;
  const id = `clip40_${++clipId}`;
  el('rect', { x: L, y: T, width: R - L, height: B - T }, el('clipPath', { id }));
  const g = el('g', { 'clip-path': `url(#${id})` });
  const frame = () => el('rect', { x: L, y: T, width: R - L, height: B - T, fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.2 });
  return { L, R, T, B, gx, gy, vx: X => xr[0] + (xr[1] - xr[0]) * (X - L) / (R - L), g, frame, fs, big };
}

// 광자 물결. 머리가 (0, 0)이고 −x 쪽으로 길이 len만큼 뻗은 물결 선의 path d. 마루 간격 wl, 높이 amp, 양 끝은 오므린다.
// transform으로 옮기고 돌려서 쓴다.
export function wavePath(len, wl, amp, phase = 0) {
  const n = Math.max(8, Math.round(len / 2)), pts = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n, u = s * len, env = Math.sin(Math.PI * s) ** 0.7;
    pts.push(`${(-u).toFixed(1)},${(amp * env * Math.sin(2 * Math.PI * u / wl + phase)).toFixed(1)}`);
  }
  return 'M' + pts.join(' L');
}

// 장면 바탕과 재질 그러데이션.
export function paints(el, extra = '') {
  el('defs').innerHTML = `
    <linearGradient id="bg40" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#f9fbfd"/></linearGradient>
    <linearGradient id="steel40" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d97a1"/><stop offset="0.45" stop-color="#e2e6ea"/><stop offset="1" stop-color="#7d8791"/></linearGradient>
    <linearGradient id="steelv40" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9dee3"/><stop offset="1" stop-color="#8a949e"/></linearGradient>
    <radialGradient id="elec40" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stop-color="#d8ecfa"/><stop offset="1" stop-color="#56B4E9"/></radialGradient>
    <radialGradient id="glow40" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffffff" stop-opacity="0.95"/><stop offset="0.4" stop-color="#9ccbe8" stop-opacity="0.55"/><stop offset="1" stop-color="#9ccbe8" stop-opacity="0"/></radialGradient>
    <pattern id="hatch40" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#eceae4"/><line x1="0" y1="0" x2="0" y2="8" stroke="#9a9384" stroke-width="2.2"/></pattern>${extra}`;
}
