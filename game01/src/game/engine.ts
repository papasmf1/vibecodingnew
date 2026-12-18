import {
  BOMB_RANGE,
  EXTEND_EVERY,
  H,
  SCROLL_SPEED,
  STAGE_LENGTH,
  W,
} from "./constants";
import { Sound } from "./audio";
import { drawTerrain, isLandAt } from "./terrain";
import {
  drawBoss,
  drawBunker,
  drawCrater,
  drawDart,
  drawHeavy,
  drawItem,
  drawPlayer,
  drawRadar,
  drawReticle,
  drawShadow,
  drawSpinner,
  drawTank,
  drawTurret,
  drawWave,
} from "./sprites";

export type GameStatus = "title" | "playing" | "paused" | "gameover";

export interface Hud {
  score: number;
  hiScore: number;
  lives: number;
  stage: number;
  status: GameStatus;
  /** 보스 코어 남은 체력 비율 (0~1). 보스가 없으면 null */
  bossHp: number | null;
  /** 한 번에 발사되는 기총탄 수 (2 · 4 · 8 · 16) */
  power: number;
}

/** 파워 단계별 동시 발사 탄 수 */
export const SHOT_COUNTS = [2, 4, 8, 16] as const;
/** 파워 단계별 탄막 부채꼴 각도 (rad) */
const SHOT_SPREAD = [0, 0.24, 0.7, 1.5];
/** 파워 단계별 연사 간격 (s) */
const SHOT_RATE = [0.11, 0.11, 0.12, 0.14];

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  fire: boolean;
  bomb: boolean;
  /** 터치/마우스로 드래그 중인 캔버스 좌표 */
  pointer: { x: number; y: number } | null;
}

type AirKind = "dart" | "spinner" | "wave" | "heavy";
interface Air {
  kind: AirKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  r: number;
  t: number;
  fireCd: number;
  phase: number;
  baseX: number;
  points: number;
  flash: number;
  fired: boolean;
}

type GroundKind = "turret" | "bunker" | "tank" | "radar";
interface Ground {
  kind: GroundKind;
  x: number;
  /** 월드 y 좌표 (지형과 함께 스크롤) */
  wy: number;
  hp: number;
  r: number;
  fireCd: number;
  vx: number;
  dead: boolean;
  points: number;
  t: number;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/** 파워업 아이템 */
interface Item {
  x: number;
  y: number;
  t: number;
}

interface Bomb {
  sx: number;
  sy: number;
  tx: number;
  twy: number;
  t: number;
  dur: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
  /** true면 지형과 함께 아래로 흘러감 */
  scroll: boolean;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  life: number;
}

interface BossTurret {
  dx: number;
  dy: number;
  hp: number;
  cd: number;
}

interface Boss {
  x: number;
  y: number;
  t: number;
  state: "enter" | "fight" | "leave" | "dying";
  coreHp: number;
  coreMax: number;
  turrets: BossTurret[];
  fireCd: number;
  timer: number;
  flash: number;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const dist2 = (ax: number, ay: number, bx: number, by: number) =>
  (ax - bx) * (ax - bx) + (ay - by) * (ay - by);

export class Game {
  input: InputState = {
    left: false,
    right: false,
    up: false,
    down: false,
    fire: false,
    bomb: false,
    pointer: null,
  };

  status: GameStatus = "title";
  readonly sound = new Sound();
  private hiScore: number;
  /** SHOT_COUNTS 인덱스 */
  private power = 0;
  private items: Item[] = [];
  private onHud: (h: Hud) => void;
  private lastHudKey = "";

  private t = 0;
  private d = 0;
  private stageStart = 0;
  private stage = 1;
  private score = 0;
  private nextExtend = EXTEND_EVERY;
  private lives = 3;

  private player = {
    x: W / 2,
    y: H - 90,
    alive: true,
    respawn: 0,
    invuln: 0,
    fireCd: 0,
    bank: 0,
  };
  private gameOverTimer = 0;

  private shots: Shot[] = [];
  private bomb: Bomb | null = null;
  private bombQueued = false;
  private air: Air[] = [];
  private ground: Ground[] = [];
  private bullets: Bullet[] = [];
  private particles: Particle[] = [];
  private texts: FloatText[] = [];
  private boss: Boss | null = null;

  private airTimer = 2;
  private nextGroundWy = H + 120;
  private banner: { text: string; sub: string; t: number } | null = null;

  constructor(onHud: (h: Hud) => void, hiScore: number) {
    this.onHud = onHud;
    this.hiScore = hiScore;
  }

  // ------------------------------------------------------------ 제어

  newGame() {
    this.score = 0;
    this.lives = 3;
    this.stage = 1;
    this.power = 0;
    this.items = [];
    this.nextExtend = EXTEND_EVERY;
    this.shots = [];
    this.bullets = [];
    this.air = [];
    this.ground = [];
    this.particles = [];
    this.texts = [];
    this.boss = null;
    this.bomb = null;
    this.gameOverTimer = 0;
    this.respawnPlayer();
    this.startStage();
    this.status = "playing";
  }

  togglePause() {
    if (this.status === "playing") this.status = "paused";
    else if (this.status === "paused") this.status = "playing";
  }

  requestBomb() {
    this.bombQueued = true;
  }

  private get diff() {
    return 1 + (this.stage - 1) * 0.25;
  }

  private startStage() {
    this.stageStart = this.d;
    this.nextGroundWy = this.d + H + 80;
    this.airTimer = 2.5;
    this.banner = { text: `STAGE ${this.stage}`, sub: "READY", t: 2.5 };
    this.sound.stageStart();
  }

  private respawnPlayer() {
    const p = this.player;
    p.x = W / 2;
    p.y = H - 90;
    p.alive = true;
    p.invuln = 2.5;
    p.respawn = 0;
    p.fireCd = 0;
    p.bank = 0;
  }

  private screenY(wy: number) {
    return H - (wy - this.d);
  }

  private addScore(n: number, x?: number, y?: number) {
    this.score += n;
    if (this.score > this.hiScore) this.hiScore = this.score;
    if (this.score >= this.nextExtend) {
      this.nextExtend += EXTEND_EVERY;
      this.lives++;
      this.texts.push({ x: W / 2, y: H / 2, text: "1UP!", life: 1.5 });
      this.sound.extend();
    }
    if (x !== undefined && y !== undefined) {
      this.texts.push({ x, y, text: String(n), life: 0.9 });
    }
  }

  private explode(x: number, y: number, size: number, scroll: boolean) {
    const n = Math.floor(10 + size * 1.2);
    const colors = ["#fff3c4", "#ffcc80", "#ff9800", "#ff5722", "#795548"];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(20, 60 + size * 5);
      const life = rand(0.3, 0.8);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life,
        max: life,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: rand(2, 3 + size * 0.15),
        scroll,
      });
    }
  }

  private fireAt(x: number, y: number, speed: number, spread = 0) {
    const p = this.player;
    const a = Math.atan2(p.y - y, p.x - x) + spread;
    this.bullets.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed });
    this.sound.enemyFire();
  }

  /** 아이템 드롭 (확률 p) */
  private maybeDrop(x: number, y: number, p: number) {
    if (Math.random() < p) this.items.push({ x, y, t: 0 });
  }

  private collectItem(it: Item) {
    if (this.power < SHOT_COUNTS.length - 1) {
      this.power++;
      this.texts.push({
        x: it.x,
        y: it.y - 10,
        text: `POWER UP ×${SHOT_COUNTS[this.power]}`,
        life: 1.2,
      });
      this.sound.powerUp();
    } else {
      this.addScore(2000, it.x, it.y);
      this.sound.bonus();
    }
  }

  private updateItems(dt: number) {
    const p = this.player;
    for (const it of this.items) {
      it.t += dt;
      it.y += 70 * dt;
      it.x += Math.sin(it.t * 2.5) * 40 * dt;
      it.x = Math.max(14, Math.min(W - 14, it.x));
      if (
        p.alive &&
        this.status === "playing" &&
        dist2(it.x, it.y, p.x, p.y) < 24 * 24
      ) {
        it.t = -1;
        this.collectItem(it);
      }
    }
    this.items = this.items.filter((it) => it.t >= 0 && it.y < H + 20);
  }

  // ------------------------------------------------------------ 업데이트

  update(dt: number) {
    if (this.status === "paused") {
      this.emitHud();
      return;
    }
    this.t += dt;
    this.d += SCROLL_SPEED * dt;

    if (this.status === "playing") {
      this.updatePlayer(dt);
      this.spawn(dt);
    }
    this.updateShots(dt);
    this.updateBomb(dt);
    this.updateAir(dt);
    this.updateGround(dt);
    this.updateBoss(dt);
    this.updateBullets(dt);
    this.updateItems(dt);
    this.updateFx(dt);

    if (this.banner) {
      this.banner.t -= dt;
      if (this.banner.t <= 0) this.banner = null;
    }

    if (this.gameOverTimer > 0) {
      this.gameOverTimer -= dt;
      if (this.gameOverTimer <= 0) this.status = "gameover";
    }

    this.emitHud();
  }

  private emitHud() {
    const hud: Hud = {
      score: this.score,
      hiScore: this.hiScore,
      lives: this.lives,
      stage: this.stage,
      status: this.status,
      bossHp:
        this.boss && this.boss.state !== "dying"
          ? Math.round((this.boss.coreHp / this.boss.coreMax) * 100) / 100
          : null,
      power: SHOT_COUNTS[this.power],
    };
    const key = `${hud.score}|${hud.hiScore}|${hud.lives}|${hud.stage}|${hud.status}|${hud.bossHp}|${hud.power}`;
    if (key !== this.lastHudKey) {
      this.lastHudKey = key;
      this.onHud(hud);
    }
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    const inp = this.input;

    if (!p.alive) {
      if (this.lives > 0) {
        p.respawn -= dt;
        if (p.respawn <= 0) this.respawnPlayer();
      }
      this.bombQueued = false;
      return;
    }

    p.invuln = Math.max(0, p.invuln - dt);

    let mx = 0;
    let my = 0;
    if (inp.pointer) {
      const tx = inp.pointer.x;
      const ty = inp.pointer.y - 60;
      const dx = tx - p.x;
      const dy = ty - p.y;
      const len = Math.hypot(dx, dy);
      const maxStep = 320 * dt;
      if (len > 0.5) {
        const k = Math.min(1, maxStep / len);
        p.x += dx * k;
        p.y += dy * k;
        mx = Math.sign(dx) * Math.min(1, Math.abs(dx) / 20);
      }
    } else {
      mx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      my = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
      const len = Math.hypot(mx, my) || 1;
      p.x += (mx / len) * 210 * dt;
      p.y += (my / len) * 210 * dt;
    }
    p.bank += (mx - p.bank) * Math.min(1, dt * 10);
    p.x = Math.max(16, Math.min(W - 16, p.x));
    p.y = Math.max(H * 0.38, Math.min(H - 24, p.y));

    // 공중 기총 (에어 샷)
    p.fireCd -= dt;
    if ((inp.fire || inp.pointer) && p.fireCd <= 0) {
      const n = SHOT_COUNTS[this.power];
      const spread = SHOT_SPREAD[this.power];
      const gap = n === 2 ? 12 : 4;
      const SPEED = 640;
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1) - 0.5;
        const a = k * spread;
        this.shots.push({
          x: p.x + k * gap * (n - 1),
          y: p.y - 12,
          vx: Math.sin(a) * SPEED,
          vy: -Math.cos(a) * SPEED,
        });
      }
      p.fireCd = SHOT_RATE[this.power];
      this.sound.shot(this.power);
    }

    // 대지 폭탄
    if ((inp.bomb || this.bombQueued) && !this.bomb) {
      const ty = p.y - BOMB_RANGE;
      this.bomb = {
        sx: p.x,
        sy: p.y,
        tx: p.x,
        twy: this.d + (H - ty),
        t: 0,
        dur: 0.45,
      };
      this.sound.bombDrop();
    }
    this.bombQueued = false;
  }

  private spawn(dt: number) {
    const stageDist = this.d - this.stageStart;

    // 보스 등장
    if (!this.boss && stageDist > STAGE_LENGTH) {
      const turrets: BossTurret[] = [
        { dx: -44, dy: -30, hp: 1, cd: 1 },
        { dx: 44, dy: -30, hp: 1, cd: 1.6 },
        { dx: -44, dy: 30, hp: 1, cd: 2.2 },
        { dx: 44, dy: 30, hp: 1, cd: 2.8 },
      ];
      const coreMax = 4 + this.stage;
      this.boss = {
        x: W / 2,
        y: -110,
        t: 0,
        state: "enter",
        coreHp: coreMax,
        coreMax,
        turrets,
        fireCd: 3,
        timer: 0,
        flash: 0,
      };
      this.banner = { text: "WARNING", sub: "FLOATING FORTRESS APPROACHING", t: 2.5 };
      this.sound.warning();
    }
    if (this.boss) return;

    // 지상 목표물: 월드 좌표에 미리 배치
    while (this.nextGroundWy < this.d + H + 40) {
      const wy = this.nextGroundWy;
      // 화면이 넓어진 만큼 배치 간격을 좁힌다
      this.nextGroundWy += (rand(70, 150) * (480 / W)) / this.diff;
      let x = 0;
      let ok = false;
      for (let i = 0; i < 8 && !ok; i++) {
        x = rand(28, W - 28);
        ok = isLandAt(x, wy) && isLandAt(x - 14, wy) && isLandAt(x + 14, wy);
      }
      if (!ok) continue;
      const roll = Math.random();
      let kind: GroundKind;
      if (roll < 0.4) kind = "turret";
      else if (roll < 0.65) kind = "tank";
      else if (roll < 0.92) kind = "bunker";
      else kind = "radar";
      const base: Record<GroundKind, { r: number; points: number }> = {
        turret: { r: 13, points: 300 },
        tank: { r: 12, points: 400 },
        bunker: { r: 15, points: 200 },
        radar: { r: 13, points: 1000 },
      };
      this.ground.push({
        kind,
        x,
        wy,
        hp: 1,
        r: base[kind].r,
        points: base[kind].points,
        fireCd: rand(0.8, 2.5),
        vx: kind === "tank" ? (Math.random() < 0.5 ? -1 : 1) * rand(18, 32) : 0,
        dead: false,
        t: 0,
      });
    }

    // 공중 적 편대
    this.airTimer -= dt;
    if (this.airTimer <= 0) {
      this.airTimer = rand(1.1, 2.3) / this.diff;
      const roll = Math.random();
      if (roll < 0.35) this.spawnDarts();
      else if (roll < 0.6) this.spawnWave();
      else if (roll < 0.88 || this.stage < 2) this.spawnSpinner();
      else this.spawnHeavy();
    }
  }

  private makeAir(kind: AirKind, x: number, y: number, extra: Partial<Air> = {}): Air {
    const table: Record<AirKind, { hp: number; r: number; points: number }> = {
      dart: { hp: 1, r: 11, points: 100 },
      spinner: { hp: 3, r: 13, points: 300 },
      wave: { hp: 1, r: 11, points: 150 },
      heavy: { hp: 12, r: 24, points: 800 },
    };
    return {
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      t: 0,
      fireCd: rand(0.6, 1.4),
      phase: 0,
      baseX: x,
      flash: 0,
      fired: false,
      ...table[kind],
      ...extra,
    };
  }

  private spawnDarts() {
    const n = 2 + Math.floor(Math.random() * 3);
    const cx = rand(60, W - 60);
    for (let i = 0; i < n; i++) {
      this.air.push(
        this.makeAir("dart", cx + (i - n / 2) * 26, -20 - i * 28, { vy: 200 * this.diff }),
      );
    }
  }

  private spawnWave() {
    const baseX = rand(120, W - 120);
    const dir = Math.random() < 0.5 ? 1 : -1;
    for (let i = 0; i < 5; i++) {
      this.air.push(
        this.makeAir("wave", baseX, -20 - i * 34, { baseX, phase: i * 0.6, vx: dir }),
      );
    }
  }

  private spawnSpinner() {
    const x = rand(50, W - 50);
    this.air.push(this.makeAir("spinner", x, -20, { phase: rand(90, 230) }));
  }

  private spawnHeavy() {
    const x = rand(80, W - 80);
    this.air.push(this.makeAir("heavy", x, -30, { hp: 10 + this.stage * 2 }));
  }

  private updateShots(dt: number) {
    for (const s of this.shots) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
    // 공중 적 판정
    const dropRate: Record<AirKind, number> = {
      dart: 0.06,
      wave: 0.1,
      spinner: 0.4,
      heavy: 1,
    };
    for (const s of this.shots) {
      for (const a of this.air) {
        if (a.hp <= 0) continue;
        if (dist2(s.x, s.y, a.x, a.y) < (a.r + 4) * (a.r + 4)) {
          a.hp--;
          a.flash = 0.06;
          s.y = -999;
          if (a.hp <= 0) {
            this.explode(a.x, a.y, a.r, false);
            this.addScore(a.points, a.x, a.y);
            this.sound.explosion(a.kind === "heavy" ? "medium" : "small");
            this.maybeDrop(a.x, a.y, dropRate[a.kind]);
          } else {
            this.sound.hit();
          }
          break;
        }
      }
    }
    this.shots = this.shots.filter((s) => s.y > -20 && s.x > -20 && s.x < W + 20);
  }

  private updateBomb(dt: number) {
    const b = this.bomb;
    if (!b) return;
    b.t += dt;
    if (b.t < b.dur) return;

    const ex = b.tx;
    const ey = this.screenY(b.twy);
    this.bomb = null;
    this.explode(ex, ey, 10, true);
    this.sound.explosion("small");
    const R = 20;

    for (const g of this.ground) {
      if (g.dead) continue;
      const gy = this.screenY(g.wy);
      if (dist2(ex, ey, g.x, gy) < (R + g.r) * (R + g.r)) {
        g.hp--;
        if (g.hp <= 0) {
          g.dead = true;
          this.explode(g.x, gy, 16, true);
          this.addScore(g.points, g.x, gy);
          this.sound.explosion("medium");
          this.maybeDrop(g.x, gy, g.kind === "radar" ? 1 : 0.08);
        }
      }
    }

    const boss = this.boss;
    if (boss && (boss.state === "fight" || boss.state === "enter")) {
      for (const tr of boss.turrets) {
        if (tr.hp <= 0) continue;
        const tx = boss.x + tr.dx;
        const ty = boss.y + tr.dy;
        if (dist2(ex, ey, tx, ty) < 24 * 24) {
          tr.hp = 0;
          this.explode(tx, ty, 14, false);
          this.addScore(800, tx, ty);
          this.sound.explosion("medium");
        }
      }
      if (dist2(ex, ey, boss.x, boss.y) < 28 * 28) {
        boss.coreHp--;
        boss.flash = 0.1;
        this.sound.hit();
        if (boss.coreHp <= 0) {
          boss.state = "dying";
          boss.timer = 0;
          this.bullets = [];
          this.addScore(5000 * this.stage, boss.x, boss.y - 30);
          this.sound.explosion("large");
          this.items.push({ x: boss.x, y: boss.y, t: 0 });
        }
      }
    }
  }

  private updateAir(dt: number) {
    const p = this.player;
    const speed = 150 + this.stage * 15;
    const canFire = this.status === "playing" && p.alive;

    for (const a of this.air) {
      a.t += dt;
      a.flash = Math.max(0, a.flash - dt);
      switch (a.kind) {
        case "dart": {
          if (a.y > 60 && a.y < p.y - 60) {
            const want = Math.sign(p.x - a.x) * 150;
            a.vx += (want - a.vx) * Math.min(1, dt * 2.5);
          }
          a.vy += 40 * dt;
          break;
        }
        case "wave": {
          a.vy = 130;
          a.x = a.baseX + Math.sin(a.t * 2.2 + a.phase) * 110 * a.vx;
          a.vx = a.vx === 0 ? 1 : a.vx;
          break;
        }
        case "spinner": {
          if (a.t < 1.5) a.vy = Math.max(0, (a.phase - a.y) * 2);
          else if (a.t < 3.2) {
            a.vy = 0;
            if (!a.fired && canFire && a.t > 2) {
              a.fired = true;
              for (let i = -1; i <= 1; i++) this.fireAt(a.x, a.y, speed, i * 0.25);
            }
          } else {
            a.vy -= 260 * dt;
            a.vx += (a.x < W / 2 ? -1 : 1) * 200 * dt;
          }
          break;
        }
        case "heavy": {
          a.vy = a.y < 140 ? 70 : 18;
          a.vx = Math.sin(a.t * 0.8) * 30;
          a.fireCd -= dt;
          if (a.fireCd <= 0 && canFire) {
            a.fireCd = 2.2 / this.diff;
            const n = 10;
            for (let i = 0; i < n; i++) {
              const ang = (Math.PI * 2 * i) / n + a.t;
              this.bullets.push({
                x: a.x,
                y: a.y,
                vx: Math.cos(ang) * speed * 0.8,
                vy: Math.sin(ang) * speed * 0.8,
              });
            }
          }
          break;
        }
      }
      if (a.kind !== "wave") a.x += a.vx * dt;
      a.y += a.vy * dt;

      // 플레이어 몸통 충돌
      if (a.hp > 0 && p.alive && p.invuln <= 0 && this.status === "playing") {
        if (dist2(a.x, a.y, p.x, p.y) < (a.r + 7) * (a.r + 7)) {
          a.hp = 0;
          this.explode(a.x, a.y, a.r, false);
          this.killPlayer();
        }
      }
    }
    this.air = this.air.filter(
      (a) => a.hp > 0 && a.y < H + 40 && a.y > -200 && a.x > -60 && a.x < W + 60,
    );
  }

  private updateGround(dt: number) {
    const p = this.player;
    const speed = 140 + this.stage * 15;
    const canFire = this.status === "playing" && p.alive;

    for (const g of this.ground) {
      if (g.dead) continue;
      g.t += dt;
      if (g.kind === "tank") {
        g.x += g.vx * dt;
        if (g.x < 20 || g.x > W - 20 || !isLandAt(g.x + Math.sign(g.vx) * 14, g.wy)) {
          g.vx = -g.vx;
          g.x += g.vx * dt * 2;
        }
      }
      const gy = this.screenY(g.wy);
      if ((g.kind === "turret" || g.kind === "tank") && canFire && gy > 20 && gy < p.y - 50) {
        g.fireCd -= dt;
        if (g.fireCd <= 0) {
          g.fireCd = (g.kind === "turret" ? rand(1.6, 2.6) : rand(2.4, 3.6)) / this.diff;
          this.fireAt(g.x, gy, speed);
        }
      }
    }
    this.ground = this.ground.filter((g) => this.screenY(g.wy) < H + 40);
  }

  private updateBoss(dt: number) {
    const b = this.boss;
    if (!b) return;
    const p = this.player;
    b.t += dt;
    b.flash = Math.max(0, b.flash - dt);
    const speed = 150 + this.stage * 15;
    const canFire = this.status === "playing" && p.alive;

    switch (b.state) {
      case "enter":
        b.y += 60 * dt;
        if (b.y >= 150) {
          b.y = 150;
          b.state = "fight";
        }
        break;
      case "fight": {
        b.timer += dt;
        b.x = W / 2 + Math.sin(b.timer * 0.6) * (W / 2 - 140);
        if (canFire) {
          for (const tr of b.turrets) {
            if (tr.hp <= 0) continue;
            tr.cd -= dt;
            if (tr.cd <= 0) {
              tr.cd = rand(1.6, 2.4) / this.diff;
              this.fireAt(b.x + tr.dx, b.y + tr.dy, speed);
            }
          }
          b.fireCd -= dt;
          if (b.fireCd <= 0) {
            const alive = b.turrets.filter((tr) => tr.hp > 0).length;
            b.fireCd = alive === 0 ? 1.8 : 3.4;
            const n = alive === 0 ? 14 : 7;
            for (let i = 0; i < n; i++) {
              const ang =
                alive === 0
                  ? (Math.PI * 2 * i) / n + b.timer
                  : Math.PI / 2 + (i - (n - 1) / 2) * 0.2;
              this.bullets.push({
                x: b.x,
                y: b.y,
                vx: Math.cos(ang) * speed * 0.75,
                vy: Math.sin(ang) * speed * 0.75,
              });
            }
          }
        }
        if (b.timer > 45) {
          b.state = "leave";
          this.banner = { text: "ESCAPED", sub: "THE FORTRESS WITHDREW", t: 2 };
        }
        break;
      }
      case "leave":
        b.y -= 90 * dt;
        if (b.y < -140) {
          this.boss = null;
          this.stage++;
          this.startStage();
        }
        break;
      case "dying":
        b.timer += dt;
        b.y += 12 * dt;
        if (Math.random() < 0.5) {
          this.explode(b.x + rand(-60, 60), b.y + rand(-50, 50), rand(8, 20), false);
          this.sound.explosion("medium");
        }
        if (b.timer > 2.2) {
          for (let i = 0; i < 6; i++) {
            this.explode(b.x + rand(-40, 40), b.y + rand(-40, 40), 30, false);
          }
          this.sound.explosion("large");
          this.boss = null;
          this.stage++;
          this.startStage();
          if (this.banner) this.banner.sub = "FORTRESS DESTROYED";
        }
        break;
    }
  }

  private updateBullets(dt: number) {
    const p = this.player;
    for (const b of this.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    if (p.alive && p.invuln <= 0 && this.status === "playing") {
      for (const b of this.bullets) {
        if (dist2(b.x, b.y, p.x, p.y) < 7 * 7) {
          b.y = 9999;
          this.killPlayer();
          break;
        }
      }
    }
    this.bullets = this.bullets.filter(
      (b) => b.x > -10 && b.x < W + 10 && b.y > -10 && b.y < H + 10,
    );
  }

  private killPlayer() {
    const p = this.player;
    if (!p.alive) return;
    p.alive = false;
    p.respawn = 2;
    this.explode(p.x, p.y, 30, false);
    this.bullets = [];
    this.bomb = null;
    this.lives--;
    // 격추되면 파워가 한 단계 내려간다
    this.power = Math.max(0, this.power - 1);
    this.sound.death();
    if (this.lives <= 0) {
      this.lives = 0;
      this.gameOverTimer = 2;
      this.sound.gameOver();
    }
  }

  private updateFx(dt: number) {
    for (const q of this.particles) {
      q.x += q.vx * dt;
      q.y += q.vy * dt + (q.scroll ? SCROLL_SPEED * dt : 0);
      q.vx *= 0.96;
      q.vy *= 0.96;
      q.life -= dt;
    }
    this.particles = this.particles.filter((q) => q.life > 0);
    for (const tx of this.texts) {
      tx.y -= 30 * dt;
      tx.life -= dt;
    }
    this.texts = this.texts.filter((tx) => tx.life > 0);
  }

  // ------------------------------------------------------------ 렌더

  private isLocked(): boolean {
    const p = this.player;
    const rx = p.x;
    const ry = p.y - BOMB_RANGE;
    for (const g of this.ground) {
      if (g.dead) continue;
      const gy = this.screenY(g.wy);
      if (dist2(rx, ry, g.x, gy) < (18 + g.r) * (18 + g.r)) return true;
    }
    const b = this.boss;
    if (b && b.state === "fight") {
      if (dist2(rx, ry, b.x, b.y) < 28 * 28) return true;
      for (const tr of b.turrets) {
        if (tr.hp > 0 && dist2(rx, ry, b.x + tr.dx, b.y + tr.dy) < 24 * 24) return true;
      }
    }
    return false;
  }

  render(ctx: CanvasRenderingContext2D) {
    const t = this.t;
    const p = this.player;
    drawTerrain(ctx, this.d, t);

    // 지상
    for (const g of this.ground) {
      const gy = this.screenY(g.wy);
      if (g.dead) {
        drawCrater(ctx, g.x, gy, g.r);
        continue;
      }
      const aim = Math.atan2(p.y - gy, p.x - g.x) - Math.PI / 2;
      switch (g.kind) {
        case "turret":
          drawTurret(ctx, g.x, gy, aim);
          break;
        case "bunker":
          drawBunker(ctx, g.x, gy);
          break;
        case "tank":
          drawTank(ctx, g.x, gy, Math.sign(g.vx), aim, g.t);
          break;
        case "radar":
          drawRadar(ctx, g.x, gy, t);
          break;
      }
    }

    if (this.boss) {
      const b = this.boss;
      drawBoss(ctx, b.x, b.y, b.t, b.turrets, b.coreHp / b.coreMax, b.flash > 0, p.x, p.y);
    }

    // 지상 폭발 파티클
    this.drawParticles(ctx, true);

    // 폭탄
    if (this.bomb) {
      const b = this.bomb;
      const k = b.t / b.dur;
      const ty = this.screenY(b.twy);
      const x = b.sx + (b.tx - b.sx) * k;
      const y = b.sy + (ty - b.sy) * k;
      const s = 5 - k * 2.5;
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.beginPath();
      ctx.arc(x + 10 * (1 - k), y + 14 * (1 - k), s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffe082";
      ctx.beginPath();
      ctx.arc(x, y, s, 0, Math.PI * 2);
      ctx.fill();
    }

    // 공중
    for (const a of this.air) drawShadow(ctx, a.x, a.y, a.r * 0.8);
    if (p.alive && this.status !== "title") drawShadow(ctx, p.x, p.y, 10);

    for (const a of this.air) {
      const fl = a.flash > 0;
      switch (a.kind) {
        case "dart":
          drawDart(ctx, a.x, a.y, Math.atan2(a.vy, a.vx) - Math.PI / 2, fl);
          break;
        case "spinner":
          drawSpinner(ctx, a.x, a.y, a.t, fl);
          break;
        case "wave":
          drawWave(ctx, a.x, a.y, a.t, fl);
          break;
        case "heavy":
          drawHeavy(ctx, a.x, a.y, a.t, fl);
          break;
      }
    }

    // 파워업 아이템
    for (const it of this.items) drawItem(ctx, it.x, it.y, it.t);

    // 플레이어 기총탄 (진행 방향으로 기울어진 선)
    ctx.strokeStyle = this.power >= 2 ? "#e1f5fe" : "#b2ebf2";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (const s of this.shots) {
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.016, s.y - s.vy * 0.016);
    }
    ctx.stroke();

    if (p.alive && this.status !== "title") {
      const blink = p.invuln > 0 && Math.floor(t * 16) % 2 === 0;
      if (!blink) drawPlayer(ctx, p.x, p.y, t, p.bank);
      if (this.status === "playing" || this.status === "paused") {
        drawReticle(ctx, p.x, p.y - BOMB_RANGE, t, this.isLocked());
      }
    }

    // 적탄
    for (const b of this.bullets) {
      ctx.fillStyle = "#ff1744";
      ctx.beginPath();
      ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(b.x, b.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    this.drawParticles(ctx, false);

    ctx.textAlign = "center";
    ctx.font = "bold 13px ui-monospace, monospace";
    for (const tx of this.texts) {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(1, tx.life * 2)})`;
      ctx.fillText(tx.text, tx.x, tx.y);
    }

    if (this.banner && this.status !== "title") {
      const a = Math.min(1, this.banner.t * 2);
      ctx.fillStyle = `rgba(0,0,0,${0.45 * a})`;
      ctx.fillRect(0, H / 2 - 50, W, 86);
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.font = "bold 34px ui-monospace, monospace";
      ctx.fillText(this.banner.text, W / 2, H / 2);
      ctx.fillStyle = `rgba(128,222,234,${a})`;
      ctx.font = "bold 13px ui-monospace, monospace";
      ctx.fillText(this.banner.sub, W / 2, H / 2 + 24);
    }

    if (this.status === "title" || this.status === "gameover") {
      ctx.fillStyle = "rgba(5,10,20,0.35)";
      ctx.fillRect(0, 0, W, H);
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, scroll: boolean) {
    for (const q of this.particles) {
      if (q.scroll !== scroll) continue;
      ctx.globalAlpha = Math.max(0, q.life / q.max);
      ctx.fillStyle = q.color;
      ctx.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size);
    }
    ctx.globalAlpha = 1;
  }
}
