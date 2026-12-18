"use server";

import { redirect } from "next/navigation";
import { createPost, deletePost, updatePost } from "@/lib/db";
import { getCurrentUserId } from "@/lib/session";

export type PostState = { error?: string; title?: string; content?: string } | undefined;

function readFields(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  let error: string | undefined;
  if (!title) error = "제목을 입력하세요.";
  else if (title.length > 100) error = "제목은 100자 이내로 입력하세요.";
  else if (!content) error = "내용을 입력하세요.";
  else if (content.length > 10000) error = "내용은 10,000자 이내로 입력하세요.";
  return { title, content, error };
}

async function requireUser() {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login");
  return userId;
}

export async function createPostAction(_prev: PostState, formData: FormData): Promise<PostState> {
  const userId = await requireUser();
  const { title, content, error } = readFields(formData);
  if (error) return { error, title, content };

  const post = await createPost({ title, content, author: userId });
  redirect(`/board/${post.id}`);
}

export async function updatePostAction(
  postId: number,
  _prev: PostState,
  formData: FormData,
): Promise<PostState> {
  const userId = await requireUser();
  const { title, content, error } = readFields(formData);
  if (error) return { error, title, content };

  const ok = await updatePost(postId, userId, { title, content });
  if (!ok) return { error: "수정 권한이 없거나 글이 존재하지 않습니다.", title, content };
  redirect(`/board/${postId}`);
}

export async function deletePostAction(postId: number) {
  const userId = await requireUser();
  await deletePost(postId, userId);
  redirect("/board");
}
