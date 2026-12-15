// src/game/scenes/WorldScene.ts
import Phaser from 'phaser';
import { getStrings } from '../../i18n/strings';
import {
  CharacterAppearanceConfig,
  LocaleCode,
  WorldInteractionRecord
} from '../../types/project';
import { AmbientAudioSystem } from '../audio/ambientAudioSystem';
import {
  DEFAULT_APPEARANCE,
  generateCharacterSprites
} from '../character/characterAppearance';
import {
  computeLightingForHour,
  formatHourClock,
  getMakkahHourFloat
} from '../environment/dayNightSystem';
import { EventBus, GameEvents } from '../events/EventBus';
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
import { RoamingNpcSystem } from '../npc/npcSystem';

const HUD_FONT =
  '"Inter", "Noto Sans Arabic", system-ui, -apple-system, sans-serif';

export class WorldScene extends Phaser.Scene {
  private layout!: WorldLayoutData;
  private player?: Phaser.GameObjects.Sprite;
  private playerSprites?: { idleKey: string; walkAKey: string; walkBKey: string };
  private targetMarker?: Phaser.GameObjects.Graphics;
  private lightingOverlay?: Phaser.GameObjects.Rectangle;
  private npcSystem?: RoamingNpcSystem;
  public readonly audioSystem = new AmbientAudioSystem();

  private waypoints: WorldPoint[] = [];
  private readonly moveSpeed = 155;
  private walkAnimTimer = 0;
  private walkStepFlag = false;
  private footstepSoundTimer = 0;

  private useMakkahTime = true;
  private manualHour = 12;
  private timeBadgeText?: Phaser.GameObjects.Text;
  private dayNightText?: Phaser.GameObjects.Text;
  private activeNearbyStation: WorldInteractionRecord | null = null;

  private activePointers = new Map<number, { x: number; y: number }>();
  private isPinching = false;
  private lastPinchDistance = 0;
  private pointerDownPos: { x: number; y: number; time: number } | null = null;
  private readonly minZoom = 0.5;
  private readonly maxZoom = 2.2;

  constructor() {
    super({ key: 'WorldScene' });
  }

  public create(): void {
    this.layout = createCourtyardLayout();
    this.waypoints = [];
    this.activePointers.clear();
    this.isPinching = false;
    this.lastPinchDistance = 0;
    this.activeNearbyStation = null;
    this.useMakkahTime = true;
    this.manualHour = getMakkahHourFloat();

    this.input.addPointer(2);

    const { width, height } = this.scale;
    const locale = (this.game.registry.get('locale') as LocaleCode | undefined) ?? 'en';
    const appearance =
      (this.game.registry.get('appearance') as CharacterAppearanceConfig | undefined) ??
      DEFAULT_APPEARANCE;

    this.cameras.main.setBounds(0, 0, this.layout.worldWidth, this.layout.worldHeight);
    this.cameras.main.setZoom(0.85);

    this.drawCourtyardWorld();
    this.targetMarker = this.add.graphics().setDepth(4);

    this.npcSystem = new RoamingNpcSystem(this, this.layout);
    this.npcSystem.spawnCrowd(22);

    this.playerSprites = generateCharacterSprites(this, appearance, 'player_world');
    this.player = this.add
      .sprite(this.layout.spawnX, this.layout.spawnY, this.playerSprites.idleKey)
      .setOrigin(0.5, 0.78)
      .setDepth(5);

    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);

    this.lightingOverlay = this.add
      .rectangle(0, 0, width * 2, height * 2, 0x000000, 0)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(15);
    this.applyLighting(locale);

    this.setupInputHandlers();
    this.createHud(width, height, locale);

    const offToggle = EventBus.on(GameEvents.TOGGLE_DAY_NIGHT, () => {
      const currentLocale =
        (this.game.registry.get('locale') as LocaleCode | undefined) ?? 'en';
      this.toggleDayNight(currentLocale);
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      offToggle();
      this.cleanupInputHandlers();
      this.npcSystem?.destroy();
      this.audioSystem.destroy();
      EventBus.emit(GameEvents.NEARBY_INTERACTION_CHANGED, null);
    });
  }

  private drawCourtyardWorld(): void {
    const g = this.add.graphics().setDepth(0);

    // Marble courtyard floor tiles
    const tileSize = 32;
    for (let y = 0; y < this.layout.worldHeight; y += tileSize) {
      for (let x = 0; x < this.layout.worldWidth; x += tileSize) {
        const even = ((x / tileSize + y / tileSize) | 0) % 2 === 0;
        g.fillStyle(even ? 0xeadcc7 : 0xe0ceb3, 1);
        g.fillRect(x, y, tileSize, tileSize);
      }
    }

    // Subtle circumambulation guide rings around Kaaba center
    const centerX = this.layout.worldWidth / 2;
    const centerY = 432;
    g.lineStyle(1.5, 0xc9a86a, 0.45);
    [130, 195, 260].forEach((r) => g.strokeCircle(centerX, centerY, r));

    // Obstacles & station markers
    for (const obs of this.layout.obstacles) {
      if (obs.kind === 'kaaba') {
        g.fillStyle(0x111827, 1);
        g.fillRect(obs.x, obs.y, obs.w, obs.h);
        g.lineStyle(2, 0xeab308, 0.9);
        g.strokeRect(obs.x, obs.y, obs.w, obs.h);
        // Gold band (Hizam)
        g.fillStyle(0xfacc15, 0.95);
        g.fillRect(obs.x, obs.y + 22, obs.w, 8);
      } else if (obs.kind === 'arcade_wall') {
        g.fillStyle(0x273549, 1);
        g.fillRect(obs.x, obs.y, obs.w, obs.h);
      } else if (obs.kind === 'column') {
        g.fillStyle(0xcab596, 1);
        g.fillRoundedRect(obs.x, obs.y, obs.w, obs.h, 5);
        g.lineStyle(1.5, 0x786752, 0.7);
        g.strokeRoundedRect(obs.x, obs.y, obs.w, obs.h, 5);
      } else if (obs.kind === 'station_marker') {
        g.fillStyle(0x0f172a, 0.88);
        g.fillCircle(obs.x + obs.w / 2, obs.y + obs.h / 2, 18);
        g.lineStyle(2, 0xfacc15, 0.9);
        g.strokeCircle(obs.x + obs.w / 2, obs.y + obs.h / 2, 18);
      }
    }

    // Station labels in world
    const locale = (this.game.registry.get('locale') as LocaleCode | undefined) ?? 'en';
    for (const st of this.layout.stations) {
      const label = locale === 'ar' ? st.display_name_ar : st.display_name_en;
      const txt = this.add
        .text(st.world_x, st.world_y - 28, label, {
          fontFamily: HUD_FONT,
          fontSize: '12px',
          fontStyle: '600',
          color: '#fef08a',
          backgroundColor: 'rgba(11,19,32,0.82)',
          padding: { x: 6, y: 3 }
        })
        .setOrigin(0.5)
        .setDepth(6);
      txt.setResolution(Math.max(2, window.devicePixelRatio || 2));
    }
  }

  public update(_time: number, delta: number): void {
    const dtSeconds = delta / 1000;
    const locale = (this.game.registry.get('locale') as LocaleCode | undefined) ?? 'en';

    this.npcSystem?.update(delta);
    this.applyLighting(locale);
    this.updateNearbyStation();

    if (!this.player || !this.playerSprites) return;

    if (this.waypoints.length === 0) {
      this.player.setTexture(this.playerSprites.idleKey);
      this.walkAnimTimer = 0;
      this.footstepSoundTimer = 0;
      return;
    }

    const next = this.waypoints[0];
    const dx = next.x - this.player.x;
    const dy = next.y - this.player.y;
    const dist = Math.hypot(dx, dy);
    const step = this.moveSpeed * dtSeconds;

    if (dx < -0.5) this.player.setFlipX(true);
    else if (dx > 0.5) this.player.setFlipX(false);

    if (dist <= step || dist < 1.5) {
      this.player.x = next.x;
      this.player.y = next.y;
      this.waypoints.shift();
      if (this.waypoints.length === 0) {
        this.targetMarker?.clear();
        this.player.setTexture(this.playerSprites.idleKey);
      }
    } else {
      this.player.x += (dx / dist) * step;
      this.player.y += (dy / dist) * step;

      this.walkAnimTimer += dtSeconds;
      if (this.walkAnimTimer >= 0.16) {
        this.walkAnimTimer = 0;
        this.walkStepFlag = !this.walkStepFlag;
        this.player.setTexture(
          this.walkStepFlag ? this.playerSprites.walkAKey : this.playerSprites.walkBKey
        );
      }

      this.footstepSoundTimer += dtSeconds;
      if (this.footstepSoundTimer >= 0.32) {
        this.footstepSoundTimer = 0;
        this.audioSystem.playFootstep();
      }
    }
  }

  private updateNearbyStation(): void {
    if (!this.player) return;
    let found: WorldInteractionRecord | null = null;
    for (const st of this.layout.stations) {
      const d = Math.hypot(this.player.x - st.world_x, this.player.y - st.world_y);
      if (d <= st.interaction_radius) {
        found = st;
        break;
      }
    }
    const prevId = this.activeNearbyStation?.id ?? null;
    const nextId = found?.id ?? null;
    if (prevId !== nextId) {
      this.activeNearbyStation = found;
      EventBus.emit(GameEvents.NEARBY_INTERACTION_CHANGED, found);
    }
  }

  public toggleDayNight(locale: LocaleCode): void {
    const activeHour = this.useMakkahTime ? getMakkahHourFloat() : this.manualHour;
    const currentlyNight = computeLightingForHour(activeHour).isNight;
    this.useMakkahTime = false;
    this.manualHour = currentlyNight ? 12.0 : 22.5;
    this.applyLighting(locale);
  }

  private applyLighting(locale: LocaleCode): void {
    const activeHour = this.useMakkahTime ? getMakkahHourFloat() : this.manualHour;
    const state = computeLightingForHour(activeHour);
    const strings = getStrings(locale);

    if (this.lightingOverlay) {
      this.lightingOverlay.setFillStyle(state.overlayColor, state.overlayAlpha);
    }

    if (this.timeBadgeText) {
      const modeTag = this.useMakkahTime ? strings.makkahTimeLabel : strings.manualTimeLabel;
      const phase = locale === 'ar' ? state.phaseLabelAr : state.phaseLabelEn;
      this.timeBadgeText.setText(`${modeTag} ${formatHourClock(activeHour)} • ${phase}`);
    }

    if (this.dayNightText) {
      this.dayNightText.setText(state.isNight ? strings.dayLabel : strings.nightLabel);
    }
  }

  private makeHudLabel(
    x: number,
    y: number,
    text: string,
    fontSize: number,
    color = '#f8fafc'
  ): Phaser.GameObjects.Text {
    const t = this.add
      .text(x, y, text, {
        fontFamily: HUD_FONT,
        fontSize: `${fontSize}px`,
        fontStyle: '600',
        color
      })
      .setOrigin(0.5)
      .setScrollFactor(0);
    t.setResolution(Math.max(2, window.devicePixelRatio || 2));
    return t;
  }

  private createHud(width: number, height: number, locale: LocaleCode): void {
    const strings = getStrings(locale);

    // Top-left MENU button
    const menuW = 92;
    const topH = 44;
    const pad = 12;
    const menuBg = this.add.graphics().setScrollFactor(0).setDepth(20);
    menuBg.fillStyle(0x0b1320, 0.94);
    menuBg.fillRoundedRect(pad, pad, menuW, topH, 10);
    menuBg.lineStyle(1.5, 0xeab308, 0.85);
    menuBg.strokeRoundedRect(pad, pad, menuW, topH, 10);

    this.makeHudLabel(pad + menuW / 2, pad + topH / 2, strings.menuButton, 14, '#facc15').setDepth(21);

    const menuHit = this.add
      .zone(pad + menuW / 2, pad + topH / 2, menuW, topH)
      .setScrollFactor(0)
      .setDepth(22)
      .setInteractive({ useHandCursor: true });

    menuHit.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
    });
    menuHit.on('pointerup', (_p: Phaser.Input.Pointer, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      EventBus.emit(GameEvents.RETURN_MENU);
    });

    // Top-right Day/Night toggle + Makkah clock badge
    const toggleW = 64;
    const badgeW = Math.min(176, Math.max(122, width - pad * 3 - menuW - toggleW));
    const badgeX = width - pad - badgeW;
    const toggleX = badgeX - 6 - toggleW;

    const toggleBg = this.add.graphics().setScrollFactor(0).setDepth(20);
    toggleBg.fillStyle(0x172554, 0.96);
    toggleBg.fillRoundedRect(toggleX, pad, toggleW, topH, 10);
    toggleBg.lineStyle(1.5, 0xfacc15, 0.8);
    toggleBg.strokeRoundedRect(toggleX, pad, toggleW, topH, 10);

    this.dayNightText = this.makeHudLabel(
      toggleX + toggleW / 2,
      pad + topH / 2,
      strings.nightLabel,
      13,
      '#fde047'
    ).setDepth(21);

    const toggleHit = this.add
      .zone(toggleX + toggleW / 2, pad + topH / 2, toggleW, topH)
      .setScrollFactor(0)
      .setDepth(22)
      .setInteractive({ useHandCursor: true });

    toggleHit.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.audioSystem.unlock();
    });
    toggleHit.on('pointerup', (_p: Phaser.Input.Pointer, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.toggleDayNight(locale);
    });

    const badgeBg = this.add.graphics().setScrollFactor(0).setDepth(20);
    badgeBg.fillStyle(0x0b1320, 0.94);
    badgeBg.fillRoundedRect(badgeX, pad, badgeW, topH, 10);
    badgeBg.lineStyle(1.5, 0xeab308, 0.75);
    badgeBg.strokeRoundedRect(badgeX, pad, badgeW, topH, 10);

    this.timeBadgeText = this.makeHudLabel(
      badgeX + badgeW / 2,
      pad + topH / 2,
      '',
      12,
      '#f8fafc'
    ).setDepth(21);
    this.applyLighting(locale);

    // Bottom hint bar
    const hintW = Math.min(390, width - 24);
    const hintH = 38;
    const hintX = (width - hintW) / 2;
    const hintY = height - hintH - 14;

    const hintBg = this.add.graphics().setScrollFactor(0).setDepth(20);
    hintBg.fillStyle(0x0b1320, 0.92);
    hintBg.fillRoundedRect(hintX, hintY, hintW, hintH, 10);
    hintBg.lineStyle(1.5, 0xeab308, 0.55);
    hintBg.strokeRoundedRect(hintX, hintY, hintW, hintH, 10);

    this.makeHudLabel(width / 2, hintY + hintH / 2, strings.worldHint, 12, '#f8fafc').setDepth(21);
  }

  private setupInputHandlers(): void {
    this.input.on('pointerdown', this.handlePointerDown, this);
    this.input.on('pointermove', this.handlePointerMove, this);
    this.input.on('pointerup', this.handlePointerUp, this);
    this.input.on('pointerupoutside', this.handlePointerUp, this);
    this.input.on('wheel', this.handleWheelZoom, this);
  }

  private cleanupInputHandlers(): void {
    this.input.off('pointerdown', this.handlePointerDown, this);
    this.input.off('pointermove', this.handlePointerMove, this);
    this.input.off('pointerup', this.handlePointerUp, this);
    this.input.off('pointerupoutside', this.handlePointerUp, this);
    this.input.off('wheel', this.handleWheelZoom, this);
  }

  private getTwoPointerDistance(): number | null {
    const pts = Array.from(this.activePointers.values());
    if (pts.length < 2) return null;
    return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    this.audioSystem.unlock();
    this.activePointers.set(pointer.id, { x: pointer.x, y: pointer.y });
    const d = this.getTwoPointerDistance();
    if (d !== null) {
      this.isPinching = true;
      this.pointerDownPos = null;
      this.lastPinchDistance = Math.max(1, d);
    } else if (!this.isPinching) {
      this.pointerDownPos = { x: pointer.x, y: pointer.y, time: this.time.now };
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.activePointers.has(pointer.id)) return;
    this.activePointers.set(pointer.id, { x: pointer.x, y: pointer.y });
    const d = this.getTwoPointerDistance();
    if (d !== null) {
      this.isPinching = true;
      this.pointerDownPos = null;
      if (this.lastPinchDistance > 4 && d > 4) {
        const ratio = Phaser.Math.Clamp(d / this.lastPinchDistance, 0.75, 1.35);
        this.cameras.main.setZoom(
          Phaser.Math.Clamp(this.cameras.main.zoom * ratio, this.minZoom, this.maxZoom)
        );
      }
      this.lastPinchDistance = d;
    }
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    const down = this.pointerDownPos;
    this.activePointers.delete(pointer.id);
    const rem = this.getTwoPointerDistance();
    if (rem !== null) {
      this.lastPinchDistance = rem;
      return;
    }
    const wasPinching = this.isPinching;
    this.isPinching = false;
    this.lastPinchDistance = 0;
    this.pointerDownPos = null;

    if (wasPinching || !down || this.activePointers.size > 0) return;
    if (Math.hypot(pointer.x - down.x, pointer.y - down.y) < 18 && this.time.now - down.time < 500) {
      const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.requestMoveToWorldPoint(wp.x, wp.y);
    }
  }

  private handleWheelZoom(
    _pointer: Phaser.Input.Pointer,
    _objs: Phaser.GameObjects.GameObject[],
    _dx: number,
    dy: number
  ): void {
    const step = dy > 0 ? -0.12 : 0.12;
    this.cameras.main.setZoom(
      Phaser.Math.Clamp(this.cameras.main.zoom + step, this.minZoom, this.maxZoom)
    );
  }

  private requestMoveToWorldPoint(targetX: number, targetY: number): void {
    if (!this.player) return;
    const cellSize = this.layout.navCellSize;
    const start = findNearestWalkableCell(
      this.layout.walkableGrid,
      Math.floor(this.player.x / cellSize),
      Math.floor(this.player.y / cellSize),
      4
    );
    const goal = findNearestWalkableCell(
      this.layout.walkableGrid,
      Math.floor(targetX / cellSize),
      Math.floor(targetY / cellSize),
      6
    );
    if (!start || !goal) {
      this.waypoints = [];
      this.targetMarker?.clear();
      return;
    }
    this.waypoints = gridPathToWorldWaypoints(
      findGridPath(this.layout.walkableGrid, start, goal),
      cellSize
    );
    if (this.waypoints.length > 0 && this.targetMarker) {
      const dest = this.waypoints[this.waypoints.length - 1];
      this.targetMarker.clear();
      this.targetMarker.lineStyle(2.5, 0xfacc15, 0.95);
      this.targetMarker.strokeCircle(dest.x, dest.y, 11);
    } else {
      this.targetMarker?.clear();
    }
  }
}
