---
title: 폴더 구조
lead: 사이트 폴더 안의 폴더와 파일마다 하는 일이다. 굵은 글씨가 자주 여는 곳이다. 표시 없는 것은 열어 볼 일이 거의 없다.
---

## 전체

```tree
sogang-general-physics/
  index.html             목차 (build_index.py가 만든다)
  CLAUDE.md              AI용 작업 규칙서
  README.md              저장소 첫 화면 설명
  package.json           npm test 설정
  .nojekyll              GitHub Pages 설정 파일 (지우지 않는다)
  .gitignore             GitHub에 올리지 않을 것 목록
  chapters/              1–41장 이론 쪽과 시뮬레이션
  core/                  모든 쪽이 같이 쓰는 모양과 프로그램
  assets/cards/          목차 카드 그림
  vendor/katex/          수식 표시 도구 (MIT 라이선스)
  data/                  교재 목차 (영어 장 이름)
  manual/                이 매뉴얼
  tools/                 목차, 점검, zip, 매뉴얼 만드는 도구
  docs/                  만들 때 남긴 조사와 점검 기록
  dist/                  학교 서버용 zip (만들면 생긴다, GitHub에 안 올라감)
  sims/, vendor/three/   예전 3D 화면 (지금 사이트에서 안 쓴다)
```

## chapters/ 장 폴더 하나

5장을 예로 든다.

```tree
chapters/
  chapters.json          장 이름과 장마다 쪽 순서
  figkit.py              그림 그리기 공용 부품 (6장부터 씀)
  ch05/
    index.html           이론 쪽 (장의 첫 쪽)
    third.html           이론 쪽
    law-sim.html         시뮬레이션 쪽 (화면 틀)
    law.js               시뮬레이션 프로그램 (장면, 계산)
    newton.js            계산 모듈 (DOM 없는 계산만)
    newton.test.js       계산 시험
    scenery.js           이 장 시뮬레이션들이 같이 쓰는 그림 부품
    make_figs.py         이론 쪽 그림을 만드는 스크립트
    fig/                 이론 쪽 그림 (SVG)
```

| 파일 이름 꼴 | 종류 | 손으로 고치나 |
|---|---|---|
| `이름.html` | 이론 쪽 | 예 ([이론 쪽 고치기](theory.html)) |
| `이름-sim.html` | 시뮬레이션 쪽 | 범위, 글자 ([시뮬레이션 쪽 고치기](sim.html)) |
| `이름.js` | 시뮬레이션 프로그램, 도우미 | AI에게 ([시뮬레이션 프로그램 읽기](sim-code.html)) |
| `이름.test.js` | 계산 시험 | AI에게 |
| `make_figs.py`, `fig/*.svg` | 그림 | 그림 속 글자만 ([그림](figures.html)) |

## core/ 공용 틀

| 파일 | 하는 일 |
|---|---|
| **`chapter.css`** | 모든 쪽의 모양(글꼴, 색, 크기, 배치) |
| `chapter.js` | 수식 그리기, 창 크기에 맞춘 배율, 방향키 넘김 |
| `simshell.js` | 시뮬레이션 틀(장면과 재생, 화살표, 그래프) |
| `simkit.js` | 색 이름, 숫자 모양, 수식 글 |
| `autorec.js` | 기록 단추(데이터 로거) |
| `theme.css` | 목차 쪽 모양 |
| 나머지(`app.js`, `stage3d.js`, `*3d.js` 등) | 예전 3D 화면용. 손대지 않는다 |

자세한 함수 목록은 [공용 틀 함수 목록](sim-code.html#공용-틀-함수-목록).

::: warn
`core/` 파일 하나를 고치면 114쪽이 한꺼번에 바뀐다. 고친 뒤 여러 장을 [화면 점검](check.html#화면-점검-pagecheck)한다.
:::

## tools/ 도구

| 파일 | 하는 일 |
|---|---|
| `serve.py` | 미리보기 |
| `build_index.py` | 목차 만들기 |
| `cards/shoot.mjs`, `cards/crop.py` | 목차 카드 그림 찍기, 자르기 |
| `check/pagecheck.mjs` | 화면 점검 |
| `check/sweep.mjs` | 조작 점검 |
| `check/check_ai_tells.py`, `check/pagetext.py` | 글 검사 |
| `check/redeq.py` | 빨간 식과 교재 대조 |
| `package.py` | 학교 서버용 zip |
| `build_manual.mjs`, `manual/` | 이 매뉴얼 만들기, 캡처 |
| `make_thumbs.mjs` | 예전 목차 그림용. 지금은 안 쓴다 |

## docs/ 기록

만들 때 남긴 조사와 점검 기록이다. 사이트에는 나오지 않는다. 왜 이렇게 만들었는지 궁금할 때 본다.

| 폴더 | 내용 |
|---|---|
| `17_의도점검/` | 1–20장 시뮬레이션 점검 기록 |
| `18_21–41장_내용조사/` | 21–41장 쪽 구성과 시뮬레이션 계획(장마다 메모) |
| `19_시뮬레이션_조사/` | PhET 같은 기존 시뮬레이션 조사표 |

## GitHub에 올라가지 않는 것

`.gitignore`에 적힌 것은 GitHub Desktop의 바뀐 파일 목록에 나오지 않고 올라가지도 않는다.

| 이름 | 무엇 |
|---|---|
| `node_modules/` | `npm install`로 받은 Playwright 등 |
| `dist/` | 학교 서버용 zip |
| `__pycache__/` | Python이 만드는 임시 파일 |
| `.DS_Store` | Mac이 만드는 폴더 정보 파일 |
