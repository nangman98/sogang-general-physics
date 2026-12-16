---
title: 고칠 파일 찾기
lead: 화면에서 고칠 곳을 봤으면 그 글이 어느 파일의 몇째 줄에 있는지 찾는다. 브라우저 주소로 찾기, 파일 이름으로 열기, 화면 글로 찾기 세 가지 방법이 있다.
---

## 파일 이름 짓는 규칙

| 무엇 | 위치와 이름 | 예 |
|---|---|---|
| 장 폴더 | `chapters/ch` + 두 자리 장 번호 | `chapters/ch05/` |
| 장의 첫 이론 쪽 | 장 폴더의 `index.html` | `chapters/ch05/index.html` |
| 나머지 이론 쪽 | 장 폴더의 `<영어 이름>.html` | `chapters/ch05/third.html` |
| 시뮬레이션 쪽 | `<이름>-sim.html` | `chapters/ch05/law-sim.html` |
| 시뮬레이션 프로그램 | `-sim.html` 맨 아래 `<script … src="…">`에 적힌 js | `chapters/ch05/law.js` |
| 계산 모듈과 시험 | `<모듈>.js`, `<모듈>.test.js` | `chapters/ch05/newton.js`, `newton.test.js` |
| 이론 쪽 그림 | 장 폴더의 `fig/` | `chapters/ch05/fig/f1_fbd.svg` |
| 그림 만드는 프로그램 | 장 폴더의 `make_figs.py` | `chapters/ch05/make_figs.py` |
| 목차 카드 그림 | `assets/cards/ch<장>-<이론 쪽 이름>.webp` | `assets/cards/ch05-index.webp` |

시뮬레이션 쪽 이름과 js 이름이 늘 같지는 않다(`law-sim.html`의 짝은 `law.js`, `ch01/sim.html`의 짝은 `sim.js`). 짝 js는 `-sim.html`을 열어 맨 아래 줄로 확인한다.

```html
<script type="module" src="law.js"></script>
```

모든 쪽의 파일 이름은 [쪽과 파일 목록](pages.html)에 표로 있다.

## 방법 1. 브라우저 주소로 찾기

가장 쉽다. 미리보기로 고칠 쪽을 열고 주소창을 본다. `http://127.0.0.1:8800/` 뒤의 부분이 그 쪽의 파일 위치다.

| 브라우저 주소 | 고칠 파일 |
|---|---|
| `http://127.0.0.1:8800/` | `index.html` (목차, 손으로 고치지 않는다) |
| `http://127.0.0.1:8800/chapters/ch05/index.html` | `chapters/ch05/index.html` |
| `http://127.0.0.1:8800/chapters/ch05/law-sim.html` | `chapters/ch05/law-sim.html` |
| `http://127.0.0.1:8800/chapters/ch28/circular.html` | `chapters/ch28/circular.html` |

올린 사이트 주소도 같다. `https://nangman98.github.io/sogang-general-physics/` 뒤의 부분이 파일 위치다.

## 방법 2. 파일 이름으로 열기

VS Code에서 <kbd>Ctrl</kbd>+<kbd>P</kbd>(Mac은 <kbd>Cmd</kbd>+<kbd>P</kbd>)를 누르면 위쪽에 칸이 열린다. 파일 위치 일부를 넣고 <kbd>Enter</kbd>를 누른다.

```text
ch05/law-sim
```

이름이 비슷한 파일이 여럿이면 목록이 나온다. 화살표 키로 골라 <kbd>Enter</kbd>.

## 방법 3. 화면에 보이는 글로 찾기

VS Code에서 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd>(Mac은 <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd>)를 누르면 왼쪽에 **검색** 칸이 열린다. 화면에 보이는 문장 일부를 넣는다.

```text
알짜힘은 물체의 질량과
```

그 글이 들어 있는 파일과 줄이 나온다. 줄을 누르면 그 자리로 간다.

| 찾는 글 | 잘 찾는 법 |
|---|---|
| 수식이 섞인 문장 | 수식은 파일에 `\vec F_{\text{net}}` 같은 다른 글자로 적혀 있다. 수식 앞뒤의 한글만 넣는다 |
| 빨간 굵은 용어가 섞인 문장 | 파일에서는 `<b class="k">관성 기준틀 (…)</b>`처럼 태그가 끼어 있다. 태그 앞이나 뒤의 한글만 넣는다 |
| 장면 안 글자, 측정값 카드, 그래프 축 이름 | js 파일에 있다. 그대로 넣으면 대부분 찾는다 |
| 결과가 너무 많을 때 | 검색 칸 아래 **…** → **포함할 파일**에 `chapters/ch05`처럼 폴더를 적어 범위를 좁힌다 |

::: warn
`sims/` 폴더와 `docs/` 폴더도 검색에 걸린다. `sims/`는 사이트에 나오지 않는 예전 3D 화면이다. `docs/`는 만들 때의 기록이다. 이 두 폴더의 결과는 고치지 않는다.
:::

## 파일 안에서 다니기

| 하는 일 | Windows | Mac |
|---|---|---|
| 열린 파일 안에서 찾기 | <kbd>Ctrl</kbd>+<kbd>F</kbd> | <kbd>Cmd</kbd>+<kbd>F</kbd> |
| 찾아 바꾸기 | <kbd>Ctrl</kbd>+<kbd>H</kbd> | <kbd>Cmd</kbd>+<kbd>Option</kbd>+<kbd>F</kbd> |
| 몇째 줄로 가기 | <kbd>Ctrl</kbd>+<kbd>G</kbd> | <kbd>Ctrl</kbd>+<kbd>G</kbd> |
| 긴 줄 접어 보기(켜고 끄기) | <kbd>Alt</kbd>+<kbd>Z</kbd> | <kbd>Option</kbd>+<kbd>Z</kbd> |
| 되돌리기 | <kbd>Ctrl</kbd>+<kbd>Z</kbd> | <kbd>Cmd</kbd>+<kbd>Z</kbd> |
| 다시 하기 | <kbd>Ctrl</kbd>+<kbd>Y</kbd> | <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> |
| 저장 | <kbd>Ctrl</kbd>+<kbd>S</kbd> | <kbd>Cmd</kbd>+<kbd>S</kbd> |

::: info
이 사이트의 html은 문단 하나가 한 줄이라 줄이 길다. 화면 오른쪽으로 잘려 보이면 <kbd>Alt</kbd>+<kbd>Z</kbd>(Mac은 <kbd>Option</kbd>+<kbd>Z</kbd>)로 긴 줄을 접어 본다. 파일 내용은 바뀌지 않는다.
:::

## 고치기 전에 확인할 것

::: steps
1. GitHub Desktop에서 **Fetch origin**을 눌러 최신 파일을 받았다([일을 시작할 때마다](get-files.html#일을-시작할-때마다-최신-파일-받기))
2. 미리보기를 켰다([미리보기 켜고 끄기](preview.html))
3. 고칠 파일을 열었고 화면의 글과 파일의 글이 같은 곳인지 확인했다
:::
