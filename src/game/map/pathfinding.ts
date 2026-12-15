// src/game/map/pathfinding.ts
export interface GridCell {
  col: number;
  row: number;
}

export interface WorldPoint {
  x: number;
  y: number;
}

export function findGridPath(
  grid: boolean[][],
  start: GridCell,
  goal: GridCell
): GridCell[] {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  if (
    start.row < 0 ||
    start.row >= rows ||
    start.col < 0 ||
    start.col >= cols ||
    goal.row < 0 ||
    goal.row >= rows ||
    goal.col < 0 ||
    goal.col >= cols
  ) {
    return [];
  }
  if (!grid[start.row][start.col] || !grid[goal.row][goal.col]) {
    return [];
  }
  if (start.col === goal.col && start.row === goal.row) {
    return [start];
  }

  const key = (c: number, r: number) => `${c},${r}`;
  const queue: GridCell[] = [start];
  const visited = new Set<string>([key(start.col, start.row)]);
  const parent = new Map<string, GridCell>();

  const dirs: GridCell[] = [
    { col: 1, row: 0 },
    { col: -1, row: 0 },
    { col: 0, row: 1 },
    { col: 0, row: -1 }
  ];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr.col === goal.col && curr.row === goal.row) {
      const path: GridCell[] = [curr];
      let traceKey = key(curr.col, curr.row);
      while (parent.has(traceKey)) {
        const prev = parent.get(traceKey)!;
        path.push(prev);
        traceKey = key(prev.col, prev.row);
      }
      return path.reverse();
    }

    for (const d of dirs) {
      const nc = curr.col + d.col;
      const nr = curr.row + d.row;
      const nKey = key(nc, nr);
      if (
        nc >= 0 &&
        nc < cols &&
        nr >= 0 &&
        nr < rows &&
        grid[nr][nc] &&
        !visited.has(nKey)
      ) {
        visited.add(nKey);
        parent.set(nKey, curr);
        queue.push({ col: nc, row: nr });
      }
    }
  }

  return [];
}

export function gridPathToWorldWaypoints(
  cells: GridCell[],
  cellSize: number
): WorldPoint[] {
  return cells.map((cell) => ({
    x: cell.col * cellSize + cellSize / 2,
    y: cell.row * cellSize + cellSize / 2
  }));
}
