// Pitch view: marked pitch, center motif, goals. One job: the stage.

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
    const postGrad = ctx.createLinearGradient(gx, cy - PITCH.goalHalf, gx, cy + PITCH.goalHalf);
    postGrad.addColorStop(0, "#40e0d0"); postGrad.addColorStop(0.5, "#ffffff"); postGrad.addColorStop(1, "#a878ff");
    ctx.strokeStyle = postGrad; ctx.lineWidth = 5;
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

