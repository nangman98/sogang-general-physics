// 6장 시뮬레이션 장면 공용 그림(마찰력, 항력, 등속 원운동의 힘 쪽). 칠감(그러데이션·무늬), 나무 상자, 기호 글자, 그래프 칸의 좌표.
// 그림은 모두 직접 그린 SVG다. 층(layer)을 다시 그릴 때마다 defs도 새로 만든다.

// 하늘·나무·쇠·콘크리트·얼음 칠감. el은 stage가 넘겨 준 요소 만들기 함수다.
export function paints(el) {
  el('defs').innerHTML = `
    <linearGradient id="sky6" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfeaf6"/><stop offset="1" stop-color="#f6f9fc"/></linearGradient>
    <linearGradient id="wood6" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0b27a"/><stop offset="1" stop-color="#b47b45"/></linearGradient>
    <linearGradient id="steel6" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3e7eb"/><stop offset="0.5" stop-color="#a9b2bb"/><stop offset="1" stop-color="#6f7a85"/></linearGradient>
    <linearGradient id="slab6" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfc9bf"/><stop offset="1" stop-color="#b4ada2"/></linearGradient>
    <pattern id="grit6" width="23" height="17" patternUnits="userSpaceOnUse">
      <circle cx="3" cy="4" r="1.1" fill="#8f877b"/><circle cx="14" cy="2" r="0.8" fill="#9b9387"/><circle cx="19" cy="11" r="1.2" fill="#8a8276"/>
      <circle cx="8" cy="13" r="0.9" fill="#a39b8f"/><circle cx="11" cy="8" r="0.7" fill="#7f776c"/></pattern>`;
}

// 나무 상자. 가로 판자 세 장, 테두리 각목, 대각 버팀목, 가운데 질량 글. (0, 0)이 상자 왼쪽 위, 한 변 s(px).
export function crate(e, g, s, name, size) {
  g.replaceChildren();
  const b = Math.max(4, s * 0.1);
  e('rect', { x: 0, y: 0, width: s, height: s, rx: 2, fill: 'url(#wood6)', stroke: '#6b431f', 'stroke-width': 2 }, g);
  for (const f of [1 / 3, 2 / 3]) e('line', { x1: b, y1: s * f, x2: s - b, y2: s * f, stroke: '#9a6633', 'stroke-width': 1.2 }, g);
  e('rect', { x: b / 2, y: b / 2, width: s - b, height: s - b, fill: 'none', stroke: '#8a5a2b', 'stroke-width': b * 0.9 }, g);
  e('line', { x1: b, y1: s - b, x2: s - b, y2: b, stroke: '#8a5a2b', 'stroke-width': b * 0.9, 'stroke-linecap': 'round' }, g);
  const t = e('text', { x: s / 2, y: s / 2 + size * 0.36, 'text-anchor': 'middle', 'font-size': size, 'font-weight': 700, fill: '#3b2410',
    stroke: '#f3dfc2', 'stroke-width': 4, 'paint-order': 'stroke' }, g);
  t.textContent = name;
}

// 글자 뒤에 흰 테두리를 둘러 그림 위에서도 읽히게 한다.
export const halo = (t, w = 4) => { t.setAttribute('stroke', '#ffffff'); t.setAttribute('stroke-width', w); t.setAttribute('paint-order', 'stroke'); return t; };

// 아래 첨자 붙은 기울인 기호(예 F_g, f_s,max). 장면 위 화살표 이름에 쓴다.
export function sym(k, color, base, sub = '', size = 20) {
  const t = k.el('text', { fill: color, 'font-size': size, 'font-weight': 700, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', 'text-anchor': 'middle' });
  t.innerHTML = base + (sub ? `<tspan font-size="${(size * 0.68).toFixed(1)}" dy="${(size * 0.28).toFixed(1)}">${sub}</tspan>` : '');
  return halo(t);
}
// 그래프 칸 이름에 쓰는 아래 첨자. 뒤에 단위가 이어지므로 dy 대신 baseline-shift를 쓴다.
export const gsub = (base, s) => `${base}<tspan baseline-shift="sub" font-size="0.72em">${s}</tspan>`;

// timeGraphs(core/simshell.js)와 같은 칸 배치에서 n칸 가운데 i번째 칸의 가로 좌표 gx(t)와 세로 좌표 gy(값).
export function panel({ w, h, n, i, tEnd, gap = 30 }, lo, hi) {
  const L = 58, R = w - 24, top = 24, bottom = h - 40, ph = (bottom - top - gap * (n - 1)) / n;
  const T = top + i * (ph + gap), B = T + ph, pad = 0.08 * (hi - lo);
  return { L, R, gx: t => L + (R - L) * t / tEnd, gy: v => B - (B - T) * (v - lo + pad) / (hi - lo + 2 * pad) };
}

// 그래프 칸 안 기준선(점선)과 오른쪽 끝 이름. set(y)로 옮긴다. below가 참이면 이름을 선 아래에 단다.
export function guide(k, color, html, { L, R }, below = false) {
  const line = k.el('line', { x1: L, x2: R, stroke: color, 'stroke-width': 1.6, 'stroke-dasharray': '6 5' });
  const lab = halo(k.el('text', { x: R - 6, 'text-anchor': 'end', 'font-size': 17, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: color }), 3);
  lab.innerHTML = html;
  return { set(y) { k.set(line, { y1: y, y2: y }); k.set(lab, { y: below ? y + 19 : y - 6 }); } };
}
