// Aurora Derby entry point: game loop, phases, deterministic screenshot scenes.

import { VIEW, PITCH, MATCH, pitchCenterY } from "./config.js";
import { createMatchState, buildSquads, resetKickoff, advanceClock, playerById, ballOwner } from "./state.js";
import { updateTeammateShape, dribbleBallWithCarrier } from "./players.js";
import { stepBallPhysics, giveBall } from "./ball.js";
import { updateStaminaAndPressZones, harborAttackDecision } from "./ai.js";
import { buildMomentumFromPass, decayMomentum } from "./momentum.js";
import { commentaryForEvent, kickoffLine } from "./commentary.js";
import { createInput, updateActivePlayer, consumePress } from "./input.js";
import { renderFrame } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 1);
const shot = params.get("shot");

const state = createMatchState(seed);
buildSquads(state);
resetKickoff(state, "ember");
const input = createInput(canvas);
let audio = null;

function beep(freq, dur, type) {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type || "square"; o.frequency.value = freq;
    g.gain.setValueAtTime(0.06, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g); g.connect(audio.destination);
    o.start(); o.stop(audio.currentTime + dur);
  } catch (e) { /* sound is decoration; silence is fine */ }
}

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
  state.phase = "play"; state.shotFrozen = true; state.time = 12.4;
  state.score = { ember: 2, harbor: 1 }; setClock(2, 78, 24);
  state.momentum = 86; state.crowdExcited = true;
  state.goals = [
    { team: "ember", scorer: "Bima", minute: 34 },
    { team: "harbor", scorer: "Milo", minute: 51 },
    { team: "ember", scorer: "Rian", minute: 66 },
  ];
  place("ember-6", 962, 430, 74); place("ember-4", 852, 478, 82);
  place("ember-5", 876, 322, 88); place("ember-3", 748, 402, 91);
  place("ember-1", 300, 300, 95); place("ember-2", 310, 520, 93);
  place("ember-0", 116, 408, 100);
  place("harbor-2", 1036, 472, 68); place("harbor-4", 988, 332, 71);
  place("harbor-1", 1060, 250, 79); place("harbor-5", 800, 250, 84);
  place("harbor-3", 690, 560, 86); place("harbor-6", 520, 408, 77);
  const gk = place("harbor-0", 1166, 434, 100); gk.dive = 0.5;
  for (const p of state.players) p.hasBall = false;
  state.ball.owner = null; state.ball.shotBy = "ember-6"; state.ball.momentumShot = true;
  state.ball.x = 1052; state.ball.y = 400; state.ball.z = 34; state.ball.vz = 90;
  state.ball.vx = 620; state.ball.vy = -40;
  state.ball.trail = [
    { x: 972, y: 426, z: 2 }, { x: 988, y: 419, z: 9 }, { x: 1004, y: 412, z: 16 },
    { x: 1020, y: 406, z: 23 }, { x: 1036, y: 402, z: 29 },
  ];
  state.activeId = "ember-6";
  state.commentary = "Rian's third shaped move — the meter is full, and the shot is rising!";
}

export function setupDepthScene() {
  state.phase = "play"; state.shotFrozen = true; state.time = 7.2;
  state.score = { ember: 1, harbor: 1 }; setClock(2, 54, 10);
  state.momentum = 58; state.showDepth = true;
  place("ember-4", 640, 408, 84); place("ember-6", 768, 318, 71);
  place("ember-5", 762, 500, 66); place("ember-3", 556, 408, 90);
  place("ember-1", 330, 290, 94); place("ember-2", 340, 530, 92);
  place("ember-0", 116, 408, 100);
  const presser = place("harbor-4", 692, 376, 58); presser.pressing = true;
  place("harbor-2", 830, 430, 73); place("harbor-1", 920, 300, 81);
  place("harbor-5", 560, 250, 85); place("harbor-3", 480, 560, 87);
  place("harbor-6", 380, 408, 79); place("harbor-0", 1170, 408, 100);
  const carrier = playerById(state, "ember-4");
  giveBall(state, carrier);
  state.ball.x = 658; state.ball.y = 414;
  state.activeId = "ember-4";
  state.commentary = "Shape the triangle: Bima has two open lanes, and the press is coming.";
}

export function setupGoalScene() {
  state.phase = "goal"; state.shotFrozen = true; state.time = 20.8;
  state.score = { ember: 3, harbor: 1 }; setClock(2, 89, 40);
  state.momentum = 24; state.crowdExcited = true;
  state.goals = [
    { team: "ember", scorer: "Rian", minute: 34 },
    { team: "ember", scorer: "Bima", minute: 57 },
    { team: "harbor", scorer: "Milo", minute: 71 },
    { team: "ember", scorer: "Rian", minute: 89 },
  ];
  state.lastScorer = "Rian";
  place("ember-6", 1088, 452, 62); place("ember-4", 1000, 500, 70);
  place("ember-5", 1010, 330, 74); place("ember-3", 820, 408, 85);
  place("ember-1", 330, 300, 93); place("ember-2", 340, 520, 91);
  place("ember-0", 116, 408, 100);
  place("harbor-0", 1152, 462, 100); place("harbor-2", 1040, 520, 66);
  place("harbor-4", 960, 300, 69); place("harbor-1", 900, 540, 78);
  place("harbor-5", 720, 280, 82); place("harbor-3", 600, 540, 84);
  place("harbor-6", 480, 408, 75);
  for (const p of state.players) p.hasBall = false;
  state.ball.owner = null; state.ball.momentumShot = true;
  state.ball.x = 1198; state.ball.y = 408; state.ball.z = 8; state.ball.vx = 40; state.ball.vy = 0;
  state.ball.trail = [{ x: 1110, y: 420, z: 16 }, { x: 1150, y: 412, z: 12 }, { x: 1180, y: 409, z: 9 }];
  state.commentary = "Rian again — his second tonight, and the momentum told!";
}

export function setupFullTimeScene() {
  state.phase = "fulltime"; state.shotFrozen = true; state.time = 31.5;
  state.score = { ember: 3, harbor: 1 }; setClock(2, 90, 0);
  state.possessionTicks = { ember: 620, harbor: 380 };
  state.passes = 47; state.momentumShots = 4;
  state.formation = "2-3-1"; state.pressing = 2;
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

function startMatch() {
  state.score = { ember: 0, harbor: 0 };
  state.goals = []; state.clockSec = 0; state.half = 1;
  state.momentum = 0; state.momentumShots = 0; state.passes = 0;
  state.possessionTicks = { ember: 0, harbor: 0 };
  for (const p of state.players) p.stamina = 100;
  resetKickoff(state, "ember");
  state.phase = "play";
  state.commentary = kickoffLine(state);
  beep(880, 0.18, "sine");
}

function handleEvents(events) {
  for (const ev of events) {
    if (ev.type === "pass-complete") {
      buildMomentumFromPass(state, ev.from, ev.to, { forward: (ev.to.x - ev.from.x) * 1 });
      state.commentary = commentaryForEvent(state, ev);
    } else if (ev.type === "goal") {
      state.commentary = commentaryForEvent(state, ev);
      beep(660, 0.3, "triangle"); beep(880, 0.4, "triangle");
    } else if (ev.type === "tackle") {
      const won = state.rng() < 0.62;
      if (won && ev.on) { giveBall(state, ev.by); state.commentary = commentaryForEvent(state, ev); }
      else if (ev.on) { state.momentum = Math.max(0, state.momentum - 8); }
    } else if (ev.type === "save" || ev.type === "restart") {
      state.commentary = commentaryForEvent(state, ev);
    } else if (ev.type === "shot") {
      beep(220, 0.12, "square");
    }
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!state.shotFrozen) {
    state.time += dt;
    const events = [];
    if (state.phase === "menu") {
      if (consumePress(input, "f")) {
        const order = ["2-3-1", "3-2-1", "2-2-2"];
        state.formation = order[(order.indexOf(state.formation) + 1) % order.length];
        resetKickoff(state, "ember"); state.phase = "menu";
      }
      if (consumePress(input, "p")) state.pressing = (state.pressing + 1) % 3;
      if (consumePress(input, "enter") || consumePress(input, "mouse")) startMatch();
    } else if (state.phase === "play") {
      updateActivePlayer(state, input, dt, events);
      updateTeammateShape(state, dt);
      const tackle = updateStaminaAndPressZones(state, dt);
      if (tackle) events.push(tackle);
      harborAttackDecision(state, dt, events);
      if (ballOwner(state)) {
        dribbleBallWithCarrier(state, dt);
        state.possessionTicks[ballOwner(state).team] += 1;
      } else {
        stepBallPhysics(state, dt, events);
      }
      decayMomentum(state, dt);
      advanceClock(state, dt);
    } else if (state.phase === "goal" || state.phase === "halftime") {
      state.goalTimer -= dt;
      if (state.goalTimer <= 0) {
        if (state.phase === "goal") resetKickoff(state, state.lastScorer && state.goals[state.goals.length - 1].team === "ember" ? "harbor" : "ember");
        state.phase = "play";
        beep(880, 0.15, "sine");
      }
    } else if (state.phase === "fulltime") {
      if (consumePress(input, "r") || consumePress(input, "mouse") || consumePress(input, "enter")) startMatch();
    }
    handleEvents(events);
  }
  renderFrame(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
