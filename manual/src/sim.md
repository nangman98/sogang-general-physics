---
title: 시뮬레이션 쪽 고치기
lead: 시뮬레이션은 html 파일(화면 틀과 조작 막대)과 js 파일(장면과 계산, 측정값) 두 개로 되어 있다. 손으로 고쳐도 되는 곳은 slider 범위와 처음 값, 글자, 체크와 선택의 처음 상태, 기록 간격, 측정값 자릿수다.
---

## 시뮬레이션 html 파일 전체 모양

`chapters/ch05/law-sim.html` 전체다.

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>뉴턴의 제1·2법칙 시뮬레이션 · 서강대 일반물리</title>
<link rel="stylesheet" href="../../vendor/katex/katex.min.css">
<link rel="stylesheet" href="../../core/chapter.css">
</head>
<body>
<div class="page screen">
<div class="sim-head">
<a class="back" href="index.html">← 뉴턴의 제1·2법칙</a>
<h1>뉴턴의 제1·2법칙 시뮬레이션</h1>
<div class="eq"><div class="eq-tex" data-tex="\textcolor{#840025}{\vec F_{\text{net}} = m\vec a}"></div></div>
<p class="next"><a href="third.html">다음 → 뉴턴의 제3법칙</a></p>
</div>
<div class="stagewrap"><svg id="scene" class="scene" role="img" aria-label="마찰 없는 바닥 위 나무 상자와 …" style="touch-action:none"></svg>
<div class="readout"><div class="read" id="aval"></div><div class="read" id="vval"></div></div></div>
<div class="bar">
<button id="play" aria-label="재생">▶</button><button id="reset" aria-label="처음으로">↺</button>
<label for="speed">배속 <select id="speed"><option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label>
<span class="read" id="tval"></span>
<label for="F">힘 <span data-tex="F"></span> <input type="range" id="F" min="-20" max="20" step="1" value="10"> <span class="read" id="Fval"></span></label>
<label for="m">질량 <span data-tex="m"></span> <input type="range" id="m" min="1" max="10" step="0.5" value="2"> <span class="read" id="mval"></span></label>
<label for="strobe"><input type="checkbox" id="strobe" checked> 0.5 s마다 위치</label>
</div>
<svg id="graphs" class="graphs" role="img" aria-label="같은 시간축의 x-t, v-t, a-t 그래프"></svg>
</div>
<script type="module" src="../../core/chapter.js"></script>
<script type="module" src="law.js"></script>
</body>
</html>
```

| 부분 | 뜻 | 고쳐도 되나 |
|---|---|---|
| `<title>`, `<a class="back">`, `<h1>` | 이름 세 군데 | 예 ([이론 쪽 고치기 예제 6](theory.html#예제-6.-쪽-제목과-목차-카드-이름-바꾸기)) |
| `<div class="eq">` | 빨간 식. 짝 이론 쪽과 같아야 한다 | 예 (두 파일 함께) |
| `<p class="next">` | 같은 장 다음 이론 쪽 링크 | 예 (글과 `href`) |
| `<svg id="scene">` | 장면. 안은 비어 있고 js가 그린다 | `aria-label` 글만 |
| `<div class="readout">` | 측정값 카드. js가 `id`로 찾아 글을 채운다 | 아니오 |
| `<div class="bar">` | 조작 막대 | 아래 예제대로 |
| `<svg id="graphs">` | 그래프. js가 그린다 | `aria-label` 글만 |
| `<script … src="law.js">` | 이 시뮬레이션의 프로그램 | 아니오 |

`aria-label`은 화면 읽기 프로그램(시각 장애 학생용)이 읽는 설명이다. 장면을 바꾸면 이 글도 맞게 고친다.

## 조작 막대의 부품

| 부품 | html | 누가 다루나 |
|---|---|---|
| 재생 ▶ | `<button id="play">` | 공용 틀 `core/simshell.js`의 `clock` |
| 처음으로 ↺ | `<button id="reset">` | 공용 틀과 js의 reset |
| 기록 | `<button id="rec">기록</button>` | 공용 틀 `core/autorec.js`의 `autoRecord` |
| 배속 | `<select id="speed">` | 공용 틀 `clock` |
| slider | `<input type="range" id="…" min max step value>` | js가 `id`로 값을 읽는다 |
| 체크 칸 | `<input type="checkbox" id="…">` | js가 `id`로 읽는다 |
| 선택 칸 | `<select id="…"><option value="…">` | js가 `value`로 읽는다 |
| 값 표시 | `<span class="read" id="…val">` | js가 채운다 |

![조작 막대 (5장). ① 힘 slider, ② 질량 slider, ③ 체크 칸, ④ 배속](img/slider.webp)

::: danger
`id="…"`와 `for="…"`의 값, `<option value="…">`의 값은 바꾸지 않는다. js가 이 이름과 값으로 부품을 찾는다. 바꾸면 시뮬레이션이 멈추거나 그 조작이 듣지 않는다.
:::

## 예제 1. slider의 범위와 처음 값 바꾸기

**할 일** 5장 시뮬레이션에서 힘 F의 처음 값을 10 N에서 5 N으로, 범위를 −20–20 N에서 −30–30 N으로 바꾼다.

::: steps
1. <kbd>Ctrl</kbd>+<kbd>P</kbd>로 `ch05/law-sim.html`을 연다
2. <kbd>Ctrl</kbd>+<kbd>F</kbd>로 `id="F"`를 찾는다

    ```html
    <input type="range" id="F" min="-20" max="20" step="1" value="10">
    ```

3. 숫자만 바꾼다

    ```html
    <input type="range" id="F" min="-30" max="30" step="1" value="5">
    ```

4. **짝 js 파일에 `START`가 있는지 본다.** html 맨 아래 `<script … src="law.js">`의 파일을 열고 <kbd>Ctrl</kbd>+<kbd>F</kbd>로 `START`를 찾는다. 없으면 html만 고치면 된다. 있으면 5번으로 간다
5. `START`가 있으면 같은 값으로 맞춘다. 예를 들어 `ch21/coulomb.js`에는 이런 줄이 있다

    ```js
    const START = { q1: 2, q2: 3, r: 20 }, R_MIN = 5, R_MAX = 50, MAXREC = 120;
    ```

    `q1: 2`가 "id가 q1인 slider의 처음 값은 2"라는 뜻이다. ↺를 누르면 이 값으로 돌아간다. 숫자만 바꾼다. 같은 줄의 `R_MIN`, `R_MAX`처럼 범위를 따로 적은 이름이 있으면 html의 `min`, `max`와 같게 맞춘다

6. 저장하고 새로고침한 뒤 아래 확인을 한다
:::

| 글자 | 뜻 |
|---|---|
| `min` | 가장 왼쪽 값 |
| `max` | 가장 오른쪽 값 |
| `step` | 한 칸 움직일 때 바뀌는 크기. `min`과 `max`가 `step`의 배수여야 끝값에 닿는다 |
| `value` | 처음 열었을 때의 값 |

::: ok
- slider를 양 끝까지 밀어도 측정값 카드에 `NaN`(숫자가 아님)이나 `Infinity`가 나오지 않는다
- 장면의 물체와 화살표가 화면 밖으로 나가지 않는다
- ↺를 누르면 새 처음 값으로 돌아간다
- slider 옆 값 표시가 끝값과 같다(예 −30.0 N, 30.0 N)
:::

`NaN`이 나오거나 장면이 밖으로 나가면 범위를 되돌리고 [AI 도구로 고치기](ai.html)대로 맡긴다. 장면 축척이 범위에 맞춰 계산돼 있어 js도 고쳐야 하는 경우다.

::: warn
slider는 물리적으로 의미 있는 전체 범위를 쓴다. 이유 없이 좁히지 않는다. 예를 들어 발사각은 0–90°다(예전에 5–85°로 두었다가 고친 일이 있다).
:::

## 예제 2. 글자 바꾸기

**조작 막대의 이름** `-sim.html`에 있다.

```html
<label for="strobe"><input type="checkbox" id="strobe" checked> 0.5 s마다 위치</label>
```

맨 끝 `0.5 s마다 위치`만 고친다.

**장면 안 글자, 그래프 축 이름** js 파일이 만든다. <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd>로 그 글자를 찾는다. js의 따옴표(`'…'`, `` `…` ``) 안에 그대로 있으면 그 글자만 바꿔도 된다.

```js
el('text', { x: 14, y: h - 8, 'font-size': sz, fill: '#6b5d47' }).textContent = '마찰 없는 바닥';
```

`'마찰 없는 바닥'`의 따옴표 안만 고친다. 따옴표는 남긴다.

| 화면 글 | js에 적힌 모양 |
|---|---|
| 그래프 이름 *x* (m) | `qty('x', 'm')` (기호, 단위) |
| 측정값 *a* = 5.00 m/s² | `` tex(`a = ${fmt(a, 2)}\\ \\mathrm{m/s^2}`) `` |
| 장면 글자 | `textContent = '…'` |

## 예제 3. 체크 칸과 선택 칸의 처음 상태

| 하고 싶은 것 | 고치는 곳 |
|---|---|
| 체크 칸을 처음에 켜 두기 | `<input type="checkbox" id="…">` 끝에 ` checked`를 붙인다 |
| 처음에 꺼 두기 | ` checked`를 지운다 |
| 선택 칸의 처음 선택 | 고를 `<option>`에 ` selected`를 붙이고 다른 `<option>`의 ` selected`를 지운다 |
| 배속 단계 더하기 | `<option value="4">4×</option>`처럼 한 줄을 더한다. 값은 숫자 |

js에서 ↺를 누를 때 체크 상태를 정해 둔 시뮬레이션이 있다. 그러면 js의 그 줄도 맞춘다. 예 `ch21/coulomb.js`의 `$('ref').checked = false`.

::: warn
교재 식 기준선 체크 칸은 처음에 꺼 둔다(사이트 규칙). 학생이 먼저 재 보고 나중에 식과 비교하게 하려는 뜻이다.
:::

## 예제 4. 기록 간격 바꾸기

기록이 켜져 있을 때 점을 찍는 간격은 js 파일의 `autoRecord({ every: … })`에 초 단위로 있다.

```js
autoRecord({ every: 0.3, take() {
```

`0.3`을 `0.5`로 바꾸면 0.5초마다 찍는다. 대부분 0.3–0.5초다. 같은 값은 두 번 찍지 않으므로 간격을 아주 짧게 해도 점이 겹쳐 쌓이지는 않는다.

`MAXREC`(예 `MAXREC = 120`)는 그래프에 남기는 점의 최대 개수다. 넘으면 오래된 점부터 지운다.

## 측정값 카드의 글자와 자릿수

측정값 카드는 js의 `tex(…)`가 KaTeX로 그린다.

```js
$('aval').innerHTML = tex(`\\textcolor{#840025}{a = ${fmt(a, 2)}\\ \\mathrm{m/s^2}}`);
```

| 조각 | 뜻 |
|---|---|
| `$('aval')` | html의 `id="aval"` 칸 |
| `` tex(`…`) `` | 안의 글을 수식으로 그린다 |
| `\\textcolor{#840025}{…}` | 진한 빨강. 빨간 식과 묶인 값에만 쓴다 |
| `${fmt(a, 2)}` | 변수 a를 소수점 아래 2자리로 적는다. 음수는 −(U+2212)로 |
| `\\ \\mathrm{m/s^2}` | 한 칸 띄우고 바로 선 단위 |

js 글 속에서는 `\`를 두 번(`\\`) 쓴다. [수식 쓰기](math.html)의 `\mathrm`이 js에서는 `\\mathrm`이 된다.

21–41장은 `fmt` 대신 `num(x)`를 쓴다. `num`은 유효숫자 3자리로 적고 10⁴ 이상이나 10⁻² 미만이면 지수 표기로 바꾼다. 장 폴더의 `view.js`(4, 11, 21, 22, 28장)나 js 파일 안에 있다.

| 함수 | 결과 예 | 있는 곳 |
|---|---|---|
| `fmt(5, 2)` | 5.00 | `core/simkit.js` |
| `fmt(-0.004, 2)` | 0.00 | 반올림해 0이면 −를 붙이지 않는다 |
| `num(0.21573)` | 0.216 | 장 폴더 `view.js` 등 |
| `num(8.99e9)` | `8.99\times10^{9}` | 위와 같다(수식으로 그리면 8.99×10⁹) |

### 조건이 빨간 식과 다를 때 (회색 줄)

머리의 빨간 식은 늘 이론 쪽 식 그대로다. 직렬과 병렬, 충전과 방전처럼 조작한 조건이 그 식과 다르면 측정값 카드 맨 아래에 그 조건의 식이 회색으로 한 줄 나온다. html에서는 측정값 카드 안 마지막 칸이다.

```html
<div class="read cond" id="cond" style="display:none"></div>
```

이 칸은 js의 `condLine`이 채우고 숨긴다. 칸을 지우거나 `id`를 바꾸지 않는다.

**규칙** 화면 수치는 유효숫자 3자리, 절댓값이 10⁴ 이상이거나 10⁻² 미만이면 지수 표기, 음수는 −(U+2212), 단위는 숫자와 한 칸 띄운다(도는 붙인다).

## 시뮬레이션 쪽만의 모양 (style)

21–41장 시뮬레이션 html은 `<head>` 안에 그 쪽만의 `<style>`이 있다.

```html
<style>
#q1val, #q2val { display: inline-block; min-width: 76px; }
.bar input[type=range] { width: 120px; }
</style>
```

값 표시 칸의 최소 폭, slider 길이 같은 것이다. 값이 길어져 막대가 흔들리면 `min-width`의 숫자를 키운다. 그 밖의 줄은 [AI 도구로 고치기](ai.html)에 맡긴다.

## 손으로 고치지 않는 것

| 고치고 싶은 것 | 까닭 | 맡길 곳 |
|---|---|---|
| 계산 식, 상수 값 | 계산 모듈과 시험(`.test.js`)을 함께 고쳐야 한다 | [시뮬레이션 코드 구조](sim-code.html), [AI 도구로 고치기](ai.html) |
| 장면의 물체, 화살표 길이와 색 | 축척과 배치가 화면 크기에 맞춰 계산돼 있다 | AI |
| 그래프 축 범위 | 값 범위에 맞춰 자동으로 정한다 | AI |
| 조작 부품 더하기, 빼기 | html과 js를 함께 고쳐야 한다 | AI |
| `core/` 폴더 | 모든 시뮬레이션이 같이 쓴다 | AI |

## 고친 뒤 확인 목록

- [ ] ▶(또는 기록)를 눌러 움직인다
- [ ] slider를 양 끝까지 밀어도 `NaN`이 없고 장면이 화면 안에 있다
- [ ] 체크 칸과 선택 칸을 모두 바꿔 본다
- [ ] ↺를 누르면 처음 상태로 돌아간다
- [ ] 빨간 식이 짝 이론 쪽과 같다
- [ ] 측정값 하나를 교재 식으로 손계산해 맞춰 본다([점검하기](check.html#물리-값-맞춰-보기))
- [ ] 브라우저 창을 좁혀도 조작 막대가 겹치지 않는다
