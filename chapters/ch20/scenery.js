// 20장 시뮬레이션 장면 공용 그림. 재질 그러데이션과 빗금 무늬, 온도 색, 끌기 관리, 그래프 칸 틀(core/simshell.js의 timeGraphs와 같은 모양).
// 그림은 모두 직접 그린 SVG다. 층(layer)을 다시 그릴 때마다 defs도 새로 만들어 id가 겹치지 않는다.
import { COLOR } from '../../core/simkit.js';
import { stepOf, minus } from '../../core/simshell.js';

export const SERIF = 'Times New Roman, serif';
// 기호 글자에 아래 첨자를 단다(SVG text 안쪽 내용). 예 sub('T', 'H')
export const sub = (base, s) => `${base}<tspan baseline-shift="sub" font-size="0.68em">${s}</tspan>`;
// 글자 뒤에 흰 테두리를 둘러 선이나 그림 위에서도 읽히게 한다.
export const halo = (t, w = 4) => { t.setAttribute('stroke', '#ffffff'); t.setAttribute('stroke-width', w); t.setAttribute('paint-order', 'stroke'); t.setAttribute('stroke-linejoin', 'round'); return t; };
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// 기울인 기호 글자(Times).
export function sym(el, html, attrs, parent) {
  const t = el('text', { 'font-family': SERIF, 'font-style': 'italic', ...attrs }, parent);
  t.innerHTML = html;
  return t;
}
export const it = s => `<tspan font-style="italic" font-family="${SERIF}" font-size="1.12em">${s}</tspan>`;

// 장면 바탕과 재질 그러데이션, 빗금 무늬.
export function paints(el) {
  el('defs').innerHTML = `
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#f9fbfd"/></linearGradient>
    <linearGradient id="steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9aa4ae"/><stop offset="0.5" stop-color="#e2e6ea"/><stop offset="1" stop-color="#8d97a1"/></linearGradient>
    <linearGradient id="hot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f08a5d"/><stop offset="1" stop-color="#b8401a"/></linearGradient>
    <linearGradient id="cold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb2e0"/><stop offset="1" stop-color="#2d6aa6"/></linearGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.45"/><stop offset="0.5" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity="0.12"/></linearGradient>
    <radialGradient id="mol" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stop-color="#9cc3e6"/><stop offset="1" stop-color="#2f6f9f"/></radialGradient>
    <radialGradient id="lead" cx="0.35" cy="0.3" r="0.75"><stop offset="0" stop-color="#b8bec4"/><stop offset="1" stop-color="#4f565d"/></radialGradient>
    <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#f3efe6"/><line x1="0" y1="0" x2="0" y2="7" stroke="#b9ad97" stroke-width="2"/></pattern>`;
}

// 온도 색. lo에서 파랑, 가운데에서 보라, hi에서 주황으로 고르게 섞는다. lo = hi이면 가운데 색이다.
export function tColor(T, lo, hi) {
  const u = hi > lo ? clamp((T - lo) / (hi - lo), 0, 1) : 0.5, s = [[120, 170, 226], [190, 160, 214], [244, 150, 92]];
  const [a, b, f] = u < 0.5 ? [s[0], s[1], 2 * u] : [s[1], s[2], 2 * u - 1];
  return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * f)).join(',')})`;
}

// svg 하나의 끌기 관리. 등록한 요소를 누르면 svg가 포인터를 잡고, 움직일 때마다 그 요소의 move(X, Y)를 부른다(SVG 좌표).
// 처리기는 svg에 한 번만 달아서 끄는 동안 장면을 다시 그려도 끌기가 이어진다.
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
// slider 값을 바꾸고 input 사건을 낸다(끌기와 slider를 맞출 때).
export function setSlider(input, v) {
  const s = Number(input.step) || 1, lo = Number(input.min), hi = Number(input.max);
  const x = +clamp(lo + Math.round((v - lo) / s) * s, lo, hi).toFixed(6);
  if (x !== Number(input.value)) { input.value = x; input.dispatchEvent(new Event('input')); }
}

// 그래프 칸 하나. timeGraphs(core/simshell.js)와 같은 모양으로 4변 테두리, 바깥 눈금, 칸 위 왼쪽에 이름(색 color), 아래 오른쪽에 가로축 이름을 단다.
// xr, yr는 축 구간, xticks와 yticks는 눈금 값(없으면 stepOf로 고른다). 그래프 안 내용은 clip 층(g)에 그리면 칸 밖으로 나가지 않는다.
let clipId = 0;
export function plotFrame(k, { x, y, w, h, xr, yr, xname, yname, color = COLOR.ink, xticks, yticks, K = 1, xfmt = minus, yfmt = minus, grid = false }) {
  const { el } = k, fs = 13 * K, big = 16 * K, tk = 5 * K;
  const L = x + 46 + 12 * K, R = x + w - 18 * K, T = y + 10 + 1.3 * big, B = y + h - 27 - 1.9 * fs;
  const gx = v => L + (R - L) * (v - xr[0]) / (xr[1] - xr[0]), gy = v => B - (B - T) * (v - yr[0]) / (yr[1] - yr[0]);
  const ticks = (r, t) => t ?? (() => { const s = stepOf(r[0], r[1]), out = []; for (let v = Math.ceil(r[0] / s - 1e-9) * s; v <= r[1] + 1e-9; v += s) out.push(+v.toPrecision(12)); return out; })();
  const small = { 'font-size': fs, fill: '#555555' };
  el('rect', { x: L, y: T, width: R - L, height: B - T, fill: '#ffffff', stroke: 'none' });
  const xt = ticks(xr, xticks), yt = ticks(yr, yticks);
  if (grid) for (const v of yt) if (v > yr[0] && v < yr[1]) el('line', { x1: L, x2: R, y1: gy(v), y2: gy(v), stroke: COLOR.grid });
  for (const v of xt) {
    el('line', { x1: gx(v), y1: B, x2: gx(v), y2: B + tk, stroke: COLOR.ink });
    el('text', { x: gx(v), y: B + tk + fs + 1, 'text-anchor': 'middle', ...small }).textContent = xfmt(v);
  }
  for (const v of yt) {
    el('line', { x1: L - tk, y1: gy(v), x2: L, y2: gy(v), stroke: COLOR.ink });
    el('text', { x: L - tk - 4, y: gy(v) + fs * 0.35, 'text-anchor': 'end', ...small }).textContent = yfmt(v);
  }
  if (xname) el('text', { x: R, y: B + tk + fs + 1 + 1.25 * big, 'text-anchor': 'end', 'font-size': big }).innerHTML = xname;
  if (yname) el('text', { x: L, y: T - 0.65 * big, 'font-size': big, fill: color }).innerHTML = yname;
  const id = `clip${++clipId}`;
  el('rect', { x: L, y: T, width: R - L, height: B - T }, el('clipPath', { id }));
  const g = el('g', { 'clip-path': `url(#${id})` });
  const frame = () => el('rect', { x: L, y: T, width: R - L, height: B - T, fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.2 });
  return { L, R, T, B, gx, gy, vx: X => xr[0] + (xr[1] - xr[0]) * (X - L) / (R - L), vy: Y => yr[0] + (yr[1] - yr[0]) * (B - Y) / (B - T), g, frame, fs, big };
}
// 축 이름. 기호만 기울이고 단위는 바로 쓴다(core/simshell.js qty와 같고 아래 첨자를 붙일 수 있다).
export const qname = (q, u) => `<tspan font-style="italic" font-family="${SERIF}" font-size="1.15em">${q}</tspan>${u ? ` (${u})` : ''}`;
