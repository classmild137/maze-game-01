// Maze generation and pathfinding: recursive-backtracker carving, a few braided loops so a
// wrong turn can be escaped at a cost, and breadth-first routes for click-to-move and wraiths.
export const TILE_WALL = 1;
export const TILE_FLOOR = 0;

export function generateMaze(level, random) {
  const width = level.cellsWide * 2 + 1;
  const height = level.cellsHigh * 2 + 1;
  const tiles = new Uint8Array(width * height).fill(TILE_WALL);
  const at = (x, y) => y * width + x;
  const stack = [[1, 1]];
  tiles[at(1, 1)] = TILE_FLOOR;
  const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]];
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const options = dirs.filter(([dx, dy]) => {
      const nx = x + dx, ny = y + dy;
      return nx > 0 && ny > 0 && nx < width - 1 && ny < height - 1 && tiles[at(nx, ny)] === TILE_WALL;
    });
    if (!options.length) { stack.pop(); continue; }
    const [dx, dy] = random.pick(options);
    tiles[at(x + dx / 2, y + dy / 2)] = TILE_FLOOR;
    tiles[at(x + dx, y + dy)] = TILE_FLOOR;
    stack.push([x + dx, y + dy]);
  }
  // Braid: knock through a few walls to make loops — escape routes that cost steps and time.
  let knocked = 0, guard = 0;
  while (knocked < level.loops && guard < 400) {
    guard += 1;
    const x = random.int(1, width - 2), y = random.int(1, height - 2);
    if (tiles[at(x, y)] !== TILE_WALL) continue;
    const horizontal = tiles[at(x - 1, y)] === TILE_FLOOR && tiles[at(x + 1, y)] === TILE_FLOOR;
    const vertical = tiles[at(x, y - 1)] === TILE_FLOOR && tiles[at(x, y + 1)] === TILE_FLOOR;
    if (horizontal !== vertical) { tiles[at(x, y)] = TILE_FLOOR; knocked += 1; }
  }
  return { width, height, tiles };
}

export function isFloor(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.width && y < maze.height && maze.tiles[y * maze.width + x] === TILE_FLOOR;
}
export function floorTiles(maze) {
  const out = [];
  for (let y = 0; y < maze.height; y += 1)
    for (let x = 0; x < maze.width; x += 1)
      if (isFloor(maze, x, y)) out.push({ x, y });
  return out;
}
export function deadEnds(maze) {
  return floorTiles(maze).filter(({ x, y }) =>
    [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => isFloor(maze, x + dx, y + dy)).length === 1);
}

/** Breadth-first route between two tiles; returns tile centres, or [] when unreachable. */
export function findPath(maze, from, to) {
  const key = (x, y) => y * maze.width + x;
  const prev = new Map([[key(from.x, from.y), null]]);
  const queue = [{ x: from.x, y: from.y }];
  for (let head = 0; head < queue.length; head += 1) {
    const cur = queue[head];
    if (cur.x === to.x && cur.y === to.y) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!isFloor(maze, nx, ny) || prev.has(key(nx, ny))) continue;
      prev.set(key(nx, ny), cur);
      queue.push({ x: nx, y: ny });
    }
  }
  if (!prev.has(key(to.x, to.y))) return [];
  const path = [];
  let cur = { x: to.x, y: to.y };
  while (cur) { path.push(cur); cur = prev.get(key(cur.x, cur.y)); }
  return path.reverse();
}

/** Distance (in tiles) from a tile to every floor tile — used to place keys far from spawn. */
export function distanceField(maze, from) {
  const dist = new Map([[from.y * maze.width + from.x, 0]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head += 1) {
    const cur = queue[head], d = dist.get(cur.y * maze.width + cur.x);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy, k = ny * maze.width + nx;
      if (!isFloor(maze, nx, ny) || dist.has(k)) continue;
      dist.set(k, d + 1);
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}
