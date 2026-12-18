import "server-only";
import { neon } from "@neondatabase/serverless";

export type User = {
  id: string; // 로그인 아이디
  passwordHash: string;
  salt: string;
  createdAt: string;
};

export type Post = {
  id: number;
  title: string;
  content: string;
  author: string; // User.id
  createdAt: string;
  updatedAt: string;
};

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL 환경 변수를 .env 파일에 설정하세요.");
}

const sql = neon(process.env.DATABASE_URL);

/* ---------- 스키마 (최초 1회 자동 생성) ---------- */

let schemaReady: Promise<void> | null = null;

function ensureSchema() {
  schemaReady ??= (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id            VARCHAR(20) PRIMARY KEY,
        password_hash TEXT        NOT NULL,
        salt          TEXT        NOT NULL,
        created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
    // 아이디는 대소문자 구분 없이 중복 불가
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS users_id_lower_idx ON users (lower(id))`;
    await sql`
      CREATE TABLE IF NOT EXISTS posts (
        id         SERIAL PRIMARY KEY,
        title      VARCHAR(100) NOT NULL,
        content    TEXT         NOT NULL,
        author     VARCHAR(20)  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ  NOT NULL DEFAULT now()
      )`;
    await sql`
      CREATE TABLE IF NOT EXISTS app_settings (
        key   TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )`;
  })().catch((err) => {
    schemaReady = null; // 실패하면 다음 요청에서 다시 시도
    throw err;
  });
  return schemaReady;
}

/* ---------- 행 → 객체 변환 ---------- */

type Row = Record<string, unknown>;
const iso = (v: unknown) => new Date(v as string | Date).toISOString();

const toUser = (r: Row): User => ({
  id: r.id as string,
  passwordHash: r.password_hash as string,
  salt: r.salt as string,
  createdAt: iso(r.created_at),
});

const toPost = (r: Row): Post => ({
  id: Number(r.id),
  title: r.title as string,
  content: r.content as string,
  author: r.author as string,
  createdAt: iso(r.created_at),
  updatedAt: iso(r.updated_at),
});

/* ---------- App settings ---------- */

/**
 * key 에 저장된 값을 돌려준다. 없으면 createValue() 로 만들어 저장한다.
 * 여러 서버 인스턴스가 동시에 호출해도 처음 저장된 값 하나만 쓰인다.
 */
export async function getOrCreateSetting(key: string, createValue: () => string) {
  await ensureSchema();
  await sql`
    INSERT INTO app_settings (key, value) VALUES (${key}, ${createValue()})
    ON CONFLICT (key) DO NOTHING`;
  const rows = await sql`SELECT value FROM app_settings WHERE key = ${key}`;
  return rows[0].value as string;
}

/* ---------- Users ---------- */

export async function findUser(id: string) {
  await ensureSchema();
  const rows = await sql`SELECT * FROM users WHERE lower(id) = lower(${id}) LIMIT 1`;
  return rows[0] ? toUser(rows[0]) : null;
}

/** 가입 성공 시 true, 이미 있는 아이디면 false */
export async function createUser(user: User) {
  await ensureSchema();
  const rows = await sql`
    INSERT INTO users (id, password_hash, salt, created_at)
    VALUES (${user.id}, ${user.passwordHash}, ${user.salt}, ${user.createdAt})
    ON CONFLICT DO NOTHING
    RETURNING id`;
  return rows.length > 0;
}

/* ---------- Posts ---------- */

export async function listPosts(page: number, pageSize: number, query?: string) {
  await ensureSchema();
  const offset = (page - 1) * pageSize;
  // LIKE 특수문자(%, _, \)는 이스케이프해서 글자 그대로 검색
  const pattern = query ? `%${query.replace(/[\\%_]/g, "\\$&")}%` : null;

  const [rows, countRows] = await Promise.all([
    sql`
      SELECT * FROM posts
      WHERE ${pattern}::text IS NULL OR title ILIKE ${pattern} OR content ILIKE ${pattern}
      ORDER BY id DESC
      LIMIT ${pageSize} OFFSET ${offset}`,
    sql`
      SELECT count(*)::int AS total FROM posts
      WHERE ${pattern}::text IS NULL OR title ILIKE ${pattern} OR content ILIKE ${pattern}`,
  ]);

  return { posts: rows.map(toPost), total: Number(countRows[0]?.total ?? 0) };
}

export async function getPost(id: number) {
  await ensureSchema();
  const rows = await sql`SELECT * FROM posts WHERE id = ${id}`;
  return rows[0] ? toPost(rows[0]) : null;
}

export async function createPost(data: Pick<Post, "title" | "content" | "author">) {
  await ensureSchema();
  const rows = await sql`
    INSERT INTO posts (title, content, author)
    VALUES (${data.title}, ${data.content}, ${data.author})
    RETURNING *`;
  return toPost(rows[0]);
}

/** 작성자 본인의 글일 때만 수정. 성공 시 true */
export async function updatePost(id: number, author: string, data: Pick<Post, "title" | "content">) {
  await ensureSchema();
  const rows = await sql`
    UPDATE posts SET title = ${data.title}, content = ${data.content}, updated_at = now()
    WHERE id = ${id} AND author = ${author}
    RETURNING id`;
  return rows.length > 0;
}

/** 작성자 본인의 글일 때만 삭제. 성공 시 true */
export async function deletePost(id: number, author: string) {
  await ensureSchema();
  const rows = await sql`DELETE FROM posts WHERE id = ${id} AND author = ${author} RETURNING id`;
  return rows.length > 0;
}
