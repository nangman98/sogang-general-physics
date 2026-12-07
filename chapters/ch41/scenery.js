// 41장 시뮬레이션 공용 부품(20장 scenery.js에서 필요한 것만 옮겼다). 끌기 관리, 그래프 칸 틀(core/simshell.js의 timeGraphs와 같은 모양),
// 유효숫자 3자리 수 표기.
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

// 유효숫자 3자리. 절댓값이 10⁴ 이상이거나 10⁻² 미만이면 지수 표기. [가수 글, 지수(없으면 null)]
export function sig3(x) {
  if (x === 0 || !Number.isFinite(x)) return ['0', null];
  const a = Math.abs(x);
  if (a >= 1e4 || a < 1e-2) {
    let e = Math.floor(Math.log10(a)), m = x / 10 ** e;
    if (Math.abs(Number(m.toFixed(2))) >= 10) { e += 1; m = x / 10 ** e; }
    return [m.toFixed(2), e];
  }
  return [a >= 100 ? String(Number(x.toPrecision(3))) : x.toPrecision(3), null];
}
// KaTeX 글로 쓴 유효숫자 3자리 수
export const texNum = x => { const [m, e] = sig3(x); return e === null ? m : `${m}\\times10^{${e}}`; };
// SVG 글로 쓴 유효숫자 3자리 수(음수는 U+2212, 지수는 위 첨자)
export const svgNum = x => { const [m, e] = sig3(x); const t = m.replace('-', '−'); return e === null ? t : `${t}×10<tspan baseline-shift="super" font-size="0.7em">${String(e).replace('-', '−')}</tspan>`; };
