// 21–22장 시뮬레이션 장면 도우미(2026-12-07). 21장과 22장 폴더에 같은 내용으로 둔다.
// 수 표기(유효숫자 3자리, |x| ≥ 10⁴ 또는 < 10⁻²이면 지수), 기울인 굵은 기호, 글자 흰 테두리, 대전 구슬, 끌기 손잡이,
// 화살표 눈금(1·2·5 단위를 늘리기만 하다가 화살표가 아주 짧아지면 줄인다), 겹치지 않는 이름 자리 고르기.
export const SERIF = 'Times New Roman, serif';
export const QPOS = '#E69F00', QNEG = '#56B4E9', QTEST = '#F0E442';
export const EFLD = '#009E73', FORCE = '#D55E00', BLUE = '#0072B2', PINK = '#CC79A7', CRIMSON = '#840025', INK = '#1a1a1a';
export const scaleOf = (w, h) => Math.max(1, Math.min(1.8, Math.min(h, 0.75 * w) / 240));

// 유효숫자 3자리. [가수 문자열, 지수 또는 null]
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
// KaTeX 글. 음수 부호는 KaTeX가 빼기 기호(U+2212)로 그린다.
export function num(x, plus = false) {
  const [m, e] = sig3(x), s = plus && x > 0 ? '+' : '';
  return e === null ? s + m : `${s}${m}\\times10^{${e}}`;
}
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
// SVG 글. 음수는 U+2212, 지수는 위첨자 숫자.
export function numTxt(x) {
  const [m, e] = sig3(x), mm = m.replace('-', '−');
  return e === null ? mm : `${mm}×10${String(e).split('').map(c => SUP[c]).join('')}`;
}

// 눈금 막대 글처럼 소수점 아래 끝 0을 뺀 SVG 글(1.00 → 1, 0.500 → 0.5, 2.00×10³ → 2×10³)
export const numShort = x => numTxt(x).replace(/(\.\d*?)0+(?=×|$)/, '$1').replace(/\.(?=×|$)/, '');

// 1·2·5 × 10^k 가운데 x 이상인 가장 작은 값
export function nice125(x) {
  const e = 10 ** Math.floor(Math.log10(x)), d = x / e;
  return (d <= 1 + 1e-9 ? 1 : d <= 2 + 1e-9 ? 2 : d <= 5 + 1e-9 ? 5 : 10) * e;
}
// 화살표 축척(값 1당 px). 가장 긴 화살표(vmax)가 max px를 넘거나 max px의 1/20보다 짧아질 때만 vmax가 0.85 max px가 되게 다시 맞추고
// 그 사이에서는 그대로 두어 거리를 두 배로 하면 화살표가 1/4로 주는 것이 보인다.
export function arrowScale(s, vmax, max) {
  if (!(vmax > 0)) return s || 0;
  if (!s || vmax * s > max + 1e-9 || vmax * s < max / 20) return 0.85 * max / vmax;
  return s;
}
// 눈금 막대 값. 축척 s에서 막대가 대략 0.3 max px가 되는 1·2·5 값
export const barValue = (s, max) => nice125(0.3 * max / s);

export const halo = (t, wd = 4) => { for (const [k, v] of Object.entries({ stroke: '#ffffff', 'stroke-width': wd, 'stroke-linejoin': 'round', 'paint-order': 'stroke' })) t.setAttribute(k, v); return t; };

// 기울인 기호. vec이면 굵게(교재의 벡터 표기). sub는 아래첨자, pre는 앞에 붙는 −, + 같은 글.
export function sym(k, color, base, { sub = '', size = 20, vec = true, pre = '' } = {}, parent) {
  const t = k.el('text', { fill: color, 'font-size': size, 'font-weight': vec ? 700 : 400, 'font-style': 'italic', 'font-family': SERIF, 'text-anchor': 'middle' }, parent);
  t.innerHTML = (pre ? `<tspan font-style="normal">${pre}</tspan>` : '') + base + (sub ? `<tspan font-size="${Math.round(size * 0.7)}" dy="${Math.round(size * 0.28)}">${sub}</tspan>` : '');
  return halo(t, 3.5);
}

// 대전 구슬의 그라디언트를 svg defs에 넣는다(id 앞머리 pre).
export function ballDefs(svg, pre) {
  const defs = svg.querySelector('defs');
  if (defs.querySelector(`#${pre}pos`)) return;
  const g = (id, c0, c1, c2) => `<radialGradient id="${pre}${id}" cx="0.35" cy="0.32" r="0.75"><stop offset="0" stop-color="${c0}"/><stop offset="0.45" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>`;
  defs.insertAdjacentHTML('beforeend', g('pos', '#fff3d6', QPOS, '#b87800') + g('neg', '#eef8ff', QNEG, '#2d86b8') + g('zero', '#ffffff', '#c9ced3', '#7f878f') + g('test', '#fffbe0', QTEST, '#b5a800'));
}
// 대전 구슬(검정 테두리, 가운데 +/−). sign 1, −1, 0(중성 금속). g 안에 그리고 (0, 0)이 중심이다.
export function ball(k, g, sign, R, pre, kind) {
  g.replaceChildren();
  const id = kind ?? (sign > 0 ? 'pos' : sign < 0 ? 'neg' : 'zero');
  k.el('circle', { r: R, fill: `url(#${pre}${id})`, stroke: INK, 'stroke-width': Math.max(1.2, R / 12) }, g);
  if (sign && kind !== 'test') {
    const s = R * 0.55;
    k.el('path', { d: sign > 0 ? `M${-s},0 H${s} M0,${-s} V${s}` : `M${-s},0 H${s}`, stroke: INK, 'stroke-width': Math.max(2, R / 6), 'stroke-linecap': 'round' }, g);
  }
}

// 끌기 손잡이(11장 view.js와 같은 꼴). move(X, Y)는 잡은 차이를 뺀 SVG 좌표, key(dx, dy)는 방향키 한 번.
// body를 주면 그 요소(구슬 등)를 잡아도 끌린다.
export function grip(k, color, { name, move, key, K = 1, body = null, ring = true }, parent) {
  const r0 = 7.5 * K;
  const g = k.el('g', { tabindex: 0, role: 'button', 'aria-label': name, style: 'cursor: grab; outline: none' }, parent);
  const glow = k.el('circle', { r: r0 * 1.9, fill: color, 'fill-opacity': 0 }, g);
  k.el('circle', { r: Math.max(20, r0 * 2.3), fill: 'transparent' }, g);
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
    id = ev.pointerId; g.setPointerCapture(id); look();
  };
  g.addEventListener('pointerdown', down);
  body?.addEventListener('pointerdown', down);
  g.addEventListener('pointermove', ev => { if (ev.pointerId === id) { const p = k.toSvg(ev); move(p.x - off[0], p.y - off[1]); } });
  for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) g.addEventListener(e, () => { id = null; look(); });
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

// 굽은 화살표(호). 흰 테두리 선 끝에 삼각형 머리. set(pts)는 화면 점 목록이고 머리보다 짧으면 숨긴다.
export function curvedArrow(k, color, { bw = 3, hl = 11, hw = 12 } = {}, parent) {
  const g = k.el('g', {}, parent);
  const edge = k.el('polyline', { fill: 'none', stroke: '#ffffff', 'stroke-width': bw + 3, 'stroke-linejoin': 'round' }, g);
  const body = k.el('polyline', { fill: 'none', stroke: color, 'stroke-width': bw, 'stroke-linejoin': 'round' }, g);
  const head = k.el('polygon', { fill: color, stroke: '#ffffff', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, g);
  const P = pts => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return {
    g,
    set(pts) {
      let len = 0;
      for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      g.style.display = len < hl * 1.2 ? 'none' : '';
      if (len < hl * 1.2) return;
      const T = pts[pts.length - 1];
      let acc = 0, i = pts.length - 1, B = pts[0];
      for (; i > 0; i--) {
        const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        if (acc + d >= hl) { const f = (hl - acc) / d; B = [pts[i][0] + (pts[i - 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i - 1][1] - pts[i][1]) * f]; break; }
        acc += d;
      }
      const keep = [...pts.slice(0, i), B];
      for (const e of [edge, body]) e.setAttribute('points', P(keep));
      const L = Math.hypot(T[0] - B[0], T[1] - B[1]) || 1, ux = (T[0] - B[0]) / L, uy = (T[1] - B[1]) / L, nx = -uy * hw / 2, ny = ux * hw / 2;
      head.setAttribute('points', P([[B[0] - ux * 2 + nx, B[1] - uy * 2 + ny], T, [B[0] - ux * 2 - nx, B[1] - uy * 2 - ny]]));
    },
  };
}

// 화살표 눈금 막대. set(len, txt)로 막대 길이(px)와 값을 적는다. (x, y)는 막대 오른쪽 끝.
export function scaleBar(k, { x, y, size = 14, color = INK }, parent) {
  const g = k.el('g', {}, parent);
  const p = k.el('path', { stroke: color, 'stroke-width': 1.6, fill: 'none' }, g);
  const t = halo(k.el('text', { y: y - 9, 'text-anchor': 'middle', 'font-size': size, fill: color }, g), 3);
  return { g, set(len, txt) {
    g.style.display = txt && len > 0 ? '' : 'none';
    if (!txt || !(len > 0)) return;
    p.setAttribute('d', `M${(x - len).toFixed(1)},${y - 5} V${y + 5} M${(x - len).toFixed(1)},${y} H${x} M${x},${y - 5} V${y + 5}`);
    t.setAttribute('x', (x - len / 2).toFixed(1)); t.textContent = txt;
  } };
}

const hit = (a, b, pad = 1) => a.x < b.x + b.width + pad && b.x < a.x + a.width + pad && a.y < b.y + b.height + pad && b.y < a.y + a.height + pad;
// 이름 자리 고르기. items = [{ t: text 요소, at: [x, y] 기준점, dir: [ux, uy] 먼저 둘 쪽, r: 기준점에서 떨어질 거리 }].
// 먼저 둘 쪽에서 시작해 ±30°씩 돌린 자리와 1.7배 먼 자리를 차례로 시험해 이미 놓은 이름, 장애물(rects), 경계(box) 어느 것과도
// 겹치지 않는 첫 자리에 둔다. 모두 겹치면 첫 자리에 둔다. 숨긴 요소는 건너뛴다.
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
      const b0 = it.t.getBBox();
      const y = cy - (b0.y + b0.height / 2);   // 글자 상자 가운데를 (cx, cy)에 맞춘다
      it.t.setAttribute('y', y.toFixed(1));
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
// 선분 (x1, y1)–(x2, y2)를 감싼 상자(이름 자리 고를 때 화살표를 장애물로 넣는다). 굵기 w.
export const segBox = (x1, y1, x2, y2, w = 8) => ({ x: Math.min(x1, x2) - w / 2, y: Math.min(y1, y2) - w / 2, width: Math.abs(x2 - x1) + w, height: Math.abs(y2 - y1) + w });
// 화살표를 짧은 상자 여러 개로 나눠 장애물로 쓴다(비스듬한 화살표를 큰 상자 하나로 막지 않게).
export function arrowBoxes(x1, y1, x2, y2, w = 10) {
  const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 24)), out = [];
  for (let i = 0; i < n; i++) out.push(segBox(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, x1 + (x2 - x1) * (i + 1) / n, y1 + (y2 - y1) * (i + 1) / n, w));
  return out;
}
// 읽기 칸이 svg 안에서 차지하는 상자(svg 좌표, 1 단위 = 1 px)
export function readoutBox(svg) {
  const r = svg.parentElement.querySelector('.readout')?.getBoundingClientRect(), s = svg.getBoundingClientRect();
  return r && r.width ? { x: r.left - s.left - 4, y: r.top - s.top - 4, width: r.width + 8, height: r.height + 8 } : { x: 0, y: 0, width: 0, height: 0 };
}
