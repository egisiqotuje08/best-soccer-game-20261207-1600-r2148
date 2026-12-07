// Crowd view: aurora ribbons, tiered stands, cheer wave, confetti, flags. One job: the reaction.

import { VIEW } from "./config.js";
import { makeRng } from "./rng.js";

const FONT = "'Segoe UI', Arial, sans-serif";

export function drawAuroraRibbons(ctx, state) {
  const boost = state.phase === "goal" ? 1.6 : 1;
  for (let band = 0; band < 3; band++) {
    const grad = ctx.createLinearGradient(0, 84, VIEW.width, 84);
    grad.addColorStop(0, "rgba(64,224,208,0.0)");
    grad.addColorStop(0.35, band === 1 ? "rgba(168,120,255," + 0.4 * boost + ")" : "rgba(64,224,208," + 0.4 * boost + ")");
    grad.addColorStop(0.7, "rgba(120,255,190," + 0.3 * boost + ")");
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
  // The stadium roof itself is an aurora band: the motif is architecture, not decoration.
  const roof = ctx.createLinearGradient(0, 84, VIEW.width, 84);
  roof.addColorStop(0, "#40e0d0"); roof.addColorStop(0.5, "#7be8c3"); roof.addColorStop(1, "#a878ff");
  ctx.fillStyle = roof;
  ctx.fillRect(0, 84, VIEW.width, 7);
  ctx.fillStyle = "rgba(255,210,63,0.9)";
  ctx.fillRect(0, 91, VIEW.width, 2);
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
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 4, y + 5); ctx.lineTo(x - 10, y - 9);
      ctx.moveTo(x + 4, y + 5); ctx.lineTo(x + 10, y - 9);
      ctx.stroke();
    }
  }
  if (state.phase === "goal") {
    // One gold cheer wave rolls the length of the stand, crest above the scoring end.
    const grad = ctx.createLinearGradient(0, 0, VIEW.width, 0);
    grad.addColorStop(0, "rgba(255,210,63,0.0)");
    grad.addColorStop(0.72, "rgba(255,210,63,0.55)");
    grad.addColorStop(1, "rgba(255,210,63,0.18)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 118);
    for (let x = 0; x <= VIEW.width; x += 64) ctx.lineTo(x, 118 - Math.max(0, Math.sin(x * 0.004 - 1.2)) * 20);
    ctx.lineTo(VIEW.width, 140); ctx.lineTo(0, 140);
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
