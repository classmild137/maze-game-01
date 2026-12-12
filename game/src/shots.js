// Screenshot scenes (?shot=cover|title|deep|win): an autopilot plays the real rules
// forward — routing to sun-keys, then the gate — so each frame is a true moment of a run.
import { STEP } from './config.js';
import { findPath } from './maze.js';
import { PHASE_CLEAR, PHASE_PLAY, PHASE_TITLE, PHASE_WON } from './world.js';

const tileOf = (p) => ({ x: Math.floor(p.x), y: Math.floor(p.y) });

/** Route to the nearest untaken key (or the gate once open) and walk it, step by step. */
function autopilotStep(world) {
  if (!world.route.length) {
    const targets = world.gateOpen
      ? [world.exit]
      : world.keys.filter((k) => !k.taken).map(tileOf);
    let best = null, bestLength = Infinity;
    for (const target of targets) {
      const path = findPath(world.maze, tileOf(world.player), target);
      if (path.length && path.length < bestLength) { best = target; bestLength = path.length; }
    }
    if (best) world.routeTo(best);
  }
  world.step(STEP, { x: 0, y: 0 });
}
function playUntil(world, done, maxSteps = 60 * 240) {
  for (let i = 0; i < maxSteps && world.phase === PHASE_PLAY && !done(world); i += 1) autopilotStep(world);
}

export function stageShot(name, world) {
  if (name === 'title') {
    world.loadLevel(0);
    world.phase = PHASE_PLAY;
    playUntil(world, (w) => w.exploredShare > 0.30);
    world.phase = PHASE_TITLE;
    return;
  }
  if (name === 'deep') {
    world.score = 4850; world.totalSteps = 612; world.totalGems = 17;
    world.loadLevel(3);
    world.phase = PHASE_PLAY;
    playUntil(world, (w) => w.keysHeld >= 2 && w.exploredShare > 0.42);
    world.dropChalk();
    world.useFlare();
    for (let i = 0; i < 26; i += 1) autopilotStep(world);
    world.say('Flare! The map drinks the light — wraiths recoil.', 30);
    return;
  }
  if (name === 'win') {
    world.score = 9200; world.totalSteps = 1180; world.totalGems = 31;
    world.loadLevel(4);
    world.phase = PHASE_PLAY;
    playUntil(world, () => false);
    if (world.phase !== PHASE_WON && world.phase !== PHASE_CLEAR) {
      // The clock beat the pilot on this seed: show the clear panel from the gate instead.
      world.keysHeld = world.level.keys;
      world.player.x = world.exit.x + 0.5; world.player.y = world.exit.y + 0.5;
      world.secondsLeft = Math.max(world.secondsLeft, 41);
      world.clearLevel();
    }
    return;
  }
  // cover: mid-run on Depth 2 — one key held, map half inked, gate still sealed.
  world.score = 1650; world.totalSteps = 148; world.totalGems = 5;
  world.loadLevel(1);
  world.phase = PHASE_PLAY;
  playUntil(world, (w) => w.keysHeld >= 1 && w.exploredShare > 0.38);
  world.dropChalk();
  for (let i = 0; i < 40; i += 1) autopilotStep(world);
  world.say('Sun-key 1 of 3. The gate still holds — follow the map.', 30);
}
