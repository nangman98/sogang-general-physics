// 39장 "수소 원자의 에너지 준위" 시뮬레이션. 왼쪽은 E_n = −13.61 eV/n² (39.5.12)의 준위 도표다(n = 1–20, 그 위는 n = ∞인 E = 0에 모인다).
// E > 0은 양자화되지 않는 영역이라 빗금으로 칠한다. 고른 두 준위 n_high, n_low는 굵게 그리고 오른쪽에 에너지(진한 빨강)를 단다.
// 왼쪽은 파장 λ의 로그 축 위 스펙트럼 건판이다. 같은 n_low로 내려오는(올라가는) 계열의 선 n = n_low + 1 … 20을 모두 흐리게 긋고
// 계열 한계(n_high = ∞)를 점선으로 긋는다. 가시광선 구간(380–750 nm)은 건판 위에 무지개 띠로 보인다.
// 방출이면 전자가 n_high에서 n_low로 뛰며 광자(주황)가 나가 건판의 그 자리에 밝은 선이 생긴다.
// 흡수면 연속 빛을 비춘 건판에서 그 파장의 광자(파랑)가 원자로 들어와 전자가 n_low에서 n_high로 오르고 건판의 그 자리가 어두운 선이 된다.
// 재생 중에는 이 과정을 3 s마다 되풀이한다. 파장은 1/λ = R(1/n_low² − 1/n_high²) (39.5.15)로 구한다.
import { hydrogenEV, rydbergLambda } from './quantum.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { paints, it, sb, halo, clamp, sig, wavePath, SERIF } from './scenery.js';

const NTOP = 20, CYCLE = 3, LMIN = 80, LMAX = 8000;   // 그리는 가장 높은 준위, 한 번 되풀이하는 시간(s), 파장 축 끝(nm)
const RED = COLOR.c, ORANGE = COLOR.b, BLUE = COLOR.vel;
const $ = id => document.getElementById(id);
const nh = () => Number($('nh').value), nl = () => Number($('nl').value), emit = () => $('mode').value === 'emit';
let S = null, ph = 0;   // 되풀이 안의 시각(s)

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h, 0.6 * w) / 330, 0.85, 1.4), q = Math.sqrt(K), fs = 14 * q;
  paints(el, `<linearGradient id="plate39" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4047"/><stop offset="1" stop-color="#22262b"/></linearGradient>
    <linearGradient id="cont39" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfbf7"/><stop offset="1" stop-color="#e8e6dc"/></linearGradient>
    <pattern id="free39" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#f6f3ec"/><line x1="0" y1="0" x2="0" y2="9" stroke="#cdc4b2" stroke-width="2"/></pattern>`);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg39)' });
  reads();
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const narrow = w < 700, rr = rb.right - box.left, rbt = rb.bottom - box.top;
  // 넓은 화면은 왼쪽 아래(읽기 칸 아래)에 건판, 오른쪽에 준위 도표를 둔다. 좁은 화면은 위에 도표, 아래에 건판.
  const T = narrow ? rbt + 30 * q : 40 * q, B = narrow ? 0.62 * h : h - 30 * q;
  const ax = narrow ? 56 : Math.max(0.5 * w, rr + 260 * q), lx0 = ax + 46 * q, lx1 = narrow ? w - 120 * q : Math.min(lx0 + 0.27 * w, w - 150 * q);
  const Emin = -14.5, Emax = 2.2, Y = e => B - (B - T) * (e - Emin) / (Emax - Emin);
  S = { k, el, set: k.set, K, q, fs, w, h, T, B, ax, lx0, lx1, Y };
  // 에너지 축
  el('line', { x1: ax, y1: B, x2: ax, y2: T - 6 * q, stroke: COLOR.ink, 'stroke-width': 1.5 });
  for (let v = -14; v <= 0; v += 2) {
    el('line', { x1: ax - 6 * q, y1: Y(v), x2: ax, y2: Y(v), stroke: COLOR.ink });
    el('text', { x: ax - 10 * q, y: Y(v) + 0.35 * 13 * q, 'text-anchor': 'end', 'font-size': 13 * q, fill: '#555555' }).textContent = String(v).replace('-', '−');
  }
  el('text', { x: ax + 8 * q, y: T - 10 * q, 'font-size': 16 * q }).innerHTML = `${it('E')} (eV)`;
  // 양자화되지 않는 영역 E > 0
  el('rect', { x: lx0, y: Y(Emax), width: lx1 - lx0, height: Y(0) - Y(Emax), fill: 'url(#free39)' });
  halo(el('text', { x: (lx0 + lx1) / 2, y: (Y(0) + Y(Emax)) / 2 + 5 * q, 'text-anchor': 'middle', 'font-size': fs, fill: '#4a4033' })).textContent = '양자화되지 않는 영역';
  // 준위 n = 1 … 20과 n = ∞
  S.lev = el('g');
  for (let n = 1; n <= NTOP; n++) el('line', { x1: lx0, y1: Y(hydrogenEV(n)), x2: lx1, y2: Y(hydrogenEV(n)), stroke: '#555555', 'stroke-width': n <= 6 ? 1.4 : 0.8 }, S.lev);
  el('line', { x1: lx0, y1: Y(0), x2: lx1, y2: Y(0), stroke: COLOR.ink, 'stroke-width': 1.6, 'stroke-dasharray': '6 4' });
  for (const n of [1, 2, 3]) el('text', { x: lx0 - 6 * q, y: Y(hydrogenEV(n)) + 0.35 * fs, 'text-anchor': 'end', 'font-size': fs }).innerHTML = `${it('n')} = ${n}`;
  el('text', { x: lx0 - 6 * q, y: Y(0) - 4 * q, 'text-anchor': 'end', 'font-size': fs }).innerHTML = `${it('n')} = ∞`;
  S.sel = el('g'); S.lab = el('g');
  S.arrow = bigArrow(k, ORANGE, { bw: 6 * q, hl: 15 * q, hw: 17 * q });
  S.electron = el('circle', { r: 7 * q, fill: 'url(#elec39)', stroke: '#1a1a1a', 'stroke-width': 1.3 });
  S.photon = el('path', { fill: 'none', 'stroke-width': 2.6 * q, 'stroke-linecap': 'round' });
  // 스펙트럼 건판. 파장 로그 축.
  const px0 = narrow ? 30 : 30 * q, px1 = narrow ? w - 24 * q : ax - 90 * q, pt = narrow ? B + 60 * q : Math.max(rbt + 60 * q, 0.5 * h - 40 * q), ph_ = 84 * q;
  const LX = lam => px0 + (px1 - px0) * Math.log(lam / LMIN) / Math.log(LMAX / LMIN);
  S.LX = LX; S.pt = pt; S.ph = ph_; S.px0 = px0; S.px1 = px1;
  S.plate = el('rect', { x: px0, y: pt, width: px1 - px0, height: ph_, rx: 3, stroke: '#1a1a1a', 'stroke-width': 1.2 });
  // 가시광선 띠
  const vis = [[380, '#7a3fc4'], [440, '#3557e0'], [490, '#2fb3d6'], [530, '#4cc24a'], [580, '#e8d832'], [610, '#f08a2a'], [700, '#d6302a'], [750, '#8c1d1d']];
  el('defs').innerHTML = `<linearGradient id="rainbow39" x1="${LX(380)}" x2="${LX(750)}" gradientUnits="userSpaceOnUse">${vis.map(([l, c]) => `<stop offset="${((LX(l) - LX(380)) / (LX(750) - LX(380))).toFixed(3)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  S.rain = el('rect', { x: LX(380), y: pt + 2, width: LX(750) - LX(380), height: ph_ - 4 });
  el('line', { x1: LX(380), y1: pt - 8 * q, x2: LX(750), y2: pt - 8 * q, stroke: COLOR.ink, 'stroke-width': 1.2 });
  for (const l of [380, 750]) el('line', { x1: LX(l), y1: pt - 13 * q, x2: LX(l), y2: pt - 3 * q, stroke: COLOR.ink, 'stroke-width': 1.2 });
  el('text', { x: (LX(380) + LX(750)) / 2, y: pt - 14 * q, 'text-anchor': 'middle', 'font-size': fs }).textContent = '가시광선';
  S.lines = el('g');
  // 파장 축
  const ay = pt + ph_ + 6 * q;
  el('line', { x1: px0, y1: ay, x2: px1, y2: ay, stroke: COLOR.ink, 'stroke-width': 1.2 });
  for (const l of [100, 200, 500, 1000, 2000, 5000]) {
    el('line', { x1: LX(l), y1: ay, x2: LX(l), y2: ay + 6 * q, stroke: COLOR.ink });
    el('text', { x: LX(l), y: ay + 8 * q + 13 * q, 'text-anchor': 'middle', 'font-size': 13 * q, fill: '#555555' }).textContent = String(l);
  }
  for (const l of [300, 400, 600, 700, 800, 900, 3000, 4000, 6000, 7000]) el('line', { x1: LX(l), y1: ay, x2: LX(l), y2: ay + 3.5 * q, stroke: COLOR.ink });
  el('text', { x: px1, y: ay + 8 * q + 13 * q + 20 * q, 'text-anchor': 'end', 'font-size': 16 * q }).innerHTML = `${it('λ')} (nm)`;
  S.limLab = halo(el('text', { 'font-size': fs, 'text-anchor': 'middle' }));
  build(); draw();
});

// 고른 두 준위와 계열 선처럼 조작에 따라 바뀌는 것을 다시 그린다.
function build() {
  if (!S) return;
  const { el, q, fs, Y, lx0, lx1, LX, pt, ph } = S, a = nh(), b = nl();
  S.sel.replaceChildren(); S.lab.replaceChildren(); S.lines.replaceChildren();
  for (const n of [a, b]) el('line', { x1: lx0, y1: Y(hydrogenEV(n)), x2: lx1, y2: Y(hydrogenEV(n)), stroke: COLOR.ink, 'stroke-width': 3 }, S.sel);
  // 오른쪽 이름. 두 이름이 가까우면 위 이름을 위로 밀고 지시선을 단다.
  const ya = Y(hydrogenEV(a)), yb = Y(hydrogenEV(b)), lx = lx1 + 12 * q, gap = 1.6 * fs;
  let la = ya + 0.35 * fs; const lb = yb + 0.35 * fs;
  la = Math.min(la, lb - gap);
  if (la - 0.35 * fs < Y(0) + 0.5 * fs) la = Math.min(la, Y(0) + 0.85 * fs);
  for (const [n, y, ly] of [[a, ya, la], [b, yb, lb]]) {
    if (Math.abs(ly - 0.35 * fs - y) > 2) el('line', { x1: lx1 + 2, y1: y, x2: lx - 3, y2: ly - 0.35 * fs, stroke: '#999999' }, S.lab);
    halo(el('text', { x: lx, y: ly, 'font-size': fs, fill: RED }, S.lab)).innerHTML = `${it('E')}${sb(n)} = ${sig(hydrogenEV(n), false)} eV`;
  }
  // 건판 바탕. 방출은 어두운 건판, 흡수는 연속 빛.
  S.plate.setAttribute('fill', emit() ? 'url(#plate39)' : 'url(#cont39)');
  S.rain.setAttribute('fill', 'url(#rainbow39)'); S.rain.setAttribute('opacity', emit() ? 0.22 : 0.75);
  for (let n = b + 1; n <= NTOP; n++) {
    const x = LX(rydbergLambda(b, n) * 1e9);
    el('line', { x1: x, y1: pt + 4, x2: x, y2: pt + ph - 4, stroke: emit() ? '#ffffff' : COLOR.ink, 'stroke-width': 1, 'stroke-opacity': 0.35 }, S.lines);
  }
  const xl = LX(rydbergLambda(b, Infinity) * 1e9);
  el('line', { x1: xl, y1: pt - 2, x2: xl, y2: pt + ph + 2, stroke: emit() ? '#ffffff' : COLOR.ink, 'stroke-width': 1.4, 'stroke-dasharray': '4 3' }, S.lines);
  S.set(S.limLab, { x: clamp(xl, S.px0 + 36 * q, S.px1 - 36 * q), y: pt + ph + 48 * q });
  S.limLab.textContent = '계열 한계';
  // 지금 선. 방출이면 노란 밝은 선(검정 테두리), 흡수면 검은 선.
  const xc = LX(rydbergLambda(b, a) * 1e9);
  S.cur = el('rect', { x: xc - 2.2 * q, y: pt + 2, width: 4.4 * q, height: ph - 4, fill: emit() ? '#F0E442' : COLOR.ink, stroke: COLOR.ink, 'stroke-width': 0.8 }, S.lines);
  S.xc = xc;
  S.arrow.g.setAttribute('fill', emit() ? ORANGE : BLUE);
  S.photon.setAttribute('stroke', emit() ? ORANGE : BLUE);
}

function draw() {
  if (!S) return;
  const { q, Y, set } = S, a = nh(), b = nl(), em = emit();
  const ya = Y(hydrogenEV(a)), yb = Y(hydrogenEV(b)), xa = S.lx0 + 0.62 * (S.lx1 - S.lx0);
  // 시각표. 방출 0–0.5 s 위 준위에 머묾, 0.5–0.9 s 뜀, 0.7–1.9 s 광자 비행, 그 뒤 선이 남는다. 흡수 0–1.2 s 광자 비행, 1.2–1.6 s 뜀.
  const sm = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  let jump, fly, lit;
  if (em) { jump = sm((ph - 0.5) / 0.4); fly = (ph - 0.7) / 1.2; lit = ph >= 1.9; }
  else { fly = ph / 1.2; jump = sm((ph - 1.2) / 0.4); lit = ph >= 1.2; }
  const y0 = em ? ya : yb, y1 = em ? yb : ya, ye = y0 + (y1 - y0) * jump;
  set(S.electron, { cx: xa, cy: ye });
  S.arrow.set(xa + 22 * q, y0, xa + 22 * q, y1);
  // 광자. 방출은 원자에서 건판의 선 자리로, 흡수는 건판에서 원자로.
  const from = em ? { x: xa + 22 * q, y: (ya + yb) / 2 } : { x: S.xc, y: S.pt }, to = em ? { x: S.xc, y: S.pt } : { x: xa + 22 * q, y: (ya + yb) / 2 };
  if (fly > 0 && fly < 1) {
    const x = from.x + (to.x - from.x) * fly, y = from.y + (to.y - from.y) * fly, ang = Math.atan2(to.y - from.y, to.x - from.x) * 180 / Math.PI;
    const wl = clamp(4 + 7 * Math.log10(rydbergLambda(b, a) * 1e9 / 50), 6, 26) * q;
    S.photon.setAttribute('d', wavePath(70 * q, wl, 7 * q, -fly * 30));
    S.photon.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${ang.toFixed(2)})`);
    S.photon.style.display = '';
  } else S.photon.style.display = 'none';
  // 지금 선은 광자가 닿은 뒤(방출)나 흡수된 뒤에 또렷하다. 그 전에는 흐리다.
  S.cur.setAttribute('opacity', lit ? 1 : 0.25);
  reads();
}

function reads() {
  const a = nh(), b = nl(), dE = hydrogenEV(a) - hydrogenEV(b), lam = rydbergLambda(b, a) * 1e9;
  $('dEval').innerHTML = tex(`\\Delta E = E_{${a}} - E_{${b}} = ${sig(dE)}\\ \\mathrm{eV}`);
  $('lamval').innerHTML = tex(`\\lambda = ${sig(lam)}\\ \\mathrm{nm}`);
  $('nhval').innerHTML = tex(String(a));
  $('nlval').innerHTML = tex(String(b));
}

const ck = clock({
  step(dt) { ph += dt; if (ph >= CYCLE) ph -= CYCLE; draw(); return true; },
  reset() { ph = 0; draw(); },
});
// 두 준위는 늘 n_high > n_low가 되게 맞춘다.
$('nh').addEventListener('input', () => { if (nh() <= nl()) $('nl').value = nh() - 1; ph = 0; build(); draw(); });
$('nl').addEventListener('input', () => { if (nh() <= nl()) $('nh').value = nl() + 1; ph = 0; build(); draw(); });
$('mode').addEventListener('change', () => { ph = 0; build(); draw(); });
