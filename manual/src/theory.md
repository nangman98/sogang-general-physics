---
title: 이론 쪽 고치기
lead: 이론 쪽 html 파일 한 개를 처음부터 끝까지 줄마다 풀어 본 뒤 문장, 용어, 수식, 빨간 식, 제목을 고치는 법을 예제로 따라 한다. 모든 예제는 5장 첫 쪽(chapters/ch05/index.html)으로 한다.
---

## 이론 쪽 파일 전체 모양

`chapters/ch05/index.html` 전체다. 이론 쪽 114개가 모두 이 틀을 따른다.

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="card-title" content="뉴턴의 제1·2법칙">
<title>뉴턴의 제1·2법칙 · 서강대 일반물리</title>
<link rel="stylesheet" href="../../vendor/katex/katex.min.css">
<link rel="stylesheet" href="../../core/chapter.css">
</head>
<body>
<div class="page two">
<a class="back" href="../../index.html">← 목차</a>
<h1>뉴턴의 제1·2법칙 (Newton's first and second laws)</h1>
<div class="cols">
<div>
<p><b class="k">제1법칙</b> 물체에 작용하는 알짜힘이 0이면 (<span data-tex="\vec F_{\text{net}} = 0"></span>) 물체의 속도는 변하지 않고 가속도는 0이다. …</p>
<p><b class="k">제2법칙</b> 물체에 작용하는 알짜힘은 물체의 질량과 가속도의 곱과 같다.</p>
<div class="eq"><div class="eq-tex" data-tex="\textcolor{#840025}{\vec F_{\text{net}} = m\vec a}"></div><span class="eq-no">(5.1.1)</span></div>
<ul class="pts">
<li><b class="k">알짜힘 (net force)</b> <span data-tex="\vec F_{\text{net}}"></span>은 물체에 작용하는 모든 힘의 벡터 합이다. …</li>
<li><b class="k">자유물체도 (free-body diagram)</b>는 물체를 점으로 두고 … 그린 그림이다.</li>
<li>힘의 단위는 <span data-tex="1\ \mathrm{N} = 1\ \mathrm{kg\cdot m/s^2}"></span>이다 (5.1.3).</li>
</ul>
</div>
<div class="fig"><img src="fig/f1_fbd.svg" alt="마찰 없는 바닥에서 힘 F로 끌리는 상자의 자유물체도, …"></div>
</div>
<p class="next"><a href="law-sim.html">다음 → 뉴턴의 제1·2법칙 시뮬레이션</a></p>
</div>
<script type="module" src="../../core/chapter.js"></script>
</body>
</html>
```

| 줄 | 뜻 | 고쳐도 되나 |
|---|---|---|
| `<!doctype html>`부터 `<meta name="viewport" …>`까지 | 웹 쪽이라는 표시와 글자 방식 | 아니오 |
| `<meta name="card-title" content="…">` | 목차 카드에 나오는 이름 | 예 (따옴표 안) |
| `<title>…</title>` | 브라우저 탭에 나오는 이름. `· 서강대 일반물리`로 끝난다 | 예 |
| `<link rel="stylesheet" …>` 두 줄 | 수식 모양(KaTeX)과 사이트 모양(chapter.css)을 불러온다 | 아니오 |
| `<div class="page two">` | 이론 쪽 틀(두 칸)의 시작 | 아니오 |
| `<a class="back" …>← 목차</a>` | 왼쪽 위 목차 링크 | 아니오 |
| `<h1>…</h1>` | 쪽 제목. "한국어 (교재 영어)" 꼴 | 예 |
| `<div class="cols">`, `<div>` | 왼쪽 글 칸과 오른쪽 그림 칸 | 아니오 |
| `<p>…</p>` | 설명 문단. 한두 개 | 예 (태그 사이 글) |
| `<b class="k">…</b>` | 빨간 굵은 용어 | 예 (사이 글) |
| `<span data-tex="…"></span>` | 문장 속 수식 | 예 (따옴표 안) |
| `<div class="eq">…</div>` | 빨간 식 줄. 식(`eq-tex`)과 번호(`eq-no`) | 예 (따옴표 안, 번호) |
| `<ul class="pts">`와 `<li>…</li>` | 의미를 적은 점 목록 2–3개 | 예 (`<li>` 사이 글) |
| `<div class="fig"><img src="…" alt="…"></div>` | 오른쪽 그림과 그림 설명 | 예 ([그림 고치고 만들기](figures.html)) |
| `<p class="next"><a href="…">다음 → …</a></p>` | 짝 시뮬레이션으로 가는 링크 | 예 (사이 글) |
| `<script type="module" src="../../core/chapter.js">` | 수식 그리기, 한 화면 맞추기, 방향키 넘김 | 아니오 |

## 공통으로 지킬 것

::: danger
`<`와 `>` 사이(태그)는 지우거나 바꾸지 않는다. 태그 사이의 글과 큰따옴표 안의 값만 고친다. `class="…"`, `id="…"`의 값도 바꾸지 않는다. 사이트 모양과 프로그램이 그 이름으로 요소를 찾는다.
:::

::: steps
1. 고치기 전에 미리보기를 켜고 그 쪽을 연다([미리보기 켜고 끄기](preview.html))
2. 고치고 저장한 뒤 브라우저를 새로고침해 바로 확인한다
3. 이상하면 VS Code에서 <kbd>Ctrl</kbd>+<kbd>Z</kbd>(Mac은 <kbd>Cmd</kbd>+<kbd>Z</kbd>)로 되돌린다. 저장 뒤에도 GitHub Desktop에서 되돌릴 수 있다([GitHub에 올리고 되돌리기](publish.html#되돌리기))
:::

## 예제 1. 문장 고치기

**할 일** "물체에 작용하는 알짜힘은 물체의 질량과 가속도의 곱과 같다."를 "물체에 작용하는 알짜힘은 질량과 가속도의 곱이다."로 바꾼다.

::: steps
1. <kbd>Ctrl</kbd>+<kbd>P</kbd>로 `ch05/index.html`을 연다
2. <kbd>Ctrl</kbd>+<kbd>F</kbd>로 `질량과 가속도`를 찾는다. 이 줄이 나온다

    ```html
    <p><b class="k">제2법칙</b> 물체에 작용하는 알짜힘은 물체의 질량과 가속도의 곱과 같다.</p>
    ```

3. `물체에 작용하는 … 같다.` 부분만 고친다. 앞의 `<p><b class="k">제2법칙</b>`와 끝의 `</p>`는 그대로 둔다

    ```html
    <p><b class="k">제2법칙</b> 물체에 작용하는 알짜힘은 질량과 가속도의 곱이다.</p>
    ```

4. 저장하고 `http://127.0.0.1:8800/chapters/ch05/index.html`을 새로고침한다
:::

::: ok
문장이 바뀌었고 쪽에 세로 스크롤바가 생기지 않았다.
:::

**문단 더하기** `<p>…</p>` 한 줄을 복사해 아래에 붙이고 사이 글을 바꾼다. 이론 쪽 문단은 정의 한두 문장이 원칙이라 문단을 늘리기보다 점 목록에 넣는 것을 먼저 생각한다.

## 예제 2. 빨간 굵은 용어 넣고 빼기

물리 용어는 처음 나올 때 빨간 굵은 글씨로 "한국어 (교재 영어)"를 쓴다.

```html
<b class="k">관성 기준틀 (inertial reference frame)</b>
```

- **넣기** 용어를 `<b class="k">`와 `</b>` 사이에 넣는다
- **빼기** `<b class="k">`와 `</b>` 두 조각만 지우고 사이의 글은 남긴다

| 칸 | 따를 것 |
|---|---|
| 한국어 | 국내 일반물리 교과서 표준 용어. 지어낸 말은 쓰지 않는다 |
| 영어 | 교재(*Principles of Physics* 12e)에 나오는 표기 그대로. 소문자로 쓴다(고유 이름은 대문자) |
| 같은 쪽에 두 번 | 두 번째부터는 강조하지 않는다 |

## 예제 3. 문장 속 수식 고치기

문장 속의 작은 수식은 이렇게 적혀 있다.

```html
<span data-tex="\vec F_{\text{net}} = 0"></span>
```

`data-tex="`와 `"` 사이가 수식이다. 쓰는 법은 [수식 쓰기](math.html)에 표로 있다. 예를 들어 `F = ma`를 문장에 넣으려면 이 조각을 넣는다.

```html
<span data-tex="F = ma"></span>
```

::: warn
수식 하나라도 틀리면 **그 쪽의 수식이 모두 빈칸이 된다.** 틀린 수식 뒤의 수식만이 아니라 빨간 식까지 사라진다. 저장 뒤 수식이 모두 사라졌으면 방금 고친 수식부터 본다. `{ }` 짝이 맞는지, `\` 뒤 철자가 맞는지 먼저 본다.

![수식 하나가 틀린 이론 쪽. 문장 속 수식(①), 빨간 식(②), 점 목록 속 수식(③)이 모두 비었다](img/blank-math.webp)
:::

## 예제 4. 빨간 식 바꾸기

빨간 식은 **이론 쪽과 짝 시뮬레이션 쪽에 똑같이 한 번씩** 있다. 두 파일을 모두 고친다. 한쪽만 고치면 두 쪽의 식이 달라진다.

![이론 쪽의 빨간 식과 식 번호](img/eq-theory.webp)

![짝 시뮬레이션 쪽 머리의 같은 빨간 식 (식 번호는 없다)](img/eq-sim.webp)

::: steps
1. 이론 쪽 파일(`chapters/ch05/index.html`)에서 `eq-tex`를 찾는다

    ```html
    <div class="eq"><div class="eq-tex" data-tex="\textcolor{#840025}{\vec F_{\text{net}} = m\vec a}"></div><span class="eq-no">(5.1.1)</span></div>
    ```

2. `\textcolor{#840025}{`와 맨 끝 `}` 사이의 식만 바꾼다. `\textcolor{#840025}`는 진한 빨간색으로 칠하라는 뜻이라 그대로 둔다
3. 교재 식 번호가 바뀌면 `(5.1.1)`도 고친다
4. 짝 시뮬레이션 파일(`chapters/ch05/law-sim.html`)에서 `eq-tex`를 찾아 같은 식으로 바꾼다. 짝 파일 이름은 이론 쪽 맨 아래 `<p class="next">`의 `href="…"`에 있다
5. 두 쪽을 미리보기로 열어 식이 같은지 본다
:::

::: danger
빨간 식은 쪽마다 하나이고 교재 식을 기호, 아래첨자, 모양까지 그대로 옮긴다. 교재에 없는 식을 빨간 식으로 쓰지 않는다.
:::

**식 번호 옆에 상수를 적은 쪽** 시뮬레이션 쪽에는 쿨롱 상수처럼 계산에 쓰는 상수를 식 옆에 한 번 적은 곳이 있다.

```html
<span class="eq-no"><span data-tex="k = 1/4\pi\varepsilon_0 = 8.99\times10^9\ \mathrm{N\cdot m^2/C^2}"></span> (21.1.5)</span>
```

상수 값을 바꾸면 js 파일의 계산 값도 같이 바꿔야 화면 값이 맞는다. 이런 고침은 [AI 도구로 고치기](ai.html)를 권한다.

## 예제 5. 점 목록 더하고 빼기

```html
<ul class="pts">
<li>첫째 점</li>
<li>둘째 점</li>
</ul>
```

- **더하기** `<li>…</li>` 한 줄을 복사해 붙이고 사이 글을 바꾼다
- **빼기** `<li>`부터 `</li>`까지 한 줄을 지운다
- 점은 2–3개를 지킨다. 넷 이상이면 한 화면에 안 들어가기 쉽다
- 점 끝에 교재 식 번호를 괄호로 붙인 곳이 있다. 예 `(5.1.2)`

## 예제 6. 쪽 제목과 목차 카드 이름 바꾸기

이름은 이론 쪽 파일 맨 위에 세 군데, 짝 시뮬레이션 쪽에 세 군데 있다. 여섯 군데를 모두 같은 이름으로 고친다.

| 파일 | 찾을 곳 | 예 |
|---|---|---|
| 이론 쪽 | `<meta name="card-title" content="…">` | 뉴턴의 제1·2법칙 |
| 이론 쪽 | `<title>… · 서강대 일반물리</title>` | 뉴턴의 제1·2법칙 · 서강대 일반물리 |
| 이론 쪽 | `<h1>…</h1>` | 뉴턴의 제1·2법칙 (Newton's first and second laws) |
| 시뮬레이션 쪽 | `<title>… 시뮬레이션 · 서강대 일반물리</title>` | 뉴턴의 제1·2법칙 시뮬레이션 · 서강대 일반물리 |
| 시뮬레이션 쪽 | `<a class="back" …>← …</a>` | ← 뉴턴의 제1·2법칙 |
| 시뮬레이션 쪽 | `<h1>… 시뮬레이션</h1>` | 뉴턴의 제1·2법칙 시뮬레이션 |

::: steps
1. 위 표의 여섯 군데를 고치고 저장한다
2. 이 쪽을 가리키는 다른 쪽 링크도 고친다. <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd>로 예전 이름을 검색하면 모두 나온다. 보통 이론 쪽 자신의 "다음 → … 시뮬레이션"과 같은 장 앞 시뮬레이션의 "다음 → …"이다
3. 목차를 다시 만든다. 미리보기가 켜진 터미널은 두고 **+**로 새 터미널을 열어 입력한다

    :::: tabs
    ::: {.tab os=Windows}
    ```text
    py tools/build_index.py
    ```
    :::
    ::: {.tab os=Mac}
    ```text
    python3 tools/build_index.py
    ```
    :::
    ::::

4. 목차를 새로고침해 카드 이름을 확인한다
:::

::: ok
터미널에 이 줄이 나온다(장마다 쪽 수).

```output
index.html written: 1장 1쪽, 2장 2쪽, 3장 3쪽, 4장 3쪽, 5장 4쪽, … 41장 3쪽
```
:::

## 예제 7. 다음 링크 고치기

이론 쪽 맨 아래 링크는 짝 시뮬레이션으로 간다.

```html
<p class="next"><a href="law-sim.html">다음 → 뉴턴의 제1·2법칙 시뮬레이션</a></p>
```

| 고칠 것 | 바꾸는 곳 |
|---|---|
| 링크 글 | `다음 → ` 뒤의 이름 |
| 가는 곳 | `href="…"` 안의 파일 이름. 같은 폴더의 파일은 이름만, 다른 장은 `../ch06/index.html`처럼 적는다 |

방향키 <kbd>→</kbd>도 이 링크를 따른다. 링크를 지우면 방향키로 넘어가지 않는다.

## 글에 특수 문자 넣기

| 넣을 글자 | html 글 속에서 쓰는 법 | 까닭 |
|---|---|---|
| `<` | `&lt;` | 태그의 시작으로 읽힌다 |
| `>` | `&gt;` | 태그의 끝으로 읽힌다 |
| `&` | `&amp;` | 특수 문자 표시의 시작으로 읽힌다 |
| 빼기 기호 − | 그대로 `−`(U+2212)를 붙여 넣는다 | 하이픈(-)보다 길고 수식의 빼기와 같다 |
| 곱하기 × | 그대로 `×` | |
| 가운뎃점 · | 그대로 `·` | "제1·2법칙"처럼 쓴다 |

수식 안의 `<`, `>`는 `\lt`, `\gt`로 쓴다([수식 쓰기](math.html)). 빼기 기호 −, ×, ·는 이 표에서 복사해 쓴다.

## 한 화면에 들어가게 하기

이론 쪽은 1440×790 화면과 1288×676 화면에서 스크롤 없이 들어가야 한다. 글을 늘리면 `core/chapter.js`가 글자를 0.85배까지 줄여 맞춘다. 그래도 넘치면 세로 스크롤바가 생긴다.

넘치면 이 순서로 줄인다.

::: steps
1. 설명 문단을 한 문장 줄인다
2. 점 목록을 셋에서 둘로 줄인다
3. 점 목록 문장을 짧게 쓴다
:::

글자 크기나 여백을 CSS로 줄이지 않는다. 모든 쪽의 모양이 같이 바뀐다.

**확인하는 법** 브라우저 창을 노트북 화면 크기로 두고 쪽을 연다. 오른쪽에 세로 스크롤바가 없으면 된다. 정확히 재려면 [점검하기](check.html#화면-점검-pagecheck)의 화면 점검 도구를 쓴다.

## 고친 뒤 확인 목록

- [ ] 고친 글이 화면에 나온다
- [ ] 수식이 모두 보인다(빈칸이 없다)
- [ ] 세로 스크롤바가 없다
- [ ] 빨간 식을 고쳤다면 짝 시뮬레이션 쪽도 같다
- [ ] 제목을 고쳤다면 여섯 군데와 목차가 같다
- [ ] 브라우저 창을 좁혀도 글이 겹치지 않는다
