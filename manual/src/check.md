---
title: 점검하기
lead: 고친 뒤 올리기 전에 하는 점검이다. 사람이 눈으로 보는 점검과 명령 하나로 도는 자동 점검 네 가지(계산 시험, 화면 점검, 조작 점검, 글 검사)가 있다. 물리 값은 손계산으로 맞춰 본다.
---

## 무엇을 언제 돌리나

| 고친 것 | 눈으로 보기 | 계산 시험 | 화면 점검 | 조작 점검 | 글 검사 | 물리 값 |
|---|---|---|---|---|---|---|
| 이론 쪽 글, 수식 | ✓ | | ✓ | | ✓ | |
| 이론 쪽 그림 | ✓ | | ✓ | | | |
| 시뮬레이션 html (범위, 처음 값, 글자) | ✓ | | ✓ | ✓ | ✓ | ✓ |
| 시뮬레이션 js | ✓ | ✓ | ✓ | ✓ | | ✓ |
| 공용 틀 `core/` | ✓ | ✓ | ✓ (여러 쪽) | ✓ (여러 쪽) | | |
| 색, 글꼴 | ✓ | | ✓ (여러 쪽) | | | |
| 새 쪽 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

자동 점검 명령은 모두 [VS Code 터미널](terms.html)에서 사이트 폴더 맨 위에 서서 입력한다. 화면 점검과 조작 점검은 [미리보기](preview.html)가 켜져 있어야 한다.

## 눈으로 보기

명령이 잡지 못하는 것이 있다. 고친 쪽을 미리보기로 열어 아래를 본다.

- [ ] 글자, 수식, 그림이 서로 겹치거나 잘리지 않는다
- [ ] 빨간 식이 교재 식과 기호, 첨자, 꼴까지 같다. 이론 쪽과 시뮬레이션 쪽의 빨간 식이 같다
- [ ] 시뮬레이션은 ▶, ↺, 배속, slider 양 끝, 체크 칸, 선택 칸, 기록 단추를 모두 눌러 본다
- [ ] 장면 안의 물체와 화살표, 글자가 장면 밖으로 나가지 않는다. slider를 양 끝에 둔 채로 ▶를 눌러도 그렇다
- [ ] 브라우저 창 크기를 줄여 본다. 노트북 화면(1288×676 정도)에서도 스크롤 없이 한 화면이다
- [ ] 휴대폰 화면([휴대폰 화면 미리 보기](preview.html#휴대폰-화면-미리-보기))에서 가로로 넘치지 않는다

## 계산 시험 (npm test)

시뮬레이션 계산 모듈(`*.test.js`가 짝으로 있는 js)이 교재 식과 맞는지 보는 시험 660개다. 10초쯤 걸린다. 필요한 것 [Node.js](install.html#node.js).

```text
npm test
```

```output
✔ constant acceleration equations agree (2.4.1, 2.4.5-2.4.8) (0.63ms)
✔ turning point: v = 0 while a stays the same (0.10ms)
…
ℹ tests 660
ℹ suites 0
ℹ pass 660
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10261.94
```

::: ok
`fail 0`이면 통과다. 시험 개수(`tests`)는 시험을 더하면 늘어난다.
:::

한 장만 빨리 돌리려면 그 장 폴더의 시험 파일 이름을 준다.

```text
node --test chapters/ch02/kinematics.test.js
```

```output
✔ constant acceleration equations agree (2.4.1, 2.4.5-2.4.8) (0.63ms)
✔ turning point: v = 0 while a stays the same (0.10ms)
✔ extent of x over [0, T] includes the turning point (0.62ms)
✔ landing time for free fall (a = -g) (0.17ms)
ℹ tests 4
ℹ pass 4
ℹ fail 0
```

시험이 틀리면 `✖` 줄과 함께 기대한 값(`expected`)과 나온 값(`actual`)이 나온다. 계산 모듈을 고친 것이 원인이면 되돌리고 [AI 도구](ai.html)에 그 출력을 그대로 붙여 고쳐 달라고 한다.

::: warn
`chapters/ch02/`처럼 폴더 이름만 주면 Node 22에서 시험을 찾지 못하고 실패한다. 파일 이름(`*.test.js`)을 준다.
:::

## 화면 점검 (pagecheck)

쪽을 진짜 Chrome으로 세 가지 화면 크기에서 열어 문제를 센다. 필요한 것 [Node.js](install.html#node.js), [Google Chrome](install.html#google-chrome).

| 재는 것 | 화면 크기 |
|---|---|
| 세로 스크롤이 생기는가 (한 화면에 들어가야 한다) | 1440×790, 1288×676 |
| 가로로 넘치는가 | 1440×790, 1288×676, 390×844 (휴대폰) |
| 수식이 모두 그려졌는가, KaTeX 오류 | 세 크기 모두 |
| 빨간 식 줄이 꼭 하나인가 | 세 크기 모두 |
| 그림 파일을 못 읽었는가 | 세 크기 모두 |
| 화면 글에 `NaN`, `undefined`가 있는가 | 세 크기 모두 |
| 프로그램 오류(예외) | 세 크기 모두 |

### 처음 한 번 Chrome 위치 알려 주기

Mac은 Chrome을 기본 위치에 깔았으면 이 단계가 필요 없다. Windows는 터미널을 열 때마다 한 번 입력한다.

:::: tabs
::: {.tab os=Windows}
PowerShell(VS Code 터미널의 기본)

```text
$env:CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe"
```

Chrome을 다른 곳에 깔았으면 시작 메뉴에서 Chrome을 오른쪽 클릭 → **파일 위치 열기** → 바로가기 오른쪽 클릭 → **속성**의 **대상** 칸 경로를 쓴다.
:::
::: {.tab os=Mac}
기본 위치(`/Applications/Google Chrome.app`)면 아무것도 하지 않는다. 다른 곳이면

```text
export CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
```
:::
::::

### 돌리기

첫 칸은 결과(캡처)를 둘 폴더, 그 뒤로 점검할 쪽 주소를 띄어 쓴다. 결과 폴더는 사이트 폴더 밖(`../check-out`)에 두면 GitHub Desktop의 바뀐 파일 목록에 섞이지 않는다.

```text
node tools/check/pagecheck.mjs ../check-out http://127.0.0.1:8800/chapters/ch05/index.html http://127.0.0.1:8800/chapters/ch05/law-sim.html
```

```output
✓ ch05_index
✓ ch05_law-sim
pages 2 issues 0
```

::: ok
`issues 0`이면 통과다. 결과 폴더에 쪽마다 캡처 두 장(`ch05_index_1440.png`, `ch05_index_1288.png`)이 생긴다. 캡처를 열어 겹침과 잘림이 없는지 눈으로도 본다.
:::

한 장 전체를 돌리려면

:::: tabs
::: {.tab os=Windows}
```text
node tools/check/pagecheck.mjs ../check-out (Get-ChildItem chapters/ch05/*.html | ForEach-Object { "http://127.0.0.1:8800/chapters/ch05/" + $_.Name })
```
:::
::: {.tab os=Mac}
```text
node tools/check/pagecheck.mjs ../check-out $(ls chapters/ch05/*.html | sed 's|^|http://127.0.0.1:8800/|')
```
:::
::::

### 문제가 있을 때 나오는 글

수식 하나의 `}`를 빼먹고 그림 이름을 틀리게 적은 쪽을 점검하면 이렇게 나온다.

```output
✗ ch02_uniform
  1440x790 수식 7개 중 1개만 그려짐
  1440x790 그림 로드 실패 fig/f9_none.svg
  1440x790 오류 … ParseError: KaTeX parse error: Unexpected end of input in a macro argument, expected '}' at end of input: …_0 + \frac{v t}
  1288x676 …
pages 1 issues 9
```

| 나오는 글 | 뜻과 고치는 곳 |
|---|---|
| `세로 스크롤 900 > 790` | 쪽이 한 화면보다 110 px 길다. [한 화면에 들어가게 하기](theory.html#한-화면에-들어가게-하기) |
| `가로 넘침 … (DIV.fig)` | 괄호 안 부품이 화면 오른쪽으로 넘친다 |
| `수식 N개 중 M개만 그려짐` | 수식 하나가 틀려 쪽 전체 수식이 멈췄다. `오류` 줄의 `ParseError` 뒤에 틀린 곳이 있다([수식 쓰기](math.html)) |
| `빨간 식 줄 0개` 또는 `2개` | `class="eq-tex"`가 없거나 둘이다. 쪽마다 하나 |
| `그림 로드 실패 fig/…svg` | 그림 파일 이름이나 위치가 틀렸다 |
| `글자 NaN/undefined` | 시뮬레이션 계산이 깨졌다. js나 slider `id`를 되돌린다 |
| `오류 Failed to load resource … 404` | 없는 파일을 부른다. 뒤에 나온 주소의 파일 이름을 본다 |

## 조작 점검 (sweep)

시뮬레이션 쪽의 단추와 slider를 프로그램이 직접 눌러 반응하는지 본다. 화면 점검과 같은 Chrome 설정을 쓴다.

```text
node tools/check/sweep.mjs ../check-out http://127.0.0.1:8800/chapters/ch05/law-sim.html
```

```output
ch05_law-sim             ✓   (처음으로 뒤 장면이 처음과 다름)
```

| 해 보는 것 | 문제로 적는 경우 |
|---|---|
| ▶ 누르고 1초 기다리기 | 장면과 측정값, 그래프가 하나도 안 바뀜 |
| 멈춤 | 멈춘 뒤에도 장면이 움직임 |
| ↺ | 시간이 0으로 돌아가지 않음 |
| slider를 최소, 최대로 | 아무것도 안 바뀜, 그림 좌표나 글자에 NaN |
| 최대에서 재생 | 재생 중 NaN |
| 체크 칸, 선택 칸 | 눌러도 변화 없음 |

::: ok
이름 뒤에 `✓`이면 통과다. 괄호 안 `(처음으로 뒤 장면이 처음과 다름)`은 참고 글이다. 숨겨 둔 화살표의 속성 차이처럼 눈에 안 보이는 차이도 잡혀서 대개 문제가 아니다. ↺를 직접 눌러 처음 화면과 같아 보이면 넘어간다.
:::

## 글 검사

화면 글과 이 매뉴얼 원고가 번역투나 기계적인 말버릇 없이 읽히는지 센다. 필요한 것 [Python](install.html#python).

:::: tabs
::: {.tab os=Windows}
```text
py tools/check/check_ai_tells.py chapters/ch05/index.html chapters/ch05/law-sim.html
```
:::
::: {.tab os=Mac}
```text
python3 tools/check/check_ai_tells.py chapters/ch05/index.html chapters/ch05/law-sim.html
```
:::
::::

```output
== chapters/ch05/index.html  (S1 0 · S2 0 (상한 초과 0) · 한글 172자)

== chapters/ch05/law-sim.html  (S1 0 · S2 0 (상한 초과 0) · 한글 23자)

S1 합계 0 · S2 상한 초과 합계 0 — 둘 다 0이어야 통과
```

걸리면 이렇게 줄마다 무엇을 어떻게 고칠지 나온다.

```output
== bad.txt  (S1 2 · S2 4 (상한 초과 0) · 한글 25자)
   S1 D-2     1  의의 과장 — 구체 결론·수치로 교체
   S1 I-1     1  형식명사 종결 — '~다'로 직접 종결
   S2 A-2     1  '~를 통해' — '~로', '~해서'로 분산
   …
S1 합계 2 · S2 상한 초과 합계 0 — 둘 다 0이어야 통과
```

| 등급 | 뜻 |
|---|---|
| S1 | 한 번도 쓰지 않는 표현. 예 `~에 대해`, `~는 것이다`, `매우 중요`, `결론적으로`, `다음과 같은 점` |
| S2 | 쪽마다 몇 번까지는 괜찮은 표현. 예 `~할 수 있다` 3번, `~를 통해` 3번, 문장 앞 `또한`·`따라서` 2번, 대시(`—`) 3번 |

::: info
그림 설명(`alt`) 글은 이 검사에 들어가지 않는다. 그림 설명까지 보려면 Mac에서 `python3 tools/check/pagetext.py 파일.html > /tmp/t.md` 로 화면 글을 뽑은 뒤 그 파일을 검사한다.
:::

## 물리 값 맞춰 보기

시뮬레이션 값이 교재 식과 맞는지 사람이 손계산으로 확인한다. 설정 세 가지 이상(처음 값, 양 끝, 중간)에서 본다. 손계산은 프로그램을 보고 베끼지 않고 교재 식으로 한다.

**예** 5장 뉴턴 법칙 시뮬레이션, 교재 식 <span data-tex="F_\text{net} = ma"></span>에서 <span data-tex="a = F/m"></span>

| 설정 | 손계산 | 화면 측정값 | 맞나 |
|---|---|---|---|
| 처음 값 F = 10 N, m = 2.0 kg | 10 ÷ 2 = 5.00 m/s² | <span data-tex="a = 5.00\ \mathrm{m/s^2}"></span> | ✓ |
| 한쪽 끝 F = −20 N, m = 1.0 kg | −20 ÷ 1 = −20.0 m/s² | <span data-tex="a = -20.00\ \mathrm{m/s^2}"></span> | ✓ |
| 다른 끝 F = 20 N, m = 10 kg | 20 ÷ 10 = 2.00 m/s² | <span data-tex="a = 2.00\ \mathrm{m/s^2}"></span> | ✓ |
| 중간 F = 7 N, m = 2.5 kg | 7 ÷ 2.5 = 2.80 m/s² | <span data-tex="a = 2.80\ \mathrm{m/s^2}"></span> | ✓ |

::: info
시간이 흐르며 바뀌는 값(<span data-tex="v"></span>, <span data-tex="x"></span>)은 ▶를 누른 뒤 멈춰 화면의 <span data-tex="t"></span>를 읽고 그 <span data-tex="t"></span>로 손계산한다. 예를 들어 위 첫 설정에서 <span data-tex="t = 2.00\ \mathrm{s}"></span>에 멈췄다면 <span data-tex="v = at = 10.0\ \mathrm{m/s}"></span>다.
:::

## 교재 식과 빨간 식 대조 (redeq.py)

빨간 식을 고쳤거나 장 전체를 다시 볼 때 쓰는 도구다. 장마다 빨간 식과 번호를 뽑고 교재 글에서 그 번호가 나오는 줄 앞뒤를 나란히 보여 준다. 교재 글 파일(`c05.txt`처럼 교재 PDF를 글로 뽑은 것)이 따로 있어야 한다. 교재는 저작권 때문에 저장소에 넣지 않는다.

:::: tabs
::: {.tab os=Windows}
```text
py tools/check/redeq.py . 교재글폴더 05 06
```
:::
::: {.tab os=Mac}
```text
python3 tools/check/redeq.py . 교재글폴더 05 06
```
:::
::::

교재 글 파일을 만들기 어려우면 교재 PDF의 그 쪽을 열어 눈으로 맞춘다.
