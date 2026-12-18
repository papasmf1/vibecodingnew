import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SectionHeading } from "@/components/section-heading";
import { skillStyle } from "@/components/skill-style";
import { skills } from "@/data/skills";
import { cn } from "@/lib/utils";

export function SkillsSection() {
  return (
    <section id="skills" className="border-y bg-muted/40">
      <div className="mx-auto max-w-5xl px-4 py-20">
        <SectionHeading
          eyebrow="Expertise"
          title="전문 분야"
          description="AI 시대의 개발 방식과 탄탄한 기초를 함께 가르칩니다."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {skills.map((skill) => {
            const { icon: Icon, tint } = skillStyle[skill.id];
            return (
              <Card key={skill.id}>
                <CardHeader>
                  <span className={cn("mb-2 grid size-11 place-items-center rounded-xl", tint)}>
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <CardTitle className="text-lg">
                    <h3>
                      {skill.name}
                      {skill.englishName !== skill.name && (
                        <span className="ml-2 text-sm font-normal text-muted-foreground">
                          {skill.englishName}
                        </span>
                      )}
                    </h3>
                  </CardTitle>
                  <CardDescription className="leading-relaxed">{skill.description}</CardDescription>
                </CardHeader>
                <CardContent className="mt-auto flex flex-wrap gap-1.5">
                  {skill.keywords.map((k) => (
                    <Badge key={k} variant="secondary">
                      {k}
                    </Badge>
                  ))}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
