// 14장 시뮬레이션 장면 공용 그림(직접 그린 SVG). 아래 첨자 붙은 기울인 기호, 액체와 쇠 색, 바늘 압력계, 끌기 손잡이.
// stage(core/simshell.js)가 층을 다시 그릴 때마다 defs도 새로 만든다. id에는 14를 붙여 다른 장과 겹치지 않게 한다.

// 액체, 유리, 쇠, 나무 그러데이션. el은 stage가 넘겨 준 요소 만들기 함수다.
export function paints(el) {
  el('defs').innerHTML = `
    <linearGradient id="room14" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#f9fbfd"/></linearGradient>
    <linearGradient id="water14" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe0f5"/><stop offset="1" stop-color="#6fa9d6"/></linearGradient>
    <linearGradient id="sea14" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9dcd8"/><stop offset="1" stop-color="#3f8f9a"/></linearGradient>
    <linearGradient id="mercury14" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef0f2"/><stop offset="0.5" stop-color="#b9bfc6"/><stop offset="1" stop-color="#7d858e"/></linearGradient>
    <linearGradient id="oil14" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d98a"/><stop offset="1" stop-color="#d9a441"/></linearGradient>
    <linearGradient id="steel14" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d97a1"/><stop offset="0.45" stop-color="#dfe4e8"/><stop offset="1" stop-color="#8d97a1"/></linearGradient>
    <linearGradient id="steelv14" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6dce1"/><stop offset="1" stop-color="#8f99a3"/></linearGradient>
    <linearGradient id="wood14" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2b47c"/><stop offset="1" stop-color="#b98048"/></linearGradient>
    <linearGradient id="floor14" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9cdb8"/><stop offset="1" stop-color="#c4b597"/></linearGradient>`;
}

// 기울인 기호와 아래 첨자(예 F_b, p_0). 흰 테두리를 둘러 그림 위에서도 읽힌다.
export function sym(el, color, base, sub = '', size = 20, parent) {
  const t = el('text', { fill: color, 'font-size': size, 'font-weight': 700, 'font-style': 'italic', 'font-family': 'Times New Roman, serif',
    'text-anchor': 'middle', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }, parent);
  t.innerHTML = base + (sub ? `<tspan font-size="${Math.round(size * 0.68)}" dy="${Math.round(size * 0.28)}">${sub}</tspan>` : '');
  return t;
}

// 바늘 압력계. 가운데 (x, y), 반지름 r. set(f)는 바늘을 0(왼쪽 아래)부터 1(오른쪽 아래)까지 270°로 돌린다.
export function dial(el, parent, x, y, r) {
  const g = el('g', {}, parent);
  el('circle', { cx: x, cy: y, r: r + 2.5, fill: '#6f7a84' }, g);
  el('circle', { cx: x, cy: y, r, fill: '#ffffff', stroke: '#c9d0d6', 'stroke-width': 1 }, g);
  for (let i = 0; i <= 10; i++) {
    const a = (-225 + 27 * i) * Math.PI / 180, r0 = i % 5 ? 0.78 * r : 0.68 * r;
    el('line', { x1: x + r0 * Math.cos(a), y1: y + r0 * Math.sin(a), x2: x + 0.9 * r * Math.cos(a), y2: y + 0.9 * r * Math.sin(a), stroke: '#444b52', 'stroke-width': i % 5 ? 0.8 : 1.4 }, g);
  }
  const needle = el('line', { x1: x, y1: y, stroke: '#840025', 'stroke-width': Math.max(1.6, r * 0.09), 'stroke-linecap': 'round' }, g);
  el('circle', { cx: x, cy: y, r: Math.max(2, r * 0.1), fill: '#333333' }, g);
  const set = f => {
    const a = (-225 + 270 * Math.max(0, Math.min(1, f))) * Math.PI / 180;
    needle.setAttribute('x2', (x + 0.8 * r * Math.cos(a)).toFixed(1)); needle.setAttribute('y2', (y + 0.8 * r * Math.sin(a)).toFixed(1));
  };
  set(0);
  return { g, set };
}

// 끌기. target을 누르면 svg가 포인터를 붙잡고, 끄는 동안 move(SVG 좌표 p)를, 놓으면 end()를 부른다. svg가 붙잡아서 끄는 동안 장면을 다시 그려도 이어진다.
export function draggable(svg, target, toSvg, { move, end = () => {}, cursor = 'grab' }) {
  let on = false;
  target.style.cursor = cursor;
  target.addEventListener('pointerdown', ev => { ev.preventDefault(); on = true; svg.setPointerCapture(ev.pointerId); svg.style.cursor = 'grabbing'; });
  svg.addEventListener('pointermove', ev => { if (on) move(toSvg(ev)); });
  for (const e of ['pointerup', 'pointercancel']) svg.addEventListener(e, () => { if (!on) return; on = false; svg.style.cursor = ''; end(); });
}
