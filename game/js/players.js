// Player movement, passing-triangle shape, stamina. Depth lives here:
// teammates offer angles so a move can be shaped instead of chased.

import { PITCH, TEAMS, MATCH } from "./config.js";
import { ballOwner, playerById } from "./state.js";

export function buildLivePassingLanes(state, carrier) {
  const lanes = [];
  for (const p of state.players) {
    if (p.team !== carrier.team || p.id === carrier.id || p.role === "GK") continue;
    const dx = p.x - carrier.x, dy = p.y - carrier.y;
    const dist = Math.hypot(dx, dy);
    const forward = dx * TEAMS[carrier.team].dir;
    let blocked = 0;
    for (const o of state.players) {
      if (o.team === carrier.team) continue;
      const t = Math.max(0, Math.min(1, ((o.x - carrier.x) * dx + (o.y - carrier.y) * dy) / (dist * dist || 1)));
      const px = carrier.x + dx * t, py = carrier.y + dy * t;
      if (Math.hypot(o.x - px, o.y - py) < 26) blocked += 1;
    }
    lanes.push({ to: p, dist, forward, blocked, open: blocked === 0, score: forward * 1.4 - dist * 0.25 - blocked * 90 });
  }
  return lanes.sort((a, b) => b.score - a.score);
}

export function shapePassingTriangle(state, carrier) {
  const mates = state.players.filter((p) => p.team === carrier.team && p.id !== carrier.id && p.role !== "GK");
  mates.sort((a, b) => Math.hypot(a.x - carrier.x, a.y - carrier.y) - Math.hypot(b.x - carrier.x, b.y - carrier.y));
  const dir = TEAMS[carrier.team].dir;
  const spots = [
    { x: carrier.x + dir * 120, y: carrier.y - 96 },
    { x: carrier.x + dir * 120, y: carrier.y + 96 },
    { x: carrier.x - dir * 70, y: carrier.y },
  ];
  const triangle = [];
  mates.slice(0, 3).forEach((p, i) => {
    const s = spots[i];
    p.tx = clamp(s.x, PITCH.left + 24, PITCH.right - 24);
    p.ty = clamp(s.y, PITCH.top + 24, PITCH.bottom - 24);
    triangle.push(p);
  });
  return triangle;
}

export function staminaDrain(player, dt, mode) {
  if (mode === "sprint") player.stamina -= 15 * dt;
  else if (mode === "press") player.stamina -= 9 * dt;
  else if (mode === "run") player.stamina -= 3.5 * dt;
  else player.stamina += 6 * dt;
  player.stamina = clamp(player.stamina, 8, 100);
  return player.stamina;
}

export function speedFactor(player) { return 0.55 + 0.45 * (player.stamina / 100); }

export function movePlayerToward(player, tx, ty, dt, speedScale, mode) {
  const dx = tx - player.x, dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 3) { player.vx = 0; player.vy = 0; staminaDrain(player, dt, "rest"); return true; }
  const speed = MATCH.baseSpeed * speedScale * speedFactor(player);
  const step = Math.min(dist, speed * dt);
  player.vx = (dx / dist) * speed; player.vy = (dy / dist) * speed;
  player.x += (dx / dist) * step; player.y += (dy / dist) * step;
  player.face = dx >= 0 ? 1 : -1;
  staminaDrain(player, dt, mode || (speedScale > 1.15 ? "sprint" : "run"));
  keepOnPitch(player);
  return dist - step < 4;
}

export function teamShapeTarget(state, player) {
  const dir = TEAMS[player.team].dir;
  const shift = (state.ball.x - (PITCH.left + PITCH.right) / 2) * 0.22;
  const own = ballOwner(state) && ballOwner(state).team === player.team;
  const push = own ? dir * 34 : -dir * 18;
  return {
    x: clamp(player.hx + shift + push, PITCH.left + 20, PITCH.right - 20),
    y: clamp(player.hy + (state.ball.y - player.hy) * 0.12, PITCH.top + 20, PITCH.bottom - 20),
  };
}

export function updateTeammateShape(state, dt) {
  const carrier = ballOwner(state);
  const triangle = carrier ? shapePassingTriangle(state, carrier) : [];
  const counterBoost = (state.counter || 0) >= MATCH.counterAt ? 1.15 : 1;
  for (const p of state.players) {
    if (p.hasBall) continue;
    if (p.id === state.activeId && p.team === "ember") continue;
    const boost = p.team === "ember" ? counterBoost : 1;
    if (triangle.includes(p)) { movePlayerToward(p, p.tx, p.ty, dt, 0.92 * boost, "run"); continue; }
    const t = teamShapeTarget(state, p);
    movePlayerToward(p, t.x, t.y, dt, 0.8 * boost, "run");
  }
  return triangle;
}

export function dribbleBallWithCarrier(state, dt) {
  const carrier = ballOwner(state);
  if (!carrier) return;
  const dir = carrier.face || TEAMS[carrier.team].dir;
  state.ball.x = carrier.x + dir * 18;
  state.ball.y = carrier.y + 6;
  state.ball.z = 0; state.ball.vz = 0;
  state.ball.spin += dt * 6;
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

export function keepOnPitch(player) {
  player.x = clamp(player.x, PITCH.left + 10, PITCH.right - 10);
  player.y = clamp(player.y, PITCH.top + 10, PITCH.bottom - 10);
}
