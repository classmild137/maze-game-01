// The parchment map: it fills in tile by tile as the lantern explores, so the run
// draws its own record. The exit star is always inked — the way out is marked,
// but the gate stays sealed until every sun-key is held.
import { PALETTE } from './config.js';
import { isFloor } from './maze.js';

export function drawMinimap(ctx, world, rect) {
  const { x, y, w, h } = rect;
  ctx.save();
  ctx.fillStyle = '#e8d9ae';
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#8a6f3c'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#5b4620';
  ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('✦ MAP FILLS AS YOU GO', x + 16, y + 22);
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(world.exploredShare * 100)}% LIT`, x + w - 16, y + 22);

  const mapY = y + 42, mapH = h - 58;
  const cell = Math.min((w - 28) / world.maze.width, mapH / world.maze.height);
  const ox = x + (w - cell * world.maze.width) / 2;
  const oy = mapY + (mapH - cell * world.maze.height) / 2;
  // Unlit parchment stays blank; lit corridors are inked, lit walls hatched dark.
  for (let ty = 0; ty < world.maze.height; ty += 1) {
    for (let tx = 0; tx < world.maze.width; tx += 1) {
      if (!world.explored.has(ty * world.maze.width + tx)) continue;
      ctx.fillStyle = isFloor(world.maze, tx, ty) ? '#fff3cf' : '#6d5836';
      ctx.fillRect(ox + tx * cell, oy + ty * cell, Math.ceil(cell), Math.ceil(cell));
    }
  }
  for (const mark of world.chalk) {
    ctx.fillStyle = '#b3541e';
    ctx.beginPath(); ctx.arc(ox + (mark.x + 0.5) * cell, oy + (mark.y + 0.5) * cell, Math.max(2.4, cell * 0.22), 0, 7); ctx.fill();
  }
  for (const key of world.keys) {
    if (key.taken || !world.explored.has(Math.floor(key.y) * world.maze.width + Math.floor(key.x))) continue;
    ctx.fillStyle = '#c9860a';
    ctx.beginPath(); ctx.arc(ox + key.x * cell, oy + key.y * cell, Math.max(3, cell * 0.3), 0, 7); ctx.fill();
  }
  // Exit star, always marked; a ring shows whether the gate is sealed or open.
  const ex = ox + (world.exit.x + 0.5) * cell, ey = oy + (world.exit.y + 0.5) * cell;
  ctx.strokeStyle = world.gateOpen ? '#1d9e75' : '#b3541e'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(ex, ey, Math.max(8, cell * 0.85), 0, 7); ctx.stroke();
  drawStar(ctx, ex, ey, Math.max(7, cell * 0.7), '#e0a100');
  // Player: a lantern dot with a soft halo.
  const px = ox + world.player.x * cell, py = oy + world.player.y * cell;
  ctx.fillStyle = 'rgba(255,160,40,0.35)';
  ctx.beginPath(); ctx.arc(px, py, Math.max(9, cell * 1.1), 0, 7); ctx.fill();
  ctx.fillStyle = '#d95f02';
  ctx.beginPath(); ctx.arc(px, py, Math.max(3.6, cell * 0.42), 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.restore();
  return { ox, oy, cell };
}

export function drawStar(ctx, cx, cy, r, colour) {
  ctx.save(); ctx.fillStyle = colour; ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { PALETTE };
