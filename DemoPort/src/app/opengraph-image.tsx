import { ImageResponse } from "next/og";

// 기본 OG 폰트에는 한글 글리프가 없어 영문으로 구성합니다.
export const alt = "Kim Jongdeok — Vibe Coding, Agentic Coding, Python, SwiftUI Instructor";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const topics = ["Vibe Coding", "Agentic Coding", "Python", "SwiftUI"];

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "linear-gradient(135deg, #1e1b4b 0%, #4338ca 100%)",
          color: "white",
        }}
      >
        <div style={{ fontSize: 32, opacity: 0.8 }}>Developer Instructor</div>
        <div style={{ fontSize: 88, fontWeight: 700, marginTop: 12 }}>Kim Jongdeok</div>
        <div style={{ display: "flex", gap: 16, marginTop: 48 }}>
          {topics.map((t) => (
            <div
              key={t}
              style={{
                fontSize: 30,
                padding: "10px 24px",
                borderRadius: 999,
                background: "rgba(255,255,255,0.15)",
              }}
            >
              {t}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size },
  );
}
