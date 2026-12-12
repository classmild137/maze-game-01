// Lantern Deep — tuning for every depth: maze size, clock, keys, wraiths and tools.
// Each depth is harder for a stated reason: bigger maze, more keys, faster wraiths, less slack.
export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const PLAYER = { radius: 0.30, speed: 4.6, dashSpeed: 7.4, dashSeconds: 0.22 };
export const LANTERN_RADIUS = 3.4;
export const WRAITH_TOUCH_COST = 8; // seconds the clock loses when a wraith catches you
export const GEM_SCORE = 150;
export const KEY_SCORE = 400;

export const LEVELS = [
  { name: 'Depth 1 · The Shallow Dark', cellsWide: 11, cellsHigh: 8, seconds: 130, keys: 2, gems: 6, wraiths: 1, wraithSpeed: 1.55, flares: 2, loops: 3, hue: 42 },
  { name: 'Depth 2 · Chalk and Echoes', cellsWide: 13, cellsHigh: 9, seconds: 150, keys: 3, gems: 8, wraiths: 2, wraithSpeed: 1.85, flares: 2, loops: 5, hue: 32 },
  { name: 'Depth 3 · The Drowned Stair', cellsWide: 15, cellsHigh: 10, seconds: 175, keys: 3, gems: 10, wraiths: 2, wraithSpeed: 2.15, flares: 3, loops: 7, hue: 196 },
  { name: 'Depth 4 · Gloomheart Vault', cellsWide: 17, cellsHigh: 11, seconds: 205, keys: 4, gems: 12, wraiths: 3, wraithSpeed: 2.45, flares: 3, loops: 9, hue: 268 },
  { name: 'Depth 5 · The Last Lantern', cellsWide: 19, cellsHigh: 12, seconds: 235, keys: 4, gems: 14, wraiths: 4, wraithSpeed: 2.75, flares: 4, loops: 12, hue: 352 },
];

export const PALETTE = {
  ink: '#0b1020', panel: '#131a30', panelEdge: '#2b3a63',
  parchment: '#e8d9ae', parchmentDim: '#9a8a5f',
  gold: '#ffc94d', ember: '#ff8a3d', teal: '#3fe0c5', rose: '#ff5d7a',
  text: '#f4ecd8', muted: '#a9b4d4',
};
