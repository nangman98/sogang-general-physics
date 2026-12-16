---
title: 프로그램 설치
lead: 사이트를 고치려면 프로그램 세 개(VS Code, GitHub Desktop, Python)가 있으면 된다. 시험이나 매뉴얼 PDF처럼 가끔 하는 일에만 쓰는 프로그램은 필요할 때 깐다. 처음 한 번만 하고 30분쯤 걸린다.
---

## 무엇을 깔아야 하나

| 프로그램 | 필요한 때 | 쓰는 일 | 받는 곳 |
|---|---|---|---|
| VS Code | 늘 | 파일 고치기, 명령 입력 | <https://code.visualstudio.com> |
| GitHub Desktop | 늘 | 사이트 파일 받기, 고친 것 올리기, 되돌리기 | <https://desktop.github.com> |
| Python 3 | 늘 | 미리보기, 목차 다시 만들기, 학교 서버용 zip | <https://www.python.org/downloads/> |
| Node.js (LTS) | 가끔 | 계산 시험(`npm test`), 화면 점검, 카드 그림, 매뉴얼 PDF | <https://nodejs.org> |
| Playwright | 가끔 | 카드 그림 찍기, 매뉴얼 PDF와 캡처 | Node.js를 깐 뒤 명령으로 |
| Pillow | 가끔 | 카드 그림 자르기 | Python을 깐 뒤 명령으로 |
| pandoc | 가끔 | 이 매뉴얼 다시 만들기 | <https://pandoc.org/installing.html> |
| Google Chrome | 가끔 | 화면 점검 도구(`pagecheck`, `sweep`) | <https://www.google.com/chrome/> |

"가끔" 줄은 [점검하기](check.html), [장 구성과 목차](toc.html), [이 매뉴얼 고치기](this-manual.html)에서 그 일을 할 때 돌아와 깐다. 글이나 숫자를 고치고 올리는 일에는 위 세 개만 있으면 된다.

::: info
모두 무료다. 관리자 권한이 없는 학교 PC에서는 설치가 막힐 수 있다. 그때는 전산 담당에게 위 표의 프로그램 설치를 부탁하거나 개인 노트북을 쓴다.
:::

## 확장자 보이게 하기

파일 이름 끝의 `.html`, `.js`가 보여야 파일을 헷갈리지 않는다. 처음에 한 번 켠다.

:::: tabs
::: {.tab os=Windows}
::: steps
1. 파일 탐색기를 연다(<kbd>Win</kbd>+<kbd>E</kbd>)
2. 위쪽 **보기** → **표시** → **파일 확장명**에 체크한다 (Windows 10은 **보기** 탭의 **파일 확장명** 칸)
:::
:::
::: {.tab os=Mac}
::: steps
1. Finder를 연다
2. 메뉴 **Finder** → **설정** → **고급** 탭 → **모든 파일 확장자 보기**에 체크한다
:::
:::
::::

## VS Code

파일을 고치고 명령을 입력하는 편집기다.

:::: tabs
::: {.tab os=Windows}
::: steps
1. <https://code.visualstudio.com>에서 **Download for Windows**를 누른다. `VSCodeUserSetup-x64-….exe`가 받아진다
2. 받은 파일을 연다. 사용권 계약에 **동의**하고 **다음**을 누른다
3. **추가 작업 선택** 화면에서 아래 두 칸에 체크한다
    - **PATH에 추가**(처음부터 체크돼 있다)
    - **"Code(으)로 열기" 작업을 Windows 탐색기 디렉터리의 상황에 맞는 메뉴에 추가**
4. **설치** → **마침**
:::
:::
::: {.tab os=Mac}
::: steps
1. <https://code.visualstudio.com>에서 **Download for Mac**을 누른다. zip 파일이 받아지고 저절로 풀린다
2. 풀린 **Visual Studio Code** 앱을 Finder의 **응용 프로그램** 폴더로 끌어 넣는다
3. 응용 프로그램 폴더에서 연다. "인터넷에서 다운로드한 앱입니다" 창이 뜨면 **열기**를 누른다
4. Dock의 VS Code 아이콘을 오른쪽 클릭 → **옵션** → **Dock에 유지**를 눌러 두면 다음부터 찾기 쉽다
:::
:::
::::

**한국어 메뉴로 바꾸기** VS Code를 처음 열면 오른쪽 아래에 "표시 언어를 한국어로 변경하려면 언어 팩을 설치하세요" 알림이 뜬다. **설치 및 다시 시작**을 누른다. 알림이 없으면 왼쪽 세로 막대의 **확장**(네모 네 개 아이콘, <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>X</kbd>)에서 `Korean Language Pack`을 찾아 **설치**한다.

이 매뉴얼은 한국어 메뉴 이름을 쓰고 괄호에 영어 메뉴 이름을 함께 적는다. 예 **파일(File) → 폴더 열기(Open Folder)**.

::: ok
VS Code가 열리고 위쪽 메뉴가 **파일, 편집, 선택 영역, 보기, 이동, 실행, 터미널, 도움말**로 보인다.
:::

## GitHub Desktop

내 컴퓨터와 GitHub 저장소 사이에서 파일을 주고받는 프로그램이다. GitHub 계정이 먼저 있어야 한다. 계정이 없으면 <https://github.com/signup>에서 만든다(무료).

:::: tabs
::: {.tab os=Windows}
::: steps
1. <https://desktop.github.com>에서 **Download for Windows**를 누른다
2. 받은 `GitHubDesktopSetup-x64.exe`를 연다. 따로 묻는 것 없이 설치되고 GitHub Desktop이 열린다
:::
:::
::: {.tab os=Mac}
::: steps
1. <https://desktop.github.com>에서 **Download for macOS**를 누른다
2. 받은 zip이 풀리면 **GitHub Desktop** 앱을 **응용 프로그램** 폴더로 끌어 넣고 연다
:::
:::
::::

처음 열면 로그인과 기본 설정을 한 번 한다.

::: steps
1. **Sign in to GitHub.com**을 누른다. 브라우저가 열리면 GitHub에 로그인하고 **Authorize desktop**을 누른다
2. 브라우저가 "GitHub Desktop을 열까요" 하고 물으면 **열기**를 누른다
3. **Configure Git** 화면에서 **Use my GitHub account name and email address**를 고르고 **Finish**를 누른다
:::

::: warn
커밋(고친 기록)에는 메일 주소가 붙고 저장소가 공개라서 누구나 볼 수 있다. 개인 메일을 숨기려면 GitHub 웹사이트에서 오른쪽 위 프로필 사진 → **Settings** → **Emails** → **Keep my email addresses private**에 체크한다. 그러면 `숫자+아이디@users.noreply.github.com` 꼴의 주소가 대신 붙는다. 지금 저장소 주인도 이 방식을 쓴다.
:::

## Python

미리보기 서버, 목차 만들기, zip 만들기가 Python 프로그램이다.

:::: tabs
::: {.tab os=Windows}
::: steps
1. <https://www.python.org/downloads/>에서 Windows용 설치 프로그램을 받는다. python.org는 Windows에 **Python install manager**를 권한다
2. 받은 파일을 열어 설치한다
3. 설치가 끝나면 VS Code를 열고 메뉴 **터미널(Terminal) → 새 터미널(New Terminal)**을 누른다
4. 아래를 입력하고 <kbd>Enter</kbd>를 누른다. Python이 아직 없으면 이때 최신 Python을 저절로 받는다. 1–2분 기다린다

    ```text
    py --version
    ```

5. PATH에 폴더를 더할지 물으면 **y**를 입력한다(이 매뉴얼은 `py` 명령만 써서 골라도 되고 안 골라도 된다)
:::

::: ok
`Python 3.15.1`처럼 3으로 시작하는 판 번호가 나온다.
:::

::: warn
예전 방식의 설치 프로그램(`python-3.x.x-amd64.exe`)을 받았다면 첫 화면 아래쪽 **Add python.exe to PATH** 칸에 반드시 체크한 뒤 **Install Now**를 누른다. 이 칸을 빼먹으면 `py` 말고 `python` 명령이 듣지 않는다.
:::
:::
::: {.tab os=Mac}
::: steps
1. <https://www.python.org/downloads/>에서 **Download Python 3.x.x**를 누른다. macOS용 `.pkg` 파일이 받아진다
2. 받은 파일을 열고 **계속** → **동의** → **설치**를 누른다. Mac 암호를 묻는다
3. 설치가 끝나면 VS Code를 열고 메뉴 **터미널(Terminal) → 새 터미널(New Terminal)**을 누른다
4. 아래를 입력하고 <kbd>Enter</kbd>를 누른다

    ```text
    python3 --version
    ```
:::

::: ok
`Python 3.15.1`처럼 3으로 시작하는 판 번호가 나온다.
:::

::: info
"python3 명령을 실행하려면 명령 줄 개발자 도구가 필요합니다" 창이 뜨면 **설치**를 눌러도 된다. 그 도구에도 Python 3가 들어 있다.
:::
:::
::::

::: info
이 매뉴얼의 명령은 Windows에서 `py`, Mac에서 `python3`로 시작한다. 탭에 맞는 쪽을 쓴다.
:::

## 가끔 쓰는 프로그램

### Node.js

계산 시험(`npm test`), 화면 점검 도구, 카드 그림 찍기, 매뉴얼 PDF에 쓴다.

::: steps
1. <https://nodejs.org>에서 **LTS** 판을 받아 설치한다(설치 화면은 모두 기본값으로 **Next**)
2. VS Code를 껐다 다시 켜고 새 터미널에서 확인한다

    ```text
    node --version
    ```
:::

::: ok
`v24.12.0`처럼 v로 시작하는 판 번호가 나온다. 판 번호는 20 이상이면 된다.
:::

### Playwright

브라우저를 프로그램으로 움직여 화면을 찍는 도구다. Node.js를 깐 뒤 **사이트 폴더를 연 VS Code 터미널**에서 한 번 입력한다.

```text
npm install --no-save playwright
npx playwright install chromium
```

`--no-save`는 저장소의 `package.json`을 바꾸지 않게 한다. 받은 파일은 사이트 폴더 안 `node_modules` 폴더에 생기고 GitHub에는 올라가지 않는다(`.gitignore`가 막는다).

### Pillow

카드 그림을 정사각형으로 자르는 Python 도구다.

:::: tabs
::: {.tab os=Windows}
```text
py -m pip install pillow
```
:::
::: {.tab os=Mac}
```text
python3 -m pip install pillow
```
:::
::::

### pandoc

이 매뉴얼의 원고(md)를 웹 쪽과 PDF로 바꾸는 도구다. <https://pandoc.org/installing.html>에서 Windows는 `.msi`, Mac은 `.pkg`를 받아 설치한다. 확인 명령은 `pandoc --version`이다. 3으로 시작하면 된다.

### Google Chrome

화면 점검 도구가 Chrome을 띄워 쪽을 연다. 이미 쓰고 있으면 다시 깔 필요 없다.

## 다 깔았는지 한 번에 확인

VS Code 새 터미널에 한 줄씩 넣는다. 깔지 않은 프로그램은 오류가 나는 것이 맞다.

:::: tabs
::: {.tab os=Windows}
```text
py --version
node --version
pandoc --version
```
:::
::: {.tab os=Mac}
```text
python3 --version
node --version
pandoc --version
```
:::
::::

판 번호 대신 "인식되지 않습니다", "command not found"가 나오면 [문제 해결](trouble.html#설치와-명령)을 본다.

::: warn
프로그램을 깐 직후에는 이미 열려 있던 VS Code 터미널이 새 프로그램을 모른다. VS Code를 완전히 껐다 다시 켠 뒤 확인한다.
:::
