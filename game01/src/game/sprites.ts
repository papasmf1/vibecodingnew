type Ctx = CanvasRenderingContext2D;

function circle(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** 공중 물체의 지면 그림자 */
export function drawShadow(ctx: Ctx, x: number, y: number, r: number) {
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(x + 14, y + 22, r, r * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPlayer(ctx: Ctx, x: number, y: number, t: number, bank: number) {
  ctx.save();
  ctx.translate(x, y);
  // 엔진 불꽃
  const f = 6 + Math.sin(t * 40) * 2;
  ctx.fillStyle = "#ffb347";
  ctx.beginPath();
  ctx.moveTo(-4, 12);
  ctx.lineTo(0, 12 + f + 4);
  ctx.lineTo(4, 12);
  ctx.fill();
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath();
  ctx.moveTo(-2, 12);
  ctx.lineTo(0, 12 + f);
  ctx.lineTo(2, 12);
  ctx.fill();

  // 주익 (기울기에 따라 폭이 변함)
  const wl = 18 - Math.max(0, bank) * 5;
  const wr = 18 - Math.max(0, -bank) * 5;
  ctx.fillStyle = "#9fb3c8";
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(wr, 8);
  ctx.lineTo(wr - 2, 12);
  ctx.lineTo(0, 8);
  ctx.lineTo(-wl + 2, 12);
  ctx.lineTo(-wl, 8);
  ctx.closePath();
  ctx.fill();

  // 동체
  ctx.fillStyle = "#e8eef5";
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(6, 4);
  ctx.lineTo(4, 13);
  ctx.lineTo(-4, 13);
  ctx.lineTo(-6, 4);
  ctx.closePath();
  ctx.fill();

  // 캐노피
  ctx.fillStyle = "#26c6da";
  ctx.beginPath();
  ctx.ellipse(0, -4, 2.6, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // 윙팁 라인
  ctx.fillStyle = "#ef5350";
  ctx.fillRect(wr - 4, 7, 3, 3);
  ctx.fillRect(-wl + 1, 7, 3, 3);
  ctx.restore();
}

export function drawDart(ctx: Ctx, x: number, y: number, ang: number, flash: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = flash ? "#fff" : "#c62828";
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(11, -8);
  ctx.lineTo(0, -3);
  ctx.lineTo(-11, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = flash ? "#fff" : "#ffcc80";
  ctx.fillRect(-2, 0, 4, 6);
  ctx.restore();
}

export function drawSpinner(ctx: Ctx, x: number, y: number, t: number, flash: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 5);
  ctx.fillStyle = flash ? "#fff" : "#8e99a4";
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(15, -2);
    ctx.lineTo(13, 4);
    ctx.lineTo(0, 4);
    ctx.fill();
  }
  ctx.restore();
  circle(ctx, x, y, 8, flash ? "#fff" : "#37474f");
  circle(ctx, x, y, 4, flash ? "#fff" : "#ffd54f");
}

export function drawWave(ctx: Ctx, x: number, y: number, t: number, flash: boolean) {
  const pulse = 0.5 + Math.sin(t * 10) * 0.5;
  circle(ctx, x, y, 10, flash ? "#fff" : "#6a1b9a");
  ctx.strokeStyle = flash ? "#fff" : `rgba(206,147,216,${0.5 + pulse * 0.5})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.stroke();
  circle(ctx, x, y, 4, flash ? "#fff" : "#f48fb1");
}

export function drawHeavy(ctx: Ctx, x: number, y: number, t: number, flash: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = flash ? "#fff" : "#455a64";
  ctx.beginPath();
  ctx.moveTo(-26, -8);
  ctx.lineTo(-10, -18);
  ctx.lineTo(10, -18);
  ctx.lineTo(26, -8);
  ctx.lineTo(20, 14);
  ctx.lineTo(-20, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = flash ? "#fff" : "#263238";
  ctx.fillRect(-18, -4, 36, 8);
  const glow = 0.6 + Math.sin(t * 6) * 0.4;
  ctx.fillStyle = `rgba(255,112,67,${glow})`;
  ctx.fillRect(-14, -2, 6, 4);
  ctx.fillRect(-3, -2, 6, 4);
  ctx.fillRect(8, -2, 6, 4);
  ctx.restore();
}

// ---------- 지상 목표물 ----------

export function drawTurret(ctx: Ctx, x: number, y: number, aim: number) {
  ctx.fillStyle = "#3e3e3a";
  ctx.fillRect(x - 13, y - 13, 26, 26);
  ctx.fillStyle = "#6d6d64";
  ctx.fillRect(x - 11, y - 11, 22, 22);
  circle(ctx, x, y, 8, "#8d8d80");
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(aim);
  ctx.fillStyle = "#2b2b27";
  ctx.fillRect(-2, 0, 4, 14);
  ctx.restore();
  circle(ctx, x, y, 4, "#b71c1c");
}

export function drawBunker(ctx: Ctx, x: number, y: number) {
  circle(ctx, x + 2, y + 3, 15, "rgba(0,0,0,0.3)");
  circle(ctx, x, y, 15, "#9e9e8e");
  circle(ctx, x - 3, y - 3, 10, "#bdbdab");
  ctx.fillStyle = "#3a3a33";
  ctx.fillRect(x - 6, y + 4, 12, 4);
}

export function drawTank(ctx: Ctx, x: number, y: number, dir: number, aim: number, t: number) {
  ctx.fillStyle = "#2d3a24";
  ctx.fillRect(x - 12, y - 10, 24, 5);
  ctx.fillRect(x - 12, y + 5, 24, 5);
  // 궤도 움직임
  ctx.fillStyle = "#1b2416";
  const off = (t * 30 * dir) % 6;
  for (let i = -12; i < 12; i += 6) {
    ctx.fillRect(x + i + ((off + 6) % 6), y - 10, 2, 5);
    ctx.fillRect(x + i + ((off + 6) % 6), y + 5, 2, 5);
  }
  ctx.fillStyle = "#5b6b3a";
  ctx.fillRect(x - 10, y - 6, 20, 12);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(aim);
  ctx.fillStyle = "#3b4726";
  ctx.fillRect(-1.5, 0, 3, 13);
  ctx.restore();
  circle(ctx, x, y, 5, "#7c8c52");
}

export function drawRadar(ctx: Ctx, x: number, y: number, t: number) {
  ctx.fillStyle = "#585850";
  ctx.fillRect(x - 12, y - 12, 24, 24);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 2);
  ctx.fillStyle = "#e0e0d0";
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#9e9e90";
  ctx.fillRect(-1, -5, 2, 10);
  ctx.restore();
  circle(ctx, x, y, 2.5, Math.sin(t * 8) > 0 ? "#ffeb3b" : "#ff7043");
}

export function drawCrater(ctx: Ctx, x: number, y: number, r: number) {
  circle(ctx, x, y, r + 3, "rgba(40,30,20,0.55)");
  circle(ctx, x, y, r - 2, "rgba(20,15,10,0.7)");
  ctx.fillStyle = "rgba(90,70,50,0.6)";
  ctx.fillRect(x - r * 0.6, y - 2, r * 0.5, 3);
}

/** 파워업 캡슐 */
export function drawItem(ctx: Ctx, x: number, y: number, t: number) {
  const glow = 0.5 + Math.sin(t * 10) * 0.5;
  ctx.fillStyle = `rgba(255,214,0,${0.25 + glow * 0.25})`;
  ctx.beginPath();
  ctx.arc(x, y, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 3) * 0.3);
  ctx.fillStyle = "#c62828";
  ctx.beginPath();
  ctx.roundRect(-12, -9, 24, 18, 9);
  ctx.fill();
  ctx.fillStyle = "#ffd600";
  ctx.beginPath();
  ctx.roundRect(-12, -9, 12, 18, [9, 0, 0, 9]);
  ctx.fill();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-12, -9, 24, 18, 9);
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.font = "bold 12px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("P", 0, 1);
  ctx.textBaseline = "alphabetic";
  ctx.restore();
}

export function drawReticle(ctx: Ctx, x: number, y: number, t: number, locked: boolean) {
  const s = 11 + (locked ? Math.sin(t * 20) * 2 : 0);
  ctx.strokeStyle = locked ? "#ff3d3d" : "rgba(255,255,255,0.8)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - s, y - s + 4);
  ctx.lineTo(x - s, y - s);
  ctx.lineTo(x - s + 4, y - s);
  ctx.moveTo(x + s - 4, y - s);
  ctx.lineTo(x + s, y - s);
  ctx.lineTo(x + s, y - s + 4);
  ctx.moveTo(x + s, y + s - 4);
  ctx.lineTo(x + s, y + s);
  ctx.lineTo(x + s - 4, y + s);
  ctx.moveTo(x - s + 4, y + s);
  ctx.lineTo(x - s, y + s);
  ctx.lineTo(x - s, y + s - 4);
  ctx.stroke();
  if (locked) circle(ctx, x, y, 2.5, "#ff3d3d");
}

export interface BossDrawTurret {
  dx: number;
  dy: number;
  hp: number;
}

/** 공중 요새 "모노리스" */
export function drawBoss(
  ctx: Ctx,
  x: number,
  y: number,
  t: number,
  turrets: BossDrawTurret[],
  coreRatio: number,
  flash: boolean,
  playerX: number,
  playerY: number,
) {
  // 그림자
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(x + 26, y + 40, 78, 64, 0, 0, Math.PI * 2);
  ctx.fill();

  // 본체 (팔각형)
  ctx.save();
  ctx.translate(x, y);
  const R = 72;
  ctx.fillStyle = "#4b545c";
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI / 4) * i + Math.PI / 8;
    const px = Math.cos(a) * R;
    const py = Math.sin(a) * R * 0.85;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#2a2f34";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#6c7680";
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI / 4) * i + Math.PI / 8;
    const px = Math.cos(a) * 50;
    const py = Math.sin(a) * 50 * 0.85;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // 회전하는 가장자리 불빛
  for (let i = 0; i < 12; i++) {
    const a = t * 1.5 + (Math.PI * 2 * i) / 12;
    const on = (i + Math.floor(t * 6)) % 3 === 0;
    ctx.fillStyle = on ? "#80deea" : "#37474f";
    ctx.fillRect(Math.cos(a) * 61 - 2, Math.sin(a) * 52 - 2, 4, 4);
  }
  ctx.restore();

  // 포탑
  for (const tr of turrets) {
    const tx = x + tr.dx;
    const ty = y + tr.dy;
    if (tr.hp <= 0) {
      circle(ctx, tx, ty, 10, "#2a2a2a");
      circle(ctx, tx, ty, 5, "#111");
      continue;
    }
    circle(ctx, tx, ty, 11, "#2e3439");
    circle(ctx, tx, ty, 8, "#8a949c");
    const aim = Math.atan2(playerY - ty, playerX - tx) - Math.PI / 2;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(aim);
    ctx.fillStyle = "#1f2428";
    ctx.fillRect(-2, 0, 4, 14);
    ctx.restore();
  }

  // 코어
  const pulse = 0.5 + Math.sin(t * (4 + (1 - coreRatio) * 8)) * 0.5;
  circle(ctx, x, y, 22, "#1c1f22");
  circle(ctx, x, y, 17, flash ? "#ffffff" : `rgb(${180 + pulse * 75},${40 + pulse * 30},${40})`);
  circle(ctx, x - 5, y - 5, 5, "rgba(255,255,255,0.45)");
}
