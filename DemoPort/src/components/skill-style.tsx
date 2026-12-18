import { Bot, Smartphone, Sparkles, Terminal, type LucideIcon } from "lucide-react";
import type { SkillId } from "@/data/skills";

// 분야별 고유 아이콘·색상 (PRD 7. 분야별 시각 구분)
export const skillStyle: Record<SkillId, { icon: LucideIcon; tint: string }> = {
  vibe: { icon: Sparkles, tint: "bg-violet-500/10 text-violet-700 dark:text-violet-300" },
  agentic: { icon: Bot, tint: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300" },
  python: { icon: Terminal, tint: "bg-sky-500/10 text-sky-700 dark:text-sky-300" },
  swiftui: { icon: Smartphone, tint: "bg-orange-500/10 text-orange-700 dark:text-orange-300" },
};
