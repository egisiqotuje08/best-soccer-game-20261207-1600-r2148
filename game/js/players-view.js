// Players view: kits, stamina bars, tackle slide, ball. One job: the actors.

import { TEAMS, MATCH, pitchCenterY } from "./config.js";
import { ballScale, ballShadowOffset } from "./ball.js";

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
