import { ArrowRight, Mail } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { profile } from "@/data/profile";
import { skills } from "@/data/skills";
import { skillStyle } from "@/components/skill-style";

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden border-b">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_60%_at_80%_0%,color-mix(in_oklch,var(--primary)_18%,transparent),transparent)]"
      />
      <div className="mx-auto grid max-w-5xl items-center gap-12 px-4 py-20 sm:py-28 md:grid-cols-[1fr_auto]">
        <div>
          <p className="text-sm font-medium text-primary">
            {profile.name} · {profile.role}
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-balance sm:text-5xl">
            {profile.headline}
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground text-pretty">{profile.tagline}</p>

          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#contact" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-base")}>
              <Mail />
              강의 문의하기
            </a>
            <a
              href="#courses"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-5 text-base")}
            >
              강의 보기
              <ArrowRight />
            </a>
          </div>
        </div>

        {/* 프로필 사진 자리: 사진이 준비되면 next/image로 교체 */}
        <div className="hidden md:block">
          <div className="relative grid size-56 place-items-center rounded-full bg-primary text-6xl font-bold text-primary-foreground shadow-xl ring-8 ring-primary/10">
            {profile.name.slice(1)}
            <ul className="absolute -bottom-2 left-1/2 flex -translate-x-1/2 gap-2">
              {skills.map((s) => {
                const { icon: Icon, tint } = skillStyle[s.id];
                return (
                  <li key={s.id} title={s.name} className="rounded-full bg-background shadow-md">
                    <span className={cn("grid size-10 place-items-center rounded-full", tint)}>
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="sr-only">{s.name}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
