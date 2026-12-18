import "server-only";
import { promises as fs } from "fs";
import path from "path";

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

type Database = {
  users: User[];
  posts: Post[];
  nextPostId: number;
};

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

const emptyDb = (): Database => ({ users: [], posts: [], nextPostId: 1 });

async function readDb(): Promise<Database> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    return { ...emptyDb(), ...JSON.parse(raw) };
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return emptyDb();
    throw err;
  }
}

async function writeDb(db: Database) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DB_FILE}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmp, DB_FILE);
}

// 쓰기 작업이 겹치지 않도록 순서대로 실행
let queue: Promise<unknown> = Promise.resolve();
function mutate<T>(fn: (db: Database) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const db = await readDb();
    const result = await fn(db);
    await writeDb(db);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

/* ---------- Users ---------- */

export async function findUser(id: string) {
  const db = await readDb();
  return db.users.find((u) => u.id.toLowerCase() === id.toLowerCase()) ?? null;
}

export async function createUser(user: User) {
  return mutate((db) => {
    if (db.users.some((u) => u.id.toLowerCase() === user.id.toLowerCase())) {
      return false;
    }
    db.users.push(user);
    return true;
  });
}

/* ---------- Posts ---------- */

export async function listPosts(page: number, pageSize: number, query?: string) {
  const db = await readDb();
  let posts = [...db.posts].sort((a, b) => b.id - a.id);
  if (query) {
    const q = query.toLowerCase();
    posts = posts.filter(
      (p) => p.title.toLowerCase().includes(q) || p.content.toLowerCase().includes(q),
    );
  }
  const total = posts.length;
  const start = (page - 1) * pageSize;
  return { posts: posts.slice(start, start + pageSize), total };
}

export async function getPost(id: number) {
  const db = await readDb();
  return db.posts.find((p) => p.id === id) ?? null;
}

export async function createPost(data: Pick<Post, "title" | "content" | "author">) {
  return mutate((db) => {
    const now = new Date().toISOString();
    const post: Post = { id: db.nextPostId++, ...data, createdAt: now, updatedAt: now };
    db.posts.push(post);
    return post;
  });
}

export async function updatePost(id: number, author: string, data: Pick<Post, "title" | "content">) {
  return mutate((db) => {
    const post = db.posts.find((p) => p.id === id);
    if (!post || post.author !== author) return false;
    post.title = data.title;
    post.content = data.content;
    post.updatedAt = new Date().toISOString();
    return true;
  });
}

export async function deletePost(id: number, author: string) {
  return mutate((db) => {
    const idx = db.posts.findIndex((p) => p.id === id);
    if (idx === -1 || db.posts[idx].author !== author) return false;
    db.posts.splice(idx, 1);
    return true;
  });
}
