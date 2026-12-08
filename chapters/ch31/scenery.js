// 31장 시뮬레이션 장면 공용 그림. 재질 그러데이션, 회로 소자(도선, 저항, 축전기, 인덕터, 교류 발전기), 수치 표기, 끌기,
// 오실로스코프처럼 한 화면 폭(창)씩 넘겨 가며 그리는 시간 그래프. 그림은 모두 직접 그린 SVG다.
import { COLOR } from '../../core/simkit.js';
import { stepOf, minus } from '../../core/simshell.js';

export const SERIF = 'Times New Roman, serif';
export const EFLD = '#009E73', BFLD = '#CC79A7', QPOS = '#E69F00', QNEG = '#56B4E9', CUR = '#D55E00', VOLT = '#0072B2', RED = '#840025';
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const sub = (base, s) => `${base}<tspan baseline-shift="sub" font-size="0.68em">${s}</tspan>`;
export const it = s => `<tspan font-style="italic" font-family="${SERIF}" font-size="1.12em">${s}</tspan>`;
export const halo = (t, w = 4) => { t.setAttribute('stroke', '#ffffff'); t.setAttribute('stroke-width', w); t.setAttribute('paint-order', 'stroke'); t.setAttribute('stroke-linejoin', 'round'); return t; };
// 기울인 기호 글자(Times). html 안에 sub()를 쓸 수 있다.
export function sym(el, html, attrs, parent) {
  const t = el('text', { 'font-family': SERIF, 'font-style': 'italic', 'font-weight': 700, ...attrs }, parent);
  t.innerHTML = html;
  return t;
}

// 유효숫자 3자리 KaTeX 수. 절댓값이 10⁴ 이상이거나 10⁻² 미만(0 아님)이면 a × 10ⁿ 꼴, 음수는 KaTeX가 − 로 쓴다.
export function num(x, digits = 3) {
  if (!Number.isFinite(x)) return '\\text{—}';
  if (Math.abs(x) < 1e-300) return '0';
  const a = Math.abs(x);
  if (a >= 1e4 || a < 1e-2) {
    let e = Math.floor(Math.log10(a)), m = x / 10 ** e;
    if (Math.abs(+m.toFixed(digits - 1)) >= 10) { e += 1; m /= 10; }
    return `${m.toFixed(digits - 1)}\\times10^{${e}}`;
  }
  const r = +x.toPrecision(digits), d = Math.max(0, digits - 1 - Math.floor(Math.log10(Math.abs(r)) + 1e-12));
  return r.toFixed(d);
}
// 일반 글자(SVG)용. 지수는 위 첨자 숫자로 쓰고 음수는 U+2212다.
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export function numText(x, digits = 3) {
  return num(x, digits).replace(/\\times10\^\{(-?\d+)\}/, (_, e) => ` × 10${[...e].map(c => SUP[c]).join('')}`).replace(/-/g, '−').replace('\\text{—}', '—');
}

// 장면 바탕과 재질 그러데이션.
export function paints(el, extra = '') {
  el('defs').innerHTML = `
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#f9fbfd"/></linearGradient>
    <linearGradient id="board" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4efe4"/><stop offset="1" stop-color="#e6dccb"/></linearGradient>
    <linearGradient id="copper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0b27a"/><stop offset="0.45" stop-color="#c8743a"/><stop offset="1" stop-color="#7c3e16"/></linearGradient>
    <linearGradient id="plate" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d97a1"/><stop offset="0.5" stop-color="#e4e8ec"/><stop offset="1" stop-color="#8d97a1"/></linearGradient>
    <linearGradient id="plateV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d97a1"/><stop offset="0.5" stop-color="#e4e8ec"/><stop offset="1" stop-color="#8d97a1"/></linearGradient>
    <linearGradient id="resBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1dfb8"/><stop offset="0.5" stop-color="#d8bd8a"/><stop offset="1" stop-color="#a88a58"/></linearGradient>
    <linearGradient id="resBodyV" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a88a58"/><stop offset="0.5" stop-color="#f1dfb8"/><stop offset="1" stop-color="#a88a58"/></linearGradient>
    <linearGradient id="iron" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9aa1a8"/><stop offset="0.5" stop-color="#6c737b"/><stop offset="1" stop-color="#50565d"/></linearGradient>
    <radialGradient id="genBody" cx="0.38" cy="0.32" r="0.75"><stop offset="0" stop-color="#ffffff"/><stop offset="0.6" stop-color="#dfe4ea"/><stop offset="1" stop-color="#9aa5b1"/></radialGradient>
    <radialGradient id="qpos" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stop-color="#ffd27a"/><stop offset="1" stop-color="${QPOS}"/></radialGradient>
    <radialGradient id="qneg" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stop-color="#bfe4fb"/><stop offset="1" stop-color="${QNEG}"/></radialGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.45"/><stop offset="0.5" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity="0.12"/></linearGradient>${extra}`;
}

// 도선. 점들을 잇는 굵은 구리선(어두운 테두리 + 밝은 심).
export function wire(el, pts, K = 1, parent) {
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const g = el('g', {}, parent);
  el('path', { d, fill: 'none', stroke: '#5b3a1e', 'stroke-width': 5 * K, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
  el('path', { d, fill: 'none', stroke: '#d08a4e', 'stroke-width': 2.4 * K, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
  return g;
}
// 탄소 저항기(색띠 넷). (x, y)가 가운데, 길이 len, 세로면 vert.
export function resistor(el, x, y, len, K = 1, vert = false, parent) {
  const g = el('g', { transform: `translate(${x},${y})${vert ? ' rotate(90)' : ''}` }, parent);
  const bw = len * 0.62, bh = 15 * K;
  el('line', { x1: -len / 2, y1: 0, x2: len / 2, y2: 0, stroke: '#8a8f94', 'stroke-width': 2.6 * K }, g);
  el('rect', { x: -bw / 2, y: -bh / 2, width: bw, height: bh, rx: bh / 2, fill: 'url(#resBody)', stroke: '#6e5a36', 'stroke-width': 1.2 }, g);
  const bands = ['#8b4513', '#1a1a1a', '#d55e00', '#c9a227'];
  bands.forEach((c, i) => el('rect', { x: -bw / 2 + bw * (0.18 + 0.17 * i) + (i === 3 ? bw * 0.08 : 0), y: -bh / 2 + 0.5, width: bw * 0.07, height: bh - 1, fill: c }, g));
  el('rect', { x: -bw / 2 + 2, y: -bh / 2 + 2, width: bw - 4, height: bh * 0.3, rx: bh * 0.15, fill: '#ffffff', opacity: 0.35 }, g);
  return g;
}
// 원통형 코일(구리선을 감은 인덕터). 축은 가로, 가운데 (x, y), 길이 len, 반지름 r, 감은 수 n. 뒤 반 바퀴는 연하게.
export function coilPath(x, y, len, r, n) {
  const a = x - len / 2, p = len / n, tilt = r * 0.35;
  let front = '', back = '';
  for (let j = 0; j < n; j++) {
    const pt = th => `${(a + p * (j + th / (2 * Math.PI)) + tilt * Math.sin(th)).toFixed(1)},${(y - r * Math.cos(th)).toFixed(1)}`;
    let f = `M${pt(0)}`, b = `M${pt(Math.PI)}`;
    for (let i = 1; i <= 8; i++) { f += ` L${pt(Math.PI * i / 8)}`; b += ` L${pt(Math.PI + Math.PI * i / 8)}`; }
    front += f; back += b;
  }
  return { front, back, x1: a, x2: a + len };
}
export function inductor(el, x, y, len, r, n, K = 1, vert = false, parent) {
  const g = el('g', { transform: `translate(${x},${y})${vert ? ' rotate(90)' : ''}` }, parent);
  const c = coilPath(0, 0, len, r, n);
  el('rect', { x: -len / 2 - 3 * K, y: -r * 0.55, width: len + 6 * K, height: r * 1.1, rx: 3 * K, fill: '#d9d2c3', stroke: '#9a8f78', 'stroke-width': 1 }, g);   // 심(종이 관)
  el('path', { d: c.back, fill: 'none', stroke: '#8a5a33', 'stroke-width': 2.2 * K, 'stroke-linecap': 'round' }, g);
  el('path', { d: c.front, fill: 'none', stroke: 'url(#copper)', 'stroke-width': 3.4 * K, 'stroke-linecap': 'round' }, g);
  el('path', { d: c.front, fill: 'none', stroke: '#5b3a1e', 'stroke-width': 0.8, 'stroke-linecap': 'round', opacity: 0.6 }, g);
  return g;
}
// 평행판 축전기. 가운데 (x, y), 판은 가로로 놓이고 판 사이 간격 gap, 판 폭 pw. 위판이 +q쪽이다.
export function capacitorPlates(el, x, y, pw, gap, K = 1, parent) {
  const g = el('g', {}, parent), th = 6 * K;
  for (const s of [-1, 1]) el('rect', { x: x - pw / 2, y: y + s * gap / 2 - (s < 0 ? th : 0), width: pw, height: th, rx: 1.5, fill: 'url(#plate)', stroke: '#4d5864', 'stroke-width': 1.2 }, g);
  return { g, top: y - gap / 2 - th, bottom: y + gap / 2 + th, inTop: y - gap / 2, inBot: y + gap / 2 };
}
// 교류 발전기. 둥근 몸통과 사인 무늬, 단자 둘.
export function generator(el, x, y, r, K = 1, parent) {
  const g = el('g', {}, parent);
  el('circle', { cx: x + 2 * K, cy: y + 3 * K, r, fill: '#00000018' }, g);
  el('circle', { cx: x, cy: y, r, fill: 'url(#genBody)', stroke: '#4d5864', 'stroke-width': 2 }, g);
  let d = '';
  for (let i = 0; i <= 24; i++) { const u = -0.55 + 1.1 * i / 24; d += `${i ? 'L' : 'M'}${(x + u * r).toFixed(1)},${(y - 0.3 * r * Math.sin(2 * Math.PI * (u + 0.55) / 1.1)).toFixed(1)}`; }
  el('path', { d, fill: 'none', stroke: '#1a1a1a', 'stroke-width': 2.4 * K, 'stroke-linecap': 'round' }, g);
  return g;
}
// 회로를 따라 움직이는 전하 점(전류 방향과 크기에 맞춰 흐름). 경로 길이를 따라 s를 진행시킨다.
export function pathLen(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; }
export function pointAt(pts, s) {
  const L = pathLen(pts); s = ((s % L) + L) % L;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (s <= d) { const f = d ? s / d : 0; return [pts[i - 1][0] + f * (pts[i][0] - pts[i - 1][0]), pts[i - 1][1] + f * (pts[i][1] - pts[i - 1][1]), (pts[i][0] - pts[i - 1][0]) / d, (pts[i][1] - pts[i - 1][1]) / d]; }
    s -= d;
  }
  return [...pts[pts.length - 1], 1, 0];
}

// svg 하나의 끌기 관리. 등록한 요소를 누르면 svg가 포인터를 잡고, 움직일 때마다 move(X, Y)를 부른다(SVG 좌표).
export function dragger(svg) {
  let cur = null;
  const toSvg = ev => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointermove', ev => { if (!cur) return; const q = toSvg(ev); cur(q.x, q.y); });
  for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) svg.addEventListener(e, () => { cur = null; });
  return (node, move) => {
    node.style.cursor = 'grab';
    node.addEventListener('pointerdown', ev => { ev.preventDefault(); cur = move; svg.setPointerCapture(ev.pointerId); const q = toSvg(ev); move(q.x, q.y); });
  };
}
export function setSlider(input, v) {
  const s = Number(input.step) || 1, lo = Number(input.min), hi = Number(input.max);
  const x = +clamp(lo + Math.round((v - lo) / s) * s, lo, hi).toFixed(6);
  if (x !== Number(input.value)) { input.value = x; input.dispatchEvent(new Event('input')); }
}

// 오실로스코프 꼴 시간 그래프. 칸마다 곡선 여러 개(series = [{ key, color, name }]).
// 창 폭 win(s) 동안 그리고 t가 창 끝을 넘으면 다음 창으로 넘긴다(가로 눈금은 실제 시각, 단위 unit 배율 tu, 예 ms면 1e3).
// panels = [{ key, name, series }]. 이름 칸 name은 칸 위 왼쪽, 곡선 이름은 오른쪽부터 색으로 늘어놓는다.
export function scope(k, { x, y, w, h, panels, unit = 'ms', tu = 1e3, gap = 34 }) {
  const { el, set } = k;
  const L = x + 64, R = x + w - 20, top = y + 26, bottom = y + h - 42;
  const ph = (bottom - top - gap * (panels.length - 1)) / panels.length;
  const small = { 'font-size': 13, fill: '#555555' };
  let t0 = 0, win = 1;
  const gx = t => L + (R - L) * (t - t0) / win;
  const xt = el('g');
  const P = panels.map((p, i) => {
    const T = top + i * (ph + gap), B = T + ph, q = { ...p, T, B, lo: -1, hi: 1, ticks: el('g') };
    q.gy = v => { const pad = 0.08 * (q.hi - q.lo); return B - (B - T) * (v - q.lo + pad) / (q.hi - q.lo + 2 * pad); };
    el('rect', { x: L, y: T, width: R - L, height: B - T, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 1.2 });
    q.zero = el('line', { x1: L, x2: R, stroke: '#d0d0d0' });
    // 칸 이름. 곡선 이름마다 앞에 그 곡선의 선 모양 견본(점선이면 점선)을 둔다(견본은 곡선이 둘 이상일 때만).
    let hx = L;
    const named = p.series.filter(s => s.name);
    for (const s of named) {
      if (named.length > 1) { el('line', { x1: hx, x2: hx + 22, y1: T - 14, y2: T - 14, stroke: s.color, 'stroke-width': 2.6, ...(s.dash ? { 'stroke-dasharray': s.dash } : {}) }); hx += 28; }
      const tt = el('text', { x: hx, y: T - 9, 'font-size': 16, fill: s.color });
      tt.innerHTML = s.name;
      hx += (tt.getComputedTextLength?.() || 60) + 22;
    }
    q.lines = p.series.map(s => ({ ...s, pl: el('polyline', { fill: 'none', stroke: s.color, 'stroke-width': s.width ?? 2.6, 'stroke-linejoin': 'round', ...(s.dash ? { 'stroke-dasharray': s.dash } : {}) }),
      dot: s.dot === false ? null : el('circle', { r: 4.5, fill: s.color }) }));
    q.cursor = el('line', { y1: T, y2: B, stroke: '#8a8a8a', 'stroke-dasharray': '4 4' });
    return q;
  });
  const tname = el('text', { x: R, y: bottom + 36, 'text-anchor': 'end', 'font-size': 16 });
  tname.innerHTML = `${it('t')} (${unit})`;
  const api = {
    L, R, P,
    // 창 폭을 정하고 가로 눈금을 다시 단다. 처음 창은 [start, start + win].
    window(w0, start = t0) {
      win = w0; t0 = start; xt.replaceChildren();
      const a = t0 * tu, b = (t0 + win) * tu, st = stepOf(0, b - a);
      const B = P[P.length - 1].B;
      for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + 1e-9; v += st) {
        const X = gx(v / tu);
        for (const q of P) el('line', { x1: X, y1: q.B, x2: X, y2: q.B + 5, stroke: COLOR.ink }, xt);
        el('text', { x: X, y: B + 19, 'text-anchor': 'middle', ...small }, xt).textContent = minus(+v.toPrecision(6));
      }
    },
    get t0() { return t0; },
    get win() { return win; },
    range(key, lo, hi, fmt = minus) {
      const q = P.find(p => p.key === key); q.lo = lo; q.hi = hi; q.ticks.replaceChildren();
      const st = stepOf(lo, hi);
      for (let v = Math.ceil(lo / st - 1e-9) * st; v <= hi + 1e-9; v += st) {
        const Y = q.gy(v);
        el('line', { x1: L - 5, y1: Y, x2: L, y2: Y, stroke: COLOR.ink }, q.ticks);
        el('text', { x: L - 9, y: Y + 4, 'text-anchor': 'end', ...small }, q.ticks).textContent = fmt(+v.toPrecision(6));
      }
      set(q.zero, { y1: q.gy(0), y2: q.gy(0) }); q.zero.style.display = lo < 0 && hi > 0 ? '' : 'none';
    },
    // f(key, t)로 곡선 값을 구해 창 시작부터 t까지 n점으로 그린다. t가 창 끝을 넘으면 창을 넘긴다.
    draw(f, t, n = 240) {
      if (t > t0 + win + 1e-12 || t < t0 - 1e-12) api.window(win, Math.floor(t / win + 1e-9) * win);
      const m = Math.max(2, Math.round(n * (t - t0) / win));
      for (const q of P) {
        for (const s of q.lines) {
          const pts = [];
          for (let i = 0; i <= m; i++) { const u = t0 + (t - t0) * i / m; pts.push(`${gx(u).toFixed(1)},${q.gy(clamp(f(s.key, u), q.lo - 0.08 * (q.hi - q.lo), q.hi + 0.08 * (q.hi - q.lo))).toFixed(1)}`); }
          s.pl.setAttribute('points', pts.join(' '));
          if (s.dot) set(s.dot, { cx: gx(t), cy: q.gy(clamp(f(s.key, t), q.lo, q.hi)) });
        }
        set(q.cursor, { x1: gx(t), x2: gx(t) });
      }
    },
  };
  for (const q of P) api.range(q.key, -1, 1);
  api.window(1, 0);
  return api;
}
// x 이상인 가장 작은 1·1.5·2·2.5·3·4·5·6·8 × 10^k 값(축 끝, 창 폭)
export function niceUp(x) { const e = 10 ** Math.floor(Math.log10(x)); for (const d of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (d * e >= x * (1 - 1e-9)) return +(d * e).toPrecision(6); }

// 그래프 칸 하나(20장 scenery.js의 plotFrame과 같은 모양).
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

// 이름 글자 자리 고르기. items = [{ t: text 요소, x, y: 붙일 점, ang: 먼저 시도할 방향(라디안, 화면 좌표), d: 떨어질 거리 }].
// 앞에서부터 차례로, 붙일 점에서 ang 방향으로 d만큼 떨어진 자리에 두고 이미 놓은 글자나 avoid 사각형([x1, y1, x2, y2])과 겹치면
// 방향을 ±30°씩 돌려 가며 빈 자리를 찾는다. 숨긴 글자(display none)는 건너뛴다.
export function placeLabels(items, avoid = []) {
  const boxes = avoid.map(([x1, y1, x2, y2]) => ({ x1, y1, x2, y2 }));
  const hit = b => boxes.some(c => b.x1 < c.x2 && b.x2 > c.x1 && b.y1 < c.y2 && b.y2 > c.y1);
  for (const { t, x, y, ang, d = 18 } of items) {
    if (t.style.display === 'none') continue;
    t.setAttribute('text-anchor', 'middle');
    t.setAttribute('x', x); t.setAttribute('y', y);
    const bb = t.getBBox(), hw = bb.width / 2 + 2, hh = bb.height / 2 + 1, cyOff = bb.y + bb.height / 2 - y;
    let best = null;
    for (let j = 0; j < 12 && !best; j++) {
      const a = ang + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * Math.PI / 6;
      for (const dd of [d, d * 1.6]) {
        const cx = x + (dd + hw * Math.abs(Math.cos(a))) * Math.cos(a), cy = y + (dd + hh * Math.abs(Math.sin(a))) * Math.sin(a);
        const b = { x1: cx - hw, y1: cy - hh, x2: cx + hw, y2: cy + hh };
        if (!hit(b)) { best = { cx, cy, b }; break; }
      }
    }
    if (!best) { const cx = x + (d + hw) * Math.cos(ang), cy = y + (d + hh) * Math.sin(ang); best = { cx, cy, b: { x1: cx - hw, y1: cy - hh, x2: cx + hw, y2: cy + hh } }; }
    t.setAttribute('x', best.cx.toFixed(1)); t.setAttribute('y', (best.cy - cyOff).toFixed(1));
    boxes.push(best.b);
  }
}
// 읽기 카드가 장면 svg 안에서 차지하는 사각형(svg 좌표 = 화면 픽셀).
export function cardBox(svg) {
  const c = svg.parentNode.querySelector('.readout'); if (!c) return [0, 0, 0, 0];
  const a = svg.getBoundingClientRect(), b = c.getBoundingClientRect();
  return [b.left - a.left - 4, b.top - a.top - 4, b.right - a.left + 4, b.bottom - a.top + 4];
}

// 교류 전류계(2026-12-08). 도선 위 (x, y)에 놓는 계기. 회색 몸통, 액정 창, 단자 둘. 창 글자는 set(문자열)로 바꾼다.
// 지난 한 주기 동안 잰 |i|의 가장 큰 값(전류 진폭)을 보이는 데 쓴다.
export function ammeter(el, x, y, K = 1, parent, w = 112) {
  const g = el('g', { transform: `translate(${x},${y})` }, parent), W = w * K, H = 46 * K;
  el('rect', { x: -W / 2 + 2 * K, y: -H / 2 + 3 * K, width: W, height: H, rx: 7 * K, fill: '#00000022' }, g);
  el('rect', { x: -W / 2, y: -H / 2, width: W, height: H, rx: 7 * K, fill: 'url(#meterBody)', stroke: '#1a1a1a', 'stroke-width': 1.3 }, g);
  el('rect', { x: -W / 2 + 6 * K, y: -H / 2 + 6 * K, width: W - 12 * K, height: H - 12 * K, rx: 3 * K, fill: '#dbe6cf', stroke: '#4d5864', 'stroke-width': 1 }, g);
  const txt = el('text', { x: W / 2 - 11 * K, y: 5.5 * K, 'text-anchor': 'end', 'font-size': Math.min(17 * Math.sqrt(K), (W - 20 * K) / 3.7), 'font-family': 'ui-monospace, Menlo, Consolas, monospace', fill: '#1a1a1a' }, g);
  return { g, W, H, set: s => { txt.textContent = s; } };
}
export const meterPaint = `<linearGradient id="meterBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6c737b"/><stop offset="0.5" stop-color="#4a5058"/><stop offset="1" stop-color="#33383e"/></linearGradient>`;

// 지난 한 주기 동안의 |값| 가운데 가장 큰 값을 재는 계기(진폭계). push(t, v)로 넣고 read(period)로 읽는다.
// 바꾼 뒤 한 주기가 지나기 전에는 NaN이다.
export function peakMeter() {
  let buf = [], t0 = null;
  return {
    clear(t) { buf = []; t0 = t; },
    push(t, v) { if (t0 === null) t0 = t; buf.push([t, Math.abs(v)]); },
    read(T) {
      if (!buf.length) return NaN;
      const tn = buf[buf.length - 1][0];
      while (buf.length > 2 && buf[1][0] < tn - T) buf.shift();
      if (tn - t0 < T * (1 - 1e-9)) return NaN;
      let m = 0; for (const [, v] of buf) m = Math.max(m, v); return m;
    },
  };
}
