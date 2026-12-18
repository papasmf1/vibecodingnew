import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { deletePostAction } from "@/app/actions/posts";
import { DeletePostButton } from "@/components/delete-post-button";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getPost } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { getCurrentUserId } from "@/lib/session";

export default function PostPage({ params }: PageProps<"/board/[id]">) {
  return (
    <div className="py-8">
      <Suspense fallback={<p className="py-10 text-center text-sm text-muted-foreground">불러오는 중...</p>}>
        <PostDetail params={params} />
      </Suspense>
    </div>
  );
}

async function PostDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const postId = Number(id);
  if (!Number.isInteger(postId)) notFound();

  const [post, userId] = await Promise.all([getPost(postId), getCurrentUserId()]);
  if (!post) notFound();
  const isAuthor = userId === post.author;
  const edited = post.updatedAt !== post.createdAt;

  return (
    <Card>
      <CardHeader className="gap-2">
        <CardTitle className="text-2xl break-words">{post.title}</CardTitle>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span>
            작성자 <span className="font-medium text-foreground">{post.author}</span>
          </span>
          <span>{formatDate(post.createdAt, true)}</span>
          {edited && <span>(수정됨 {formatDate(post.updatedAt, true)})</span>}
        </div>
      </CardHeader>
      <Separator />
      <CardContent className="min-h-48 py-6">
        <p className="leading-7 break-words whitespace-pre-wrap">{post.content}</p>
      </CardContent>
      <CardFooter className="justify-between gap-2">
        <Link href="/board" className={buttonVariants({ variant: "outline", size: "sm" })}>
          <ArrowLeft /> 목록
        </Link>
        {isAuthor && (
          <div className="flex gap-2">
            <Link href={`/board/${post.id}/edit`} className={buttonVariants({ variant: "secondary", size: "sm" })}>
              <Pencil /> 수정
            </Link>
            <DeletePostButton action={deletePostAction.bind(null, post.id)} />
          </div>
        )}
      </CardFooter>
    </Card>
  );
}
