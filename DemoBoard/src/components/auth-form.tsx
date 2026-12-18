"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { login, signup, type AuthState } from "@/app/actions/auth";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const isLogin = mode === "login";
  const [state, action, pending] = useActionState<AuthState, FormData>(isLogin ? login : signup, undefined);
  const next = useSearchParams().get("next") ?? "";

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-xl">{isLogin ? "로그인" : "회원가입"}</CardTitle>
        <CardDescription>
          {isLogin ? "아이디와 비밀번호로 로그인하세요." : "아이디와 비밀번호만 있으면 가입할 수 있어요."}
        </CardDescription>
      </CardHeader>
      <form action={action}>
        <CardContent className="flex flex-col gap-4">
          {state?.error && (
            <Alert variant="destructive">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}
          <input type="hidden" name="next" value={next} />
          <div className="flex flex-col gap-2">
            <Label htmlFor="id">아이디</Label>
            <Input
              id="id"
              name="id"
              autoComplete="username"
              defaultValue={state?.id}
              placeholder={isLogin ? "" : "영문, 숫자, _ 4~20자"}
              required
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="pwd">비밀번호</Label>
            <Input
              id="pwd"
              name="pwd"
              type="password"
              autoComplete={isLogin ? "current-password" : "new-password"}
              placeholder={isLogin ? "" : "4자 이상"}
              required
            />
          </div>
        </CardContent>
        <CardFooter className="mt-6 flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "처리 중..." : isLogin ? "로그인" : "가입하기"}
          </Button>
          <p className="text-sm text-muted-foreground">
            {isLogin ? "계정이 없으신가요? " : "이미 계정이 있으신가요? "}
            <Link href={isLogin ? "/signup" : "/login"} className="font-medium text-foreground underline underline-offset-4">
              {isLogin ? "회원가입" : "로그인"}
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
