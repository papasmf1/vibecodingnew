"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CopyEmailButton({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
    } catch {
      // Clipboard API를 쓸 수 없는 환경(권한 거부, 비보안 컨텍스트)용 대체 방법
      const input = document.createElement("textarea");
      input.value = email;
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      const ok = document.execCommand("copy");
      input.remove();
      if (ok) setCopied(true);
    }
  }

  return (
    <Button variant="outline" size="lg" className="h-11 px-5 text-base" onClick={copy}>
      {copied ? <Check /> : <Copy />}
      {copied ? "복사했습니다" : "이메일 복사"}
      <span className="sr-only" aria-live="polite">
        {copied ? "이메일 주소가 클립보드에 복사되었습니다" : ""}
      </span>
    </Button>
  );
}
