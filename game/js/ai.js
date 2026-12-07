// Opposition and team AI: pressing traps, marking, goalkeeper, Harbor attack.

import { PITCH, TEAMS, MATCH, pitchCenterY } from "./config.js";
import { ballOwner, playerById } from "./state.js";
import { movePlayerToward, buildLivePassingLanes, clamp } from "./players.js";
import { passBallTravel, shotTrajectory } from "./ball.js";

export function applyPressingTrap(state, defendingTeam, dt, intensity) {
  const carrier = ballOwner(state);
  if (!carrier || carrier.team === defendingTeam) return null;
  const defenders = state.players
    .filter((p) => p.team === defendingTeam && p.role !== "GK")
    .sort((a, b) => Math.hypot(a.x - carrier.x, a.y - carrier.y) - Math.hypot(b.x - carrier.x, b.y - carrier.y));
  const presser = defenders[0];
  const cutter = defenders[1];
  if (presser) {
    presser.pressing = true;
    presser.tackleCd = Math.max(0, (presser.tackleCd || 0) - dt);
    const pace = 0.9 + intensity * 0.14;
    movePlayerToward(presser, carrier.x, carrier.y, dt, pace, "press");
    if (Math.hypot(presser.x - carrier.x, presser.y - carrier.y) < 17 && presser.tackleCd <= 0) {
      presser.tackleCd = 0.7;
      return { type: "tackle", by: presser, on: carrier };
    }
  }
  if (cutter) {
    const goalX = defendingTeam === "ember" ? PITCH.left : PITCH.right;
    const laneX = carrier.x + (goalX - carrier.x) * 0.38;
    const laneY = carrier.y + (pitchCenterY() - carrier.y) * 0.3;
    movePlayerToward(cutter, laneX, laneY, dt, 0.88, "press");
  }
  return null;
}

export function markNearestOpponent(state, player, dt) {
  let best = null, bestD = Infinity;
  for (const o of state.players) {
    if (o.team === player.team || o.role === "GK" || o.hasBall) continue;
    const d = Math.hypot(o.x - player.x, o.y - player.y);
    if (d < bestD) { bestD = d; best = o; }
  }
  if (!best) return;
  const goalX = player.team === "ember" ? PITCH.left : PITCH.right;
  const mx = best.x + (goalX - best.x) * 0.16;
  const my = best.y + (pitchCenterY() - best.y) * 0.1;
  movePlayerToward(player, mx, my, dt, 0.82, "run");
}

export function goalkeeperPosition(state, gk, dt) {
  const goalX = gk.team === "ember" ? PITCH.left + 16 : PITCH.right - 16;
  const b = state.ball;
  const depth = clamp(Math.abs(b.x - goalX) * 0.08, 0, 34);
  const x = gk.team === "ember" ? goalX + depth : goalX - depth;
  const y = pitchCenterY() + clamp((b.y - pitchCenterY()) * 0.55, -PITCH.goalHalf + 8, PITCH.goalHalf - 8);
  movePlayerToward(gk, x, y, dt, 1.0, "run");
  if (gk.dive > 0) gk.dive -= dt;
}

export function goalkeeperDive(state, gk) {
  gk.dive = 0.55;
  return gk.dive;
}

export function updateStaminaAndPressZones(state, dt) {
  const carrier = ballOwner(state);
  const defending = carrier ? (carrier.team === "ember" ? "harbor" : "ember") : null;
  let tackle = null;
  if (defending) {
    const intensity = defending === "ember" ? state.pressing : 1;
    tackle = applyPressingTrap(state, defending, dt, intensity);
    for (const p of state.players) {
      if (p.team !== defending || p.role === "GK" || p.pressing) continue;
      if (p.id === state.activeId && p.team === "ember") continue;
      if (p.role === "DEF") markNearestOpponent(state, p, dt);
    }
  }
  for (const p of state.players) if (p.role === "GK") goalkeeperPosition(state, p, dt);
  return tackle;
}

export function harborAttackDecision(state, dt, events) {
  const carrier = ballOwner(state);
  if (!carrier || carrier.team !== "harbor") return;
  state.aiTimer = (state.aiTimer || 0) - dt;
  const goalX = PITCH.left, cy = pitchCenterY();
  const distGoal = Math.hypot(carrier.x - goalX, carrier.y - cy);
  const pressured = state.players.some((p) => p.team === "ember" && Math.hypot(p.x - carrier.x, p.y - carrier.y) < 54);
  if (distGoal < 270 && state.aiTimer <= 0) {
    const aimY = cy + (carrier.y < cy ? 40 : -40);
    shotTrajectory(state, carrier, goalX, aimY, 0.72, false);
    events.push({ type: "shot", by: carrier });
    state.aiTimer = 0.8;
    return;
  }
  if ((pressured || state.aiTimer <= 0) && distGoal >= 270) {
    const lanes = buildLivePassingLanes(state, carrier);
    const best = lanes.find((l) => l.open) || lanes[0];
    if (best && (pressured || best.forward > 30)) {
      const info = passBallTravel(state, carrier, best.to);
      events.push({ type: "pass", from: carrier, to: best.to, info });
      state.aiTimer = 0.7;
      return;
    }
  }
  const weave = Math.sin(state.time * 2.2 + carrier.index) * 26;
  movePlayerToward(carrier, goalX + 60, clamp(carrier.y + weave * dt * 8, PITCH.top + 40, PITCH.bottom - 40), dt, 0.94, "run");
}
