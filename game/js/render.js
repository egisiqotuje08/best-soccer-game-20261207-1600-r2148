// Rendering: broadcast scoreboard, marked pitch, readable kits, crowd.
// Aurora Derby: momentum is earned by shaping triangles, never by chasing shadows.

import { VIEW, PITCH, TEAMS, MATCH, PRESSING_LEVELS, pitchCenterY } from "./config.js";
import { clockText, ballOwner, playerById } from "./state.js";
import { buildLivePassingLanes } from "./players.js";
import { ballScale, ballShadowOffset } from "./ball.js";
import { momentumLabel } from "./momentum.js";
import { makeRng } from "./rng.js";

const FONT = "'Segoe UI', Arial, sans-serif";

export function drawPitchMarkings(ctx) {
  const { left, right, top, bottom } = PITCH;
  ctx.fillStyle = "#0b3d2e";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? "#2e9e57" : "#35ad61";
    ctx.fillRect(left + (i * (right - left)) / stripes, top, (right - left) / stripes + 1, bottom - top);
  }
  ctx.fillStyle = "#2a9453";
  ctx.fillRect(left - 30, top - 22, right - left + 60, bottom - top + 44);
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

export function drawCrowdStands(ctx, state) {
  ctx.fillStyle = "#101c3a";
  ctx.fillRect(0, 84, VIEW.width, 84);
  ctx.fillStyle = "#1b2c55";
  ctx.fillRect(0, 84, VIEW.width, 10);
  const rng = makeRng(7);
  const excited = state.phase === "goal" || state.crowdExcited;
  for (let i = 0; i < 1100; i++) {
    const x = rng() * VIEW.width;
    const row = Math.floor(rng() * 4);
    const wave = excited ? Math.sin(state.time * 4 + x * 0.018) * 4 : Math.sin(state.time * 1.2 + x * 0.01) * 1.2;
    const y = 102 + row * 16 + wave;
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

export function drawPassingLanes(ctx, state, strong) {
  const carrier = ballOwner(state) || (state.ball.passFrom ? playerById(state, state.ball.passFrom) : null);
  if (!carrier) return;
  const lanes = buildLivePassingLanes(state, carrier);
  ctx.lineWidth = strong ? 4 : 2.5;
  for (const lane of lanes.slice(0, 5)) {
    ctx.strokeStyle = lane.open ? "rgba(255,210,63,0.85)" : "rgba(255,255,255,0.35)";
    ctx.setLineDash(lane.open ? [] : [7, 7]);
    ctx.beginPath(); ctx.moveTo(carrier.x, carrier.y); ctx.lineTo(lane.to.x, lane.to.y); ctx.stroke();
  }
  ctx.setLineDash([]);
  const top = lanes.filter((l) => l.open).slice(0, 2);
  if (top.length === 2) {
    ctx.strokeStyle = "rgba(255,210,63,0.95)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(top[0].to.x, top[0].to.y); ctx.lineTo(top[1].to.x, top[1].to.y); ctx.stroke();
  }
}

export function drawPressingZone(ctx, state) {
  const carrier = ballOwner(state) || (state.ball.passFrom ? playerById(state, state.ball.passFrom) : null);
  if (!carrier) return;
  ctx.fillStyle = "rgba(36,86,200,0.20)";
  ctx.beginPath(); ctx.arc(carrier.x, carrier.y, 92, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(124,199,255,0.8)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(carrier.x, carrier.y, 92, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 20px " + FONT; ctx.textAlign = "center";
  ctx.fillText("PRESSING ZONE", carrier.x, carrier.y - 102);
}

export function drawTrapSplitMoment(ctx, state) {
  const t = state.trapSplit;
  if (!t || state.time > t.until) return;
  ctx.fillStyle = "#ffd23f";
  const label = "+18 MOMENTUM";
  ctx.font = "800 22px " + FONT;
  const w = ctx.measureText(label).width + 24;
  ctx.fillRect(t.x - w / 2, t.y - 20, w, 34);
  ctx.fillStyle = "#0d1526"; ctx.textAlign = "center";
  ctx.fillText(label, t.x, t.y + 4);
  if (t.presserX !== undefined) {
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 20px " + FONT;
    ctx.fillText("TRAP SPLIT", t.presserX, t.presserY);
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

export function drawPlayers(ctx, state) {
  for (const p of state.players) drawPlayer(ctx, state, p);
}

function drawPlayer(ctx, state, p) {
  const kit = TEAMS[p.team];
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 15, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (p.id === state.activeId && state.phase === "play") {
    ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, 21, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath(); ctx.moveTo(p.x - 7, p.y - 30); ctx.lineTo(p.x + 7, p.y - 30); ctx.lineTo(p.x, p.y - 20); ctx.closePath(); ctx.fill();
  }
  if (p.pressing) {
    ctx.strokeStyle = "rgba(124,199,255,0.9)"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, 18, 0, Math.PI * 2); ctx.stroke();
  }
  const diveShift = p.dive > 0 ? (p.y < pitchCenterY() ? -10 : 10) : 0;
  ctx.fillStyle = kit.shorts;
  ctx.fillRect(p.x - 9, p.y + 6, 18, 8);
  ctx.fillStyle = p.role === "GK" ? kit.gkShirt : kit.shirt;
  ctx.beginPath(); ctx.arc(p.x, p.y + diveShift * 0.3, MATCH.playerR, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = kit.shirtDark; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(p.x, p.y + diveShift * 0.3, MATCH.playerR, 0, Math.PI * 2); ctx.stroke();
  if (p.team === "ember") {
    ctx.strokeStyle = kit.trim; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(p.x - 10, p.y + 8); ctx.lineTo(p.x + 10, p.y - 8); ctx.stroke();
  } else {
    ctx.fillStyle = kit.trim;
    ctx.fillRect(p.x - 12, p.y - 3, 24, 6);
  }
  ctx.fillStyle = kit.skin[p.index % kit.skin.length];
  ctx.beginPath(); ctx.arc(p.x, p.y - 4 + diveShift * 0.3, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#20242e";
  ctx.fillRect(p.x - 7, p.y + 13, 5, 5);
  ctx.fillRect(p.x + 2, p.y + 13, 5, 5);
  drawStaminaBar(ctx, p);
}

function drawStaminaBar(ctx, p) {
  const w = 30, x = p.x - w / 2, y = p.y + 23;
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(x - 1, y - 1, w + 2, 7);
  ctx.fillStyle = p.stamina > 45 ? "#3ddc84" : p.stamina > 22 ? "#ffd23f" : "#ff5964";
  ctx.fillRect(x, y, (w * p.stamina) / 100, 5);
}

export function drawBall(ctx, state) {
  const b = state.ball;
  for (let i = 0; i < b.trail.length; i++) {
    const t = b.trail[i];
    ctx.fillStyle = b.momentumShot ? "rgba(255,210,63,0.65)" : "rgba(255,255,255,0.4)";
    ctx.beginPath(); ctx.arc(t.x, t.y - t.z * 0.5, 4 + i * 0.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.ellipse(b.x + ballShadowOffset(b), b.y + 10, 10, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  const r = MATCH.ballR * ballScale(b);
  const by = b.y - b.z * 0.5;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(b.x, by, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#20242e"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(b.x, by, r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#20242e";
  ctx.beginPath(); ctx.arc(b.x, by, r * 0.34, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = b.spin + (i * Math.PI * 2) / 5;
    ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * r * 0.72, by + Math.sin(a) * r * 0.72, r * 0.16, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawScoreboardClock(ctx, state) {
  ctx.fillStyle = "#0d1526";
  ctx.fillRect(0, 0, VIEW.width, 84);
  ctx.fillStyle = "#d7263d";
  ctx.fillRect(36, 16, 196, 52);
  ctx.fillStyle = "#2456c8";
  ctx.fillRect(560, 16, 196, 52);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 32px " + FONT; ctx.textAlign = "center";
  ctx.fillText("EMBER " + state.score.ember, 134, 52);
  ctx.fillText(state.score.harbor + " HARBOR", 658, 52);
  ctx.fillStyle = "#ffd23f";
  ctx.font = "800 34px " + FONT;
  ctx.fillText(clockText(state), 395, 52);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 20px " + FONT;
  ctx.fillText(state.half === 1 ? "1ST HALF" : "2ND HALF", 395, 76);
  drawMomentumMeter(ctx, state);
}

export function drawMomentumMeter(ctx, state) {
  const x = 800, y = 18, w = 360, h = 24;
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 20px " + FONT; ctx.textAlign = "left";
  ctx.fillText("MOMENTUM " + Math.round(state.momentum) + "%", x, y + 2);
  ctx.fillStyle = "#26335c";
  ctx.fillRect(x, y + 8, w, h);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#3ddc84"); grad.addColorStop(0.7, "#ffd23f"); grad.addColorStop(1, "#ff5964");
  ctx.fillStyle = grad;
  ctx.fillRect(x, y + 8, (w * state.momentum) / 100, h);
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
  ctx.strokeRect(x, y + 8, w, h);
  ctx.beginPath(); ctx.moveTo(x + w * 0.7, y + 8); ctx.lineTo(x + w * 0.7, y + 8 + h); ctx.stroke();
  ctx.fillStyle = state.momentum >= MATCH.momentumShotAt ? "#ffd23f" : "#c9d4ff";
  ctx.font = "700 20px " + FONT;
  ctx.fillText(momentumLabel(state), x, y + 56);
}

export function drawCommentaryTicker(ctx, state) {
  ctx.fillStyle = "#0d1526";
  ctx.fillRect(0, 656, VIEW.width, 64);
  ctx.fillStyle = "#ffd23f";
  ctx.font = "800 22px " + FONT; ctx.textAlign = "left";
  ctx.fillText("LIVE", 36, 696);
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 23px " + FONT;
  ctx.fillText(state.commentary, 116, 696);
  if (state.charge > 0) {
    ctx.fillStyle = "#26335c"; ctx.fillRect(980, 676, 220, 16);
    ctx.fillStyle = "#ff5964"; ctx.fillRect(980, 676, 220 * state.charge, 16);
    ctx.fillStyle = "#ffffff"; ctx.font = "700 20px " + FONT;
    ctx.fillText("SHOT POWER", 980, 668);
  }
}

export function drawGoalBanner(ctx, state) {
  ctx.fillStyle = "rgba(13,21,38,0.72)";
  ctx.fillRect(240, 250, 800, 170);
  ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 4;
  ctx.strokeRect(240, 250, 800, 170);
  ctx.fillStyle = "#ffd23f";
  ctx.font = "900 84px " + FONT; ctx.textAlign = "center";
  ctx.fillText("GOAL!", 640, 340);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 28px " + FONT;
  const scorer = state.lastScorer || "Ember";
  ctx.fillText(scorer + " scores — EMBER " + state.score.ember + "–" + state.score.harbor + " HARBOR", 640, 392);
}

export function drawFullTimePanel(ctx, state) {
  ctx.fillStyle = "rgba(13,21,38,0.88)";
  ctx.fillRect(250, 150, 780, 430);
  ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 4;
  ctx.strokeRect(250, 150, 780, 430);
  ctx.fillStyle = "#ffd23f";
  ctx.font = "900 64px " + FONT; ctx.textAlign = "center";
  ctx.fillText("FULL TIME", 640, 232);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 44px " + FONT;
  ctx.fillText("EMBER " + state.score.ember + "–" + state.score.harbor + " HARBOR", 640, 296);
  const total = Math.max(1, state.possessionTicks.ember + state.possessionTicks.harbor);
  const poss = Math.round((state.possessionTicks.ember / total) * 100);
  ctx.font = "600 26px " + FONT; ctx.textAlign = "left";
  const lines = [
    "Possession: Ember " + poss + "% — Harbor " + (100 - poss) + "%",
    "Shaped passes: " + state.passes + "   Momentum shots: " + state.momentumShots,
    "Formation: " + state.formation + "   Pressing: " + PRESSING_LEVELS[state.pressing],
    "Scorers: " + (state.goals.map((g) => g.scorer + " " + g.minute + "'").join(", ") || "none"),
  ];
  lines.forEach((line, i) => ctx.fillText(line, 330, 356 + i * 44));
  ctx.fillStyle = "#d7263d";
  ctx.fillRect(480, 500, 320, 56);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 30px " + FONT; ctx.textAlign = "center";
  ctx.fillText("REMATCH  (R)", 640, 538);
}

export function drawMenuTactics(ctx, state) {
  ctx.fillStyle = "rgba(13,21,38,0.9)";
  ctx.fillRect(230, 130, 820, 470);
  ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 4;
  ctx.strokeRect(230, 130, 820, 470);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd23f";
  ctx.font = "900 58px " + FONT;
  ctx.fillText("AURORA DERBY", 640, 212);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 23px " + FONT;
  ctx.fillText("7v7 MOMENTUM SOCCER · 90-MINUTE MATCHES · 3 FORMATIONS", 640, 254);
  ctx.font = "600 21px " + FONT;
  ctx.fillText("Shape passing triangles to build MOMENTUM — at 70%, shots rise as POWER SHOTS.", 640, 302);
  ctx.font = "700 28px " + FONT; ctx.textAlign = "left";
  ctx.fillText("Formation (F):  " + state.formation, 330, 366);
  ctx.fillText("Pressing (P):  " + PRESSING_LEVELS[state.pressing], 330, 414);
  ctx.font = "600 22px " + FONT;
  ctx.fillText("WASD move · J pass · hold K shoot · Q switch · Shift sprint", 330, 466);
  ctx.fillStyle = "#d7263d";
  ctx.fillRect(480, 500, 320, 56);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 30px " + FONT; ctx.textAlign = "center";
  ctx.fillText("KICK OFF  (Enter)", 640, 538);
}

export function renderFrame(ctx, state) {
  drawPitchMarkings(ctx);
  drawCrowdStands(ctx, state);
  if (state.phase === "goal") drawCrowdFlags(ctx, state);
  drawGoals(ctx);
  if (state.showDepth || state.phase === "play") drawPassingLanes(ctx, state, !!state.showDepth);
  if (state.showDepth) drawPressingZone(ctx, state);
  drawPlayers(ctx, state);
  drawBall(ctx, state);
  drawTrapSplitMoment(ctx, state);
  drawScoreboardClock(ctx, state);
  drawCommentaryTicker(ctx, state);
  if (state.phase === "goal") drawGoalBanner(ctx, state);
  if (state.phase === "halftime") {
    ctx.fillStyle = "rgba(13,21,38,0.8)"; ctx.fillRect(390, 290, 500, 120);
    ctx.fillStyle = "#ffd23f"; ctx.font = "900 52px " + FONT; ctx.textAlign = "center";
    ctx.fillText("HALF TIME", 640, 366);
  }
  if (state.phase === "fulltime") drawFullTimePanel(ctx, state);
  if (state.phase === "menu") drawMenuTactics(ctx, state);
}
