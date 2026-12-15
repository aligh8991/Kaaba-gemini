import Phaser from 'phaser';
import { INTERIOR_STATIONS } from '../../data/worldBuildingsData';
import { getStrings } from '../../i18n/strings';
import {
  CharacterAppearanceConfig,
  LocaleCode,
  NearbyPromptState,
  RoomId
} from '../../types/project';
import { AmbientAudioSystem } from '../audio/ambientAudioSystem';
import { CourtyardArtGenerator } from '../art/courtyardArtGenerator';
import {
  DEFAULT_APPEARANCE,
  generateCharacterSprites
} from '../character/characterAppearance';
import { AmbientLifeSystem } from '../environment/ambientLifeSystem';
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
  createInteriorLayout,
  findNearestWalkableCell,
  WorldLayoutData
} from '../map/worldLayout';
import { RoamingNpcSystem } from '../npc/npcSystem';

const UI_FONT =
  '"Inter", "Noto Sans Arabic", system-ui, -apple-system, BlinkMacSystemFont, sans-serif';

export class WorldScene extends Phaser.Scene {
  private currentRoom: RoomId = 'courtyard';
  private layout!: WorldLayoutData;
  private worldContainer?: Phaser.GameObjects.Container;
  private player?: Phaser.GameObjects.Sprite;
  private playerSprites?: { idleKey: string; walkAKey: string; walkBKey: string };
  private targetMarker?: Phaser.GameObjects.Graphics;
  private lightingOverlay?: Phaser.GameObjects.Rectangle;
  private warmLightsContainer?: Phaser.GameObjects.Container;
  private npcSystem?: RoamingNpcSystem;
  private ambientLife?: AmbientLifeSystem;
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
  private activePrompt: NearbyPromptState | null = null;

  private activePointers = new Map<number, { x: number; y: number }>();
  private isPinching = false;
  private isDraggingPan = false;
  private lastPinchDistance = 0;
  private lastDragScreenPos: { x: number; y: number } | null = null;
  private pointerDownPos: { x: number; y: number; time: number } | null = null;
  private readonly minZoom = 0.5;
  private readonly maxZoom = 2.4;

  constructor() {
    super({ key: 'WorldScene' });
  }

  public create(): void {
    this.currentRoom = 'courtyard';
    this.useMakkahTime = true;
    this.manualHour = getMakkahHourFloat();
    this.input.addPointer(2);

    const { width, height } = this.scale;
    const locale = (this.game.registry.get('locale') as LocaleCode | undefined) ?? 'en';
    const appearance =
      (this.game.registry.get('appearance') as CharacterAppearanceConfig | undefined) ??
      DEFAULT_APPEARANCE;

    this.playerSprites = generateCharacterSprites(this, appearance, 'player_world');

    this.lightingOverlay = this.add
      .rectangle(0, 0, Math.max(width, 1200) * 2, Math.max(height, 1200) * 2, 0x060f26, 0)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(15);

    this.setupInputHandlers();
    this.createHud(width, height, locale);
    this.loadRoom('courtyard', locale);

    const offToggle = EventBus.on(GameEvents.TOGGLE_DAY_NIGHT, () => {
      const currentLocale =
        (this.game.registry.get('locale') as LocaleCode | undefined) ?? 'en';
      this.toggleDayNight(currentLocale);
    });

    const offActivatePrompt = EventBus.on(GameEvents.ACTIVATE_PROMPT, () => {
      const currentLocale =
        (this.game.registry.get('locale') as LocaleCode | undefined) ?? 'en';
      this.activateCurrentPrompt(currentLocale);
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      offToggle();
      offActivatePrompt();
      this.cleanupInputHandlers();
      this.teardownRoom();
      this.audioSystem.destroy();
      EventBus.emit(GameEvents.NEARBY_PROMPT_CHANGED, null);
    });
  }

  private teardownRoom(): void {
    this.waypoints = [];
    this.activePrompt = null;
    this.isDraggingPan = false;
    this.lastDragScreenPos = null;
    EventBus.emit(GameEvents.NEARBY_PROMPT_CHANGED, null);
    this.npcSystem?.destroy();
    this.npcSystem = undefined;
    this.ambientLife?.destroy();
    this.ambientLife = undefined;
    this.warmLightsContainer?.destroy(true);
    this.warmLightsContainer = undefined;
    this.worldContainer?.destroy(true);
    this.worldContainer = undefined;
    this.player = undefined;
    this.targetMarker = undefined;
  }

  public loadRoom(
    roomId: RoomId,
    locale: LocaleCode,
    spawnOverride?: { x: number; y: number }
  ): void {
    this.teardownRoom();
    this.currentRoom = roomId;
    this.layout =
      roomId === 'courtyard' ? createCourtyardLayout() : createInteriorLayout(roomId);

    this.cameras.main.setBounds(0, 0, this.layout.worldWidth, this.layout.worldHeight);
    this.cameras.main.setZoom(roomId === 'courtyard' ? 0.85 : 1.05);

    this.worldContainer = this.add.container(0, 0).setDepth(1);
    this.warmLightsContainer = this.add.container(0, 0).setDepth(14);
    this.targetMarker = this.add.graphics().setDepth(4);
    this.worldContainer.add(this.targetMarker);

    if (roomId === 'courtyard') {
      this.buildCourtyardVisuals(locale);
      this.buildWarmCourtyardLights();
      this.ambientLife = new AmbientLifeSystem(
        this,
        this.layout.worldWidth,
        this.layout.worldHeight
      );
      this.ambientLife.spawnAll(8, 12);
    } else {
      this.buildInteriorVisuals(roomId, locale);
      this.buildWarmInteriorLights(roomId);
    }

    const startX = spawnOverride?.x ?? this.layout.spawnX;
    const startY = spawnOverride?.y ?? this.layout.spawnY;

    this.player = this.add
      .sprite(startX, startY, this.playerSprites!.idleKey)
      .setOrigin(0.5, 0.78)
      .setDepth(5);
    this.worldContainer.add(this.player);

    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);

    this.npcSystem = new RoamingNpcSystem(this, this.layout);
    this.npcSystem.spawnCrowd(roomId === 'courtyard' ? 22 : 6, this.worldContainer);

    this.applyLighting(locale);
  }

  private createWarmPoolGraphics(x: number, y: number, radius: number): Phaser.GameObjects.Graphics {
    const g = this.add.graphics().setPosition(x, y);
    g.setBlendMode(Phaser.BlendModes.ADD);
    g.fillStyle(0xf59e0b, 0.08);
    g.fillCircle(0, 0, radius);
    g.fillStyle(0xfbbf24, 0.11);
    g.fillCircle(0, 0, Math.round(radius * 0.68));
    g.fillStyle(0xfef08a, 0.14);
    g.fillCircle(0, 0, Math.round(radius * 0.38));
    return g;
  }

  private buildWarmCourtyardLights(): void {
    if (!this.warmLightsContainer) return;

    const kaabaObs = this.layout.obstacles.find((o) => o.kind === 'kaaba');
    if (kaabaObs) {
      this.warmLightsContainer.add(
        this.createWarmPoolGraphics(
          kaabaObs.x + kaabaObs.w / 2,
          kaabaObs.y + kaabaObs.h / 2,
          150
        )
      );
    }

    for (const bldg of this.layout.buildings) {
      this.warmLightsContainer.add(
        this.createWarmPoolGraphics(bldg.doorX, bldg.doorY, 64)
      );
    }
  }

  private buildWarmInteriorLights(roomId: Exclude<RoomId, 'courtyard'>): void {
    if (!this.warmLightsContainer) return;
    for (const st of INTERIOR_STATIONS[roomId]) {
      this.warmLightsContainer.add(this.createWarmPoolGraphics(st.x, st.y, 62));
    }
  }

  private buildCourtyardVisuals(locale: LocaleCode): void {
    if (!this.worldContainer) return;

    const kaabaObs = this.layout.obstacles.find((o) => o.kind === 'kaaba');
    const kaabaCx = kaabaObs ? kaabaObs.x + kaabaObs.w / 2 : this.layout.worldWidth / 2;
    const kaabaCy = kaabaObs ? kaabaObs.y + kaabaObs.h / 2 : 432;

    const groundKey = CourtyardArtGenerator.generateCourtyardGround(
      this,
      this.layout.worldWidth,
      this.layout.worldHeight,
      kaabaCx,
      kaabaCy
    );
    this.worldContainer.add(this.add.image(0, 0, groundKey).setOrigin(0, 0).setDepth(0));

    for (const obs of this.layout.obstacles) {
      if (obs.kind === 'kaaba') {
        const kaabaKey = CourtyardArtGenerator.generateKaabaTexture(this, obs.w, obs.h);
        this.worldContainer.add(
          this.add
            .image(obs.x + obs.w / 2, obs.y + obs.h / 2, kaabaKey)
            .setOrigin(0.5, 0.5)
            .setDepth(3)
        );
      } else if (obs.kind === 'arcade_wall' || obs.kind === 'column') {
        const g = this.add.graphics().setDepth(2);
        if (obs.kind === 'arcade_wall') {
          g.fillStyle(0x1b283b, 1);
          g.fillRect(obs.x, obs.y, obs.w, obs.h);
          g.lineStyle(1.5, 0xd4af37, 0.65);
          g.strokeRect(obs.x + 1, obs.y + 1, obs.w - 2, obs.h - 2);
        } else {
          g.fillStyle(0xe2d3ba, 1);
          g.fillRect(obs.x, obs.y, obs.w, obs.h);
          g.lineStyle(1, 0x8a785d, 0.8);
          g.strokeRect(obs.x, obs.y, obs.w, obs.h);
        }
        this.worldContainer.add(g);
      }
    }

    for (const bldg of this.layout.buildings) {
      const texKey = CourtyardArtGenerator.generateCornerBuildingTexture(this, bldg);
      this.worldContainer.add(
        this.add
          .image(bldg.x + bldg.w / 2, bldg.y + bldg.h / 2, texKey)
          .setOrigin(0.5, 0.5)
          .setDepth(3)
      );

      const label = locale === 'ar' ? bldg.name_ar : bldg.name_en;
      const txt = this.add
        .text(bldg.x + bldg.w / 2, bldg.y - 12, label, {
          fontFamily: UI_FONT,
          fontSize: '12px',
          fontStyle: '700',
          color: '#fef08a',
          backgroundColor: 'rgba(6, 15, 38, 0.92)',
          padding: { x: 7, y: 3 }
        })
        .setOrigin(0.5)
        .setDepth(6);
      txt.setResolution(Math.max(2, window.devicePixelRatio || 2));
      this.worldContainer.add(txt);
    }
  }

  private buildInteriorVisuals(
    roomId: Exclude<RoomId, 'courtyard'>,
    locale: LocaleCode
  ): void {
    if (!this.worldContainer) return;

    const stations = INTERIOR_STATIONS[roomId];
    const roomKey = CourtyardArtGenerator.generateInteriorRoomTexture(
      this,
      roomId,
      this.layout.worldWidth,
      this.layout.worldHeight,
      stations,
      this.layout.spawnX,
      this.layout.spawnY + 12
    );
    this.worldContainer.add(this.add.image(0, 0, roomKey).setOrigin(0, 0).setDepth(0));

    for (const st of stations) {
      const label = locale === 'ar' ? st.title_ar : st.title_en;
      const txt = this.add
        .text(st.x, st.y - 30, label, {
          fontFamily: UI_FONT,
          fontSize: '12px',
          fontStyle: '600',
          color: '#fef08a',
          backgroundColor: 'rgba(6, 15, 38, 0.92)',
          padding: { x: 7, y: 3 }
        })
        .setOrigin(0.5)
        .setDepth(6);
      txt.setResolution(Math.max(2, window.devicePixelRatio || 2));
      this.worldContainer.add(txt);
    }

    const strings = getStrings(locale);
    const exitLbl = this.add
      .text(this.layout.spawnX, this.layout.spawnY + 34, strings.exitRoomAction, {
        fontFamily: UI_FONT,
        fontSize: '12px',
        fontStyle: '600',
        color: '#fde047',
        backgroundColor: 'rgba(6, 15, 38, 0.92)',
        padding: { x: 8, y: 3 }
      })
      .setOrigin(0.5)
      .setDepth(6);
    exitLbl.setResolution(Math.max(2, window.devicePixelRatio || 2));
    this.worldContainer.add(exitLbl);
  }

  public update(_time: number, delta: number): void {
    const dtSeconds = delta / 1000;
    const locale = (this.game.registry.get('locale') as LocaleCode | undefined) ?? 'en';

    this.npcSystem?.update(delta);
    this.ambientLife?.update(delta);
    this.applyLighting(locale);
    this.updateNearbyPrompt();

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

  private updateNearbyPrompt(): void {
    if (!this.player) return;
    let nextPrompt: NearbyPromptState | null = null;

    if (this.currentRoom === 'courtyard') {
      for (const bldg of this.layout.buildings) {
        if (Math.hypot(this.player.x - bldg.doorX, this.player.y - bldg.doorY) <= bldg.enterRadius) {
          nextPrompt = {
            kind: 'enter_building',
            title_en: bldg.name_en,
            title_ar: bldg.name_ar,
            targetRoom: bldg.roomId
          };
          break;
        }
      }
    } else {
      const stations = INTERIOR_STATIONS[this.currentRoom];
      for (const st of stations) {
        if (Math.hypot(this.player.x - st.x, this.player.y - st.y) <= st.radius) {
          nextPrompt = {
            kind: 'station',
            title_en: st.title_en,
            title_ar: st.title_ar,
            targetModule: st.module
          };
          break;
        }
      }

      if (
        !nextPrompt &&
        Math.hypot(this.player.x - this.layout.spawnX, this.player.y - this.layout.spawnY) <= 38
      ) {
        nextPrompt = {
          kind: 'exit_room',
          title_en: 'Courtyard',
          title_ar: 'الصحن',
          targetRoom: 'courtyard'
        };
      }
    }

    const prevKey = this.activePrompt
      ? `${this.activePrompt.kind}:${this.activePrompt.title_en}`
      : '';
    const nextKey = nextPrompt ? `${nextPrompt.kind}:${nextPrompt.title_en}` : '';

    if (prevKey !== nextKey) {
      this.activePrompt = nextPrompt;
      EventBus.emit(GameEvents.NEARBY_PROMPT_CHANGED, nextPrompt);
    }
  }

  public activateCurrentPrompt(locale: LocaleCode): void {
    if (!this.activePrompt) return;

    if (this.activePrompt.kind === 'enter_building' && this.activePrompt.targetRoom) {
      this.loadRoom(this.activePrompt.targetRoom, locale);
    } else if (this.activePrompt.kind === 'exit_room') {
      const prevBldg = this.layout.buildings.find((b) => b.roomId === this.currentRoom);
      this.loadRoom(
        'courtyard',
        locale,
        prevBldg ? { x: prevBldg.doorX, y: prevBldg.doorY } : undefined
      );
    } else if (this.activePrompt.kind === 'station' && this.activePrompt.targetModule) {
      EventBus.emit(GameEvents.OPEN_MODULE, this.activePrompt.targetModule);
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
      const alpha =
        this.currentRoom === 'courtyard' ? state.overlayAlpha * 0.65 : state.overlayAlpha * 0.3;
      this.lightingOverlay.setFillStyle(state.overlayColor, alpha);
    }

    if (this.warmLightsContainer) {
      this.warmLightsContainer.setAlpha(state.warmGlowAlpha);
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
        fontFamily: UI_FONT,
        fontSize: `${fontSize}px`,
        fontStyle: '700',
        color
      })
      .setOrigin(0.5)
      .setScrollFactor(0);
    t.setResolution(Math.max(2, window.devicePixelRatio || 2));
    return t;
  }

  private createHud(width: number, height: number, locale: LocaleCode): void {
    const strings = getStrings(locale);

    const pad = 10;
    const topH = 40;
    const menuW = 74;

    const menuBg = this.add.graphics().setScrollFactor(0).setDepth(20);
    menuBg.fillStyle(0x060f26, 0.96);
    menuBg.fillRoundedRect(pad, pad, menuW, topH, 10);
    menuBg.lineStyle(1.5, 0xfacc15, 0.85);
    menuBg.strokeRoundedRect(pad, pad, menuW, topH, 10);

    this.makeHudLabel(pad + menuW / 2, pad + topH / 2, strings.menuButton, 12, '#facc15').setDepth(21);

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

    const toggleW = 54;
    const gap = 6;
    const badgeW = Math.min(186, Math.max(124, width - pad * 3 - menuW - toggleW - gap));
    const badgeX = width - pad - badgeW;
    const toggleX = badgeX - gap - toggleW;

    const toggleBg = this.add.graphics().setScrollFactor(0).setDepth(20);
    toggleBg.fillStyle(0x13264f, 0.96);
    toggleBg.fillRoundedRect(toggleX, pad, toggleW, topH, 10);
    toggleBg.lineStyle(1.5, 0xfacc15, 0.8);
    toggleBg.strokeRoundedRect(toggleX, pad, toggleW, topH, 10);

    this.dayNightText = this.makeHudLabel(
      toggleX + toggleW / 2,
      pad + topH / 2,
      strings.nightLabel,
      11,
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
    badgeBg.fillStyle(0x060f26, 0.96);
    badgeBg.fillRoundedRect(badgeX, pad, badgeW, topH, 10);
    badgeBg.lineStyle(1.5, 0xd4af37, 0.75);
    badgeBg.strokeRoundedRect(badgeX, pad, badgeW, topH, 10);

    this.timeBadgeText = this.makeHudLabel(
      badgeX + badgeW / 2,
      pad + topH / 2,
      '',
      11,
      '#f8fafc'
    ).setDepth(21);
    this.applyLighting(locale);

    const hintW = Math.min(390, width - 24);
    const hintH = 34;
    const hintX = (width - hintW) / 2;
    const hintY = height - hintH - 12;

    const hintBg = this.add.graphics().setScrollFactor(0).setDepth(20);
    hintBg.fillStyle(0x060f26, 0.94);
    hintBg.fillRoundedRect(hintX, hintY, hintW, hintH, 10);
    hintBg.lineStyle(1.5, 0xd4af37, 0.6);
    hintBg.strokeRoundedRect(hintX, hintY, hintW, hintH, 10);

    const hintStr =
      this.currentRoom === 'courtyard' ? strings.courtyardHint : strings.interiorHint;
    this.makeHudLabel(width / 2, hintY + hintH / 2, hintStr, 11, '#f8fafc').setDepth(21);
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
      this.isDraggingPan = false;
      this.pointerDownPos = null;
      this.lastDragScreenPos = null;
      this.lastPinchDistance = Math.max(1, d);
    } else if (!this.isPinching) {
      this.pointerDownPos = { x: pointer.x, y: pointer.y, time: this.time.now };
      this.lastDragScreenPos = { x: pointer.x, y: pointer.y };
      this.isDraggingPan = false;
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.activePointers.has(pointer.id)) return;
    this.activePointers.set(pointer.id, { x: pointer.x, y: pointer.y });
    const d = this.getTwoPointerDistance();

    if (d !== null) {
      this.isPinching = true;
      this.isDraggingPan = false;
      this.pointerDownPos = null;
      this.lastDragScreenPos = null;
      if (this.lastPinchDistance > 4 && d > 4) {
        const ratio = Phaser.Math.Clamp(d / this.lastPinchDistance, 0.75, 1.35);
        this.cameras.main.setZoom(
          Phaser.Math.Clamp(this.cameras.main.zoom * ratio, this.minZoom, this.maxZoom)
        );
      }
      this.lastPinchDistance = d;
      return;
    }

    if (!this.isPinching && this.pointerDownPos && this.lastDragScreenPos) {
      const movedFromStart = Math.hypot(
        pointer.x - this.pointerDownPos.x,
        pointer.y - this.pointerDownPos.y
      );
      if (movedFromStart > 12) {
        this.isDraggingPan = true;
        this.cameras.main.stopFollow();
        const zoom = Math.max(0.25, this.cameras.main.zoom);
        this.cameras.main.scrollX -= (pointer.x - this.lastDragScreenPos.x) / zoom;
        this.cameras.main.scrollY -= (pointer.y - this.lastDragScreenPos.y) / zoom;
      }
      this.lastDragScreenPos = { x: pointer.x, y: pointer.y };
    }
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    const down = this.pointerDownPos;
    const wasDragging = this.isDraggingPan;
    this.activePointers.delete(pointer.id);

    const rem = this.getTwoPointerDistance();
    if (rem !== null) {
      this.lastPinchDistance = rem;
      return;
    }

    const wasPinching = this.isPinching;
    this.isPinching = false;
    this.isDraggingPan = false;
    this.lastPinchDistance = 0;
    this.pointerDownPos = null;
    this.lastDragScreenPos = null;

    if (wasPinching || wasDragging || !down || this.activePointers.size > 0) return;

    if (Math.hypot(pointer.x - down.x, pointer.y - down.y) < 12 && this.time.now - down.time < 500) {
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
    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);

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
