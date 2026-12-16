---
title: GitHub 계정과 사이트 파일 받기
lead: 사이트 파일 원본은 GitHub 저장소에 있다. 고친 것을 올릴 권한을 받고 저장소를 내 컴퓨터로 받은 뒤 VS Code로 연다. 처음 한 번만 한다.
---

## 저장소 권한 받기

저장소는 누구나 볼 수 있지만 고친 것을 올리려면 **공동 작업자(Collaborator)** 권한이 있어야 한다.

::: steps
1. 자기 GitHub 아이디를 저장소 주인에게 알린다. 아이디는 GitHub 웹사이트 오른쪽 위 프로필 사진을 누르면 맨 위에 나온다
2. 저장소 주인이 초대한다(주인이 할 일은 [저장소 넘기기](handover.html#공동-작업자-더하기))
3. GitHub에 가입한 메일로 "invited you to collaborate on nangman98/sogang-general-physics" 메일이 온다. 메일의 **View invitation** → **Accept invitation**을 누른다
:::

::: ok
<https://github.com/nangman98/sogang-general-physics>를 열었을 때 위쪽 메뉴에 **Settings**가 보이거나, 파일을 열었을 때 연필 단추(Edit this file)가 눌린다.
:::

::: info
초대는 7일이 지나면 사라진다. 그때는 저장소 주인에게 다시 초대해 달라고 한다. 저장소를 학과 조직으로 옮긴 뒤라면 주인 대신 조직 관리자에게 부탁한다.
:::

## 저장소를 내 컴퓨터로 받기 (클론)

::: steps
1. GitHub Desktop을 연다
2. 메뉴 **File → Clone repository…**를 누른다
3. 창 위쪽 **URL** 탭을 누르고 첫 칸에 저장소 주소를 넣는다

    ```text
    https://github.com/nangman98/sogang-general-physics
    ```

4. 아래 **Local path**는 파일을 둘 내 컴퓨터 위치다. 그대로 두어도 된다. 이 위치를 적어 둔다
5. **Clone**을 누른다. 저장소가 20 MB쯤이라 1분 안팎 걸린다
:::

Local path를 그대로 두면 사이트 폴더는 여기에 생긴다.

:::: tabs
::: {.tab os=Windows}
```tree
C:\Users\<내 이름>\Documents\GitHub\sogang-general-physics
```
:::
::: {.tab os=Mac}
```tree
/Users/<내 이름>/Documents/GitHub/sogang-general-physics
```
:::
::::

::: ok
GitHub Desktop 왼쪽 위 **Current repository**에 `sogang-general-physics`, 그 옆 **Current branch**에 `main`이 보이고 가운데에 "No local changes"가 나온다.
:::

::: warn
사이트 폴더를 OneDrive, iCloud Drive, Dropbox처럼 자동 동기화되는 폴더 안에 두지 않는다. 동기화 프로그램이 파일을 잠그거나 사본을 만들어 GitHub Desktop이 꼬일 수 있다. 기본 위치(문서 폴더의 GitHub)가 동기화 폴더라면 Local path를 `C:\GitHub` 같은 곳으로 바꾼다.
:::

## VS Code로 사이트 폴더 열기

::: steps
1. GitHub Desktop 가운데의 **Open in Visual Studio Code** 단추를 누른다. 단추가 없으면 메뉴 **Repository → Open in Visual Studio Code**를 누른다
2. "이 폴더에 있는 파일의 작성자를 신뢰합니까?" 창이 뜨면 **예, 작성자를 신뢰합니다**를 누른다
3. 왼쪽 **탐색기**(맨 위 종이 두 장 아이콘)에 폴더 목록이 보인다
:::

::: ok
왼쪽 목록 맨 위에 `SOGANG-GENERAL-PHYSICS`가 있고 그 아래 `assets`, `chapters`, `core`, `manual`, `tools`, `vendor` 폴더와 `index.html`, `CLAUDE.md`, `README.md` 파일이 보인다.
:::

**다음부터 여는 법** VS Code를 열면 지난번 폴더가 그대로 열린다. 다른 폴더가 열려 있으면 메뉴 **파일(File) → 최근 항목 열기(Open Recent)**에서 `sogang-general-physics`를 고른다.

## 일을 시작할 때마다 최신 파일 받기

혼자 고치더라도 다른 컴퓨터나 AI 도구로 고친 것이 GitHub에 먼저 올라가 있을 수 있다. 고치기 전에 늘 최신 파일을 받는다.

::: steps
1. GitHub Desktop 위쪽 가운데 **Fetch origin**을 누른다
2. 단추가 **Pull origin**으로 바뀌면 한 번 더 누른다. 바뀌지 않으면 이미 최신이다
:::

이 순서를 빼먹고 고친 뒤 올리면 "다른 사람이 먼저 올렸다"는 오류가 난다. 그때도 **Pull origin**을 누른 뒤 다시 올리면 대부분 풀린다([GitHub에 올리고 되돌리기](publish.html)).

## GitHub Desktop 없이 받기 (보기만 할 때)

저장소 쪽 초록 **Code** 단추 → **Download ZIP**으로 파일만 받을 수도 있다. 이렇게 받은 폴더는 고친 기록이 없어서 고친 것을 올릴 수 없다. 내용을 살펴보거나 미리보기만 할 때 쓴다.
