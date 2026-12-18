import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "로그인 | DemoBoard" };

export default function LoginPage() {
  return (
    <div className="flex flex-1 items-center justify-center py-16">
      <Suspense>
        <AuthForm mode="login" />
      </Suspense>
    </div>
  );
}
