# Design Archive 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 취향에 맞는 웹디자인 일부를 잘라 모으고, 로컬 Claude Code가 분석해 취향 프로필을 만들며, 다른 프로젝트에서 전역 스킬로 이를 참고하게 하는 로컬 앱.

**Architecture:** 루트 `package.json` 하나에 `web/`(Vite + React SPA, FSD)과 `server/`(Hono, Node 26이 TS를 직접 실행)를 둔다. 데이터는 `data/archive.db`(node:sqlite)와 `data/images/`. 분석은 서버가 `claude -p --json-schema` 를 자식 프로세스로 실행하고 결과 저장은 서버가 한다. 전역 스킬은 `scripts/archive.mjs` 로 DB를 직접 읽는다.

**Tech Stack:** Node 26, Vite, React 19, React Router v7, Tailwind CSS v4, BoardUI(Free), TanStack Query v5, nuqs, react-hook-form + zod v4, sonner, @remixicon/react, Hono + @hono/node-server, node:sqlite, Playwright(chromium), Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-09-design-archive-design.md`

## Global Constraints

- 이 PC(Windows 11) 전용. 서버는 `127.0.0.1` 에만 바인딩. 포트: 서버 `4100`, Vite 개발 서버 `5173`.
- 브라우저는 같은 출처의 `/api` 만 호출 (개발 중 Vite 프록시 → 4100).
- 서버 코드는 Node 26 타입 스트리핑으로 직접 실행: `.ts` 확장자를 import 경로에 쓰고, enum · 생성자 parameter property 같은 "타입만이 아닌" TS 문법 금지 (`tsconfig` 에 `erasableSyntaxOnly: true`).
- DB는 `node:sqlite` 만. ORM 없음.
- UI는 BoardUI **Free 컴포넌트만**. 아이콘 `@remixicon/react`, 글꼴 Inter(`--font-inter`). BoardUI에 없는 토스트는 sonner.
- 프론트는 `react-project-guide` 스킬(`guide.md` + `vite-spa.md`)의 FSD · API 계층 · React Query · 폼 규칙을 따른다. 사용자 문구는 한국어 `-요` 체, 오류 문구는 `toUserMessage`.
- 분석하는 Claude에게는 이미지 읽기(Read)만 허용. DB 쓰기는 서버만.
- 주기 분석 기본 30분 (`ANALYSIS_INTERVAL_MIN` 환경변수), 앱이 켜져 있을 때만.
- 컴포넌트 종류는 고정 14개 (Task 2의 `COMPONENT_TYPES`).
- 취향 프로필 재생성: 분석 성공 1건 이상 또는 "갱신 필요" 표시가 있을 때. 완료 항목 150개 초과 시 컴포넌트별 요약 후 합침.
- 패키지 매니저 npm (pnpm 미설치).

## Review Focus

1. **`claude` CLI 실패** (미로그인, PATH에 없음, 180초 초과): 해당 항목은 `failed` + 에러 문구, 실행 잠금은 풀리고 앱은 계속 동작해야 한다. → Task 6 테스트 `runner 오류면 failed로 남기고 잠금을 푼다`
2. **분석 중 앱 종료**: 재시작 시 `analyzing` 으로 멈춘 항목은 `pending` 으로 돌아가야 한다. → Task 3 `resetStuck`, Task 6 시작 시 호출 테스트
3. **잘못된 URL 입력** (`file://`, `javascript:`, 주소가 아닌 글자, 접속 불가): http/https만 받고, 접속 실패는 400/502로 안내하며 파일이 남지 않아야 한다. → Task 5 테스트
4. **화면에 축소해 보여준 이미지에서 영역 선택**: 화면 좌표가 아니라 원본 픽셀 좌표로 잘려야 한다. 아주 긴 전체 페이지 캡처(최대 12000px로 자름)에서도 마찬가지. → Task 10 `toNaturalRect` 테스트
5. **분석 중인 항목 삭제**: 분석 결과가 돌아와도 오류 없이 버려져야 한다. → Task 3 `saveAnalysis` 가 없는 행에 `false`, Task 6 테스트

---

## 파일 구조

```
package.json · tsconfig.json · vite.config.ts · boardui.json · .gitignore · .prettierrc
common/
  component-types.ts         # COMPONENT_TYPES, ComponentType, COMPONENT_LABELS
  analysis-schema.ts         # analysisSchema(zod), Analysis, analysisJsonSchema
server/
  main.ts                    # 진입점: DB 열기, resetStuck, 스케줄러, serve
  config.ts                  # DATA_DIR, PORT, INTERVAL_MS, MAX_UPLOAD_BYTES
  db.ts                      # openDb(path), 스키마 생성
  repo.ts                    # sources/items/settings 쿼리
  files.ts                   # 이미지 저장 · 삭제 경로 처리
  app.ts                     # createApp(deps): Hono 라우트 전체
  capture.ts                 # validateCaptureUrl, capturePage(Playwright)
  analysis/
    claude-runner.ts         # runClaude(): claude -p 실행
    item-prompt.ts           # buildItemPrompt()
    taste.ts                 # rebuildTaste()
    run-analysis.ts          # createAnalysisRunner(): 잠금 · 항목 처리 · 프로필
  *.test.ts                  # 대상 옆
scripts/archive.mjs          # 스킬용 조회 CLI (taste / search / get)
web/
  index.html
  src/app/ ...               # main, providers, query-client, route-config, router, layouts/root-layout
  src/pages/{capture,archive,item,taste}/
  src/widgets/{header,item-gallery}/
  src/features/{source-create,crop-select,analysis-run,item-edit,item-filter}/
  src/entities/{item,analysis,taste}/
  src/shared/{api,config,lib,ui}/   # ui = BoardUI 설치 위치
data/                        # git 제외, 실행 시 생성
~/dotfiles/claude/skills/design-archive/SKILL.md   (+ ~/.claude/skills 링크)
```

## 공통 타입 (여러 Task가 쓰는 이름)

```ts
// server/repo.ts 가 내보내고 web/src/entities/item/model/types.ts 가 같은 모양으로 둔다
type ItemStatus = "pending" | "analyzing" | "done" | "failed"
type Rect = { x: number; y: number; w: number; h: number }      // 원본 픽셀
type ItemSummary = {
  id: number; sourceId: number; cropUrl: string; status: ItemStatus
  componentType: ComponentType | null; summary: string | null
  tags: string[]; memo: string | null; createdAt: string
}
type ItemDetail = ItemSummary & {
  rect: Rect; analysis: Analysis | null; error: string | null; analyzedAt: string | null
  source: { id: number; kind: "upload" | "url"; url: string | null; pageTitle: string | null; originalUrl: string }
}
type AnalysisStatus = { pending: number; failed: number; running: boolean; lastRunAt: string | null; nextRunAt: string | null }
```
이미지 URL 형식: `/images/<sourceId>/<파일명>.png` (DB에는 `images/...` 상대경로 저장).

---

### Task 1: 프로젝트 뼈대

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `boardui.json`, `.gitignore`, `.prettierrc`, `web/index.html`, `web/src/app/main.tsx`, `web/src/app/index.css`, `web/src/test-setup.ts`, `server/config.ts`, `server/app.ts`, `server/main.ts`
- Test: `server/app.test.ts`

**Interfaces:**
- Produces: `createApp(deps: AppDeps): Hono` (`server/app.ts`, 이후 Task가 `AppDeps` 에 필드를 추가), `config` 객체 `{ DATA_DIR, PORT: 4100, INTERVAL_MS, MAX_UPLOAD_BYTES: 20 * 1024 * 1024 }`
- npm 스크립트: `dev`(concurrently로 `node --watch server/main.ts` + `vite`), `build`(`vite build` → `web/dist`), `start`(`node server/main.ts`, `web/dist` 정적 서빙), `test`(`vitest run`), `typecheck`(`tsc --noEmit`)

- [ ] **Step 1:** `git init`, `.gitignore` 에 `node_modules`, `data/`, `web/dist`.
- [ ] **Step 2:** 의존성 설치. 런타임: `react react-dom react-router @tanstack/react-query nuqs react-hook-form @hookform/resolvers zod sonner hono @hono/node-server playwright`. 개발: `vite @vitejs/plugin-react tailwindcss @tailwindcss/vite typescript @types/react @types/react-dom @types/node vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom concurrently prettier @ianvs/prettier-plugin-sort-imports prettier-plugin-tailwindcss`. 그 뒤 `npx playwright install chromium`.
- [ ] **Step 3:** `vite.config.ts`: `root: "web"`, `plugins: [react(), tailwindcss()]`, alias `@` → `web/src`, `@common` → `common`, `server.proxy` 의 `/api`, `/images` → `http://127.0.0.1:4100`, `build.outDir: "dist"`. Vitest `test.projects`: `server`(environment `node`, include `server/**/*.test.ts`, `common/**/*.test.ts`, `scripts/**/*.test.mjs`) / `web`(environment `jsdom`, include `web/src/**/*.test.{ts,tsx}`, setupFiles `web/src/test-setup.ts` — `vite-spa.md` §6 내용).
- [ ] **Step 4:** `tsconfig.json`: `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `allowImportingTsExtensions`, `noEmit`, `jsx: react-jsx`, paths `@/*` → `web/src/*`, `@common/*` → `common/*`.
- [ ] **Step 5:** BoardUI 설치. `boardui.json` 으로 경로를 `web/src/shared/ui`(components), `web/src/shared/lib`(utils · lib · hooks), `web/src/app/styles`(styles), alias는 `@/shared/ui` 등으로 지정하고 `npx boardui@latest init --yes`. CLI가 이 구성을 못 받으면 공식 문서의 Manual installation 절차로 같은 위치에 복사. `index.css` 에서 BoardUI `globals.css` import, `index.html` 에서 Inter 로드 후 `<html>` 에 `--font-inter` 지정.
- [ ] **Step 6: 실패하는 테스트**

```ts
// server/app.test.ts
test("GET /api/health 는 ok를 돌려준다", async () => {
  const res = await createApp(testDeps()).request("/api/health")
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ ok: true })
})
```
`testDeps()` 는 이 파일 안 헬퍼로, 이후 Task에서 in-memory DB와 임시 폴더를 채운다.

- [ ] **Step 7:** `npm test -- server/app.test.ts` → FAIL.
- [ ] **Step 8:** `createApp` 에 `/api/health` 구현, `main.ts` 는 `serve({ fetch: app.fetch, port, hostname: "127.0.0.1" })`, `web/dist` 가 있으면 정적 서빙 + SPA 폴백(`/api`, `/images` 제외).
- [ ] **Step 9:** `npm test` PASS, `npm run dev` 후 `http://localhost:5173` 에 빈 화면이 뜨고 `/api/health` 가 프록시되는지 확인.
- [ ] **Step 10:** 커밋 `chore: 프로젝트 뼈대`

---

### Task 2: 공통 — 컴포넌트 종류와 분석 스키마

**Files:**
- Create: `common/component-types.ts`, `common/analysis-schema.ts`
- Test: `common/analysis-schema.test.ts`

**Interfaces:**
- Produces:
  - `COMPONENT_TYPES = ["nav","hero","section","card","button","form","pricing","list","modal","footer","typography","color","illustration","other"] as const`, `type ComponentType`
  - `COMPONENT_LABELS: Record<ComponentType, string>` = 내비게이션/헤더, 히어로, 섹션 레이아웃, 카드, 버튼, 폼·입력, 가격표, 리스트·테이블, 모달·오버레이, 푸터, 타이포그래피, 색 조합, 아이콘·일러스트, 기타
  - `analysisSchema` (zod): `componentType: z.enum(COMPONENT_TYPES)`, `summary`, `whyGood`, `typography`, `layout`, `details`, `buildHints` (모두 비지 않은 문자열), `colors: { hex: /^#[0-9a-fA-F]{6}$/, role: string }[]`, `mood: string[]`, `tags: string[]`
  - `type Analysis = z.infer<typeof analysisSchema>`, `analysisJsonSchema = z.toJSONSchema(analysisSchema)`

- [ ] **Step 1: 실패하는 테스트**

```ts
test("정상 분석 결과를 통과시킨다", () => {
  expect(analysisSchema.safeParse(validAnalysis).success).toBe(true)
})
test("목록에 없는 componentType은 거부한다", () => {
  expect(analysisSchema.safeParse({ ...validAnalysis, componentType: "banner" }).success).toBe(false)
})
test("hex가 아닌 색은 거부한다", () => {
  expect(analysisSchema.safeParse({ ...validAnalysis, colors: [{ hex: "blue", role: "bg" }] }).success).toBe(false)
})
test("JSON Schema에 componentType enum 14개가 들어 있다", () => {
  expect(analysisJsonSchema.properties.componentType.enum).toHaveLength(14)
})
```
- [ ] **Step 2:** 실행 → FAIL. **Step 3:** 구현. **Step 4:** PASS.
- [ ] **Step 5:** 커밋 `feat: 컴포넌트 종류와 분석 스키마`

---

### Task 3: DB와 저장소 함수

**Files:**
- Create: `server/db.ts`, `server/repo.ts`
- Test: `server/repo.test.ts`

**Interfaces:**
- Produces (`db` 는 `DatabaseSync`):
  - `openDb(path: string): DatabaseSync` — `PRAGMA foreign_keys = ON`, 테이블 없으면 생성. `":memory:"` 지원.
  - 테이블: `sources(id INTEGER PK, kind, url, page_title, original_path, created_at)`, `items(id INTEGER PK, source_id → sources ON DELETE CASCADE, crop_path, crop_x, crop_y, crop_w, crop_h, memo, status, component_type, summary, tags, colors, analysis, error, created_at, analyzed_at)`, `settings(key PK, value)`. `tags` · `colors` 는 검색용으로 공백 구분 문자열, `analysis` 는 JSON 문자열.
  - `createSource(db, s: { kind: "upload" | "url"; url?: string; pageTitle?: string; originalPath: string }): number`
  - `getSource(db, id: number): SourceRow | undefined`
  - `createItem(db, i: { sourceId: number; cropPath: string; rect: Rect; memo?: string }): number` — status `pending`
  - `listItems(db, f: { component?: ComponentType; status?: ItemStatus; q?: string; color?: string }): ItemSummary[]` — `q` 는 summary · tags · memo LIKE, `color` 는 colors LIKE(대소문자 무시), 최신순
  - `getItem(db, id: number): ItemDetail | undefined`
  - `updateItem(db, id: number, p: { componentType?: ComponentType; tags?: string[]; memo?: string | null }): boolean` — 성공 시 `taste_dirty = 1`
  - `deleteItem(db, id: number): { cropPath: string; orphanOriginalPath: string | null } | null` — 원본에 남은 항목이 없으면 source도 지우고 그 경로 반환. `taste_dirty = 1`
  - `claimPending(db): ItemRow[]` — 모든 `pending` 을 `analyzing` 으로 바꾸고 반환
  - `saveAnalysis(db, id: number, a: Analysis): boolean` — 행이 없으면 `false`
  - `markFailed(db, id: number, error: string): void`, `setPending(db, id: number): boolean`
  - `resetStuck(db): number` — `analyzing` → `pending`
  - `countByStatus(db): Record<ItemStatus, number>`
  - `listDoneForTaste(db): { id: number; componentType: ComponentType; memo: string | null; analysis: Analysis }[]`
  - `getSetting(db, key: "taste_dirty" | "last_run_at" | "taste_updated_at"): string | null`, `setSetting(db, key, value: string): void`
- 서버 응답용 변환에서 `cropUrl = "/" + crop_path` (슬래시 정규화).

- [ ] **Step 1: 실패하는 테스트** (각 테스트는 `openDb(":memory:")`)

```ts
test("항목을 만들면 pending이고 목록에 나온다")
test("claimPending은 pending을 analyzing으로 바꾸고 반환한다")
test("saveAnalysis는 componentType·summary·tags·colors 컬럼을 채우고 done으로 바꾼다")
test("삭제된 항목에 saveAnalysis하면 false를 돌려준다")             // Review Focus 5
test("resetStuck은 analyzing을 pending으로 되돌린다")               // Review Focus 2
test("마지막 항목을 지우면 원본 경로를 orphanOriginalPath로 돌려준다")
test("updateItem과 deleteItem은 taste_dirty를 1로 만든다")
test("listItems는 component·q·color로 거른다")                     // q="그라데이션"이 memo에 맞음, color="#2f4a6d"가 대문자 저장값에 맞음
```
- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS.
- [ ] **Step 5:** 커밋 `feat: SQLite 저장소`

---

### Task 4: 원본 등록 · 항목 저장 · 조회 · 수정 · 삭제 API

**Files:**
- Create: `server/files.ts`
- Modify: `server/app.ts`
- Test: `server/app.test.ts`

**Interfaces:**
- Consumes: Task 3 repo 함수
- Produces: `AppDeps = { db: DatabaseSync; dataDir: string }` — Task 5가 `capture: CaptureFn`, Task 6이 `analysis: AnalysisRunner` 를 추가한다
  - `saveImage(dataDir: string, sourceId: number, name: string, data: Uint8Array): string` → 상대경로 `images/<sourceId>/<name>`
  - `removeFile(dataDir: string, relPath: string): void` (없으면 무시)
- 라우트:
  - `POST /api/sources` multipart `file` (image/png · jpeg · webp, ≤ `MAX_UPLOAD_BYTES`) → `201 { sourceId, originalUrl }`. 아니면 `400 { message }`
  - `POST /api/sources/:id/items` multipart `crops`(파일 여러 개) + `meta`(JSON `[{ rect: Rect, memo?: string }]`, crops와 개수 같아야 함, 1개 이상) → `201 { itemIds: number[] }`. 저장만 하고 분석은 시작하지 않는다(주기 · 버튼으로만 분석). 원본 없으면 404
  - `GET /api/items?component&status&q&color` → `{ items: ItemSummary[] }`
  - `GET /api/items/:id` → `ItemDetail` / 404
  - `PATCH /api/items/:id` `{ componentType?, tags?, memo? }` (zod 검증) → `200 ItemDetail`
  - `DELETE /api/items/:id` → `204`, 이미지 파일 삭제
  - `GET /images/*` → `dataDir/images` 정적 서빙 (경로 탈출 차단)

- [ ] **Step 1: 실패하는 테스트**

```ts
test("이미지 업로드 후 영역 2개를 저장하면 항목 2개가 pending으로 생긴다")
test("이미지가 아닌 파일 업로드는 400")
test("crops와 meta 개수가 다르면 400")
test("PATCH로 componentType을 바꾸면 상세에 반영된다")
test("DELETE 후 상세는 404이고 자른 이미지 파일이 지워진다")
test("/images/../archive.db 요청은 404")
```
- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS.
- [ ] **Step 5:** 커밋 `feat: 원본·항목 API`

---

### Task 5: URL 캡처

**Files:**
- Create: `server/capture.ts`
- Modify: `server/app.ts`, `server/main.ts`
- Test: `server/capture.test.ts`, `server/app.test.ts`

**Interfaces:**
- Produces:
  - `validateCaptureUrl(input: string): URL | null` — `http:` · `https:` 만 통과
  - `type CaptureFn = (url: URL) => Promise<{ png: Uint8Array; pageTitle: string }>`
  - `capturePage: CaptureFn` — chromium headless, 뷰포트 1440×900, `goto` 타임아웃 30초(`load` 후 1초 대기), 전체 페이지 캡처, 높이 12000px 초과면 `clip` 으로 위에서 12000px만. 브라우저는 매번 열고 닫는다 *(ponytail: 요청마다 브라우저 실행 — 느리면 재사용)*
  - `POST /api/captures` `{ url }` → `201 { sourceId, originalUrl, pageTitle }`. 잘못된 URL `400`, 캡처 실패 `502 { message }` (source · 파일 생성 안 함)

- [ ] **Step 1: 실패하는 테스트**

```ts
test.each(["file:///C:/x", "javascript:alert(1)", "ftp://a.b", "그냥글자"])("%s 는 거부한다", (u) => {
  expect(validateCaptureUrl(u)).toBeNull()
})
test("https URL은 통과한다", () => expect(validateCaptureUrl("https://example.com")?.hostname).toBe("example.com"))
// app.test.ts — 가짜 capture 주입
test("캡처 성공 시 kind=url 원본이 생기고 201")
test("capture가 throw하면 502이고 sources가 비어 있다")
```
- [ ] **Step 2:** FAIL. **Step 3:** 구현, `main.ts` 에서 실제 `capturePage` 주입. **Step 4:** PASS.
- [ ] **Step 5:** 수동 확인: `curl -X POST localhost:4100/api/captures -H "content-type: application/json" -d "{\"url\":\"https://www.boardui.com\"}"` → `data/images/<id>/original.png` 가 생기고 높이 ≤ 12000.
- [ ] **Step 6:** 커밋 `feat: URL 전체 페이지 캡처`

---

### Task 6: 항목 분석 실행 (claude CLI)

**Files:**
- Create: `server/analysis/claude-runner.ts`, `server/analysis/item-prompt.ts`, `server/analysis/run-analysis.ts`
- Modify: `server/app.ts`, `server/main.ts`
- Test: `server/analysis/run-analysis.test.ts`, `server/analysis/item-prompt.test.ts`

**Interfaces:**
- Consumes: Task 2 `analysisSchema` · `analysisJsonSchema`, Task 3 repo
- Produces:
  - `type RunClaude = (o: { prompt: string; jsonSchema?: object; addDir: string; timeoutMs: number }) => Promise<{ structured?: unknown; text: string }>`
  - `runClaude: RunClaude` — `spawn("claude", ["-p", "--output-format", "json", "--allowedTools", "Read", "--add-dir", addDir, ...(jsonSchema ? ["--json-schema", JSON.stringify(jsonSchema)] : [])])`, 프롬프트는 **stdin** 으로 전달(Windows 인자 길이 · 따옴표 문제 회피), `shell: false`, 타임아웃 시 kill 후 reject. stdout JSON에서 `structured_output` → `structured`, `result` → `text`. 종료 코드 ≠ 0 이거나 `is_error` 면 stderr/result로 reject.
  - `buildItemPrompt(i: { cropAbsPath: string; originalAbsPath: string; memo: string | null }): string` — 한국어 지시. 자른 이미지를 Read로 보고 원본은 맥락용, 메모가 있으면 그 부분 중심, 구체적으로(색 hex, 모서리 · 간격 · 그림자 느낌), "깔끔하고 모던한" 같은 일반론 금지, 결과는 스키마 JSON.
  - `createAnalysisRunner(d: { db; dataDir; runClaude: RunClaude; rebuildTaste: () => Promise<void>; intervalMs: number }): AnalysisRunner`
  - `type AnalysisRunner = { run(): Promise<{ started: boolean }>; status(): AnalysisStatus; start(): void; stop(): void }`
    - `run()`: 이미 돌고 있으면 즉시 `{ started: false }`. 아니면 잠금 → `claimPending` → 항목마다 순서대로 `runClaude`(타임아웃 180초) → `analysisSchema.safeParse(structured)` 성공이면 `saveAnalysis`, 실패 · 예외면 `markFailed(짧은 한국어 사유 + 원문 앞 200자)` → 성공 ≥ 1 또는 `taste_dirty = 1` 이면 `rebuildTaste()` → `last_run_at` 기록 → 잠금 해제(finally). `run()` 은 작업을 시작만 하고 바로 `{ started: true }` 를 돌려준다(작업은 백그라운드).
    - `start()`: `setInterval(run, intervalMs)` + `nextRunAt` 계산, `stop()`: 해제
  - 라우트: `GET /api/status` → `AnalysisStatus`, `POST /api/analysis/run` → `202 { started }`, `POST /api/items/:id/reanalyze` → `setPending` 후 `run()` → `202`
  - `main.ts`: 시작 시 `resetStuck(db)` → `runner.start()`

- [ ] **Step 1: 실패하는 테스트** (가짜 `runClaude`, in-memory DB, `rebuildTaste` 는 `vi.fn()`)

```ts
test("pending 항목을 분석해 done으로 저장하고 rebuildTaste를 한 번 부른다")
test("스키마에 안 맞는 결과면 failed와 error를 남긴다")
test("runner 오류면 failed로 남기고 잠금을 푼다")                 // Review Focus 1 — 이후 run()이 다시 started:true
test("실행 중에 run()을 또 부르면 started:false")
test("분석 중 삭제된 항목의 결과는 오류 없이 버린다")             // Review Focus 5
test("새 분석이 없어도 taste_dirty면 rebuildTaste를 부른다")
test("buildItemPrompt는 메모가 있으면 메모 문장을 포함한다")
```
- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS.
- [ ] **Step 5: 실제 CLI 스모크**: 이미지 하나로 `runClaude` 를 직접 호출하는 일회성 스크립트(스크래치 폴더)로 `structured_output` 필드 이름과 `--allowedTools Read` 로 이미지가 읽히는지 확인. 필드 이름이 다르면 `claude-runner.ts` 만 고친다.
- [ ] **Step 6:** 커밋 `feat: claude CLI 항목 분석`

---

### Task 7: 취향 프로필 재생성

**Files:**
- Create: `server/analysis/taste.ts`
- Modify: `server/app.ts`, `server/main.ts`
- Test: `server/analysis/taste.test.ts`

**Interfaces:**
- Consumes: `listDoneForTaste`, `RunClaude`
- Produces:
  - `rebuildTaste(d: { db; dataDir; runClaude: RunClaude; chunkThreshold?: number /* 기본 150 */ }): Promise<void>`
    - 완료 항목 0개면 `taste.md` 를 "아직 분석된 항목이 없어요" 한 줄로 쓰고 끝
    - ≤ 기준: 항목 전체(id, 종류, 메모, 분석 JSON — 이미지 제외)를 한 프롬프트로 → 마크다운
    - \> 기준: 컴포넌트 종류별로 나눠 각각 요약 → 그 요약들로 전체 프로필 한 번 더
    - 프롬프트 요구: `## 전체 취향`(색 · 타이포 · 레이아웃 · 디테일 · 분위기), `## 컴포넌트별 취향`(항목이 있는 종류만), 각 경향 뒤에 근거 `#id`, 여러 항목에 반복되는 것만, 일반론 금지
    - 결과를 `data/taste.md` 에 쓰고 `taste_updated_at` 갱신, `taste_dirty = 0`
  - `GET /api/taste` → `{ markdown: string; updatedAt: string | null }` (파일 없으면 빈 문자열)

- [ ] **Step 1: 실패하는 테스트**

```ts
test("완료 항목이 기준 이하면 runClaude를 한 번 부르고 taste.md를 쓴다")
test("기준을 넘으면 종류별 호출 뒤 합치는 호출을 한 번 더 한다")   // chunkThreshold: 2, 종류 2개 → 호출 3번
test("재생성 후 taste_dirty는 0이다")
test("삭제된 항목 id는 프롬프트에 들어가지 않는다")
```
- [ ] **Step 2:** FAIL. **Step 3:** 구현, `main.ts` 에서 runner에 주입. **Step 4:** PASS.
- [ ] **Step 5:** 커밋 `feat: 취향 프로필 재생성`

---

### Task 8: 웹 기반 — 앱 조립 · 헤더 · 분석 상태

**Files:**
- Create: `web/src/app/{providers.tsx,query-client.ts,route-config.tsx,router.tsx,layouts/root-layout.tsx,layouts/root-error-boundary.tsx}`, `web/src/shared/api/{api-client.ts,to-user-message.ts}`, `web/src/shared/config/routes.ts`, `web/src/shared/lib/use-confirm.tsx`, `web/src/entities/analysis/{api/analysis-keys.ts,api/use-analysis-status.ts,index.ts}`, `web/src/entities/item/{api/item-keys.ts,index.ts}`, `web/src/entities/taste/{api/taste-keys.ts,index.ts}` (헤더가 무효화에 쓰므로 키만 먼저), `web/src/features/analysis-run/{api/use-run-analysis.ts,ui/run-analysis-button.tsx,index.ts}`, `web/src/widgets/header/{ui/header.tsx,index.ts}`, 빈 page 4개(`pages/{capture,archive,item,taste}/ui/*-page.tsx` + `index.ts`)
- Test: `web/src/features/analysis-run/ui/run-analysis-button.test.tsx`

**Interfaces:**
- `api-client.ts` · `to-user-message.ts` 는 `guide.md` §4.1 · §4.2 그대로
- `routes = { capture: "/", archive: "/archive", item: (id: number) => \`/items/${id}\`, itemPattern: "/items/:itemId", taste: "/taste" }`
- `useAnalysisStatus()` — `GET /api/status`, `refetchInterval`: 실행 중 3초, 아니면 30초
- `useRunAnalysis()` — `POST /api/analysis/run`, 성공 시 `analysisKeys.all` 무효화, `started:false` 면 `toast("이미 분석 중이에요")`, 실패 `toast.error(toUserMessage(err))`
- 헤더: 왼쪽 "Design Archive" + 내비(수집 · 둘러보기 · 내 취향), 오른쪽 "대기 N개 · 실패 N개" + `RunAnalysisButton`(실행 중이면 비활성 + "분석 중…"). 분석이 끝나면(running true→false) `itemKeys.all` · `tasteKeys.all` 무효화
- `use-confirm.tsx` 는 전역 CLAUDE.md 코드를 BoardUI 다이얼로그 컴포넌트로 바꿔 작성 (상단 X 없음)

- [ ] **Step 1: 실패하는 테스트**

```tsx
test("실행 중이면 분석 버튼이 비활성이고 '분석 중…'을 보여준다")
test("버튼을 누르면 POST /api/analysis/run을 호출한다")   // vi.spyOn(apiClient, "post")
```
- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS, `npm run typecheck`.
- [ ] **Step 5:** 커밋 `feat: 웹 기반과 헤더`

---

### Task 9: 수집 화면 — 원본 입력

**Files:**
- Create: `web/src/features/source-create/{api/use-upload-source.ts,api/use-capture-url.ts,model/capture-url-schema.ts,model/types.ts,lib/pick-image-file.ts,ui/source-input.tsx,ui/url-capture-form.tsx,index.ts}`
- Test: `web/src/features/source-create/lib/pick-image-file.test.ts`, `ui/url-capture-form.test.tsx`

**Interfaces:**
- Produces: `type CreatedSource = { sourceId: number; originalUrl: string; pageTitle?: string }`, `<SourceInput onCreated={(s: CreatedSource) => void} />`
  - 붙여넣기(Ctrl+V, 페이지 전체에서 듣기), 드래그앤드롭, 파일 선택 → `POST /api/sources`
  - URL 폼(react-hook-form + zod: http/https URL) → `POST /api/captures`, 캡처 중 버튼 잠금 + "페이지를 찍는 중이에요…"
- `pickImageFile(items: DataTransferItemList | FileList): File | null` — 첫 image/* 파일

- [ ] **Step 1: 실패하는 테스트**

```ts
test("이미지가 아닌 파일만 있으면 null")
test("여러 파일 중 첫 이미지 파일을 고른다")
test("URL이 아니면 폼 오류 'http 또는 https 주소를 넣어 주세요'를 보여준다")
```
- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS.
- [ ] **Step 5:** 커밋 `feat: 원본 입력`

---

### Task 10: 수집 화면 — 영역 선택 · 메모 · 저장

**Files:**
- Create: `web/src/features/crop-select/{lib/to-natural-rect.ts,lib/crop-to-blob.ts,model/use-crop-regions.ts,api/use-save-items.ts,ui/crop-canvas.tsx,ui/crop-region-list.tsx,ui/crop-select.tsx,index.ts}`, `web/src/pages/capture/ui/capture-page.tsx`
- Test: `lib/to-natural-rect.test.ts`, `model/use-crop-regions.test.ts`, `ui/crop-select.test.tsx`

**Interfaces:**
- Consumes: `CreatedSource` (Task 9)
- Produces:
  - `toNaturalRect(r: Rect, displayed: { w: number; h: number }, natural: { w: number; h: number }): Rect` — 비율 변환, 정수 반올림, 이미지 밖은 잘라냄, 최소 8×8 미만이면 `null` 반환형 `Rect | null`
  - `useCropRegions()` → `{ regions: { key: string; rect: Rect; memo: string }[]; add(rect); remove(key); setMemo(key, memo) }`
  - `cropToBlob(img: HTMLImageElement, r: Rect): Promise<Blob>` — canvas `drawImage` 후 PNG
  - `useSaveItems(sourceId)` — `POST /api/sources/:id/items`, 성공 시 `itemKeys.all` · `analysisKeys.all` 무효화 + `toast.success("N개를 저장했어요. 다음 분석 때 정리할게요")`
  - `<CropSelect source={CreatedSource} onSaved={() => void} />` — 이미지를 너비에 맞춰 표시, 마우스 드래그로 사각형 추가(여러 개), 영역 목록에 번호 · 메모 입력 · 삭제. 영역이 없으면 저장 시 전체 이미지 1개. 저장 중 잠금
  - `CapturePage`: 원본 없으면 `SourceInput`, 있으면 `CropSelect`. 저장 후 다시 입력 상태 + "둘러보기로 가기" 링크

- [ ] **Step 1: 실패하는 테스트**

```ts
test("화면 400px로 줄여 보인 2000px 이미지에서 (10,20,100,50)은 (50,100,500,250)이 된다", () => {
  expect(toNaturalRect({ x: 10, y: 20, w: 100, h: 50 }, { w: 400, h: 600 }, { w: 2000, h: 3000 }))
    .toEqual({ x: 50, y: 100, w: 500, h: 250 })
})
test("이미지 밖으로 나간 부분은 잘라낸다")
test("8px보다 작은 영역은 null")
test("영역을 추가·삭제하고 메모를 바꾼다")
test("영역 없이 저장하면 전체 이미지 크기 rect 하나를 보낸다")   // apiClient.post spy로 meta 확인
```
- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS.
- [ ] **Step 5:** 커밋 `feat: 영역 선택과 저장`

---

### Task 11: 둘러보기 · 상세 · 내 취향 화면

**Files:**
- Create: `web/src/entities/item/{model/types.ts,api/use-items.ts,api/use-item.ts,config/status-labels.ts,ui/item-status-badge.tsx,ui/item-card.tsx}`, `web/src/entities/taste/api/use-taste.ts`
- Modify: `web/src/entities/item/index.ts`, `web/src/entities/taste/index.ts` (Task 8에서 만든 키 파일 옆에 추가), `web/src/features/item-filter/{model/use-item-filters.ts,ui/item-filter-bar.tsx,index.ts}`, `web/src/features/item-edit/{model/item-edit-schema.ts,api/use-update-item.ts,api/use-delete-item.ts,api/use-reanalyze-item.ts,ui/item-edit-form.tsx,ui/item-actions.tsx,index.ts}`, `web/src/widgets/item-gallery/{ui/item-gallery.tsx,index.ts}`, `web/src/widgets/item-detail/{ui/item-detail.tsx,ui/analysis-view.tsx,ui/source-preview.tsx,index.ts}`, pages `archive` · `item` · `taste`
- Test: `features/item-filter/model/use-item-filters.test.tsx`, `widgets/item-gallery/ui/item-gallery.test.tsx`, `features/item-edit/ui/item-actions.test.tsx`

**Interfaces:**
- `itemKeys` (`guide.md` §5.2 모양): `all`, `lists()`, `list(f)`, `details()`, `detail(id)`
- `useItemFilters()` — nuqs `component`, `status`, `q`, `color`
- `ItemGallery`: 필터 바 + 카드 그리드(썸네일 · 종류 라벨 · 요약 · 상태 배지). 로딩 · 에러 · 빈 상태("아직 모은 디자인이 없어요" + 수집 화면 링크 / 필터 결과 없음은 "조건에 맞는 항목이 없어요")
- `ItemDetail`: 자른 이미지, 원본 위 영역 표시(`rect` 를 백분율 위치 박스로), 원본 URL 링크, 분석 결과(색 견본 + hex, 각 항목 문단), 실패면 error 표시, 메모
- `ItemEditForm`: componentType(select) · tags(쉼표 구분 입력) · memo → `PATCH`, 성공 `toast.success("저장했어요")`
- `ItemActions`: [다시 분석] → `POST reanalyze`, [삭제] → `useConfirm("이 항목을 지울까요?", "취향 프로필에서도 빠져요. 되돌릴 수 없어요.")` 후 `DELETE` → 둘러보기로 이동(이동은 호출부)
- `TastePage`: `GET /api/taste`, 마크다운을 `whitespace-pre-wrap` 텍스트로 표시 + 갱신 시각 *(ponytail: 마크다운 렌더러 없음 — 읽기 불편하면 react-markdown)*. 비었으면 "분석이 끝나면 여기에 취향이 정리돼요"
- `ItemRoute` 가 `useParams` → 숫자 아니면 404

- [ ] **Step 1: 실패하는 테스트**

```tsx
test("component 필터를 고르면 URL에 component=card가 생긴다")
test("항목이 없으면 빈 상태 문구를 보여준다")
test("failed 항목은 '실패' 배지를 보여준다")
test("삭제 확인에서 취소하면 DELETE를 부르지 않는다")
```
- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS, `npm run typecheck`.
- [ ] **Step 5:** 커밋 `feat: 둘러보기·상세·취향 화면`

---

### Task 12: 스킬용 조회 CLI

**Files:**
- Create: `scripts/archive.mjs`
- Test: `scripts/archive.test.mjs`

**Interfaces:**
- 경로: 스크립트 위치 기준 `../data` (환경변수 `DESIGN_ARCHIVE_DATA` 로 바꿀 수 있음 — 테스트용)
- `node scripts/archive.mjs taste` → `taste.md` 내용 출력. 파일 · DB 없으면 아무것도 출력하지 않고 종료 코드 0
- `node scripts/archive.mjs search [--component card] [--q 키워드] [--limit 8]` → JSON 배열 `[{ id, componentType, summary, whyGood, memo, tags, colors, cropPath(절대경로), originalPath(절대경로) }]`, `done` 만, 최신순
- `node scripts/archive.mjs get <id>` → 단일 항목 + 전체 `analysis`
- 서버 코드를 import하지 않고 `node:sqlite` 로 직접 읽기 전용(`readOnly: true`)으로 연다

- [ ] **Step 1: 실패하는 테스트** (임시 폴더에 `openDb` 로 DB 만들고 `execFileSync("node", [script, ...], { env: { DESIGN_ARCHIVE_DATA } })`)

```js
test("search --component card는 done인 카드만 절대 경로와 함께 돌려준다")
test("DB가 없으면 taste는 빈 출력, 종료 코드 0")
test("get은 analysis 전체를 돌려준다")
```
- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS.
- [ ] **Step 5:** 커밋 `feat: 스킬용 조회 CLI`

---

### Task 13: 전역 스킬 · 전체 확인

**Files:**
- Create: `C:/Users/chang/dotfiles/claude/skills/design-archive/SKILL.md`, 링크 `C:/Users/chang/.claude/skills/design-archive` → 위 폴더
- Create: `README.md` (실행 방법: `npm install`, `npx playwright install chromium`, `npm run build && npm start`, `claude` 로그인 필요)

**SKILL.md 내용 (설계 §5.7 그대로 옮김)**
- frontmatter `description`: 웹페이지 · UI 화면 · 컴포넌트를 **새로** 만들거나 디자인할 때, 또는 사용자가 "내 취향으로", "아카이브 참고해서"라고 할 때. 기존 화면을 조금 고치는 작업에는 쓰지 않는다.
- 본문 순서: 0) 프로젝트 디자인 기준 확인(DESIGN.md · 디자인 시스템 · 토큰 · 피그마 시안 · Waple · COVA, 그리고 `building-waple-ui` · `build-design` · `figma-publish` · `cova-apply-guide` 가 우선) → 기준이 비워 둔 부분만 반영 1) `node D:/project/git/design-archive/scripts/archive.mjs taste` 2) 필요한 컴포넌트마다 `search --component <종류> --q <키워드>` (종류 id 14개 목록 포함) 3) 필요하면 `cropPath` 이미지를 Read 4) 시작 전 "이 레퍼런스를 참고할게요"(#id + 요약) 5) 베끼지 말고 색 경향 · 여백 · 디테일을 반영. 출력이 비면 조용히 원래 작업.

- [ ] **Step 1:** SKILL.md 작성, PowerShell `New-Item -ItemType SymbolicLink` 로 링크(기존 스킬 링크와 같은 방식).
- [ ] **Step 2:** `npm test` · `npm run typecheck` 전부 통과.
- [ ] **Step 3: 화면 점검** (`playwright-cli` 스킬, 백그라운드): `npm run build && npm start` 후 1440px · 390px 두 너비에서 — 업로드 → 영역 2개 선택 → 메모 → 저장 → [지금 분석] → 둘러보기에서 done 카드 2개 → 상세에서 분석 결과 · 원본 영역 박스 위치 측정 → 종류 수정 → 삭제 확인 다이얼로그 → 내 취향 화면. 헤더 · 그리드 · 영역 박스의 computed style과 요소 간 거리를 측정해 깨짐이 없는지 확인. URL 캡처도 한 번(`https://www.boardui.com`).
- [ ] **Step 4: 스킬 확인**: 다른 빈 폴더에서 Claude Code에 "카드형 블로그 목록 화면 만들어줘"라고 했을 때 스킬이 켜져 `taste` · `search` 를 실행하고 참고 레퍼런스를 먼저 보여주는지 확인.
- [ ] **Step 5:** 커밋 `feat: 전역 스킬과 README`
