---
title: 장 구성과 목차
lead: 장 이름과 장마다 쪽 순서는 chapters/chapters.json 한 파일에 있다. 목차 index.html은 이 파일과 이론 쪽을 읽어 명령 하나로 다시 만든다. 목차 카드 그림을 다시 찍는 법도 여기 있다.
---

## chapters.json

장마다 이렇게 적혀 있다.

```json
  "5": {
    "ko": "힘과 운동 I",
    "pages": ["index.html", "third.html", "normal.html", "pulley.html"],
    "sims": ["law-sim.html", "contact-sim.html", "elevator-sim.html", "pulley-sim.html"]
  },
```

| 줄 | 뜻 |
|---|---|
| `"5"` | 5장. 폴더 `chapters/ch05/`와 짝이다 |
| `"ko"` | 목차에 나오는 한국어 장 이름. 영어 이름은 `data/textbook_toc.json`(교재 목차)에서 자동으로 붙는다 |
| `"pages"` | 이론 쪽 파일. 목차 카드가 이 순서로 놓인다 |
| `"sims"` | 시뮬레이션 파일. 순서는 목차에 쓰이지 않지만 이론 쪽 순서와 맞춰 둔다 |

::: danger
- 장 폴더 안의 html 파일 전부가 `pages`나 `sims` 둘 중 한 곳에 꼭 한 번 있어야 한다. 빠지거나 남으면 목차 만들기가 멈춘다
- 파일 모양(장마다 네 줄, 목록은 한 줄)을 지킨다. 한 줄 배열을 여러 줄로 풀지 않는다
- 12장처럼 아직 쪽이 없는 장은 적지 않는다. 적힌 장만 목차에 나온다
:::

## 장 이름 바꾸기

`"ko"`의 따옴표 안 글만 바꾸고 목차를 다시 만든다.

```json
    "ko": "힘과 운동 I",
```

영어 장 이름은 교재 목차 그대로라 바꾸지 않는다.

## 카드 순서 바꾸기

`"pages"` 안의 파일 이름 순서를 바꾼다.

```json
    "pages": ["index.html", "normal.html", "third.html", "pulley.html"],
```

| 지킬 것 | 예 |
|---|---|
| 이름마다 큰따옴표로 감싼다 | `"third.html"` |
| 이름 사이에 쉼표 | `"index.html", "third.html"` |
| 마지막 이름 뒤에는 쉼표가 없다 | `"pulley.html"]` |
| `index.html`은 늘 맨 앞 | 장의 첫 쪽이다 |

::: warn
쪽의 "다음 →" 링크는 저절로 바뀌지 않는다. 순서를 바꿨으면 시뮬레이션 쪽마다 `<p class="next">`의 `href`와 글을 새 순서에 맞게 손으로 고친다. 장의 마지막 시뮬레이션 쪽에는 다음 링크가 없다.
:::

## 목차 다시 만들기 (build_index.py)

장 이름, 카드 이름(`card-title`), 쪽 순서를 바꾼 뒤에는 목차를 다시 만든다.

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

```output
index.html written: 1장 1쪽, 2장 2쪽, 3장 3쪽, 4장 3쪽, 5장 4쪽, 6장 3쪽, 7장 2쪽, 8장 3쪽, 9장 3쪽, 10장 2쪽, 11장 1쪽, 13장 1쪽, 14장 4쪽, … 41장 3쪽
```

::: ok
이 한 줄이 나오면 `index.html`이 새로 써졌다. 미리보기에서 목차를 새로고침해 확인한다.
:::

`build_index.py`가 하는 일은 이렇다.

::: steps
1. `chapters/chapters.json`을 읽는다
2. 장마다 폴더의 html 파일이 `pages`와 `sims`를 합친 것과 같은지 확인한다
3. 이론 쪽마다 `card-title`과 짝 카드 그림(`assets/cards/chNN-<이름>.webp`)이 있는지 확인한다
4. `data/textbook_toc.json`에서 영어 장 이름을 붙인다
5. `index.html`을 통째로 새로 쓴다
:::

### 멈출 때 나오는 글

| 마지막 줄 | 까닭 | 고치는 법 |
|---|---|---|
| `AssertionError: …/chapters/ch05: pages in chapters.json differ from the folder` | 5장 폴더의 html과 json 목록이 다르다 | 파일을 더했으면 json에 넣고 지웠으면 json에서 뺀다. 파일 이름 철자를 비교한다 |
| `json.decoder.JSONDecodeError: Expecting ',' delimiter: line 24 column 42` | json의 따옴표나 쉼표가 틀렸다 | json 파일 24째 줄 42째 글자 근처를 본다(<kbd>Ctrl</kbd>+<kbd>G</kbd>로 줄 이동) |
| `AssertionError: …/third.html: no card-title` | 이론 쪽 맨 위에 `<meta name="card-title" …>`이 없다 | [이론 쪽 고치기 예제 6](theory.html#예제-6.-쪽-제목과-목차-카드-이름-바꾸기)대로 넣는다 |
| `AssertionError: assets/cards/ch05-third.webp: no card picture` | 그 쪽의 카드 그림이 없다 | 아래 "카드 그림 다시 찍기"를 한다 |

오류가 나면 터미널에 여러 줄이 나오는데 **맨 아래 줄**이 까닭이다.

## 카드 그림 다시 찍기

목차 카드 그림(`assets/cards/*.webp`, 480×480 px)은 짝 시뮬레이션 장면을 자동으로 찍어 정사각형으로 자른 것이다. 시뮬레이션 장면을 바꿨거나 새 쪽을 더했을 때 다시 찍는다.

필요한 것 [Node.js, Playwright, Pillow](install.html#가끔-쓰는-프로그램).

::: steps
1. 미리보기를 8800번으로 켠다(다른 번호면 찍기 프로그램이 쪽을 못 찾는다)
2. **+**로 새 터미널을 열고 찍는다. 이름 일부를 주면 그 쪽만 찍는다

    ```text
    node tools/cards/shoot.mjs ch05-third
    ```

    ```output
    1 shots
    ```

    이름을 빼면 114쪽 전부를 찍는다(2–3분)

3. 정사각형으로 잘라 `assets/cards/`에 저장한다

    :::: tabs
    ::: {.tab os=Windows}
    ```text
    py tools/cards/crop.py
    ```
    :::
    ::: {.tab os=Mac}
    ```text
    python3 tools/cards/crop.py
    ```
    :::
    ::::

4. 목차를 다시 만든다(`build_index.py`)
5. 목차를 새로고침해 카드 그림을 본다
:::

| 찍는 방법 | 자세히 |
|---|---|
| 찍는 곳 | 짝 시뮬레이션의 장면(`#scene`). 측정값 카드는 숨긴다 |
| 움직이는 시뮬레이션 | ▶를 눌러 2초 뒤 멈추고 찍는다 |
| 자르기 | 장면 안 그림이 있는 곳의 가운데를 기준으로 정사각형 |
| 예외 | 6장 원운동(`ch06-circular`), 24장 퍼텐셜 에너지(`ch24-potential-energy`)는 처음 장면이 비어 있어 이론 쪽 그림을 여백을 두고 넣는다 |
| 중간 파일 | 찍은 원본은 임시 폴더 `/tmp/thumbraw/`(Windows는 `C:\tmp\thumbraw\`)에 생긴다. `crop.py`는 그 폴더의 그림을 모두 자르니 예전 원본이 남아 있으면 지운 뒤 찍는다 |

::: info
카드 이름 글자는 그림에 들어 있지 않다. 이름은 `card-title`에서 오고 목차 html이 그림 아래에 붙인다. 이름만 바꿀 때는 그림을 다시 찍지 않아도 된다. 카드의 **시뮬레이션** 단추는 이론 쪽 맨 아래 "다음 →" 링크가 `sims`에 적힌 파일을 가리킬 때만 생긴다.
:::

## 새 장 더하기

예를 들어 12장(평형과 탄성)을 처음 더한다면

::: steps
1. 폴더 `chapters/ch12/`를 만든다
2. 이론 쪽(`index.html`)과 시뮬레이션 쪽을 만든다([새 쪽과 새 시뮬레이션 더하기](new-page.html))
3. `chapters.json`의 11장과 13장 사이에 넣는다. 앞 장 블록 끝 `},` 뒤에 붙인다

    ```json
      "12": {
        "ko": "평형과 탄성",
        "pages": ["index.html"],
        "sims": ["balance-sim.html"]
      },
    ```

4. 카드 그림을 찍고 목차를 다시 만든다
5. 11장 마지막 시뮬레이션 쪽에는 다음 링크가 없다. 장을 넘어가는 링크는 두지 않는 것이 지금 규칙이라 그대로 둔다
:::
