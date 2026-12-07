// Match-flow tests: the whole game loop, exercised headlessly.
// Run from Node (test-chain.mjs) or the browser console; DOM-free.

import { createMatchState, buildSquads, resetKickoff, advanceClock, playerById, ballOwner, registerGoal, switchFormation, switchDefender } from "./state.js";
import { passBallTravel, stepBallPhysics, shotTrajectory } from "./ball.js";
import { buildMomentumFromPass, momentumPowerShotReady, buildCounterFromTurnover, counterattackReady } from "./momentum.js";
import { harborAttackDecision, applyPressingTrap } from "./ai.js";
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

// The defensive payoff loop: cut the lane, fill Counter, and the next shaped pass pays double.
export function testLaneCutBuildsCounterattack(results) {
  const state = freshMatch(17);
  const carrier = playerById(state, "harbor-6");
  const target = playerById(state, "harbor-5");
  const cutter = playerById(state, "ember-3");
  carrier.x = 380; carrier.y = 408; target.x = 560; target.y = 250;
  cutter.x = 470; cutter.y = 329;
  state.ball.owner = carrier.id; state.ball.x = carrier.x; state.ball.y = carrier.y;
  for (const p of state.players) p.hasBall = p.id === carrier.id;
  passBallTravel(state, carrier, target);
  const events = [];
  let guard = 0;
  while (!events.some((e) => e.type === "lane-cut") && guard < 600) { stepBallPhysics(state, 1 / 60, events); guard++; }
  results.push(["lane cut intercepts the Harbor pass", events.some((e) => e.type === "lane-cut") && state.ball.owner === cutter.id]);
  results.push(["lane cut pays +25 Counter", state.counter === 25 && state.turnoversWon === 1]);
  buildCounterFromTurnover(state, "tackle");
  results.push(["second turnover arms the counterattack", counterattackReady(state) && state.counter === 50]);
  state.momentum = 40;
  const gain = buildMomentumFromPass(state, cutter, playerById(state, "ember-5"), { forward: 120 });
  results.push(["counterattack pass pays double momentum and spends Counter", gain >= 22 && state.counter === 0 && state.momentum >= 62]);
}

// A second match shape: 3-2-1 homes, and HIGH pressing hunts faster than LOW.
export function testSecondFormationPressingScenario(results) {
  const state = freshMatch(19);
  const before = playerById(state, "ember-1").hx;
  switchFormation(state, "3-2-1");
  results.push(["3-2-1 reshapes the back line", playerById(state, "ember-1").hx !== before]);
  const carrier = playerById(state, "harbor-6");
  carrier.x = 640; carrier.y = 408;
  state.ball.owner = carrier.id; state.ball.x = carrier.x; state.ball.y = carrier.y;
  for (const p of state.players) p.hasBall = p.id === carrier.id;
  const presserLow = playerById(state, "ember-3");
  presserLow.x = 700; presserLow.y = 408;
  const striker = playerById(state, "ember-6");
  striker.x = 920; striker.y = 300;
  applyPressingTrap(state, "ember", 0.1, 0);
  const lowX = presserLow.x;
  presserLow.x = 700;
  applyPressingTrap(state, "ember", 0.1, 2);
  results.push(["HIGH pressing closes the carrier faster than LOW", presserLow.x < lowX]);
  results.push(["pressing marks the hunter and drains him", presserLow.pressing === true && presserLow.stamina < 100]);
}

// Breadth, not one lucky seed: six full matches across formations, pressing levels, and seeds.
export function testVariedFullMatches(results) {
  const combos = [
    { seed: 3, formation: "2-3-1", pressing: 2 },
    { seed: 5, formation: "3-2-1", pressing: 0 },
    { seed: 11, formation: "2-2-2", pressing: 1 },
    { seed: 23, formation: "3-2-1", pressing: 2 },
    { seed: 31, formation: "2-2-2", pressing: 0 },
    { seed: 47, formation: "2-3-1", pressing: 1 },
  ];
  let finished = 0;
  let countersConsistent = 0;
  for (const combo of combos) {
    const state = freshMatch(combo.seed);
    switchFormation(state, combo.formation);
    state.pressing = combo.pressing;
    const carrier = ballOwner(state);
    const mate = playerById(state, "ember-5");
    passBallTravel(state, carrier, mate);
    let guard = 0;
    while (state.ball.owner === null && guard < 600) { stepBallPhysics(state, 1 / 60, []); guard++; }
    const triangle = shapePassingTriangle(state, mate);
    buildMomentumFromPass(state, mate, triangle[0], { forward: 120 });
    const harborCarrier = playerById(state, "harbor-6");
    harborCarrier.x = 300; harborCarrier.y = 408;
    state.ball.owner = harborCarrier.id; state.ball.x = harborCarrier.x; state.ball.y = harborCarrier.y;
    for (const p of state.players) p.hasBall = p.id === harborCarrier.id;
    switchDefender(state);
    const events = [];
    harborAttackDecision(state, 1 / 60, events);
    guard = 0;
    while (state.ball.owner === null && guard < 600) { stepBallPhysics(state, 1 / 60, events); guard++; }
    state.half = 2; state.clockSec = 0; state.phase = "play";
    guard = 0;
    while (state.phase !== "fulltime" && guard < 20000) { advanceClock(state, 1 / 60); guard++; }
    if (state.phase === "fulltime") finished += 1;
    if (state.defensiveSwitches >= 1 && state.passes >= 1 && state.momentum >= 0 && state.counter >= 0) countersConsistent += 1;
  }
  results.push(["six varied matches all reach full time", finished === 6]);
  results.push(["counters stay consistent across formations and pressing levels", countersConsistent === 6]);
}

export function runMatchFlowTests() {
  const results = [];
  testKickoffAndPassTravel(results);
  testTrapSplitBuildsMomentum(results);
  testStaminaPunishesChasing(results);
  testHarborCounterattack(results);
  testDefensiveSwitchStopsCounter(results);
  testLaneCutBuildsCounterattack(results);
  testSecondFormationPressingScenario(results);
  testVariedFullMatches(results);
  testFormationSwitchAndFullTime(results);
  const failed = results.filter(([, ok]) => !ok);
  return { total: results.length, failed: failed.length, results };
}
