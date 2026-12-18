"use server";

import { redirect } from "next/navigation";
import { createUser, findUser } from "@/lib/db";
import { createSession, deleteSession, hashPassword, verifyPassword } from "@/lib/session";

export type AuthState = { error?: string; id?: string } | undefined;

const ID_PATTERN = /^[a-zA-Z0-9_]{4,20}$/;

function safeNext(next: FormDataEntryValue | null) {
  const value = typeof next === "string" ? next : "";
  return value.startsWith("/") && !value.startsWith("//") ? value : "/board";
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const id = String(formData.get("id") ?? "").trim();
  const pwd = String(formData.get("pwd") ?? "");

  if (!ID_PATTERN.test(id)) {
    return { error: "아이디는 영문, 숫자, _ 로 4~20자여야 합니다.", id };
  }
  if (pwd.length < 4 || pwd.length > 100) {
    return { error: "비밀번호는 4자 이상이어야 합니다.", id };
  }

  const { salt, hash } = await hashPassword(pwd);
  const ok = await createUser({ id, salt, passwordHash: hash, createdAt: new Date().toISOString() });
  if (!ok) {
    return { error: "이미 사용 중인 아이디입니다.", id };
  }

  await createSession(id);
  redirect("/board");
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const id = String(formData.get("id") ?? "").trim();
  const pwd = String(formData.get("pwd") ?? "");

  if (!id || !pwd) {
    return { error: "아이디와 비밀번호를 입력하세요.", id };
  }

  const user = await findUser(id);
  if (!user || !(await verifyPassword(pwd, user.salt, user.passwordHash))) {
    return { error: "아이디 또는 비밀번호가 올바르지 않습니다.", id };
  }

  await createSession(user.id);
  redirect(safeNext(formData.get("next")));
}

export async function logout() {
  await deleteSession();
  redirect("/board");
}
