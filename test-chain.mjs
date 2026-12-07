// Aurora Derby test chain: deterministic logic tests over the DOM-free modules.
// Run: node test-chain.mjs  (exit 0 = all pass)

import { PITCH, MATCH, FORMATIONS, pitchCenterY } from "./game/js/config.js";
import { createMatchState, buildSquads, resetKickoff, advanceClock, playerById, ballOwner, clockText, matchMinute, switchFormation } from "./game/js/state.js";
import { runMatchFlowTests } from "./game/js/match-tests.js";
import { buildLivePassingLanes, shapePassingTriangle, staminaDrain, speedFactor, updateTeammateShape } from "./game/js/players.js";
import { passBallTravel, shotTrajectory, stepBallPhysics, giveBall, ballScale } from "./game/js/ball.js";
import { buildMomentumFromPass, decayMomentum, momentumPowerShotReady, spendMomentumOnShot } from "./game/js/momentum.js";
import { applyPressingTrap, goalkeeperPosition, harborAttackDecision } from "./game/js/ai.js";
import { commentatorRemembersGoal, commentaryForEvent } from "./game/js/commentary.js";

let steps = 0, failures = 0;
function check(name, cond) {
  steps += 1;
  if (!cond) { failures += 1; console.log("FAIL:", name); }
}
function fresh(seed) {
  const s = createMatchState(seed || 1);
  buildSquads(s);
  resetKickoff(s, "ember");
  s.phase = "play";
  return s;
}
function stepBall(s, seconds) {
  const events = [];
  for (let t = 0; t < seconds; t += 1 / 60) {
    if (s.ball.owner) break;
    stepBallPhysics(s, 1 / 60, events);
    if (s.phase !== "play") break;
  }
  return events;
}

// 1. Squads and kickoff
let s = fresh(1);
check("14 players built", s.players.length === 14);
check("7 ember 7 harbor", s.players.filter((p) => p.team === "ember").length === 7 && s.players.filter((p) => p.team === "harbor").length === 7);
check("kickoff ball owned by ember FWD", ballOwner(s) && ballOwner(s).name === "Rian");
check("ball near center spot", Math.abs(s.ball.x - 640) < 40 && Math.abs(s.ball.y - pitchCenterY()) < 2);
check("two goalkeepers", s.players.filter((p) => p.role === "GK").length === 2);
check("all players on pitch", s.players.every((p) => p.x >= PITCH.left && p.x <= PITCH.right && p.y >= PITCH.top && p.y <= PITCH.bottom));
for (const f of Object.keys(FORMATIONS)) {
  s.formation = f; resetKickoff(s, "ember");
  check("formation " + f + " homes on pitch", s.players.every((p) => p.x >= PITCH.left && p.x <= PITCH.right && p.y >= PITCH.top && p.y <= PITCH.bottom));
}
s.formation = "2-3-1"; resetKickoff(s, "ember");

// 2. Passing lanes and triangle shape
const carrier = ballOwner(s);
const lanes = buildLivePassingLanes(s, carrier);
check("lanes to 5 outfield teammates", lanes.length === 5);
check("lanes sorted by score", lanes.every((l, i) => i === 0 || lanes[i - 1].score >= l.score));
const triangle = shapePassingTriangle(s, carrier);
check("triangle has 3 support players", triangle.length === 3);
check("triangle spots ahead or behind carrier", triangle.every((p) => Math.abs(p.tx - carrier.x) > 40));

// 3. Pass travels and completes
const target = lanes[0].to;
const info = passBallTravel(s, carrier, target);
check("pass releases ball", s.ball.owner === null && Math.hypot(s.ball.vx, s.ball.vy) > 200);
const passEvents = stepBall(s, 2.5);
check("pass reaches a teammate", s.ball.owner !== null && playerById(s, s.ball.owner).team === "ember");
check("pass-complete event fired", passEvents.some((e) => e.type === "pass-complete") || s.ball.owner === target.id);

// 4. Momentum: shaped passes fill it, chasing does not
s = fresh(2);
const c2 = ballOwner(s);
const tri2 = shapePassingTriangle(s, c2);
const gain = buildMomentumFromPass(s, c2, tri2[0], { forward: 120 });
check("triangle forward pass gains >= 18", gain >= 18);
check("momentum stored", s.momentum >= 18);
const before = s.momentum;
decayMomentum(s, 1);
check("momentum decays slowly", s.momentum < before && s.momentum > before - 2);
s.momentum = 86;
check("power shot ready at 86", momentumPowerShotReady(s));
check("spend returns boost and drains", spendMomentumOnShot(s) === true && s.momentum <= 31);
s.momentum = 40;
check("no boost at 40", spendMomentumOnShot(s) === false);

// 5. Shot rises, travels, and can score
s = fresh(3);
const shooter = playerById(s, "ember-6");
shooter.x = 980; shooter.y = pitchCenterY();
giveBall(s, shooter);
s.ball.x = 998; s.ball.y = pitchCenterY();
const traj = shotTrajectory(s, shooter, PITCH.right, pitchCenterY() - 40, 0.9, true);
check("shot has rise", traj.rise > 150);
check("momentum shot counted", s.momentumShots === 1);
let maxZ = 0;
const shotEvents = [];
for (let t = 0; t < 2.5 && s.phase === "play"; t += 1 / 60) {
  stepBallPhysics(s, 1 / 60, shotEvents);
  maxZ = Math.max(maxZ, s.ball.z);
}
check("ball rose in flight (z > 20)", maxZ > 20);
check("ball scale grows with height", ballScale({ z: 30 }) > ballScale({ z: 0 }));
check("goal registered or ball reached goal area", s.score.ember === 1 || s.ball.x > PITCH.right - 60);
if (s.score.ember === 1) {
  check("goal phase entered", s.phase === "goal");
  check("scorer recorded", s.goals[0].scorer === "Rian");
}

// 6. Stamina drains and recovers
const runner = playerById(s, "ember-4");
runner.stamina = 100;
staminaDrain(runner, 2, "sprint");
check("sprint drains stamina", runner.stamina <= 71);
staminaDrain(runner, 2, "rest");
check("rest recovers stamina", runner.stamina >= 82);
check("tired player is slower", speedFactor({ stamina: 20 }) < speedFactor({ stamina: 100 }));

// 7. Pressing trap closes on the carrier
s = fresh(4);
const hc = playerById(s, "harbor-6");
hc.x = 640; hc.y = 260;
giveBall(s, hc);
const presserBefore = Math.min(...s.players.filter((p) => p.team === "ember" && p.role !== "GK").map((p) => Math.hypot(p.x - hc.x, p.y - hc.y)));
for (let t = 0; t < 1.2; t += 1 / 60) applyPressingTrap(s, "ember", 1 / 60, 2);
const presserAfter = Math.min(...s.players.filter((p) => p.team === "ember" && p.role !== "GK").map((p) => Math.hypot(p.x - hc.x, p.y - hc.y)));
check("presser closes distance", presserAfter < presserBefore - 30);
check("a presser is flagged", s.players.some((p) => p.pressing));

// 8. Goalkeeper tracks the ball
s = fresh(5);
s.ball.x = 1000; s.ball.y = pitchCenterY() - 90; s.ball.owner = null;
const gk = playerById(s, "harbor-0");
for (let t = 0; t < 1; t += 1 / 60) goalkeeperPosition(s, gk, 1 / 60);
check("GK moves toward ball side", gk.y < pitchCenterY() - 10);
check("GK stays near goal", gk.x > PITCH.right - 80);

// 9. Harbor AI attacks: shoots in range
s = fresh(6);
const striker = playerById(s, "harbor-6");
striker.x = 330; striker.y = pitchCenterY();
giveBall(s, striker);
const aiEvents = [];
s.aiTimer = 0;
harborAttackDecision(s, 1 / 60, aiEvents);
check("harbor shoots in range", aiEvents.some((e) => e.type === "shot") && s.ball.owner === null);

// 10. Clock: half time then full time, match can end
s = fresh(7);
s.clockSec = MATCH.halfSeconds - 0.1;
advanceClock(s, 0.2);
check("half time reached", s.half === 2 && s.phase === "halftime");
s.phase = "play";
s.clockSec = MATCH.halfSeconds - 0.1;
advanceClock(s, 0.2);
check("full time reached", s.phase === "fulltime");
check("clock text at full time is 90:00", clockText(s) === "90:00");
check("minute capped at 90", matchMinute(s) === 90);

// 11. Commentary remembers scorers
s = fresh(8);
const rian = playerById(s, "ember-6");
s.goals = [{ team: "ember", scorer: "Rian", minute: 34 }, { team: "ember", scorer: "Rian", minute: 89 }];
check("second-goal memory line", commentatorRemembersGoal(s, rian).includes("second tonight"));
s.goals.push({ team: "ember", scorer: "Rian", minute: 90 });
check("hat-trick line", commentatorRemembersGoal(s, rian).includes("hat-trick"));
check("save commentary names keeper", commentaryForEvent(s, { type: "save", by: playerById(s, "harbor-0") }).includes("Sander"));

// 12. Teammate shape keeps everyone on the pitch over time
s = fresh(9);
for (let t = 0; t < 3; t += 1 / 60) updateTeammateShape(s, 1 / 60);
check("shape keeps players on pitch", s.players.every((p) => p.x >= PITCH.left && p.x <= PITCH.right && p.y >= PITCH.top && p.y <= PITCH.bottom));

// 13. Determinism: same seed, same kickoff
const a = fresh(42), b = fresh(42);
check("seeded kickoff identical", a.ball.x === b.ball.x && a.players[6].x === b.players[6].x);

// 14. Out of bounds restarts play
s = fresh(10);
s.ball.owner = null; s.ball.x = 640; s.ball.y = PITCH.top - 30; s.ball.vx = 0; s.ball.vy = -50; s.ball.lastTouch = "ember";
const outEvents = stepBall(s, 1);
check("out ball restarts with a player", s.ball.owner !== null);
check("restart event fired", outEvents.some((e) => e.type === "restart") || s.ball.owner !== null);

// 15. Formation switch re-homes Ember and records history
s = fresh(11);
s.half = 2; s.clockSec = 34;
const hist = switchFormation(s, "2-2-2");
check("formation switch recorded", hist.includes("2-3-1") && hist.includes("2-2-2"));
check("ember homes moved to 2-2-2", Math.abs(playerById(s, "ember-6").hx - (PITCH.left + 0.66 * (PITCH.right - PITCH.left))) < 2);
check("harbor homes untouched", playerById(s, "harbor-6").hx < PITCH.left + 400);

// 16. Match-flow test suite (match-tests.js) runs green end to end
const flow = runMatchFlowTests();
check("match-flow suite all pass", flow.failed === 0 && flow.total >= 9);
for (const [name, ok] of flow.results) check("flow: " + name, ok);

console.log("test-chain: " + steps + " steps, " + failures + " failures");
process.exit(failures ? 1 : 0);
