// 27–29장 시뮬레이션 측정 도우미(2026-12-08). 27, 28, 29장 폴더에 같은 내용으로 둔다.
// 수 표기(유효숫자 3자리, |x| ≥ 10⁴ 또는 < 10⁻²이면 지수, 음수는 U+2212), 글자 흰 테두리, 끌기 손잡이, 이름 자리 고르기,
// 디지털 계기 화면(LCD), "기록" 점을 찍는 그래프 칸(교재 식 기준선, 지금 점, 기록 점, 맞춘 직선의 글).
export const SERIF = 'Times New Roman, serif';
export const MONO = 'ui-monospace, Menlo, Consolas, monospace';
export const INK = '#1a1a1a', BLUE = '#0072B2', PINK = '#CC79A7', ORANGE = '#D55E00', GREEN = '#009E73', BLACK = '#000000', CRIMSON = '#840025';

function sig3(x) {
  if (x === 0 || !Number.isFinite(x)) return ['0', null];
  const a = Math.abs(Number(x.toPrecision(3)));
  if (a >= 1e4 || a < 1e-2) {
    let e = Math.floor(Math.log10(a)), m = x / 10 ** e;
    if (Math.abs(+m.toFixed(2)) >= 10) { e += 1; m = x / 10 ** e; }
    return [m.toFixed(2), e];
  }
  const r = Number(x.toPrecision(3)), d = Math.max(0, 2 - Math.floor(Math.log10(Math.abs(r))));
  return [r.toFixed(d), null];
}
// KaTeX 글(음수 부호는 KaTeX가 U+2212로 그린다)
export function num(x, plus = false) {
  const [m, e] = sig3(x), s = plus && x > 0 ? '+' : '';
  return e === null ? s + m : `${s}${m}\\times10^{${e}}`;
}
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
// SVG 글. 음수는 U+2212, 지수는 위첨자 숫자
export function numTxt(x, plus = false) {
  const [m, e] = sig3(x), mm = (plus && x > 0 ? '+' : '') + m.replace('-', '−');
  return e === null ? mm : `${mm}×10${String(e).split('').map(c => SUP[c]).join('')}`;
}
// 눈금 숫자처럼 끝 0을 뺀 글(1.00 → 1, 0.500 → 0.5)
export const numShort = x => numTxt(x).replace(/(\.\d*?)0+(?=×|$)/, '$1').replace(/\.(?=×|$)/, '');
// 1·1.25·1.5·2·2.5·3·4·5·6·8 × 10^k 가운데 m 이상인 가장 작은 값(그래프 끝값)
export function upTo(m) {
  if (!(m > 0)) return 1;
  const e = 10 ** Math.floor(Math.log10(m));
  for (const d of [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (d * e >= m * (1 - 1e-9)) return +(d * e).toPrecision(6);
  return 10 * e;
}
// 0에서 m까지 4–6칸 눈금 간격
export function tickStep(m) {
  const e = 10 ** Math.floor(Math.log10(m / 5));
  for (const d of [1, 2, 2.5, 5, 10]) if (m / (d * e) <= 6 + 1e-9) return d * e;
  return 10 * e;
}
// 원점을 지나는 직선 y = ax의 최소제곱 기울기, 일반 직선 y = a + bx의 [절편, 기울기]
export const slopeThroughOrigin = P => { let sxy = 0, sxx = 0; for (const [x, y] of P) { sxy += x * y; sxx += x * x; } return sxx > 0 ? sxy / sxx : null; };
export function lineFit(P) {
  const n = P.length; if (n < 2) return null;
  let sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (const [x, y] of P) { sx += x; sy += y; sxx += x * x; sxy += x * y; }
  const D = n * sxx - sx * sx; if (Math.abs(D) < 1e-30) return null;
  const b = (n * sxy - sx * sy) / D; return [(sy - b * sx) / n, b];
}

export const halo = (t, wd = 4) => { for (const [k, v] of Object.entries({ stroke: '#ffffff', 'stroke-width': wd, 'stroke-linejoin': 'round', 'paint-order': 'stroke' })) t.setAttribute(k, v); return t; };
// 기울인 기호와 아래첨자. vec이면 굵게
export function sym(k, color, base, { sub = '', size = 20, vec = false, pre = '' } = {}, parent) {
  const t = k.el('text', { fill: color, 'font-size': size, 'font-weight': vec ? 700 : 400, 'font-style': 'italic', 'font-family': SERIF, 'text-anchor': 'middle' }, parent);
  t.innerHTML = (pre ? `<tspan font-style="normal">${pre}</tspan>` : '') + base + (sub ? `<tspan font-size="${Math.round(size * 0.7)}" dy="${Math.round(size * 0.28)}">${sub}</tspan>` : '');
  return halo(t, 3.5);
}
export const italic = (s, sub = '') => `<tspan font-style="italic" font-family="${SERIF}" font-size="1.15em">${s}</tspan>` + (sub ? `<tspan font-size="0.75em" dy="0.3em">${sub}</tspan><tspan dy="-0.3em"></tspan>` : '');

// 끌기 손잡이. move(x, y)는 끄는 동안 svg 좌표로 불린다. key(dx, dy)는 방향키. body를 주면 그 요소를 잡아도 끈다.
export function grip(k, color, { name, move, key = () => {}, K = 1, body = null, ring = true, start = () => {}, end = () => {} }, parent) {
  const r0 = 7.5 * K;
  const g = k.el('g', { tabindex: 0, role: 'button', 'aria-label': name, style: 'cursor: grab; outline: none' }, parent);
  const glow = k.el('circle', { r: r0 * 1.9, fill: color, 'fill-opacity': 0 }, g);
  k.el('circle', { r: Math.max(18, r0 * 2.3), fill: 'transparent' }, g);
  const rg = ring ? k.el('circle', { r: r0, fill: '#ffffff', stroke: color, 'stroke-width': 3 }, g) : null;
  let id = null, off = [0, 0], X = 0, Y = 0, hover = false, focus = false;
  const look = () => {
    glow.setAttribute('fill-opacity', id !== null ? 0.28 : hover || focus ? 0.18 : 0);
    rg?.setAttribute('r', id !== null ? r0 * 1.2 : r0);
    g.style.cursor = id !== null ? 'grabbing' : 'grab';
    if (body) body.style.cursor = g.style.cursor;
  };
  const down = ev => {
    ev.preventDefault(); ev.stopPropagation();
    const p = k.toSvg(ev); off = [p.x - X, p.y - Y];
    id = ev.pointerId; g.setPointerCapture(id); look(); start();
  };
  g.addEventListener('pointerdown', down);
  body?.addEventListener('pointerdown', down);
  g.addEventListener('pointermove', ev => { if (ev.pointerId === id) { const p = k.toSvg(ev); move(p.x - off[0], p.y - off[1]); } });
  for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) g.addEventListener(e, () => { if (id !== null) { id = null; look(); end(); } });
  for (const t of [g, body].filter(Boolean)) {
    t.addEventListener('pointerenter', () => { hover = true; look(); });
    t.addEventListener('pointerleave', () => { hover = false; look(); });
  }
  g.addEventListener('focus', () => { focus = true; look(); });
  g.addEventListener('blur', () => { focus = false; look(); });
  const KEYS = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  g.addEventListener('keydown', ev => { if (!KEYS[ev.key]) return; ev.preventDefault(); key(...KEYS[ev.key]); });
  return { g, get dragging() { return id !== null; }, at(x, y) { X = x; Y = y; g.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`); } };
}

const hit = (a, b, pad = 1) => a.x < b.x + b.width + pad && b.x < a.x + a.width + pad && a.y < b.y + b.height + pad && b.y < a.y + a.height + pad;
// 이름 자리 고르기. items = [{ t, at: [x, y], dir: [ux, uy], r }]. 먼저 둘 쪽에서 ±30°씩 돌리고 1.7배 멀리 가며
// 이미 놓은 이름, 장애물(rects), 경계(box)와 겹치지 않는 첫 자리에 둔다. 숨긴 요소는 건너뛴다.
export function placeLabels(items, rects = [], box = null) {
  const placed = [...rects];
  for (const it of items) {
    if (it.t.style.display === 'none') continue;
    const [ux, uy] = it.dir, base = Math.atan2(uy, ux), tries = [];
    for (const f of [1, 1.7, 2.5, 3.5]) for (const d of [0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150, 180]) tries.push([base + d * Math.PI / 180, f]);
    let best = null;
    for (const [a, f] of tries) {
      const cx = it.at[0] + Math.cos(a) * it.r * f, cy = it.at[1] + Math.sin(a) * it.r * f;
      it.t.setAttribute('x', cx.toFixed(1)); it.t.setAttribute('y', '0');
      const b0 = it.t.getBBox(), y = cy - (b0.y + b0.height / 2);
      const b = { x: b0.x, y: b0.y + y, width: b0.width, height: b0.height };
      const out = box && (b.x < box.x || b.y < box.y || b.x + b.width > box.x + box.width || b.y + b.height > box.y + box.height);
      if (!out && !placed.some(p => hit(p, b))) { best = { cx, y, b }; break; }
      best ??= { cx, y, b };
    }
    it.t.setAttribute('x', best.cx.toFixed(1)); it.t.setAttribute('y', best.y.toFixed(1));
    placed.push(best.b);
  }
  return placed;
}
// 읽기 칸이 svg 안에서 차지하는 상자(svg 좌표)
export function readoutBox(svg) {
  const r = svg.parentElement.querySelector('.readout')?.getBoundingClientRect(), s = svg.getBoundingClientRect();
  return r && r.width ? { x: r.left - s.left - 4, y: r.top - s.top - 4, width: r.width + 8, height: r.height + 8 } : { x: 0, y: 0, width: 0, height: 0 };
}

// 디지털 계기 화면. 어두운 몸통에 연두 LCD, 오른쪽 맞춤 글. (x, y)는 왼쪽 위. set(txt)는 글이 넘치면 글자를 줄인다.
export function lcd(k, { x, y, w, h, size = 15, title = '' }, parent) {
  const g = k.el('g', {}, parent);
  k.el('rect', { x, y, width: w, height: h, rx: 6, fill: '#3a4047', stroke: '#16191c', 'stroke-width': 1.2 }, g);
  const top = title ? size * 0.95 : 0;
  if (title) k.el('text', { x: x + w / 2, y: y + top + 1, 'text-anchor': 'middle', 'font-size': size * 0.72, fill: '#e8ecef' }, g).textContent = title;
  k.el('rect', { x: x + 5, y: y + 5 + top, width: w - 10, height: h - 10 - top, rx: 3, fill: '#cfdcc0', stroke: '#16191c', 'stroke-width': 1 }, g);
  const t = k.el('text', { x: x + w - 10, y: y + top + (h - top) / 2 + size * 0.36, 'text-anchor': 'end', 'font-size': size, 'font-family': MONO, fill: '#1a1a1a' }, g);
  const room = w - 20;
  return { g, set(s) {
    t.textContent = s; t.setAttribute('font-size', size);
    const tw = t.getBBox().width; if (tw > room) t.setAttribute('font-size', (size * room / tw).toFixed(1));
  } };
}

// 기록 그래프 한 칸. 4변 테두리, 격자, 눈금, 축 이름(위 왼쪽 세로축, 아래 오른쪽 가로축).
// draw({ xr: [x0, x1], yr: [y0, y1], curves: [{ f, color, dash, width }], pts: [{ x, y, on }], cur: { x, y } | null })
// 기록 점은 검정(지금 설정과 같은 묶음이면 채움, 아니면 속 빈 점), 지금 값은 주황 고리다. log: [가로 로그, 세로 로그]
export function recPlot(k, { L, T, R, B, xname, yname, id, log = [false, false], fs = 13 }) {
  const { el } = k, small = { 'font-size': fs, fill: '#555555' };
  el('rect', { x: L, y: T, width: R - L, height: B - T, fill: '#ffffff', stroke: INK, 'stroke-width': 1.2 });
  const grid = el('g');
  el('rect', { x: L, y: T, width: R - L, height: B - T }, el('clipPath', { id }));
  const clip = `url(#${id})`;
  const xn = el('text', { x: R, y: B + 36, 'text-anchor': 'end', 'font-size': 15, fill: INK }); xn.innerHTML = xname;
  const yn = el('text', { x: L - 4, y: T - 9, 'font-size': 15, fill: INK }); yn.innerHTML = yname;
  const lines = el('g', { 'clip-path': clip }), dots = el('g', { 'clip-path': clip });
  const now = el('circle', { r: 7, fill: 'none', stroke: ORANGE, 'stroke-width': 2.6 });
  const P = { L, T, R, B, xn, yn, clip, layer: el('g') };
  const map = (v, [a, b], lg, p0, p1) => p0 + (p1 - p0) * (lg ? (Math.log10(v) - Math.log10(a)) / (Math.log10(b) - Math.log10(a)) : (v - a) / (b - a));
  P.draw = ({ xr, yr, curves = [], pts = [], cur = null }) => {
    P.gx = v => map(v, xr, log[0], L, R); P.gy = v => map(v, yr, log[1], B, T);
    const key = JSON.stringify([xr, yr]);
    if (key !== P.key) {
      P.key = key; grid.replaceChildren();
      const ticks = (r, lg) => {
        if (lg) { const out = []; for (let e = Math.ceil(Math.log10(r[0]) - 1e-9); e <= Math.log10(r[1]) + 1e-9; e++) out.push(10 ** e); return out; }
        const st = tickStep(r[1] - r[0]), out = [];
        for (let v = Math.ceil(r[0] / st - 1e-9) * st; v <= r[1] + 1e-9 * Math.abs(r[1] || 1); v += st) out.push(Math.abs(v) < st * 1e-9 ? 0 : v);
        return out;
      };
      const lab = (v, lg) => lg ? `10<tspan dy="-6" font-size="10">${String(Math.round(Math.log10(v))).replace('-', '−')}</tspan>` : numShort(v);
      for (const v of ticks(xr, log[0])) {
        const X = P.gx(v);
        el('line', { x1: X, y1: T, x2: X, y2: B, stroke: '#ececec' }, grid);
        el('line', { x1: X, y1: B, x2: X, y2: B + 5, stroke: INK }, grid);
        el('text', { x: X, y: B + 19, 'text-anchor': 'middle', ...small }, grid).innerHTML = lab(v, log[0]);
      }
      for (const v of ticks(yr, log[1])) {
        const Y = P.gy(v);
        el('line', { x1: L, y1: Y, x2: R, y2: Y, stroke: v === 0 ? '#bdbdbd' : '#ececec' }, grid);
        el('line', { x1: L - 5, y1: Y, x2: L, y2: Y, stroke: INK }, grid);
        el('text', { x: L - 8, y: Y + 4, 'text-anchor': 'end', ...small }, grid).innerHTML = lab(v, log[1]);
      }
    }
    lines.replaceChildren();
    for (const c of curves) {
      const out = [], n = 240;
      for (let i = 0; i <= n; i++) {
        const u = log[0] ? 10 ** (Math.log10(xr[0]) + (Math.log10(xr[1]) - Math.log10(xr[0])) * i / n) : xr[0] + (xr[1] - xr[0]) * i / n;
        const v = c.f(u);
        if (!Number.isFinite(v) || (log[1] && v <= 0)) { if (out.length) { el('polyline', { points: out.join(' '), fill: 'none', stroke: c.color, 'stroke-width': c.width ?? 2.5, ...(c.dash ? { 'stroke-dasharray': c.dash } : {}) }, lines); out.length = 0; } continue; }
        const Y = Math.max(T - 60, Math.min(B + 60, P.gy(v)));
        out.push(`${P.gx(u).toFixed(1)},${Y.toFixed(1)}`);
      }
      if (out.length) el('polyline', { points: out.join(' '), fill: 'none', stroke: c.color, 'stroke-width': c.width ?? 2.5, ...(c.dash ? { 'stroke-dasharray': c.dash } : {}) }, lines);
    }
    dots.replaceChildren();
    for (const p of pts) el('circle', { cx: P.gx(p.x), cy: P.gy(p.y), r: 5, fill: p.on === false ? '#ffffff' : INK, stroke: INK, 'stroke-width': 1.5, opacity: p.on === false ? 0.55 : 1 }, dots);
    now.style.display = cur ? '' : 'none';
    if (cur) { now.setAttribute('cx', Math.max(L, Math.min(R, P.gx(cur.x))).toFixed(1)); now.setAttribute('cy', Math.max(T, Math.min(B, P.gy(cur.y))).toFixed(1)); }
  };
  return P;
}
// 범례 한 줄(오른쪽 끝 x에서 왼쪽으로). items = [{ kind: 'line' | 'dot' | 'now', color, dash, text }]
export function legend(k, x, y, items, parent, fs = 14) {
  const g = k.el('g', {}, parent);
  for (const it of items) {
    const t = k.el('text', { x, y: y + 5, 'text-anchor': 'end', 'font-size': fs, fill: INK }, g); t.innerHTML = it.text;
    x -= t.getBBox().width + 8;
    if (it.kind === 'line') k.el('line', { x1: x - 24, x2: x, y1: y, y2: y, stroke: it.color, 'stroke-width': 2.5, ...(it.dash ? { 'stroke-dasharray': it.dash } : {}) }, g);
    else if (it.kind === 'dot') k.el('circle', { cx: x - 8, cy: y, r: 5, fill: INK }, g);
    else k.el('circle', { cx: x - 8, cy: y, r: 6, fill: 'none', stroke: ORANGE, 'stroke-width': 2.5 }, g);
    x -= (it.kind === 'line' ? 24 : 16) + 18;
  }
  return g;
}
