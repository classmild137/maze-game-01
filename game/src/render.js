// Drawing Lantern Deep: stone maze lit by the keeper's lantern, a parchment map that
// fills as you explore, and a HUD where the timed, counted run is always readable.
import { LANTERN_RADIUS, PALETTE, VIEW } from './config.js';
import { isFloor } from './maze.js';
import { drawMinimap, drawStar, roundRect } from './minimap.js';
import { PHASE_CLEAR, PHASE_OVER, PHASE_TITLE, PHASE_WON } from './world.js';

export const MAZE_RECT = { x: 22, y: 88, w: 884, h: 548 };
const SIDE_X = 926;

export function mazeGeometry(world) {
  const cell = Math.min(MAZE_RECT.w / world.maze.width, MAZE_RECT.h / world.maze.height);
  return {
    cell,
    ox: MAZE_RECT.x + (MAZE_RECT.w - cell * world.maze.width) / 2,
    oy: MAZE_RECT.y + (MAZE_RECT.h - cell * world.maze.height) / 2,
  };
}
export function tileAtPixel(world, px, py) {
  const g = mazeGeometry(world);
  return { x: Math.floor((px - g.ox) / g.cell), y: Math.floor((py - g.oy) / g.cell) };
}
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function panel(ctx, x, y, w, h, fill = PALETTE.panel) {
  ctx.fillStyle = fill; roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();
}
function text(ctx, value, x, y, size, colour = PALETTE.text, align = 'left', weight = 700, font = 'Georgia, serif') {
  ctx.fillStyle = colour; ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(value, x, y);
}

function drawHud(ctx, world) {
  panel(ctx, 22, 14, VIEW.width - 44, 62);
  text(ctx, '🏮 LANTERN DEEP', 42, 46, 25, PALETTE.gold);
  text(ctx, world.level.name.toUpperCase(), 300, 46, 17, PALETTE.muted);
  const low = world.secondsLeft <= 20 && world.phase === 'play';
  text(ctx, 'TIME', 640, 32, 13, PALETTE.muted, 'center');
  text(ctx, clock(Math.max(0, world.secondsLeft)), 640, 56, 30, low ? PALETTE.rose : PALETTE.text, 'center');
  text(ctx, 'STEPS', 760, 32, 13, PALETTE.muted, 'center');
  text(ctx, String(world.steps), 760, 56, 30, PALETTE.text, 'center');
  text(ctx, 'SUN-KEYS', 890, 32, 13, PALETTE.muted, 'center');
  for (let i = 0; i < world.level.keys; i += 1) {
    const x = 848 + i * 34, y = 56;
    ctx.globalAlpha = i < world.keysHeld ? 1 : 0.28;
    drawKey(ctx, x, y, 11, PALETTE.gold);
    ctx.globalAlpha = 1;
  }
  text(ctx, 'SCORE', 1010, 32, 13, PALETTE.muted, 'center');
  text(ctx, world.score.toLocaleString('en-US'), 1010, 56, 26, PALETTE.teal, 'center');
  text(ctx, world.gateOpen ? '★ GATE OPEN' : '🔒 GATE SEALED', 1242, 46, 17,
    world.gateOpen ? '#57e6a9' : PALETTE.ember, 'right');
}

function drawKey(ctx, x, y, r, colour) {
  ctx.save(); ctx.strokeStyle = colour; ctx.fillStyle = colour; ctx.lineWidth = r * 0.34;
  ctx.beginPath(); ctx.arc(x - r * 0.5, y, r * 0.62, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + r * 1.25, y); ctx.stroke();
  ctx.fillRect(x + r * 0.75, y, r * 0.3, r * 0.62);
  ctx.fillRect(x + r * 1.1, y, r * 0.3, r * 0.85);
  ctx.restore();
}

function drawMaze(ctx, world) {
  const g = mazeGeometry(world);
  const hue = world.level.hue;
  const shakeX = world.shake ? (Math.random() - 0.5) * 10 * world.shake : 0;
  const shakeY = world.shake ? (Math.random() - 0.5) * 10 * world.shake : 0;
  ctx.save(); ctx.translate(shakeX, shakeY);
  panel(ctx, MAZE_RECT.x - 6, MAZE_RECT.y - 6, MAZE_RECT.w + 12, MAZE_RECT.h + 12, '#0d1328');
  const flare = world.time < world.flareUntil;
  const radius = flare ? 7.5 : LANTERN_RADIUS;
  for (let ty = 0; ty < world.maze.height; ty += 1) {
    for (let tx = 0; tx < world.maze.width; tx += 1) {
      const px = g.ox + tx * g.cell, py = g.oy + ty * g.cell;
      const d = Math.hypot(tx + 0.5 - world.player.x, ty + 0.5 - world.player.y);
      const lit = Math.max(0, 1 - d / radius);
      const explored = world.explored.has(ty * world.maze.width + tx);
      if (isFloor(world.maze, tx, ty)) {
        const warm = explored ? 36 + lit * 34 : 24;
        ctx.fillStyle = `hsl(${hue} 42% ${warm}%)`;
        ctx.fillRect(px, py, g.cell + 0.5, g.cell + 0.5);
        if (explored && (tx * 7 + ty * 13) % 5 === 0) {
          ctx.fillStyle = 'rgba(255,240,200,0.10)';
          ctx.fillRect(px + g.cell * 0.18, py + g.cell * 0.18, g.cell * 0.2, g.cell * 0.2);
        }
      } else {
        const light = explored ? 15 + lit * 13 : 10;
        ctx.fillStyle = `hsl(${hue} 34% ${light}%)`;
        ctx.fillRect(px, py, g.cell + 0.5, g.cell + 0.5);
        ctx.fillStyle = `hsla(${hue},45%,72%,${explored ? 0.34 + lit * 0.4 : 0.13})`;
        ctx.fillRect(px, py, g.cell, Math.max(2, g.cell * 0.16));
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(px, py + g.cell * 0.82, g.cell, g.cell * 0.18);
      }
    }
  }
  // Click-route breadcrumbs.
  ctx.fillStyle = 'rgba(63,224,197,0.85)';
  for (const point of world.route) {
    ctx.beginPath(); ctx.arc(g.ox + point.x * g.cell, g.oy + point.y * g.cell, Math.max(2.5, g.cell * 0.11), 0, 7); ctx.fill();
  }
  for (const mark of world.chalk) {
    const px = g.ox + (mark.x + 0.5) * g.cell, py = g.oy + (mark.y + 0.5) * g.cell;
    ctx.strokeStyle = '#fff7e0'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(px - g.cell * 0.22, py - g.cell * 0.22); ctx.lineTo(px + g.cell * 0.22, py + g.cell * 0.22);
    ctx.moveTo(px + g.cell * 0.22, py - g.cell * 0.22); ctx.lineTo(px - g.cell * 0.22, py + g.cell * 0.22);
    ctx.stroke();
  }
  for (const gem of world.gems) {
    if (gem.taken) continue;
    const px = g.ox + gem.x * g.cell, py = g.oy + gem.y * g.cell + Math.sin(world.time * 3 + gem.x) * 2;
    ctx.save(); ctx.translate(px, py); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = PALETTE.teal;
    const s = g.cell * 0.24; ctx.fillRect(-s, -s, s * 2, s * 2);
    ctx.fillStyle = '#d8fff6'; ctx.fillRect(-s, -s, s, s);
    ctx.restore();
  }
  for (const key of world.keys) {
    if (key.taken) continue;
    const px = g.ox + key.x * g.cell, py = g.oy + key.y * g.cell + Math.sin(world.time * 2.4 + key.y) * 2.5;
    const glow = ctx.createRadialGradient(px, py, 2, px, py, g.cell * 0.95);
    glow.addColorStop(0, 'rgba(255,201,77,0.55)'); glow.addColorStop(1, 'rgba(255,201,77,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(px, py, g.cell * 0.95, 0, 7); ctx.fill();
    drawKey(ctx, px, py, g.cell * 0.34, PALETTE.gold);
  }
  drawGate(ctx, world, g);
  for (const w of world.wraiths) drawWraith(ctx, world, g, w);
  drawKeeper(ctx, world, g);
  // Lantern light over everything, then particles and floating score text.
  const px = g.ox + world.player.x * g.cell, py = g.oy + world.player.y * g.cell;
  const light = ctx.createRadialGradient(px, py, g.cell * 0.4, px, py, g.cell * radius);
  light.addColorStop(0, flare ? 'rgba(255,220,130,0.34)' : 'rgba(255,190,90,0.26)');
  light.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = light;
  ctx.beginPath(); ctx.arc(px, py, g.cell * radius, 0, 7); ctx.fill();
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.6));
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(g.ox + p.x * g.cell, g.oy + p.y * g.cell, Math.max(1.6, p.size * g.cell), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of world.floaters)
    text(ctx, f.text, g.ox + f.x * g.cell, g.oy + f.y * g.cell, 19, f.colour, 'center');
  ctx.restore();
}

function drawGate(ctx, world, g) {
  const px = g.ox + (world.exit.x + 0.5) * g.cell, py = g.oy + (world.exit.y + 0.5) * g.cell;
  const pulse = 0.75 + Math.sin(world.time * 3.2) * 0.25;
  const glow = ctx.createRadialGradient(px, py, 2, px, py, g.cell * 1.7);
  glow.addColorStop(0, world.gateOpen ? `rgba(87,230,169,${0.65 * pulse})` : `rgba(255,138,61,${0.5 * pulse})`);
  glow.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(px, py, g.cell * 1.7, 0, 7); ctx.fill();
  // Stone arch with a star keystone: the way out, marked and worth finding.
  ctx.fillStyle = '#3a4470';
  ctx.fillRect(px - g.cell * 0.46, py - g.cell * 0.42, g.cell * 0.2, g.cell * 0.9);
  ctx.fillRect(px + g.cell * 0.26, py - g.cell * 0.42, g.cell * 0.2, g.cell * 0.9);
  ctx.fillRect(px - g.cell * 0.46, py - g.cell * 0.52, g.cell * 0.92, g.cell * 0.22);
  ctx.fillStyle = world.gateOpen ? '#b8ffd9' : '#1a2142';
  ctx.fillRect(px - g.cell * 0.26, py - g.cell * 0.3, g.cell * 0.52, g.cell * 0.78);
  drawStar(ctx, px, py - g.cell * 0.62, g.cell * 0.3, PALETTE.gold);
  if (!world.gateOpen) {
    ctx.strokeStyle = '#c8d2f2'; ctx.lineWidth = Math.max(2, g.cell * 0.08);
    ctx.beginPath();
    ctx.moveTo(px - g.cell * 0.3, py - g.cell * 0.18); ctx.lineTo(px + g.cell * 0.3, py + g.cell * 0.3);
    ctx.moveTo(px + g.cell * 0.3, py - g.cell * 0.18); ctx.lineTo(px - g.cell * 0.3, py + g.cell * 0.3);
    ctx.stroke();
    text(ctx, 'EXIT 🔒', px, py + g.cell * 0.72, Math.max(13, g.cell * 0.42), PALETTE.ember, 'center');
  } else {
    text(ctx, 'EXIT ★', px, py + g.cell * 0.72, Math.max(13, g.cell * 0.42), '#57e6a9', 'center');
  }
}

function drawWraith(ctx, world, g, w) {
  const px = g.ox + w.x * g.cell, py = g.oy + w.y * g.cell + Math.sin(w.wobble) * 3;
  const r = g.cell * 0.4;
  ctx.save();
  ctx.fillStyle = 'rgba(150,170,255,0.82)';
  ctx.beginPath();
  ctx.arc(px, py - r * 0.25, r, Math.PI, 0);
  for (let i = 0; i <= 4; i += 1) {
    const x = px + r - (i * 2 * r) / 4;
    ctx.lineTo(x, py + r * (i % 2 ? 0.55 : 0.95));
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#101736';
  ctx.beginPath(); ctx.arc(px - r * 0.36, py - r * 0.3, r * 0.16, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(px + r * 0.36, py - r * 0.3, r * 0.16, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(px, py + r * 0.18, r * 0.2, r * 0.3, 0, 0, 7); ctx.fill();
  ctx.restore();
}

function drawKeeper(ctx, world, g) {
  const p = world.player;
  const px = g.ox + p.x * g.cell, py = g.oy + p.y * g.cell;
  const bob = p.moving ? Math.sin(world.time * 11) * g.cell * 0.05 : Math.sin(world.time * 2) * 1.2;
  const blink = world.time < world.invulnerableUntil && Math.floor(world.time * 14) % 2 === 0;
  ctx.save(); ctx.globalAlpha = blink ? 0.35 : 1;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(px, py + g.cell * 0.42, g.cell * 0.34, g.cell * 0.13, 0, 0, 7); ctx.fill();
  // Cloak, hood and the lantern held out toward the dark.
  ctx.fillStyle = '#c7512c';
  ctx.beginPath();
  ctx.moveTo(px, py - g.cell * 0.52 + bob);
  ctx.quadraticCurveTo(px + g.cell * 0.42, py + g.cell * 0.05, px + g.cell * 0.36, py + g.cell * 0.44);
  ctx.lineTo(px - g.cell * 0.36, py + g.cell * 0.44);
  ctx.quadraticCurveTo(px - g.cell * 0.42, py + g.cell * 0.05, px, py - g.cell * 0.52 + bob);
  ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(px, py - g.cell * 0.28 + bob, g.cell * 0.21, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a2d16';
  ctx.beginPath(); ctx.arc(px, py - g.cell * 0.36 + bob, g.cell * 0.25, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  const lx = px + p.face * g.cell * 0.48, ly = py + g.cell * 0.08 + bob;
  ctx.strokeStyle = '#5b3a1a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(px + p.face * g.cell * 0.2, py + g.cell * 0.05); ctx.lineTo(lx, ly - g.cell * 0.18); ctx.stroke();
  ctx.fillStyle = '#ffd97a';
  roundRect(ctx, lx - g.cell * 0.14, ly - g.cell * 0.18, g.cell * 0.28, g.cell * 0.38, 4); ctx.fill();
  ctx.strokeStyle = '#8a5a1e'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

function drawSidebar(ctx, world) {
  drawMinimap(ctx, world, { x: SIDE_X, y: 88, w: 332, h: 300 });
  panel(ctx, SIDE_X, 402, 332, 150);
  text(ctx, 'TOOLS THAT CHANGE THE ROUTE', SIDE_X + 18, 428, 16, PALETTE.gold);
  text(ctx, `✦ Flare (F) — reveal + repel   × ${world.flares}`, SIDE_X + 18, 458, 18, PALETTE.text, 'left', 600, 'Verdana, sans-serif');
  text(ctx, `✕ Chalk (C / right-click) — mark  × ${world.chalk.length}`, SIDE_X + 18, 488, 18, PALETTE.text, 'left', 600, 'Verdana, sans-serif');
  text(ctx, '» Dash (Shift) — outrun a wraith', SIDE_X + 18, 518, 18, PALETTE.text, 'left', 600, 'Verdana, sans-serif');
  panel(ctx, SIDE_X, 566, 332, 132, '#1a1430');
  text(ctx, 'THE RUN', SIDE_X + 18, 590, 16, PALETTE.gold);
  const lines = [
    `Map lit ${Math.round(world.exploredShare * 100)}% · par ${world.parSteps} steps`,
    `Gems ${world.totalGems} · total steps ${world.totalSteps}`,
    world.gateOpen ? 'Gate open — reach the ★ EXIT!' : `${world.level.keys - world.keysHeld} sun-key(s) still hidden`,
  ];
  lines.forEach((line, i) => text(ctx, line, SIDE_X + 18, 620 + i * 27, 17.5, PALETTE.text, 'left', 600, 'Verdana, sans-serif'));
  if (world.message && world.time < world.messageUntil) {
    ctx.fillStyle = 'rgba(11,16,32,0.88)';
    roundRect(ctx, 70, 648, 800, 46, 12); ctx.fill();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, world.message, 470, 671, 18.5, PALETTE.parchment, 'center', 600, 'Verdana, sans-serif');
  }
}

function drawOverlay(ctx, world, paused) {
  if (paused && world.phase === 'play') {
    shade(ctx);
    text(ctx, 'PAUSED', VIEW.width / 2, 320, 54, PALETTE.gold, 'center');
    text(ctx, 'P to resume · R to restart the run', VIEW.width / 2, 372, 22, PALETTE.text, 'center', 600, 'Verdana, sans-serif');
    return;
  }
  if (world.phase === PHASE_TITLE) {
    ctx.fillStyle = 'rgba(8,11,24,0.62)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(ctx, 250, 108, 780, 500, 'rgba(19,26,48,0.96)');
    text(ctx, '🏮 LANTERN DEEP', VIEW.width / 2, 172, 62, PALETTE.gold, 'center');
    text(ctx, 'Five mazes. One lantern. Every run timed and counted.', VIEW.width / 2, 222, 23, PALETTE.parchment, 'center', 600, 'Verdana, sans-serif');
    const rows = [
      '🗺  Your map fills in as the lantern explores',
      '🗝  Sun-keys hide in dead ends — they unseal the ★ EXIT gate',
      '👻  Wraiths hunt the corridors: a touch burns 8 seconds',
      '✦  Flares reveal and repel · chalk marks the way back · dash to escape',
      '⌨  WASD / arrows move · click a corridor to route there',
    ];
    rows.forEach((row, i) => text(ctx, row, VIEW.width / 2, 282 + i * 42, 21.5, PALETTE.text, 'center', 600, 'Verdana, sans-serif'));
    ctx.fillStyle = PALETTE.ember; roundRect(ctx, 445, 502, 390, 58, 14); ctx.fill();
    text(ctx, '▶  ENTER — LIGHT THE LANTERN', VIEW.width / 2, 531, 20, '#fff7e6', 'center');
    return;
  }
  if (world.phase === PHASE_CLEAR || world.phase === PHASE_WON || world.phase === PHASE_OVER) {
    shade(ctx);
    panel(ctx, 330, 150, 620, 420, 'rgba(19,26,48,0.97)');
    const won = world.phase === PHASE_WON, over = world.phase === PHASE_OVER;
    text(ctx, over ? '🌑 THE LANTERN DIES' : won ? '★ THE LAST LANTERN LIT ★' : '★ DEPTH CLEARED ★',
      VIEW.width / 2, 216, 40, over ? PALETTE.rose : PALETTE.gold, 'center');
    const s = world.clearStats ?? { secondsLeft: 0, steps: world.steps, par: world.parSteps, timeBonus: 0, stepBonus: 0 };
    const rows = over
      ? [`The clock ran out on ${world.level.name}.`, `Steps taken ${world.steps} · map lit ${Math.round(world.exploredShare * 100)}%`, `Score ${world.score.toLocaleString('en-US')}`]
      : [`Time to spare ${clock(s.secondsLeft)}  (+${s.timeBonus})`,
         `Steps ${s.steps} against par ${s.par}  (+${s.stepBonus})`,
         `Gems gathered ${world.totalGems} · total steps ${world.totalSteps}`,
         `Score ${world.score.toLocaleString('en-US')}`];
    rows.forEach((row, i) => text(ctx, row, VIEW.width / 2, 292 + i * 46, 24, PALETTE.text, 'center', 600, 'Verdana, sans-serif'));
    ctx.fillStyle = PALETTE.ember; roundRect(ctx, 480, 478, 320, 56, 14); ctx.fill();
    text(ctx, over || won ? '▶  ENTER — NEW RUN' : '▶  ENTER — NEXT DEPTH', VIEW.width / 2, 506, 21, '#fff7e6', 'center');
  }
}
function shade(ctx) { ctx.fillStyle = 'rgba(8,11,24,0.66)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height); }

export function drawGame(ctx, world, paused = false) {
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  bg.addColorStop(0, '#101830'); bg.addColorStop(1, '#070b18');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawHud(ctx, world);
  drawMaze(ctx, world);
  drawSidebar(ctx, world);
  text(ctx, 'WASD/arrows move · click = route · F flare · C chalk · Shift dash · P pause · M mute',
    466, 712, 15, PALETTE.muted, 'center', 600, 'Verdana, sans-serif');
  drawOverlay(ctx, world, paused);
}
