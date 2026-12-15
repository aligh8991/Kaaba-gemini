import Phaser from 'phaser';
import { getStrings, LocaleCode } from '../../i18n/strings';
import { EventBus, GameEvents } from '../events/EventBus';
import { CourtyardArtGenerator } from '../art/courtyardArtGenerator';
import {
  findGridPath,
  gridPathToWorldWaypoints,
  WorldPoint
} from '../map/pathfinding';
import {
  createCourtyardLayout,
  findNearestWalkableCell,
  WorldLayoutData
} from '../map/worldLayout';

export class WorldScene extends Phaser.Scene {
  private layout!: WorldLayoutData;
  private player?: Phaser.GameObjects.Sprite;
  private targetMarker?: Phaser.GameObjects.Graphics;
  private waypoints: WorldPoint[] = [];
  private readonly moveSpeed = 145;

  // Pinch-to-zoom & pointer tracking state
  private activePointers = new Map<number, { x: number; y: number }>();
  private isPinching = false;
  private lastPinchDistance = 0;
  private pointerDownPos: { x: number; y: number; time: number } | null = null;
  private readonly minZoom = 0.45;
  private readonly maxZoom = 2.2;

  constructor() {
    super({ key: 'WorldScene' });
  }

  public create(): void {
    this.layout = createCourtyardLayout();
    this.waypoints = [];
    this.activePointers.clear();
    this.isPinching = false;

    const { width, height } = this.scale;
    const locale = (this.game.registry.get('locale') as LocaleCode | undefined) ?? 'en';
    const strings = getStrings(locale);

    this.cameras.main.setBounds(0, 0, this.layout.worldWidth, this.layout.worldHeight);
    this.cameras.main.setZoom(0.85);

    // 1. Ground & courtyard micro-pixel layer
    const groundKey = CourtyardArtGenerator.generateCourtyardGround(this, this.layout);
    this.add.image(0, 0, groundKey).setOrigin(0, 0).setDepth(0);

    // 2. Architectural structures, arcades & columns (multi-thousand micro-pixel textures)
    this.layout.obstacles.forEach((obs) => {
      if (obs.kind === 'kaaba') {
        const kaabaKey = CourtyardArtGenerator.generateKaabaTexture(this, obs.w, obs.h);
        this.add
          .image(obs.x + obs.w / 2, obs.y + obs.h / 2, kaabaKey)
          .setOrigin(0.5, 0.5)
          .setDepth(3);
      } else {
        const texKey = `micro_${obs.kind}_${obs.w}x${obs.h}`;
        CourtyardArtGenerator.generateStructureTexture(this, obs.w, obs.h, obs.kind, texKey);
        this.add
          .image(obs.x + obs.w / 2, obs.y + obs.h / 2, texKey)
          .setOrigin(0.5, 0.5)
          .setDepth(obs.kind === 'column' ? 2 : 1);
      }
    });

    // 3. Target destination indicator
    this.targetMarker = this.add.graphics().setDepth(4);

    // 4. Player character
    const playerKey = CourtyardArtGenerator.generatePlayerTexture(this);
    this.player = this.add
      .sprite(this.layout.spawnX, this.layout.spawnY, playerKey)
      .setOrigin(0.5, 0.75)
      .setDepth(5);

    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);

    // 5. Input listeners (tap-to-move + pinch-to-zoom)
    this.setupInputHandlers();

    // 6. Fixed screen-space HUD controls (MENU button + subtle hint)
    this.createHud(width, height, strings.backToMenu, strings.worldHint);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupInputHandlers();
    });
  }

  public update(_time: number, delta: number): void {
    if (!this.player || this.waypoints.length === 0) {
      return;
    }

    const dtSeconds = delta / 1000;
    const next = this.waypoints[0];
    const dx = next.x - this.player.x;
    const dy = next.y - this.player.y;
    const dist = Math.hypot(dx, dy);
    const step = this.moveSpeed * dtSeconds;

    if (dist <= step || dist < 1.5) {
      this.player.x = next.x;
      this.player.y = next.y;
      this.waypoints.shift();
      if (this.waypoints.length === 0) {
        this.targetMarker?.clear();
      }
    } else {
      this.player.x += (dx / dist) * step;
      this.player.y += (dy / dist) * step;
    }
  }

  private setupInputHandlers(): void {
    this.input.on('pointerdown', this.handlePointerDown, this);
    this.input.on('pointermove', this.handlePointerMove, this);
    this.input.on('pointerup', this.handlePointerUp, this);
    this.input.on('wheel', this.handleWheelZoom, this);
  }

  private cleanupInputHandlers(): void {
    this.input.off('pointerdown', this.handlePointerDown, this);
    this.input.off('pointermove', this.handlePointerMove, this);
    this.input.off('pointerup', this.handlePointerUp, this);
    this.input.off('wheel', this.handleWheelZoom, this);
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    this.activePointers.set(pointer.id, { x: pointer.x, y: pointer.y });

    if (this.activePointers.size >= 2) {
      this.isPinching = true;
      this.pointerDownPos = null;
      const pts = Array.from(this.activePointers.values());
      this.lastPinchDistance = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      return;
    }

    if (!this.isPinching) {
      this.pointerDownPos = { x: pointer.x, y: pointer.y, time: this.time.now };
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.activePointers.has(pointer.id)) return;
    this.activePointers.set(pointer.id, { x: pointer.x, y: pointer.y });

    if (this.activePointers.size >= 2) {
      const pts = Array.from(this.activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (this.lastPinchDistance > 4) {
        const scaleFactor = dist / this.lastPinchDistance;
        const currentZoom = this.cameras.main.zoom;
        const nextZoom = Phaser.Math.Clamp(
          currentZoom * scaleFactor,
          this.minZoom,
          this.maxZoom
        );
        this.cameras.main.setZoom(nextZoom);
      }
      this.lastPinchDistance = dist;
    }
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    const downInfo = this.pointerDownPos;
    this.activePointers.delete(pointer.id);

    if (this.activePointers.size < 2) {
      this.isPinching = false;
      this.lastPinchDistance = 0;
    }

    if (this.isPinching || !downInfo || this.activePointers.size > 0) {
      this.pointerDownPos = null;
      return;
    }

    const movedDist = Math.hypot(pointer.x - downInfo.x, pointer.y - downInfo.y);
    const elapsed = this.time.now - downInfo.time;
    this.pointerDownPos = null;

    // Treat quick tap without drag as a movement command
    if (movedDist < 16 && elapsed < 450) {
      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.requestMoveToWorldPoint(worldPt.x, worldPt.y);
    }
  }

  private handleWheelZoom(
    _pointer: Phaser.Input.Pointer,
    _gameObjects: Phaser.GameObjects.GameObject[],
    _dx: number,
    dy: number
  ): void {
    const step = dy > 0 ? -0.1 : 0.1;
    const nextZoom = Phaser.Math.Clamp(
      this.cameras.main.zoom + step,
      this.minZoom,
      this.maxZoom
    );
    this.cameras.main.setZoom(nextZoom);
  }

  private requestMoveToWorldPoint(targetX: number, targetY: number): void {
    if (!this.player) return;

    const cellSize = this.layout.navCellSize;
    const startCol = Math.floor(this.player.x / cellSize);
    const startRow = Math.floor(this.player.y / cellSize);
    const rawGoalCol = Math.floor(targetX / cellSize);
    const rawGoalRow = Math.floor(targetY / cellSize);

    const startCell = findNearestWalkableCell(this.layout.walkableGrid, startCol, startRow, 4);
    const goalCell = findNearestWalkableCell(this.layout.walkableGrid, rawGoalCol, rawGoalRow, 6);

    if (!startCell || !goalCell) {
      this.waypoints = [];
      this.targetMarker?.clear();
      return;
    }

    const gridPath = findGridPath(this.layout.walkableGrid, startCell, goalCell);
    const worldWaypoints = gridPathToWorldWaypoints(gridPath, cellSize);

    // Replace any existing route so player can cancel/reroute at any time
    this.waypoints = worldWaypoints;

    if (this.waypoints.length > 0 && this.targetMarker) {
      const dest = this.waypoints[this.waypoints.length - 1];
      this.targetMarker.clear();
      this.targetMarker.lineStyle(2, 0xd4af37, 0.9);
      this.targetMarker.strokeCircle(dest.x, dest.y, 10);
    } else {
      this.targetMarker?.clear();
    }
  }

  private createHud(
    width: number,
    height: number,
    menuLabel: string,
    hintLabel: string
  ): void {
    const btnW = 112;
    const btnH = 40;
    const btnX = 18;
    const btnY = 18;

    const btnBg = this.add
      .graphics()
      .setScrollFactor(0)
      .setDepth(20);
    btnBg.fillStyle(0x132033, 0.92);
    btnBg.fillRoundedRect(btnX, btnY, btnW, btnH, 10);
    btnBg.lineStyle(1, 0xd4af37, 0.65);
    btnBg.strokeRoundedRect(btnX, btnY, btnW, btnH, 10);

    this.add
      .text(btnX + btnW / 2, btnY + btnH / 2, menuLabel, {
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#e5c158'
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(21);

    const hit = this.add
      .zone(btnX + btnW / 2, btnY + btnH / 2, btnW, btnH)
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(22)
      .setInteractive({ useHandCursor: true });

    hit.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
    });

    hit.on('pointerup', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      EventBus.emit(GameEvents.RETURN_MENU);
      this.scene.start('MenuScene');
    });

    const hintBg = this.add
      .graphics()
      .setScrollFactor(0)
      .setDepth(20);
    const hintW = Math.min(340, width - 36);
    const hintH = 34;
    const hintX = (width - hintW) / 2;
    const hintY = height - hintH - 18;

    hintBg.fillStyle(0x0b1320, 0.82);
    hintBg.fillRoundedRect(hintX, hintY, hintW, hintH, 10);
    hintBg.lineStyle(1, 0xd4af37, 0.35);
    hintBg.strokeRoundedRect(hintX, hintY, hintW, hintH, 10);

    this.add
      .text(width / 2, hintY + hintH / 2, hintLabel, {
        fontSize: '12px',
        color: '#e2e8f0'
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(21);
  }
}
