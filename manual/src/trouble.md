---
title: 문제가 생기면
lead: 자주 생기는 문제를 화면에 나오는 글로 찾게 모았다. 위쪽 검색 칸에 화면에 나온 글 한두 낱말을 넣어도 된다. 여기 없는 문제는 나온 글을 그대로 복사해 AI 도구에 붙여 묻는다.
---

## 설치와 명령

| 화면에 나오는 글 | 원인 | 해결 |
|---|---|---|
| `'py' 용어가 cmdlet, 함수, 스크립트 파일 또는 실행할 수 있는 프로그램 이름으로 인식되지 않습니다` (`node`, `npm`, `pandoc`도 같다) | 그 프로그램이 안 깔렸거나 깐 뒤 터미널을 다시 열지 않았다 | VS Code를 완전히 닫았다 다시 연다. 그래도 같으면 [설치](install.html)를 다시 한다 |
| `zsh: command not found: python3` (Mac) | Python이 없다 | [Python](install.html#python) 설치 |
| `python`을 쳤더니 Microsoft Store가 열림 | Windows에 Python이 없을 때 생기는 바로가기다 | `py`를 쓴다. `py`도 없으면 [Python](install.html#python) 설치 |
| `이 시스템에서 스크립트를 실행할 수 없으므로 C:\Program Files\nodejs\npm.ps1 파일을 로드할 수 없습니다` | Windows PowerShell이 스크립트를 막는다 | 아래 [npm이 막힐 때](#npm이-막힐-때) |
| `ModuleNotFoundError: No module named 'PIL'` | Pillow가 없다 | [Pillow](install.html#pillow) 설치 |
| `browserType.launch: Executable doesn't exist at …` | Playwright의 브라우저를 받지 않았다 | `npx playwright install chromium` |
| `Cannot find package 'playwright'` 또는 `Cannot find module 'playwright'` | 사이트 폴더에 Playwright가 없다 | 사이트 폴더 맨 위에서 `npm install --no-save playwright` |
| `Error: spawn /Applications/Google Chrome.app/… ENOENT` (Windows에서) | 점검 도구가 Chrome 위치를 모른다 | [처음 한 번 Chrome 위치 알려 주기](check.html#처음-한-번-chrome-위치-알려-주기) |
| `No such file or directory` / `지정된 경로를 찾을 수 없습니다` | 터미널이 사이트 폴더 맨 위에 있지 않다 | VS Code에서 사이트 폴더를 연 뒤 새 터미널을 연다. 줄 앞에 `sogang-general-physics`가 보여야 한다 |

### npm이 막힐 때

VS Code 터미널(PowerShell)에 한 번 입력한다. 내 계정에서 내가 받은 스크립트만 실행을 허락하는 설정이다.

```text
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

바꿀지 묻는 질문이 나오면 `Y`를 누르고 <kbd>Enter</kbd>. 바꾸고 싶지 않으면 `npm` 대신 `npm.cmd`라고 쓴다(`npm.cmd test`).

## 미리보기와 화면

| 증상 | 원인 | 해결 |
|---|---|---|
| 수식 자리가 비고 시뮬레이션 장면이 빈다 | html 파일을 두 번 눌러 열었다(주소가 `file:///`로 시작) | [미리보기](preview.html)를 켜고 `http://127.0.0.1:8800/`으로 연다 |
| 쪽의 수식이 **모두** 비었다(미리보기로 열었는데) | 수식 하나가 틀리면 그 쪽 수식 전체가 멈춘다 | 방금 고친 `data-tex`를 본다. `{ }` 짝, `\` 빠짐([수식 쓰기](math.html)). [화면 점검](check.html#화면-점검-pagecheck)이 틀린 곳을 알려 준다 |
| `8800번 포트를 이미 쓰고 있다` | 미리보기가 이미 켜져 있다 | 브라우저에서 바로 `http://127.0.0.1:8800/`을 연다. 다른 프로그램이 쓰면 `py tools/serve.py 8801` |
| 브라우저에 `사이트에 연결할 수 없음`, `ERR_CONNECTION_REFUSED` | 미리보기가 꺼져 있다 | 미리보기를 켠다. 켠 터미널 창을 닫으면 꺼진다 |
| 고쳤는데 화면이 그대로다 | 저장을 안 했거나 브라우저가 예전 것을 기억한다 | <kbd>Ctrl</kbd>+<kbd>S</kbd> 저장 뒤 강력 새로고침 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd> |
| 이론 쪽에 세로 스크롤바가 생겼다 | 글이 한 화면보다 길다 | [한 화면에 들어가게 하기](theory.html#한-화면에-들어가게-하기) |
| 시뮬레이션이 갑자기 안 움직인다 | html의 `id="…"`나 js 파일을 잘못 건드렸다 | [되돌리기](publish.html#되돌리기) |
| 측정값에 `NaN`이 나온다 | slider `id`나 `value`가 틀렸거나 계산이 깨졌다 | 방금 고친 slider 줄을 본다. 모르겠으면 되돌린다 |
| 글자가 `ê°€` 처럼 깨진다 | 파일을 UTF-8이 아닌 형식으로 저장했다 | VS Code 오른쪽 아래 `UTF-8`을 눌러 **Save with Encoding → UTF-8** |
| 그림이 깨진 아이콘으로 나온다 | `src="…"`의 파일 이름이나 폴더가 틀렸다 | 탐색기에서 실제 파일 이름과 대소문자까지 맞춘다 |

## 목차 만들기

| 화면에 나오는 글 | 원인 | 해결 |
|---|---|---|
| `AssertionError: …/chapters/ch05: pages in chapters.json differ from the folder` | 장 폴더의 html과 `chapters.json` 목록이 다르다 | 파일을 더했으면 json에 넣고 지웠으면 json에서 뺀다([장 구성과 목차](toc.html)) |
| `json.decoder.JSONDecodeError: Expecting ',' delimiter: line 24 column 42` | `chapters.json`의 따옴표나 쉼표가 틀렸다 | 그 줄과 바로 앞 줄을 본다. 마지막 이름 뒤 쉼표, 빠진 따옴표 |
| `AssertionError: assets/cards/ch05-third.webp: no card picture` | 새 이론 쪽의 카드 그림이 없다 | [카드 그림 다시 찍기](toc.html#카드-그림-다시-찍기) |
| `AssertionError: …/third.html: no card-title` | 이론 쪽 맨 위 `<meta name="card-title" …>` 줄이 없다 | [이론 쪽 예제 6](theory.html#예제-6.-쪽-제목과-목차-카드-이름-바꾸기) |
| 카드 그림 찍기가 `FAIL ch05-third page.goto: net::ERR_CONNECTION_REFUSED …` | 미리보기가 8800번에 켜져 있지 않다 | 8800번으로 미리보기를 켠다 |

## 점검

| 화면에 나오는 글 | 원인 | 해결 |
|---|---|---|
| 모든 쪽이 `빨간 식 줄 0개`만 나온다 | 미리보기가 꺼졌거나 주소의 번호가 다르다 | 미리보기를 켜고 주소의 번호(8800)를 맞춘다 |
| `✖ … expected … actual …` (`npm test`) | 계산 모듈이 바뀌어 시험과 안 맞는다 | 계산 모듈을 고쳤다면 되돌린다. 일부러 바꿨다면 AI에게 시험도 함께 고쳐 달라고 한다 |
| `Error: Cannot find module '…/chapters/ch02'` (`node --test`) | 폴더 이름만 주었다 | `node --test chapters/ch02/kinematics.test.js`처럼 파일 이름을 준다 |
| 글 검사 `S1 합계 1` 이상 | 쓰지 않기로 한 표현이 있다 | 줄마다 나온 고치는 법대로 문장을 바꾼다([글 검사](check.html#글-검사)) |

## 올리기 (GitHub)

| 증상 | 원인 | 해결 |
|---|---|---|
| **Push origin** 대신 **Pull origin**이 보인다 | 다른 사람이 먼저 올렸다 | **Pull origin** 뒤 **Push origin** |
| `Resolve conflicts` 창이 뜬다 | 같은 줄을 둘이 고쳤다 | [충돌 풀기](publish.html#충돌-풀기) |
| `Authentication failed`, `You don't have permissions to push` | 저장소 권한이 없거나 로그인이 풀렸다 | GitHub Desktop **File → Options → Accounts**에서 다시 로그인. 권한은 [공동 작업자 더하기](handover.html#공동-작업자-더하기) |
| 푸시했는데 사이트가 그대로다 | 사이트를 다시 만드는 중이거나 브라우저가 예전 것을 기억한다 | [사이트에 나왔는지 보기](publish.html#사이트에-나왔는지-보기) |
| GitHub Desktop Changes에 생각보다 많은 파일이 있다 | 점검 결과나 임시 파일을 사이트 폴더 안에 만들었다 | 그 파일 체크를 끄고 커밋한다. 점검 결과 폴더는 `../check-out`처럼 사이트 폴더 밖에 둔다 |
| `GH007: Your push would publish a private email address` | 커밋 메일이 개인 메일이다 | [커밋에 적히는 이름과 메일](publish.html#커밋에-적히는-이름과-메일)을 바꾼 뒤 커밋을 **Undo**하고 다시 커밋 |

## 학교 서버

| 증상 | 원인 | 해결 |
|---|---|---|
| 학교 서버에서 수식 자리와 장면이 빈다 | 서버가 `.mjs`, `.js` 파일 형식을 틀리게 보낸다 | 서버 담당자에게 [서버 설정](server-install.html#서버-설정에서-확인할-것)을 확인해 달라고 한다 |
| 학교 서버에서 카드 그림만 안 보인다 | `.webp` 형식 설정이 없다 | 위와 같다 |
| 학교 서버에 예전 판이 보인다 | 새 zip을 안 보냈거나 덮어쓰기만 했다 | [학교 서버용 파일 만들기](school.html) |
| `package.py`가 `정리본에 없는 파일을 가리킨다`를 내며 멈춘다 | 쪽이 없는 파일을 가리킨다(새 공용 파일, 지운 그림) | 나온 파일 이름을 고친다. 새 `core/` 파일이면 `tools/package.py`의 `CORE` 목록에 이름을 더한다 |
| `package.py`가 `manual/*.pdf나 manual/index.html이 없다`를 내며 멈춘다 | 매뉴얼을 아직 안 만들었다 | `node tools/build_manual.mjs` |

## 그래도 안 되면

::: steps
1. 나온 글 전체를 복사한다(터미널에서 끌어 골라 <kbd>Ctrl</kbd>+<kbd>C</kbd>, Mac <kbd>Cmd</kbd>+<kbd>C</kbd>)
2. AI 도구에 "이 명령을 실행했더니 이렇게 나왔어. 원인과 고치는 법을 알려 줘"와 함께 붙인다([AI 도구로 고치기](ai.html))
3. 고치다 더 꼬이면 [되돌리기](publish.html#되돌리기)로 마지막 커밋 상태로 돌아간다
:::
