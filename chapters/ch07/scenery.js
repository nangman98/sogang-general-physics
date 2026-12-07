// 7장 시뮬레이션 장면 공용 그림(일과 운동에너지, 보존력 쪽). 칠감(그러데이션), 기호 글자, 그래프 칸의 좌표와 기준선.
// 그림은 모두 직접 그린 SVG다. 층(layer)을 다시 그릴 때마다 defs도 새로 만든다.

// 벽·쇠·나무·바닥 칠감. el은 stage가 넘겨 준 요소 만들기 함수다.
export function paints(el) {
  el('defs').innerHTML = `
    <linearGradient id="wall7" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e4edf6"/><stop offset="1" stop-color="#f7fafc"/></linearGradient>
    <linearGradient id="steel7" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d97a1"/><stop offset="0.45" stop-color="#e2e6ea"/><stop offset="1" stop-color="#7f8a95"/></linearGradient>
    <linearGradient id="steelv7" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7dce1"/><stop offset="1" stop-color="#8c96a0"/></linearGradient>
    <linearGradient id="floor7" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6dfd2"/><stop offset="1" stop-color="#d3cab9"/></linearGradient>
    <radialGradient id="bead7" cx="0.35" cy="0.3" r="0.75"><stop offset="0" stop-color="#ffe3a8"/><stop offset="0.55" stop-color="#d9932f"/><stop offset="1" stop-color="#8a5414"/></radialGradient>`;
}

// 글자 뒤에 흰 테두리를 둘러 그림 위에서도 읽히게 한다.
export const halo = (t, w = 4) => { t.setAttribute('stroke', '#ffffff'); t.setAttribute('stroke-width', w); t.setAttribute('paint-order', 'stroke'); return t; };

// 아래 첨자 붙은 기울인 기호(예 F_x, K_i). 장면 위 이름에 쓴다.
export function sym(k, color, base, sub = '', size = 20) {
  const t = k.el('text', { fill: color, 'font-size': size, 'font-weight': 700, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', 'text-anchor': 'middle' });
  t.innerHTML = base + (sub ? `<tspan font-size="${(size * 0.68).toFixed(1)}" dy="${(size * 0.28).toFixed(1)}">${sub}</tspan>` : '');
  return halo(t);
}
// 그래프 칸 이름이나 기준선 이름에 쓰는 아래 첨자. 뒤에 글이 이어지므로 dy 대신 baseline-shift를 쓴다.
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
  return { set(y, under = below) { k.set(line, { y1: y, y2: y }); k.set(lab, { y: under ? y + 19 : y - 6 }); } };   // under로 이름을 선 아래·위 어느 쪽에 둘지 바꿀 수 있다
}
