import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/actions/auth";
import { Button, buttonVariants } from "@/components/ui/button";
import { getCurrentUserId } from "@/lib/session";

async function UserMenu() {
  const userId = await getCurrentUserId();

  if (!userId) {
    return (
      <div className="flex items-center gap-2">
        <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          로그인
        </Link>
        <Link href="/signup" className={buttonVariants({ size: "sm" })}>
          회원가입
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{userId}</span> 님
      </span>
      <form action={logout}>
        <Button type="submit" variant="outline" size="sm">
          로그아웃
        </Button>
      </form>
    </div>
  );
}

export function SiteHeader() {
  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between px-4">
        <Link href="/board" className="text-lg font-bold tracking-tight">
          DemoBoard
        </Link>
        <Suspense fallback={<div className="h-7 w-32" />}>
          <UserMenu />
        </Suspense>
      </div>
    </header>
  );
}
