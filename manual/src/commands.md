---
title: 명령 모음
lead: 이 매뉴얼에 나오는 명령을 한곳에 모았다. 모두 VS Code 터미널에서 사이트 폴더 맨 위에 서서 입력한다. Windows는 py, Mac은 python3으로 시작하는 것만 다르다.
---

## 매일 쓰는 것

:::: tabs
::: {.tab os=Windows}
```text
py tools/serve.py
```
미리보기 켜기. 브라우저로 `http://127.0.0.1:8800/`. 끄기는 그 터미널에서 <kbd>Ctrl</kbd>+<kbd>C</kbd>

```text
py tools/build_index.py
```
목차(`index.html`) 다시 만들기
:::
::: {.tab os=Mac}
```text
python3 tools/serve.py
```
미리보기 켜기. 브라우저로 `http://127.0.0.1:8800/`. 끄기는 그 터미널에서 <kbd>Ctrl</kbd>+<kbd>C</kbd>

```text
python3 tools/build_index.py
```
목차(`index.html`) 다시 만들기
:::
::::

## 전체 표

| 하는 일 | Windows | Mac | 자세히 |
|---|---|---|---|
| 미리보기 켜기 | `py tools/serve.py` | `python3 tools/serve.py` | [미리보기](preview.html) |
| 다른 번호로 켜기 | `py tools/serve.py 8801` | `python3 tools/serve.py 8801` | [미리보기](preview.html#이미-켜져-있다고-나올-때) |
| 목차 다시 만들기 | `py tools/build_index.py` | `python3 tools/build_index.py` | [장 구성과 목차](toc.html) |
| 카드 그림 찍기 (미리보기 8800) | `node tools/cards/shoot.mjs ch05-third` | 같음 | [카드 그림](toc.html#카드-그림-다시-찍기) |
| 카드 그림 자르기 | `py tools/cards/crop.py` | `python3 tools/cards/crop.py` | 같은 곳 |
| 한 장 그림 다시 그리기 | `py chapters/ch05/make_figs.py` | `python3 chapters/ch05/make_figs.py` | [그림](figures.html) |
| 계산 시험 전부 | `npm test` | 같음 | [점검하기](check.html#계산-시험-npm-test) |
| 계산 시험 한 파일 | `node --test chapters/ch02/kinematics.test.js` | 같음 | 같은 곳 |
| Chrome 위치 알려 주기 | `$env:CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe"` | 필요 없음 | [화면 점검](check.html#처음-한-번-chrome-위치-알려-주기) |
| 화면 점검 | `node tools/check/pagecheck.mjs ../check-out 주소…` | 같음 | [화면 점검](check.html#화면-점검-pagecheck) |
| 조작 점검 | `node tools/check/sweep.mjs ../check-out 주소…` | 같음 | [조작 점검](check.html#조작-점검-sweep) |
| 글 검사 | `py tools/check/check_ai_tells.py 파일…` | `python3 tools/check/check_ai_tells.py 파일…` | [글 검사](check.html#글-검사) |
| 빨간 식 대조 | `py tools/check/redeq.py . 교재글폴더 05` | `python3 tools/check/redeq.py . 교재글폴더 05` | [교재 대조](check.html#교재-식과-빨간-식-대조-redeq.py) |
| 학교 서버용 zip | `py tools/package.py` | `python3 tools/package.py` | [학교 서버용 파일](school.html) |
| 매뉴얼 웹 쪽만 | `node tools/build_manual.mjs --web` | 같음 | [이 매뉴얼 고치기](this-manual.html#매뉴얼-만들기) |
| 매뉴얼 웹 쪽과 PDF | `node tools/build_manual.mjs` | 같음 | 같은 곳 |
| 매뉴얼 캡처 다시 찍기 | `node tools/manual/shots.mjs` | 같음 | [이 매뉴얼 고치기](this-manual.html#그림) |
| Claude Code 켜기 | `claude` | 같음 | [AI 도구로 고치기](ai.html) |

## 처음 한 번만

| 하는 일 | Windows | Mac |
|---|---|---|
| 깔린 판 확인 | `py --version`, `node --version`, `pandoc --version` | `python3 --version`, `node --version`, `pandoc --version` |
| Playwright 받기 | `npm install --no-save playwright` 뒤 `npx playwright install chromium` | 같음 |
| Pillow 받기 | `py -m pip install pillow` | `python3 -m pip install pillow` |
| npm이 막힐 때 | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` | 필요 없음 |
| Claude Code 깔기 | [AI 도구로 고치기](ai.html#claude-code-깔기) | 같은 곳 |

## 터미널 다루기

| 하고 싶은 것 | 방법 |
|---|---|
| 새 터미널 열기 | VS Code 메뉴 **Terminal → New Terminal**, 또는 터미널 오른쪽 위 **+** |
| 앞에 친 명령 다시 | <kbd>↑</kbd> 키 |
| 실행 중인 명령 멈추기 | <kbd>Ctrl</kbd>+<kbd>C</kbd> (Mac도 Ctrl) |
| 화면 지우기 | `cls` (Windows), `clear` (Mac) |
| 사이트 폴더 맨 위로 | 터미널을 닫고 새로 연다 |
| 붙여 넣기 | <kbd>Ctrl</kbd>+<kbd>V</kbd> (Mac <kbd>Cmd</kbd>+<kbd>V</kbd>), 또는 오른쪽 클릭 |
