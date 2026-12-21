---
title: 새 쪽과 새 시뮬레이션 더하기
lead: 새 주제 하나를 더하면 파일 세 개(이론 쪽, 시뮬레이션 쪽, 시뮬레이션 js)가 생기고 다섯 곳을 잇는다. 이 쪽은 2장에 "등속 운동"을 더하는 연습을 처음부터 끝까지 따라 한다. 본보기 파일은 실제로 만들어 화면 점검까지 통과했다.
---

## 시작하기 전에 정할 것

파일을 만들기 전에 아래 표를 먼저 채운다. 표가 비어 있으면 중간에 막힌다.

| 정할 것 | 등속 운동 연습의 답 | 규칙 |
|---|---|---|
| 어느 장, 몇 번째 쪽 | 2장, `index.html` 다음 | 장 폴더 `chapters/ch02/` |
| 파일 이름 | `uniform.html`, `uniform-sim.html`, `uniform.js` | 영어 소문자와 `-`만. 시뮬레이션 쪽은 `-sim.html`로 끝난다 |
| 쪽 제목 | 등속 운동 (constant velocity) | 한국어는 국내 교과서 용어, 영어는 교재 표기 |
| 빨간 식 | <span data-tex="x = x_0 + vt"></span> | 교재 식을 기호, 첨자, 꼴까지 그대로. 쪽마다 하나 |
| 식 번호 | 교재 번호 | 연습에서는 `(식 번호)`라고 적어 둔다 |
| 그림 | 오른쪽 그림 한 장 | 교재 그림은 쓰지 않는다 |
| 장면 | 바닥 위를 구르는 공 | 실제 물건처럼 |
| 조작 | 속도 slider | 물리적으로 의미 있는 전 범위 |
| 측정값 | 위치 <span data-tex="x"></span> | 2–3개. 빨간 식과 묶인 값은 진한 빨강 |

::: info
본보기의 식 <span data-tex="x = x_0 + vt"></span>와 영어 이름은 연습용이다. 실제 쪽은 교재에서 식과 번호, 영어 용어를 찾아 그대로 옮긴다. 지켜야 할 규칙 전체는 [지켜야 할 규칙](rules.html)에 있다.
:::

## 전체 순서

::: steps
1. 이론 쪽 `uniform.html`을 같은 장의 이론 쪽을 복사해 만든다
2. 시뮬레이션 쪽 `uniform-sim.html`과 `uniform.js`를 만든다(비슷한 시뮬레이션을 복사하거나 아래 본보기를 쓴다)
3. `chapters/chapters.json`에 두 파일 이름을 넣는다
4. "다음 →" 링크 세 곳을 잇는다
5. 목차 카드 그림을 찍고 목차를 다시 만든다
6. 점검한다
:::

고치는 파일을 모으면 이렇다.

```tree
chapters/
  chapters.json          ← 3. 이름 두 개 넣기
  ch02/
    accel-sim.html       ← 4. 다음 링크를 uniform.html로
    uniform.html         ← 1. 새로 (이론 쪽)
    uniform-sim.html     ← 2. 새로 (시뮬레이션 쪽)
    uniform.js           ← 2. 새로 (시뮬레이션 프로그램)
assets/cards/
  ch02-uniform.webp      ← 5. 새로 (목차 카드 그림, 자동)
index.html               ← 5. 다시 만들기 (자동)
```

## 1. 이론 쪽 만들기

같은 장의 이론 쪽 하나를 복사해 이름을 바꾸고 안을 고친다.

::: steps
1. VS Code 왼쪽 탐색기에서 `chapters/ch02/index.html`을 오른쪽 클릭하고 **복사(Copy)**를 누른다
2. `ch02` 폴더를 오른쪽 클릭하고 **붙여넣기(Paste)**를 누른다. `index copy.html`이 생긴다
3. `index copy.html`을 오른쪽 클릭하고 **이름 바꾸기(Rename)**(<kbd>F2</kbd>)로 `uniform.html`이라 적는다
4. 파일을 열어 아래 본보기처럼 바꾼다. 바꿀 곳은 `<!-- ① -->`처럼 번호를 단 여덟 군데다
:::

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="card-title" content="등속 운동">                    <!-- ① 목차 카드 이름 -->
<title>등속 운동 · 서강대 일반물리</title>                       <!-- ② 브라우저 탭 이름 -->
<link rel="stylesheet" href="../../vendor/katex/katex.min.css">
<link rel="stylesheet" href="../../core/chapter.css">
</head>
<body>
<div class="page two">
<a class="back" href="../../index.html">← 목차</a>
<h1>등속 운동 (constant velocity)</h1>                          <!-- ③ 쪽 제목 -->
<div class="cols">
<div>
<p>속도 <span data-tex="v"></span>가 일정하면 위치는 시간에 비례해 늘거나 준다.</p>   <!-- ④ 정의 문장 -->
<div class="eq"><div class="eq-tex" data-tex="\textcolor{#840025}{x = x_0 + vt}"></div><span class="eq-no">(식 번호)</span></div>   <!-- ⑤ 빨간 식과 번호 -->
<ul class="pts">                                                  <!-- ⑥ 점 목록 2–3개 -->
<li><span data-tex="x"></span>–<span data-tex="t"></span> 그래프는 기울기가 <span data-tex="v"></span>인 직선이다.</li>
<li><span data-tex="v"></span>가 음수이면 <span data-tex="x"></span>가 줄어드는 쪽으로 움직인다.</li>
</ul>
</div>
<div class="fig"><img src="fig/f1_accel.svg" alt="임시 그림"></div>   <!-- ⑦ 그림 -->
</div>
<p class="next"><a href="uniform-sim.html">다음 → 등속 운동 시뮬레이션</a></p>   <!-- ⑧ 짝 시뮬레이션 -->
</div>
<script type="module" src="../../core/chapter.js"></script>
</body>
</html>
```

| 번호 | 바꿀 것 | 자세히 |
|---|---|---|
| ①②③ | 이름 세 군데 | [이론 쪽 고치기 예제 6](theory.html#예제-6.-쪽-제목과-목차-카드-이름-바꾸기) |
| ④⑥ | 문장과 점 목록 | [예제 1](theory.html#예제-1.-문장-고치기), [예제 5](theory.html#예제-5.-점-목록-더하고-빼기) |
| ⑤ | 빨간 식 | [예제 4](theory.html#예제-4.-빨간-식-바꾸기), 수식 쓰는 법은 [수식 쓰기](math.html) |
| ⑦ | 그림 | 그림이 아직 없으면 같은 장 그림(`fig/f1_accel.svg`)을 잠깐 넣어 두고 [새 그림 더하기](figures.html#새-그림-더하기)로 만든 뒤 바꾼다. `alt`에는 그림 설명을 적는다 |
| ⑧ | 다음 링크 | 짝 시뮬레이션 파일 이름과 "<쪽 제목> 시뮬레이션" |

::: warn
`<!-- ① … -->` 같은 표시는 이 설명용이다. 파일에는 넣지 않아도 된다. 넣어도 화면에는 나오지 않는다.
:::

## 2. 시뮬레이션 쪽 만들기

방법이 두 가지다. 비슷한 시뮬레이션이 이미 있으면 **방법 1**, 처음부터 간단히 만들려면 **방법 2**를 쓴다.

### 방법 1. 비슷한 시뮬레이션 복사

만들 시뮬레이션과 모양이 가장 가까운 것을 골라 html과 js를 함께 복사한다.

| 이런 시뮬레이션이면 | 이것을 복사 | 들어 있는 것 |
|---|---|---|
| 물체가 움직이고 아래에 그래프 | `ch05/law-sim.html`, `law.js` | ▶, slider 둘, 체크, x–t·v–t·a–t 그래프 |
| 물체가 움직이다 끝에서 멈춤 | `ch02/accel-sim.html`, `accel.js` | ▶, slider, 0.5 s마다 위치 |
| 멈추지 않고 되풀이(진동, 파동) | `ch15/shm-sim.html`, `shm.js` | ▶, slider, 그래프 |
| 끌어서 놓고 재기(▶ 없음) | `ch21/coulomb-sim.html`, `coulomb.js` | 끌기, 기록 단추, 기록 그래프 |
| 화살표를 끌어 계산(▶ 없음) | `ch03/dot-sim.html`, `dot.js` | 끌기, 측정값 |

::: steps
1. html과 js를 같은 장 폴더에 복사해 새 이름으로 바꾼다(`uniform-sim.html`, `uniform.js`)
2. html 맨 아래 `<script type="module" src="law.js">`의 이름을 `uniform.js`로 바꾼다
3. html의 이름 세 군데, 빨간 식, 다음 링크, 조작 부품을 고친다([시뮬레이션 쪽 고치기](sim.html))
4. js 안의 그리기와 계산을 새 주제에 맞게 고친다([시뮬레이션 프로그램 읽기](sim-code.html)). 이 단계는 프로그램을 고치는 일이라 [AI 도구](ai.html)에 맡기는 편이 빠르다
5. 다른 장에서 복사했으면 js 맨 위 `import` 줄 가운데 `./`로 시작하는 줄(그 장만의 도우미 파일)을 확인한다. 그 파일도 함께 복사하거나 그 줄을 지운다
:::

### 방법 2. 본보기에서 시작

가장 작은 시뮬레이션 본보기다. ▶를 누르면 공이 일정한 속도로 움직이고 slider로 속도를 바꾼다. 아래 두 파일을 그대로 만들면 바로 돌아간다.

**`chapters/ch02/uniform-sim.html`**

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>등속 운동 시뮬레이션 · 서강대 일반물리</title>
<link rel="stylesheet" href="../../vendor/katex/katex.min.css">
<link rel="stylesheet" href="../../core/chapter.css">
</head>
<body>
<div class="page screen">
<div class="sim-head">
<a class="back" href="uniform.html">← 등속 운동</a>
<h1>등속 운동 시뮬레이션</h1>
<div class="eq"><div class="eq-tex" data-tex="\textcolor{#840025}{x = x_0 + vt}"></div><span class="eq-no"><span data-tex="x_0 = -5\ \mathrm{m}"></span></span></div>
<p class="next"><a href="free-fall.html">다음 → 자유 낙하</a></p>
</div>
<div class="stagewrap"><svg id="scene" class="scene" role="img" aria-label="바닥 위를 일정한 속도로 움직이는 공과 속도 화살표, x 눈금"></svg>
<div class="readout"><div class="read" id="xval"></div></div></div>
<div class="bar">
<button id="play" aria-label="재생">▶</button><button id="reset" aria-label="처음으로">↺</button>
<label for="speed">배속 <select id="speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label>
<span class="read" id="tval"></span>
<label for="v">속도 <span data-tex="v"></span> <input type="range" id="v" min="-5" max="5" step="0.5" value="2"> <span class="read" id="vval"></span></label>
</div>
</div>
<script type="module" src="../../core/chapter.js"></script>
<script type="module" src="uniform.js"></script>
</body>
</html>
```

| 부분 | 뜻 |
|---|---|
| `class="back"` | 짝 이론 쪽으로 돌아가는 링크 |
| `class="eq"` | 짝 이론 쪽과 같은 빨간 식. 옆 `eq-no` 자리에는 식 번호 대신 상수(<span data-tex="x_0 = -5\ \mathrm{m}"></span>)를 적는다 |
| `class="next"` | 같은 장의 다음 이론 쪽. 장의 마지막이면 이 줄을 지운다 |
| `id="scene"` | 장면. js가 그린다 |
| `id="xval"` | 측정값 카드 한 장. 카드를 더하려면 `<div class="read" id="…"></div>`를 하나 더 둔다 |
| `id="play"`, `id="reset"`, `id="speed"`, `id="tval"` | 재생, 처음으로, 배속, 시간 표시. 공용 틀이 이 이름으로 찾는다 |
| `id="v"`, `id="vval"` | 속도 slider와 그 값 표시 |

**`chapters/ch02/uniform.js`**

```js
// 2장 "등속 운동" 시뮬레이션(본보기). 바닥 위 공이 일정한 속도 v로 10 s 동안 움직인다. x는 −10–10 m.
// slider로 v를 바꾸면 재생 중에도 바로 바뀐다. 공이 끝(±10 m)에 닿으면 멈춘다.
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, bigArrow, qty } from '../../core/simshell.js';
const T_END = 10, X_MAX = 10, X0 = -5;
const $ = id => document.getElementById(id);
const v = () => Number($('v').value);
let t = 0, x = X0;
let S = null;
stage($('scene'), k => {
  const { el, w, h } = k;
  const GY = h * 0.7, L = 60, R = w - 80;
  el('rect', { x: 0, y: GY, width: w, height: h - GY, fill: '#ece4d6' });
  el('line', { x1: 0, y1: GY, x2: w, y2: GY, stroke: '#7d6a4f', 'stroke-width': 2 });
  for (let u = -X_MAX; u <= X_MAX; u += 5) {
    const X = L + (R - L) * (u + X_MAX) / (2 * X_MAX);
    el('line', { x1: X, y1: GY, x2: X, y2: GY + 8, stroke: '#7d6a4f' });
    el('text', { x: X, y: GY + 26, 'text-anchor': 'middle', 'font-size': 14 }).textContent = String(u).replace('-', '−');
  }
  el('text', { x: R + 24, y: GY + 26, 'font-size': 15 }).innerHTML = qty('x', 'm');
  S = { L, R, GY, arrow: bigArrow(k, COLOR.vel), ball: el('circle', { r: 18, fill: '#d0d0d0', stroke: COLOR.ink, 'stroke-width': 1.5 }) };
  draw();
});
function sx(u) { return S.L + (S.R - S.L) * (u + X_MAX) / (2 * X_MAX); }
function draw() {
  if (!S) return;
  const X = sx(x), Y = S.GY - 18;
  S.ball.setAttribute('cx', X); S.ball.setAttribute('cy', Y);
  S.arrow.set(X, Y - 44, X + 30 * v(), Y - 44);
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('vval').innerHTML = tex(`${fmt(v())}\\ \\mathrm{m/s}`);
  $('xval').innerHTML = tex(`\\textcolor{#840025}{x = ${fmt(x, 2)}\\ \\mathrm{m}}`);
}
function reset() { t = 0; x = X0; draw(); }
function atEnd() { return t >= T_END || Math.abs(x) >= X_MAX; }
clock({ step(dt) { dt = Math.min(dt, T_END - t); x = Math.max(-X_MAX, Math.min(X_MAX, x + v() * dt)); t += dt; draw(); return !atEnd(); }, reset, ended: atEnd });
$('v').addEventListener('input', draw);
```

줄마다 하는 일이다.

| 줄 | 하는 일 |
|---|---|
| `import …` | 공용 틀에서 쓸 함수를 가져온다. 함수 목록은 [공용 틀 함수 목록](sim-code.html#공용-틀-함수-목록) |
| `const T_END = 10, X_MAX = 10, X0 = -5` | 끝 시각 10 s, 바닥 끝 ±10 m, 처음 위치 −5 m. 화면 위 `eq-no`의 상수와 맞춘다 |
| `const v = () => …` | slider `id="v"`의 지금 값을 읽는다 |
| `let t = 0, x = X0` | 지금 시각과 위치 |
| `stage($('scene'), k => { … })` | 장면을 처음 한 번 그린다(바닥, 눈금, 축 이름, 화살표, 공). 창 크기가 바뀌면 다시 부른다 |
| `function sx(u)` | 위치 u (m)를 화면 가로 좌표로 바꾼다 |
| `function draw()` | 공과 화살표를 지금 위치에 놓고 측정값 글을 채운다 |
| `function reset()` | ↺를 누르면 처음 상태로 |
| `clock({ step, reset, ended })` | ▶를 누르면 화면이 바뀔 때마다 `step(dt)`를 부른다. `dt`는 앞 화면 뒤 흐른 시간(초, 많아야 0.1)에 배속을 곱한 값이다. `step`이 `false`를 내면 멈추고 `ended()`가 참일 때 ▶를 누르면 처음부터 다시 한다 |
| `addEventListener('input', draw)` | slider를 움직이면 멈춰 있어도 화살표와 값을 바로 다시 그린다 |

::: ok
미리보기에서 `chapters/ch02/uniform-sim.html`을 열어 ▶를 누르면 공이 오른쪽으로 가고 측정값이 <span data-tex="x = -5.00\ \mathrm{m}"></span>에서 1초에 2 m씩 는다. 5초 뒤에는 <span data-tex="x = 5.00\ \mathrm{m}"></span>다. slider를 음수로 두면 왼쪽으로 가다 −10 m에서 멈춘다.
:::

![본보기 시뮬레이션의 처음 화면](img/new-sim.webp)

::: warn
js 파일은 미리보기로 열어야 돈다. 탐색기에서 html을 두 번 눌러 열면 장면이 비어 있다([미리보기](preview.html)).
:::

## 3. chapters.json에 넣기

`chapters/chapters.json`의 2장 블록에서 `pages`와 `sims`에 이름을 하나씩 넣는다. 이론 쪽 순서대로 넣는다.

고치기 전

```json
  "2": {
    "ko": "직선 운동",
    "pages": ["index.html", "free-fall.html"],
    "sims": ["accel-sim.html", "free-fall-sim.html"]
  },
```

고친 뒤

```json
  "2": {
    "ko": "직선 운동",
    "pages": ["index.html", "uniform.html", "free-fall.html"],
    "sims": ["accel-sim.html", "uniform-sim.html", "free-fall-sim.html"]
  },
```

이 단계를 빼먹고 목차를 만들면 이렇게 멈춘다.

```output
AssertionError: …/chapters/ch02: pages in chapters.json differ from the folder
```

## 4. 다음 링크 잇기

쪽은 "이론 → 그 시뮬레이션 → 다음 이론 → …" 차례로 이어진다. 새 쪽이 사이에 끼면 세 곳을 잇는다.

| 파일 | `<p class="next">` 의 링크 |
|---|---|
| 앞 시뮬레이션 `accel-sim.html` | `free-fall.html` → `uniform.html`, 글은 "다음 → 등속 운동" |
| 새 이론 쪽 `uniform.html` | `uniform-sim.html`, "다음 → 등속 운동 시뮬레이션" |
| 새 시뮬레이션 `uniform-sim.html` | `free-fall.html`, "다음 → 자유 낙하" |

앞 시뮬레이션에서 고칠 줄이다.

```html
<p class="next"><a href="uniform.html">다음 → 등속 운동</a></p>
```

::: info
장의 맨 끝에 더할 때는 앞 시뮬레이션에 원래 다음 링크가 없다. 그 시뮬레이션의 `sim-head` 안 빨간 식 줄 뒤에 위 모양의 줄을 새로 넣고 새 시뮬레이션에서는 `next` 줄을 지운다.
:::

## 5. 카드 그림과 목차

[카드 그림 다시 찍기](toc.html#카드-그림-다시-찍기)를 따라 새 쪽만 찍는다.

```text
node tools/cards/shoot.mjs ch02-uniform
```

```output
1 shots
```

자른 뒤 목차를 다시 만든다.

:::: tabs
::: {.tab os=Windows}
```text
py tools/cards/crop.py
py tools/build_index.py
```
:::
::: {.tab os=Mac}
```text
python3 tools/cards/crop.py
python3 tools/build_index.py
```
:::
::::

```output
index.html written: 1장 1쪽, 2장 3쪽, 3장 3쪽, …
```

2장이 2쪽에서 3쪽이 되면 성공이다. 카드 그림 없이 목차를 만들면 이렇게 멈춘다.

```output
AssertionError: assets/cards/ch02-uniform.webp: no card picture (tools/cards/shoot.mjs, crop.py)
```

## 6. 계산 모듈과 시험 (필요할 때)

계산이 몇 줄을 넘으면 계산만 따로 파일(`kinematics.js` 같은 계산 모듈)로 떼고 손계산 값과 맞추는 시험을 붙인다. 본보기처럼 한 줄 계산이면 필요 없다. 만드는 법은 [계산 모듈과 시험](sim-code.html#계산-모듈과-시험)에 있다.

## 확인 목록

- [ ] 미리보기 목차에 2장 카드가 세 장이고 새 카드 그림과 이름이 맞다
- [ ] 목차 카드 → 이론 쪽 → "다음 →" → 시뮬레이션 → "다음 →" → 자유 낙하 차례로 이어진다. 방향키 → 로도 넘어간다
- [ ] 목차 카드의 **이론**, **시뮬레이션** 단추가 새 두 쪽으로 간다. 시뮬레이션 단추는 이론 쪽 "다음 →" 링크에서 만들어진다
- [ ] 목차 검색 칸에 "등속"을 넣으면 새 카드가 나온다
- [ ] 이론 쪽과 시뮬레이션 쪽의 빨간 식이 같다
- [ ] 시뮬레이션의 ▶, ↺, 배속, slider 양 끝이 모두 듣고 값이 NaN이 되지 않는다
- [ ] 화면 값을 교재 식으로 손계산한 값과 맞췄다([물리 값 맞춰 보기](check.html#물리-값-맞춰-보기))
- [ ] [화면 점검과 조작 점검](check.html)이 0건이다
- [ ] 새 쪽 화면 글이 [글 검사](check.html#글-검사)를 통과한다

본보기 두 쪽을 실제로 점검한 결과다.

```output
✓ ch02_uniform
✓ ch02_uniform-sim
pages 2 issues 0
ch02_uniform-sim         ✓
```

::: info
연습으로 따라 했다면 GitHub Desktop의 **Changes**에서 바뀐 파일을 모두 골라 오른쪽 클릭 **Discard changes**로 되돌린다([되돌리기](publish.html#되돌리기)).
:::
