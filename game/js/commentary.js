// Commentary with memory: it remembers who scored, and says so next time.

import { TEAMS } from "./config.js";

export function commentatorRemembersGoal(state, scorer) {
  if (!scorer) return "The ball crosses the line — the crowd erupts!";
  const count = state.goals.filter((g) => g.scorer === scorer.name).length;
  if (count >= 3) return scorer.name + " completes a hat-trick in the Aurora Derby!";
  if (count === 2) return scorer.name + " again — his second tonight, and the momentum told!";
  return scorer.name + " finishes the shaped move! The derby crowd is on its feet!";
}

export function commentaryForEvent(state, event) {
  if (!event) return state.commentary;
  if (event.type === "goal") {
    return event.team === "ember"
      ? commentatorRemembersGoal(state, event.scorer)
      : "Harbor strike back through " + (event.scorer ? event.scorer.name : "the visitors") + ". Ember must shape the reply.";
  }
  if (event.type === "save") return "What a save from " + event.by.name + "! The shot was rising all the way.";
  if (event.type === "pass-complete" && event.from && event.from.team === "ember") {
    if (state.momentum >= 70) return "The triangle clicks again — momentum full, the power shot is on!";
    return "Ember shape the move: " + event.from.name + " into " + event.to.name + ". The meter climbs.";
  }
  if (event.type === "tackle") return event.by.name + " springs the pressing trap and wins it back!";
  if (event.type === "restart") return "Play restarts with " + event.by.name + " for " + TEAMS[event.by.team].fullName + ".";
  return state.commentary;
}

export function kickoffLine(state) {
  return "Kickoff in the Aurora Derby: Ember FC against Harbor City. Shape the move, build the momentum.";
}
