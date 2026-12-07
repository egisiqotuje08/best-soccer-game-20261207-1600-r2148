// Render orchestrator: one frame, drawn back to front from the view modules.
// Aurora Derby: momentum is earned by shaping triangles, never by chasing shadows.

import { drawPitchMarkings, drawGoals } from "./pitch-view.js";
import { drawCrowdStands, drawCrowdFlags } from "./crowd-view.js";
import { drawPassingLanes, drawPressingZone, drawTrapSplitMoment, drawSwitchLane, drawRunArrow, drawCutLane, drawShotAimIndicator, drawStepBadges } from "./lanes-view.js";
import { drawPlayers, drawBall, drawTackleSlide } from "./players-view.js";
import { drawScoreboardClock, drawCommentaryTicker, drawGoalBanner, drawFullTimePanel, drawMenuTactics } from "./hud-view.js";

const FONT = "'Segoe UI', Arial, sans-serif";

// One frame, back to front: pitch, crowd, goals, lanes, players, ball, HUD, banners.
export const FRAME_LAYERS = ["pitch", "crowd", "goals", "lanes", "players", "ball", "hud", "banners"];

export function renderFrameBackToFront(ctx, state) {
  drawPitchMarkings(ctx);
  drawCrowdStands(ctx, state);
  if (state.phase === "goal") drawCrowdFlags(ctx, state);
  drawGoals(ctx, state);
  if (state.showDepth || state.phase === "play") drawPassingLanes(ctx, state, !!state.showDepth);
  if (state.showDepth) drawPressingZone(ctx, state);
  drawRunArrow(ctx, state);
  drawShotAimIndicator(ctx, state);
  drawCutLane(ctx, state);
  drawTackleSlide(ctx, state);
  drawPlayers(ctx, state);
  drawBall(ctx, state);
  drawTrapSplitMoment(ctx, state);
  drawStepBadges(ctx, state);
  drawSwitchLane(ctx, state);
  drawScoreboardClock(ctx, state);
  drawCommentaryTicker(ctx, state);
  if (state.phase === "goal") drawGoalBanner(ctx, state);
  if (state.phase === "halftime") {
    ctx.fillStyle = "rgba(13,21,38,0.8)"; ctx.fillRect(390, 290, 500, 120);
    ctx.fillStyle = "#ffd23f"; ctx.font = "900 52px " + FONT; ctx.textAlign = "center";
    ctx.fillText("HALF TIME", 640, 366);
  }
  if (state.phase === "fulltime") drawFullTimePanel(ctx, state);
  if (state.phase === "menu") drawMenuTactics(ctx, state);
}
