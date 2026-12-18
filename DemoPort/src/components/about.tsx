import { HeartHandshake, Lightbulb, Rocket } from "lucide-react";
import { SectionHeading } from "@/components/section-heading";
import { profile } from "@/data/profile";

const principleIcons = [Rocket, Lightbulb, HeartHandshake];

export function About() {
  return (
    <section id="about" className="mx-auto max-w-5xl px-4 py-20">
      <SectionHeading eyebrow="About" title="강사 소개" />
      <div className="grid gap-10 md:grid-cols-[3fr_2fr]">
        <div className="space-y-4 text-lg leading-relaxed text-pretty">
          {profile.about.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <ul className="space-y-5">
          {profile.principles.map((item, i) => {
            const Icon = principleIcons[i % principleIcons.length];
            return (
              <li key={item.title} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 className="font-semibold">{item.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
