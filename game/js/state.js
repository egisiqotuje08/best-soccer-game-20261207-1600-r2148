// Match state: creation, kickoff resets, clock, goals, full-time.

import { PITCH, TEAMS, FORMATIONS, MATCH, pitchCenterY } from "./config.js";
import { makeRng } from "./rng.js";

export function createMatchState(seed) {
  return {
    seed: seed || 1,
    rng: makeRng(seed || 1),
    phase: "menu",
    clockSec: 0,
    half: 1,
    score: { ember: 0, harbor: 0 },
    goals: [],
    formation: "2-3-1",
    pressing: 2,
    momentum: 0,
    momentumShots: 0,
    passes: 0,
    turnoversWon: 0,
    countersStopped: 0,
    defensiveSwitches: 0,
    counter: 0,
    counterGoals: 0,
    possessionTicks: { ember: 0, harbor: 0 },
    players: [],
    ball: null,
    activeId: null,
    commentary: "Welcome to the Aurora Derby. Shape the move, build the momentum.",
    lastScorer: null,
    goalTimer: 0,
    charge: 0,
    shotFrozen: false,
    time: 0,
  };
}

export function homePosition(teamKey, index, formation) {
  const [fx, fy] = FORMATIONS[formation][index];
  const dir = TEAMS[teamKey].dir;
  const x = dir > 0 ? PITCH.left + fx * (PITCH.right - PITCH.left) : PITCH.right - fx * (PITCH.right - PITCH.left);
  const y = PITCH.top + fy * (PITCH.bottom - PITCH.top);
  return { x, y };
}

export function buildSquads(state) {
  state.players = [];
  for (const teamKey of ["ember", "harbor"]) {
    TEAMS[teamKey].players.forEach((name, i) => {
      const home = homePosition(teamKey, i, state.formation);
      state.players.push({
        id: teamKey + "-" + i, team: teamKey, index: i, name,
        role: i === 0 ? "GK" : i <= 2 ? "DEF" : i <= 5 ? "MID" : "FWD",
        x: home.x, y: home.y, hx: home.x, hy: home.y,
        vx: 0, vy: 0, face: TEAMS[teamKey].dir, stamina: 100,
        hasBall: false, pressing: false, dive: 0,
      });
    });
  }
  state.ball = {
    x: (PITCH.left + PITCH.right) / 2, y: pitchCenterY(),
    vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: null,
    trail: [], spin: 0,
  };
}

export function resetKickoff(state, kickoffTeam) {
  for (const p of state.players) {
    const home = homePosition(p.team, p.index, state.formation);
    p.hx = home.x; p.hy = home.y; p.x = home.x; p.y = home.y;
    p.vx = 0; p.vy = 0; p.hasBall = false; p.dive = 0;
  }
  const taker = state.players.find((p) => p.team === kickoffTeam && p.role === "FWD");
  taker.x = (PITCH.left + PITCH.right) / 2 - TEAMS[kickoffTeam].dir * 18;
  taker.y = pitchCenterY();
  taker.hasBall = true;
  state.ball.x = taker.x + TEAMS[kickoffTeam].dir * 16;
  state.ball.y = taker.y;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.z = 0; state.ball.vz = 0;
  state.ball.owner = taker.id; state.ball.lastTouch = kickoffTeam; state.ball.trail = [];
  state.activeId = kickoffTeam === "ember" ? taker.id : nearestEmberToBall(state).id;
}

// Switching defenders is a counted decision: every Q-press against a Harbor carrier is logged.
export function switchDefender(state) {
  state.activeId = nearestEmberToBall(state).id;
  const owner = ballOwner(state);
  if (owner && owner.team === "harbor") state.defensiveSwitches += 1;
  return state.activeId;
}

export function playerById(state, id) { return state.players.find((p) => p.id === id) || null; }
export function ballOwner(state) { return state.ball.owner ? playerById(state, state.ball.owner) : null; }

export function nearestEmberToBall(state) {
  let best = null, bestD = Infinity;
  for (const p of state.players) {
    if (p.team !== "ember" || p.role === "GK") continue;
    const d = (p.x - state.ball.x) ** 2 + (p.y - state.ball.y) ** 2;
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

export function matchMinute(state) {
  const perHalf = MATCH.fullMinutes / 2;
  return Math.min(MATCH.fullMinutes, Math.floor((state.clockSec / MATCH.halfSeconds) * perHalf) + (state.half - 1) * perHalf);
}

export function clockText(state) {
  const rawMin = (state.clockSec / MATCH.halfSeconds) * (MATCH.fullMinutes / 2) + (state.half - 1) * (MATCH.fullMinutes / 2);
  const totalMin = Math.min(MATCH.fullMinutes, rawMin);
  const m = Math.floor(totalMin);
  const s = Math.floor((totalMin - m) * 60);
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}

export function advanceClock(state, dt) {
  if (state.phase !== "play") return;
  state.clockSec += dt;
  if (state.clockSec >= MATCH.halfSeconds) {
    if (state.half === 1) {
      state.half = 2; state.clockSec = 0; state.phase = "halftime"; state.goalTimer = MATCH.halfPause;
      state.commentary = "Half time at the Aurora Derby. The shaped moves are winning the crowd.";
      resetKickoff(state, "harbor");
    } else {
      state.phase = "fulltime";
      state.commentary = fullTimeLine(state);
    }
  }
}

export function fullTimeLine(state) {
  const e = state.score.ember, h = state.score.harbor;
  if (e > h) return "Full time: Ember take the Aurora Derby " + e + "–" + h + ". Momentum made the difference.";
  if (h > e) return "Full time: Harbor take the Aurora Derby " + h + "–" + e + ". The derby slips away.";
  return "Full time: honours even " + e + "–" + h + " in the Aurora Derby.";
}

export function switchFormation(state, formation) {
  const from = state.formation;
  state.formation = formation;
  for (const p of state.players) {
    if (p.team !== "ember") continue;
    const home = homePosition(p.team, p.index, formation);
    p.hx = home.x; p.hy = home.y;
  }
  state.formationHistory = from + " → " + formation + " (" + matchMinute(state) + "')";
  return state.formationHistory;
}

export function registerGoal(state, teamKey, scorer) {
  state.score[teamKey] += 1;
  if (teamKey === "ember" && (state.counter || 0) >= MATCH.counterAt) {
    state.counterGoals = (state.counterGoals || 0) + 1;
    state.counter = 0;
  }
  const minute = matchMinute(state);
  state.goals.push({ team: teamKey, scorer: scorer ? scorer.name : "—", minute });
  state.lastScorer = scorer ? scorer.name : null;
  state.phase = "goal";
  state.goalTimer = MATCH.goalPause;
  state.ball.owner = null;
}
