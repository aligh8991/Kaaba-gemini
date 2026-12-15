export interface RectObstacle {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'kaaba' | 'arcade' | 'column' | 'structure';
}

export interface WorldLayoutData {
  worldWidth: number;
  worldHeight: number;
  navCellSize: number;
  gridCols: number;
  gridRows: number;
  spawnX: number;
  spawnY: number;
  kaabaBounds: RectObstacle;
  obstacles: RectObstacle[];
  walkableGrid: boolean[][];
}

/**
 * Defines a continuous micro-pixel courtyard world inspired by Masjid al-Haram's
 * central plaza and surrounding colonnade/arcade perimeter, while generating a
 * fine-grained navigation grid for smooth tap-to-move pathfinding and collisions.
 */
export function createCourtyardLayout(): WorldLayoutData {
  // Large micro-pixel coordinate space so buildings & courtyard can hold rich detail
  const worldWidth = 1440;
  const worldHeight = 1440;
  const navCellSize = 16;

  const kaabaBounds: RectObstacle = {
    id: 'kaaba_main',
    x: 656,
    y: 632,
    w: 128,
    h: 120,
    kind: 'kaaba'
  };

  const obstacles: RectObstacle[] = [
    kaabaBounds,

    // Outer perimeter colonnade / arcade walls (leaving wide courtyard & entry openings)
    // North arcade block (split around central north opening)
    { id: 'arcade_north_w', x: 96, y: 96, w: 520, h: 112, kind: 'arcade' },
    { id: 'arcade_north_e', x: 824, y: 96, w: 520, h: 112, kind: 'arcade' },

    // South arcade block (split around central south opening)
    { id: 'arcade_south_w', x: 96, y: 1232, w: 520, h: 112, kind: 'arcade' },
    { id: 'arcade_south_e', x: 824, y: 1232, w: 520, h: 112, kind: 'arcade' },

    // West arcade block
    { id: 'arcade_west_n', x: 96, y: 208, w: 112, h: 420, kind: 'arcade' },
    { id: 'arcade_west_s', x: 96, y: 812, w: 112, h: 420, kind: 'arcade' },

    // East arcade block
    { id: 'arcade_east_n', x: 1232, y: 208, w: 112, h: 420, kind: 'arcade' },
    { id: 'arcade_east_s', x: 1232, y: 812, w: 112, h: 420, kind: 'arcade' },

    // Corner architectural pavilions / towers (detailed multi-thousand micro-pixel structures)
    { id: 'pavilion_nw', x: 224, y: 224, w: 144, h: 144, kind: 'structure' },
    { id: 'pavilion_ne', x: 1072, y: 224, w: 144, h: 144, kind: 'structure' },
    { id: 'pavilion_sw', x: 224, y: 1072, w: 144, h: 144, kind: 'structure' },
    { id: 'pavilion_se', x: 1072, y: 1072, w: 144, h: 144, kind: 'structure' }
  ];

  // Courtyard colonnade pillars framing the inner open space
  const pillarCoords: Array<[number, number]> = [
    [416, 384],
    [608, 384],
    [816, 384],
    [1008, 384],
    [416, 1024],
    [608, 1024],
    [816, 1024],
    [1008, 1024],
    [416, 592],
    [416, 816],
    [1008, 592],
    [1008, 816]
  ];

  pillarCoords.forEach(([px, py], idx) => {
    obstacles.push({
      id: `col_${idx}`,
      x: px,
      y: py,
      w: 32,
      h: 32,
      kind: 'column'
    });
  });

  const gridCols = Math.floor(worldWidth / navCellSize);
  const gridRows = Math.floor(worldHeight / navCellSize);
  const walkableGrid: boolean[][] = Array.from({ length: gridRows }, () =>
    Array.from({ length: gridCols }, () => true)
  );

  // Player clearance padding so character doesn't clip wall edges
  const pad = 10;

  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) {
      const cellLeft = c * navCellSize;
      const cellTop = r * navCellSize;
      const cellRight = cellLeft + navCellSize;
      const cellBottom = cellTop + navCellSize;

      // Keep a narrow outer margin walkable or blocked at world edge
      if (
        cellLeft < 24 ||
        cellTop < 24 ||
        cellRight > worldWidth - 24 ||
        cellBottom > worldHeight - 24
      ) {
        walkableGrid[r][c] = false;
        continue;
      }

      const blocked = obstacles.some((obs) => {
        return (
          cellRight > obs.x - pad &&
          cellLeft < obs.x + obs.w + pad &&
          cellBottom > obs.y - pad &&
          cellTop < obs.y + obs.h + pad
        );
      });

      if (blocked) {
        walkableGrid[r][c] = false;
      }
    }
  }

  // Spawn south of the Kaaba courtyard on a guaranteed walkable point
  const spawnX = 720;
  const spawnY = 912;
  const spawnCol = Math.floor(spawnX / navCellSize);
  const spawnRow = Math.floor(spawnY / navCellSize);
  if (walkableGrid[spawnRow]?.[spawnCol] !== undefined) {
    walkableGrid[spawnRow][spawnCol] = true;
  }

  return {
    worldWidth,
    worldHeight,
    navCellSize,
    gridCols,
    gridRows,
    spawnX,
    spawnY,
    kaabaBounds,
    obstacles,
    walkableGrid
  };
}

export function findNearestWalkableCell(
  grid: boolean[][],
  startCol: number,
  startRow: number,
  maxRadius = 8
): { col: number; row: number } | null {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;

  const clampedCol = Math.max(0, Math.min(cols - 1, startCol));
  const clampedRow = Math.max(0, Math.min(rows - 1, startRow));

  if (grid[clampedRow]?.[clampedCol]) {
    return { col: clampedCol, row: clampedRow };
  }

  for (let radius = 1; radius <= maxRadius; radius++) {
    let best: { col: number; row: number; dist: number } | null = null;
    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        const r = clampedRow + dr;
        const c = clampedCol + dc;
        if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
        if (!grid[r][c]) continue;
        const dist = Math.hypot(dc, dr);
        if (!best || dist < best.dist) {
          best = { col: c, row: r, dist };
        }
      }
    }
    if (best) {
      return { col: best.col, row: best.row };
    }
  }

  return null;
}
