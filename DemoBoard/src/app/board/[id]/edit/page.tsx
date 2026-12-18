import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { updatePostAction } from "@/app/actions/posts";
import { PostForm } from "@/components/post-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPost } from "@/lib/db";
import { getCurrentUserId } from "@/lib/session";

export const metadata = { title: "글 수정 | DemoBoard" };

export default function EditPostPage({ params }: PageProps<"/board/[id]/edit">) {
  return (
    <div className="py-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">글 수정</CardTitle>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<p className="py-10 text-center text-sm text-muted-foreground">불러오는 중...</p>}>
            <EditForm params={params} />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}

async function EditForm({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const postId = Number(id);
  if (!Number.isInteger(postId)) notFound();

  const userId = await getCurrentUserId();
  if (!userId) redirect(`/login?next=/board/${postId}/edit`);

  const post = await getPost(postId);
  if (!post) notFound();
  if (post.author !== userId) redirect(`/board/${postId}`);

  return (
    <PostForm
      action={updatePostAction.bind(null, post.id)}
      defaultValues={{ title: post.title, content: post.content }}
      submitLabel="수정 완료"
      cancelHref={`/board/${post.id}`}
    />
  );
}
