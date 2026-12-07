// 30장 장면 공용 계산(29장과 같은 내용)(DOM 없음). 격자 값의 등고선(자기장선)과 유효숫자 3자리 수 표기.

// 격자 f(x, y)의 값이 level인 등고선을 사각형 칸마다 선형 보간으로 찾고(marching squares) 이어진 꺾은선들로 돌려준다.
// grid = { x0, y0, dx, dy, nx, ny, v }이고 v[j * nx + i]가 (x0 + i dx, y0 + j dy)의 값이다. 값이 유한하지 않은 칸은 건너뛴다.
export function sampleGrid(f, x0, y0, x1, y1, nx, ny) {
  const dx = (x1 - x0) / (nx - 1), dy = (y1 - y0) / (ny - 1), v = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = f(x0 + i * dx, y0 + j * dy);
  return { x0, y0, dx, dy, nx, ny, v };
}

export function contour(g, level) {
  const { x0, y0, dx, dy, nx, ny, v } = g, segs = [];
  const at = (i, j) => v[j * nx + i];
  // 칸 변의 이름과 그 위 교점. 가로변 h(i, j)는 (i, j)–(i+1, j), 세로변 c(i, j)는 (i, j)–(i, j+1)이다.
  const hx = (i, j) => { const a = at(i, j), b = at(i + 1, j); return [`h${i},${j}`, [x0 + (i + (level - a) / (b - a)) * dx, y0 + j * dy]]; };
  const vy = (i, j) => { const a = at(i, j), b = at(i, j + 1); return [`v${i},${j}`, [x0 + i * dx, y0 + (j + (level - a) / (b - a)) * dy]]; };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    if (!(Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(c) && Number.isFinite(d))) continue;
    const s = (a > level) | ((b > level) << 1) | ((c > level) << 2) | ((d > level) << 3);
    if (s === 0 || s === 15) continue;
    const B = () => hx(i, j), R = () => vy(i + 1, j), T = () => hx(i, j + 1), L = () => vy(i, j);
    const add = (p, q) => segs.push([p(), q()]);
    switch (s) {
      case 1: case 14: add(L, B); break;
      case 2: case 13: add(B, R); break;
      case 3: case 12: add(L, R); break;
      case 4: case 11: add(R, T); break;
      case 6: case 9: add(B, T); break;
      case 7: case 8: add(L, T); break;
      case 5: case 10: {   // 안장점. 칸 가운데 값으로 나눈다.
        const m = (a + b + c + d) / 4, up = m > level;
        if ((s === 5) === up) { add(L, T); add(B, R); } else { add(L, B); add(R, T); }
        break;
      }
    }
  }
  // 같은 변을 지나는 조각끼리 잇는다.
  const ends = new Map();
  const put = (k, idx) => { const l = ends.get(k); if (l) l.push(idx); else ends.set(k, [idx]); };
  segs.forEach(([p, q], idx) => { put(p[0], idx); put(q[0], idx); });
  const used = new Uint8Array(segs.length), lines = [];
  const other = (idx, key) => (segs[idx][0][0] === key ? segs[idx][1] : segs[idx][0]);
  for (let s0 = 0; s0 < segs.length; s0++) {
    if (used[s0]) continue;
    used[s0] = 1;
    const pts = [segs[s0][0][1], segs[s0][1][1]];
    let closed = false;
    for (const dir of [1, 0]) {
      let key = segs[s0][dir][0];
      for (;;) {
        const nxt = (ends.get(key) || []).find(k => !used[k]);
        if (nxt === undefined) { if (dir === 1 && key === segs[s0][0][0]) closed = true; break; }
        used[nxt] = 1;
        const o = other(nxt, key);
        if (dir === 1) pts.push(o[1]); else pts.unshift(o[1]);
        key = o[0];
      }
      if (closed) break;
    }
    lines.push({ pts, closed });
  }
  return lines;
}

// 꺾은선 위 길이 비율 f(0–1) 자리의 점과 그 자리 방향(단위 벡터).
export function pointAlong(pts, f) {
  let total = 0;
  for (let k = 1; k < pts.length; k++) total += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
  let want = f * total;
  for (let k = 1; k < pts.length; k++) {
    const [x1, y1] = pts[k - 1], [x2, y2] = pts[k], L = Math.hypot(x2 - x1, y2 - y1);
    if (want <= L || k === pts.length - 1) {
      const u = L ? Math.min(1, want / L) : 0;
      return { x: x1 + u * (x2 - x1), y: y1 + u * (y2 - y1), ux: L ? (x2 - x1) / L : 1, uy: L ? (y2 - y1) / L : 0, total };
    }
    want -= L;
  }
  return { x: pts[0][0], y: pts[0][1], ux: 1, uy: 0, total };
}

// 유효숫자 3자리. 절댓값이 10⁴ 이상이거나 10⁻² 미만이면 지수 표기(TeX는 \times10^{n}, 글은 ×10ⁿ), 음수는 U+2212.
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
function parts(x) {
  if (!Number.isFinite(x) || x === 0 || Math.abs(x) < 1e-300) return { m: '0', e: null };
  const a = Math.abs(x), sgn = x < 0 ? '−' : '';
  if (a >= 1e4 || a < 1e-2) {
    let e = Math.floor(Math.log10(a)), m = a / 10 ** e;
    if (Number(m.toFixed(2)) >= 10) { e += 1; m = a / 10 ** e; }
    return { m: sgn + m.toFixed(2), e };
  }
  const d = Math.max(0, 2 - Math.floor(Math.log10(a) + 1e-12));
  let s = a >= 1000 ? String(Math.round(a / 10) * 10) : a.toFixed(d);
  if (Number(s) >= 10 ** (3 - d) && d > 0) s = a.toFixed(d - 1);   // 9.996 → 10.0
  return { m: sgn + s, e: null };
}
export function sig(x) { const { m, e } = parts(x); return e === null ? m : `${m}\\times10^{${String(e).replace('-', '−')}}`; }
export function sigText(x) { const { m, e } = parts(x); return e === null ? m : `${m}×10${String(e).split('').map(c => SUP[c]).join('')}`; }
