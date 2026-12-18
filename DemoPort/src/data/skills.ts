// 전문 분야 4가지. id는 강의(courses.ts)의 분야 태그와 연결됩니다.

export type SkillId = "vibe" | "agentic" | "python" | "swiftui";

export type Skill = {
  id: SkillId;
  name: string;
  englishName: string;
  description: string;
  keywords: string[];
};

export const skills: Skill[] = [
  {
    id: "vibe",
    name: "바이브코딩",
    englishName: "Vibe Coding",
    description:
      "AI와 대화하며 아이디어를 빠르게 동작하는 결과물로 만드는 개발 방식. 코딩 경험이 적어도 원하는 것을 만들 수 있습니다.",
    keywords: ["프롬프트 설계", "빠른 프로토타이핑", "AI 페어 프로그래밍"],
  },
  {
    id: "agentic",
    name: "에이전틱코딩",
    englishName: "Agentic Coding",
    description:
      "Claude Code 같은 AI 코딩 에이전트에게 작업을 맡기고 검토하며, 실무 개발과 자동화를 효율적으로 진행하는 방법.",
    keywords: ["Claude Code", "MCP", "워크플로 자동화"],
  },
  {
    id: "python",
    name: "Python",
    englishName: "Python",
    description:
      "기초 문법부터 데이터 처리, 업무 자동화, 웹과 AI 활용까지. 가장 쓰임새가 넓은 언어를 탄탄하게 익힙니다.",
    keywords: ["기초 문법", "데이터 처리", "업무 자동화"],
  },
  {
    id: "swiftui",
    name: "SwiftUI",
    englishName: "SwiftUI",
    description:
      "선언형 UI로 iOS·macOS 앱 화면을 만드는 방법. 화면 구성부터 상태 관리, 앱 완성까지 실습합니다.",
    keywords: ["iOS 앱", "선언형 UI", "상태 관리"],
  },
];

export const skillById = Object.fromEntries(skills.map((s) => [s.id, s])) as Record<
  SkillId,
  Skill
>;
