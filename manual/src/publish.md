---
title: 사이트에 올리기
lead: 고친 파일을 GitHub에 올리면(커밋과 푸시) 1분쯤 뒤 사이트 주소에 그대로 나온다. 잘못 올렸을 때 되돌리는 법과 두 사람이 같은 곳을 고쳤을 때 푸는 법도 여기 있다.
---

## 올리기 전에

::: steps
1. [점검하기](check.html)를 마쳤다
2. 미리보기 터미널은 켜 둔 채로 두어도 된다
3. 다른 사람도 이 저장소를 고친다면 먼저 최신 파일을 받는다([일을 시작할 때마다 최신 파일 받기](get-files.html#일을-시작할-때마다-최신-파일-받기))
:::

## 커밋하기

커밋은 "지금 바뀐 파일들을 이 설명과 함께 한 묶음으로 기록한다"는 뜻이다. 아직 인터넷에 올라가지는 않는다.

::: steps
1. GitHub Desktop을 연다. 왼쪽 위 **Current repository**가 `sogang-general-physics`인지 본다
2. 왼쪽 **Changes** 탭에 바뀐 파일 목록이 나온다. 파일을 하나씩 눌러 오른쪽에서 바뀐 줄을 본다. 초록 줄(`+`)은 더한 것, 빨간 줄(`-`)은 지운 것이다
3. 생각하지 않은 파일이 바뀌어 있으면 그 파일 왼쪽 체크를 끈다. 그 파일은 이번 커밋에 들어가지 않는다
4. 왼쪽 아래 **Summary** 칸에 무엇을 고쳤는지 한 줄로 적는다. **Description**은 비워도 된다
5. **Commit to main** 단추를 누른다. 바뀐 파일 목록이 비면 커밋된 것이다
:::

Summary를 쓰는 예다. 나중에 History에서 이 글로 찾으니 장 번호와 바꾼 것을 적는다.

| 좋은 예 | 나쁜 예 |
|---|---|
| `5장 힘 slider 범위를 −30–30 N으로` | `수정` |
| `21장 쿨롱 이론 쪽 점 목록 문장 다듬음` | `update` |
| `2장 등속 운동 쪽과 시뮬레이션 더함` | `ㅇㅇ` |

::: info
커밋 하나에 한 가지 일을 담는다. 5장 글과 21장 색을 함께 고쳤다면 파일 체크를 나눠 두 번 커밋한다. 나중에 하나만 되돌리기 쉽다.
:::

## 푸시하기 (올리기)

::: steps
1. 커밋한 뒤 위쪽 막대 가운데가 **Push origin**으로 바뀌고 옆에 올릴 커밋 수(↑1)가 나온다
2. **Push origin**을 누른다
3. 단추가 **Fetch origin**으로 돌아오면 GitHub에 올라간 것이다
:::

::: warn
**Push origin** 대신 **Pull origin**이 나오거나 푸시가 거절되면 다른 사람이 먼저 올린 커밋이 있다. **Pull origin**을 눌러 받은 뒤 다시 **Push origin**을 누른다. 같은 줄을 둘이 고쳤으면 [충돌 풀기](#충돌-풀기)로 간다.
:::

## 사이트에 나왔는지 보기

푸시하면 GitHub가 사이트를 자동으로 다시 만든다(GitHub Pages). 보통 30초–1분 걸린다.

::: steps
1. 저장소 페이지 <https://github.com/nangman98/sogang-general-physics> 위쪽 **Actions** 탭을 연다
2. 맨 위 줄 **pages build and deployment**의 동그라미가 노란색(만드는 중)에서 초록 체크(끝)로 바뀔 때까지 기다린다
3. 사이트에서 고친 쪽을 열고 강력 새로고침한다. Windows <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd>, Mac <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd>
:::

::: ok
고친 글이나 값이 사이트에 보이면 끝이다.
:::

| 이렇게 되면 | 뜻 |
|---|---|
| Actions에 빨간 ✗ | 사이트 만들기가 실패했다. 그 줄을 눌러 빨간 단계의 글을 읽는다. 대개 잠깐 GitHub 쪽 문제라 오른쪽 위 **Re-run jobs**로 다시 돌리면 된다 |
| 초록인데 사이트가 예전 그대로 | 브라우저가 예전 파일을 기억하고 있다. 강력 새로고침하거나 시크릿 창으로 연다 |
| 사이트가 404 | 파일 이름이나 폴더를 옮겼다. 주소와 파일 위치를 맞춘다 |

학교 서버는 GitHub와 따로 움직인다. 학교 서버에도 반영하려면 [학교 서버용 파일 만들기](school.html)를 한다.

## 되돌리기

커밋 기록은 지워지지 않는다. 어느 단계에서든 되돌릴 길이 있다.

| 지금 상황 | 되돌리는 법 |
|---|---|
| 파일을 고쳤고 아직 저장 전 | VS Code에서 <kbd>Ctrl</kbd>+<kbd>Z</kbd> (Mac <kbd>Cmd</kbd>+<kbd>Z</kbd>)를 여러 번 |
| 저장했고 커밋 전 | GitHub Desktop **Changes**에서 그 파일을 오른쪽 클릭 → **Discard changes…** → 확인. 마지막 커밋 상태로 돌아간다 |
| 커밋했고 푸시 전 | **Changes** 탭 왼쪽 아래 커밋 단추 밑에 방금 커밋이 보이고 옆에 **Undo** 단추가 있다. 누르면 커밋이 풀리고 고친 내용은 Changes에 그대로 남는다 |
| 이미 푸시했다 | 왼쪽 **History** 탭에서 되돌릴 커밋을 오른쪽 클릭 → **Revert Changes in Commit** → **Push origin**. 그 커밋을 거꾸로 하는 새 커밋이 올라간다 |

::: danger
- **Discard changes**로 버린 내용은 되살릴 수 없다(휴지통에 가지 않는 경우가 있다). 누르기 전에 오른쪽에서 버릴 줄을 한 번 더 본다
- 푸시한 커밋은 **Undo**로 풀지 않는다. 다른 사람 컴퓨터와 기록이 어긋난다. 푸시한 뒤에는 늘 **Revert**를 쓴다
:::

예전 어느 날의 파일 하나만 보고 싶으면 GitHub 저장소 페이지에서 그 파일을 열고 오른쪽 위 **History**를 누른다. 커밋마다 그때의 파일을 볼 수 있다.

## 충돌 풀기

두 사람이 같은 파일의 같은 줄을 서로 다르게 고쳐 올리면 **Pull origin** 때 충돌(conflict)이 난다.

::: steps
1. GitHub Desktop에 **Resolve conflicts before …**로 시작하는 창이 뜨고 충돌한 파일이 나온다
2. 파일 옆 **Open in Visual Studio Code**(설정한 편집기 이름이 나온다)를 누른다
3. VS Code에 두 사람의 글이 위아래로 나온다

    ```text
    <<<<<<< HEAD (Current Change)
    <h1>등속 운동 (constant velocity)</h1>
    =======
    <h1>등속도 운동 (constant velocity)</h1>
    >>>>>>> origin/main (Incoming Change)
    ```

    위(`HEAD`)가 내 것, 아래(`origin/main`)가 GitHub에 먼저 올라간 것이다

4. 그 위에 작게 뜨는 글자 가운데 하나를 누른다. **Accept Current Change**(내 것), **Accept Incoming Change**(먼저 올라간 것), **Accept Both Changes**(둘 다)
5. `<<<<<<<`, `=======`, `>>>>>>>` 줄이 하나도 남지 않았는지 보고 저장한다
6. GitHub Desktop으로 돌아와 파일 옆에 초록 체크가 생겼는지 보고 **Continue merge**를 누른 뒤 **Push origin**
:::

어떻게 풀지 모르겠으면 그 창의 **Abort merge**를 누른다. Pull 하기 전 상태로 돌아간다. 먼저 올린 사람과 이야기한 뒤 다시 한다.

::: info
충돌을 줄이려면 일을 시작할 때마다 **Fetch origin** → **Pull origin**으로 최신 파일을 먼저 받고 같은 파일을 둘이 동시에 고치지 않게 나눈다.
:::

## 커밋에 적히는 이름과 메일

커밋마다 누가 했는지 이름과 메일이 남고 GitHub에서 누구나 볼 수 있다. 개인 메일이 드러나지 않게 GitHub가 주는 대신 메일(`…@users.noreply.github.com`)을 쓴다.

::: steps
1. GitHub Desktop **File → Options**(Mac은 **GitHub Desktop → Settings**) → **Git**
2. **Email** 칸에서 `@users.noreply.github.com`으로 끝나는 주소를 고른다. 목록에 없으면 **Other**를 고르고 그 주소를 적는다. 내 주소는 GitHub 웹 오른쪽 위 사진 → **Settings** → **Emails**의 Primary email address 설명 글에 나온다
3. **Save**
:::
