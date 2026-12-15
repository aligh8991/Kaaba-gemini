export interface GridPoint {
  col: number;
  row: number;
}

export interface WorldPoint {
  x: number;
  y: number;
}

interface AStarNode {
  col: number;
  row: number;
  g: number;
  h: number;
  f: number;
  parent: AStarNode | null;
}

/**
 * Computes a walkable path on a boolean 2D grid (walkableGrid[row][col]) using A*.
 * Allows diagonal movement only when adjacent cardinal cells are also walkable
 * so the character never cuts through corners of walls or columns.
 */
export function findGridPath(
  walkableGrid: boolean[][],
  start: GridPoint,
  goal: GridPoint
): GridPoint[] {
  const rows = walkableGrid.length;
  const cols = walkableGrid[0]?.length ?? 0;
  if (rows === 0 || cols === 0) return [];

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

  if (!walkableGrid[start.row][start.col] || !walkableGrid[goal.row][goal.col]) {
    return [];
  }

  if (start.col === goal.col && start.row === goal.row) {
    return [{ col: goal.col, row: goal.row }];
  }

  const keyOf = (c: number, r: number): string => `${c},${r}`;
  const heuristic = (c1: number, r1: number, c2: number, r2: number): number =>
    Math.hypot(c2 - c1, r2 - r1);

  const open: AStarNode[] = [
    {
      col: start.col,
      row: start.row,
      g: 0,
      h: heuristic(start.col, start.row, goal.col, goal.row),
      f: heuristic(start.col, start.row, goal.col, goal.row),
      parent: null
    }
  ];

  const closed = new Set<string>();
  const bestG = new Map<string, number>();
  bestG.set(keyOf(start.col, start.row), 0);

  const directions: Array<{ dc: number; dr: number; cost: number }> = [
    { dc: 1, dr: 0, cost: 1 },
    { dc: -1, dr: 0, cost: 1 },
    { dc: 0, dr: 1, cost: 1 },
    { dc: 0, dr: -1, cost: 1 },
    { dc: 1, dr: 1, cost: Math.SQRT2 },
    { dc: -1, dr: 1, cost: Math.SQRT2 },
    { dc: 1, dr: -1, cost: Math.SQRT2 },
    { dc: -1, dr: -1, cost: Math.SQRT2 }
  ];

  while (open.length > 0) {
    open.sort((a, b) => a.f - b.f);
    const current = open.shift()!;
    const currentKey = keyOf(current.col, current.row);

    if (current.col === goal.col && current.row === goal.row) {
      const path: GridPoint[] = [];
      let trace: AStarNode | null = current;
      while (trace) {
        path.push({ col: trace.col, row: trace.row });
        trace = trace.parent;
      }
      path.reverse();
      return path;
    }

    closed.add(currentKey);

    for (const { dc, dr, cost } of directions) {
      const nc = current.col + dc;
      const nr = current.row + dr;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      if (!walkableGrid[nr][nc]) continue;

      // Prevent diagonal corner-cutting
      if (dc !== 0 && dr !== 0) {
        if (!walkableGrid[current.row][nc] || !walkableGrid[nr][current.col]) {
          continue;
        }
      }

      const nKey = keyOf(nc, nr);
      if (closed.has(nKey)) continue;

      const tentativeG = current.g + cost;
      const knownG = bestG.get(nKey);
      if (knownG !== undefined && tentativeG >= knownG) continue;

      bestG.set(nKey, tentativeG);
      const h = heuristic(nc, nr, goal.col, goal.row);
      open.push({
        col: nc,
        row: nr,
        g: tentativeG,
        h,
        f: tentativeG + h,
        parent: current
      });
    }
  }

  return [];
}

export function gridPathToWorldWaypoints(
  path: GridPoint[],
  cellSize: number
): WorldPoint[] {
  return path.slice(1).map((pt) => ({
    x: pt.col * cellSize + cellSize / 2,
    y: pt.row * cellSize + cellSize / 2
  }));
}
