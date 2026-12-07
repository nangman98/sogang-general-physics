// 37장 시뮬레이션 장면 공용 부품. 기호 글자, 흰 테두리 글자, 수 표기, 끌기, 그래프 칸 틀(20장 scenery.js의 plotFrame과 같은 모양).
// 그림은 모두 직접 그린 SVG다. 층을 다시 그릴 때마다 defs도 새로 만들어 id가 겹치지 않는다.
import { COLOR } from '../../core/simkit.js';
import { stepOf, minus } from '../../core/simshell.js';

export const SERIF = 'Times New Roman, serif';
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const it = s => `<tspan font-style="italic" font-family="${SERIF}" font-size="1.12em">${s}</tspan>`;
export const sub = (base, s) => `${base}<tspan baseline-shift="sub" font-size="0.68em">${s}</tspan>`;
export const halo = (t, w = 4) => { t.setAttribute('stroke', '#ffffff'); t.setAttribute('stroke-width', w); t.setAttribute('paint-order', 'stroke'); t.setAttribute('stroke-linejoin', 'round'); return t; };
export function text(el, html, attrs, parent) { const t = el('text', attrs, parent); t.innerHTML = html; return t; }

// 유효숫자 3자리. 절댓값이 10⁴ 이상이거나 10⁻² 미만이면 지수 표기. tex는 KaTeX 글, svg는 SVG text 안쪽 글이다.
function parts(x) {
  const a = Math.abs(x);
  if (x === 0 || !isFinite(x) || (a < 1e4 && a >= 1e-2)) return {};
  let e = Math.floor(Math.log10(a)), m = +(x / 10 ** e).toPrecision(3);
  if (Math.abs(m) >= 10) { m /= 10; e += 1; }
  return { m: m.toFixed(2), e };
}
export function texNum(x) {
  const p = parts(x);
  return p.e === undefined ? fix3(x).replace('−', '-') : `${p.m}\\times10^{${p.e}}`;
}
export function svgNum(x) {
  const p = parts(x);
  const u = v => String(v).replace('-', '−');
  return p.e === undefined ? fix3(x) : `${u(p.m)}×10<tspan baseline-shift="super" font-size="0.7em">${u(p.e)}</tspan>`;
}
// 10⁻² ≤ |x| < 10⁴ 에서 유효숫자 셋(뒤 0 유지, 100 이상은 정수로)
function fix3(x) {
  if (x === 0) return '0';
  const a = Math.abs(x), d = a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : a >= 0.1 ? 3 : 4;
  return (a >= 1000 ? String(Math.round(+x.toPrecision(3))) : x.toFixed(d)).replace('-', '−');
}

// svg 하나의 끌기 관리(20장과 같음). 등록한 요소를 누르면 svg가 포인터를 잡고 움직일 때마다 move(X, Y)를 부른다.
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
export function setSlider(input, v) {
  const s = Number(input.step) || 1, lo = Number(input.min), hi = Number(input.max);
  const x = +clamp(lo + Math.round((v - lo) / s) * s, lo, hi).toFixed(6);
  if (x !== Number(input.value)) { input.value = x; input.dispatchEvent(new Event('input')); }
}
// 읽기 카드가 장면 안에서 차지하는 자리(SVG 좌표 = px).
export function cardBox(svg) {
  const c = document.querySelector('.readout').getBoundingClientRect(), s = svg.getBoundingClientRect();
  return { x: c.left - s.left, y: c.top - s.top, r: c.right - s.left, b: c.bottom - s.top };
}

// 그래프 칸 하나(20장 plotFrame과 같은 모양). 4변 테두리, 바깥 눈금, 칸 위 왼쪽에 세로축 이름, 아래 오른쪽에 가로축 이름.
let clipId = 0;
export function plotFrame(k, { x, y, w, h, xr, yr, xname, yname, color = COLOR.ink, xticks, yticks, K = 1, xfmt = minus, yfmt = minus }) {
  const { el } = k, fs = 13 * K, big = 16 * K, tk = 5 * K;
  const L = x + 46 + 12 * K, R = x + w - 18 * K, T = y + 10 + 1.3 * big, B = y + h - 27 - 1.9 * fs;
  const gx = v => L + (R - L) * (v - xr[0]) / (xr[1] - xr[0]), gy = v => B - (B - T) * (v - yr[0]) / (yr[1] - yr[0]);
  const ticks = (r, t) => t ?? (() => { const s = stepOf(r[0], r[1]), out = []; for (let v = Math.ceil(r[0] / s - 1e-9) * s; v <= r[1] + 1e-9; v += s) out.push(+v.toPrecision(12)); return out; })();
  const small = { 'font-size': fs, fill: '#555555' };
  el('rect', { x: L, y: T, width: R - L, height: B - T, fill: '#ffffff', stroke: 'none' });
  const xt = ticks(xr, xticks), yt = ticks(yr, yticks);
  for (const v of xt) {
    el('line', { x1: gx(v), y1: B, x2: gx(v), y2: B + tk, stroke: COLOR.ink });
    el('text', { x: gx(v), y: B + tk + fs + 1, 'text-anchor': 'middle', ...small }).innerHTML = xfmt(v);
  }
  for (const v of yt) {
    el('line', { x1: L - tk, y1: gy(v), x2: L, y2: gy(v), stroke: COLOR.ink });
    el('text', { x: L - tk - 4, y: gy(v) + fs * 0.35, 'text-anchor': 'end', ...small }).innerHTML = yfmt(v);
  }
  if (xname) el('text', { x: R, y: B + tk + fs + 1 + 1.25 * big, 'text-anchor': 'end', 'font-size': big }).innerHTML = xname;
  if (yname) el('text', { x: L, y: T - 0.65 * big, 'font-size': big, fill: color }).innerHTML = yname;
  const id = `clip37_${++clipId}`;
  el('rect', { x: L, y: T, width: R - L, height: B - T }, el('clipPath', { id }));
  const g = el('g', { 'clip-path': `url(#${id})` });
  const frame = () => el('rect', { x: L, y: T, width: R - L, height: B - T, fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.2 });
  return { L, R, T, B, gx, gy, g, frame, fs, big };
}
export const qname = (q, u) => `<tspan font-style="italic" font-family="${SERIF}" font-size="1.15em">${q}</tspan>${u ? ` (${u})` : ''}`;
