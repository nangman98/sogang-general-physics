---
title: 색과 글꼴
lead: 사이트 전체의 색과 글꼴은 CSS 파일 두 개의 맨 위 몇 줄에 모여 있다. 한 줄을 바꾸면 모든 쪽이 같이 바뀐다. 바꿔도 되는 색과 바꾸면 안 되는 색을 나눠 둔다.
---

## 어느 파일이 어느 화면을 정하나

| 파일 | 정하는 화면 |
|---|---|
| `core/chapter.css` | 이론 쪽, 시뮬레이션 쪽 (228쪽 전부) |
| `core/theme.css` | 목차(`index.html`) |
| 시뮬레이션 html의 `<style>` | 그 시뮬레이션 쪽만(값 칸 폭, slider 길이) |
| js 파일 | 장면과 그래프 안의 색 |
| `chapters/figkit.py`, 각 장 `make_figs.py` | 이론 쪽 그림 안의 색 |

## 쪽의 기본 색 (바꿔도 된다)

`core/chapter.css` 맨 위다.

```css
:root {
  --bg: #ffffff; --ink: #1a1a1a; --ink-2: #555555; --line: #d9d9d9;
  --crimson: #840025; --crimson-title: #9e0033; --on-crimson: #ffffff;
  --font: "Pretendard", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif;
}
```

| 이름 | 쓰이는 곳 | 지금 색 |
|---|---|---|
| `--bg` | 바탕 | <span class="sw" style="background:#ffffff"></span>#ffffff 흰색 |
| `--ink` | 본문 글자 | <span class="sw" style="background:#1a1a1a"></span>#1a1a1a 거의 검정 |
| `--ink-2` | 흐린 글자(식 번호, 돌아가기 링크) | <span class="sw" style="background:#555555"></span>#555555 회색 |
| `--line` | 구분선 | <span class="sw" style="background:#d9d9d9"></span>#d9d9d9 밝은 회색 |
| `--crimson` | 용어 강조, 단추, 다음 링크 | <span class="sw" style="background:#840025"></span>#840025 진한 빨강 |
| `--crimson-title` | 쪽 제목 | <span class="sw" style="background:#9e0033"></span>#9e0033 빨강 |
| `--on-crimson` | 빨간 바탕 위 글자 | <span class="sw" style="background:#ffffff"></span>#ffffff 흰색 |

**바꾸는 법** `#` 뒤 여섯 글자만 바꾼다. 색 코드는 인터넷에서 "color picker"를 검색하면 색을 고르고 얻을 수 있다. VS Code에서 색 코드 앞의 작은 네모를 누르면 색 고르는 창이 열린다.

::: warn
`--crimson`을 바꿔도 **빨간 식의 색은 바뀌지 않는다.** 빨간 식은 html마다 `\textcolor{#840025}{…}`로 직접 적혀 있다. 빨간 식 색까지 바꾸려면 모든 html과 js의 `#840025`를 함께 바꿔야 한다. 학과 색으로 통일하는 것처럼 큰 변경은 [AI 도구로 고치기](ai.html)에 맡긴다.
:::

## 물리량 색 (바꾸지 않는다)

장면 화살표와 그림 속 색은 물리량마다 정해져 있다. 색각이 다른 학생도 구별할 수 있는 색(Okabe–Ito 팔레트)에서 골랐다.

**선과 화살표 색 다섯 가지**

| 색 | 1–20장 | 21–41장 |
|---|---|---|
| <span class="sw" style="background:#000000"></span>#000000 검정 | 기준선, 테두리 | 기준선, 테두리 |
| <span class="sw" style="background:#0072B2"></span>#0072B2 파랑 | 속도 | 장마다 다르다(속도 등) |
| <span class="sw" style="background:#CC79A7"></span>#CC79A7 분홍 | 가속도 | 자기장 |
| <span class="sw" style="background:#D55E00"></span>#D55E00 주황 | 힘 | 힘 |
| <span class="sw" style="background:#009E73"></span>#009E73 초록 | 운동량 | 전기장 |

**채움 전용 색 세 가지** (넓이 채움에만 쓰고 검정 테두리를 두른다)

| 색 | 쓰는 곳 |
|---|---|
| <span class="sw" style="background:#E69F00"></span>#E69F00 | 양전하, 넓이 |
| <span class="sw" style="background:#56B4E9"></span>#56B4E9 | 음전하, 넓이 |
| <span class="sw" style="background:#F0E442"></span>#F0E442 | 넓이 |

**글자 색** 본문 #1a1a1a, 빨간 식과 빨간 측정값 #840025.

::: danger
한 화면 안에서 서로 관련 없는 두 물리량에 같은 색을 쓰지 않는다. 새 시뮬레이션이나 그림에 색을 더할 때 위 표 밖의 색을 쓰지 않는다.
:::

## 글꼴

본문 글꼴은 `core/chapter.css`의 이 한 줄이다(목차는 `core/theme.css`의 `--font`).

```css
--font: "Pretendard", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif;
```

앞에서부터 차례로, **보는 사람 컴퓨터에 깔려 있는** 첫 글꼴로 나온다.

| 보는 컴퓨터 | 실제로 보이는 글꼴 |
|---|---|
| Pretendard를 깐 컴퓨터 | Pretendard |
| Mac, iPhone | Apple SD Gothic Neo (시스템 글꼴) |
| Android | Noto Sans KR 계열 |
| Windows (Pretendard 없음) | 맑은 고딕 (sans-serif 기본) |

사이트는 글꼴 파일을 싣지 않는다. 그래서 바깥 인터넷 없이도 열리고 쪽이 가볍다.

- 다른 글꼴 이름을 맨 앞에 넣으면 그 글꼴이 깔린 컴퓨터에서만 바뀐다
- 모든 컴퓨터에서 같은 글꼴로 보이게 하려면 글꼴 파일(woff2)을 사이트에 넣고 `@font-face`로 불러야 한다. [AI 도구로 고치기](ai.html)에 맡긴다. 글꼴의 라이선스(OFL 등 웹 배포 허용)를 먼저 확인한다

::: danger
**수식 글꼴은 바꾸지 않는다.** 2026년 12월에 STIX Two로 바꿔 봤다가 수식 위아래가 잘려서 되돌렸다. 수식은 KaTeX 전용 글꼴(`vendor/katex/fonts/`)을 쓴다.
:::

::: warn
글꼴을 바꾸면 글자 폭이 달라져 한 화면에 안 들어가는 이론 쪽이 생길 수 있다. 바꾼 뒤 여러 쪽을 열어 세로 스크롤바가 없는지 보고 [화면 점검 도구](check.html#화면-점검-pagecheck)를 돌린다.
:::

## 글자 크기

| 무엇 | 위치 | 지금 값 |
|---|---|---|
| 본문 | `core/chapter.css`의 `body { … font: 18px/1.7 … }` | 18 px, 줄 간격 1.7 |
| 이론 쪽 제목 | `.page.two h1 { font-size: 1.75em; }` | 본문의 1.75배 |
| 빨간 식 | `.eq-tex .katex { font-size: 1.6em; }` | 본문의 1.6배 |
| 시뮬레이션 제목 | `.sim-head h1 { font-size: 22px; }` | 22 px |

이론 쪽은 `chapter.js`가 창 높이에 맞춰 전체 배율을 다시 곱한다. 그래서 본문 크기를 키우면 화면이 넉넉한 쪽은 그대로이고 꽉 찬 쪽만 줄어 보인다. 크기를 바꾼 뒤에는 글이 많은 쪽 몇 개를 꼭 열어 본다.
