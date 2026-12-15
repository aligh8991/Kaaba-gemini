import { WORLD_INTERACTION_STATIONS } from '../../data/worldStationsData';
import { WorldInteractionRecord } from '../../types/project';

export interface WorldObstacle {
  id: string;
  kind: 'kaaba' | 'column' | 'arcade_wall' | 'station_marker';
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WorldLayoutData {
  worldWidth: number;
  worldHeight: number;
  navCellSize: number;
  gridCols: number;
  gridRows: number;
  walkableGrid: boolean[][];
  obstacles: WorldObstacle[];
  stations: WorldInteractionRecord[];
  spawnX: number;
  spawnY: number;
}

/**
 * Scaled Mataf courtyard & surrounding station layout (1 nav cell = 24px).
 * Keeps the central Mataf open around the Kaaba without inserting fictional courtyard buildings.
 */
export function createCourtyardLayout(): WorldLayoutData {
  const worldWidth = 1120;
  const worldHeight = 1120;
  const navCellSize = 24;
  const gridCols = Math.floor(worldWidth / navCellSize);
  const gridRows = Math.floor(worldHeight / navCellSize);

  // Micro-pixel Kaaba centered in upper-middle Mataf area (128x112 = 14,336 pixels)
  const kaabaW = 128;
  const kaabaH = 112;
  const kaabaX = Math.floor(worldWidth / 2 - kaabaW / 2);
  const kaabaY = 376;

  const obstacles: WorldObstacle[] = [
    {
      id: 'kaaba_main',
      kind: 'kaaba',
      x: kaabaX,
      y: kaabaY,
      w: kaabaW,
      h: kaabaH
    },
    // Outer perimeter boundaries
    { id: 'wall_top', kind: 'arcade_wall', x: 0, y: 0, w: worldWidth, h: 72 },
    { id: 'wall_bottom', kind: 'arcade_wall', x: 0, y: worldHeight - 72, w: worldWidth, h: 72 },
    { id: 'wall_left', kind: 'arcade_wall', x: 0, y: 72, w: 72, h: worldHeight - 144 },
    { id: 'wall_right', kind: 'arcade_wall', x: worldWidth - 72, y: 72, w: 72, h: worldHeight - 144 }
  ];

  // Perimeter columns along courtyard edges
  for (let i = 0; i < 6; i++) {
    const cx = 190 + i * 140;
    obstacles.push({
      id: `col_top_${i}`,
      kind: 'column',
      x: cx,
      y: 130,
      w: 22,
      h: 22
    });
    obstacles.push({
      id: `col_bottom_${i}`,
      kind: 'column',
      x: cx,
      y: worldHeight - 152,
      w: 22,
      h: 22
    });
  }

  // Visual markers for educational stations (non-blocking)
  for (const st of WORLD_INTERACTION_STATIONS) {
    obstacles.push({
      id: st.map_object_id,
      kind: 'station_marker',
      x: st.world_x - 18,
      y: st.world_y - 18,
      w: 36,
      h: 36
    });
  }

  const walkableGrid: boolean[][] = [];
  const blockingKinds = new Set<WorldObstacle['kind']>(['kaaba', 'column', 'arcade_wall']);

  for (let r = 0; r < gridRows; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < gridCols; c++) {
      const cellLeft = c * navCellSize;
      const cellTop = r * navCellSize;
      const cellRight = cellLeft + navCellSize;
      const cellBottom = cellTop + navCellSize;

      const blocked = obstacles.some((obs) => {
        if (!blockingKinds.has(obs.kind)) return false;
        return (
          cellLeft < obs.x + obs.w &&
          cellRight > obs.x &&
          cellTop < obs.y + obs.h &&
          cellBottom > obs.y
        );
      });
      row.push(!blocked);
    }
    walkableGrid.push(row);
  }

  return {
    worldWidth,
    worldHeight,
    navCellSize,
    gridCols,
    gridRows,
    walkableGrid,
    obstacles,
    stations: WORLD_INTERACTION_STATIONS,
    spawnX: Math.floor(worldWidth / 2),
    spawnY: 710
  };
}

export function findNearestWalkableCell(
  grid: boolean[][],
  col: number,
  row: number,
  maxRadius = 5
): { col: number; row: number } | null {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;

  for (let rad = 0; rad <= maxRadius; rad++) {
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        const c = col + dc;
        const r = row + dr;
        if (r >= 0 && r < rows && c >= 0 && c < cols && grid[r][c]) {
          return { col: c, row: r };
        }
      }
    }
  }
  return null;
}
