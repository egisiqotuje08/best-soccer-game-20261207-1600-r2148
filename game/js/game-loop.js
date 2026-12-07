// Game loop: the match clock, phases, event orchestration, and sound. One job: run the match.

import { createMatchState, buildSquads, resetKickoff, advanceClock, ballOwner, switchFormation } from "./state.js";
import { updateTeammateShape, dribbleBallWithCarrier } from "./players.js";
import { stepBallPhysics, giveBall } from "./ball.js";
import { updateStaminaAndPressZones, harborAttackDecision } from "./ai.js";
import { buildMomentumFromPass, decayMomentum, buildCounterFromTurnover } from "./momentum.js";
import { commentaryForEvent, kickoffLine } from "./commentary.js";
import { updateActivePlayer, consumePress } from "./input.js";
import { renderFrameBackToFront } from "./render.js";

export function createMatch(seed) {
  const state = createMatchState(seed);
  buildSquads(state);
  resetKickoff(state, "ember");
  return state;
}

export function startGameLoop(state, input, ctx) {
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

  function startMatch() {
    state.score = { ember: 0, harbor: 0 };
    state.goals = []; state.clockSec = 0; state.half = 1;
    state.formationHistory = null;
    state.switchLane = null;
    state.momentum = 0; state.momentumShots = 0; state.passes = 0;
    state.turnoversWon = 0; state.countersStopped = 0; state.defensiveSwitches = 0;
    state.counter = 0; state.counterGoals = 0;
    state.showStamina = true; state.tackleSlide = null; state.cutLane = null; state.runArrow = null;
    state.aimIndicator = null;
    state.possessionTicks = { ember: 0, harbor: 0 };
    for (const p of state.players) p.stamina = 100;
    resetKickoff(state, "ember");
    state.phase = "play";
    state.commentary = kickoffLine(state);
    beep(880, 0.18, "sine");
  }

  function handleMatchEvents(events) {
    for (const ev of events) {
      if (ev.type === "pass-complete") {
        const gain = buildMomentumFromPass(state, ev.from, ev.to, { forward: (ev.to.x - ev.from.x) * 1 });
        if (gain >= 18) state.trapSplit = { x: ev.to.x, y: ev.to.y - 46, until: state.time + 1.4 };
        state.commentary = commentaryForEvent(state, ev);
      } else if (ev.type === "goal") {
        state.commentary = commentaryForEvent(state, ev);
        beep(660, 0.3, "triangle"); beep(880, 0.4, "triangle");
      } else if (ev.type === "tackle") {
        const won = state.rng() < 0.62;
        if (won && ev.on) { giveBall(state, ev.by); state.turnoversWon += 1; buildCounterFromTurnover(state, "tackle"); state.commentary = commentaryForEvent(state, ev); }
        else if (ev.on) { state.momentum = Math.max(0, state.momentum - 8); }
      } else if (ev.type === "save" || ev.type === "restart" || ev.type === "lane-cut") {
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
        if (consumePress(input, "f")) {
          const order = ["2-3-1", "3-2-1", "2-2-2"];
          const next = order[(order.indexOf(state.formation) + 1) % order.length];
          switchFormation(state, next);
          state.commentary = "Ember switch to " + next + " — the shape changes, the lanes reopen!";
        }
        if (consumePress(input, "p")) state.pressing = (state.pressing + 1) % 3;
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
      handleMatchEvents(events);
    }
    renderFrameBackToFront(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
