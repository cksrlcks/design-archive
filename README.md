# Design Archive

웹서핑하다 마음에 든 화면(스크린샷 · URL)에서 **좋은 부분만** 골라 모으고, 로컬 Claude Code 가 주기적으로 분석해 취향 프로필(`data/taste.md`)을 만든다. 다른 프로젝트에서 새 UI 를 만들 때 전역 스킬 `design-archive` 가 이 프로필과 레퍼런스를 읽어 반영한다.

## 준비

- Node 26 이상
- `claude` CLI 로그인 (분석에 `claude -p` 를 씀)

```powershell
npm install
npx playwright install chromium
```

## 실행

```powershell
npm run build; npm start
```

http://127.0.0.1:4100 — 이 기기에서만 열린다. 개발할 때는 `npm run dev` (Vite 5173 + 서버 4100).

- **수집**: 스크린샷 붙여넣기(Ctrl+V) · 끌어다 놓기 · 파일 선택, 또는 URL 캡처 → 드래그로 영역 고르기 → 영역별 메모 → 저장
- **분석**: 30분마다 자동(`ANALYSIS_INTERVAL_MIN`), 헤더의 [지금 분석]으로 바로
- **둘러보기 / 상세 / 내 취향**: 종류 · 상태 · 검색어 · 색으로 거르기, 종류 · 태그 · 메모 수정, 다시 분석, 삭제
- **시안 만들기**: "~만들어줘" 로 적거나 화면정의서(pdf · png · jpg · webp · md · txt, pptx · xlsx 는 PDF 로 저장해서)를 첨부 → 취향 프로필 · 레퍼런스로 HTML 시안 생성. 미리보기에서 [영역 골라 수정] 으로 요소를 클릭해 그 부분만 고쳐 달라고 요청. 버전마다 `data/mockups/<id>/v<n>.html` 로 남는다. [새 창으로 크게 보기] 에서 고른 영역은 앱 창 채팅에도 바로 나타난다

데이터는 `data/`(`DESIGN_ARCHIVE_DATA` 로 바꿀 수 있음). 지우면 처음부터.

### 데스크톱 앱 (Windows, Tauri)

```powershell
npm run build; npm run app:build
```

`src-tauri/target/release/bundle/nsis/Design Archive_0.1.0_x64-setup.exe` 를 더블클릭해 설치한다(Rust · MSVC 필요).

- 앱을 켜면 서버(`node server/main.ts`)를 창 없이 띄우고 자기 창에 화면을 연다. 로그는 `data/server.log`.
- 창을 닫으면 트레이로 숨고 서버 · 30분 분석은 계속 돈다. 트레이 아이콘 우클릭 → **종료** 로만 끝난다.
- 로그인하면 트레이로 조용히 켜진다(첫 실행 때 자동 등록).
- 저장소 경로를 빌드 때 박아 두므로, 폴더를 옮기면 다시 빌드한다. 화면 · 서버 코드를 바꾸면 `npm run build` 후 앱을 종료했다 다시 켜면 된다(앱은 다시 빌드할 필요 없음).

## 다른 프로젝트에서 쓰기

전역 스킬: `~/dotfiles/claude/skills/design-archive/SKILL.md` (`~/.claude/skills/design-archive` 로 연결). 새 화면을 만들라고 하거나 "내 취향으로"라고 하면 켜진다. 스킬은 아래 CLI 로만 읽는다.

```powershell
node scripts/archive.mjs taste
node scripts/archive.mjs search --component card --q 여백 --limit 5
node scripts/archive.mjs get 12
```
