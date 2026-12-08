// 22장 "점전하의 전기장", "쌍극자의 전기장" 시뮬레이션이 함께 쓰는 장면 도우미(2026-12-08).
// 격자점 전기장 화살표, 전기력선, 끌어 옮기는 전기장 측정기, 기록 점을 찍는 그래프 틀.
import { fieldAt, traceLine } from './efield.js';
import { halo, INK, EFLD, SERIF, numShort } from './view.js';
import { stepOf } from '../../core/simshell.js';

// 격자점(sp cm 간격)마다 그 점의 전기장 방향 화살표. 셀수록 진하게 칠한다(PhET Charges and Fields의 밝기처럼).
// ch = [{ p: [x, y] (cm), q (C) }], toP는 cm → 화면 좌표
export function fieldGrid(k, g, { ch, XR, YR, U, q, toP, sp = 2 }) {
  g.replaceChildren();
  const si = ch.map(c => ({ p: [c.p[0] / 100, c.p[1] / 100], q: c.q }));
  const len = Math.min(0.66 * sp * U, 32 * q), hl = 7 * q, hw = 4 * q;
  for (let x = Math.ceil(-XR / sp) * sp; x <= XR; x += sp) for (let y = Math.ceil(-YR / sp) * sp; y <= YR; y += sp) {
    if (ch.some(c => Math.hypot(c.p[0] - x, c.p[1] - y) < 1.2)) continue;
    const [ex, ey] = fieldAt([x / 100, y / 100], si), E = Math.hypot(ex, ey);
    if (!(E > 0)) continue;
    const a = Math.min(0.75, Math.max(0.08, (Math.log10(E) - 1.5) / 3.6)), ux = ex / E, uy = -ey / E, [X, Y] = toP([x, y]);
    const x1 = X - ux * len / 2, y1 = Y - uy * len / 2, x2 = X + ux * len / 2, y2 = Y + uy * len / 2;
    k.el('path', { d: `M${x1.toFixed(1)},${y1.toFixed(1)} L${(x2 - ux * hl).toFixed(1)},${(y2 - uy * hl).toFixed(1)} M${x2.toFixed(1)},${y2.toFixed(1)} L${(x2 - ux * hl - uy * hw).toFixed(1)},${(y2 - uy * hl + ux * hw).toFixed(1)} L${(x2 - ux * hl + uy * hw).toFixed(1)},${(y2 - uy * hl - ux * hw).toFixed(1)} Z`,
      stroke: EFLD, fill: EFLD, 'stroke-width': 1.6 * q, 'stroke-opacity': a, 'fill-opacity': a, 'stroke-linejoin': 'round' }, g);
  }
}

// 전기력선. 양전하에서 나와 음전하로 들어가거나 장면 밖으로 나간다. 양전하가 없으면 음전하로 들어오는 선을 거꾸로 따라 그린다.
// 가닥 수는 전하 크기 1 nC당 perNC 가닥(적어도 4가닥)이라 촘촘함이 전하 크기를 따른다.
export function fieldLines(k, g, { ch, XR, YR, q, toP, w, h, perNC = 1.6 }) {
  g.replaceChildren();
  const si = ch.map(c => ({ p: [c.p[0] / 100, c.p[1] / 100], q: c.q }));
  const box = [-(XR + 2) / 100, -(YR + 2) / 100, (XR + 2) / 100, (YR + 2) / 100], opt = { ds: 0.0012, stopR: 0.0045, box, n: 3000 };
  const n = c => Math.max(4, Math.round(perNC * Math.abs(c.q) * 1e9));
  const start = (c, i, m) => { const a = 2 * Math.PI * (i + 0.5) / m; return [c.p[0] + 0.5 * Math.cos(a) * 1e-2, c.p[1] + 0.5 * Math.sin(a) * 1e-2]; };
  const lines = [];
  for (const c of si.filter(c => c.q > 0)) { const m = n(c); for (let i = 0; i < m; i++) lines.push({ ...traceLine(start(c, i, m), si, opt), dir: 1 }); }
  for (const c of si.filter(c => c.q < 0)) {
    const m = n(c), idx = si.indexOf(c), got = lines.filter(l => l.end === 'charge' && l.hit === idx).length;
    if (got >= m) continue;
    const back = [];
    for (let i = 0; i < m; i++) { const l = traceLine(start(c, i, m), si, { ...opt, dir: -1 }); if (l.end !== 'charge') back.push(l); }
    const need = m - got, pick = back.length <= need ? back : Array.from({ length: need }, (_, i) => back[Math.floor(i * back.length / need)]);
    for (const l of pick) lines.push({ ...l, dir: -1 });
  }
  for (const l of lines) {
    const P = l.pts.map(([x, y]) => toP([x * 100, y * 100]));
    k.el('polyline', { points: P.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '), fill: 'none', stroke: EFLD, 'stroke-width': 1.4, 'stroke-opacity': 0.7 }, g);
    const inside = P.filter(([x, y]) => x > 0 && y > 0 && x < w && y < h);
    if (inside.length < 12) continue;
    const m = Math.floor(inside.length / 2), [ax, ay] = inside[m - 2], [bx, by] = inside[m + 2];
    let ux = bx - ax, uy = by - ay; const nn = Math.hypot(ux, uy) || 1; ux *= l.dir / nn; uy *= l.dir / nn;
    const [cx, cy] = inside[m], s = 5.5 * q;
    k.el('path', { d: `M${(cx + ux * s).toFixed(1)},${(cy + uy * s).toFixed(1)} L${(cx - ux * s - uy * s * 0.7).toFixed(1)},${(cy - uy * s + ux * s * 0.7).toFixed(1)} L${(cx - ux * s + uy * s * 0.7).toFixed(1)},${(cy - uy * s - ux * s * 0.7).toFixed(1)} Z`, fill: EFLD, 'fill-opacity': 0.8 }, g);
  }
}

// 전기장 측정기. 가운데 십자선이 재는 점이고 오른쪽 아래로 손잡이 막대가 달린 둥근 머리다. (0, 0)이 재는 점.
export function meterDefs(svg) {
  const defs = svg.querySelector('defs');
  if (defs.querySelector('#m22rim')) return;
  defs.insertAdjacentHTML('beforeend', `<radialGradient id="m22glass" cx="0.4" cy="0.35" r="0.8"><stop offset="0" stop-color="#ffffff" stop-opacity="0.95"/><stop offset="1" stop-color="#dfe7ee" stop-opacity="0.55"/></radialGradient>
    <linearGradient id="m22rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7f7f7"/><stop offset="0.5" stop-color="#b9bec4"/><stop offset="1" stop-color="#6d737a"/></linearGradient>
    <linearGradient id="m22grip" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a3f45"/><stop offset="0.5" stop-color="#6c737b"/><stop offset="1" stop-color="#2c3035"/></linearGradient>`);
}
export function meter(k, g, R) {
  g.replaceChildren();
  const L = R * 2.2, wd = R * 0.55;
  k.el('rect', { x: -wd / 2, y: R * 0.9, width: wd, height: L, rx: wd / 2, fill: 'url(#m22grip)', stroke: INK, 'stroke-width': 1, transform: 'rotate(-40)' }, g);
  k.el('circle', { r: R, fill: 'url(#m22rim)', stroke: INK, 'stroke-width': 1.2 }, g);
  k.el('circle', { r: R * 0.72, fill: 'url(#m22glass)', stroke: '#55595e', 'stroke-width': 1 }, g);
  k.el('path', { d: `M${-R * 0.6},0 H${R * 0.6} M0,${-R * 0.6} V${R * 0.6}`, stroke: INK, 'stroke-width': 1.1 }, g);
  k.el('circle', { r: 2, fill: INK }, g);
}

// 1·1.25·1.5·2·2.5·3·4·5·6·8 × 10^k 가운데 m 이상인 가장 작은 값(그래프 끝값)
export function upTo(m) {
  if (!(m > 0)) return 1;
  const e = 10 ** Math.floor(Math.log10(m));
  for (const d of [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (d * e >= m * (1 - 1e-9)) return d * e;
  return 10 * e;
}

// 선형 그래프 칸. 4변 테두리, 바깥 눈금과 숫자, 축 이름. set(xm, ym)으로 끝값을 바꾸면 눈금을 다시 단다.
// 반환 { gx, gy, set, clip, g } — 칸 안 요소는 clip 경로 안에 그린다.
export function linPanel(k, { L, T, R, B, xname, yname, id }) {
  const { el } = k, small = { 'font-size': 13, fill: '#555555' };
  el('rect', { x: L, y: T, width: R - L, height: B - T, fill: '#ffffff', stroke: INK, 'stroke-width': 1.2 });
  const ticks = el('g');
  el('rect', { x: L, y: T, width: R - L, height: B - T }, el('clipPath', { id }));
  el('text', { x: R, y: B + 36, 'text-anchor': 'end', 'font-size': 15, fill: INK }).innerHTML = xname;
  el('text', { x: L - 4, y: T - 9, 'font-size': 15, fill: INK }).innerHTML = yname;
  const P = { xm: 1, ym: 1, gx: v => L + (R - L) * v / P.xm, gy: v => B - (B - T) * v / P.ym, clip: `url(#${id})` };
  P.set = (xm, ym) => {
    if (xm === P.xm && ym === P.ym && ticks.childNodes.length) return false;
    P.xm = xm; P.ym = ym; ticks.replaceChildren();
    const sx = stepOf(0, xm), sy = stepOf(0, ym);
    for (let v = 0; v <= xm + 1e-9 * xm; v += sx) {
      const X = P.gx(v);
      el('line', { x1: X, y1: T, x2: X, y2: B, stroke: '#ececec' }, ticks);
      el('line', { x1: X, y1: B, x2: X, y2: B + 5, stroke: INK }, ticks);
      el('text', { x: X, y: B + 18, 'text-anchor': 'middle', ...small }, ticks).textContent = numShort(v);
    }
    for (let v = 0; v <= ym + 1e-9 * ym; v += sy) {
      const Y = P.gy(v);
      el('line', { x1: L, y1: Y, x2: R, y2: Y, stroke: '#ececec' }, ticks);
      el('line', { x1: L - 5, y1: Y, x2: L, y2: Y, stroke: INK }, ticks);
      el('text', { x: L - 8, y: Y + 4, 'text-anchor': 'end', ...small }, ticks).textContent = numShort(v);
    }
    return true;
  };
  return P;
}

export const italic = s => `<tspan font-style="italic" font-family="${SERIF}" font-size="1.15em">${s}</tspan>`;
export const labelText = (k, attrs, html) => { const t = halo(k.el('text', attrs), 3); t.innerHTML = html; return t; };
