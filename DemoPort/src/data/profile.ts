// 사이트 전반에서 쓰는 강사 프로필 정보.
// 내용을 바꾸려면 이 파일만 수정하면 됩니다.

export const profile = {
  name: "김종덕",
  role: "개발 강사",
  email: "papasmf1@gmail.com",
  headline: "AI와 함께 코딩하는 법을 가르칩니다",
  tagline:
    "바이브코딩 · 에이전틱코딩 · Python · SwiftUI. 아이디어를 실제로 동작하는 결과물로 만드는 과정을 함께합니다.",
  about: [
    "AI 코딩 도구가 개발 방식을 빠르게 바꾸고 있습니다. 저는 수강생이 이 변화를 두려워하지 않고, 도구를 제대로 다루며 스스로 결과물을 만들어 내도록 돕는 강의를 합니다.",
    "Python과 SwiftUI 같은 기초 역량부터 Claude Code 등 AI 코딩 에이전트를 활용한 실무 개발까지, 직접 만들어 보며 익히는 실습 중심 수업을 진행합니다.",
  ],
  principles: [
    {
      title: "만들면서 배운다",
      description: "이론은 짧게, 실습은 길게. 매 수업마다 동작하는 결과물을 만듭니다.",
    },
    {
      title: "도구보다 원리",
      description: "AI가 만든 코드를 읽고 판단할 수 있도록 핵심 원리를 함께 다룹니다.",
    },
    {
      title: "수준에 맞춘 진행",
      description: "입문자부터 현업 개발자까지 대상에 맞게 난이도와 예제를 조정합니다.",
    },
  ],
} as const;

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
