// Momentum and Counter: two resources with two payoffs — shaped passes fill Momentum,
// turnovers fill Counter, and a full Counter turns the next shaped pass into a counterattack.

import { TEAMS, MATCH } from "./config.js";
import { shapePassingTriangle } from "./players.js";

export function buildMomentumFromPass(state, from, to, passInfo) {
  if (!from || !to || from.team !== "ember") return 0;
  let gain = 6;
  if (passInfo && passInfo.forward > 40) gain += 5;
  const triangle = shapePassingTriangle(state, from);
  if (triangle.some((p) => p.id === to.id)) gain += 7;
  if (counterattackReady(state)) {
    gain *= 2;
    state.counter = 0;
  }
  state.momentum = Math.min(100, state.momentum + gain);
  state.passes += 1;
  return gain;
}

const COUNTER_GAINS = { tackle: 25, "lane-cut": 25, save: 20 };

export function buildCounterFromTurnover(state, kind) {
  const gain = COUNTER_GAINS[kind] || 0;
  state.counter = Math.min(100, (state.counter || 0) + gain);
  return state.counter;
}

export function counterattackReady(state) { return (state.counter || 0) >= MATCH.counterAt; }

export function counterLabel(state) {
  if (counterattackReady(state)) return "COUNTERATTACK!";
  return "COUNTER " + Math.round(state.counter || 0) + "%";
}

export function decayMomentum(state, dt) {
  state.momentum = Math.max(0, state.momentum - 1.1 * dt);
  return state.momentum;
}

export function momentumPowerShotReady(state) { return state.momentum >= MATCH.momentumShotAt; }

export function spendMomentumOnShot(state) {
  const ready = momentumPowerShotReady(state);
  if (ready) state.momentum = Math.max(0, state.momentum - 55);
  return ready;
}

export function momentumLabel(state) {
  if (state.momentum >= MATCH.momentumShotAt) return "POWER SHOT READY";
  if (state.momentum >= 40) return "MOMENTUM BUILDING";
  return "SHAPE THE MOVE";
}
