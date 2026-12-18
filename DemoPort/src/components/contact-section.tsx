import { Mail } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CopyEmailButton } from "@/components/copy-email-button";
import { profile } from "@/data/profile";
import { cn } from "@/lib/utils";

const mailSubject = encodeURIComponent("[강의 문의] ");

export function ContactSection() {
  return (
    <section id="contact" className="border-t bg-muted/40">
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <p className="text-sm font-medium text-primary">Contact</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">강의·교육 문의</h2>
        <p className="mx-auto mt-4 max-w-xl text-muted-foreground text-pretty">
          기업·기관 출강, 개인 수강, 커리큘럼 맞춤 제작 등 궁금한 점이 있으면 편하게 메일 주세요.
          교육 대상, 희망 일정, 인원을 함께 알려 주시면 더 빠르게 안내해 드립니다.
        </p>

        <a
          href={`mailto:${profile.email}?subject=${mailSubject}`}
          className="mt-8 inline-block text-xl font-semibold text-primary underline-offset-4 hover:underline sm:text-2xl"
        >
          {profile.email}
        </a>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a
            href={`mailto:${profile.email}?subject=${mailSubject}`}
            className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-base")}
          >
            <Mail />
            메일 보내기
          </a>
          <CopyEmailButton email={profile.email} />
        </div>
      </div>
    </section>
  );
}
