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
  // Floodlit night grass: speckle texture, two light pools, and a soft vignette for depth.
  const grassRng = makeRng(31);
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  for (let i = 0; i < 700; i++) {
    ctx.fillRect(left + grassRng() * (right - left), top + grassRng() * (bottom - top), 3, 1.6);
  }
  for (const fx of [0.3, 0.7]) {
    const pool = ctx.createRadialGradient(left + (right - left) * fx, pitchCenterY(), 40, left + (right - left) * fx, pitchCenterY(), 340);
    pool.addColorStop(0, "rgba(255,255,240,0.13)");
    pool.addColorStop(1, "rgba(255,255,240,0)");
    ctx.fillStyle = pool;
    ctx.fillRect(left, top, right - left, bottom - top);
  }
  const vig = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, 320, VIEW.width / 2, VIEW.height / 2, 760);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(4,10,24,0.22)");
  ctx.fillStyle = vig;
  ctx.fillRect(left, top, right - left, bottom - top);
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

// Aurora ribbons drift across the circle in bands — northern lights, never a face.
export function drawAuroraCenterMotif(ctx, cx, cy) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, PITCH.centerR - 4, 0, Math.PI * 2); ctx.clip();
  const bands = [["rgba(64,224,208,0.32)", -26], ["rgba(168,120,255,0.3)", -6], ["rgba(120,255,190,0.27)", 14]];
  for (const [color, dy] of bands) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx - 74, cy + dy);
    for (let x = -74; x <= 74; x += 18) ctx.lineTo(cx + x, cy + dy + Math.sin(x * 0.06 + dy) * 5);
    ctx.lineTo(cx + 74, cy + dy + 9);
    ctx.lineTo(cx - 74, cy + dy + 9);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (const [dx, dy] of [[-40, -38], [30, -44], [48, 30], [-52, 22]]) {
    ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Goals carry a white-post frame and a meshed net box, so both ends read at a glance.
export function drawGoals(ctx, state) {
  const cy = pitchCenterY();
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.left : PITCH.right;
    const dir = side === 0 ? -1 : 1;
    const nx = side === 0 ? gx - PITCH.goalDepth : gx;
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    ctx.fillRect(nx, cy - PITCH.goalHalf, PITCH.goalDepth, PITCH.goalHalf * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      const x = gx + dir * (PITCH.goalDepth * i) / 4;
      ctx.beginPath(); ctx.moveTo(x, cy - PITCH.goalHalf); ctx.lineTo(x, cy + PITCH.goalHalf); ctx.stroke();
    }
    for (let j = 1; j < 5; j++) {
      const y = cy - PITCH.goalHalf + (PITCH.goalHalf * 2 * j) / 5;
      ctx.beginPath(); ctx.moveTo(nx, y); ctx.lineTo(nx + PITCH.goalDepth, y); ctx.stroke();
    }
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 5;
    ctx.strokeRect(nx, cy - PITCH.goalHalf, PITCH.goalDepth, PITCH.goalHalf * 2);
    ctx.beginPath(); ctx.moveTo(gx, cy - PITCH.goalHalf); ctx.lineTo(gx, cy + PITCH.goalHalf); ctx.stroke();
    for (const py of [cy - PITCH.goalHalf, cy + PITCH.goalHalf]) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(gx, py, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#111827"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(gx, py, 7, 0, Math.PI * 2); ctx.stroke();
    }
    if (state && state.phase === "goal") {
      const inThisNet = side === 0 ? state.ball.x < gx : state.ball.x > gx;
      if (inThisNet) {
        // The crossed line lights gold where the ball went through — cause and effect in one frame.
        ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(gx, state.ball.y - 34); ctx.lineTo(gx, state.ball.y + 34); ctx.stroke();
        ctx.strokeStyle = "rgba(255,210,63,0.95)"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(state.ball.x, state.ball.y, 26, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(state.ball.x, state.ball.y, 36, 0, Math.PI * 2); ctx.stroke();
      }
    }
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
  ctx.fillStyle = "#16244a";
  ctx.fillRect(0, 108, VIEW.width, 16);
  ctx.fillStyle = "#0d1730";
  ctx.fillRect(0, 142, VIEW.width, 16);
  drawAuroraRibbons(ctx, state);
  ctx.fillStyle = "#1b2c55";
  ctx.fillRect(0, 84, VIEW.width, 4);
  const rng = makeRng(7);
  const excited = state.phase === "goal" || state.crowdExcited;
  for (let i = 0; i < 620; i++) {
    const x = rng() * VIEW.width;
    const row = Math.floor(rng() * 3);
    const crest = state.phase === "goal" ? Math.max(0, Math.sin(x * 0.004 - 1.2)) * 7 : 0;
    const wave = excited ? Math.sin(state.time * 4 + x * 0.018) * 6 - crest : Math.sin(state.time * 1.2 + x * 0.01) * 1.2;
    const y = 112 + row * 18 + wave;
    const colors = ["#f4f4f4", "#ffd23f", "#7cc7ff", "#e0e7ff", "#f4f4f4", "#ffb703"];
    ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
    ctx.beginPath(); ctx.arc(x, y, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - 4.5, y + 4, 9, 7);
    if (state.phase === "goal") {
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x - 4, y + 5); ctx.lineTo(x - 8, y - 4);
      ctx.moveTo(x + 4, y + 5); ctx.lineTo(x + 8, y - 4);
      ctx.stroke();
    }
  }
  if (state.phase === "goal") {
    // One gold cheer wave rolls the length of the stand, crest above the scoring end.
    const grad = ctx.createLinearGradient(0, 0, VIEW.width, 0);
    grad.addColorStop(0, "rgba(255,210,63,0.0)");
    grad.addColorStop(0.72, "rgba(255,210,63,0.4)");
    grad.addColorStop(1, "rgba(255,210,63,0.12)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 122);
    for (let x = 0; x <= VIEW.width; x += 64) ctx.lineTo(x, 122 - Math.max(0, Math.sin(x * 0.004 - 1.2)) * 14);
    ctx.lineTo(VIEW.width, 136); ctx.lineTo(0, 136);
    ctx.closePath(); ctx.fill();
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

// Goal frames celebrate loudly: confetti you can count and flags you can name.
function drawConfetti(ctx, state) {
  const rng = makeRng(21);
  const colors = ["#ffd23f", "#d7263d", "#ffffff", "#7cc7ff"];
  for (let i = 0; i < 170; i++) {
    const x = rng() * VIEW.width;
    const y = 170 + ((rng() * 320 + state.time * 46) % 340);
    ctx.fillStyle = colors[i % colors.length];
    ctx.save(); ctx.translate(x, y); ctx.rotate(rng() * 3);
    ctx.fillRect(-5.5, -3, 11, 6); ctx.restore();
  }
}

export function drawCrowdFlags(ctx, state) {
  for (let i = 0; i < 5; i++) {
    const x = 190 + i * 225;
    const wave = Math.sin(state.time * 5 + i * 1.7) * 7;
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, 168); ctx.lineTo(x, 118); ctx.stroke();
    ctx.fillStyle = i % 2 ? "#2456c8" : "#d7263d";
    ctx.beginPath();
    ctx.moveTo(x, 118); ctx.lineTo(x + 58, 128 + wave); ctx.lineTo(x, 144); ctx.closePath(); ctx.fill();
  }
}
