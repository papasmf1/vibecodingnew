"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { PostState } from "@/app/actions/posts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  action: (prev: PostState, formData: FormData) => Promise<PostState>;
  defaultValues?: { title: string; content: string };
  submitLabel: string;
  cancelHref: string;
};

export function PostForm({ action, defaultValues, submitLabel, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state?.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor="title">제목</Label>
        <Input
          id="title"
          name="title"
          maxLength={100}
          defaultValue={state?.title ?? defaultValues?.title}
          placeholder="제목을 입력하세요"
          required
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="content">내용</Label>
        <Textarea
          id="content"
          name="content"
          rows={14}
          maxLength={10000}
          defaultValue={state?.content ?? defaultValues?.content}
          placeholder="내용을 입력하세요"
          required
        />
      </div>
      <div className="flex justify-end gap-2">
        <Link href={cancelHref} className={buttonVariants({ variant: "outline" })}>
          취소
        </Link>
        <Button type="submit" disabled={pending}>
          {pending ? "저장 중..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
