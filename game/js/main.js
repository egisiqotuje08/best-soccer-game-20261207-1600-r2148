// Aurora Derby entry point: canvas, match creation, deterministic screenshot scenes.
// The match itself runs in game-loop.js; this file only initializes and stages scenes.

import { MATCH } from "./config.js";
import { playerById, resetKickoff } from "./state.js";
import { createInput } from "./input.js";
import { createMatch, startGameLoop } from "./game-loop.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 1);
const shot = params.get("shot");

const state = createMatch(seed);
const input = createInput(canvas);

function place(id, x, y, stamina) {
  const p = playerById(state, id);
  p.x = x; p.y = y; p.hx = x; p.hy = y;
  if (stamina !== undefined) p.stamina = stamina;
  return p;
}

function setClock(half, minute, second) {
  state.half = half;
  const total = minute + second / 60 + 0.001;
  state.clockSec = ((total - (half - 1) * 45) / 45) * MATCH.halfSeconds;
}

export function setupCoverScene() {
  state.phase = "play"; state.shotFrozen = true; state.time = 12.4; state.showStamina = false; state.hideCommentary = true;
  state.score = { ember: 2, harbor: 1 }; setClock(2, 78, 24);
  state.momentum = 86; state.crowdExcited = true; state.counter = 0;
  state.goals = [
    { team: "ember", scorer: "Bima", minute: 34 },
    { team: "harbor", scorer: "Milo", minute: 51 },
    { team: "ember", scorer: "Rian", minute: 66 },
  ];
  place("ember-6", 962, 430, 74); place("ember-4", 852, 478, 82);
  place("ember-5", 876, 322, 88); place("ember-3", 748, 402, 91);
  place("ember-1", 300, 300, 95); place("ember-2", 310, 520, 93);
  place("ember-0", 116, 408, 100);
  place("harbor-2", 1018, 464, 41);
  place("harbor-4", 962, 296, 71);
  place("harbor-1", 1082, 236, 79); place("harbor-5", 800, 250, 84);
  place("harbor-3", 690, 560, 86); place("harbor-6", 520, 408, 77);
  const gk = place("harbor-0", 1166, 434, 100); gk.dive = 0.5;
  for (const p of state.players) p.hasBall = false;
  state.ball.owner = null; state.ball.shotBy = "ember-6"; state.ball.momentumShot = true;
  state.ball.x = 1056; state.ball.y = 397; state.ball.z = 58; state.ball.vz = 90;
  state.ball.vx = 620; state.ball.vy = -40;
  state.ball.trail = [
    { x: 972, y: 428, z: 6 }, { x: 992, y: 420, z: 18 }, { x: 1012, y: 412, z: 30 },
    { x: 1030, y: 405, z: 42 }, { x: 1044, y: 400, z: 52 },
  ];
  state.activeId = "ember-6";
  state.commentary = "Rian's third shaped move — the meter is full, and the shot is rising!";
}

export function setupDepthScene() {
  state.phase = "play"; state.shotFrozen = true; state.time = 7.2;
  state.score = { ember: 1, harbor: 1 }; setClock(2, 54, 10);
  state.momentum = 76; state.showDepth = true; state.counter = 65; state.pressingLabel = false; state.showStamina = false; state.hidePressingZone = true; state.hideTrapPills = true; state.ballScale = 1.45;
  place("ember-4", 640, 408, 84); place("ember-5", 768, 318, 71);
  place("ember-6", 872, 436, 66); place("ember-3", 556, 408, 90);
  place("ember-1", 330, 290, 94); place("ember-2", 340, 530, 92);
  place("ember-0", 116, 408, 100);
  const presser = place("harbor-4", 676, 398, 41); presser.pressing = true;
  place("harbor-2", 828, 452, 63); place("harbor-1", 920, 300, 81);
  place("harbor-5", 560, 250, 85); place("harbor-3", 480, 560, 87);
  place("harbor-6", 380, 408, 79); place("harbor-0", 1170, 408, 100);
  for (const p of state.players) p.hasBall = false;
  state.ball.owner = null;
  state.ball.passFrom = "ember-4"; state.ball.intended = "ember-5";
  state.ball.x = 708; state.ball.y = 360; state.ball.z = 0;
  state.ball.vx = 420; state.ball.vy = -290;
  state.ball.trail = [
    { x: 656, y: 398, z: 0 }, { x: 672, y: 386, z: 0 }, { x: 688, y: 374, z: 0 }, { x: 700, y: 366, z: 0 },
  ];
  state.trapSplit = { x: 768, y: 266, until: 999, presserX: 452, presserY: 252 };
  state.runArrow = { from: { x: 890, y: 430 }, to: { x: 1016, y: 416 } };
  state.cutLane = { from: { x: 380, y: 408 }, to: { x: 556, y: 408 }, x: 468, y: 408, labelX: 468, labelY: 478 };
  state.stepBadges = [
    { n: 1, x: 468, y: 368 },
    { n: 2, x: 640, y: 352 },
    { n: 3, x: 1004, y: 380 },
  ];
  state.activeId = "ember-5";
  state.commentary = "Bima splits the trap — Fajar is free, the meter jumps to 76%, Rian is running!";
}

export function setupGoalScene() {
  state.phase = "goal"; state.shotFrozen = true; state.time = 20.8; state.showStamina = false;
  state.score = { ember: 3, harbor: 1 }; setClock(2, 89, 40);
  state.momentum = 24; state.crowdExcited = true; state.counter = 0; state.counterGoals = 1;
  state.goals = [
    { team: "ember", scorer: "Rian", minute: 34 },
    { team: "ember", scorer: "Bima", minute: 57 },
    { team: "harbor", scorer: "Milo", minute: 71 },
    { team: "ember", scorer: "Rian", minute: 89 },
  ];
  state.lastScorer = "Rian";
  state.formation = "2-2-2";
  state.formationHistory = "2-3-1 → 2-2-2 (62')";
  state.commentary = "The 62' switch pays off — Fajar wide, Rian finishes his second!";
  place("ember-6", 1088, 452, 62); place("ember-4", 1005, 600, 70);
  state.switchLane = { from: { x: 1005, y: 600 }, to: { x: 1088, y: 452 }, label: "2-2-2: FAJAR WIDE → RIAN" };
  place("ember-5", 1010, 330, 74); place("ember-3", 820, 408, 85);
  place("ember-1", 330, 300, 93); place("ember-2", 340, 520, 91);
  place("ember-0", 116, 408, 100);
  const beatenGk = place("harbor-0", 1146, 466, 100); beatenGk.dive = 0.9;
  place("harbor-2", 1040, 520, 66);
  place("harbor-4", 960, 300, 69); place("harbor-1", 900, 540, 78);
  place("harbor-5", 720, 280, 82); place("harbor-3", 600, 540, 84);
  place("harbor-6", 480, 408, 75);
  for (const p of state.players) p.hasBall = false;
  state.ball.owner = null; state.ball.momentumShot = true;
  state.ball.x = 1206; state.ball.y = 408; state.ball.z = 14; state.ball.vx = 40; state.ball.vy = 0;
  state.ball.trail = [
    { x: 1082, y: 430, z: 22 }, { x: 1122, y: 421, z: 19 },
    { x: 1162, y: 413, z: 16 }, { x: 1190, y: 409, z: 14 },
  ];
  state.commentary = "The 62' switch pays off — Fajar wide, Rian finishes his second!";
}

export function setupFullTimeScene() {
  state.phase = "fulltime"; state.shotFrozen = true; state.time = 31.5;
  state.score = { ember: 3, harbor: 1 }; setClock(2, 90, 0);
  state.possessionTicks = { ember: 620, harbor: 380 };
  state.passes = 47; state.momentumShots = 4;
  state.turnoversWon = 9; state.countersStopped = 5; state.defensiveSwitches = 14; state.counterGoals = 1; state.counter = 0;
  state.formation = "2-2-2"; state.pressing = 2;
  state.formationHistory = "2-3-1 → 2-2-2 (62')";
  state.goals = [
    { team: "ember", scorer: "Rian", minute: 34 },
    { team: "ember", scorer: "Bima", minute: 57 },
    { team: "harbor", scorer: "Milo", minute: 71 },
    { team: "ember", scorer: "Rian", minute: 89 },
  ];
  resetKickoff(state, "ember");
  state.phase = "fulltime";
  state.commentary = "Full time: Ember take the Aurora Derby 3–1. Momentum made the difference.";
}

if (shot === "cover") setupCoverScene();
else if (shot === "depth") setupDepthScene();
else if (shot === "goal") setupGoalScene();
else if (shot === "fulltime") setupFullTimeScene();

startGameLoop(state, input, ctx);
