# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Backend (`backend/`)
```bash
npm install
cp .env.example .env   # JWT_SECRET 반드시 변경
npm run dev            # ts-node + nodemon, port 4000
npm run build          # tsc → dist/
npm start              # node dist/index.js
```

### Frontend (`frontend/`)
```bash
npm install
npm run dev            # Next.js 16 + Turbopack, port 3000
npm run build
npm run lint
```

> **Note:** This is Next.js 16 with Turbopack. `asChild` prop은 존재하지 않음 (Base UI 기반 shadcn/ui v4). 링크 버튼은 `<Link><Button>` 패턴 사용.

## 도메인 커스터마이징 체크리스트

이 템플릿을 새 프로젝트에 적용할 때 수정할 파일들:

| 파일 | 할 일 |
|---|---|
| `backend/src/models/db.ts` | 도메인 테이블 추가 |
| `backend/src/schemas/item.schema.ts` | 도메인 스키마로 교체 |
| `backend/src/routes/items.ts` | 도메인 라우트로 교체 (파일명도 변경) |
| `backend/src/index.ts` | 새 라우트 등록 |
| `frontend/src/types/index.ts` | 도메인 타입 추가 |
| `frontend/src/lib/api.ts` | 도메인 API 메서드 추가 |
| `frontend/src/components/shared/Navbar.tsx` | `APP_NAME`, 링크 수정 |
| `frontend/src/app/layout.tsx` | `metadata` 수정 |
| `frontend/src/app/page.tsx` | 메인 페이지 수정 |
| `frontend/src/app/items/` | 도메인 페이지로 교체 |

## Architecture

### 백엔드 요청 파이프라인
```
Request → rateLimiter → authenticate/optionalAuth → validate(zodSchema) → handler → errorHandler
```
- `validate()`는 `upload.single()` **이후**에 위치해야 함 (multer가 `req.body`를 먼저 채움)
- `authenticate` — 토큰 없으면 401 반환 / `optionalAuth` — 토큰 없어도 통과, `req.user`만 undefined

### 인증 흐름
- Access Token: 15분 수명, `localStorage.accessToken`
- Refresh Token: 7일 수명, `localStorage.refreshToken`, DB에 SHA-256 해시로 저장
- 갱신 시 기존 토큰 삭제 후 새 토큰 발급 (Rotation)
- `api.ts`의 `request()`가 401 수신 시 자동 갱신 + 재시도, 동시 요청은 `refreshPromise`로 중복 방지

### 스토리지
- `backend/src/services/storage.ts`: `AWS_*` 환경변수 4개 모두 있으면 S3, 없으면 로컬 자동 선택
- `getImageUrl(file)` — S3는 `file.location`, 로컬은 `BASE_URL/uploads/filename` 반환

### SSR 주의사항
- `router.push()`를 렌더 중 직접 호출하면 SSR에서 `ReferenceError: location is not defined` 발생
- 인증 보호 페이지는 `useEffect` 안에서 리다이렉트할 것
