# 서강대 일반물리 시뮬레이션 관리 매뉴얼

이 문서는 사이트를 이어받아 고치거나 새 쪽을 더할 사람을 위한 안내서다. 처음 받으면 1–3절을 읽고 고칠 일이 생기면 4절(자주 하는 수정)이나 5절(새로 더하기)에서 해당 항목을 찾는다.

- 사이트 GitHub Pages 주소 https://nangman98.github.io/sogang-general-physics/
- 저장소 https://github.com/nangman98/sogang-general-physics
- 기준 교재 Halliday·Resnick·Walker, *Principles of Physics* 12e (International Adaptation). 이 교재 하나만 따른다
- 범위 일반물리 I은 1–20장, 일반물리 II는 21–41장

## 1. 사이트가 어떻게 생겼나

빌드 과정이 없는 정적 사이트다. html, css, js 파일을 그대로 웹 서버에 두면 돌아간다. 프레임워크나 npm 패키지를 설치할 필요가 없다.

장마다 두 종류의 쪽이 있다.

| 종류 | 파일 | 생김새 |
|---|---|---|
| 이론 쪽 | `chapters/chNN/<이름>.html` | 왼쪽에 정의와 빨간 식 한 줄, 오른쪽에 그림 한 장. 한 화면에 스크롤 없이 들어간다 |
| 시뮬레이션 쪽 | `chapters/chNN/<이름>-sim.html` + `<이름>.js` | 위에 이름과 같은 빨간 식, 가운데 장면과 아래 조작 막대, 오른쪽 그래프 |

이론 쪽 끝의 "다음 → … 시뮬레이션" 링크가 짝 시뮬레이션으로 가고 시뮬레이션 쪽의 "←"가 이론 쪽으로 돌아온다. 목차(`index.html`)에는 이론 쪽만 카드로 나온다. 카드 그림은 짝 시뮬레이션 장면을 찍은 것이다.

## 2. 처음 준비

필요한 프로그램

| 프로그램 | 쓰는 곳 |
|---|---|
| git | 내려받기, 고친 것 올리기 |
| Python 3.10 이상 | 미리보기 서버, 목차 만들기, 배포본 만들기 |
| Node.js 20 이상 | 시험(`npm test`), 화면 점검 |
| Google Chrome | 화면 점검, 카드 그림 찍기 |

내려받고 미리보기

```sh
git clone https://github.com/nangman98/sogang-general-physics.git
cd sogang-general-physics
python3 -m http.server 8800 --bind 127.0.0.1
```

브라우저에서 http://127.0.0.1:8800/ 을 연다. **html 파일을 더블클릭해서 열면(file://) 수식과 시뮬레이션이 나오지 않는다.** 모듈 js는 웹 서버를 거쳐야 읽힌다. 고친 뒤에는 브라우저에서 새로고침만 하면 된다.

## 3. 폴더 구조

| 경로 | 내용 | 손댈 일 |
|---|---|---|
| `index.html` | 목차. `tools/build_index.py`가 만든다 | 직접 고치지 않는다 |
| `chapters/chapters.json` | 장 이름, 장마다 이론 쪽(`pages`)과 시뮬레이션(`sims`) 순서 | 쪽을 더하거나 뺄 때 |
| `chapters/chNN/` | 그 장의 쪽, 시뮬레이션 js, 계산 모듈과 시험, 그림 | 대부분의 수정 |
| `chapters/chNN/fig/*.svg` | 이론 쪽 그림. 같은 폴더의 `make_figs.py`가 만든다 | 그림을 바꿀 때 |
| `chapters/figkit.py` | 6장부터 쓰는 그림 공통 부품(색, 화살표, 기호) | 거의 없음 |
| `core/chapter.css` | 모든 장 쪽의 공통 모양(글꼴, 색, 배치) | 전체 모양을 바꿀 때 |
| `core/chapter.js` | `data-tex` 수식 그리기, 창 크기에 맞춘 배율, 방향키 넘김 | 거의 없음 |
| `core/simshell.js`, `core/simkit.js` | 시뮬레이션 공용 틀(장면 그리기, 재생 시계, 화살표, 그래프, 수 표기) | 거의 없음 |
| `core/autorec.js` | "기록" 단추(켜 두면 일정 간격으로 점을 찍는 방식) | 거의 없음 |
| `core/theme.css` | 목차 쪽 모양 | 목차 모양을 바꿀 때 |
| `assets/cards/` | 목차 카드 그림(480 px 정사각형 webp) | 시뮬레이션 장면을 바꿨을 때 다시 찍기 |
| `vendor/katex/` | 수식 라이브러리 KaTeX 0.19.0 (MIT) | 없음 |
| `tools/` | 목차 만들기, 배포본 만들기, 점검 도구 | 없음 |
| `docs/` | 만들 때의 조사와 점검 기록 | 참고만 |
| `sims/`, `core/app.js` 등 3D 파일, `assets/thumbs/` | 예전 3D 화면. 목차에 나오지 않는다 | 손대지 않는다 |

`chapters.json`은 지금처럼 장마다 몇 줄로 쓴 꼴을 지킨다. 편집기로 그 줄만 고치고 프로그램으로 통째로 다시 쓰지 않는다.

## 4. 자주 하는 수정

고친 뒤에는 언제나 미리보기에서 그 쪽을 열어 보고 7절의 점검을 돌린 다음 8절대로 올린다.

### 4.1 이론 쪽 글 고치기

`chapters/chNN/<이름>.html`을 편집기로 열어 `<p>`, `<li>` 안의 글을 고친다.

- 용어는 처음 나올 때 `<b class="k">한국어 (English)</b>`로 쓴다. 영어는 교재 표기, 한국어는 국내 일반물리 교과서 표준 용어다
- 글 속 수식은 `<span data-tex="F = ma"></span>`처럼 KaTeX 문법으로 쓴다. 역슬래시는 한 번만 쓴다(`\vec F`)
- 한 화면에 들어가야 한다. 글이 길어지면 7절 화면 점검에서 "세로 스크롤"로 걸린다

### 4.2 빨간 식 바꾸기

이론 쪽과 짝 시뮬레이션 쪽의 머리에 **같은** 식이 한 번씩 있다. 둘 다 고친다.

```html
<div class="eq"><div class="eq-tex" data-tex="\textcolor{#840025}{\vec F_{\text{net}} = m\vec a}"></div><span class="eq-no">(5.1.1)</span></div>
```

빨간 식은 쪽마다 하나이고 교재 식을 기호, 첨자, 꼴까지 그대로 옮긴다. 괄호 안 번호는 교재 식 번호다.

### 4.3 목차 카드 이름 바꾸기

이론 쪽 머리의 `<meta name="card-title" content="…">`를 고치고 `python3 tools/build_index.py`를 돌린다.

### 4.4 시뮬레이션의 기본값과 범위 바꾸기

`<이름>-sim.html`의 조작 막대에 있는 slider를 고친다.

```html
<input type="range" id="F" min="-20" max="20" step="1" value="10">
```

`min`, `max`, `step`, `value`(처음 값)만 바꾸면 된다. 일부 시뮬레이션은 ↺(처음으로) 때 돌아갈 값을 js 파일 위쪽의 `START` 같은 상수에 따로 두니 같은 값으로 맞춘다. 물리 상수나 모형 값은 그 장의 계산 모듈(`chapters/chNN/*.js` 중 `*.test.js` 짝이 있는 파일)에 있다. 바꾸면 `npm test`가 어긋난 곳을 알려 준다.

### 4.5 색 바꾸기

| 쓰임 | 색 |
|---|---|
| 선과 화살표(다섯 가지만) | #000000, #0072B2, #CC79A7, #D55E00, #009E73 |
| 1–20장 | 힘 #D55E00, 속도 #0072B2, 가속도 #CC79A7 |
| 21–41장 | 전기장 #009E73, 자기장 #CC79A7, 양전하 #E69F00 채움, 음전하 #56B4E9 채움 |
| 넓이 채움 전용 | #E69F00, #56B4E9, #F0E442 (검정 테두리를 두른다) |
| 글자 | #1a1a1a, 빨간 식과 빨간 측정값 #840025 |

색약 학생도 구별할 수 있는 Okabe–Ito 색 묶음이다. 한 화면에서 서로 관련 없는 두 양이 같은 색을 쓰지 않게 한다. 쪽 전체의 빨강, 회색, 선 색은 `core/chapter.css` 맨 위 `:root`의 변수(`--crimson`, `--ink`, `--line` 등)를 바꾸면 한꺼번에 바뀐다.

### 4.6 글꼴 바꾸기

- 본문 글꼴은 `core/chapter.css` 맨 위 `--font` 한 줄이다. 목차는 `core/theme.css`의 `--font`다
- 지금은 Pretendard를 첫째로 두고 없으면 기기 기본 한글 글꼴(맥 Apple SD Gothic Neo, 윈도 맑은 고딕 등)로 나온다
- 수식 글꼴은 KaTeX 기본 글꼴이다. 다른 글꼴로 덮어쓰면 위첨자와 분수의 높이가 맞지 않아 잘릴 수 있다(2026-12 시도했다가 되돌림)
- 새 웹 글꼴을 넣으려면 OFL 같은 공개 라이선스 글꼴만 `vendor/` 아래에 두고 `@font-face`로 불러온다. 바꾼 뒤 7절 화면 점검을 전 쪽에 돌린다. 글자 폭이 달라지면 한 화면에 안 들어가는 쪽이 생긴다

### 4.7 목차 카드 그림 다시 찍기

시뮬레이션 장면을 크게 바꿨으면 카드 그림을 다시 찍는다. 카드 이름은 `chNN-<이론 쪽 파일 이름>`이다. 미리보기 서버(8800)를 띄운 상태에서 레포 맨 위 폴더에서

```sh
node tools/cards/shoot.mjs ch05-index   # 이름 일부를 주면 그 카드만, 빼면 전부
python3 tools/cards/crop.py
python3 tools/build_index.py
```

`shoot.mjs`는 Playwright가 필요하다(`npm install playwright` 뒤 `npx playwright install chromium`). 찍은 원본은 `/tmp/thumbraw`에 잠시 둔다.

## 5. 새로 더하기

### 5.1 이론 쪽 하나 더하기

1. 같은 장의 이론 쪽 하나를 복사해 새 이름으로 둔다(본보기 `chapters/ch11/torque.html`)
2. `card-title`, `<title>`, `<h1>`, 본문, 빨간 식, 그림을 바꾼다
3. 그림은 `chapters/chNN/make_figs.py`에 함수를 더해 SVG로 만든다(`python3 chapters/chNN/make_figs.py`). 다른 장의 `make_figs.py`는 다시 돌리지 않는다. 공통 부품이 바뀌어 예전 그림이 달라질 수 있다
4. `chapters/chapters.json`의 그 장 `pages`에 파일 이름을 원하는 순서 자리에 넣는다
5. `python3 tools/build_index.py`를 돌린다. 이 도구는 json에 적힌 파일과 폴더의 html이 정확히 같은지 확인하고 다르면 멈춘다
6. 시뮬레이션이 없을 내용은 쪽으로 만들지 않는다. 새 쪽에는 5.2의 시뮬레이션을 함께 만든다

### 5.2 시뮬레이션 하나 더하기

1. 비슷한 시뮬레이션을 복사해 시작한다(본보기 `chapters/ch05/law-sim.html`, `law.js`)
2. html 머리 `.sim-head`에 짝 이론 쪽으로 가는 `a.back`, `h1` "<주제> 시뮬레이션", 이론 쪽과 같은 빨간 식, 다음 이론 쪽 링크(`p.next`, 장의 마지막이면 없음)를 둔다
3. 몸에는 `svg#scene` 장면과 장면 위 `.readout` 수치 카드, `.bar` 조작 막대, 필요하면 `svg#graphs`를 둔다
4. 물리 계산은 DOM 없는 모듈(`<모듈>.js`)로 따로 두고 `<모듈>.test.js`에 교재 식으로 손계산한 값과 맞추는 시험을 쓴다
5. 측정값을 모아 법칙을 찾게 하는 시뮬레이션이면 "기록" 단추를 `core/autorec.js`의 `autoRecord({ take, ready, every, clock })`로 붙인다(본보기 `chapters/ch32/paramagnetism.js`)
6. `chapters.json`의 `sims`에 더하고 짝 이론 쪽 끝에 `<p class="next"><a href="<이름>-sim.html">다음 → <주제> 시뮬레이션</a></p>`를 단다
7. `python3 tools/build_index.py`, 4.7의 카드 그림 찍기, 7절 점검

### 5.3 시뮬레이션을 만들 때 지킨 원칙

검토 때 받은 지적에서 나온 기준이다. 새로 만들 때도 따른다.

- **식 값을 그려 보이기만 하지 않는다.** 학생이 조작하고 재서 결과가 생겨나게 한다. 예를 들어 쿨롱 법칙은 거리를 바꿔 가며 힘을 재어 점을 찍고 그 점들이 역제곱 곡선 위에 놓이는 것을 보게 한다. 교재 식 곡선(기준선)은 체크로 켜며 처음에는 꺼 둔다
- 만들기 전에 PhET, NetLogo 같은 기존 시뮬레이션을 먼저 찾아본다. 조사 기록은 `docs/19_시뮬레이션_조사/`에 있다
- 한 장 안의 시뮬레이션끼리 서로 다른 질문을 다룬다
- 계산에 쓰는 수는 모두 화면에 보이거나 조작할 수 있어야 한다("a가 5야? 왜?"라는 지적)
- slider는 물리적으로 의미 있는 전 범위를 쓴다. 주기 운동은 멈추지 않고 반복한다
- 측정값 카드는 2–3개만. 빨간 식과 묶인 값은 진한 빨강
- 넣지 않는 것 장면 설명 문장, 배지, 출처 꼬리말, 이유 없는 3D, 많은 단추, 로딩 대기

## 6. 화면 글과 표기 규칙

- 화면 글은 한국어, 물리 용어는 괄호에 교재 영어, 기호·단위·식 번호는 교재 표기
- 수는 유효숫자 3자리. 절댓값이 10⁴ 이상이거나 10⁻² 미만이면 지수 표기. 음수 기호는 U+2212(−). 단위는 숫자와 한 칸 띄운다(각도 기호 °는 붙인다)
- 그래프 축 이름은 "기호 (단위)" 꼴
- 교재 그림, 본문, 문제 문장은 옮기지 않는다. 사진이 필요하면 퍼블릭 도메인이나 CC0만 쓰고 출처는 `chapters/ch01/img/credits.json`처럼 json에만 둔다
- 교재에 없는 해석을 덧붙이지 않는다

## 7. 고친 뒤 점검

| 점검 | 명령 | 통과 기준 |
|---|---|---|
| 계산 시험 | `npm test` | 실패 0 (2026-12 기준 660개) |
| 장 하나만 시험 | `node --test chapters/ch27/*.test.js` | 실패 0 |
| 화면 점검 | `node tools/check/pagecheck.mjs /tmp/pc http://127.0.0.1:8800/chapters/ch27/rc-sim.html` | issues 0 |
| 조작 점검 | `node tools/check/sweep.mjs /tmp/sw http://127.0.0.1:8800/chapters/ch27/rc-sim.html` | NaN, 반응 없음 0 |
| 목차와 파일 대조 | `python3 tools/build_index.py` | 멈추지 않음 |

- 화면 점검은 1440×790과 1288×676에서 세로 스크롤과 가로 넘침, 390×844(휴대폰)에서 가로 넘침, 수식 오류, 그림 로드 실패, 스크립트 예외를 재고 캡처를 `/tmp/pc`에 남긴다. 캡처는 직접 열어 겹침이나 잘림이 없는지 본다
- 두 점검 도구는 맥 Chrome 경로를 기본으로 쓴다. 윈도나 리눅스에서는 `CHROME=<chrome 실행 파일 경로>`를 앞에 붙인다
- 조작 점검의 "처음으로 뒤 장면 다름"은 숨긴 화살표 속성 차이로 잘못 걸리는 경우가 많다. 그래프 축만 바꾸는 선택 상자도 "반응 없음"으로 잘못 걸릴 수 있다
- 시뮬레이션 수치를 바꿨으면 기본값, 양 끝값, 중간값 세 가지 이상에서 화면 값을 교재 식으로 손계산한 값과 맞춘다

## 8. 올리기

### 8.1 GitHub Pages (지금 주소)

`main` 브랜치에 올리면 1–2분 뒤 https://nangman98.github.io/sogang-general-physics/ 에 반영된다.

```sh
git add -A
git commit -m "무엇을 고쳤는지"
git push origin main
```

### 8.2 학교 서버

```sh
python3 tools/package.py
```

`dist/sogang-physics-sim-YYYYMMDD.zip`이 생긴다(약 4 MB, 파일 약 730개). 화면에 필요한 파일만 담겨 있고 시험, 점검 도구, 문서, 예전 3D 화면은 빠진다. 이 zip을 학교 전산 담당에게 `DEPLOY.md`와 함께 전달한다. 모든 경로가 상대 경로라서 서버의 어느 폴더에 풀어도 된다.

고친 뒤 다시 올릴 때도 같은 zip을 새로 만들어 같은 폴더에 통째로 덮어쓰게 한다. 쪽을 지웠다면 서버 폴더를 비우고 새로 푸는 편이 안전하다.

`core/`에 새 공용 파일을 만들었으면 `tools/package.py` 위쪽 `CORE` 목록에 더한다. 빠뜨리면 이 도구가 "정리본에 없는 파일을 가리킨다"며 멈춘다.

## 9. 저장소를 넘길 때

지금 저장소는 개인 계정(nangman98)에 있다. 후임자나 학과로 넘기는 방법은 두 가지다.

- **학과 GitHub 조직으로 옮기기(권장)** 저장소 Settings → General → Danger Zone → Transfer ownership. 옮기면 GitHub Pages 주소가 `https://<조직이름>.github.io/sogang-general-physics/`로 바뀐다. 예전 주소는 따라가지 않으니 링크를 건 곳을 고친다. 옮긴 뒤 Settings → Pages에서 Source가 `main` 브랜치 루트인지 확인한다
- **후임자를 공동 작업자로 더하기** Settings → Collaborators에서 후임자 GitHub 계정을 Write 권한으로 더한다. 주소는 그대로다

커밋 메일은 개인 학교 메일 대신 GitHub의 noreply 메일(`<번호>+<아이디>@users.noreply.github.com`)을 쓴다. Settings → Emails에서 확인한다.

## 10. 문제가 생기면

| 증상 | 원인과 해결 |
|---|---|
| 수식이 `\vec F` 같은 글자 그대로 나오고 시뮬레이션이 빈 화면 | html을 더블클릭해 열었다. 2절처럼 웹 서버로 연다. 학교 서버라면 `.mjs`, `.js`가 JavaScript로 전달되는지 확인한다(`DEPLOY.md`) |
| 수식 자리에 빨간 오류 글 | `data-tex`의 KaTeX 문법 오류다. https://katex.org/docs/supported 에서 명령을 확인한다 |
| `build_index.py`가 `pages in chapters.json differ`로 멈춤 | 폴더에 html을 더하거나 지웠는데 `chapters.json`을 안 고쳤다 |
| `build_index.py`가 `no card picture`로 멈춤 | 새 이론 쪽의 카드 그림이 없다. 4.7대로 찍는다 |
| `build_index.py`가 `no card-title`로 멈춤 | 이론 쪽 머리에 `<meta name="card-title">`가 없다 |
| 화면 점검에서 세로 스크롤 | 이론 쪽 글이나 불릿이 길다. 줄이거나 그림을 작게 한다 |
| 고쳤는데 사이트에 안 보임 | 브라우저 캐시다. 강력 새로고침(맥 Cmd+Shift+R, 윈도 Ctrl+F5) |

## 11. 더 볼 문서

- `CLAUDE.md` 이 저장소에서 AI 코딩 도구(Claude Code)로 작업할 때 쓰던 상세 지침. 이 매뉴얼의 규칙은 여기서 왔다
- `docs/18_21–41장_내용조사/` 21–41장 쪽 구성과 시뮬레이션 안
- `docs/19_시뮬레이션_조사/` 시뮬레이션마다 참고한 기존 자료 조사와 점검 기록
- `vendor/katex/LICENSE` KaTeX 라이선스(MIT)
