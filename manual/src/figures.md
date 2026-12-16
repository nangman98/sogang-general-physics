---
title: 그림 고치고 만들기
lead: 이론 쪽 오른쪽 그림은 장 폴더 fig/의 SVG 파일이다. 그림 속 글자만 고치기, 다른 그림 파일로 바꾸기, 같은 모양으로 새로 그리기 세 가지를 다룬다.
---

## 그림 파일이 있는 곳

```tree
chapters/ch05/
├── index.html          ← <img src="fig/f1_fbd.svg"> 로 그림을 부른다
├── make_figs.py        ← 이 장 그림을 그리는 Python 프로그램
└── fig/
    ├── f1_fbd.svg      ← 자유물체도
    ├── f2_normal.svg
    ├── f3_pulley.svg
    └── f3_third.svg
```

이론 쪽 html에서는 이렇게 부른다.

```html
<div class="fig"><img src="fig/f1_fbd.svg" alt="마찰 없는 바닥에서 힘 F로 끌리는 상자의 자유물체도, 수직항력 F_N과 중력 F_g, 가속도 a"></div>
```

| 부분 | 뜻 |
|---|---|
| `src="fig/f1_fbd.svg"` | 그림 파일 위치(같은 장 폴더 기준) |
| `alt="…"` | 그림 설명. 화면 읽기 프로그램이 읽고 그림이 안 열릴 때 대신 나온다 |

## 그림 그리는 규칙

| 규칙 | 자세히 |
|---|---|
| 교재 그림을 쓰지 않는다 | 출판사 저작물이다. 교재 그림을 본떠 다시 그린 그림도 쓰지 않는다 |
| 사진은 퍼블릭 도메인이나 CC0만 | 출처 표시 의무가 있는 CC BY, CC BY-SA는 쓰지 않는다. 화면에 출처를 적지 않기 때문이다 |
| 출처는 저장소에만 적는다 | 1장은 `chapters/ch01/img/credits.json`에 파일 이름, 원본 주소, 작가, 라이선스를 적었다. 사진을 새로 넣으면 그 장 폴더에 같은 꼴로 적는다 |
| 숫자 없는 모양 그림 | 값은 시뮬레이션에서 재고 그림은 개념만 보인다 |
| 색은 물리량마다 정해진 색 | 힘 #D55E00, 속도 #0072B2, 가속도 #CC79A7, 전기장 #009E73, 자기장 #CC79A7, 양전하 #E69F00 채움, 음전하 #56B4E9 채움([색과 글꼴](style.html)) |
| 기호는 기울인 Times 글꼴 | 벡터는 굵은 기울임, 크기는 기울임 |
| 한 장 | 이론 쪽마다 그림 한 장 |

## 방법 1. 그림 속 글자만 고치기

SVG는 글로 된 그림 파일이라 VS Code로 열어 글자를 고칠 수 있다.

::: steps
1. <kbd>Ctrl</kbd>+<kbd>P</kbd>로 `ch05/fig/f1_fbd.svg`를 연다. 한 줄로 길게 적혀 있다
2. <kbd>Ctrl</kbd>+<kbd>F</kbd>로 고칠 글자를 찾는다

    ```xml
    <text x="220.0" y="222" text-anchor="middle" fill="#555555" font-size="13">마찰 없는 바닥</text>
    ```

3. `>`와 `</text>` 사이 글만 고친다
4. 저장하고 이론 쪽을 새로고침한다
:::

::: warn
이렇게 고친 것은 그 장의 `make_figs.py`를 다시 돌리면 사라진다. `make_figs.py`에도 같은 글이 있으니 둘 다 고쳐 두거나 방법 3으로 고친다.
:::

기호 글자(*F*, *a*)는 `<tspan font-family="Times New Roman, …" font-style="italic">F</tspan>`처럼 감싸여 있다. `>F<`의 F만 바꾼다.

## 방법 2. 다른 그림 파일로 바꾸기

::: steps
1. 새 그림 파일을 그 장의 `fig/` 폴더에 넣는다. 이름은 영어 소문자, 숫자, `_`, `-`만 쓴다. 예 `f1_fbd_new.svg`
2. 이론 쪽 html의 `src="fig/…"`를 새 파일 이름으로 바꾼다
3. `alt="…"`를 새 그림 내용에 맞게 한 문장으로 고친다
4. 저장하고 새로고침한다. 그림이 안 나오면 파일 이름의 철자와 대소문자를 본다
:::

| 그림 형식 | 쓸 때 |
|---|---|
| SVG | 선 그림. 크게 해도 깨지지 않아 가장 좋다. PowerPoint, Illustrator, Inkscape, draw.io에서 "SVG로 내보내기" |
| PNG | 선 그림을 SVG로 못 만들 때. 가로 1200 px 이상으로 만든다 |
| JPG, WebP | 사진 |

그림 칸은 화면 오른쪽 절반이고 높이는 창 높이의 60%까지다. 가로가 조금 긴 그림(가로:세로 = 4:3–3:2)이 잘 맞는다. 세로로 긴 그림은 작아 보인다.

::: danger
인터넷에서 찾은 그림을 라이선스 확인 없이 넣지 않는다. Wikimedia Commons(<https://commons.wikimedia.org>)에서 찾으면 각 그림 쪽 아래 **Licensing**에 "public domain" 또는 "CC0"가 있는지 본다.
:::

## 방법 3. 같은 모양으로 새로 그리기 (make_figs.py)

사이트의 그림은 사람이 그린 것이 아니라 장마다 있는 `make_figs.py`가 Python 코드로 그렸다. 같은 선 굵기, 화살촉, 글꼴로 그리려면 이 파일을 고쳐 다시 돌린다.

`chapters/ch05/make_figs.py`에서 그림 1을 그리는 부분이다.

```python
# 1. 자유물체도: 마찰 없는 바닥에서 끌리는 상자
b = [floor(20, 420, 200, '마찰 없는 바닥'), box(170, 140, 80, 60),
     f'<circle cx="210" cy="170" r="4" fill="{INK}"/>',
     line(210, 170, 330, 170), text(338, 175, F('F'), 'start', FORCE, 18),
     line(210, 170, 210, 70), text(220, 78, F('F', 'N'), 'start', FORCE, 18),
     line(210, 170, 210, 270), text(220, 268, F('F', 'g'), 'start', FORCE, 18),
     line(150, 110, 230, 110, ACC, 2.5, 'acc'), text(140, 115, F('a'), 'end', ACC, 18)]
svg('f1_fbd', 440, 290, ''.join(b))
```

| 조각 | 뜻 |
|---|---|
| `floor(20, 420, 200, '마찰 없는 바닥')` | x 20–420, 높이 y 200에 바닥 선과 그 아래 글 |
| `box(170, 140, 80, 60)` | 왼쪽 위 (170, 140), 폭 80, 높이 60인 회색 상자 |
| `line(210, 170, 330, 170)` | (210, 170)에서 (330, 170)까지 화살표. 색을 안 주면 힘 색 |
| `text(338, 175, F('F'), 'start', FORCE, 18)` | (338, 175)에 굵은 기울임 *F*, 왼쪽 맞춤, 힘 색, 18 px |
| `F('F', 'N')` | 벡터 기호 *F* 에 아래첨자 N |
| `svg('f1_fbd', 440, 290, …)` | 폭 440, 높이 290의 `fig/f1_fbd.svg`로 저장 |

좌표는 왼쪽 위가 (0, 0)이고 오른쪽과 아래로 커진다.

**다시 그리기** 고친 장 하나만 돌린다.

:::: tabs
::: {.tab os=Windows}
```text
py chapters/ch05/make_figs.py
```
:::
::: {.tab os=Mac}
```text
python3 chapters/ch05/make_figs.py
```
:::
::::

```output
f1_fbd 440 290
f2_normal 400 300
f3_third 580 260
f3_pulley 520 360
```

그림 이름과 크기가 한 줄씩 나오면 `fig/`의 SVG가 새로 써진 것이다. 이론 쪽을 새로고침해 본다.

::: danger
고치지 않은 다른 장의 `make_figs.py`는 돌리지 않는다. 6장부터는 공용 부품 `chapters/figkit.py`를 같이 쓰는데, 그 부품이 그동안 조금씩 바뀌어서 예전 장을 다시 돌리면 이미 검토받은 그림의 모양이 달라진다.
:::

GitHub Desktop의 Changes에서 고친 장의 SVG만 바뀌었는지 확인한다. 다른 장 그림이 바뀌었으면 그 파일을 **Discard changes**로 되돌린다.

### figkit.py 부품 목록

6장부터의 `make_figs.py`는 `chapters/figkit.py`를 불러 쓴다(2–5장은 파일 안에 같은 부품을 따로 두었다).

| 부품 | 그리는 것 |
|---|---|
| `svg(out, name, w, h, body)` | SVG 파일 저장(화살촉 정의 포함) |
| `line(x1, y1, x2, y2, c, w, m, dash)` | 선. `m`에 `'f'`, `'v'`, `'a'`, `'e'`, `'b'` 등을 주면 그 색 화살촉 |
| `text(x, y, s, anchor, c, size, weight)` | 글자 |
| `V(name, sub)` | 벡터 기호(굵은 기울임 + 아래첨자) |
| `it(name, sub)` | 크기 기호(기울임 + 아래첨자) |
| `box(x, y, w, h, fill)` | 사각형 물체 |
| `circle`, `dot`, `poly`, `arc` | 원, 점, 꺾은선, 호 |
| `axes(x0, y0, x1, y1, xl, yl)` | 좌표축과 축 이름 |
| `spring(x0, x1, y, coils, amp)` | 용수철 |
| `charge(cx, cy, r, sign, label)` | 양전하(주황 채움), 음전하(하늘 채움) |

색 이름은 `FORCE`, `VEL`, `ACC`, `CRIMSON`, `EFLD`(전기장), `BFLD`(자기장), `QPOS`, `QNEG`, `INK`, `GRAY`다.

### 새 그림 더하기

같은 장 `make_figs.py` 맨 아래에 비슷한 그림 하나를 복사해 붙이고 이름(`svg('f5_new', …)`)과 좌표를 바꾼 뒤 그 장만 다시 돌린다. 모양을 잡기까지 좌표를 여러 번 고쳐야 해서 [AI 도구로 고치기](ai.html)에 맡기는 편이 빠르다.

```text
5장 이론 쪽 그림 f1_fbd.svg에 마찰력 화살표를 더해 줘.
그림은 chapters/ch05/make_figs.py를 고쳐 그 장만 다시 그리고 다른 장 그림은 건드리지 마.
```

## 확인 목록

- [ ] 그림이 나오고 깨지지 않는다
- [ ] 이론 쪽에 세로 스크롤바가 생기지 않았다
- [ ] 색이 물리량 색 규칙을 따른다
- [ ] `alt` 글이 새 그림과 맞다
- [ ] 다른 장 그림이 바뀌지 않았다(GitHub Desktop Changes)
- [ ] 사진이면 라이선스가 퍼블릭 도메인이나 CC0이고 출처를 저장소에 적었다
