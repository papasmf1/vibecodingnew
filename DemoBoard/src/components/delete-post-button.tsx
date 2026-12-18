"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DeletePostButton({ action }: { action: () => Promise<void> }) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm("이 글을 삭제할까요? 삭제한 글은 되돌릴 수 없습니다.")) e.preventDefault();
      }}
    >
      <Button type="submit" variant="destructive" size="sm">
        <Trash2 /> 삭제
      </Button>
    </form>
  );
}
