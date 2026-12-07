// Keyboard and mouse control for the active Ember player.

import { MATCH } from "./config.js";
import { playerById, nearestEmberToBall } from "./state.js";
import { movePlayerToward, buildLivePassingLanes } from "./players.js";
import { passBallTravel, shotTrajectory } from "./ball.js";
import { spendMomentumOnShot } from "./momentum.js";

export function createInput(canvas) {
  const input = { keys: {}, mouse: { x: 640, y: 360, down: false }, pressed: {} };
  window.addEventListener("keydown", (e) => {
    input.keys[e.key.toLowerCase()] = true;
    input.pressed[e.key.toLowerCase()] = true;
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(e.key.toLowerCase())) e.preventDefault();
  });
  window.addEventListener("keyup", (e) => { input.keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener("mousemove", (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    input.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener("mousedown", () => { input.mouse.down = true; input.pressed["mouse"] = true; });
  window.addEventListener("mouseup", () => { input.mouse.down = false; });
  return input;
}

export function consumePress(input, key) {
  if (input.pressed[key]) { input.pressed[key] = false; return true; }
  return false;
}

export function updateActivePlayer(state, input, dt, events) {
  const active = playerById(state, state.activeId);
  if (!active) return;
  let dx = 0, dy = 0;
  if (input.keys["a"] || input.keys["arrowleft"]) dx -= 1;
  if (input.keys["d"] || input.keys["arrowright"]) dx += 1;
  if (input.keys["w"] || input.keys["arrowup"]) dy -= 1;
  if (input.keys["s"] || input.keys["arrowdown"]) dy += 1;
  const sprint = input.keys["shift"];
  if (dx || dy) {
    const len = Math.hypot(dx, dy);
    movePlayerToward(active, active.x + (dx / len) * 60, active.y + (dy / len) * 60, dt, sprint ? MATCH.sprintBoost : 1, sprint ? "sprint" : "run");
  }
  if (consumePress(input, "q") || consumePress(input, "tab")) {
    state.activeId = nearestEmberToBall(state).id;
    return;
  }
  if (active.hasBall) {
    if (consumePress(input, "j") || consumePress(input, "mouse")) {
      const lanes = buildLivePassingLanes(state, active);
      const aim = lanes
        .map((l) => ({ lane: l, d: Math.hypot(l.to.x - input.mouse.x, l.to.y - input.mouse.y) }))
        .sort((a, b) => a.d - b.d)[0];
      const target = input.pressed["mouse"] ? null : null;
      const chosen = (aim && aim.d < 220 ? aim.lane : lanes.find((l) => l.open) || lanes[0]);
      if (chosen) {
        const info = passBallTravel(state, active, chosen.to);
        events.push({ type: "pass", from: active, to: chosen.to, info });
        state.activeId = chosen.to.id;
      }
    }
    if (input.keys["k"] || input.keys[" "]) {
      state.charge = Math.min(1, state.charge + dt * 1.4);
    } else if (state.charge > 0.08) {
      const boost = spendMomentumOnShot(state);
      const aimX = 1188, aimY = 408 + (input.mouse.y - 408) * 0.35;
      shotTrajectory(state, active, aimX, Math.max(356, Math.min(460, aimY)), state.charge, boost);
      events.push({ type: "shot", by: active, boost });
      state.charge = 0;
    }
  } else if (consumePress(input, "j")) {
    const carrier = state.players.find((p) => p.hasBall && p.team === "harbor");
    if (carrier && Math.hypot(active.x - carrier.x, active.y - carrier.y) < 24) {
      events.push({ type: "tackle", by: active, on: carrier });
    }
  }
}
