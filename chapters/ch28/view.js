// 28장 시뮬레이션 장면 도우미. 비스듬히 본 3차원 투영(정사영), 시점 돌리기, 기울인 기호, 대전 입자 공, 자석 극, 자기장 선.
// 세계 좌표는 오른손 좌표계이고 z가 위다. yaw는 z축 둘레로 돌린 각, pitch는 시선이 수평면과 이루는 각(90°이면 위에서 내려다봄)이다.
export const SERIF = 'Times New Roman, serif';
export const INK = '#1a1a1a';
export const BFLD = '#CC79A7', VEL = '#0072B2', FORCE = '#D55E00', QPOS = '#E69F00', QNEG = '#56B4E9';
export const scaleOf = (w, h) => Math.max(1, Math.min(1.7, Math.min(h, 0.75 * w) / 260));
export const ptsAttr = pts => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
export const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;

// 카메라. set으로 바꾸고 p(점)는 [X, Y, 깊이](깊이가 클수록 멀다)를 돌려준다.
export function camera({ yaw = 0, pitch = 30, s = 100, cx = 0, cy = 0 } = {}) {
  const c = { yaw, pitch, s, cx, cy };
  c.p = ([x, y, z]) => {
    const a = rad(c.yaw), b = rad(c.pitch), x1 = x * Math.cos(a) - y * Math.sin(a), y1 = x * Math.sin(a) + y * Math.cos(a);
    return [c.cx + c.s * x1, c.cy - c.s * (z * Math.cos(b) + y1 * Math.sin(b)), y1 * Math.cos(b) - z * Math.sin(b)];
  };
  // 화면 점을 수평면 z = z0 위로 되돌린다(pitch가 0이 아닐 때).
  c.unproject = (X, Y, z0 = 0) => {
    const a = rad(c.yaw), b = rad(c.pitch), x1 = (X - c.cx) / c.s, y1 = ((c.cy - Y) / c.s - z0 * Math.cos(b)) / Math.sin(b);
    return [x1 * Math.cos(a) + y1 * Math.sin(a), -x1 * Math.sin(a) + y1 * Math.cos(a), z0];
  };
  return c;
}

// 빈 곳을 끌면 시점이 돈다. target 위에서 시작한 끌기만 받는다(손잡이는 stopPropagation한다).
export function orbit(target, cam, redraw, { pitchMin = 5, pitchMax = 90 } = {}) {
  let id = null, x0 = 0, y0 = 0, a0 = 0, b0 = 0;
  target.style.cursor = 'move';
  target.addEventListener('pointerdown', ev => { id = ev.pointerId; x0 = ev.clientX; y0 = ev.clientY; a0 = cam.yaw; b0 = cam.pitch; target.setPointerCapture(id); });
  target.addEventListener('pointermove', ev => {
    if (ev.pointerId !== id) return;
    cam.yaw = a0 - (ev.clientX - x0) * 0.4;
    cam.pitch = Math.max(pitchMin, Math.min(pitchMax, b0 + (ev.clientY - y0) * 0.4));
    redraw();
  });
  for (const e of ['pointerup', 'pointercancel']) target.addEventListener(e, () => { id = null; });
}

export const halo = (t, wd = 4) => { for (const [k, v] of Object.entries({ stroke: '#ffffff', 'stroke-width': wd, 'stroke-linejoin': 'round', 'paint-order': 'stroke' })) t.setAttribute(k, v); return t; };
// 기울인 굵은 기호(아래 첨자 가능)
export function sym(el, color, base, sub = '', size = 20, parent) {
  const t = el('text', { fill: color, 'font-size': size, 'font-weight': 700, 'font-style': 'italic', 'font-family': SERIF, 'text-anchor': 'middle' }, parent);
  t.innerHTML = base + (sub ? `<tspan font-size="${Math.round(size * 0.68)}" dy="${Math.round(size * 0.28)}" font-style="${/^\d/.test(sub) ? 'normal' : 'italic'}">${sub}</tspan>` : '');
  return halo(t, 3.5);
}
export const place = (t, x, y) => { t.setAttribute('x', x.toFixed(1)); t.setAttribute('y', y.toFixed(1)); };

// 대전 입자 공. 양전하는 주황 채움에 +, 음전하는 하늘색 채움에 −, 0이면 회색. 검정 테두리와 흰 반사광.
export function particle(el, parent) {
  const g = el('g', {}, parent);
  const c = el('circle', { stroke: '#000000', 'stroke-width': 1.3 }, g);
  const hi = el('ellipse', { fill: '#ffffff', 'fill-opacity': 0.55 }, g);
  const s = el('text', { 'text-anchor': 'middle', 'font-weight': 700, fill: '#1a1a1a' }, g);
  return {
    g,
    set(x, y, r, q) {
      c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', r);
      c.setAttribute('fill', q > 0 ? QPOS : q < 0 ? QNEG : '#c8c8c8');
      for (const [k, v] of Object.entries({ cx: x - r * 0.35, cy: y - r * 0.4, rx: r * 0.32, ry: r * 0.2 })) hi.setAttribute(k, v);
      s.setAttribute('x', x); s.setAttribute('y', y + r * 0.42); s.setAttribute('font-size', r * 1.35);
      s.textContent = q > 0 ? '+' : q < 0 ? '−' : '';
    },
  };
}

// 굵은 화살표를 3차원 두 점 사이에 놓는다(bigArrow를 받아 투영).
export const arrow3 = (cam, ar, a, b) => { const P = cam.p(a), Q = cam.p(b); ar.set(P[0], P[1], Q[0], Q[1]); return [P, Q]; };

// 자석 극 덩어리(직육면체). 앞쪽 면부터 그리지 않도록 깊이로 면을 정렬한다. 색은 쇠 회색, 한 면에 글자.
export function block(el, parent, cam, [x0, x1], [y0, y1], [z0, z1], { face = '#b4bcc4', label = '', lx, size = 20 } = {}) {
  const V = (i, j, k) => [[x0, x1][i], [y0, y1][j], [z0, z1][k]];
  const faces = [
    { q: [V(0, 0, 0), V(0, 1, 0), V(0, 1, 1), V(0, 0, 1)], n: [-1, 0, 0] }, { q: [V(1, 0, 0), V(1, 1, 0), V(1, 1, 1), V(1, 0, 1)], n: [1, 0, 0] },
    { q: [V(0, 0, 0), V(1, 0, 0), V(1, 0, 1), V(0, 0, 1)], n: [0, -1, 0] }, { q: [V(0, 1, 0), V(1, 1, 0), V(1, 1, 1), V(0, 1, 1)], n: [0, 1, 0] },
    { q: [V(0, 0, 0), V(1, 0, 0), V(1, 1, 0), V(0, 1, 0)], n: [0, 0, -1] }, { q: [V(0, 0, 1), V(1, 0, 1), V(1, 1, 1), V(0, 1, 1)], n: [0, 0, 1] },
  ];
  const shade = n => { const a = rad(cam.yaw), b = rad(cam.pitch); const y1 = n[0] * Math.sin(a) + n[1] * Math.cos(a), d = y1 * Math.cos(b) - n[2] * Math.sin(b); return d; };
  const L = ['#d7dde2', '#aeb7bf', '#8b959e'];
  const vis = faces.map(f => ({ ...f, d: shade(f.n) })).filter(f => f.d < 1e-6).sort((p, q) => q.d - p.d);
  vis.forEach((f, i) => {
    const P = f.q.map(cam.p);
    const light = f.n[2] > 0 ? L[0] : Math.abs(f.n[0]) > 0 ? L[1] : L[2];
    el('polygon', { points: ptsAttr(P), fill: f.n[0] && label ? face : light, stroke: '#4b5258', 'stroke-width': 1, 'stroke-linejoin': 'round' }, parent);
  });
  if (label) {
    const c = cam.p([lx ?? (x0 + x1) / 2, (y0 + y1) / 2, z1 + 0.02 * (z1 - z0)]);
    const t = el('text', { x: c[0], y: c[1], 'text-anchor': 'middle', 'font-size': size, 'font-weight': 800, fill: '#1a1a1a' }, parent);
    t.textContent = label;
    halo(t, 3);
  }
}

// 이름 글자끼리, 그리고 읽기 칸과 겹치지 않게 옮긴다. labels는 중요한 순서이고 앞의 것이 제자리를 먼저 갖는다.
// 겹치면 위, 아래, 옆, 대각선으로 조금씩 더 멀리 옮겨 보고 처음으로 비는 자리에 둔다(화면 px = SVG 단위).
const STEPS = [[0, 0], [0, -16], [0, 16], [18, 0], [-18, 0], [0, -28], [0, 28], [26, -18], [-26, -18], [26, 18], [-26, 18], [0, -42], [0, 42], [40, 0], [-40, 0]];
export function declutter(labels, avoid = []) {
  const placed = [...avoid];
  const hit = r => placed.some(p => r.left < p.right - 1 && r.right > p.left + 1 && r.top < p.bottom - 1 && r.bottom > p.top + 1);
  for (const t of labels) {
    if (!t || t.style.display === 'none' || !t.textContent.trim()) continue;
    const x0 = +t.getAttribute('x'), y0 = +t.getAttribute('y');
    let done = false;
    for (const [dx, dy] of STEPS) {
      t.setAttribute('x', (x0 + dx).toFixed(1)); t.setAttribute('y', (y0 + dy).toFixed(1));
      const r = t.getBoundingClientRect();
      if (!hit(r)) { placed.push(r); done = true; break; }
    }
    if (!done) { t.setAttribute('x', x0.toFixed(1)); t.setAttribute('y', y0.toFixed(1)); placed.push(t.getBoundingClientRect()); }
  }
}
export const readoutRect = () => document.querySelector('.readout')?.getBoundingClientRect();
