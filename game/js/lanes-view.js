// Lanes view: passing lanes, pressing zone, trap split, run arrow, cut lane, switch lane, shot aim.
// One job: the tactical geometry drawn over the grass.

import { ballOwner, playerById } from "./state.js";
import { buildLivePassingLanes } from "./players.js";

const FONT = "'Segoe UI', Arial, sans-serif";

// Three lanes, drawn fat with a dark under-stroke: the triangle survives thumbnail size.
export function drawPassingLanes(ctx, state, strong) {
  const carrier = ballOwner(state) || (state.ball.passFrom ? playerById(state, state.ball.passFrom) : null);
  if (!carrier) return;
  const lanes = buildLivePassingLanes(state, carrier);
  for (const lane of lanes.slice(0, strong ? 3 : 5)) {
    ctx.setLineDash(lane.open ? [] : [8, 8]);
    ctx.strokeStyle = "rgba(13,21,38,0.65)"; ctx.lineWidth = strong ? 10 : 5;
    ctx.beginPath(); ctx.moveTo(carrier.x, carrier.y); ctx.lineTo(lane.to.x, lane.to.y); ctx.stroke();
    ctx.strokeStyle = lane.open ? "rgba(255,210,63,0.95)" : "rgba(255,255,255,0.45)";
    ctx.lineWidth = strong ? 6 : 3;
    ctx.beginPath(); ctx.moveTo(carrier.x, carrier.y); ctx.lineTo(lane.to.x, lane.to.y); ctx.stroke();
  }
  ctx.setLineDash([]);
  const top = lanes.filter((l) => l.open).slice(0, 2);
  if (top.length === 2) {
    ctx.strokeStyle = "rgba(13,21,38,0.65)"; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(top[0].to.x, top[0].to.y); ctx.lineTo(top[1].to.x, top[1].to.y); ctx.stroke();
    ctx.strokeStyle = "rgba(255,210,63,0.95)"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(top[0].to.x, top[0].to.y); ctx.lineTo(top[1].to.x, top[1].to.y); ctx.stroke();
  }
}

export function drawRunArrow(ctx, state) {
  const a = state.runArrow;
  if (!a) return;
  ctx.strokeStyle = "rgba(13,21,38,0.65)"; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(a.from.x, a.from.y); ctx.lineTo(a.to.x, a.to.y); ctx.stroke();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(a.from.x, a.from.y); ctx.lineTo(a.to.x, a.to.y); ctx.stroke();
  const ang = Math.atan2(a.to.y - a.from.y, a.to.x - a.from.x);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(a.to.x + Math.cos(ang) * 18, a.to.y + Math.sin(ang) * 18);
  ctx.lineTo(a.to.x + Math.cos(ang + 2.5) * 16, a.to.y + Math.sin(ang + 2.5) * 16);
  ctx.lineTo(a.to.x + Math.cos(ang - 2.5) * 16, a.to.y + Math.sin(ang - 2.5) * 16);
  ctx.closePath(); ctx.fill();
}

export function drawPressingZone(ctx, state) {
  if (state.hidePressingZone) return;
  const carrier = ballOwner(state) || (state.ball.passFrom ? playerById(state, state.ball.passFrom) : null);
  if (!carrier) return;
  ctx.fillStyle = "rgba(36,86,200,0.20)";
  ctx.beginPath(); ctx.arc(carrier.x, carrier.y, 92, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(124,199,255,0.8)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(carrier.x, carrier.y, 92, 0, Math.PI * 2); ctx.stroke();
  if (state.pressingLabel === false) return;
  ctx.font = "800 24px " + FONT; ctx.textAlign = "center";
  const zw = ctx.measureText("PRESSING ZONE").width + 24;
  ctx.fillStyle = "rgba(13,21,38,0.85)";
  ctx.fillRect(carrier.x - zw / 2, carrier.y - 128, zw, 36);
  ctx.fillStyle = "#ffffff";
  ctx.fillText("PRESSING ZONE", carrier.x, carrier.y - 102);
}

export function drawTrapSplitMoment(ctx, state) {
  const t = state.trapSplit;
  if (!t || state.time > t.until || state.hideTrapPills) return;
  ctx.fillStyle = "#ffd23f";
  const label = "+18 MOMENTUM";
  ctx.font = "800 26px " + FONT;
  const w = ctx.measureText(label).width + 28;
  ctx.fillRect(t.x - w / 2, t.y - 24, w, 40);
  ctx.fillStyle = "#0d1526"; ctx.textAlign = "center";
  ctx.fillText(label, t.x, t.y + 5);
  if (t.presserX !== undefined) {
    ctx.font = "900 30px " + FONT;
    const tw = ctx.measureText("TRAP SPLIT").width + 28;
    ctx.fillStyle = "rgba(13,21,38,0.92)";
    ctx.fillRect(t.presserX - tw / 2, t.presserY - 32, tw, 44);
    ctx.fillStyle = "#ffffff";
    ctx.fillText("TRAP SPLIT", t.presserX, t.presserY + 2);
  }
}

// The cut lane: an Ember midfielder steps into Harbor's counterattack lane and closes it with an X.
export function drawCutLane(ctx, state) {
  const c = state.cutLane;
  if (!c) return;
  ctx.strokeStyle = "rgba(64,224,208,0.9)"; ctx.lineWidth = 4;
  ctx.setLineDash([9, 7]);
  ctx.beginPath(); ctx.moveTo(c.from.x, c.from.y); ctx.lineTo(c.to.x, c.to.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = "#ff5964"; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(c.x - 13, c.y - 13); ctx.lineTo(c.x + 13, c.y + 13);
  ctx.moveTo(c.x + 13, c.y - 13); ctx.lineTo(c.x - 13, c.y + 13);
  ctx.stroke();
  ctx.font = "900 30px " + FONT; ctx.textAlign = "center";
  const w = ctx.measureText("LANE CUT").width + 28;
  ctx.fillStyle = "rgba(13,21,38,0.92)";
  ctx.fillRect(c.labelX - w / 2, c.labelY - 32, w, 44);
  ctx.fillStyle = "#ffffff";
  ctx.fillText("LANE CUT", c.labelX, c.labelY + 2);
}

export function drawSwitchLane(ctx, state) {
  if (!state.switchLane) return;
  const { from, to, label } = state.switchLane;
  ctx.strokeStyle = "rgba(64,224,208,0.9)";
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 7]);
  ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(13,21,38,0.9)";
  ctx.fillRect(975, 528, 290, 36);
  ctx.fillStyle = "#40e0d0";
  ctx.font = "800 20px " + FONT; ctx.textAlign = "left";
  ctx.fillText(label, 987, 553);
}

// Numbered beats of one sequence: 1 cut the lane, 2 split the trap, 3 counterattack.
export function drawStepBadges(ctx, state) {
  if (!state.stepBadges) return;
  ctx.font = "900 28px " + FONT; ctx.textAlign = "center";
  for (const b of state.stepBadges) {
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath(); ctx.arc(b.x, b.y, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#0d1526"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(b.x, b.y, 22, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#0d1526";
    ctx.fillText(String(b.n), b.x, b.y + 10);
  }
}

// The player's aim, made visible: a dashed line from the selected shooter to the goal-mouth target ring.
export function drawShotAimIndicator(ctx, state) {
  const a = state.aimIndicator;
  if (!a) return;
  ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 3;
  ctx.setLineDash([7, 7]);
  ctx.beginPath(); ctx.moveTo(a.from.x, a.from.y); ctx.lineTo(a.to.x, a.to.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(a.to.x, a.to.y, 14, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(a.to.x, a.to.y, 4, 0, Math.PI * 2); ctx.fillStyle = "#ffd23f"; ctx.fill();
}
