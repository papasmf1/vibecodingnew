import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { createHmac, randomBytes, scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { findUser } from "@/lib/db";

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: string,
  keylen: number,
) => Promise<Buffer>;

const COOKIE_NAME = "demoboard_session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7일

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET 환경 변수를 설정하세요.");
  }
  return "dev-only-insecure-secret-change-me";
}

/* ---------- 비밀번호 해시 (scrypt) ---------- */

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = (await scryptAsync(password, salt, 64)).toString("hex");
  return { salt, hash };
}

export async function verifyPassword(password: string, salt: string, hash: string) {
  const derived = await scryptAsync(password, salt, 64);
  const stored = Buffer.from(hash, "hex");
  return stored.length === derived.length && timingSafeEqual(stored, derived);
}

/* ---------- 서명된 세션 쿠키 ---------- */

type SessionPayload = { userId: string; exp: number };

function sign(value: string) {
  return createHmac("sha256", getSecret()).update(value).digest("base64url");
}

function encode(payload: SessionPayload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

function decode(token: string): SessionPayload | null {
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = Buffer.from(sign(body));
  const actual = Buffer.from(sig);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as SessionPayload;
    if (typeof payload.userId !== "string" || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function createSession(userId: string) {
  const exp = Date.now() + MAX_AGE * 1000;
  (await cookies()).set(COOKIE_NAME, encode({ userId, exp }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function deleteSession() {
  (await cookies()).delete(COOKIE_NAME);
}

/** 로그인한 사용자 아이디. 로그인하지 않았으면 null */
export async function getCurrentUserId() {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  await io(); // 만료 시간 비교(Date.now)는 요청 시점에 수행
  const userId = decode(token)?.userId;
  if (!userId) return null;
  // 쿠키가 유효해도 DB에 없는 사용자(삭제됨, DB 교체 등)는 로그아웃 상태로 취급
  const user = await findUser(userId);
  return user?.id ?? null;
}
