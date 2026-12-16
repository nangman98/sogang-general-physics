---
title: 이 매뉴얼 고치기
lead: 이 매뉴얼은 manual/src 폴더의 원고(md 파일)에서 웹 쪽과 PDF를 함께 만든다. 원고 하나를 고치고 명령 하나를 돌리면 웹과 PDF가 같이 바뀐다. 사이트 구조나 작업 방법이 바뀌면 매뉴얼도 함께 고친다.
---

## 파일이 있는 곳

```tree
manual/
  src/                   ← 원고. 사람이 고치는 곳은 여기뿐이다
    nav.json             ← 쪽 순서와 묶음 (왼쪽 차례)
    index.md             ← 처음 읽는 분께
    install.md …         ← 쪽마다 md 하나
  assets/
    manual.css           ← 웹 매뉴얼 모양
    manual.js            ← 검색, 탭, 복사 단추
    search-index.js      ← 검색 자료 (자동)
  img/                   ← 그림 (사이트 캡처는 자동, 프로그램 캡처는 사람이)
  index.html, install.html …   ← 웹 쪽 (자동)
  관리_매뉴얼.pdf         ← 모든 쪽 (자동)
  설치_안내.pdf           ← 학교 서버 설치 안내 쪽만 (자동)
tools/
  build_manual.mjs       ← 매뉴얼 만들기
  manual/print.css       ← PDF 모양
  manual/shots.mjs       ← 사이트 캡처 다시 찍기
```

::: danger
`manual/*.html`, `manual/*.pdf`, `search-index.js`는 손으로 고치지 않는다. 다음에 만들 때 원고대로 덮어쓴다.
:::

## 매뉴얼 만들기

필요한 것 [Node.js](install.html#node.js), [pandoc](install.html#pandoc), PDF까지 만들 때 [Playwright](install.html#playwright).

웹 쪽만(몇 초)

```text
node tools/build_manual.mjs --web
```

```output
웹 매뉴얼 27쪽  manual/index.html
```

웹 쪽과 PDF 두 권(1분쯤)

```text
node tools/build_manual.mjs
```

```output
웹 매뉴얼 27쪽  manual/index.html
manual/관리_매뉴얼.pdf
manual/설치_안내.pdf
```

만든 뒤 `manual/index.html`을 두 번 눌러 브라우저로 본다. 매뉴얼은 미리보기 없이 파일로 열어도 된다.

### 멈출 때 나오는 글

만들기 전에 링크를 모두 확인한다. 틀린 곳이 있으면 아무것도 만들지 않고 멈춘다.

| 나오는 글 | 뜻 |
|---|---|
| `theory.md  check.html#화면-점검 의 #화면-점검 가 없다` | 그 쪽에 그런 제목이 없다. 제목 글과 링크의 `#` 뒤를 맞춘다([쪽 안 위치 링크](#쪽-안-위치-링크)) |
| `sim.md  foo.html 쪽이 없다` | `nav.json`에 없는 쪽으로 가는 링크 |
| `tour.md  그림 img/x.webp 가 없다` | 그림 파일이 없다 |
| `theory.md  ../chapters/ch05/x.html 파일이 없다` | 사이트 파일 링크가 틀렸다 |
| `manual/src/x.md 맨 위에 title 이 없다` | 원고 맨 위 `---` 사이에 `title:` 줄이 없다 |
| `pandoc: … not found` 또는 `spawnSync pandoc ENOENT` | pandoc이 깔리지 않았다 |
| `KaTeX parse error …` | 원고 안 `data-tex="…"` 수식이 틀렸다 |

## 원고 쓰는 법

원고는 마크다운(Markdown) 글이다. 맨 위에 쪽 제목과 머리글을 적는다.

```text
---
title: 이 매뉴얼 고치기
lead: 쪽 맨 위에 크게 나오는 두세 문장.
---

## 큰 제목

글. **굵게**, `파일이나 명령`, [다른 쪽 링크](check.html).

### 작은 제목
```

`##` 제목은 왼쪽 차례 밑과 오른쪽 "이 쪽의 차례"에 나오고 검색 단위가 된다. `###`는 오른쪽 차례에만 나온다.

### 이 매뉴얼만의 꾸밈

| 쓰는 법 | 나오는 것 |
|---|---|
| `::: steps` … `:::` 사이에 `1.` 목록 | 번호 동그라미 단계 |
| `::: info` / `::: ok` / `::: warn` / `::: danger` | 알아 두기 / 이렇게 되면 성공 / 주의 / 하지 말 것 상자 |
| `:::: tabs` 안에 `::: {.tab os=Windows}`, `::: {.tab os=Mac}` | Windows·Mac 탭. PDF에는 차례로 나온다 |
| 코드 상자 언어 `text` | 회색 "입력" 상자와 복사 단추 |
| 코드 상자 언어 `output` | 검은 "나오는 화면" 상자 |
| 코드 상자 언어 `tree` | 폴더 모양 상자 |
| 코드 상자 언어 `html`, `js`, `css`, `json`, `python`, `xml` | 색이 칠해진 코드 |
| `<kbd>Ctrl</kbd>` | 키 모양 |
| `<span data-tex="F = ma"></span>` | 수식 (만들 때 미리 그린다) |
| `<span class="sw" style="background:#0072B2"></span>` | 색 견본 네모 |
| `![설명](img/x.webp)` | 그림과 그 아래 설명. 웹에서 누르면 크게 보인다 |
| `<!-- PAGEMAP -->` | `pages.md`에서만. 쪽과 파일 목록 표로 바뀐다 |

예를 들어 Windows·Mac 탭 안에 입력 상자를 넣으면

````text
:::: tabs
::: {.tab os=Windows}
```text
py tools/serve.py
```
:::
::: {.tab os=Mac}
```text
python3 tools/serve.py
```
:::
::::
````

단계 목록 안에 코드 상자를 넣을 때는 코드 상자를 네 칸 들여 쓴다. 들여 쓰지 않으면 번호가 1부터 다시 시작한다.

### 쪽 안 위치 링크

제목마다 주소(`#…`)가 저절로 붙는다. 띄어쓰기는 `-`로 바뀌고 괄호와 쉼표 같은 문장 부호는 빠진다. 마침표는 남는다.

| 제목 | 링크 |
|---|---|
| `## 화면 점검 (pagecheck)` | `check.html#화면-점검-pagecheck` |
| `## 예제 6. 쪽 제목과 목차 카드 이름 바꾸기` | `theory.html#예제-6.-쪽-제목과-목차-카드-이름-바꾸기` |
| `### Node.js` | `install.html#node.js` (영어는 소문자) |

제목을 바꾸면 그 제목으로 오는 링크도 고쳐야 한다. 만들 때 멈추므로 빠뜨릴 걱정은 없다.

## 쪽 더하기, 순서 바꾸기

::: steps
1. `manual/src/`에 새 원고(`예-new.md`)를 만든다. 파일 이름은 영어 소문자와 `-`
2. `manual/src/nav.json`의 알맞은 묶음 `pages`에 파일 이름(`.md` 없이)을 넣는다

    ```json
      { "group": "고치기", "pages": ["find", "theory", "math", "new", "sim"] },
    ```

3. 매뉴얼을 다시 만든다
:::

쪽을 지울 때는 원고를 지우고 `nav.json`에서 뺀다. 그 쪽으로 가는 링크가 남아 있으면 만들 때 알려 준다.

## 그림

| 그림 | 만드는 법 |
|---|---|
| 사이트 화면 캡처(`index.webp`, `sim.webp` 등) | `node tools/manual/shots.mjs`로 자동. 주황 번호와 테두리도 자동으로 얹는다 |
| 이 매뉴얼 화면(`manual-web.webp`) | 웹 쪽을 만든 뒤 `node tools/manual/shots.mjs manual-web` |
| 프로그램 화면(VS Code, GitHub Desktop, GitHub 웹) | 사람이 찍어 `manual/img/tools/`에 넣는다 |

사이트 모양을 바꿨으면 캡처를 다시 찍는다. 이름을 주면 그것만 찍는다.

```text
node tools/manual/shots.mjs sim bar
```

```output
manual/img/sim.webp
manual/img/bar.webp
```

프로그램 화면을 찍을 때 지킬 것

- 창 하나만 찍는다(Windows <kbd>Alt</kbd>+<kbd>PrtSc</kbd>, Mac <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>4</kbd> 뒤 <kbd>Space</kbd>)
- 개인 메일, 다른 저장소 이름, 알림처럼 남이 보면 안 되는 것은 가리고 넣는다
- 가리킬 곳은 주황(#E69F00) 테두리와 번호로 표시하고 그림 설명에 번호마다 무엇인지 적는다

## 고친 뒤

- [ ] 원고 글을 [글 검사](check.html#글-검사)에 넣어 통과한다(`py tools/check/check_ai_tells.py manual/src/고친파일.md`)
- [ ] `node tools/build_manual.mjs`가 멈추지 않고 끝난다
- [ ] `manual/index.html`을 열어 고친 쪽, 검색, 탭을 본다
- [ ] PDF를 열어 고친 쪽이 잘리지 않았는지 본다
- [ ] 원고와 만든 파일(웹 쪽, PDF)을 함께 커밋한다
