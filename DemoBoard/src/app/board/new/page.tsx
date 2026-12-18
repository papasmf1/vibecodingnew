import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createPostAction } from "@/app/actions/posts";
import { PostForm } from "@/components/post-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentUserId } from "@/lib/session";

export const metadata = { title: "글쓰기 | DemoBoard" };

export default function NewPostPage() {
  return (
    <div className="py-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">글쓰기</CardTitle>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<p className="py-10 text-center text-sm text-muted-foreground">불러오는 중...</p>}>
            <NewPostForm />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}

async function NewPostForm() {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login?next=/board/new");
  return <PostForm action={createPostAction} submitLabel="등록" cancelHref="/board" />;
}
