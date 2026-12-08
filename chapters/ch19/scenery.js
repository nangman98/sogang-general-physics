// 19장 시뮬레이션 장면 공용 그림. 비스듬히 본 정육면체 상자와 그 안에서 벽과 탄성 충돌하는 분자들, 세운 온도계,
// 그래프 칸 틀(core/simshell.js의 timeGraphs와 같은 모양), 끌기 관리. 그림은 모두 직접 그린 SVG다.
// 층(layer)을 다시 그릴 때마다 defs도 새로 만들어 id가 겹치지 않는다.
import { COLOR } from '../../core/simkit.js';
import { stepOf, minus } from '../../core/simshell.js';

export const SERIF = 'Times New Roman, serif';
// 기호 글자에 아래 첨자를 단다(SVG text 안쪽 내용). 예 sub('v', 'rms')
export const sub = (base, s) => `${base}<tspan baseline-shift="sub" font-size="0.68em">${s}</tspan>`;
// 글자 뒤에 흰 테두리를 둘러 선이나 그림 위에서도 읽히게 한다.
export const halo = (t, w = 4) => { t.setAttribute('stroke', '#ffffff'); t.setAttribute('stroke-width', w); t.setAttribute('paint-order', 'stroke'); t.setAttribute('stroke-linejoin', 'round'); return t; };
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// 기울인 기호 글자(Times). 크기 size, 색 fill.
export function sym(el, html, attrs) {
  const t = el('text', { 'font-family': SERIF, 'font-style': 'italic', ...attrs });
  t.innerHTML = html;
  return t;
}

// 장면 바탕과 재질 그러데이션, 빗금 무늬.
export function paints(el) {
  el('defs').innerHTML = `
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#f9fbfd"/></linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.55"/><stop offset="0.5" stop-color="#ffffff" stop-opacity="0.08"/><stop offset="1" stop-color="#ffffff" stop-opacity="0.3"/></linearGradient>
    <linearGradient id="steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9aa4ae"/><stop offset="0.5" stop-color="#e2e6ea"/><stop offset="1" stop-color="#8d97a1"/></linearGradient>
    <linearGradient id="tube" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e9eef2"/><stop offset="0.45" stop-color="#ffffff"/><stop offset="1" stop-color="#d4dbe1"/></linearGradient>
    <radialGradient id="mol" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stop-color="#9cc3e6"/><stop offset="1" stop-color="#2f6f9f"/></radialGradient>
    <radialGradient id="molhot" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stop-color="#f6b98a"/><stop offset="1" stop-color="#c2500a"/></radialGradient>
    <radialGradient id="dial" cx="0.4" cy="0.35" r="0.8"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e8ecef"/></radialGradient>
    <radialGradient id="lead" cx="0.35" cy="0.3" r="0.75"><stop offset="0" stop-color="#b8bec4"/><stop offset="1" stop-color="#4f565d"/></radialGradient>
    <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#f3efe6"/><line x1="0" y1="0" x2="0" y2="7" stroke="#b9ad97" stroke-width="2"/></pattern>
    <pattern id="wallhatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#fbe9dc" fill-opacity="0.6"/><line x1="0" y1="0" x2="0" y2="8" stroke="#d9a27c" stroke-width="1.4"/></pattern>`;
}

// 비스듬히 본 정육면체 상자(교재 그림 19.3.1). 앞면은 왼쪽 아래 꼭짓점 (x0, y0)에서 한 변 S, 뒷면은 (dx, dy)만큼 오른쪽 위로 밀려 있다.
// 상자 안 위치 (x, y, z)는 0–1 비율이고 x는 오른쪽, y는 위, z = 1이 앞면이다.
// 가로 길이만 wx배인 상자는 box(x0, y0, S, wx)다(앞면 가로 wx·S, 세로 S, 깊이 S).
export function box(x0, y0, S, wx = 1) {
  const dx = 0.34 * S, dy = -0.24 * S;
  const P = (x, y, z) => [x0 + x * wx * S + (1 - z) * dx, y0 - y * S + (1 - z) * dy];
  return { x0, y0, S, wx, dx, dy, P, W: wx * S + dx, H: S - dy };
}
export const cube = (x0, y0, S) => box(x0, y0, S, 1);
const pts = a => a.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

// 상자 뒤쪽(뒷면, 바닥, 가려진 모서리)과 빗금 친 오른쪽 벽(x = 1). 분자는 이 뒤에 그린다.
export function cubeBack(el, C, { shade = true } = {}) {
  const { P } = C;
  el('polygon', { points: pts([P(0, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0)]), fill: '#eef2f6' });
  el('polygon', { points: pts([P(0, 0, 1), P(1, 0, 1), P(1, 0, 0), P(0, 0, 0)]), fill: '#e4e9ee' });
  if (shade) el('polygon', { points: pts([P(1, 0, 1), P(1, 1, 1), P(1, 1, 0), P(1, 0, 0)]), fill: 'url(#wallhatch)' });
  const dash = { stroke: '#9aa3ab', 'stroke-width': 1.3, 'stroke-dasharray': '5 4', fill: 'none' };
  el('polyline', { points: pts([P(0, 1, 0), P(0, 0, 0), P(1, 0, 0)]), ...dash });
  el('line', { x1: P(0, 0, 0)[0], y1: P(0, 0, 0)[1], x2: P(0, 0, 1)[0], y2: P(0, 0, 1)[1], ...dash });
}
// 상자 앞쪽(유리 앞면과 보이는 모서리). 분자 위에 그린다.
export function cubeFront(el, C) {
  const { P } = C;
  el('polygon', { points: pts([P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)]), fill: 'url(#glass)' });
  const solid = { stroke: '#2b3138', 'stroke-width': 2, fill: 'none', 'stroke-linejoin': 'round' };
  el('polygon', { points: pts([P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)]), ...solid });
  el('polyline', { points: pts([P(0, 1, 1), P(0, 1, 0), P(1, 1, 0), P(1, 0, 0), P(1, 0, 1)]), ...solid });
  el('line', { x1: P(1, 1, 1)[0], y1: P(1, 1, 1)[1], x2: P(1, 1, 0)[0], y2: P(1, 1, 0)[1], ...solid });
}

// 상자 안 분자들. 위치는 0–1 비율, 속도는 m/s다. step(dtReal, L)은 실제 시간 dtReal(s)만큼 움직이고 벽에서 탄성 충돌시킨다
// (벽에 수직인 성분만 부호가 바뀐다, 교재 19.3). 오른쪽 벽(x = 1)에 부딪칠 때마다 onHit(i, vx)를 부른다(vx는 충돌 전 값).
export function swarm(el, parent, C, { r }) {
  const api = { pos: [], vel: [], dots: [], r };
  const pad = r / C.S;   // 원이 벽을 넘지 않도록 그릴 때 안쪽으로 줄인다
  api.reset = (pos, vel, style) => {
    parent.replaceChildren(); api.pos = pos; api.vel = vel;
    api.dots = pos.map((_, i) => el('circle', { r, fill: 'url(#mol)', ...(style ? style(i) : {}) }, parent));
    api.draw();
  };
  api.step = (dt, L, onHit) => {
    for (let i = 0; i < api.pos.length; i++) {
      const p = api.pos[i], v = api.vel[i];
      for (let a = 0; a < 3; a++) {
        let u = p[a] + v[a] * dt / L;
        while (u < 0 || u > 1) {
          if (u > 1) { if (a === 0 && onHit) onHit(i, v[0]); u = 2 - u; } else u = -u;
          v[a] = -v[a];
        }
        p[a] = u;
      }
    }
  };
  api.at = i => { const [x, y, z] = api.pos[i]; return C.P(pad + (1 - 2 * pad) * x, pad + (1 - 2 * pad) * y, z); };
  api.draw = () => {
    for (let i = 0; i < api.dots.length; i++) {
      const [X, Y] = api.at(i), z = api.pos[i][2];
      const d = api.dots[i];
      d.setAttribute('cx', X.toFixed(1)); d.setAttribute('cy', Y.toFixed(1));
      d.setAttribute('r', (api.r * (0.8 + 0.35 * z)).toFixed(2));
    }
  };
  return api;
}

// 세운 유리관 온도계. 아래 둥근 구, 관 왼쪽에 켈빈 눈금, 붉은 액체 기둥. 기둥 끝 손잡이(흰 원)를 끌어 온도를 바꾼다.
// set(T)로 기둥 높이를 맞추고, Tof(Y)는 화면 높이 Y의 온도다.
export function thermometer(el, { x, top, bottom, lo, hi, ticks, K }) {
  const q = Math.sqrt(K), tw = 13 * q, br = 15 * q, yb = bottom - br, y0 = yb - br * 0.9, y1 = top + 8 * q;
  const Y = T => y0 - (y0 - y1) * (T - lo) / (hi - lo);
  const g = el('g');
  el('rect', { x: x - tw / 2, y: top, width: tw, height: yb - top, rx: tw / 2, fill: 'url(#tube)', stroke: '#8a949d', 'stroke-width': 1.4 }, g);
  el('circle', { cx: x, cy: yb, r: br, fill: '#d0312d', stroke: '#8a2420', 'stroke-width': 1.4 }, g);
  const col = el('rect', { x: x - tw * 0.22, width: tw * 0.44, fill: '#d0312d' }, g);
  for (const T of ticks) {
    el('line', { x1: x + tw / 2, x2: x + tw / 2 + 6 * q, y1: Y(T), y2: Y(T), stroke: '#4a525a', 'stroke-width': 1.2 }, g);
    el('text', { x: x + tw / 2 + 9 * q, y: Y(T) + 4.5 * q, 'font-size': 13 * q, fill: '#3a4148' }, g).textContent = T;
  }
  const grip = el('circle', { cx: x, r: 9 * q, fill: '#ffffff', 'fill-opacity': 0.9, stroke: '#d0312d', 'stroke-width': 3, style: 'cursor: ns-resize' }, g);
  return {
    g, grip, tube: { x: x - tw, w: 2 * tw, top, bottom },
    set(T) { const yt = Y(T); col.setAttribute('y', yt.toFixed(1)); col.setAttribute('height', (yb - yt).toFixed(1)); grip.setAttribute('cy', yt.toFixed(1)); },
    Tof: y => lo + (hi - lo) * (y0 - y) / (y0 - y1),
  };
}

// svg 하나의 끌기 관리. 등록한 요소를 누르면 svg가 포인터를 잡고, 움직일 때마다 그 요소의 move(X, Y)를 부른다(SVG 좌표).
// 처리기는 svg에 한 번만 달아서 끄는 동안 장면을 다시 그려도 끌기가 이어진다.
export function dragger(svg) {
  let cur = null;
  const toSvg = ev => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointermove', ev => { if (!cur) return; const q = toSvg(ev); cur(q.x, q.y); });
  for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) svg.addEventListener(e, () => { cur = null; });
  return (node, move) => node.addEventListener('pointerdown', ev => {
    ev.preventDefault(); cur = move; svg.setPointerCapture(ev.pointerId);
    const q = toSvg(ev); move(q.x, q.y);
  });
}
// slider 값을 바꾸고 input 사건을 낸다(끌기와 slider를 맞출 때).
export function setSlider(input, v) {
  const s = Number(input.step) || 1, lo = Number(input.min), hi = Number(input.max);
  const x = +clamp(lo + Math.round((v - lo) / s) * s, lo, hi).toFixed(6);
  if (x !== Number(input.value)) { input.value = x; input.dispatchEvent(new Event('input')); }
}

// 그래프 칸 하나. timeGraphs(core/simshell.js)와 같은 모양으로 4변 테두리, 바깥 눈금, 칸 위 왼쪽에 이름(색 color), 아래 오른쪽에 가로축 이름을 단다.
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
// 축 이름. 기호만 기울이고 단위는 바로 쓴다(core/simshell.js qty와 같고 아래 첨자를 붙일 수 있다).
export const qname = (q, u) => `<tspan font-style="italic" font-family="${SERIF}" font-size="1.15em">${q}</tspan>${u ? ` (${u})` : ''}`;
