// The rules of a run: lantern, keys, gems, wraiths, flares, chalk, clock and steps.
// A run is timed and counted — the clock only falls, every tile crossed is a step,
// and a wrong turn costs both. Collect every sun-key to unseal the exit gate.
import { GEM_SCORE, KEY_SCORE, LANTERN_RADIUS, LEVELS, PLAYER, WRAITH_TOUCH_COST } from './config.js';
import { deadEnds, distanceField, findPath, floorTiles, generateMaze, isFloor } from './maze.js';
import { makeRandom } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_CLEAR = 'clear';
export const PHASE_OVER = 'over';
export const PHASE_WON = 'won';

const tileOf = (p) => ({ x: Math.floor(p.x), y: Math.floor(p.y) });
const centre = (t) => ({ x: t.x + 0.5, y: t.y + 0.5 });
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

export class World {
  constructor(seed) {
    this.seed = seed;
    this.phase = PHASE_TITLE;
    this.levelIndex = 0;
    this.score = 0;
    this.totalSteps = 0;
    this.totalGems = 0;
    this.message = '';
    this.messageUntil = 0;
    this.time = 0;
    this.loadLevel(0, seed);
  }

  loadLevel(index, seed = this.seed + index * 7919) {
    const level = LEVELS[index];
    const random = makeRandom(seed);
    this.level = level;
    this.levelIndex = index;
    this.maze = generateMaze(level, random);
    this.spawn = { x: 1, y: 1 };
    this.exit = { x: this.maze.width - 2, y: this.maze.height - 2 };
    const fromSpawn = distanceField(this.maze, this.spawn);
    const far = floorTiles(this.maze)
      .filter((t) => (fromSpawn.get(t.y * this.maze.width + t.x) ?? 0) > 8)
      .filter((t) => !(t.x === this.exit.x && t.y === this.exit.y));
    // Keys hide in dead ends first — the detour is the price of the way out.
    const ends = random.shuffle(deadEnds(this.maze).filter((t) =>
      (fromSpawn.get(t.y * this.maze.width + t.x) ?? 0) > 8 && !(t.x === this.exit.x && t.y === this.exit.y)));
    const keyTiles = [];
    for (const t of [...ends, ...random.shuffle([...far])]) {
      if (keyTiles.length >= level.keys) break;
      if (keyTiles.some((k) => Math.abs(k.x - t.x) + Math.abs(k.y - t.y) < 6)) continue;
      keyTiles.push(t);
    }
    this.keys = keyTiles.map((t) => ({ ...centre(t), taken: false }));
    const taken = new Set(keyTiles.map((t) => `${t.x},${t.y}`));
    this.gems = random.shuffle([...far])
      .filter((t) => !taken.has(`${t.x},${t.y}`))
      .slice(0, level.gems)
      .map((t) => ({ ...centre(t), taken: false }));
    this.player = { ...centre(this.spawn), vx: 0, vy: 0, face: 1, moving: false };
    this.route = [];           // click-to-move waypoints
    this.chalk = [];           // breadcrumb marks the player drops
    this.explored = new Set(); // tiles the lantern has lit — the map fills from this
    this.secondsLeft = level.seconds;
    this.steps = 0;
    this.lastTile = { ...this.spawn };
    this.keysHeld = 0;
    this.flares = level.flares;
    this.flareUntil = 0;
    this.dashUntil = 0;
    this.dashReadyAt = 0;
    this.invulnerableUntil = 0;
    this.shake = 0;
    this.particles = [];
    this.floaters = [];
    this.wraiths = [];
    const wraithSpawns = random.shuffle([...far])
      .filter((t) => (fromSpawn.get(t.y * this.maze.width + t.x) ?? 0) > 16);
    for (let i = 0; i < level.wraiths && i < wraithSpawns.length; i += 1) {
      this.wraiths.push({ ...centre(wraithSpawns[i * 3]), route: [], repathAt: 0, wobble: random.range(0, 6) });
    }
    this.parSteps = Math.max(1, (findPath(this.maze, this.spawn, this.exit).length - 1));
    this.lightAroundPlayer();
  }

  startRun() {
    this.score = 0; this.totalSteps = 0; this.totalGems = 0;
    this.loadLevel(0);
    this.phase = PHASE_PLAY;
    this.say(`${this.level.name} — find ${this.level.keys} sun-keys, then reach the gate.`);
  }

  say(text, seconds = 4) { this.message = text; this.messageUntil = this.time + seconds; }
  get gateOpen() { return this.keysHeld >= this.level.keys; }
  get exploredShare() {
    const floors = floorTiles(this.maze).length;
    let lit = 0;
    for (const k of this.explored) {
      const x = k % this.maze.width, y = Math.floor(k / this.maze.width);
      if (isFloor(this.maze, x, y)) lit += 1;
    }
    return floors ? lit / floors : 0;
  }

  lightAroundPlayer(radius = LANTERN_RADIUS) {
    const p = tileOf(this.player);
    const r = Math.ceil(radius);
    for (let y = p.y - r; y <= p.y + r; y += 1)
      for (let x = p.x - r; x <= p.x + r; x += 1)
        if ((x + 0.5 - this.player.x) ** 2 + (y + 0.5 - this.player.y) ** 2 <= radius * radius
          && x >= 0 && y >= 0 && x < this.maze.width && y < this.maze.height)
          this.explored.add(y * this.maze.width + x);
  }

  burst(x, y, colour, count = 16, speed = 2.4) {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random() * 0.7);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.6, life: 0.7, colour, size: 0.05 + Math.random() * 0.06 });
    }
  }
  floatText(x, y, text, colour) { this.floaters.push({ x, y, text, colour, life: 1.4 }); }

  /** Tools that change the route: a flare reveals and repels; chalk marks the way back. */
  useFlare() {
    if (this.phase !== PHASE_PLAY || this.flares <= 0) return false;
    this.flares -= 1;
    this.flareUntil = this.time + 3.2;
    this.lightAroundPlayer(7.5);
    for (const w of this.wraiths) { w.route = []; w.repathAt = this.time + 2.5; }
    this.burst(this.player.x, this.player.y, '#ffd97a', 42, 4.2);
    this.say('Flare! The map drinks the light — wraiths recoil.');
    return true;
  }
  dropChalk() {
    if (this.phase !== PHASE_PLAY) return false;
    const t = tileOf(this.player);
    const i = this.chalk.findIndex((c) => c.x === t.x && c.y === t.y);
    if (i >= 0) this.chalk.splice(i, 1); else this.chalk.push({ ...t, n: this.chalk.length + 1 });
    return true;
  }
  dash() {
    if (this.phase !== PHASE_PLAY || this.time < this.dashReadyAt) return false;
    this.dashUntil = this.time + PLAYER.dashSeconds;
    this.dashReadyAt = this.time + 1.6;
    return true;
  }
  routeTo(tile) {
    if (this.phase !== PHASE_PLAY || !isFloor(this.maze, tile.x, tile.y)) return false;
    const path = findPath(this.maze, tileOf(this.player), tile);
    if (path.length < 2) return false;
    this.route = path.slice(1).map(centre);
    return true;
  }

  collides(x, y) {
    const r = PLAYER.radius;
    for (const [cx, cy] of [[x - r, y - r], [x + r, y - r], [x - r, y + r], [x + r, y + r]])
      if (!isFloor(this.maze, Math.floor(cx), Math.floor(cy))) return true;
    return false;
  }

  step(dt, input) {
    this.time += dt;
    for (const p of this.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 2.2 * dt; p.life -= dt; }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) { f.y -= dt * 0.7; f.life -= dt; }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    this.shake = Math.max(0, this.shake - dt * 2.4);
    if (this.phase !== PHASE_PLAY) return [];
    const events = [];

    // Movement: keys steer directly and cancel a click route; otherwise follow the route.
    let mx = input.x, my = input.y;
    if (mx || my) this.route = [];
    else if (this.route.length) {
      const target = this.route[0];
      const dx = target.x - this.player.x, dy = target.y - this.player.y;
      if (Math.hypot(dx, dy) < 0.09) this.route.shift();
      else { mx = dx; my = dy; }
    }
    const length = Math.hypot(mx, my);
    this.player.moving = length > 0.01;
    if (this.player.moving) {
      const speed = this.time < this.dashUntil ? PLAYER.dashSpeed : PLAYER.speed;
      const vx = (mx / length) * speed, vy = (my / length) * speed;
      if (!this.collides(this.player.x + vx * dt, this.player.y)) this.player.x += vx * dt;
      if (!this.collides(this.player.x, this.player.y + vy * dt)) this.player.y += vy * dt;
      if (Math.abs(vx) > 0.2) this.player.face = Math.sign(vx);
      this.player.vx = vx; this.player.vy = vy;
    }
    const tile = tileOf(this.player);
    if (tile.x !== this.lastTile.x || tile.y !== this.lastTile.y) {
      this.steps += 1; this.totalSteps += 1; this.lastTile = tile;
    }
    this.lightAroundPlayer(this.time < this.flareUntil ? 7.5 : LANTERN_RADIUS);

    for (const key of this.keys) {
      if (!key.taken && dist2(this.player, key) < 0.42) {
        key.taken = true; this.keysHeld += 1; this.score += KEY_SCORE;
        this.burst(key.x, key.y, '#ffc94d', 26, 3);
        this.floatText(key.x, key.y - 0.4, `SUN-KEY ${this.keysHeld}/${this.level.keys}`, '#ffc94d');
        this.say(this.gateOpen ? 'The gate is unsealed — run for the star!' : `Sun-key ${this.keysHeld} of ${this.level.keys}. The gate still holds.`);
        events.push('key');
      }
    }
    for (const gem of this.gems) {
      if (!gem.taken && dist2(this.player, gem) < 0.36) {
        gem.taken = true; this.totalGems += 1; this.score += GEM_SCORE;
        this.burst(gem.x, gem.y, '#3fe0c5', 14, 2.2);
        this.floatText(gem.x, gem.y - 0.4, `+${GEM_SCORE}`, '#3fe0c5');
        events.push('gem');
      }
    }

    // Wraiths hunt by the same corridors you do; a touch burns seconds off the clock.
    for (const w of this.wraiths) {
      w.wobble += dt * 3;
      const scared = this.time < this.flareUntil;
      if (this.time >= w.repathAt) {
        w.repathAt = this.time + 0.9;
        const goal = scared ? tileOf(w) : tile;
        const path = findPath(this.maze, tileOf(w), goal);
        w.route = path.slice(1, 9).map(centre);
      }
      if (w.route.length && !scared) {
        const target = w.route[0];
        const dx = target.x - w.x, dy = target.y - w.y, d = Math.hypot(dx, dy);
        if (d < 0.08) w.route.shift();
        else { w.x += (dx / d) * this.level.wraithSpeed * dt; w.y += (dy / d) * this.level.wraithSpeed * dt; }
      }
      if (dist2(this.player, w) < 0.30 && this.time >= this.invulnerableUntil) {
        this.invulnerableUntil = this.time + 1.6;
        this.secondsLeft -= WRAITH_TOUCH_COST;
        this.shake = 1;
        this.burst(this.player.x, this.player.y, '#ff5d7a', 24, 3.2);
        this.floatText(this.player.x, this.player.y - 0.6, `-${WRAITH_TOUCH_COST}s`, '#ff5d7a');
        this.say('A wraith brushes past — the lantern gutters, seconds burn.');
        events.push('wraith');
      }
    }

    this.secondsLeft -= dt;
    const exitCentre = centre(this.exit);
    if (dist2(this.player, exitCentre) < 0.30) {
      if (this.gateOpen) { this.clearLevel(); events.push('clear'); }
      else if (!this.gateWarnedAt || this.time - this.gateWarnedAt > 3) {
        this.gateWarnedAt = this.time;
        this.say(`Sealed. ${this.level.keys - this.keysHeld} sun-key(s) still hide in the dark.`);
        events.push('sealed');
      }
    }
    if (this.secondsLeft <= 0 && this.phase === PHASE_PLAY) {
      this.secondsLeft = 0;
      this.phase = PHASE_OVER;
      events.push('over');
    }
    return events;
  }

  clearLevel() {
    const timeBonus = Math.round(this.secondsLeft) * 10;
    const stepBonus = Math.max(0, (this.parSteps * 3 - this.steps)) * 4;
    this.clearStats = { timeBonus, stepBonus, secondsLeft: Math.ceil(this.secondsLeft), steps: this.steps, par: this.parSteps };
    this.score += 1000 + timeBonus + stepBonus;
    this.burst(this.player.x, this.player.y, '#ffc94d', 70, 4.6);
    this.burst(this.player.x, this.player.y, '#3fe0c5', 40, 3.4);
    this.phase = this.levelIndex >= LEVELS.length - 1 ? PHASE_WON : PHASE_CLEAR;
  }

  nextLevel() {
    if (this.phase !== PHASE_CLEAR) return;
    this.loadLevel(this.levelIndex + 1);
    this.phase = PHASE_PLAY;
    this.say(`${this.level.name} — ${this.level.keys} sun-keys, ${this.level.wraiths} wraiths.`);
  }
}
