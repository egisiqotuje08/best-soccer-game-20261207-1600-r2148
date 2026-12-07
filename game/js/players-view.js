// Players view: kits, ball, passing lanes, pressing zone, stamina. One job: the actors.

import { TEAMS, MATCH, pitchCenterY } from "./config.js";
import { ballOwner, playerById } from "./state.js";
import { buildLivePassingLanes } from "./players.js";
import { ballScale, ballShadowOffset } from "./ball.js";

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
  const carrier = ballOwner(state) || (state.ball.passFrom ? playerById(state, state.ball.passFrom) : null);
  if (!carrier) return;
  ctx.fillStyle = "rgba(36,86,200,0.20)";
  ctx.beginPath(); ctx.arc(carrier.x, carrier.y, 92, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(124,199,255,0.8)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(carrier.x, carrier.y, 92, 0, Math.PI * 2); ctx.stroke();
  ctx.font = "800 24px " + FONT; ctx.textAlign = "center";
  const zw = ctx.measureText("PRESSING ZONE").width + 24;
  ctx.fillStyle = "rgba(13,21,38,0.85)";
  ctx.fillRect(carrier.x - zw / 2, carrier.y - 128, zw, 36);
  ctx.fillStyle = "#ffffff";
  ctx.fillText("PRESSING ZONE", carrier.x, carrier.y - 102);
}

export function drawTrapSplitMoment(ctx, state) {
  const t = state.trapSplit;
  if (!t || state.time > t.until) return;
  ctx.fillStyle = "#ffd23f";
  const label = "+18 MOMENTUM";
  ctx.font = "800 26px " + FONT;
  const w = ctx.measureText(label).width + 28;
  ctx.fillRect(t.x - w / 2, t.y - 24, w, 40);
  ctx.fillStyle = "#0d1526"; ctx.textAlign = "center";
  ctx.fillText(label, t.x, t.y + 5);
  if (t.presserX !== undefined) {
    ctx.font = "800 24px " + FONT;
    const tw = ctx.measureText("TRAP SPLIT").width + 24;
    ctx.fillStyle = "rgba(13,21,38,0.85)";
    ctx.fillRect(t.presserX - tw / 2, t.presserY - 26, tw, 36);
    ctx.fillStyle = "#ffffff";
    ctx.fillText("TRAP SPLIT", t.presserX, t.presserY);
  }
}

export function drawPlayers(ctx, state) {
  for (const p of state.players) drawPlayer(ctx, state, p);
}

function drawPlayer(ctx, state, p) {
  const kit = TEAMS[p.team];
  ctx.fillStyle = "rgba(0,0,0,0.42)";
  ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + 20, 20, 7.5, 0, 0, Math.PI * 2); ctx.fill();
  if (p.id === state.activeId && state.phase === "play") {
    ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(p.x, p.y, 27, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath(); ctx.moveTo(p.x - 8, p.y - 38); ctx.lineTo(p.x + 8, p.y - 38); ctx.lineTo(p.x, p.y - 27); ctx.closePath(); ctx.fill();
  }
  if (p.pressing) {
    ctx.strokeStyle = "rgba(124,199,255,0.9)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, 24, 0, Math.PI * 2); ctx.stroke();
  }
  const diveShift = p.dive > 0 ? (p.y < pitchCenterY() ? -14 : 14) : 0;
  ctx.fillStyle = kit.shorts;
  ctx.fillRect(p.x - 11, p.y + 8, 22, 10);
  const shirtGrad = ctx.createRadialGradient(p.x - 6, p.y - 8 + diveShift * 0.3, 3, p.x, p.y + diveShift * 0.3, MATCH.playerR + 4);
  shirtGrad.addColorStop(0, p.role === "GK" ? "#ffc44d" : kit.trim);
  shirtGrad.addColorStop(0.35, p.role === "GK" ? kit.gkShirt : kit.shirt);
  shirtGrad.addColorStop(1, kit.shirtDark);
  ctx.fillStyle = shirtGrad;
  ctx.beginPath(); ctx.arc(p.x, p.y + diveShift * 0.3, MATCH.playerR, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = kit.shirtDark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(p.x, p.y + diveShift * 0.3, MATCH.playerR, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(p.x, p.y + diveShift * 0.3, MATCH.playerR - 4, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
  if (p.team === "ember") {
    const sash = ctx.createLinearGradient(p.x - 12, p.y + 9, p.x + 12, p.y - 9);
    sash.addColorStop(0, "#40e0d0"); sash.addColorStop(0.55, "#ffffff"); sash.addColorStop(1, "#a878ff");
    ctx.strokeStyle = sash; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(p.x - 13, p.y + 10); ctx.lineTo(p.x + 13, p.y - 10); ctx.stroke();
  } else {
    const band = ctx.createLinearGradient(p.x - 15, p.y, p.x + 15, p.y);
    band.addColorStop(0, "#40e0d0"); band.addColorStop(0.5, "#ffd23f"); band.addColorStop(1, "#a878ff");
    ctx.fillStyle = band;
    ctx.fillRect(p.x - 15, p.y - 4, 30, 9);
  }
  ctx.fillStyle = kit.skin[p.index % kit.skin.length];
  ctx.beginPath(); ctx.arc(p.x, p.y - 6 + diveShift * 0.3, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#20242e";
  ctx.fillRect(p.x - 9, p.y + 17, 7, 6);
  ctx.fillRect(p.x + 2, p.y + 17, 7, 6);
  if (state.showStamina !== false) drawStaminaBar(ctx, p);
}

function drawStaminaBar(ctx, p) {
  const w = 40, x = p.x - w / 2, y = p.y + 27;
  ctx.fillStyle = "rgba(0,0,0,0.65)";
  ctx.fillRect(x - 1.5, y - 1.5, w + 3, 11);
  ctx.fillStyle = p.stamina > 45 ? "#3ddc84" : p.stamina > 22 ? "#ffd23f" : "#ff5964";
  ctx.fillRect(x, y, (w * p.stamina) / 100, 8);
}

// A sliding tackle leaves streaks on the grass: the last defender spent everything and arrived late.
export function drawTackleSlide(ctx, state) {
  const s = state.tackleSlide;
  if (!s) return;
  const ang = Math.atan2(s.ty - s.y, s.tx - s.x);
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 3.5; ctx.lineCap = "round";
  for (const off of [-12, 0, 12]) {
    const px = Math.cos(ang + Math.PI / 2) * off, py = Math.sin(ang + Math.PI / 2) * off;
    ctx.beginPath();
    ctx.moveTo(s.x + px - Math.cos(ang) * 30, s.y + py - Math.sin(ang) * 30);
    ctx.lineTo(s.x + px + Math.cos(ang) * 10, s.y + py + Math.sin(ang) * 10);
    ctx.stroke();
  }
  ctx.lineCap = "butt";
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
  ctx.font = "800 24px " + FONT; ctx.textAlign = "center";
  const w = ctx.measureText("LANE CUT").width + 24;
  ctx.fillStyle = "rgba(13,21,38,0.85)";
  ctx.fillRect(c.labelX - w / 2, c.labelY - 26, w, 36);
  ctx.fillStyle = "#ffffff";
  ctx.fillText("LANE CUT", c.labelX, c.labelY);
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

// The ball leaves a ribbon, not crumbs: a tapered aurora arc plus a shadow that stays on the grass.
export function drawBall(ctx, state) {
  const b = state.ball;
  if (b.trail.length > 1) {
    for (let i = 1; i < b.trail.length; i++) {
      const t0 = b.trail[i - 1], t1 = b.trail[i];
      ctx.strokeStyle = b.momentumShot ? (i % 2 ? "rgba(255,210,63,0.85)" : "rgba(64,224,208,0.85)") : "rgba(255,240,180,0.8)";
      ctx.lineWidth = 3 + i * 1.6;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(t0.x, t0.y - t0.z * 0.5); ctx.lineTo(t1.x, t1.y - t1.z * 0.5); ctx.stroke();
    }
    ctx.lineCap = "butt";
    // Ghost frames mark a traveling pass; a power shot keeps only its ribbon, so the cover stays clean.
    for (let i = 0; !b.momentumShot && i < b.trail.length; i += 2) {
      const t = b.trail[i];
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.beginPath(); ctx.arc(t.x, t.y - t.z * 0.5, 5 + i * 0.9, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath(); ctx.ellipse(b.x + ballShadowOffset(b), b.y + 13, 13 + b.z * 0.22, 5 + b.z * 0.06, 0, 0, Math.PI * 2); ctx.fill();
  const r = MATCH.ballR * ballScale(b);
  const by = b.y - b.z * 0.5;
  if (b.momentumShot) {
    ctx.strokeStyle = "rgba(255,210,63,0.9)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(b.x, by, r + 7, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath(); ctx.arc(b.x, by, r + 4, 0, Math.PI * 2); ctx.fill();
  const ballGrad = ctx.createRadialGradient(b.x - r * 0.35, by - r * 0.4, 2, b.x, by, r + 2);
  ballGrad.addColorStop(0, "#ffffff");
  ballGrad.addColorStop(0.7, "#f2f5f9");
  ballGrad.addColorStop(1, "#c7d2e0");
  ctx.fillStyle = ballGrad;
  ctx.beginPath(); ctx.arc(b.x, by, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#111827"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(b.x, by, r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#20242e";
  ctx.beginPath(); ctx.arc(b.x, by, r * 0.34, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = b.spin + (i * Math.PI * 2) / 5;
    ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * r * 0.72, by + Math.sin(a) * r * 0.72, r * 0.16, 0, Math.PI * 2); ctx.fill();
  }
}
