import { CORNER_BUILDINGS, INTERIOR_STATIONS } from '../../data/worldBuildingsData';
import { CornerBuildingDef, RoomId } from '../../types/project';

export interface WorldObstacle {
  id: string;
  kind:
    | 'kaaba'
    | 'hijr_ismail'
    | 'maqam_ibrahim'
    | 'column'
    | 'arcade_wall'
    | 'corner_building'
    | 'interior_wall'
    | 'station_desk'
    | 'interior_prop';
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
  buildings: CornerBuildingDef[];
  spawnX: number;
  spawnY: number;
}

function buildWalkableGrid(
  worldWidth: number,
  worldHeight: number,
  cellSize: number,
  obstacles: WorldObstacle[]
): { gridCols: number; gridRows: number; walkableGrid: boolean[][] } {
  const gridCols = Math.floor(worldWidth / cellSize);
  const gridRows = Math.floor(worldHeight / cellSize);
  const walkableGrid: boolean[][] = [];

  for (let r = 0; r < gridRows; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < gridCols; c++) {
      const left = c * cellSize;
      const top = r * cellSize;
      const right = left + cellSize;
      const bottom = top + cellSize;

      const blocked = obstacles.some(
        (obs) =>
          left < obs.x + obs.w &&
          right > obs.x &&
          top < obs.y + obs.h &&
          bottom > obs.y
      );
      row.push(!blocked);
    }
    walkableGrid.push(row);
  }

  return { gridCols, gridRows, walkableGrid };
}

export function createCourtyardLayout(): WorldLayoutData {
  const worldWidth = 1120;
  const worldHeight = 1120;
  const navCellSize = 24;

  const kaabaW = 128;
  const kaabaH = 112;
  const kaabaX = Math.floor(worldWidth / 2 - kaabaW / 2);
  const kaabaY = 420;

  const hijrX = kaabaX - 24;
  const hijrY = kaabaY + 14;
  const hijrW = 22;
  const hijrH = 84;

  const maqamX = kaabaX + kaabaW + 34;
  const maqamY = kaabaY + 42;
  const maqamW = 24;
  const maqamH = 26;

  const obstacles: WorldObstacle[] = [
    {
      id: 'kaaba_main',
      kind: 'kaaba',
      x: kaabaX,
      y: kaabaY,
      w: kaabaW,
      h: kaabaH
    },
    {
      id: 'hijr_ismail_wall',
      kind: 'hijr_ismail',
      x: hijrX,
      y: hijrY,
      w: hijrW,
      h: hijrH
    },
    {
      id: 'maqam_ibrahim_enclosure',
      kind: 'maqam_ibrahim',
      x: maqamX,
      y: maqamY,
      w: maqamW,
      h: maqamH
    },
    { id: 'wall_top', kind: 'arcade_wall', x: 0, y: 0, w: worldWidth, h: 64 },
    { id: 'wall_bottom', kind: 'arcade_wall', x: 0, y: worldHeight - 64, w: worldWidth, h: 64 },
    { id: 'wall_left', kind: 'arcade_wall', x: 0, y: 64, w: 64, h: worldHeight - 128 },
    { id: 'wall_right', kind: 'arcade_wall', x: worldWidth - 64, y: 64, w: 64, h: worldHeight - 128 }
  ];

  for (const bldg of CORNER_BUILDINGS) {
    obstacles.push({
      id: bldg.id,
      kind: 'corner_building',
      x: bldg.x,
      y: bldg.y,
      w: bldg.w,
      h: bldg.h
    });
  }

  // Stepped/octagonal-feel gallery piers that open up the central Mataf plaza
  // like the wide rounded/polygonal courtyard in the reference photos
  for (let i = 0; i < 4; i++) {
    const cx = 336 + i * 136;
    const isOuter = i === 0 || i === 3;
    const topY = isOuter ? 128 : 96;
    const botY = isOuter ? worldHeight - 150 : worldHeight - 118;
    obstacles.push({ id: `col_t_${i}`, kind: 'column', x: cx, y: topY, w: 22, h: 22 });
    obstacles.push({ id: `col_b_${i}`, kind: 'column', x: cx, y: botY, w: 22, h: 22 });
  }

  for (let j = 0; j < 3; j++) {
    const cy = 360 + j * 140;
    const isMiddle = j === 1;
    const leftX = isMiddle ? 96 : 128;
    const rightX = isMiddle ? worldWidth - 118 : worldWidth - 150;
    obstacles.push({ id: `col_l_${j}`, kind: 'column', x: leftX, y: cy, w: 22, h: 22 });
    obstacles.push({ id: `col_r_${j}`, kind: 'column', x: rightX, y: cy, w: 22, h: 22 });
  }

  const { gridCols, gridRows, walkableGrid } = buildWalkableGrid(
    worldWidth,
    worldHeight,
    navCellSize,
    obstacles
  );

  return {
    worldWidth,
    worldHeight,
    navCellSize,
    gridCols,
    gridRows,
    walkableGrid,
    obstacles,
    buildings: CORNER_BUILDINGS,
    spawnX: Math.floor(worldWidth / 2),
    spawnY: 770
  };
}

export function createInteriorLayout(roomId: Exclude<RoomId, 'courtyard'>): WorldLayoutData {
  const worldWidth = 768;
  const worldHeight = 528;
  const navCellSize = 24;
  const wallT = 48;

  const obstacles: WorldObstacle[] = [
    { id: 'room_top', kind: 'interior_wall', x: 0, y: 0, w: worldWidth, h: wallT },
    { id: 'room_bottom', kind: 'interior_wall', x: 0, y: worldHeight - wallT, w: worldWidth, h: wallT },
    { id: 'room_left', kind: 'interior_wall', x: 0, y: 0, w: wallT, h: worldHeight },
    { id: 'room_right', kind: 'interior_wall', x: worldWidth - wallT, y: 0, w: wallT, h: worldHeight }
  ];

  for (const st of INTERIOR_STATIONS[roomId]) {
    obstacles.push({
      id: st.id,
      kind: 'station_desk',
      x: st.x - 22,
      y: st.y - 16,
      w: 44,
      h: 32
    });
  }

  if (roomId === 'quran_center') {
    obstacles.push(
      { id: 'qc_bench_l1', kind: 'interior_prop', x: 96, y: 276, w: 84, h: 24 },
      { id: 'qc_bench_l2', kind: 'interior_prop', x: 96, y: 348, w: 84, h: 24 },
      { id: 'qc_bench_r1', kind: 'interior_prop', x: 588, y: 276, w: 84, h: 24 },
      { id: 'qc_bench_r2', kind: 'interior_prop', x: 588, y: 348, w: 84, h: 24 }
    );
  } else if (roomId === 'library') {
    obstacles.push(
      { id: 'lib_shelf_l', kind: 'interior_prop', x: 96, y: 288, w: 120, h: 28 },
      { id: 'lib_shelf_r', kind: 'interior_prop', x: 552, y: 288, w: 120, h: 28 },
      { id: 'lib_table_mid', kind: 'interior_prop', x: 324, y: 292, w: 120, h: 48 }
    );
  } else if (roomId === 'prayer_hall') {
    obstacles.push(
      { id: 'ph_col_l', kind: 'interior_prop', x: 144, y: 288, w: 24, h: 24 },
      { id: 'ph_col_r', kind: 'interior_prop', x: 600, y: 288, w: 24, h: 24 }
    );
  } else if (roomId === 'history_hall') {
    obstacles.push(
      { id: 'hh_case_l1', kind: 'interior_prop', x: 108, y: 288, w: 72, h: 36 },
      { id: 'hh_case_r1', kind: 'interior_prop', x: 588, y: 288, w: 72, h: 36 },
      { id: 'hh_case_mid', kind: 'interior_prop', x: 348, y: 288, w: 72, h: 36 }
    );
  }

  const { gridCols, gridRows, walkableGrid } = buildWalkableGrid(
    worldWidth,
    worldHeight,
    navCellSize,
    obstacles
  );

  return {
    worldWidth,
    worldHeight,
    navCellSize,
    gridCols,
    gridRows,
    walkableGrid,
    obstacles,
    buildings: CORNER_BUILDINGS,
    spawnX: Math.floor(worldWidth / 2),
    spawnY: worldHeight - wallT - 36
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
