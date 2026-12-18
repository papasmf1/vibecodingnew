// 강의 과정 목록.
// 아래는 예시 과정입니다. 실제 운영 중인 과정명·기간·커리큘럼으로 바꿔 주세요.

import type { SkillId } from "./skills";

export type Course = {
  title: string;
  skill: SkillId;
  audience: string;
  duration: string;
  curriculum: string[];
};

export const courses: Course[] = [
  {
    title: "바이브코딩으로 나만의 웹앱 만들기",
    skill: "vibe",
    audience: "코딩 입문자, 기획자, 비개발 직군",
    duration: "2일 (16시간)",
    curriculum: [
      "AI 코딩 도구 이해와 환경 준비",
      "요구사항을 프롬프트로 옮기는 법",
      "화면·기능을 단계적으로 만들기",
      "배포하고 공유하기",
    ],
  },
  {
    title: "Claude Code 실무 에이전틱코딩",
    skill: "agentic",
    audience: "현업 개발자, 개발 팀",
    duration: "3일 (24시간)",
    curriculum: [
      "AI 코딩 에이전트의 동작 원리",
      "코드베이스 탐색·수정·리뷰 맡기기",
      "MCP로 외부 도구 연결하기",
      "팀 워크플로에 에이전트 도입하기",
    ],
  },
  {
    title: "Python 기초부터 업무 자동화까지",
    skill: "python",
    audience: "프로그래밍 입문자, 직장인",
    duration: "5일 (40시간)",
    curriculum: [
      "변수·자료형·제어문·함수",
      "파일과 엑셀 데이터 다루기",
      "웹 데이터 수집과 정리",
      "반복 업무 자동화 프로젝트",
    ],
  },
  {
    title: "SwiftUI로 시작하는 iOS 앱 개발",
    skill: "swiftui",
    audience: "iOS 앱 개발 입문자",
    duration: "5일 (40시간)",
    curriculum: [
      "Swift 문법 핵심 정리",
      "SwiftUI 뷰와 레이아웃",
      "상태 관리와 데이터 흐름",
      "작은 앱 하나 완성하기",
    ],
  },
];
