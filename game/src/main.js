// Lantern Deep entry point: fixed-step loop, input hooks, pause, and screenshot staging.
import { STEP, VIEW } from './config.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { drawGame, tileAtPixel } from './render.js';
import { seedFromQuery } from './random.js';
import { stageShot } from './shots.js';
import { PHASE_CLEAR, PHASE_OVER, PHASE_PLAY, PHASE_TITLE, PHASE_WON, World } from './world.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const world = new World(seedFromQuery(location.search));
const sound = new SoundBank();
let paused = false;

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot, world);

function confirm() {
  sound.wake();
  if (world.phase === PHASE_TITLE || world.phase === PHASE_OVER || world.phase === PHASE_WON) world.startRun();
  else if (world.phase === PHASE_CLEAR) world.nextLevel();
  paused = false;
}
const input = new Input(canvas, {
  confirm,
  flare: () => { if (world.useFlare()) sound.play('flare'); },
  chalk: () => world.dropChalk(),
  dash: () => world.dash(),
  pause: () => { if (world.phase === PHASE_PLAY) paused = !paused; },
  mute: () => { sound.muted = !sound.muted; world.say(sound.muted ? 'Sound off.' : 'Sound on.'); },
  restart: () => { world.startRun(); paused = false; },
  clickAt: (x, y) => {
    sound.wake();
    if (world.phase !== PHASE_PLAY) { confirm(); return; }
    world.routeTo(tileAtPixel(world, x, y));
  },
  chalkAt: (x, y) => {
    const tile = tileAtPixel(world, x, y);
    if (Math.floor(world.player.x) === tile.x && Math.floor(world.player.y) === tile.y) world.dropChalk();
    else world.routeTo(tile);
  },
});
let last = performance.now(), accumulator = 0, announced = '';
function frame(now) {
  accumulator += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (accumulator >= STEP) {
    accumulator -= STEP;
    if (!paused && !shot) {
      for (const event of world.step(STEP, input.axis)) sound.play(event);
    } else if (shot) {
      world.time += STEP; // keep glows and bobbing alive in a staged frame
    }
  }
  drawGame(ctx, world, paused);
  const line = `${world.level.name}. ${Math.ceil(world.secondsLeft)} seconds, ${world.steps} steps, `
    + `${world.keysHeld} of ${world.level.keys} sun-keys, gate ${world.gateOpen ? 'open' : 'sealed'}.`;
  if (line !== announced) { announced = line; status.textContent = line; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// A handle for local play-testing in the console; the game needs nothing from it.
window.lanternDeep = { world, confirm };
