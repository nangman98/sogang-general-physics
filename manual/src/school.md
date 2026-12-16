---
title: 학교 서버용 파일 만들기
lead: 학교 웹 서버는 GitHub와 따로 움직인다. 고친 내용을 학교 서버에도 반영하려면 정리본 zip을 새로 만들어 서버 담당자에게 보낸다. 명령 하나면 된다.
---

## 언제 만드나

| 이럴 때 | 할 일 |
|---|---|
| 처음 학교 서버에 올릴 때 | zip을 만들어 서버 담당자에게 보낸다. 설치 안내 PDF가 함께 들어 있다 |
| 사이트를 고쳐 GitHub에 올린 뒤 학교 서버도 바꿀 때 | 새 zip을 만들어 보낸다. "새 판으로 바꿔 달라"고 적는다 |
| 학기 시작 전 | 마지막으로 고친 것이 학교 서버에 들어갔는지 보고 아니면 새 zip을 보낸다 |

## 만들기

필요한 것 [Python](install.html#python). 매뉴얼을 고쳤으면 먼저 [매뉴얼 만들기](this-manual.html#매뉴얼-만들기)로 웹 매뉴얼과 PDF를 다시 만든다.

::: steps
1. VS Code 터미널(미리보기가 켜져 있으면 **+**로 새 터미널)에서 입력한다

    :::: tabs
    ::: {.tab os=Windows}
    ```text
    py tools/package.py
    ```
    :::
    ::: {.tab os=Mac}
    ```text
    python3 tools/package.py
    ```
    :::
    ::::

2. 이렇게 나오면 끝이다(숫자와 날짜는 다르다)

    ```output
    dist/sogang-physics-sim-20261216/site  사이트 파일 727개, 6.6 MB
    manual  웹 매뉴얼 27쪽, 관리_매뉴얼.pdf, 설치_안내.pdf
    dist/sogang-physics-sim-20261216.zip  12.0 MB
    ```

3. 사이트 폴더 안 `dist` 폴더에 zip과 같은 이름의 폴더가 생긴다. VS Code 탐색기에서 `dist`를 오른쪽 클릭 → **Reveal in File Explorer**(Mac은 **Reveal in Finder**)로 연다
:::

::: info
`dist` 폴더는 GitHub에 올라가지 않는다(`.gitignore`에 적혀 있다). GitHub Desktop의 바뀐 파일 목록에도 나오지 않는다.
:::

## zip 안에 든 것

```tree
sogang-physics-sim-20261216/
  읽어보세요.txt         ← 무엇이 어디 있는지 짧게
  site/                  ← 학교 서버에 올릴 것 (이 폴더 안의 내용 전부)
    index.html           ← 첫 화면 (목차)
    chapters/            ← 1–41장 이론 쪽과 시뮬레이션
    core/                ← 공통 모양과 프로그램
    vendor/katex/        ← 수식 표시 도구
    assets/cards/        ← 목차 카드 그림
  manual/                ← 서버에 올리지 않는다
    index.html           ← 이 매뉴얼 (두 번 눌러 연다)
    관리_매뉴얼.pdf       ← 이 매뉴얼의 PDF
    설치_안내.pdf         ← 서버 담당자용
    assets/, img/        ← 매뉴얼 모양과 그림
```

| 넣는 것 | 빼는 것 (서버에 필요 없음) |
|---|---|
| 목차, 이론 쪽, 시뮬레이션, 그림 | 계산 시험(`*.test.js`), 그림 만드는 스크립트(`*.py`) |
| 공용 틀 중 쓰는 파일 | 예전 3D 화면(`sims/`), 문서(`docs/`), 점검 도구(`tools/`) |
| 수식 도구, 카드 그림 | 매뉴얼 원고(`manual/src/`) |

만드는 동안 `site/` 안의 쪽이 없는 파일을 가리키면 멈추고 그 파일을 알려 준다. 사이트가 깨진 채로 학교 서버에 가는 일을 막는다.

## 보내기 전에 확인

::: steps
1. zip을 풀어 `manual/index.html`을 두 번 눌러 매뉴얼이 열리는지 본다
2. `site` 폴더에서 미리보기를 켜고 몇 쪽을 열어 본다

    :::: tabs
    ::: {.tab os=Windows}
    ```text
    cd dist/sogang-physics-sim-20261216/site
    py -m http.server 8801 --bind 127.0.0.1
    ```
    :::
    ::: {.tab os=Mac}
    ```text
    cd dist/sogang-physics-sim-20261216/site
    python3 -m http.server 8801 --bind 127.0.0.1
    ```
    :::
    ::::

    브라우저에서 `http://127.0.0.1:8801/`을 연다. 다 보면 <kbd>Ctrl</kbd>+<kbd>C</kbd>로 끄고 `cd ../../..`로 사이트 폴더 맨 위로 돌아온다

3. zip 파일을 서버 담당자에게 보낸다. 메일에 붙이기에 크면 학교 드라이브 링크로 보낸다
:::

## 서버 담당자에게 보내는 글 예

```text
제목  일반물리 시뮬레이션 사이트 새 판 (2026-12-16)

안녕하세요. 물리학과 일반물리 시뮬레이션 사이트 새 판을 보냅니다.
zip을 풀면 site 폴더가 있습니다. 서버의 지금 사이트 폴더 안 파일을 모두 지우고
site 폴더 안의 내용 전부를 넣어 주세요. 자세한 방법은 manual/설치_안내.pdf 4절에 있습니다.
바꾼 뒤 목차에서 카드 하나를 눌러 수식과 시뮬레이션이 나오는지 봐 주시면 됩니다.
```

처음 설치를 부탁할 때는 "manual/설치_안내.pdf대로 설치해 주세요. 올릴 위치는 ○○입니다"라고 적는다. 서버 담당자가 보는 설치 안내 전체는 [학교 서버 설치 안내](server-install.html)와 같다.
