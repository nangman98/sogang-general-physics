---
title: 시뮬레이션 코드 구조
lead: 시뮬레이션 js 파일이 어떤 순서로 짜여 있고 공용 틀의 어떤 함수를 쓰는지 정리한 참고 쪽이다. 계산이나 장면을 직접 고치거나 AI가 고친 것을 읽어 볼 때 쓴다.
---

::: info
이 쪽은 JavaScript를 조금 읽을 줄 아는 사람용이다. 처음 맡은 사람은 건너뛰고 [AI 도구로 고치기](ai.html)를 먼저 본다. AI에게 맡긴 뒤 무엇이 바뀌었는지 읽을 때 다시 온다.
:::

## 파일 세 겹

시뮬레이션 하나는 세 겹의 파일로 돈다.

| 겹 | 파일 | 하는 일 |
|---|---|---|
| 화면 틀 | `chapters/ch05/law-sim.html` | 머리, 장면 자리, 조작 막대, 그래프 자리 |
| 시뮬레이션 프로그램 | `chapters/ch05/law.js` | 장면 그리기, 시간 진행, 측정값, 조작에 반응 |
| 계산 모듈 | `chapters/ch05/newton.js` | 교재 식. 화면과 무관한 순수 계산 |
| 계산 시험 | `chapters/ch05/newton.test.js` | 계산 모듈이 교재 식, 교재 예제 답과 맞는지 확인 |
| 공용 틀 | `core/simshell.js`, `core/simkit.js`, `core/autorec.js`, `core/chapter.js`, `core/chapter.css` | 모든 시뮬레이션이 같이 쓰는 부품 |
| 수식 도구 | `vendor/katex/` | KaTeX (손대지 않는다) |

계산을 계산 모듈로 따로 둔 까닭은 시험으로 확인하기 위해서다. 화면이 없어도 `npm test`로 교재 식과 맞는지 잰다.

## 시뮬레이션 js의 짜임

`law.js`를 예로 들면 위에서 아래로 이 순서다. 다른 시뮬레이션도 대부분 같다.

```js
// ① 머리 설명. 무슨 장면이고 무엇을 조작하며 어떤 식을 쓰는지 한국어로 적는다
// 5장 "뉴턴의 제1·2법칙" 시뮬레이션(공용 틀 core/simshell.js). 마찰 없는 바닥에서 …

// ② 불러오기. 계산 모듈과 공용 틀에서 쓸 것만 가져온다
import { accel } from './newton.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, timeGraphs, bigArrow, span, stepOf, minus, qty } from '../../core/simshell.js';

// ③ 상수와 상태. 대문자는 바뀌지 않는 값, 소문자는 시간에 따라 바뀌는 값
const T_END = 6, F_MAX = 20, ARROW = 100, STROBE = 0.5;
const $ = id => document.getElementById(id);
const F = () => Number($('F').value), m = () => Number($('m').value);   // slider 값 읽기
let t = 0, x = 0, v = 0, hist = [ … ];

// ④ 장면 만들기. 화면 크기가 바뀔 때마다 다시 부른다
stage($('scene'), k => { … 배경, 바닥, 상자, 화살표 … });

// ⑤ 그래프 만들기
stage($('graphs'), k => { G = timeGraphs(k, { … panels: [x, v, a] }); });

// ⑥ 그리기. 지금 상태를 화면에 옮긴다(상자 위치, 화살표 길이, 그래프, 측정값)
function draw() { … }

// ⑦ 처음으로
function reset() { t = 0; x = 0; v = 0; … draw(); }

// ⑧ 시간 진행. 재생 중 프레임마다 step(dt)를 부른다
const ck = clock({ step(dt) { … x += v*dt + a*dt*dt/2; v += a*dt; t += dt; draw(); return t < T_END; }, reset, ended: () => t >= T_END });

// ⑨ 조작에 반응
$('F').addEventListener('input', () => { … draw(); });
$('m').addEventListener('input', () => { ck.stop(); drawCrate(); reset(); });
```

측정형 시뮬레이션(19장, 21–41장 대부분)은 ⑧의 `clock` 대신, 또는 함께 `autoRecord`로 기록을 붙인다.

```js
autoRecord({ every: 0.3, take() {
  const p = now();                                        // 지금 설정과 값
  if (rec.some(c => same(c, p))) return false;            // 같은 설정은 건너뛴다
  rec.push(p); if (rec.length > MAXREC) rec.shift();
  drawGraph(); return true;
} });
```

## 좌표와 크기

- 장면과 그래프는 SVG다. `stage`가 SVG의 좌표 1을 화면 1 px로 맞춘다. 원점은 왼쪽 위, y는 아래로 커진다
- 화면 크기가 바뀌면 `stage`가 build 함수를 처음부터 다시 부른다. 그래서 위치와 크기는 늘 `w`, `h`(장면의 폭과 높이)에 비례해 정한다
- 물리 값을 화면 길이로 바꾸는 비율(축척)은 시뮬레이션마다 정한다. 장면 안에 눈금 막대가 있으면 그 축척을 보인다

## 공용 틀 함수 목록

### core/simshell.js

| 함수 | 하는 일 | 주요 인자 |
|---|---|---|
| `stage(svg, build)` | SVG를 화면 크기에 맞추고 크기가 바뀔 때마다 `build`를 다시 부른다 | `build({ el, arrow, label, set, toSvg, w, h })` |
| `clock({ step, reset, ended })` | ▶/❚❚, ↺, 배속, 스페이스 키를 다룬다. 재생 중 `step(dt)`를 프레임마다 부른다 | `step(dt)`가 `false`를 돌려주면 멈춘다. `ended()`가 참일 때 ▶를 누르면 `reset` 뒤 다시 시작 |
| `bigArrow(k, color, { bw, hl, hw })` | 굵은 화살표(흰 테두리 다각형) | `set(x1, y1, x2, y2)`로 옮긴다. 1 px보다 짧으면 숨긴다 |
| `timeGraphs(k, { x, y, w, h, tEnd, panels })` | 같은 시간축 그래프 여러 칸 | `panels = [{ key, name, color }]`. `range(key, lo, hi)`, `draw(series, t)` |
| `span(lo, hi, min)` | 값 구간을 0을 포함하는 1·2·5 끝값으로 넓힌다 | 축 범위 정하기 |
| `nice(m, min)` | 1, 2, 5 × 10ⁿ 가운데 m 이상인 가장 작은 값 | |
| `stepOf(lo, hi)` | 눈금 간격(4칸 이하, 1·2·2.5·5) | |
| `minus(v)` | 음수 부호를 −(U+2212)로 | |
| `qty(q, u)` | 축 이름 "기호 (단위)". 기호만 기울인다 | `qty('v', 'm/s')` |
| `condLine(html)` | 지금 조건이 머리 빨간 식과 다를 때 측정값 카드 맨 아래 `#cond`에 그 조건의 식을 회색 한 줄로 적는다. 빈 글이면 숨긴다 | 4장 포물선, 17장 맥놀이, 25장 축전기 연결 등에서 쓴다 |

### core/simkit.js

| 이름 | 하는 일 |
|---|---|
| `COLOR` | 색 이름표. `a` #0072B2, `b` #D55E00, `c` #840025, `ink` #1a1a1a, `vel` #0072B2, `acc` #CC79A7, `water` #009E73 등 |
| `tex(s)` | KaTeX로 그린 html 글. 측정값 카드와 값 표시에 쓴다 |
| `fmt(x, d)` | 소수점 아래 d자리, 음수는 −. 반올림해 0이면 부호 없이 0 |
| `svgKit(svg)` | `el(name, attrs, parent)` SVG 요소 만들기, `arrow(key)` 얇은 화살표, `label(key, txt)` 기호 글자, `set(e, attrs)` 속성 바꾸기, `toSvg(ev)` 마우스 위치를 SVG 좌표로 |

### core/autorec.js

`autoRecord({ take, ready, every, clock, btn, why })`

| 인자 | 기본값 | 뜻 |
|---|---|---|
| `take()` | 없음(꼭 준다) | 점 하나를 찍는다. 찍었으면 `true` |
| `ready()` | 빈 글 | 아직 잴 수 없으면 그 까닭을 글로 돌려준다. 그동안은 찍지 않고 `#why`에 보인다 |
| `every` | 1 | 찍는 간격(초) |
| `clock` | 없음 | 주면 기록을 켤 때 멈춰 있던 재생도 시작한다(시간이 흘러야 값이 생기는 시뮬레이션) |
| `btn` | `#rec` | 기록 단추 |
| `why` | `#why` | 까닭을 보일 칸 |

↺(`#reset`)를 누르면 기록도 꺼진다.

### core/chapter.js

모든 쪽(이론, 시뮬레이션)이 불러온다.

| 하는 일 | 자세히 |
|---|---|
| 수식 그리기 | `data-tex`가 있는 요소를 KaTeX로 그린다. `class="eq-tex"`는 가운데 큰 식 |
| 빨간 식 폭 맞추기 | 칸보다 넓으면 글자를 줄여 한 줄에 맞춘다 |
| 이론 쪽 한 화면 맞추기 | `.page.two`의 배율을 0.85–1.6배 사이에서 창 높이에 맞춘다. 폭 860 px 이하에서는 하지 않는다 |
| 방향키 넘김 | <kbd>→</kbd>는 `.next a`, <kbd>←</kbd>는 `a.back` |

::: warn
`chapter.js`는 수식 하나가 틀리면 오류를 내고 멈춘다(`throwOnError: true`). 그래서 그 쪽의 수식이 모두 빈칸이 된다. 틀린 수식을 숨기지 않고 바로 드러내려는 설정이다.
:::

### core/chapter.css의 주요 이름

| 이름 (class) | 쓰이는 곳 |
|---|---|
| `.page.two` | 이론 쪽 틀(왼쪽 글, 오른쪽 그림) |
| `.page.screen` | 시뮬레이션 쪽 틀(머리, 장면과 막대, 그래프) |
| `.cols` | 이론 쪽 두 칸 |
| `.k` | 빨간 굵은 용어 |
| `.eq`, `.eq-tex`, `.eq-no` | 빨간 식 줄, 식, 식 번호 |
| `.pts` | 이론 쪽 점 목록 |
| `.fig` | 그림 칸 |
| `.next`, `.back` | 다음 링크, 돌아가기 링크 |
| `.sim-head` | 시뮬레이션 머리 |
| `.stagewrap`, `.scene` | 장면 자리 |
| `.readout`, `.read` | 측정값 카드, 값 칸 |
| `.bar` | 조작 막대 |
| `.graphs` | 그래프 자리 |

## 계산 모듈과 시험

### 계산 모듈

`chapters/ch05/newton.js`의 일부다. 교재 식 번호를 줄 끝 설명에 적는다.

```js
export const G = 9.8;   // m/s², 교재 2.5
export const accel = (Fnet, m) => Fnet / m;                       // (5.1.1) a = F_net / m
export const gravity = (m, g = G) => m * g;                        // (5.2.1) F_g = mg
export const normalForce = (m, ay, g = G) => m * (g + ay);         // (5.2.6) F_N = m(g + a_y)
```

- 화면(document, SVG)을 건드리지 않는다
- 단위는 SI로 받고 돌려준다. 화면의 cm, μC 같은 단위는 시뮬레이션 js가 바꿔 넘긴다
- 상수는 교재 값을 쓰고 어디서 왔는지 적는다

### 계산 시험

`chapters/ch05/newton.test.js`의 일부다.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { accel, pulley, G } from './newton.js';

const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} vs ${y}`);

test('second law and unit (5.1.1, 5.1.3)', () => {
  near(accel(10, 2), 5);
  near(accel(1, 1), 1);   // 1 N on 1 kg gives 1 m/s^2
});

test('block on table, block hanging (5.3.4, 5.3.6, 5.3.7, 5.3.9)', () => {
  const p = pulley(3.3, 2.1);                    // 교재 예제 5.3.1의 질량
  assert.ok(Math.abs(p.a - 3.8) < 0.05 && Math.abs(p.T - 13) < 0.5);   // 교재 답 3.8 m/s², 13 N
});
```

### 시험 돌리기

[Node.js](install.html#node.js)가 있어야 한다. 사이트 폴더 터미널에서 입력한다.

```text
npm test
```

```output
✔ second law and unit (5.1.1, 5.1.3) (0.6ms)
✔ gravity and normal force in an elevator (5.2.1, 5.2.6, 5.2.7) (0.2ms)
…
ℹ tests 660
ℹ suites 0
ℹ pass 660
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 9984.6
```

::: ok
`fail 0`이면 모든 계산이 맞다. 2026년 12월 기준 시험은 660개다. 시뮬레이션을 더하면 늘어난다.
:::

한 파일만 돌릴 때는 파일 이름을 준다.

```text
node --test chapters/ch05/newton.test.js
```

::: warn
`node --test chapters/ch05/`처럼 폴더를 주면 Node 22에서는 실패한다. 파일 이름이나 `chapters/ch05/*.test.js`처럼 적는다.
:::

실패하면 `✖` 줄과 함께 `5 vs 4.9`처럼 기대한 값과 나온 값이 나온다. 계산 모듈을 고쳤다면 교재 식을 다시 본다. 시험을 고쳤다면 교재 예제 답을 다시 본다. 시험을 통과시키려고 기대값을 계산 결과에 맞춰 바꾸지 않는다.

## 시뮬레이션마다 다른 도우미 파일

| 파일 | 하는 일 |
|---|---|
| `chapters/ch04/view.js`, `ch11/view.js`, `ch21/view.js`, `ch22/view.js`, `ch28/view.js` | 그 장 시뮬레이션들이 같이 쓰는 그리기 도우미(수치 표기 `num`, 구슬, 손잡이, 눈금 막대 등) |
| `chapters/ch05/scenery.js` 같은 이름 | 장면 배경 그리기 |
| `chapters/ch01/icons.js`, `sizes.js` | 1장 크기 비교 그림과 자료 |

도우미 파일을 고치면 그 장의 모든 시뮬레이션이 같이 바뀐다. 고친 뒤 그 장 시뮬레이션을 모두 열어 본다.
