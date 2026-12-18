import { COLS, H, TILE } from "./constants";

export type TileKind =
  | "water"
  | "sand"
  | "field"
  | "grass"
  | "forest"
  | "road"
  | "bridge";

/** 정수 좌표용 결정적 해시 (0 ~ 1) */
export function hash(x: number, y: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

/** 2D value noise */
function noise2(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = smooth(x - xi);
  const v = smooth(y - yi);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function riverCenter(row: number) {
  const k = COLS / 15;
  return (
    COLS / 2 - 0.5 + (Math.sin(row * 0.07) * 3.5 + Math.sin(row * 0.019 + 2) * 2.5) * k
  );
}

function riverOn(row: number) {
  return noise2(row * 0.015, 7.3) > 0.42;
}

function isRoadRow(row: number) {
  return ((row % 56) + 56) % 56 === 0;
}

export function tileAt(col: number, row: number): TileKind {
  const road = isRoadRow(row);
  if (riverOn(row)) {
    const dist = Math.abs(col + 0.5 - riverCenter(row));
    if (dist < 1.3) return road ? "bridge" : "water";
    if (dist < 1.9) return road ? "road" : "sand";
  }
  if (road) return "road";
  const n = noise2(col * 0.22 + 100, row * 0.22);
  if (n > 0.6) return "forest";
  if (n < 0.32) return "field";
  return "grass";
}

/** 월드 좌표가 지상 목표물을 놓을 수 있는 땅인지 */
export function isLandAt(x: number, wy: number): boolean {
  const k = tileAt(Math.floor(x / TILE), Math.floor(wy / TILE));
  return k !== "water" && k !== "bridge";
}

const FIELD = ["#7a9440", "#738d3b", "#809a46"];
const GRASS = ["#4f7a35", "#4a7432", "#557f39"];
const FOREST = "#2c5427";

/** d = 지금까지 스크롤한 거리, 화면 아래쪽 끝이 월드 y = d */
export function drawTerrain(ctx: CanvasRenderingContext2D, d: number, t: number) {
  const r0 = Math.floor(d / TILE);
  const r1 = Math.floor((d + H) / TILE) + 1;

  for (let r = r0; r <= r1; r++) {
    const y = Math.floor(H - ((r + 1) * TILE - d));
    for (let c = 0; c < COLS; c++) {
      const x = c * TILE;
      const kind = tileAt(c, r);
      const v = hash(c * 7 + 3, r * 13 + 5);

      switch (kind) {
        case "field": {
          ctx.fillStyle = FIELD[Math.floor(v * 3)];
          ctx.fillRect(x, y, TILE, TILE + 1);
          ctx.fillStyle = "rgba(60,70,20,0.25)";
          for (let i = 4; i < TILE; i += 8) ctx.fillRect(x, y + i, TILE, 2);
          break;
        }
        case "grass": {
          ctx.fillStyle = GRASS[Math.floor(v * 3)];
          ctx.fillRect(x, y, TILE, TILE + 1);
          if (v > 0.7) {
            ctx.fillStyle = "rgba(120,160,70,0.5)";
            ctx.fillRect(x + v * 20, y + (1 - v) * 24, 3, 3);
          }
          break;
        }
        case "forest": {
          ctx.fillStyle = FOREST;
          ctx.fillRect(x, y, TILE, TILE + 1);
          for (let i = 0; i < 3; i++) {
            const hx = hash(c * 31 + i, r * 17 - i);
            const hy = hash(c * 11 - i, r * 29 + i);
            const tx = x + 6 + hx * 20;
            const ty = y + 6 + hy * 20;
            ctx.fillStyle = "#1d3d1b";
            ctx.beginPath();
            ctx.arc(tx + 2, ty + 3, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = i === 0 ? "#3d6e33" : "#356430";
            ctx.beginPath();
            ctx.arc(tx, ty, 7, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        }
        case "sand": {
          ctx.fillStyle = v > 0.5 ? "#c9b57f" : "#c2ad76";
          ctx.fillRect(x, y, TILE, TILE + 1);
          break;
        }
        case "water":
        case "bridge": {
          ctx.fillStyle = "#24557f";
          ctx.fillRect(x, y, TILE, TILE + 1);
          ctx.fillStyle = "rgba(160,210,255,0.25)";
          const s = Math.sin(t * 2 + r * 0.9 + c * 1.7);
          ctx.fillRect(x + 6 + s * 4, y + 10, 12, 2);
          ctx.fillRect(x + 14 - s * 4, y + 22, 10, 2);
          if (kind === "bridge") {
            ctx.fillStyle = "#6b4e32";
            ctx.fillRect(x, y + 6, TILE, TILE - 12);
            ctx.fillStyle = "#53391f";
            for (let i = 0; i < TILE; i += 6) ctx.fillRect(x + i, y + 6, 2, TILE - 12);
          }
          break;
        }
        case "road": {
          ctx.fillStyle = "#56564f";
          ctx.fillRect(x, y, TILE, TILE + 1);
          ctx.fillStyle = "#3f3f3a";
          ctx.fillRect(x, y, TILE, 3);
          ctx.fillRect(x, y + TILE - 3, TILE, 3);
          ctx.fillStyle = "#d8c35a";
          ctx.fillRect(x + 4, y + TILE / 2 - 1, 14, 2);
          break;
        }
      }
    }
  }
}
