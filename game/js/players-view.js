// Players view: kits, ball, passing lanes, pressing zone, stamina. One job: the actors.

import { TEAMS, MATCH, pitchCenterY } from "./config.js";
import { ballOwner, playerById } from "./state.js";
import { buildLivePassingLanes } from "./players.js";
import { ballScale, ballShadowOffset } from "./ball.js";

const FONT = "'Segoe UI', Arial, sans-serif";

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

export function drawPlayers(ctx, state) {
  for (const p of state.players) drawPlayer(ctx, state, p);
}

function drawPlayer(ctx, state, p) {
  const kit = TEAMS[p.team];
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 17, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
  if (p.id === state.activeId && state.phase === "play") {
    ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, 24, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath(); ctx.moveTo(p.x - 7, p.y - 34); ctx.lineTo(p.x + 7, p.y - 34); ctx.lineTo(p.x, p.y - 24); ctx.closePath(); ctx.fill();
  }
  if (p.pressing) {
    ctx.strokeStyle = "rgba(124,199,255,0.9)"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, 21, 0, Math.PI * 2); ctx.stroke();
  }
  const diveShift = p.dive > 0 ? (p.y < pitchCenterY() ? -10 : 10) : 0;
  ctx.fillStyle = kit.shorts;
  ctx.fillRect(p.x - 10, p.y + 7, 20, 9);
  ctx.fillStyle = p.role === "GK" ? kit.gkShirt : kit.shirt;
  ctx.beginPath(); ctx.arc(p.x, p.y + diveShift * 0.3, MATCH.playerR, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = kit.shirtDark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(p.x, p.y + diveShift * 0.3, MATCH.playerR, 0, Math.PI * 2); ctx.stroke();
  if (p.team === "ember") {
    const sash = ctx.createLinearGradient(p.x - 12, p.y + 9, p.x + 12, p.y - 9);
    sash.addColorStop(0, "#40e0d0"); sash.addColorStop(0.55, "#ffffff"); sash.addColorStop(1, "#a878ff");
    ctx.strokeStyle = sash; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(p.x - 12, p.y + 9); ctx.lineTo(p.x + 12, p.y - 9); ctx.stroke();
  } else {
    const band = ctx.createLinearGradient(p.x - 14, p.y, p.x + 14, p.y);
    band.addColorStop(0, "#40e0d0"); band.addColorStop(0.5, "#ffd23f"); band.addColorStop(1, "#a878ff");
    ctx.fillStyle = band;
    ctx.fillRect(p.x - 14, p.y - 3, 28, 7);
  }
  ctx.fillStyle = kit.skin[p.index % kit.skin.length];
  ctx.beginPath(); ctx.arc(p.x, p.y - 5 + diveShift * 0.3, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#20242e";
  ctx.fillRect(p.x - 8, p.y + 15, 6, 6);
  ctx.fillRect(p.x + 2, p.y + 15, 6, 6);
  drawStaminaBar(ctx, p);
}

function drawStaminaBar(ctx, p) {
  const w = 34, x = p.x - w / 2, y = p.y + 25;
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(x - 1, y - 1, w + 2, 8);
  ctx.fillStyle = p.stamina > 45 ? "#3ddc84" : p.stamina > 22 ? "#ffd23f" : "#ff5964";
  ctx.fillRect(x, y, (w * p.stamina) / 100, 6);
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

export function drawBall(ctx, state) {
  const b = state.ball;
  for (let i = 0; i < b.trail.length; i++) {
    const t = b.trail[i];
    ctx.fillStyle = b.momentumShot ? (i % 2 ? "rgba(168,120,255,0.65)" : "rgba(64,224,208,0.65)") : "rgba(255,255,255,0.4)";
    ctx.beginPath(); ctx.arc(t.x, t.y - t.z * 0.5, 4 + i * 0.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.ellipse(b.x + ballShadowOffset(b), b.y + 11, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
  const r = MATCH.ballR * ballScale(b);
  const by = b.y - b.z * 0.5;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath(); ctx.arc(b.x, by, r + 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(b.x, by, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#111827"; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(b.x, by, r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#20242e";
  ctx.beginPath(); ctx.arc(b.x, by, r * 0.34, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = b.spin + (i * Math.PI * 2) / 5;
    ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * r * 0.72, by + Math.sin(a) * r * 0.72, r * 0.16, 0, Math.PI * 2); ctx.fill();
  }
}
