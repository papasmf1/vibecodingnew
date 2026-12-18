# DemoBoard

Next.js 16 (App Router) + TypeScript + shadcn/ui 로 만든 게시판 데모입니다.

## 기능
- 회원가입 / 로그인 / 로그아웃 (아이디 + 비밀번호만 사용)
  - 비밀번호는 scrypt 로 해시 저장, 세션은 HMAC 서명된 httpOnly 쿠키 (7일)
- 게시글 목록(검색, 페이지네이션), 상세, 작성, 수정, 삭제
  - 글쓰기는 로그인 필요, 수정·삭제는 작성자 본인만 가능

## 실행
```bash
npm install
npm run dev   # http://localhost:3000
```

환경 변수 (git 에는 포함되지 않음):
- `.env` – `DATABASE_URL` (Neon PostgreSQL 접속 문자열)
- `.env.local` – `SESSION_SECRET` (선택. 없으면 무작위 키를 만들어 DB의 `app_settings` 테이블에 저장해 사용)

Vercel 에 배포할 때는 `DATABASE_URL` 만 설정하면 됩니다.

## 데이터
Neon PostgreSQL 에 저장합니다 (`@neondatabase/serverless`).
`users`, `posts`, `app_settings` 테이블은 첫 요청 때 자동으로 만들어집니다.

## 구조
- `src/lib/db.ts` – Neon PostgreSQL 쿼리
- `src/lib/session.ts` – 비밀번호 해시, 세션 쿠키
- `src/app/actions/` – 인증·게시글 Server Actions
- `src/app/board/` – 게시판 페이지
- `src/components/ui/` – shadcn/ui 컴포넌트
