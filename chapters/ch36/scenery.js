// 36장 시뮬레이션 장면 공용 도우미(35장 scenery.js와 같은 내용)(직접 그린 SVG와 캔버스). 빛의 색, 빛 세기 그림(캔버스), 기호 글자, 끌기, 수치 표기.
// 빛의 색은 CIE 1931 등색 함수의 해석적 근사(Wyman, Sloan, Shirley 2013)로 XYZ를 구해 sRGB로 바꾼다.
// 단색광은 색역 밖이라 음수 성분을 0으로 자르고 가장 큰 성분을 1로 맞춘다. 흰빛은 같은 에너지 스펙트럼(380–780 nm)으로 더한다.

const gs = (x, mu, s1, s2) => { const t = (x - mu) / (x < mu ? s1 : s2); return Math.exp(-0.5 * t * t); };
// 파장 l (nm)의 CIE x̄, ȳ, z̄
export function cie(l) {
  return [1.056 * gs(l, 599.8, 37.9, 31.0) + 0.362 * gs(l, 442.0, 16.0, 26.7) - 0.065 * gs(l, 501.1, 20.4, 26.2),
    0.821 * gs(l, 568.8, 46.9, 40.5) + 0.286 * gs(l, 530.9, 16.3, 31.1),
    1.217 * gs(l, 437.0, 11.8, 36.0) + 0.681 * gs(l, 459.0, 26.0, 13.8)];
}
const lin = ([X, Y, Z]) => [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.2040 * Y + 1.0570 * Z];
const gam = u => { u = Math.max(0, Math.min(1, u)); return u <= 0.0031308 ? 12.92 * u : 1.055 * u ** (1 / 2.4) - 0.055; };
// 단색광의 선형 RGB(가장 큰 성분 1)
export function spectral(l) {
  const c = lin(cie(l)).map(u => Math.max(0, u)), m = Math.max(...c) || 1;
  return c.map(u => u / m);
}
// 선형 RGB에 밝기 b(0–1)를 곱해 0–255 sRGB로
export const rgb255 = (c, b = 1) => c.map(u => Math.round(255 * gam(u * b)));
export const css = (c, b = 1) => `rgb(${rgb255(c, b).join(',')})`;
// 흰빛을 반사율 R(λ)로 걸렀을 때 sRGB 0–255. R ≡ 1이면 흰색에 가깝다
const WL = []; for (let l = 380; l <= 780; l += 5) WL.push(l);
const YW = WL.reduce((s, l) => s + cie(l)[1], 0);
export function whiteThrough(R) {
  const xyz = [0, 0, 0];
  for (const l of WL) { const r = R(l), c = cie(l); xyz[0] += c[0] * r; xyz[1] += c[1] * r; xyz[2] += c[2] * r; }
  return lin(xyz.map(u => u / YW)).map(u => Math.round(255 * gam(u)));
}

// 캔버스 빛 그림. (x, y)에서 w×h 화면 픽셀을 cell 크기 칸으로 나눈 캔버스를 SVG 안에 둔다. 칸 값은 put 전에 data에 쓴다.
export function raster(k, x, y, w, h, cell = 3, parent) {
  const fo = k.el('foreignObject', { x, y, width: w, height: h, 'pointer-events': 'none' }, parent);
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w / cell)); c.height = Math.max(1, Math.ceil(h / cell));
  c.style.cssText = `display:block;width:${w}px;height:${h}px`;
  fo.appendChild(c);
  const ctx = c.getContext('2d'), img = ctx.createImageData(c.width, c.height);
  return { fo, cw: c.width, ch: c.height, cell, data: img.data, put() { ctx.putImageData(img, 0, 0); } };
}

// 아래 첨자 붙은 기울인 기호(예 n_2, λ_n1). 흰 테두리를 둘러 그림 위에서도 읽힌다. tail은 첨자 뒤 바로 세운 글자다.
export function sym(el, color, base, sub = '', size = 20, tail = '', parent) {
  const t = el('text', { fill: color, 'font-size': size, 'font-style': 'italic', 'font-family': 'Times New Roman, serif',
    'text-anchor': 'middle', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke', 'pointer-events': 'none' }, parent);
  t.innerHTML = base + (sub ? `<tspan font-size="${Math.round(size * 0.7)}" dy="${Math.round(size * 0.28)}">${sub}</tspan>` : '')
    + (tail ? `<tspan font-style="normal" dy="${sub ? -Math.round(size * 0.28) : 0}">${tail}</tspan>` : '');
  return t;
}

// 끌기. target을 누르면 svg가 포인터를 붙잡고 끄는 동안 move(SVG 좌표 p)를 부른다. 장면을 다시 그려도 이어진다.
export function draggable(svg, target, toSvg, { move, cursor = 'grab' }) {
  let on = false;
  target.style.cursor = cursor;
  target.addEventListener('pointerdown', ev => { ev.preventDefault(); on = true; svg.setPointerCapture(ev.pointerId); });
  svg.addEventListener('pointermove', ev => { if (on) move(toSvg(ev)); });
  for (const e of ['pointerup', 'pointercancel']) svg.addEventListener(e, () => { on = false; });
}

// 유효숫자 n자리 TeX 수. 절댓값이 10⁴ 이상이거나 10⁻² 미만이면 지수 표기, 음수는 U+2212.
export function sig(x, n = 3) {
  if (!isFinite(x)) return '—';
  if (Math.abs(x) < 1e-12) return '0';
  const a = Math.abs(x);
  let e = Math.floor(Math.log10(a));
  if (+(a / 10 ** e).toFixed(n - 1) >= 10) e++;
  if (a >= 1e4 || a < 1e-2) return `${(x / 10 ** e).toFixed(n - 1)}\\times10^{${e}}`.replace(/-/g, '−');
  return x.toFixed(Math.max(0, n - 1 - e)).replace('-', '−');
}

// ── 기록 그래프 틀(2026-12-08). 4변 테두리, 옅은 격자, 바깥 눈금과 숫자, 축 이름. xr, yr = [lo, hi], 로그 축이면 log: true(10의 거듭제곱 눈금).
// 반환 { gx, gy, g(칸 안을 자른 묶음), L, R, T, B }
let clipN = 0;
export function plotPanel(k, { L, T, R, B, xr, yr, xticks, yticks, xname, yname, xlog = false, ylog = false, fmt = v => String(+v.toPrecision(6)).replace('-', '−') }) {
  const { el } = k, small = { 'font-size': 13, fill: '#555555' };
  const tx = (v, r, lg) => (lg ? (Math.log10(v) - Math.log10(r[0])) / (Math.log10(r[1]) - Math.log10(r[0])) : (v - r[0]) / (r[1] - r[0]));
  const gx = v => L + (R - L) * tx(v, xr, xlog), gy = v => B - (B - T) * tx(v, yr, ylog);
  el('rect', { x: L, y: T, width: R - L, height: B - T, fill: '#ffffff', stroke: '#1a1a1a', 'stroke-width': 1.2 });
  const pow = v => { const e = Math.round(Math.log10(v)); return `10<tspan dy="-6" font-size="10">${String(e).replace('-', '−')}</tspan>`; };
  for (const v of xticks) {
    const X = gx(v);
    el('line', { x1: X, y1: T, x2: X, y2: B, stroke: '#ececec' });
    el('line', { x1: X, y1: B, x2: X, y2: B + 5, stroke: '#1a1a1a' });
    el('text', { x: X, y: B + 19, 'text-anchor': 'middle', ...small }).innerHTML = xlog ? pow(v) : fmt(v);
  }
  for (const v of yticks) {
    const Y = gy(v);
    el('line', { x1: L, y1: Y, x2: R, y2: Y, stroke: '#ececec' });
    el('line', { x1: L - 5, y1: Y, x2: L, y2: Y, stroke: '#1a1a1a' });
    el('text', { x: L - 8, y: Y + 4, 'text-anchor': 'end', ...small }).innerHTML = ylog ? pow(v) : fmt(v);
  }
  el('rect', { x: L, y: T, width: R - L, height: B - T, fill: 'none', stroke: '#1a1a1a', 'stroke-width': 1.2 });
  if (xname) el('text', { x: R, y: B + 40, 'text-anchor': 'end', 'font-size': 15, fill: '#1a1a1a' }).innerHTML = xname;
  if (yname) el('text', { x: L - 4, y: T - 9, 'font-size': 15, fill: '#1a1a1a' }).innerHTML = yname;
  const id = `pp36_${++clipN}`;
  el('rect', { x: L, y: T, width: R - L, height: B - T }, el('clipPath', { id }));
  const g = el('g', { 'clip-path': `url(#${id})` });
  return { gx, gy, g, L, R, T, B };
}
export const it = s => `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.12em">${s}</tspan>`;
// 범례 한 줄. items = [[모양 그리기(x, y, g), 글]], 오른쪽 끝 x, 높이 y에서 왼쪽으로 쌓는다.
export function legend(k, items, x, y) {
  const g = k.el('g');
  for (const [mark, txt] of items) {
    const t = k.el('text', { x, y: y + 5, 'text-anchor': 'end', 'font-size': 13.5, fill: '#1a1a1a' }, g); t.innerHTML = txt;
    x -= t.getBBox().width + 8; mark(x - 10, y, g); x -= 34;
  }
  return g;
}
