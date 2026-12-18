import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "회원가입 | DemoBoard" };

export default function SignupPage() {
  return (
    <div className="flex flex-1 items-center justify-center py-16">
      <Suspense>
        <AuthForm mode="signup" />
      </Suspense>
    </div>
  );
}
