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
