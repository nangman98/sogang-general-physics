# 일반물리 II 이론 쪽 제작 지침 (21–41장, 2026-12-02)

서강대 일반물리 웹 시뮬레이션 사이트(레포 `~/sogang-general-physics`)에 일반물리 II 이론 쪽만 만든다. 시뮬레이션은 만들지 않는다. 기준 교재는 Halliday·Resnick·Walker, Principles of Physics 12e 하나뿐이다. 1–20장은 이미 같은 형식으로 끝났고 교수 검토를 거쳤다. 이번 쪽들도 교수에게 검토받는다.

## 할 일 (맡은 장마다)

1. **쪽 고르기** 교재 module 순서대로 읽고 장마다 보통 2–3쪽(많아도 4쪽)을 고른다. 쪽 하나는 핵심 개념 하나와 빨간 식 하나다. 나중에 그 쪽마다 시뮬레이션을 하나씩 붙일 것이므로 시뮬레이션으로 보일 것이 분명한 내용만 쪽으로 만든다. 시뮬레이션이 없을 내용(역사, 단순 정의, 응용 소개)은 쪽으로 만들지 않는다.
2. **장 메모** `notes/NN_<장 한국어 이름>.md` 하나. 형식은 아래 §장 메모.
3. **쪽 HTML과 그림** `chapters/chNN/<영어-slug>.html`, `chapters/chNN/make_figs.py`, `chapters/chNN/fig/fK_<slug>.svg`.
4. **점검** §점검을 모두 통과시키고 캡처를 직접 열어 본다.

## 읽을 것

- 교재 본문 `textbook/cNN.txt` (이 지침과 같은 폴더). 줄 번호를 근거로 쓴다.
- 교재 PDF Drive `일반물리_시뮬레이션/03_교재/01_PDF/cNN.pdf`. 추출문의 식이 깨졌으면 PDF 쪽을 PyMuPDF로 PNG로 뽑아(`fitz`, 저장은 `shots/<에이전트>/`) 직접 보고 확인한다. 그림을 본뜰 때도 이렇게 본다.
- 형식 본보기(반드시 열어 본다) `chapters/ch11/torque.html`, `chapters/ch13/kepler.html`, `chapters/ch06/index.html`, `chapters/ch13/make_figs.py`, `chapters/figkit.py`, `core/chapter.css`.
- 장 메모 본보기 Drive `일반물리_시뮬레이션/02_계획/16_11–20장_내용조사/13_중력.md`.

## 쪽 형식 (1–20장과 같다)

- head는 torque.html과 같다. `<meta name="card-title" content="…">`는 짧은 한국어 주제 이름, `<title>`은 `주제 · 서강대 일반물리`.
- body는 `<div class="page two">` 안에 `<a class="back" href="../../index.html">← 목차</a>`, `<h1>한국어 (English term)</h1>`, `<div class="cols">`.
- 왼쪽 `<div>`에 정의 한두 문장 `<p>`, 빨간 식 한 줄, 의미 불릿 `<ul class="pts">` 2–3개. 오른쪽 `<div class="fig"><img src="fig/…svg" alt="…"></div>` 그림 한 장.
- 빨간 식은 쪽마다 하나다. `<div class="eq"><div class="eq-tex" data-tex="\textcolor{#840025}{…}"></div><span class="eq-no">(NN.M.K)</span></div>`. 교재의 번호 붙은 식을 기호·첨자·꼴까지 그대로 옮기고 번호도 교재 번호 그대로다.
- 글 속 수식은 `<span data-tex="…"></span>`. 다른 식을 인용하면 뒤에 교재 번호를 괄호로 단다(예 `(11.4.2)`).
- 용어는 처음 나올 때 `<b class="k">한국어 (English)</b>`로 쓴다. 영어는 교재 표기 그대로, 한국어는 국내 일반물리 교과서에서 쓰는 표준 용어다. 지어낸 용어 금지.
- 시뮬레이션이 아직 없으므로 `<p class="next">` 줄은 넣지 않는다.
- 쪽은 한 화면(1440×790과 1288×676)에 스크롤 없이 들어가야 한다. `core/chapter.js`가 창 높이에 맞춰 크기를 맞추지만 글이 길면 넘친다. 넘치면 글을 줄인다.

## 글 기준 (교수·사용자 지적 사항)

- 문장마다 정의, 식의 뜻, 쓰는 조건 중 하나를 싣는다. 메타 문장("이 쪽에서는", "시뮬레이션으로 확인해 보자") 금지.
- 교재 예제 결과를 옮겨 적는 문장("교재 예제 21.1.1에서는 …") 금지.
- 교재에 없는 해석이나 비유를 덧붙이지 않는다. 모든 문장은 `cNN.txt` 줄 번호로 근거를 댈 수 있어야 한다.
- 콜론(:)과 세미콜론(;)을 글에 쓰지 않는다(수식, 코드, 경로는 예외).
- 한국어는 평서문 "~다" 체. 번역투, "~하는 것이다", "~라고 할 수 있다" 같은 군더더기를 쓰지 않는다.

## 그림

- `chapters/chNN/make_figs.py`가 `figkit.py`를 불러 SVG를 만든다(`from figkit import *`, ch13 본보기처럼). 숫자 없는 모양 그림이다. 교재 그림 하나를 골라 본떠 새로 그리고 docstring과 장 메모에 교재 그림 번호를 적는다. 교재 그림을 잘라 쓰지 않는다.
- 색은 figkit 상수만 쓴다. 힘 `FORCE`, 속도 `VEL`, 주요 양 `CRIMSON`, 물체 `LIGHT` 채움. 일반물리 II 색은 전기장 `EFLD`(marker `'e'`), 자기장 `BFLD`(marker `'b'`), 양전하·음전하는 `charge(cx, cy, r, sign, label)`(주황·하늘 채움). 전류·회로·광선은 `INK`. 새 색을 만들지 않는다.
- 글자는 `it()`(크기), `V()`(벡터) 기호를 쓰고 그림 안에 문장을 넣지 않는다. 라벨이 선이나 다른 라벨과 겹치지 않게 한다.
- `figkit.py`가 모자라면 고치지 말고 자기 `make_figs.py` 안에 함수를 둔다.

## 장 메모 형식

`notes/NN_<장 한국어 이름>.md`. 본보기 13_중력.md와 같은 짜임이다.

- 첫 줄 bold 판정 한 문장("쪽 N개를 만들었다. …를 쪽으로 만들고 …는 뺐다.") + 근거는 `cNN.txt` 줄 번호라는 한 문장.
- `## 교재 범위` 표 (module | 제목 | 번호 붙은 식).
- 쪽마다 `## NN-k 제목 (english)` 아래 표 (칸 | 내용 | 근거). 칸은 첫 문장, 빨간 식, 불릿 ①②③, 그림(교재 그림 번호). 근거는 `cNN.txt:줄–줄`.
- 쪽마다 시뮬레이션 표 (장면 | 보일 것 | 조작 | 화면 수치 | 맨 위 식 옆 상수). 시뮬레이션은 만들지 않고 제안만 적는다. "보일 것" 첫 문장은 학생이 화면에서 볼 현상 한 문장이다.
- `## 뺀 것` 쪽으로 만들지 않은 module과 이유 한 줄씩.
- `## 정할 것` 사용자·교수가 고를 것(쪽 더하기·빼기·합치기). 없으면 "없음".
- 콜론·세미콜론 금지. `python3 ~/.claude/skills/korean-prose/scripts/check_ai_tells.py <md>`가 exit 0이어야 한다.

## 점검 (모두 통과해야 끝)

- 미리보기 서버는 이미 떠 있다. `http://127.0.0.1:8823/chapters/chNN/<slug>.html`. 서버를 새로 띄우거나 끄지 않는다.
- `node tools/pagecheck.mjs shots/<에이전트> <url>...` (이 폴더에서 실행) 결과 `issues 0`. 1440×790·1288×676 세로 스크롤, 390 가로 넘침, KaTeX 오류, 빨간 식 줄 개수 1, 그림 로드, 예외를 잰다.
- 1288 캡처(`shots/<에이전트>/chNN_<slug>_1288.png`)를 쪽마다 Read로 직접 열어 그림 겹침, 잘림, 빈 공간, 글 넘침을 본다.
- `python3 tools/pagetext.py <html>... > shots/<에이전트>/text_NN.md` 뒤 같은 한국어 검사기 exit 0.
- `python3 chapters/chNN/make_figs.py`가 오류 없이 돈다.
- 빨간 식과 번호를 `cNN.txt`(필요하면 PDF)와 한 번 더 대조한다.

## 하지 말 것

- 자기 장 폴더 `chapters/chNN/`(맡은 장만), `notes/`, `shots/<에이전트>/` 밖은 쓰지 않는다. 특히 `core/`, `tools/`, `index.html`, `chapters/chapters.json`, `chapters/figkit.py`, 다른 장 폴더, `sims/`는 건드리지 않는다. 목차와 chapters.json은 본체가 합친다.
- 다른 장의 `make_figs.py`를 돌리지 않는다(그 장 그림이 바뀐다).
- git commit, push, 파일 삭제 금지. 패키지 설치 금지.
- Chrome은 pagecheck.mjs가 띄운 것만 쓰고 그 스크립트가 스스로 끈다. `pkill`, `killall` 금지.

## 끝 보고 (짧게)

장마다 표 하나 (파일 | card-title | 빨간 식과 번호 | 근거 줄 | 그림이 본뜬 교재 그림). 그 아래 장의 한국어 이름 제안, pagecheck 결과 줄, 한국어 검사 결과, 정할 것. 겪은 문제가 있으면 한 줄씩.
