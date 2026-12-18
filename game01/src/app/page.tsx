import { GameShell } from "@/components/game/game-shell";

export default function Home() {
  return (
    <main className="flex min-h-dvh items-start justify-center bg-[radial-gradient(ellipse_at_top,#0e2433,#05070b_70%)] p-4">
      <GameShell />
    </main>
  );
}
