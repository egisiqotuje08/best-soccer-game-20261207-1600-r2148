// Pitch view: marked pitch, goals, aurora stands and crowd. One job: the stage.

import { VIEW, PITCH, pitchCenterY } from "./config.js";
import { makeRng } from "./rng.js";

const FONT = "'Segoe UI', Arial, sans-serif";

export function drawPitchMarkings(ctx) {
  const { left, right, top, bottom } = PITCH;
  ctx.fillStyle = "#0b3d2e";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = "#2a9453";
  ctx.fillRect(left - 30, top - 22, right - left + 60, bottom - top + 44);
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? "#2e9e57" : "#35ad61";
    ctx.fillRect(left + (i * (right - left)) / stripes, top, (right - left) / stripes + 1, bottom - top);
  }
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 4;
  ctx.strokeRect(left, top, right - left, bottom - top);
  const cx = (left + right) / 2, cy = pitchCenterY();
  ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx, bottom); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, PITCH.centerR, 0, Math.PI * 2); ctx.stroke();
  drawAuroraCenterMotif(ctx, cx, cy);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 4;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? left : right;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(side === 0 ? gx : gx - PITCH.boxDepth, cy - PITCH.boxHalf, PITCH.boxDepth, PITCH.boxHalf * 2);
    ctx.strokeRect(side === 0 ? gx : gx - PITCH.smallBoxDepth, cy - PITCH.smallBoxHalf, PITCH.smallBoxDepth, PITCH.smallBoxHalf * 2);
    ctx.beginPath(); ctx.arc(gx + dir * PITCH.spotDist, cy, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.arc(gx + dir * PITCH.spotDist, cy, 62, side === 0 ? -0.93 : Math.PI - 0.93, side === 0 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
  }
  for (const [px, py, a0] of [[left, top, 0], [right, top, Math.PI / 2], [right, bottom, Math.PI], [left, bottom, -Math.PI / 2]]) {
    ctx.beginPath(); ctx.arc(px, py, PITCH.cornerR, a0, a0 + Math.PI / 2); ctx.stroke();
  }
}

export function drawAuroraCenterMotif(ctx, cx, cy) {
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(64,224,208,0.75)";
  ctx.beginPath(); ctx.arc(cx, cy, 46, Math.PI * 1.05, Math.PI * 1.85); ctx.stroke();
  ctx.strokeStyle = "rgba(168,120,255,0.75)";
  ctx.beginPath(); ctx.arc(cx, cy, 34, Math.PI * 0.1, Math.PI * 0.8); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  for (const [dx, dy] of [[-30, -22], [24, -30], [36, 18], [-38, 14], [6, -44]]) {
    ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawGoals(ctx) {
  const cy = pitchCenterY();
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.left : PITCH.right;
    const dir = side === 0 ? -1 : 1;
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(side === 0 ? gx - PITCH.goalDepth : gx, cy - PITCH.goalHalf, PITCH.goalDepth, PITCH.goalHalf * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 1.5;
    for (let i = 1; i < 4; i++) {
      const x = gx + dir * (PITCH.goalDepth * i) / 4;
      ctx.beginPath(); ctx.moveTo(x, cy - PITCH.goalHalf); ctx.lineTo(x, cy + PITCH.goalHalf); ctx.stroke();
    }
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(gx, cy - PITCH.goalHalf, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(gx, cy + PITCH.goalHalf, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(gx, cy - PITCH.goalHalf); ctx.lineTo(gx, cy + PITCH.goalHalf); ctx.stroke();
  }
}

export function drawAuroraRibbons(ctx, state) {
  const boost = state.phase === "goal" ? 1.6 : 1;
  for (let band = 0; band < 3; band++) {
    const grad = ctx.createLinearGradient(0, 84, VIEW.width, 84);
    grad.addColorStop(0, "rgba(64,224,208,0.0)");
    grad.addColorStop(0.35, band === 1 ? "rgba(168,120,255," + 0.55 * boost + ")" : "rgba(64,224,208," + 0.55 * boost + ")");
    grad.addColorStop(0.7, "rgba(120,255,190," + 0.4 * boost + ")");
    grad.addColorStop(1, "rgba(64,224,208,0.0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    const baseY = 88 + band * 7;
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= VIEW.width; x += 64) {
      ctx.lineTo(x, baseY + Math.sin(x * 0.006 + band * 1.4 + state.time * 0.4) * 5);
    }
    ctx.lineTo(VIEW.width, baseY + 9);
    ctx.lineTo(0, baseY + 9);
    ctx.closePath(); ctx.fill();
  }
}

export function drawCrowdStands(ctx, state) {
  ctx.fillStyle = "#101c3a";
  ctx.fillRect(0, 84, VIEW.width, 84);
  drawAuroraRibbons(ctx, state);
  ctx.fillStyle = "#1b2c55";
  ctx.fillRect(0, 84, VIEW.width, 4);
  const rng = makeRng(7);
  const excited = state.phase === "goal" || state.crowdExcited;
  for (let i = 0; i < 1100; i++) {
    const x = rng() * VIEW.width;
    const row = Math.floor(rng() * 4);
    const wave = excited ? Math.sin(state.time * 4 + x * 0.018) * 4 : Math.sin(state.time * 1.2 + x * 0.01) * 1.2;
    const y = 110 + row * 14 + wave;
    const colors = ["#f4f4f4", "#ffd23f", "#ff8fa3", "#7cc7ff", "#ffb703", "#e0e7ff"];
    ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
    ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - 3, y + 3, 6, 5);
  }
  ctx.fillStyle = "#101c3a";
  ctx.fillRect(430, 88, 420, 34);
  ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 2;
  ctx.strokeRect(430, 88, 420, 34);
  ctx.fillStyle = "#ffd23f";
  ctx.font = "800 24px " + FONT;
  ctx.textAlign = "center";
  ctx.fillText("AURORA DERBY", VIEW.width / 2, 113);
  if (state.phase === "goal") drawConfetti(ctx, state);
}

function drawConfetti(ctx, state) {
  const rng = makeRng(21);
  const colors = ["#ffd23f", "#d7263d", "#ffffff", "#7cc7ff"];
  for (let i = 0; i < 130; i++) {
    const x = rng() * VIEW.width;
    const y = 170 + ((rng() * 320 + state.time * 46) % 340);
    ctx.fillStyle = colors[i % colors.length];
    ctx.save(); ctx.translate(x, y); ctx.rotate(rng() * 3);
    ctx.fillRect(-4, -2, 8, 4); ctx.restore();
  }
}

export function drawCrowdFlags(ctx, state) {
  for (let i = 0; i < 3; i++) {
    const x = 300 + i * 340;
    const wave = Math.sin(state.time * 5 + i * 1.7) * 6;
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, 168); ctx.lineTo(x, 128); ctx.stroke();
    ctx.fillStyle = i % 2 ? "#2456c8" : "#d7263d";
    ctx.beginPath();
    ctx.moveTo(x, 128); ctx.lineTo(x + 44, 136 + wave); ctx.lineTo(x, 148); ctx.closePath(); ctx.fill();
  }
}
