// HUD view: broadcast scoreboard, momentum meter, ticker, banners, panels. One job: the overlay.

import { VIEW, MATCH, PRESSING_LEVELS } from "./config.js";
import { clockText } from "./state.js";
import { momentumLabel, counterLabel, counterattackReady } from "./momentum.js";

const FONT = "'Segoe UI', Arial, sans-serif";

// Team crests: Ember's flame, Harbor's wave — one motif from scoreboard to celebration.
export function drawTeamCrest(ctx, teamKey, x, y, size) {
  const s = size;
  ctx.fillStyle = teamKey === "ember" ? "#a31630" : "#173a8a";
  ctx.beginPath();
  ctx.moveTo(x - s / 2, y - s / 2);
  ctx.lineTo(x + s / 2, y - s / 2);
  ctx.lineTo(x + s / 2, y + s * 0.1);
  ctx.quadraticCurveTo(x + s / 2, y + s / 2, x, y + s / 2);
  ctx.quadraticCurveTo(x - s / 2, y + s / 2, x - s / 2, y + s * 0.1);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 2; ctx.stroke();
  if (teamKey === "ember") {
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.32);
    ctx.quadraticCurveTo(x + s * 0.26, y - s * 0.05, x + s * 0.14, y + s * 0.18);
    ctx.quadraticCurveTo(x + s * 0.05, y + s * 0.3, x - s * 0.08, y + s * 0.24);
    ctx.quadraticCurveTo(x - s * 0.26, y + s * 0.05, x - s * 0.1, y - s * 0.12);
    ctx.quadraticCurveTo(x - s * 0.04, y - s * 0.22, x, y - s * 0.32);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5;
    for (const dy of [-0.14, 0.04, 0.22]) {
      ctx.beginPath();
      ctx.moveTo(x - s * 0.3, y + s * dy);
      ctx.quadraticCurveTo(x - s * 0.1, y + s * (dy - 0.12), x + s * 0.05, y + s * dy);
      ctx.quadraticCurveTo(x + s * 0.18, y + s * (dy + 0.1), x + s * 0.3, y + s * dy);
      ctx.stroke();
    }
  }
}

export function drawScoreboardClock(ctx, state) {
  ctx.fillStyle = "#0d1526";
  ctx.fillRect(0, 0, VIEW.width, 84);
  ctx.fillStyle = "#d7263d";
  ctx.fillRect(36, 16, 196, 52);
  ctx.fillStyle = "#2456c8";
  ctx.fillRect(560, 16, 196, 52);
  drawTeamCrest(ctx, "ember", 58, 42, 30);
  drawTeamCrest(ctx, "harbor", 582, 42, 30);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 28px " + FONT; ctx.textAlign = "center";
  ctx.fillText("EMBER " + state.score.ember, 156, 52);
  ctx.fillText(state.score.harbor + " HARBOR", 680, 52);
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
  if (!state.hideCommentary) {
    ctx.fillStyle = "#ffffff";
    ctx.font = "600 23px " + FONT;
    ctx.fillText(state.commentary, 116, 696);
  }
  if (state.charge > 0) {
    ctx.fillStyle = "#26335c"; ctx.fillRect(980, 676, 220, 16);
    ctx.fillStyle = "#ff5964"; ctx.fillRect(980, 676, 220 * state.charge, 16);
    ctx.fillStyle = "#ffffff"; ctx.font = "700 20px " + FONT;
    ctx.fillText("SHOT POWER", 980, 668);
  } else if ((state.counter || 0) > 0) {
    ctx.fillStyle = counterattackReady(state) ? "#ffd23f" : "#ffffff";
    ctx.font = "800 20px " + FONT;
    ctx.fillText(counterLabel(state), 980, 668);
    ctx.fillStyle = "#26335c"; ctx.fillRect(980, 676, 220, 16);
    ctx.fillStyle = counterattackReady(state) ? "#ffd23f" : "#40e0d0";
    ctx.fillRect(980, 676, (220 * Math.min(100, state.counter)) / 100, 16);
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
    ctx.strokeRect(980, 676, 220, 16);
    ctx.beginPath(); ctx.moveTo(980 + 220 * 0.5, 676); ctx.lineTo(980 + 220 * 0.5, 692); ctx.stroke();
  }
}

// The banner crowns the frame instead of swallowing it: net, ball and crowd stay visible.
export function drawGoalBanner(ctx, state) {
  ctx.fillStyle = "rgba(13,21,38,0.78)";
  ctx.fillRect(340, 196, 600, 124);
  ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 4;
  ctx.strokeRect(340, 196, 600, 124);
  drawTeamCrest(ctx, "ember", 392, 258, 44);
  drawTeamCrest(ctx, "ember", 888, 258, 44);
  ctx.fillStyle = "#ffd23f";
  ctx.font = "900 68px " + FONT; ctx.textAlign = "center";
  ctx.fillText("GOAL!", 640, 262);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 26px " + FONT;
  const scorer = state.lastScorer || "Ember";
  ctx.fillText(scorer + " scores — EMBER " + state.score.ember + "–" + state.score.harbor + " HARBOR", 640, 302);
}

export function drawFullTimePanel(ctx, state) {
  ctx.fillStyle = "rgba(13,21,38,0.97)";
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
  ctx.font = "600 23px " + FONT; ctx.textAlign = "left";
  const lines = [
    "Possession: Ember " + poss + "% — Harbor " + (100 - poss) + "%",
    "Shaped passes: " + state.passes + " · Momentum shots: " + state.momentumShots + " · Turnovers won: " + (state.turnoversWon || 0),
    "Counters stopped: " + (state.countersStopped || 0) + " · Counter goals: " + (state.counterGoals || 0) + " · Switches: " + (state.defensiveSwitches || 0),
    "Formation: " + (state.formationHistory || state.formation) + " · Pressing: " + PRESSING_LEVELS[state.pressing],
    "Scorers: " + (state.goals.map((g) => g.scorer + " " + g.minute + "'").join(", ") || "none"),
  ];
  lines.forEach((line, i) => ctx.fillText(line, 330, 342 + i * 32));
  drawFormationDiagram(ctx, state);
  ctx.fillStyle = "#d7263d";
  ctx.fillRect(480, 500, 320, 56);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 30px " + FONT; ctx.textAlign = "center";
  ctx.fillText("REMATCH  (R)", 640, 538);
}

export function drawFormationDiagram(ctx, state) {
  const shapes = { "2-3-1": [[0, 1], [1, 0.4], [1, 1.6], [2, 0.2], [2, 1], [2, 1.8], [3, 1]],
    "2-2-2": [[0, 1], [1, 0.4], [1, 1.6], [2, 0.6], [2, 1.4], [3, 0.5], [3, 1.5]],
    "3-2-1": [[0, 1], [1, 0.2], [1, 1], [1, 1.8], [2, 0.6], [2, 1.4], [3, 1]] };
  const dots = shapes[state.formation] || shapes["2-3-1"];
  ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 2;
  ctx.strokeRect(330, 488, 140, 58);
  ctx.beginPath(); ctx.moveTo(400, 488); ctx.lineTo(400, 546); ctx.stroke();
  for (const [gx, gy] of dots) {
    ctx.fillStyle = "#d7263d";
    ctx.beginPath(); ctx.arc(340 + gx * 36, 498 + gy * 15, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#40e0d0"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(340 + gx * 36, 498 + gy * 15, 5, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 20px " + FONT; ctx.textAlign = "center";
  ctx.fillText(state.formation, 400, 542);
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
  ctx.fillText("Shape passing triangles to build MOMENTUM — at 70%, shots rise as POWER SHOTS.", 640, 296);
  ctx.font = "600 20px " + FONT;
  ctx.fillText("1  Cut a lane or win a tackle — COUNTER fills.    2  At 50%, your next shaped pass pays double.", 640, 328);
  ctx.fillText("3  Spend MOMENTUM on the rising shot — counterattack goals are counted at full time.", 640, 356);
  ctx.font = "700 28px " + FONT; ctx.textAlign = "left";
  ctx.fillText("Formation (F):  " + state.formation, 330, 408);
  ctx.fillText("Pressing (P):  " + PRESSING_LEVELS[state.pressing], 330, 452);
  ctx.font = "600 22px " + FONT;
  ctx.fillText("WASD move · J pass · hold K shoot · Q switch · Shift sprint", 330, 492);
  ctx.fillStyle = "#d7263d";
  ctx.fillRect(480, 500, 320, 56);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 30px " + FONT; ctx.textAlign = "center";
  ctx.fillText("KICK OFF  (Enter)", 640, 538);
}
