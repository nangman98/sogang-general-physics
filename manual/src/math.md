---
title: 수식 쓰기
lead: 사이트의 수식은 KaTeX가 그린다. html 파일에는 data-tex="…" 안에 TeX 글로 적혀 있다. 자주 쓰는 표기를 표로 모으고 틀리기 쉬운 곳을 짚는다.
---

## 수식이 들어가는 세 자리

| 자리 | 파일 안 모양 | 화면 |
|---|---|---|
| 문장 속 수식 | `<span data-tex="F = ma"></span>` | 글자 크기로 문장 안에 |
| 빨간 식 | `<div class="eq-tex" data-tex="\textcolor{#840025}{…}"></div>` | 가운데 크게, 진한 빨강 |
| 시뮬레이션의 이름표와 측정값 | js 파일의 `tex('…')` | 조작 막대, 측정값 카드 |

html 두 자리는 이 쪽의 표대로 쓰면 된다. js 자리는 [시뮬레이션 쪽 고치기](sim.html#측정값-카드의-글자와-자릿수)를 본다.

## 기본 표기

왼쪽처럼 쓰면 오른쪽처럼 나온다.

| 쓰는 법 | 화면 | 뜻 |
|---|---|---|
| `x^2` | <span data-tex="x^2"></span> | 위첨자 |
| `x^{10}` | <span data-tex="x^{10}"></span> | 두 글자 이상 위첨자는 `{ }`로 묶는다 |
| `v_0` | <span data-tex="v_0"></span> | 아래첨자 |
| `v_{0x}` | <span data-tex="v_{0x}"></span> | 두 글자 이상 아래첨자 |
| `F_{\text{net}}` | <span data-tex="F_{\text{net}}"></span> | 글자로 된 아래첨자(바로 선 글자) |
| `C_\text{air}` | <span data-tex="C_\text{air}"></span> | 위와 같다. `{ }` 하나를 줄인 꼴 |
| `\frac{a}{b}` | <span data-tex="\frac{a}{b}"></span> | 분수(문장 속 크기) |
| `\dfrac{a}{b}` | <span data-tex="\dfrac{a}{b}"></span> | 큰 분수. 빨간 식에 쓴다 |
| `\tfrac{1}{2}` | <span data-tex="\tfrac{1}{2}"></span> | 작은 분수. `\tfrac{1}{2} a t^2`처럼 계수에 쓴다 |
| `\sqrt{2gh}` | <span data-tex="\sqrt{2gh}"></span> | 제곱근 |
| `\left( \dfrac{a}{b} \right)` | <span data-tex="\left( \dfrac{a}{b} \right)"></span> | 내용 높이에 맞춘 괄호 |
| `\lvert q \rvert` | <span data-tex="\lvert q \rvert"></span> | 절댓값. 세로 막대 두 개로 써도 된다 |

## 벡터와 기호

| 쓰는 법 | 화면 | 뜻 |
|---|---|---|
| `\vec F` | <span data-tex="\vec F"></span> | 벡터 화살표 |
| `\vec F_{\text{net}}` | <span data-tex="\vec F_{\text{net}}"></span> | 아래첨자 붙은 벡터 |
| `\hat r` | <span data-tex="\hat r"></span> | 단위 벡터 |
| `a \times b` | <span data-tex="a \times b"></span> | 곱하기, 벡터곱 |
| `a \cdot b` | <span data-tex="a \cdot b"></span> | 가운뎃점 곱, 스칼라곱 |
| `\Delta x` | <span data-tex="\Delta x"></span> | 변화량 |
| `d\Phi_B/dt` | <span data-tex="d\Phi_B/dt"></span> | 미분 |
| `\int_0^t v\,dt` | <span data-tex="\int_0^t v\,dt"></span> | 적분(`\,`는 좁은 빈칸) |
| `\oint \vec E\cdot d\vec A` | <span data-tex="\oint \vec E\cdot d\vec A"></span> | 닫힌 적분 |
| `\sum_i m_i` | <span data-tex="\sum_i m_i"></span> | 합 |
| `\mathcal{E}` | <span data-tex="\mathcal{E}"></span> | 기전력 |
| `\mathscr{L}` | <span data-tex="\mathscr{L}"></span> | 넓이 대 거리 비(25장) |
| `\perp \ \parallel` | <span data-tex="\perp \ \parallel"></span> | 수직, 평행 |
| `\infty` | <span data-tex="\infty"></span> | 무한대 |
| `30^\circ` | <span data-tex="30^\circ"></span> | 도 |

## 그리스 문자

| 쓰는 법 | 화면 | 쓰는 법 | 화면 |
|---|---|---|---|
| `\alpha` | <span data-tex="\alpha"></span> | `\theta` | <span data-tex="\theta"></span> |
| `\beta` | <span data-tex="\beta"></span> | `\lambda` | <span data-tex="\lambda"></span> |
| `\gamma` | <span data-tex="\gamma"></span> | `\mu` | <span data-tex="\mu"></span> |
| `\varepsilon` | <span data-tex="\varepsilon"></span> | `\rho` | <span data-tex="\rho"></span> |
| `\kappa` | <span data-tex="\kappa"></span> | `\tau` | <span data-tex="\tau"></span> |
| `\phi` | <span data-tex="\phi"></span> | `\omega` | <span data-tex="\omega"></span> |
| `\Delta` | <span data-tex="\Delta"></span> | `\Phi` | <span data-tex="\Phi"></span> |
| `\pi` | <span data-tex="\pi"></span> | `\psi` | <span data-tex="\psi"></span> |

대문자는 첫 글자를 대문자로 쓴다(`\Delta`, `\Phi`, `\Omega`). 엡실론은 교재 모양에 맞춰 `\epsilon` 대신 `\varepsilon`을 쓴다.

## 숫자와 단위

| 쓰는 법 | 화면 | 뜻 |
|---|---|---|
| `9.8\ \mathrm{m/s^2}` | <span data-tex="9.8\ \mathrm{m/s^2}"></span> | 숫자와 단위. `\ `는 한 칸, `\mathrm`은 바로 선 글자 |
| `1\ \mathrm{N} = 1\ \mathrm{kg\cdot m/s^2}` | <span data-tex="1\ \mathrm{N} = 1\ \mathrm{kg\cdot m/s^2}"></span> | 단위 사이 가운뎃점 |
| `8.99\times10^9\ \mathrm{N\cdot m^2/C^2}` | <span data-tex="8.99\times10^9\ \mathrm{N\cdot m^2/C^2}"></span> | 지수 표기 |
| `3.00\times10^{-5}\ \mathrm{T}` | <span data-tex="3.00\times10^{-5}\ \mathrm{T}"></span> | 음의 지수는 `{ }`로 묶는다 |
| `2.0\ \mu\mathrm{C}` | <span data-tex="2.0\ \mu\mathrm{C}"></span> | 마이크로 |
| `\approx \ \le \ \ge \ \ne` | <span data-tex="\approx \ \le \ \ge \ \ne"></span> | 비교 기호 |
| `\lt \ \gt` | <span data-tex="\lt \ \gt"></span> | 작다, 크다 (아래 주의 참고) |
| `\pm` | <span data-tex="\pm"></span> | 플러스마이너스 |

단위 글자(m, s, N, kg)는 바로 세우고 물리량 기호(m, v, t)는 기울인다. 그래서 단위는 늘 `\mathrm{…}` 안에 쓴다. 숫자와 단위 사이는 `\ `로 한 칸 띄운다.

## 빨간 식

```html
<div class="eq-tex" data-tex="\textcolor{#840025}{x - x_0 = v_0 t + \tfrac{1}{2} a t^2}"></div>
```

<span data-tex="\textcolor{#840025}{x - x_0 = v_0 t + \tfrac{1}{2} a t^2}"></span>

- `\textcolor{#840025}{`와 맨 끝 `}` 사이에 식을 쓴다
- 분수는 `\dfrac`으로 크게 쓴다
- 칸보다 길면 `core/chapter.js`가 글자를 줄여 한 줄에 맞춘다. 줄을 바꾸지 않는다
- 측정값을 빨간 식과 같은 색으로 보일 때도 `\textcolor{#840025}{…}`를 쓴다

## 틀리기 쉬운 곳

::: danger
`data-tex="…"`는 html의 따옴표 안이다. 수식 안에 큰따옴표 `"`를 쓰지 않는다. 따옴표가 수식을 일찍 끝내 버린다.
:::

| 하고 싶은 것 | 틀린 글 | 맞는 글 |
|---|---|---|
| 작다 기호 | `a < b` | `a \lt b` |
| 크다 기호 | `a > b` | `a \gt b` |
| 따옴표 | `\text{"net"}` | `\text{net}` |
| 두 글자 위첨자 | `x^10` (x¹0으로 나온다) | `x^{10}` |
| 음의 지수 | `10^-5` | `10^{-5}` |
| 바로 선 단위 | `9.8 m/s^2` (기울고 붙는다) | `9.8\ \mathrm{m/s^2}` |
| 한국어 | 수식 안에 한글 | 한글은 수식 밖 문장에 쓴다 |

`<`, `>`를 그대로 쓰면 html이 태그로 잘못 읽을 수 있어 `\lt`, `\gt`를 쓴다.

## 수식이 모두 사라졌을 때

사이트는 수식 하나라도 틀리면 그 쪽의 수식을 모두 그리지 않는다. 화면에서 수식 자리가 모두 비어 있으면 이 순서로 찾는다.

::: steps
1. 방금 고친 수식을 본다. 대부분 여기서 찾는다
2. `{`와 `}`의 개수가 같은지 센다
3. `\` 뒤 철자가 맞는지 본다(`\frac`을 `\farc`로 쓴 것 같은 실수)
4. 브라우저 개발자 도구(<kbd>F12</kbd>)의 **Console** 탭을 연다. 빨간 줄에 `KaTeX parse error`와 틀린 곳이 적혀 있다
:::

```output
KaTeX parse error: Unexpected end of input in a macro argument, expected '}' at end of input: \frac{a}{b
```

위 오류는 `\frac{a}{b`에서 마지막 `}`가 빠졌다는 뜻이다.

## 수식을 미리 시험해 보기

새 수식을 html에 넣기 전에 KaTeX 공식 사이트(<https://katex.org>) 첫 화면의 입력 칸에 써 보면 바로 모양이 나온다. 틀리면 빨간 오류 글이 나온다.

더 많은 기호는 <https://katex.org/docs/supported>에서 찾는다. 영어지만 왼쪽에 모양, 오른쪽에 쓰는 법이 나란히 있어 보기만 해도 찾을 수 있다.
