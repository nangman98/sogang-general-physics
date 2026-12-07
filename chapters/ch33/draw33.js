// 33장 시뮬레이션 장면 공용 도우미. 기울인 기호, 라벨 자리 고르기, 읽기 칸 상자, 끌기.
// 기울인 기호 글자(예 P_1, θ_c). bold면 굵게(벡터). 흰 테두리를 둘러 광선 위에서도 읽힌다.
export function sym(el, parent, base, sub, size, color = '#1a1a1a', bold = true) {
  const t = el('text', { fill: color, 'font-size': size, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', 'text-anchor': 'middle',
    stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke', 'font-weight': bold ? 700 : 400 }, parent);
  t.innerHTML = base + (sub ? `<tspan font-size="${Math.round(size * 0.68)}" dy="${Math.round(size * 0.25)}">${sub}</tspan>` : '');
  return t;
}
// 라벨 자리 고르기. 후보 자리 [x, y]를 차례로 놓아 보고 이미 놓은 상자(taken)와 겹치지 않는 첫 자리에 둔다.
// 모두 겹치면 가장 덜 겹치는 자리에 둔다. 놓은 상자를 taken에 더한다.
export function place(t, cands, taken) {
  const over = (A, B) => Math.max(0, Math.min(A.x + A.width, B.x + B.width) - Math.max(A.x, B.x)) * Math.max(0, Math.min(A.y + A.height, B.y + B.height) - Math.max(A.y, B.y));
  let best = null, bestO = Infinity;
  for (const [x, y] of cands) {
    t.setAttribute('x', x.toFixed(1)); t.setAttribute('y', y.toFixed(1));
    const b = t.getBBox(), box = { x: b.x - 3, y: b.y - 2, width: b.width + 6, height: b.height + 4 };
    const o = taken.reduce((s, B) => s + over(box, B), 0);
    if (o < bestO) { bestO = o; best = [x, y, box]; }
    if (o === 0) break;
  }
  t.setAttribute('x', best[0].toFixed(1)); t.setAttribute('y', best[1].toFixed(1));
  taken.push(best[2]);
}
// 읽기 칸이 장면 위에서 차지하는 상자(SVG 좌표. viewBox가 1 px = 1 단위라 바로 쓴다).
export function cardBox(svg) {
  const c = svg.parentNode.querySelector('.readout');
  if (!c) return [];
  const r = c.getBoundingClientRect(), s = svg.getBoundingClientRect();
  return r.width ? [{ x: r.left - s.left - 4, y: r.top - s.top - 4, width: r.width + 8, height: r.height + 8 }] : [];
}
// 끌기. data-drag="이름"이 붙은 요소를 누르면 svg가 포인터를 붙잡고 끄는 동안 handlers[이름](SVG 좌표 p)를 부른다. 리스너는 한 번만 단다.
export function dragHub(svg, toSvg, handlers) {
  let fn = null;
  svg.addEventListener('pointerdown', ev => {
    const t = ev.target.closest?.('[data-drag]');
    if (!t) return;
    ev.preventDefault(); fn = handlers[t.dataset.drag]; svg.setPointerCapture(ev.pointerId);
  });
  svg.addEventListener('pointermove', ev => { if (fn) fn(toSvg()(ev)); });
  for (const e of ['pointerup', 'pointercancel']) svg.addEventListener(e, () => { fn = null; });
}
