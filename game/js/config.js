// Aurora Derby configuration: pitch geometry, kits, formations, match timing.
// One job: every constant the other modules read, nothing that moves.

export const VIEW = { width: 1280, height: 720 };

export const PITCH = {
  left: 92, right: 1188, top: 168, bottom: 648,
  goalHalf: 56, goalDepth: 36,
  boxDepth: 150, boxHalf: 150, smallBoxDepth: 58, smallBoxHalf: 76,
  centerR: 74, spotDist: 104, cornerR: 16,
};

export const TEAMS = {
  ember: {
    name: "EMBER", fullName: "Ember FC", dir: 1,
    shirt: "#d7263d", shirtDark: "#a31630", trim: "#ffffff", shorts: "#f4f4f4",
    gkShirt: "#0e9594", skin: ["#f2c49b", "#c68863", "#8d5a3b", "#f7d7b5"],
    players: ["Yoga", "Galih", "Hadi", "Dimas", "Bima", "Fajar", "Rian"],
  },
  harbor: {
    name: "HARBOR", fullName: "Harbor City", dir: -1,
    shirt: "#2456c8", shirtDark: "#173a8a", trim: "#ffd23f", shorts: "#12275e",
    gkShirt: "#f59e0b", skin: ["#f7d7b5", "#f2c49b", "#c68863", "#8d5a3b"],
    players: ["Sander", "Rune", "Kasper", "Nils", "Bram", "Otto", "Milo"],
  },
};

export const FORMATIONS = {
  "2-3-1": [[0.04, 0.5], [0.2, 0.28], [0.2, 0.72], [0.42, 0.16], [0.4, 0.5], [0.42, 0.84], [0.68, 0.5]],
  "3-2-1": [[0.04, 0.5], [0.18, 0.18], [0.16, 0.5], [0.18, 0.82], [0.44, 0.32], [0.44, 0.68], [0.68, 0.5]],
  "2-2-2": [[0.04, 0.5], [0.2, 0.3], [0.2, 0.7], [0.42, 0.34], [0.42, 0.66], [0.66, 0.32], [0.66, 0.68]],
};

export const MATCH = {
  halfSeconds: 90, fullMinutes: 90,
  goalPause: 2.6, halfPause: 2.2,
  playerR: 18, ballR: 14,
  baseSpeed: 238, sprintBoost: 1.42,
  passSpeed: 460, shotBaseSpeed: 560,
  momentumShotAt: 70, counterAt: 50,
};

export const PRESSING_LEVELS = ["LOW", "MEDIUM", "HIGH"];

export function pitchCenterY() { return (PITCH.top + PITCH.bottom) / 2; }
export function pitchWidth() { return PITCH.right - PITCH.left; }
export function pitchHeight() { return PITCH.bottom - PITCH.top; }
