"use client";

import { useEffect, useRef, useState } from "react";
import { Bomb, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { H, W } from "@/game/constants";
import { Game, type Hud, type InputState } from "@/game/engine";

const HI_KEY = "skylance-hiscore";
const STEP = 1 / 60;

type MoveKey = keyof Omit<InputState, "pointer">;

const KEYMAP: Record<string, MoveKey> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  KeyZ: "fire",
  KeyJ: "fire",
  Space: "fire",
  KeyX: "bomb",
  KeyK: "bomb",
};

const CONTROLS: [string, string][] = [
  ["이동", "방향키 / WASD"],
  ["공중 기총", "Z · J · Space"],
  ["지상 폭탄", "X · K"],
  ["일시정지", "P · Esc"],
  ["소리 켜기/끄기", "M"],
  ["시작", "Enter"],
];

export function GameShell() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [hud, setHud] = useState<Hud>({
    score: 0,
    hiScore: 0,
    lives: 3,
    stage: 1,
    status: "title",
    bossHp: null,
    power: 2,
  });
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const hi = Number(window.localStorage.getItem(HI_KEY)) || 0;
    const game = new Game((h) => {
      setHud(h);
      if (h.score > 0 && h.score >= h.hiScore) {
        window.localStorage.setItem(HI_KEY, String(h.hiScore));
      }
    }, hi);
    gameRef.current = game;
    if (process.env.NODE_ENV === "development") {
      (window as unknown as { __skylance?: Game }).__skylance = game;
    }

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      acc += Math.min(0.1, (now - last) / 1000);
      last = now;
      while (acc >= STEP) {
        game.update(STEP);
        acc -= STEP;
      }
      game.render(ctx);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      game.sound.unlock();

      if (e.code === "KeyM") {
        setMuted((m) => {
          const next = !m;
          game.sound.setMuted(next);
          return next;
        });
        return;
      }

      if (e.code === "Enter") {
        if (game.status === "title" || game.status === "gameover") game.newGame();
        else if (game.status === "paused") game.togglePause();
        e.preventDefault();
        return;
      }
      if (e.code === "KeyP" || e.code === "Escape") {
        game.togglePause();
        e.preventDefault();
        return;
      }
      const k = KEYMAP[e.code];
      if (k) {
        game.input[k] = true;
        if (k === "bomb" && !e.repeat) game.requestBomb();
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = KEYMAP[e.code];
      if (k) game.input[k] = false;
    };
    const onBlur = () => {
      for (const k of Object.values(KEYMAP)) game.input[k] = false;
      game.input.pointer = null;
      if (game.status === "playing") game.togglePause();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      gameRef.current = null;
    };
  }, []);

  const toCanvas = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const game = gameRef.current;
    if (!game || game.status !== "playing") return;
    game.sound.unlock();
    e.currentTarget.setPointerCapture(e.pointerId);
    game.input.pointer = toCanvas(e);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const game = gameRef.current;
    if (game?.input.pointer) game.input.pointer = toCanvas(e);
  };
  const onPointerUp = () => {
    if (gameRef.current) gameRef.current.input.pointer = null;
  };

  const start = () => {
    gameRef.current?.sound.unlock();
    gameRef.current?.newGame();
  };
  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    gameRef.current?.sound.unlock();
    gameRef.current?.sound.setMuted(next);
  };
  const pause = () => gameRef.current?.togglePause();
  const bomb = () => gameRef.current?.requestBomb();

  const showOverlay = hud.status !== "playing";

  return (
    <div className="flex w-full flex-col items-center gap-6 xl:flex-row xl:items-start xl:justify-center">
      {/* 게임 화면 */}
      <div
        className="relative shrink-0 overflow-hidden rounded-xl border border-border shadow-2xl shadow-cyan-500/10"
        style={{ width: `min(${W}px, 100%, calc((100dvh - 2rem) * ${W / H}))` }}
      >
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="block h-auto w-full touch-none select-none bg-black"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />

        {/* 상단 HUD */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3 font-mono text-xs text-white drop-shadow">
          <div>
            <div className="text-[10px] text-cyan-300">SCORE</div>
            <div className="text-base font-bold tabular-nums">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <div className="text-center">
            <div className="text-[10px] text-yellow-300">POWER</div>
            <div className="text-base font-bold tabular-nums">×{hud.power}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-amber-300">HI-SCORE</div>
            <div className="text-base font-bold tabular-nums">
              {hud.hiScore.toLocaleString()}
            </div>
          </div>
        </div>
        {hud.bossHp !== null && (
          <div className="pointer-events-none absolute inset-x-24 top-14">
            <div className="mb-1 font-mono text-[10px] tracking-widest text-red-300">
              FORTRESS CORE
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-red-500 transition-[width] duration-200"
                style={{ width: `${hud.bossHp * 100}%` }}
              />
            </div>
          </div>
        )}
        <div className="pointer-events-none absolute bottom-2 left-3 flex gap-1">
          {Array.from({ length: Math.max(0, hud.lives - 1) }).map((_, i) => (
            <span key={i} className="text-sm text-cyan-200">
              ▲
            </span>
          ))}
        </div>

        {/* 타이틀 / 일시정지 / 게임오버 */}
        {showOverlay && (
          <div className="absolute inset-0 flex items-center justify-center p-6">
            <Card className="w-full max-w-xs border-white/10 bg-background/80 text-center backdrop-blur">
              {hud.status === "title" && (
                <>
                  <CardHeader>
                    <CardTitle className="font-mono text-3xl tracking-[0.2em] text-cyan-300">
                      SKYLANCE
                    </CardTitle>
                    <CardDescription>
                      공중의 적은 기총으로, 지상의 목표물은 폭탄으로.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button size="lg" className="w-full" onClick={start}>
                      <Play /> 게임 시작
                    </Button>
                  </CardContent>
                </>
              )}
              {hud.status === "paused" && (
                <>
                  <CardHeader>
                    <CardTitle className="font-mono text-2xl tracking-widest">
                      PAUSED
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-2">
                    <Button size="lg" onClick={pause}>
                      <Play /> 계속하기
                    </Button>
                    <Button size="lg" variant="outline" onClick={start}>
                      <RotateCcw /> 처음부터
                    </Button>
                  </CardContent>
                </>
              )}
              {hud.status === "gameover" && (
                <>
                  <CardHeader>
                    <CardTitle className="font-mono text-2xl tracking-widest text-red-400">
                      GAME OVER
                    </CardTitle>
                    <CardDescription>
                      점수 {hud.score.toLocaleString()} · 스테이지 {hud.stage}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button size="lg" className="w-full" onClick={start}>
                      <RotateCcw /> 다시 하기
                    </Button>
                  </CardContent>
                </>
              )}
            </Card>
          </div>
        )}
      </div>

      {/* 모바일 폭탄 버튼 */}
      {hud.status === "playing" && (
        <div className="flex w-full max-w-[800px] gap-2 xl:hidden">
          <Button size="lg" variant="secondary" className="flex-1" onClick={pause}>
            <Pause /> 일시정지
          </Button>
          <Button size="lg" className="flex-1" onClick={bomb}>
            <Bomb /> 폭탄
          </Button>
        </div>
      )}

      {/* 사이드 패널 */}
      <Card className="w-full max-w-[800px] xl:w-72">
        <CardHeader>
          <CardTitle className="font-mono tracking-widest">SKYLANCE</CardTitle>
          <CardDescription>종스크롤 슈팅 · 공대공 / 공대지</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">STAGE {hud.stage}</Badge>
            <Badge variant="outline">LIVES {hud.lives}</Badge>
            <Badge className="bg-yellow-500/90 text-black">POWER ×{hud.power}</Badge>
            {hud.bossHp !== null && <Badge variant="destructive">BOSS</Badge>}
          </div>

          <div>
            <h3 className="mb-2 text-sm font-medium">조작법</h3>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
              {CONTROLS.map(([label, keys]) => (
                <div key={label} className="contents">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-mono text-xs leading-5">{keys}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-xs text-muted-foreground">
              터치: 화면을 드래그하면 이동하며 자동 사격합니다.
            </p>
          </div>

          <div className="text-sm">
            <h3 className="mb-2 font-medium">플레이 팁</h3>
            <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
              <li>기체 앞의 조준점이 빨갛게 변하면 지상 목표물을 폭격할 수 있습니다.</li>
              <li>
                <b className="text-yellow-400">P 캡슐</b>을 먹으면 탄이 2 → 4 → 8 → 16발로
                늘어납니다. 최대치에서 먹으면 2,000점, 격추되면 한 단계 내려갑니다.
              </li>
              <li>레이더 기지는 1,000점 보너스 목표이며 반드시 P 캡슐을 떨어뜨립니다.</li>
              <li>스테이지 끝의 공중 요새는 폭탄으로만 파괴됩니다. 포탑부터 노리세요.</li>
              <li>20,000점마다 기체가 1대 늘어납니다.</li>
            </ul>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={toggleMute}>
              {muted ? <VolumeX /> : <Volume2 />} {muted ? "소리 꺼짐" : "소리 켜짐"}
            </Button>
            {hud.status === "playing" && (
              <Button variant="outline" className="hidden flex-1 xl:inline-flex" onClick={pause}>
                <Pause /> 일시정지
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
