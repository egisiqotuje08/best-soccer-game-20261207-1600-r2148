// Match-flow tests: the whole game loop, exercised headlessly.
// Run from Node (test-chain.mjs) or the browser console; DOM-free.

import { createMatchState, buildSquads, resetKickoff, advanceClock, playerById, ballOwner, registerGoal, switchFormation, switchDefender } from "./state.js";
import { passBallTravel, stepBallPhysics, shotTrajectory } from "./ball.js";
import { buildMomentumFromPass, momentumPowerShotReady } from "./momentum.js";
import { harborAttackDecision } from "./ai.js";
import { shapePassingTriangle, staminaDrain } from "./players.js";

function freshMatch(seed) {
  const state = createMatchState(seed);
  buildSquads(state);
  resetKickoff(state, "ember");
  state.phase = "play";
  return state;
}

export function testKickoffAndPassTravel(results) {
  const state = freshMatch(7);
  const owner = ballOwner(state);
  results.push(["kickoff gives Ember the ball", !!owner && owner.team === "ember"]);
  const mate = playerById(state, "ember-5");
  passBallTravel(state, owner, mate);
  let guard = 0;
  while (state.ball.owner === null && guard < 600) { stepBallPhysics(state, 1 / 60, []); guard++; }
  results.push(["pass travels and arrives", state.ball.owner === mate.id && guard > 5]);
}

export function testTrapSplitBuildsMomentum(results) {
  const state = freshMatch(8);
  const carrier = ballOwner(state);
  const triangle = shapePassingTriangle(state, carrier);
  state.momentum = 58;
  const gain = buildMomentumFromPass(state, carrier, triangle[0], { forward: 120 });
  results.push(["shaped triangle pass pays +18 momentum", gain === 18 && state.momentum === 76]);
  results.push(["momentum power shot armed at 70+", momentumPowerShotReady(state)]);
}

export function testStaminaPunishesChasing(results) {
  const state = freshMatch(11);
  const runner = playerById(state, "ember-6");
  runner.stamina = 100;
  staminaDrain(runner, 2, "sprint");
  results.push(["2s sprint drains 100 to 70", runner.stamina === 70]);
  staminaDrain(runner, 2, "rest");
  results.push(["resting recovers stamina", runner.stamina === 82]);
}

export function testHarborCounterattack(results) {
  const state = freshMatch(9);
  const carrier = playerById(state, "harbor-6");
  carrier.x = 300; carrier.y = 408;
  state.ball.owner = carrier.id; state.ball.x = carrier.x; state.ball.y = carrier.y;
  for (const p of state.players) p.hasBall = p.id === carrier.id;
  const events = [];
  harborAttackDecision(state, 1 / 60, events);
  results.push(["Harbor counterattack shoots in range", events.some((e) => e.type === "shot") && state.ball.owner === null]);
  let guard = 0;
  while (state.score.harbor === 0 && guard < 600) { stepBallPhysics(state, 1 / 60, []); guard++; }
  results.push(["Harbor counterattack can score", state.score.harbor === 1]);
}

export function testFormationSwitchAndFullTime(results) {
  const state = freshMatch(10);
  state.half = 2; state.clockSec = 17;
  const history = switchFormation(state, "2-2-2");
  results.push(["formation switch recorded with minute", history.includes("2-2-2")]);
  registerGoal(state, "ember", playerById(state, "ember-6"));
  registerGoal(state, "harbor", playerById(state, "harbor-6"));
  state.phase = "play";
  let guard = 0;
  while (state.phase !== "fulltime" && guard < 20000) { advanceClock(state, 1 / 60); guard++; }
  results.push(["match ends at full time", state.phase === "fulltime"]);
  results.push(["both teams scored in the simulated match", state.score.ember >= 1 && state.score.harbor >= 1]);
}

// Defending is a decision with a receipt: switch to the nearest man, then the keeper stops the counter.
export function testDefensiveSwitchStopsCounter(results) {
  const state = freshMatch(13);
  const carrier = playerById(state, "harbor-6");
  carrier.x = 240; carrier.y = 408;
  state.ball.owner = carrier.id; state.ball.x = carrier.x; state.ball.y = carrier.y;
  for (const p of state.players) p.hasBall = p.id === carrier.id;
  const before = state.activeId;
  switchDefender(state);
  results.push(["defensive switch counted vs Harbor carrier", state.defensiveSwitches === 1 && state.activeId !== before]);
  shotTrajectory(state, carrier, 92, 408, 0.9, false);
  const events = [];
  let guard = 0;
  while (state.countersStopped === 0 && state.score.harbor === 0 && guard < 600) { stepBallPhysics(state, 1 / 60, events); guard++; }
  results.push(["Ember keeper stops the counterattack", state.countersStopped === 1 && events.some((e) => e.type === "save")]);
}

export function runMatchFlowTests() {
  const results = [];
  testKickoffAndPassTravel(results);
  testTrapSplitBuildsMomentum(results);
  testStaminaPunishesChasing(results);
  testHarborCounterattack(results);
  testDefensiveSwitchStopsCounter(results);
  testFormationSwitchAndFullTime(results);
  const failed = results.filter(([, ok]) => !ok);
  return { total: results.length, failed: failed.length, results };
}
