import Phaser from 'phaser';
import {
  CharacterAppearanceConfig,
  generateCharacterSprites
} from '../character/characterAppearance';
import { findGridPath, gridPathToWorldWaypoints, WorldPoint } from '../map/pathfinding';
import { findNearestWalkableCell, WorldLayoutData } from '../map/worldLayout';

interface RoamingNpcEntity {
  id: string;
  sprite: Phaser.GameObjects.Sprite;
  textures: { idleKey: string; walkAKey: string; walkBKey: string };
  waypoints: WorldPoint[];
  speed: number;
  animTimer: number;
  stepToggle: boolean;
  pauseTimer: number;
}

/**
 * Non-interactive background pilgrims and visitors roaming permitted courtyard paths.
 * Strictly no conversations, menus, quests, or interaction triggers[span_11](start_span)[span_11](end_span)[span_12](start_span)[span_12](end_span)[span_13](start_span)[span_13](end_span).
 */
export class RoamingNpcSystem {
  private npcs: RoamingNpcEntity[] = [];
  private walkableCells: Array<{ col: number; row: number }> = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly layout: WorldLayoutData
  ) {
    this.collectPermittedWalkableCells();
  }

  private collectPermittedWalkableCells(): void {
    const { walkableGrid, gridRows, gridCols, navCellSize } = this.layout;
    const marginCells = 3;
    const minC = marginCells;
    const maxC = Math.max(minC + 1, gridCols - marginCells);
    const minR = marginCells;
    const maxR = Math.max(minR + 1, gridRows - marginCells);

    for (let r = minR; r < maxR; r++) {
      for (let c = minC; c < maxC; c++) {
        if (!walkableGrid[r]?.[c]) continue;
        const wx = c * navCellSize + navCellSize / 2;
        const wy = r * navCellSize + navCellSize / 2;
        if (Math.hypot(wx - this.layout.spawnX, wy - this.layout.spawnY) < 56) {
          continue;
        }
        this.walkableCells.push({ col: c, row: r });
      }
    }
  }

  public spawnCrowd(count = 26): void {
    if (this.walkableCells.length < 2) return;

    const presets: CharacterAppearanceConfig[] = [
      { gender: 'male', skinTone: 'olive', headwear: 'natural', attireDetail: 'classic' },
      { gender: 'female', skinTone: 'tan', headwear: 'natural', attireDetail: 'classic' },
      { gender: 'male', skinTone: 'brown', headwear: 'cap_or_scarf_soft', attireDetail: 'bordered' },
      { gender: 'female', skinTone: 'light', headwear: 'hood_or_shawl_gold', attireDetail: 'layered' },
      { gender: 'male', skinTone: 'light', headwear: 'natural', attireDetail: 'layered' },
      { gender: 'female', skinTone: 'deep', headwear: 'cap_or_scarf_soft', attireDetail: 'classic' },
      { gender: 'male', skinTone: 'tan', headwear: 'hood_or_shawl_gold', attireDetail: 'classic' },
      { gender: 'female', skinTone: 'olive', headwear: 'natural', attireDetail: 'bordered' }
    ];

    for (let i = 0; i < count; i++) {
      const cell = this.pickRandomCell();
      if (!cell) continue;

      const x = cell.col * this.layout.navCellSize + this.layout.navCellSize / 2;
      const y = cell.row * this.layout.navCellSize + this.layout.navCellSize / 2;
      const preset = presets[i % presets.length];
      const textures = generateCharacterSprites(this, preset, `npc_crowd_${i}`);

      const sprite = this.scene.add
        .sprite(x, y, textures.idleKey)
        .setOrigin(0.5, 0.78)
        .setDepth(4);

      const entity: RoamingNpcEntity = {
        id: `npc_${i}`,
        sprite,
        textures,
        waypoints: [],
        speed: 48 + (i % 5) * 11,
        animTimer: (i % 4) * 0.05,
        stepToggle: i % 2 === 0,
        pauseTimer: 0.25 + (i % 4) * 0.35
      };

      this.assignNewDestination(entity);
      this.npcs.push(entity);
    }
  }

  public update(deltaMs: number): void {
    const dt = deltaMs / 1000;

    for (const npc of this.npcs) {
      if (npc.pauseTimer > 0) {
        npc.pauseTimer -= dt;
        npc.sprite.setTexture(npc.textures.idleKey);
        if (npc.pauseTimer <= 0) {
          this.assignNewDestination(npc);
        }
        continue;
      }

      if (npc.waypoints.length === 0) {
        npc.pauseTimer = 0.8 + Math.random() * 1.4;
        npc.sprite.setTexture(npc.textures.idleKey);
        continue;
      }

      const next = npc.waypoints[0];
      const dx = next.x - npc.sprite.x;
      const dy = next.y - npc.sprite.y;
      const dist = Math.hypot(dx, dy);
      const step = npc.speed * dt;

      if (dx < -0.5) npc.sprite.setFlipX(true);
      else if (dx > 0.5) npc.sprite.setFlipX(false);

      if (dist <= step || dist < 1.5) {
        npc.sprite.x = next.x;
        npc.sprite.y = next.y;
        npc.waypoints.shift();
      } else {
        npc.sprite.x += (dx / dist) * step;
        npc.sprite.y += (dy / dist) * step;

        npc.animTimer += dt;
        if (npc.animTimer >= 0.2) {
          npc.animTimer = 0;
          npc.stepToggle = !npc.stepToggle;
          npc.sprite.setTexture(
            npc.stepToggle ? npc.textures.walkAKey : npc.textures.walkBKey
          );
        }
      }
    }
  }

  public destroy(): void {
    for (const npc of this.npcs) {
      npc.sprite.destroy();
    }
    this.npcs = [];
  }

  private pickRandomCell(): { col: number; row: number } | null {
    if (this.walkableCells.length === 0) return null;
    const idx = Math.floor(Math.random() * this.walkableCells.length);
    return this.walkableCells[idx];
  }

  private assignNewDestination(npc: RoamingNpcEntity): void {
    const cellSize = this.layout.navCellSize;
    const startCol = Math.floor(npc.sprite.x / cellSize);
    const startRow = Math.floor(npc.sprite.y / cellSize);
    const start = findNearestWalkableCell(this.layout.walkableGrid, startCol, startRow, 3);
    const goal = this.pickRandomCell();

    if (!start || !goal) {
      npc.waypoints = [];
      return;
    }

    const path = findGridPath(this.layout.walkableGrid, start, goal);
    npc.waypoints = gridPathToWorldWaypoints(path.slice(0, 32), cellSize);
  }
}
