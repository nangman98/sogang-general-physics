// 25장 시뮬레이션 장면 공용 그림(직접 그린 SVG). 금속 극판, 원통형 전지, 칼날 스위치, 전하 알갱이, 기울인 기호, 끌기.
// stage(core/simshell.js)가 층을 다시 그릴 때마다 defs도 새로 만든다. id에는 25를 붙여 다른 장과 겹치지 않게 한다.
export const EFLD = '#009E73', QPOS = '#E69F00', QNEG = '#56B4E9', INK = '#1a1a1a', RED = '#840025';

export function paints(el) {
  el('defs').innerHTML = `
    <linearGradient id="room25" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#fafcfd"/></linearGradient>
    <linearGradient id="desk25" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dccfb8"/><stop offset="1" stop-color="#c6b593"/></linearGradient>
    <linearGradient id="metal25" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a7b0b9"/><stop offset="0.45" stop-color="#eef1f4"/><stop offset="1" stop-color="#97a1ab"/></linearGradient>
    <linearGradient id="metaltop25" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#c9d0d7"/><stop offset="1" stop-color="#f4f6f8"/></linearGradient>
    <linearGradient id="cell25" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2b2f35"/><stop offset="0.4" stop-color="#5a616b"/><stop offset="1" stop-color="#1f2328"/></linearGradient>
    <linearGradient id="band25" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8860b"/><stop offset="0.4" stop-color="#f3c24f"/><stop offset="1" stop-color="#a87708"/></linearGradient>
    <linearGradient id="cap25" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8b949d"/><stop offset="0.5" stop-color="#e3e7eb"/><stop offset="1" stop-color="#7f8892"/></linearGradient>
    <linearGradient id="dmm25" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3c24f"/><stop offset="1" stop-color="#c8951c"/></linearGradient>
    <linearGradient id="qm25" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b636b"/><stop offset="1" stop-color="#2f343a"/></linearGradient>
    <linearGradient id="lcd25" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfead2"/><stop offset="1" stop-color="#c4d4b4"/></linearGradient>`;
}

// 세운 μ가 든 KaTeX 글. KaTeX의 \\mu는 기울어지고 \\text{μ}는 글꼴 경고를 내므로 단위에는 \\mathrm{ZZMU}를 쓰고 그린 뒤 μ로 바꾼다.
import { tex } from '../../core/simkit.js';
export const texMu = s => tex(s).replace(/<mi mathvariant="normal">Z<\/mi><mi mathvariant="normal">Z<\/mi><mi mathvariant="normal">M<\/mi><mi mathvariant="normal">U<\/mi>/g, '<mi mathvariant="normal">μ</mi>').replaceAll('ZZMU', 'μ');

// 기울인 기호와 아래 첨자(예 C_1, V_2). 흰 테두리를 둘러 그림 위에서도 읽힌다.
export function sym(el, color, base, sub = '', size = 20, parent, rest = '') {
  const t = el('text', { fill: color, 'font-size': size, 'font-style': 'italic', 'font-family': 'Times New Roman, serif',
    'text-anchor': 'middle', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }, parent);
  t.innerHTML = base + (sub ? `<tspan font-size="${Math.round(size * 0.68)}" dy="${Math.round(size * 0.28)}"${/^\d+$/.test(sub) ? ' font-style="normal"' : ''}>${sub}</tspan>` : '') +
    (rest ? `<tspan font-style="normal" font-family="Pretendard, sans-serif" font-size="${Math.round(size * 0.8)}" ${sub ? `dy="${-Math.round(size * 0.28)}"` : ''}>${rest}</tspan>` : '');
  return t;
}
// 기호 = 값 단위 글(예 "d = 4.00 mm"). 기호만 기울인다.
export function valText(el, x, y, base, sub, rest, size, parent, anchor = 'start', color = INK) {
  const t = sym(el, color, base, sub, size, parent, rest);
  t.setAttribute('x', x); t.setAttribute('y', y); t.setAttribute('text-anchor', anchor);
  return t;
}

// 끌기. target을 누르면 svg가 포인터를 붙잡고, 끄는 동안 move(SVG 좌표 p)를 부른다.
export function draggable(svg, target, toSvg, { move, start = () => {}, cursor = 'grab' }) {
  let on = false;
  target.style.cursor = cursor;
  target.addEventListener('pointerdown', ev => { ev.preventDefault(); on = true; start(toSvg(ev)); svg.setPointerCapture(ev.pointerId); });
  svg.addEventListener('pointermove', ev => { if (on) move(toSvg(ev)); });
  for (const e of ['pointerup', 'pointercancel']) svg.addEventListener(e, () => { on = false; });
}

// 세운 원통형 전지. (x, y)는 위 끝 가운데, 폭 w, 높이 h. 위가 + 극이다. 몸통에 전위차 글을 쓴다. 돌려주는 text로 글을 바꾼다.
export function cell(el, g, x, y, w, h) {
  const nub = Math.max(5, h * 0.06);
  el('rect', { x: x - w * 0.22, y, width: w * 0.44, height: nub + 2, rx: 2, fill: 'url(#cap25)', stroke: '#4a5058', 'stroke-width': 1 }, g);
  el('rect', { x: x - w / 2, y: y + nub, width: w, height: h - nub, rx: w * 0.12, fill: 'url(#cell25)', stroke: '#111', 'stroke-width': 1.2 }, g);
  el('rect', { x: x - w / 2, y: y + nub, width: w, height: (h - nub) * 0.3, rx: w * 0.12, fill: 'url(#band25)' }, g);
  const plus = el('text', { x, y: y + nub + (h - nub) * 0.2 + 6, 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 700, fill: '#2b2f35' }, g);
  plus.textContent = '+';
  const minus = el('text', { x, y: y + h - 10, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700, fill: '#e8eaed' }, g);
  minus.textContent = '−';
  const label = el('text', { x, y: y + nub + (h - nub) * 0.62, 'text-anchor': 'middle', 'font-size': Math.min(15, w * 0.31), 'font-weight': 700, fill: '#ffffff' }, g);
  return { top: y, bottom: y + h, label };
}

// 칼날 스위치. 왼쪽 축 (x1, y)과 오른쪽 받이 (x2, y). set(closed)로 칼날을 내리거나 든다. 누르면 onToggle.
export function knifeSwitch(el, g, x1, x2, y, onToggle) {
  el('rect', { x: x1 - 12, y: y + 3, width: x2 - x1 + 24, height: 9, rx: 3, fill: '#6b4a2b', stroke: '#3c2814', 'stroke-width': 1 }, g);
  el('circle', { cx: x1, cy: y, r: 5, fill: '#c9a24a', stroke: '#5c4510', 'stroke-width': 1.2 }, g);
  el('path', { d: `M${x2 - 5},${y + 3} L${x2 - 5},${y - 8} M${x2 + 5},${y + 3} L${x2 + 5},${y - 8}`, stroke: '#a07a20', 'stroke-width': 3 }, g);
  const blade = el('line', { x1, y1: y, stroke: '#7d858e', 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
  const knob = el('circle', { r: 6, fill: '#1f1f1f' }, g);
  const hit = el('rect', { x: x1 - 14, y: y - (x2 - x1) - 14, width: x2 - x1 + 34, height: x2 - x1 + 30, fill: '#ffffff', 'fill-opacity': 0.01, style: 'cursor: pointer' }, g);
  hit.addEventListener('click', onToggle);
  const L = x2 - x1;
  return { set(closed) {
    const a = closed ? 0 : -50 * Math.PI / 180, ex = x1 + L * Math.cos(a), ey = y + L * Math.sin(a);
    blade.setAttribute('x2', ex.toFixed(1)); blade.setAttribute('y2', ey.toFixed(1));
    knob.setAttribute('cx', (ex + 5 * Math.cos(a)).toFixed(1)); knob.setAttribute('cy', (ey + 5 * Math.sin(a)).toFixed(1));
  } };
}

// 전하 알갱이. 양전하는 주황, 음전하는 하늘색 채움에 검정 테두리와 부호.
export function chargeDot(el, g, x, y, sign, r = 6) {
  el('circle', { cx: x, cy: y, r, fill: sign > 0 ? QPOS : QNEG, stroke: '#000000', 'stroke-width': 1 }, g);
  const w = r * 0.55;
  el('path', { d: sign > 0 ? `M${x - w},${y} H${x + w} M${x},${y - w} V${y + w}` : `M${x - w},${y} H${x + w}`, stroke: '#000000', 'stroke-width': 1.4 }, g);
}

// 전기력선 화살촉(가운데에 하나). 선은 따로 그린다.
export function headAt(el, g, x, y, ux, uy, color = EFLD, s = 7) {
  const nx = -uy, ny = ux;
  el('path', { d: `M${x + ux * s},${y + uy * s} L${x - ux * s * 0.6 + nx * s * 0.75},${y - uy * s * 0.6 + ny * s * 0.75} L${x - ux * s * 0.6 - nx * s * 0.75},${y - uy * s * 0.6 - ny * s * 0.75} Z`, fill: color }, g);
}

// 디지털 계기(전압계는 노란 몸통, 전하계는 회색 몸통). 가운데 (cx, cy), 폭 w, 높이 h. 몸통 아래에 이름 글자(V 또는 C).
// 돌려주는 text의 innerHTML로 화면 값을 바꾼다. 단자는 왼쪽 아래(검정)와 오른쪽 아래(빨강)이다.
export function digiMeter(el, g, cx, cy, w, h, kind = 'V') {
  const x = cx - w / 2, y = cy - h / 2, dark = kind !== 'V';
  el('rect', { x, y, width: w, height: h, rx: 7, fill: dark ? 'url(#qm25)' : 'url(#dmm25)', stroke: dark ? '#111111' : '#5c4510', 'stroke-width': 1.2 }, g);
  el('rect', { x: x + 6, y: y + 6, width: w - 12, height: h * 0.5, rx: 3, fill: 'url(#lcd25)', stroke: '#1f2327' }, g);
  const t = el('text', { x: x + w - 11, y: y + 6 + h * 0.36, 'text-anchor': 'end', 'font-size': Math.min(15, h * 0.32), 'font-family': 'ui-monospace, Menlo, Consolas, monospace', fill: INK }, g);
  el('text', { x: cx, y: y + h - 6, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: dark ? '#e8eaed' : '#3a2a05' }, g).textContent = kind;
  return t;
}
