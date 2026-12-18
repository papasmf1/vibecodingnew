import Link from "next/link";
import { Suspense } from "react";
import { PenSquare, Search } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listPosts } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata = { title: "게시판 | DemoBoard" };

const PAGE_SIZE = 10;

type SearchParams = Promise<{ page?: string; q?: string }>;

export default function BoardPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="py-8">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle className="text-xl">자유 게시판</CardTitle>
          <Link href="/board/new" className={buttonVariants({ size: "sm" })}>
            <PenSquare /> 글쓰기
          </Link>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<p className="py-10 text-center text-sm text-muted-foreground">불러오는 중...</p>}>
            <PostList searchParams={searchParams} />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}

async function PostList({ searchParams }: { searchParams: SearchParams }) {
  const { page: pageParam, q = "" } = await searchParams;
  const query = q.trim();
  const page = Math.max(1, Number.parseInt(pageParam ?? "1", 10) || 1);
  const { posts, total } = await listPosts(page, PAGE_SIZE, query);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const pageHref = (p: number) => {
    const params = new URLSearchParams();
    if (p > 1) params.set("page", String(p));
    if (query) params.set("q", query);
    const s = params.toString();
    return s ? `/board?${s}` : "/board";
  };

  return (
    <div className="flex flex-col gap-4">
      <form action="/board" className="flex gap-2">
        <Input name="q" defaultValue={query} placeholder="제목·내용 검색" className="max-w-xs" />
        <button type="submit" className={buttonVariants({ variant: "outline" })}>
          <Search /> 검색
        </button>
      </form>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16 text-center">번호</TableHead>
            <TableHead>제목</TableHead>
            <TableHead className="w-32 text-center">작성자</TableHead>
            <TableHead className="w-32 text-center">작성일</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {posts.length === 0 ? (
            <TableRow>
              <TableCell colSpan={4} className="py-12 text-center text-muted-foreground">
                {query ? "검색 결과가 없습니다." : "아직 게시글이 없습니다. 첫 글을 작성해 보세요!"}
              </TableCell>
            </TableRow>
          ) : (
            posts.map((post) => (
              <TableRow key={post.id}>
                <TableCell className="text-center text-muted-foreground">{post.id}</TableCell>
                <TableCell className="max-w-0 truncate">
                  <Link href={`/board/${post.id}`} className="hover:underline">
                    {post.title}
                  </Link>
                </TableCell>
                <TableCell className="text-center">{post.author}</TableCell>
                <TableCell className="text-center text-muted-foreground">{formatDate(post.createdAt)}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {totalPages > 1 && (
        <nav className="flex justify-center gap-1">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={pageHref(p)}
              aria-current={p === page ? "page" : undefined}
              className={cn(buttonVariants({ variant: p === page ? "default" : "ghost", size: "icon-sm" }))}
            >
              {p}
            </Link>
          ))}
        </nav>
      )}
      <p className="text-right text-xs text-muted-foreground">총 {total}개의 글</p>
    </div>
  );
}
