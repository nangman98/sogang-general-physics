// 11장 시뮬레이션 장면 도우미(2026-11-20). 글자 테두리, 기울인 기호, 굽은 화살표, 끌기 손잡이, 볼록 껍질.
// 손잡이는 3장 cross 시뮬레이션과 같은 흰 원 + 색 테두리이고 둘레 넉넉한 원 안을 잡으면 끌린다.
// 잡은 점과 원 중심의 차이를 기억해 두어 잡는 순간 끝이 튀지 않는다. 포커스가 있으면 방향키로도 움직인다.
export const SERIF = 'Times New Roman, serif';
export const scaleOf = (w, h) => Math.max(1, Math.min(1.8, Math.min(h, 0.75 * w) / 240));
export const ptsAttr = pts => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

export const halo = (t, wd = 4) => { for (const [k, v] of Object.entries({ stroke: '#ffffff', 'stroke-width': wd, 'stroke-linejoin': 'round', 'paint-order': 'stroke' })) t.setAttribute(k, v); return t; };

// 기울인 굵은 기호(아래첨자 가능). 장면의 r, F, τ, ϕ, r⊥, F⊥ 이름에 쓴다.
export function sym(k, color, base, sub = '', size = 20, parent) {
  const t = k.el('text', { fill: color, 'font-size': size, 'font-weight': 700, 'font-style': 'italic', 'font-family': SERIF, 'text-anchor': 'middle' }, parent);
  t.innerHTML = base + (sub ? `<tspan font-size="${Math.round(size * 0.7)}" dy="${Math.round(size * 0.28)}">${sub}</tspan>` : '');
  return halo(t, 3.5);
}

// 굽은 화살표. 흰 테두리를 두른 선 끝에 삼각형 머리를 단다. set(pts)는 화면 점 목록이고, 길이가 머리보다 짧으면 숨긴다.
export function curvedArrow(k, color, { bw = 3, hl = 11, hw = 12 } = {}, parent) {
  const g = k.el('g', {}, parent);
  const edge = k.el('polyline', { fill: 'none', stroke: '#ffffff', 'stroke-width': bw + 3, 'stroke-linejoin': 'round' }, g);
  const body = k.el('polyline', { fill: 'none', stroke: color, 'stroke-width': bw, 'stroke-linejoin': 'round' }, g);
  const head = k.el('polygon', { fill: color, stroke: '#ffffff', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, g);
  return {
    g,
    set(pts) {
      let len = 0;
      for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      g.style.display = len < hl * 0.9 ? 'none' : '';
      if (len < hl * 0.9) return;
      const T = pts[pts.length - 1];
      let acc = 0, i = pts.length - 1, B = pts[0];
      for (; i > 0; i--) {
        const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        if (acc + d >= hl) { const f = (hl - acc) / d; B = [pts[i][0] + (pts[i - 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i - 1][1] - pts[i][1]) * f]; break; }
        acc += d;
      }
      const keep = [...pts.slice(0, i), B];
      for (const e of [edge, body]) e.setAttribute('points', ptsAttr(keep));
      const L = Math.hypot(T[0] - B[0], T[1] - B[1]) || 1, ux = (T[0] - B[0]) / L, uy = (T[1] - B[1]) / L, nx = -uy * hw / 2, ny = ux * hw / 2;
      head.setAttribute('points', ptsAttr([[B[0] - ux * 2 + nx, B[1] - uy * 2 + ny], T, [B[0] - ux * 2 - nx, B[1] - uy * 2 - ny]]));
    },
  };
}

// 끌기 손잡이. move(X, Y)는 잡은 차이를 뺀 SVG 좌표, key(dx, dy)는 방향키 한 번(→ +1, ↑ +1).
export function grip(k, color, { name, move, key, K = 1 }, parent) {
  const r0 = 7.5 * K;
  const g = k.el('g', { tabindex: 0, role: 'button', 'aria-label': name, style: 'cursor: grab; outline: none' }, parent);
  const glow = k.el('circle', { r: r0 * 1.9, fill: color, 'fill-opacity': 0 }, g);
  k.el('circle', { r: Math.max(20, r0 * 2.3), fill: 'transparent' }, g);
  const ring = k.el('circle', { r: r0, fill: '#ffffff', stroke: color, 'stroke-width': 3 }, g);
  let id = null, off = [0, 0], X = 0, Y = 0, hover = false, focus = false;
  const look = () => {
    glow.setAttribute('fill-opacity', id !== null ? 0.28 : hover || focus ? 0.18 : 0);
    ring.setAttribute('r', id !== null ? r0 * 1.2 : r0);
    g.style.cursor = id !== null ? 'grabbing' : 'grab';
  };
  g.addEventListener('pointerdown', ev => {
    ev.preventDefault(); ev.stopPropagation();
    const p = k.toSvg(ev); off = [p.x - X, p.y - Y];
    id = ev.pointerId; g.setPointerCapture(id); look();
  });
  g.addEventListener('pointermove', ev => { if (ev.pointerId === id) { const p = k.toSvg(ev); move(p.x - off[0], p.y - off[1]); } });
  for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) g.addEventListener(e, () => { id = null; look(); });
  g.addEventListener('pointerenter', () => { hover = true; look(); });
  g.addEventListener('pointerleave', () => { hover = false; look(); });
  g.addEventListener('focus', () => { focus = true; look(); });
  g.addEventListener('blur', () => { focus = false; look(); });
  const KEYS = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  g.addEventListener('keydown', ev => { if (!KEYS[ev.key]) return; ev.preventDefault(); key(...KEYS[ev.key]); });
  return { g, at(x, y) { X = x; Y = y; g.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`); } };
}

// 화면 점들의 볼록 껍질(반시계). 육각 볼트 머리를 비스듬히 본 윤곽에 쓴다.
export function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
