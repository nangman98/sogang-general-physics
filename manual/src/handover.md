---
title: 인수인계
lead: 담당자가 바뀔 때 넘길 것과 GitHub 권한 주는 법이다. 저장소를 학과 계정(조직)으로 옮기면 사람이 바뀌어도 주소와 권한이 끊기지 않는다.
---

## 넘길 것 목록

| 넘길 것 | 어디에 | 받는 사람이 할 일 |
|---|---|---|
| 저장소 권한 | GitHub 저장소 **Settings** | [공동 작업자 더하기](#공동-작업자-더하기) 초대 수락 |
| 사이트 주소 | <https://nangman98.github.io/sogang-general-physics/> | 즐겨찾기 |
| 이 매뉴얼 | 저장소 `manual/` 폴더, 학교 서버용 zip의 `manual/` | [처음 읽는 분께](index.html)부터 읽기 |
| 학교 서버 | 서버 담당 부서와 올린 폴더 주소 | 새 판을 보낼 곳 확인 |
| 학과 홈페이지 링크 | 홈페이지 메뉴에 걸린 사이트 주소 | 주소가 바뀌면 고쳐 달라고 부탁 |
| 교재 PDF | 학과 공용 드라이브 (저작권 때문에 저장소에 없다) | 빨간 식을 맞출 때 쓴다 |
| AI 도구 계정 | 각자 계정 | [AI 도구로 고치기](ai.html) |
| 남은 일 | `CLAUDE.md` 맨 위 "지금 상태" 절 | 읽고 이어 하기 |

::: info
넘기기 전에 함께 한 번 [새 쪽과 새 시뮬레이션 더하기](new-page.html)의 연습을 따라 해 보면 좋다. 미리보기, 커밋, 되돌리기까지 한 시간이면 된다.
:::

## 공동 작업자 더하기

저장소 주인 계정 그대로 두고 새 담당자에게 고치고 올릴 권한을 준다. 사이트 주소는 바뀌지 않는다. 저장소 주인이 한다.

::: steps
1. 저장소 페이지 <https://github.com/nangman98/sogang-general-physics> 위쪽 **Settings**
2. 왼쪽 **Access** 아래 **Collaborators**. 비밀번호를 다시 물을 수 있다
3. **Add people**을 누르고 새 담당자의 GitHub 아이디나 메일을 적는다
4. 이름이 뜨면 고르고 **Add … to this repository**
5. 새 담당자에게 GitHub 초대 메일이 간다. 받은 사람이 메일의 **Accept invitation**을 누른다(7일 안에)
:::

::: ok
받은 사람이 GitHub Desktop으로 [저장소를 받고](get-files.html#저장소를-내-컴퓨터로-받기-클론) 고친 것을 **Push origin**할 수 있으면 끝이다.
:::

권한을 거둘 때는 같은 화면에서 그 사람 오른쪽 **Remove**를 누른다.

## 저장소를 학과 조직으로 옮기기

개인 계정에 있는 저장소를 학과 이름의 GitHub 조직(Organization)으로 옮긴다. 개인이 떠나도 학과가 계속 가진다. 권장하는 방법이다.

::: steps
1. 학과 조직이 없으면 <https://github.com/organizations/new>에서 만든다. **Free** 요금제로 된다. 조직 이름은 주소에 들어간다(예 `sogang-physics`)
2. 저장소 페이지 → **Settings** → 맨 아래 **Danger Zone** → **Transfer**
3. **New owner**에서 조직을 고른다
4. 경고 글을 읽고 확인 칸에 저장소 이름 `sogang-general-physics`를 적은 뒤 **I understand, transfer this repository**
5. 옮긴 저장소의 **Settings → Pages**를 연다. **Source**가 **Deploy from a branch**, **Branch**가 `main`과 `/ (root)`인지 보고 아니면 맞춘 뒤 **Save**
6. 1–2분 뒤 새 주소 `https://<조직이름>.github.io/sogang-general-physics/`가 열리는지 본다
:::

::: danger
- 저장소 주소(github.com/…)는 새 곳으로 저절로 넘어가지만 **사이트 주소(…github.io/…)는 넘어가지 않는다.** 예전 사이트 주소는 열리지 않게 된다. 학과 홈페이지와 강의 자료의 링크를 모두 새 주소로 바꾼다
- 옮긴 뒤 예전 자리에 같은 이름의 저장소를 새로 만들면 저장소 주소 넘김도 끊긴다
:::

## 주소가 바뀌면 고칠 곳

| 파일 | 고칠 것 |
|---|---|
| `manual/src/index.md` | 사이트 주소, 저장소 주소 |
| `manual/src/*.md` 여러 곳 | `nangman98` 이 들어간 주소. VS Code <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>H</kbd>(Mac <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>H</kbd>)로 한꺼번에 바꾼다 |
| `tools/build_manual.mjs` | 맨 위 `const SITE = '…'` |
| `CLAUDE.md`, `README.md` | 맨 위 사이트 주소 |
| 학과 홈페이지, 강의 자료, LMS | 걸어 둔 링크 |

고친 뒤 [매뉴얼을 다시 만들고](this-manual.html#매뉴얼-만들기) 올린다.

내 컴퓨터의 GitHub Desktop은 예전 주소로도 당분간 동작하지만 새 주소로 바꿔 둔다. **Repository → Repository settings → Remote**의 주소를 새 저장소 주소(`https://github.com/<조직이름>/sogang-general-physics.git`)로 바꾸고 **Save**.

## 조직에 사람 더하기

조직으로 옮긴 뒤에는 사람을 조직에 넣고 저장소 권한을 준다.

::: steps
1. 조직 페이지(`https://github.com/<조직이름>`) → **People** → **Invite member**
2. 아이디를 적고 역할을 고른다. 조직 관리까지 맡길 사람은 **Owner**, 사이트만 고칠 사람은 **Member**
3. **Member**로 넣었으면 저장소 **Settings → Collaborators and teams → Add people**에서 그 사람에게 **Write** 권한을 준다
:::

::: warn
조직 Owner는 두 명 이상 둔다. 한 명뿐인데 그 사람이 떠나면 아무도 설정을 바꿀 수 없다.
:::
