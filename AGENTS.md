<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## BriefPost 콘텐츠·시각 자료 규칙

- **문체**: 모든 글과 UI 카피는 `docs/voice.md`의 해요체 기준을 따르고, 발행 전 `src/lib/humanizeGuard.ts`(`score <= 2.0`, 금지 표현·말투 혼용 0건)를 통과해야 합니다.
- **관점·휴먼터치(Information Gain)**: 단순 정보 나열을 피하고, 모든 글에 공식 팩트 기반의 `> **에디터 시선:** ...` 판단 콜아웃, 공고문 행간 함정 최소 1개, 상황별 A vs B 선택 기준을 포함합니다(가짜 1인칭 체험담·허위 수치 금지).
- **본문 이미지·시각 자료**: 모든 발행 글은 `docs/visual-policy.md`를 따릅니다.
  1. 대표 썸네일(`/api/thumb?slug=...`)
  2. 글별 실제 수치·H2 흐름을 자동 시각화하는 `EditorialInfographic`
  3. 본문 중간 주제 매칭 실사 1장 + `alt`·캡션(`ArticleInlinePhoto`, `public/images/posts/`)
  4. 관련 계산기가 있는 글은 실제 라이브 계산기 캡처 1장(`public/images/captures/tool-*.png`)
- **이미지 금지 사항**: 본문 마크다운에 출처 불명의 외부 이미지 URL, 깨진 `![](...)`, 가짜 캡처, 허위 수치 이미지를 넣지 않습니다.
- **목록·안내 박스 가독성**: 모든 불릿(`•`)·체크리스트·카드형 `li` 기호는 항상 텍스트 첫 줄과 같은 높이에 나란히 정렬합니다(`globals.css`의 `.article-content li p` 여백 초기화 + `MarkdownRenderer.tsx`의 `[&>p]:m-0`, `min-w-0`, `mt-[0.65em] shrink-0`). 번호 목록(`ol > li`)에는 파란 점 기호를 겹쳐 그리지 않습니다. 하단 안내 문구는 `> **정보 이용 안내:** 이 글은 ...`처럼 콜론(`:`)을 포함한 한 줄 볼드 라벨과 둥근 슬레이트 테두리·원형 `i` 아이콘 카드로 표시합니다(파란 세로 막대 미사용).
- **발행 리듬·비중복**: 애드센스 재심사 안정화 기간에는 `docs/seed-keywords-queue.json`의 비중복 키워드로 월·수·금 07:00 KST(주 3편, 1회 1편)만 발행합니다. 기존 글과 겹치는 지원금 공고는 새 글 대신 대표 글에 섹션을 덧붙여 갱신합니다.
