// 8장 시뮬레이션 장면 공용 그림(역학적 에너지 보존, 에너지 보존 쪽). 그러데이션, 글자 테두리, 아래 첨자, 두 순간의 에너지 막대.
// 그림은 모두 직접 그린 SVG다. 층(layer)을 다시 그릴 때마다 defs도 새로 만들어 id가 겹치지 않는다.
import { COLOR } from '../../core/simkit.js';
import { stepOf, minus, qty } from '../../core/simshell.js';

// 하늘색, 나무색, 쇠색, 놋쇠 추 그러데이션. el은 stage가 넘겨 준 요소 만들기 함수다.
export function paints(el) {
  el('defs').innerHTML = `
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3eef9"/><stop offset="1" stop-color="#f7fafd"/></linearGradient>
    <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2b47c"/><stop offset="1" stop-color="#b98048"/></linearGradient>
    <linearGradient id="slab" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9c2a0"/><stop offset="1" stop-color="#b8996e"/></linearGradient>
    <linearGradient id="steelv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfd5db"/><stop offset="1" stop-color="#8f99a3"/></linearGradient>
    <radialGradient id="brass" cx="0.35" cy="0.32" r="0.75"><stop offset="0" stop-color="#fff6d6"/><stop offset="0.35" stop-color="#d9b25c"/><stop offset="1" stop-color="#8a6420"/></radialGradient>`;
}
// 글자 뒤에 흰 테두리를 둘러 그림 위에서도 읽히게 한다.
export const halo = t => { t.setAttribute('stroke', '#ffffff'); t.setAttribute('stroke-width', 4); t.setAttribute('paint-order', 'stroke'); return t; };
// 기호 글자에 아래 첨자를 단다(SVG text 안쪽 내용). 예 sub('E', 'th')
export const sub = (base, s) => `${base}<tspan baseline-shift="sub" font-size="0.68em">${s}</tspan>`;

// 두 순간(1, 2)의 에너지를 왼쪽부터 이어 쌓은 가로 막대 두 줄과 아래 눈금(J). box = { x, y, w, h }, K는 장면 배율.
// parts = [{ key, name, color }]는 쌓는 순서(왼쪽부터). 칸이 충분히 넓으면 칸 안에 이름을 쓴다.
// 막대 1의 오른쪽 끝에 세로 점선을 긋고 그 위에 line 이름을 단다. 줄 이름 옆에는 그 순간의 시각(cap)을 쓴다.
export function energyBars(k, { x, y, w, h, K, parts, line }) {
  const { el, set } = k, q = Math.sqrt(K);
  const LW = 104 * q, X0 = x + LW, X1 = x + w - 12 * q, top = y + 24 * q;
  const rh = Math.max(18, Math.min(34 * q, (y + h - top - 30 * q) / 2.5)), gap = 0.35 * rh;
  const Y = [top + 2, top + 2 + rh + gap], A = Y[1] + rh + 0.6 * gap;
  const ticks = el('g');
  el('line', { x1: X0, y1: Y[0] - 4, x2: X0, y2: A, stroke: COLOR.ink, 'stroke-width': 1.3 });
  el('line', { x1: X0, y1: A, x2: X1, y2: A, stroke: COLOR.ink, 'stroke-width': 1.3 });
  el('text', { x: x + 4, y: A + 18 * q, 'font-size': 13 * q, fill: '#555555' }).textContent = '에너지 (J)';
  const rects = Y.map(() => parts.map(p => el('rect', { height: rh, fill: p.color })));
  const names = Y.map(Yr => parts.map(p => {
    const t = el('text', { y: Yr + rh / 2 + 7 * q, 'text-anchor': 'middle', 'font-size': 20 * q, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', 'font-weight': 700, fill: '#ffffff' });
    t.innerHTML = p.name;
    return t;
  }));
  const caps = Y.map((Yr, i) => {
    el('text', { x: x + 6, y: Yr + rh / 2 + 8 * q, 'font-size': 21 * q, 'font-weight': 700 }).textContent = String(i + 1);
    return el('text', { x: x + 26 * q, y: Yr + rh / 2 + 6 * q, 'font-size': 14 * q, fill: '#555555' });
  });
  const dash = el('line', { y1: top - 4 * q, y2: A, stroke: COLOR.ink, 'stroke-width': 1.5, 'stroke-dasharray': '6 4' });
  const dname = el('text', { y: top - 8 * q, 'text-anchor': 'middle', 'font-size': 19 * q, 'font-style': 'italic', 'font-family': 'Times New Roman, serif' });
  dname.innerHTML = line;
  let max = 1;
  const gx = v => X0 + (X1 - X0) * v / max;
  return {
    gx, Y, rh, X0, X1, A,
    // 가로축 끝값을 바꾸고 눈금을 다시 단다.
    scale(m) {
      max = m; ticks.replaceChildren();
      const st = stepOf(0, m);
      for (let v = 0; v <= m + 1e-9; v += st) {
        el('line', { x1: gx(v), y1: A, x2: gx(v), y2: A + 5, stroke: COLOR.ink }, ticks);
        el('text', { x: gx(v), y: A + 19 * q, 'text-anchor': 'middle', 'font-size': 13 * q, fill: '#555555' }, ticks).textContent = minus(+v.toPrecision(6));
      }
    },
    // vals[i][key]는 줄 i의 각 에너지(J), cap[i]는 줄 이름 옆에 쓰는 글.
    set(vals, cap) {
      vals.forEach((v, i) => {
        let base = 0;
        parts.forEach((p, j) => {
          const e = Math.max(0, v[p.key]), a = gx(base), b = gx(base + e);
          set(rects[i][j], { x: a, y: Y[i], width: b - a });
          set(names[i][j], { x: (a + b) / 2 });
          names[i][j].style.display = b - a > 30 * q ? '' : 'none';
          base += e;
        });
        caps[i].innerHTML = cap[i];
      });
      const E1 = parts.reduce((s, p) => s + Math.max(0, vals[0][p.key]), 0);
      set(dash, { x1: gx(E1), x2: gx(E1) }); set(dname, { x: Math.min(gx(E1), X1 - 20 * q) });
    },
  };
}
// energyBars를 세로로 세운 꼴. 막대 두 개를 아래에서 위로 쌓고, 왼쪽에 세로 눈금(J), 막대 아래에 1, 2와 그 순간의 시각을 쓴다.
export function energyColumns(k, { x, y, w, h, K, parts, line }) {
  const { el, set } = k, q = Math.sqrt(K);
  const L = x + 44 * q, T = y + 34 * q, B = y + h - 50 * q;
  const bw = Math.max(34, Math.min(64 * q, (x + w - L) / 4.6)), gap = 0.8 * bw;
  const bx = [L + 0.7 * gap, L + 0.7 * gap + bw + gap];
  const ticks = el('g');
  el('line', { x1: L, y1: B, x2: L, y2: T - 8 * q, stroke: COLOR.ink, 'stroke-width': 1.3 });
  el('line', { x1: L, y1: B, x2: bx[1] + bw + 0.9 * gap, y2: B, stroke: COLOR.ink, 'stroke-width': 1.3 });
  el('text', { x: L - 30 * q, y: T - 18 * q, 'font-size': 13 * q, fill: '#555555' }).textContent = '에너지 (J)';
  const rects = bx.map(X => parts.map(p => el('rect', { x: X, width: bw, fill: p.color })));
  const names = bx.map(X => parts.map(p => {
    const t = el('text', { x: X + bw / 2, 'text-anchor': 'middle', 'font-size': 20 * q, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', 'font-weight': 700, fill: '#ffffff' });
    t.innerHTML = p.name;
    return t;
  }));
  const caps = bx.map((X, i) => {
    el('text', { x: X + bw / 2, y: B + 24 * q, 'text-anchor': 'middle', 'font-size': 21 * q, 'font-weight': 700 }).textContent = String(i + 1);
    return el('text', { x: X + bw / 2, y: B + 44 * q, 'text-anchor': 'middle', 'font-size': 14 * q, fill: '#555555' });
  });
  const right = bx[1] + bw + 0.9 * gap;
  const dash = el('line', { x1: bx[0] - 8 * q, x2: right, stroke: COLOR.ink, 'stroke-width': 1.5, 'stroke-dasharray': '6 4' });
  const dname = el('text', { x: right + 6 * q, 'font-size': 19 * q, 'font-style': 'italic', 'font-family': 'Times New Roman, serif' });
  dname.innerHTML = line;
  let max = 1;
  const gy = v => B - (B - T) * v / max;
  return {
    bx, bw, gy, B, T, right,
    // 세로축 끝값을 바꾸고 눈금을 다시 단다.
    scale(m) {
      max = m; ticks.replaceChildren();
      const st = stepOf(0, m);
      for (let v = 0; v <= m + 1e-9; v += st) {
        el('line', { x1: L - 5, y1: gy(v), x2: L, y2: gy(v), stroke: COLOR.ink }, ticks);
        el('text', { x: L - 9, y: gy(v) + 4, 'text-anchor': 'end', 'font-size': 13 * q, fill: '#555555' }, ticks).textContent = minus(+v.toPrecision(6));
      }
    },
    // vals[i][key]는 막대 i의 각 에너지(J), cap[i]는 막대 아래 둘째 줄 글.
    set(vals, cap) {
      vals.forEach((v, i) => {
        let base = 0;
        parts.forEach((p, j) => {
          const e = Math.max(0, v[p.key]), top = gy(base + e), hh = gy(base) - top;
          set(rects[i][j], { y: top, height: hh });
          set(names[i][j], { y: top + hh / 2 + 7 * q });
          names[i][j].style.display = hh > 26 * q ? '' : 'none';
          base += e;
        });
        caps[i].innerHTML = cap[i];
      });
      const E1 = parts.reduce((s, p) => s + Math.max(0, vals[0][p.key]), 0);
      set(dash, { y1: gy(E1), y2: gy(E1) }); set(dname, { y: gy(E1) + 6 * q });
    },
  };
}
// 시간 그래프 칸 이름에 쓰는 기호(단위 앞). qty와 같은 모양에 아래 첨자를 붙인다.
export const gname = (sym, s, u) => qty(s ? `${sym}<tspan baseline-shift="sub" font-size="0.72em">${s}</tspan>` : sym, u);
