// Ball physics: a pass that travels, a shot that rises, goals and restarts.

import { PITCH, TEAMS, MATCH, pitchCenterY } from "./config.js";
import { ballOwner, playerById, registerGoal } from "./state.js";
import { clamp } from "./players.js";
import { buildCounterFromTurnover } from "./momentum.js";

export function passBallTravel(state, from, to) {
  const lead = 0.35;
  const tx = to.x + (to.vx || 0) * lead, ty = to.y + (to.vy || 0) * lead;
  const dx = tx - state.ball.x, dy = ty - state.ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = MATCH.passSpeed + dist * 0.55;
  state.ball.vx = (dx / dist) * speed;
  state.ball.vy = (dy / dist) * speed;
  state.ball.z = 0; state.ball.vz = 0;
  state.ball.owner = null;
  state.ball.intended = to.id;
  state.ball.passFrom = from.id;
  from.hasBall = false;
  state.ball.lastTouch = from.team;
  return { dist, forward: dx * TEAMS[from.team].dir };
}

export function shotTrajectory(state, shooter, aimX, aimY, power, momentumBoost) {
  const dx = aimX - state.ball.x, dy = aimY - state.ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = MATCH.shotBaseSpeed * (0.55 + power * 0.75) * (momentumBoost ? 1.32 : 1);
  state.ball.vx = (dx / dist) * speed;
  state.ball.vy = (dy / dist) * speed;
  state.ball.vz = 40 + power * 120 + (momentumBoost ? 40 : 0);
  state.ball.z = 2;
  state.ball.owner = null;
  state.ball.intended = null;
  state.ball.shotBy = shooter.id;
  state.ball.momentumShot = !!momentumBoost;
  shooter.hasBall = false;
  state.ball.lastTouch = shooter.team;
  if (momentumBoost) state.momentumShots += 1;
  return { speed, rise: state.ball.vz };
}

export function integrateMomentumShotArc(state, dt) {
  const b = state.ball;
  if (b.z > 0 || b.vz > 0) {
    b.vz -= 420 * dt;
    b.z += b.vz * dt;
    if (b.z <= 0) { b.z = 0; b.vz = Math.abs(b.vz) > 60 ? -b.vz * 0.35 : 0; }
  }
  b.spin += dt * 9;
  b.trail.push({ x: b.x, y: b.y, z: b.z });
  if (b.trail.length > 14) b.trail.shift();
}

// A rising shot must read at sheet size: bigger scale and a shadow that walks away from the ball.
export function ballScale(ball) { return 1 + ball.z * 0.009; }
export function ballShadowOffset(ball) { return ball.z * 0.6; }

export function stepBallPhysics(state, dt, events) {
  const b = state.ball;
  if (b.owner) return;
  b.x += b.vx * dt; b.y += b.vy * dt;
  const friction = b.z > 4 ? 0.12 : 0.9;
  const decay = Math.exp(-friction * dt);
  b.vx *= decay; b.vy *= decay;
  integrateMomentumShotArc(state, dt);
  const cy = pitchCenterY();
  const inMouth = Math.abs(b.y - cy) < PITCH.goalHalf && b.z < 46;
  if (b.x >= PITCH.right && inMouth) return goalScored(state, "ember", events);
  if (b.x <= PITCH.left && inMouth) return goalScored(state, "harbor", events);
  bounceOffPosts(state);
  collectLooseBall(state, events);
  if (b.x < PITCH.left - 14 || b.x > PITCH.right + 14 || b.y < PITCH.top - 10 || b.y > PITCH.bottom + 10) {
    restartFromOut(state, events);
  }
}

function bounceOffPosts(state) {
  const b = state.ball, cy = pitchCenterY();
  for (const gx of [PITCH.left, PITCH.right]) {
    for (const gy of [cy - PITCH.goalHalf, cy + PITCH.goalHalf]) {
      if (Math.hypot(b.x - gx, b.y - gy) < 7 && b.z < 50) {
        b.vx = -b.vx * 0.55; b.vy += (b.y - gy) * 6;
        b.x += b.vx * 0.02;
      }
    }
  }
}

function collectLooseBall(state, events) {
  const b = state.ball;
  if (b.z > 30) return;
  const speed = Math.hypot(b.vx, b.vy);
  for (const p of state.players) {
    if (b.shotBy === p.id && speed > 200) continue;
    if (b.intended && p.id !== b.intended && p.team === b.lastTouch && speed > 130) continue;
    const reach = p.role === "GK" ? 24 + (p.dive > 0 ? 10 : 0) : 20;
    if (Math.hypot(p.x - b.x, p.y - b.y) < reach) {
      if (p.role === "GK" && speed > 380) {
        p.dive = 0.5;
        if (p.team === "ember") {
          state.countersStopped = (state.countersStopped || 0) + 1;
          buildCounterFromTurnover(state, "save");
        }
        b.vx = -b.vx * 0.4 + (p.team === "ember" ? 130 : -130);
        b.vy = (b.y - p.y) * 4;
        b.shotBy = null;
        events.push({ type: "save", by: p });
        return;
      }
      const laneCut = b.lastTouch === "harbor" && p.team === "ember" && b.intended && b.intended !== p.id;
      giveBall(state, p);
      if (laneCut) {
        buildCounterFromTurnover(state, "lane-cut");
        state.turnoversWon = (state.turnoversWon || 0) + 1;
        events.push({ type: "lane-cut", by: p });
      } else if (b.intended === p.id && b.passFrom) events.push({ type: "pass-complete", to: p, from: playerById(state, b.passFrom) });
      else events.push({ type: "collect", by: p });
      return;
    }
  }
}

export function giveBall(state, player) {
  for (const p of state.players) p.hasBall = false;
  player.hasBall = true;
  state.ball.owner = player.id;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.z = 0; state.ball.vz = 0;
  state.ball.intended = null; state.ball.shotBy = null; state.ball.trail = [];
  state.ball.lastTouch = player.team;
  if (player.team === "ember") state.activeId = player.id;
}

function goalScored(state, teamKey, events) {
  const scorer = state.ball.shotBy ? playerById(state, state.ball.shotBy) : null;
  state.ball.x = teamKey === "ember" ? PITCH.right + 14 : PITCH.left - 14;
  state.ball.vx *= 0.2; state.ball.vy *= 0.2;
  registerGoal(state, teamKey, scorer);
  events.push({ type: "goal", team: teamKey, scorer });
}

function restartFromOut(state, events) {
  const b = state.ball;
  const other = b.lastTouch === "ember" ? "harbor" : "ember";
  const cx = clamp(b.x, PITCH.left + 30, PITCH.right - 30);
  const cy = clamp(b.y, PITCH.top + 26, PITCH.bottom - 26);
  let best = null, bestD = Infinity;
  for (const p of state.players) {
    if (p.team !== other || p.role === "GK") continue;
    const d = Math.hypot(p.x - cx, p.y - cy);
    if (d < bestD) { bestD = d; best = p; }
  }
  best.x = cx; best.y = cy;
  giveBall(state, best);
  events.push({ type: "restart", by: best });
}
