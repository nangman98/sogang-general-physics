// 23장 시뮬레이션 공통 그리기(장 전용). 색, 수 표기, 대전 공, 기울인 기호, 끌기, 전기력선 그리기.
export const C = { E: '#009E73', A: '#0072B2', ink: '#1a1a1a', red: '#840025', pos: '#E69F00', neg: '#56B4E9', mark: '#F0E442', gauss: '#0072B2' };

// 유효숫자 3자리 TeX 글. |x| ≥ 10⁴ 또는 < 10⁻²이면 a.bc×10^n. 음수는 U+2212.
export function num(x, sig = 3) {
  if (!Number.isFinite(x)) return '0';
  if (Math.abs(x) < 1e-12) return '0';
  const a = Math.abs(x), neg = x < 0 ? '−' : '';
  if (a >= 1e4 || a < 1e-2) {
    let e = Math.floor(Math.log10(a)), m = a / 10 ** e;
    if (+m.toFixed(sig - 1) >= 10) { m /= 10; e += 1; }
    return `${neg}${m.toFixed(sig - 1)}\\times10^{${String(e).replace('-', '−')}}`;
  }
  const r = +a.toPrecision(sig), d = Math.max(0, sig - 1 - Math.floor(Math.log10(r) + 1e-12));
  return neg + r.toFixed(d);
}
// 글자(SVG)용. 지수는 위 첨자 tspan.
export function numSvg(x, sig = 3) {
  return num(x, sig).replace(/\\times10\^\{(.+)\}/, '×10<tspan dy="-0.45em" font-size="0.72em">$1</tspan><tspan dy="0.45em"></tspan>');
}

// 그라디언트 정의. 대전 공(양, 음), 금속판, 유리.
export function paints(el) {
  el('defs').innerHTML = `
  <radialGradient id="qpos" cx="0.35" cy="0.32" r="0.75"><stop offset="0" stop-color="#fff3d6"/><stop offset="0.45" stop-color="#E69F00"/><stop offset="1" stop-color="#a86f00"/></radialGradient>
  <radialGradient id="qneg" cx="0.35" cy="0.32" r="0.75"><stop offset="0" stop-color="#eef8ff"/><stop offset="0.45" stop-color="#56B4E9"/><stop offset="1" stop-color="#2d7cab"/></radialGradient>
  <radialGradient id="qzero" cx="0.35" cy="0.32" r="0.75"><stop offset="0" stop-color="#ffffff"/><stop offset="0.5" stop-color="#d6d6d6"/><stop offset="1" stop-color="#9a9a9a"/></radialGradient>
  <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfcfe"/><stop offset="1" stop-color="#f1f4f8"/></linearGradient>
  <pattern id="grid23" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20,0 L0,0 0,20" fill="none" stroke="#e3e8ef" stroke-width="1"/></pattern>`;
}

// 대전 공. 반지름 r, 부호 글자. 돌려주는 g를 transform으로 옮긴다.
export function ball(el, parent, r, q) {
  const g = el('g', {}, parent);
  const fill = q > 0 ? 'url(#qpos)' : q < 0 ? 'url(#qneg)' : 'url(#qzero)';
  el('circle', { r, fill, stroke: '#000000', 'stroke-width': 1.5 }, g);
  const s = r * 0.5, w = Math.max(2, r * 0.16);
  if (q !== 0) el('path', { d: `M${-s},0 L${s},0` + (q > 0 ? ` M0,${-s} L0,${s}` : ''), stroke: '#1a1a1a', 'stroke-width': w, 'stroke-linecap': 'round' }, g);
  return g;
}

// 기울인 기호와 아래 첨자. 흰 테두리.
export function sym(el, color, base, sub = '', size = 20, parent, { vec = false, anchor = 'middle' } = {}) {
  const t = el('text', { fill: color, 'font-size': size, 'font-weight': 700, 'font-style': 'italic', 'font-family': 'Times New Roman, serif',
    'text-anchor': anchor, stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }, parent);
  const b = vec ? `${base}<tspan dx="${(-0.62 * size).toFixed(1)}" dy="${(-0.58 * size).toFixed(1)}" font-size="${Math.round(size * 0.7)}" font-style="normal">→</tspan><tspan dy="${(0.58 * size).toFixed(1)}"></tspan>` : base;
  t.innerHTML = b + (sub ? `<tspan font-size="${Math.round(size * 0.68)}" dy="${Math.round(size * 0.28)}">${sub}</tspan>` : '');
  return t;
}

// 끌기. svg 전체에서 움직임을 받는다.
export function draggable(svg, target, toSvg, { start = () => {}, move, end = () => {}, cursor = 'grab' }) {
  let on = false;
  target.style.cursor = cursor;
  target.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); on = true; svg.setPointerCapture(ev.pointerId); svg.style.cursor = 'grabbing'; start(toSvg(ev)); });
  svg.addEventListener('pointermove', ev => { if (on) move(toSvg(ev)); });
  for (const e of ['pointerup', 'pointercancel']) svg.addEventListener(e, () => { if (!on) return; on = false; svg.style.cursor = ''; end(); });
}

// 평면 위 점전하들의 전기력선(화면 좌표). charges = [{ q, X, Y }](q는 부호 있는 크기), E(X, Y) → [ex, ey](화면 방향).
// 양전하에서 |q|에 비례하는 수만큼 앞으로 따라가고, 음전하에서는 뒤로 따라가 양전하에 닿지 않은 선만 더한다.
// 선마다 점 목록을 돌려준다. box = [x0, y0, x1, y1] 밖으로 나가면 멈춘다.
export function fieldLines(charges, E, box, { perUnit = 4, r0 = 12, step = 4, maxN = 900, phase = 0 } = {}) {
  const out = [];
  const near = (x, y, skip) => charges.find(c => c !== skip && c.q !== 0 && Math.hypot(x - c.X, y - c.Y) < r0 * 0.8);
  const trace = (c, ang, dir) => {
    let x = c.X + r0 * Math.cos(ang), y = c.Y + r0 * Math.sin(ang);
    const pts = [[x, y]];
    let hit = null;
    for (let i = 0; i < maxN; i++) {
      const f = (px, py) => { const [ex, ey] = E(px, py), m = Math.hypot(ex, ey) || 1; return [dir * ex / m, dir * ey / m]; };
      const [k1x, k1y] = f(x, y), [k2x, k2y] = f(x + k1x * step / 2, y + k1y * step / 2), [k3x, k3y] = f(x + k2x * step / 2, y + k2y * step / 2), [k4x, k4y] = f(x + k3x * step, y + k3y * step);
      x += step * (k1x + 2 * k2x + 2 * k3x + k4x) / 6; y += step * (k1y + 2 * k2y + 2 * k3y + k4y) / 6;
      pts.push([x, y]);
      if (x < box[0] - 30 || x > box[2] + 30 || y < box[1] - 30 || y > box[3] + 30) break;
      hit = near(x, y, i < 3 ? c : null);
      if (hit) { pts.push([hit.X - (hit.X - x) * 0.0, hit.Y]); break; }
    }
    return { pts, hit, dir };
  };
  for (const c of charges.filter(c => c.q > 0)) {
    const n = Math.max(1, Math.round(perUnit * c.q));
    for (let i = 0; i < n; i++) out.push(trace(c, phase + 2 * Math.PI * (i + 0.5) / n, 1));
  }
  for (const c of charges.filter(c => c.q < 0)) {
    const n = Math.max(1, Math.round(perUnit * -c.q));
    for (let i = 0; i < n; i++) { const l = trace(c, phase + 2 * Math.PI * (i + 0.5) / n, -1); if (!(l.hit && l.hit.q > 0)) out.push(l); }
  }
  // 음전하에서 뒤로 따라간 선은 방향을 뒤집어 늘 E 방향으로 둔다.
  return out.map(l => (l.dir < 0 ? l.pts.slice().reverse() : l.pts));
}

// 선 위 몇 곳에 E 방향 작은 화살촉. pts는 E 방향 순서.
export function chevrons(pts, every = 110, size = 7) {
  let d = '', acc = every * 0.55;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], L = Math.hypot(x1 - x0, y1 - y0);
    acc += L;
    if (acc >= every && L > 0) {
      acc = 0;
      const ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = -uy, ny = ux;
      d += `M${(x1 - ux * size + nx * size * 0.6).toFixed(1)},${(y1 - uy * size + ny * size * 0.6).toFixed(1)} L${x1.toFixed(1)},${y1.toFixed(1)} L${(x1 - ux * size - nx * size * 0.6).toFixed(1)},${(y1 - uy * size - ny * size * 0.6).toFixed(1)} Z `;
    }
  }
  return d;
}
export const poly = pts => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
