import { Clock, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SectionHeading } from "@/components/section-heading";
import { skillStyle } from "@/components/skill-style";
import { courses } from "@/data/courses";
import { skillById } from "@/data/skills";
import { cn } from "@/lib/utils";

export function CoursesSection() {
  return (
    <section id="courses" className="mx-auto max-w-5xl px-4 py-20">
      <SectionHeading
        eyebrow="Courses"
        title="강의 과정"
        description="개인·기업·기관 대상으로 진행하며, 대상과 일정에 맞춰 커리큘럼을 조정할 수 있습니다."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {courses.map((course) => {
          const skill = skillById[course.skill];
          const { icon: Icon, tint } = skillStyle[course.skill];
          return (
            <Card key={course.title}>
              <CardHeader>
                <span
                  className={cn(
                    "inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
                    tint,
                  )}
                >
                  <Icon className="size-3.5" aria-hidden />
                  {skill.name}
                </span>
                <CardTitle className="mt-2 text-lg">
                  <h3>{course.title}</h3>
                </CardTitle>
                <dl className="mt-1 space-y-1 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <dt>
                      <Users className="size-4" aria-label="대상" />
                    </dt>
                    <dd>{course.audience}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <dt>
                      <Clock className="size-4" aria-label="기간" />
                    </dt>
                    <dd>{course.duration}</dd>
                  </div>
                </dl>
              </CardHeader>
              <CardContent>
                <h4 className="sr-only">커리큘럼</h4>
                <ol className="space-y-1.5 border-t pt-4 text-sm">
                  {course.curriculum.map((item, i) => (
                    <li key={item} className="flex gap-3">
                      <span className="w-5 shrink-0 text-right font-mono text-muted-foreground">
                        {i + 1}
                      </span>
                      {item}
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
