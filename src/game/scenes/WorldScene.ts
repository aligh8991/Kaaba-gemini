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

export interface HudSnapshot {
  isNight: boolean;
  timeLabel: string;
  isCourtyard: boolean;
}

export class WorldScene extends Phaser.Scene {
  private currentRoom: RoomId = 'courtyard';
  private layout!: WorldLayoutData;
  private worldContainer?: Phaser.GameObjects.Container;
  private groundImage?: Phaser.GameObjects.Image;
  private player?: Phaser.GameObjects.Sprite;
  private playerSprites?: { idleKey: string; walkAKey: string; walkBKey: string };
  private targetMarker?: Phaser.GameObjects.Graphics;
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

    const locale = (this.game.registry.get('locale') as LocaleCode | undefined) ?? 'en';
    const appearance =
      (this.game.registry.get('appearance') as CharacterAppearanceConfig | undefined) ??
      DEFAULT_APPEARANCE;

    this.playerSprites = generateCharacterSprites(this, appearance, 'player_world');

    this.setupInputHandlers();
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

  public getHudSnapshot(locale: LocaleCode): HudSnapshot {
    const activeHour = this.useMakkahTime ? getMakkahHourFloat() : this.manualHour;
    const state = computeLightingForHour(activeHour);
    const strings = getStrings(locale);
    const modeTag = this.useMakkahTime ? strings.makkahTimeLabel : strings.manualTimeLabel;
    const phase = locale === 'ar' ? state.phaseLabelAr : state.phaseLabelEn;

    return {
      isNight: state.isNight,
      timeLabel: `${modeTag} ${formatHourClock(activeHour)} • ${phase}`,
      isCourtyard: this.currentRoom === 'courtyard'
    };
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
    this.groundImage = undefined;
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
    this.npcSystem.spawnCrowd(roomId === 'courtyard' ? 24 : 6, this.worldContainer);

    this.applyLighting();
  }

  private createWarmPoolGraphics(x: number, y: number, radius: number): Phaser.GameObjects.Graphics {
    const g = this.add.graphics().setPosition(x, y);
    g.setBlendMode(Phaser.BlendModes.ADD);
    g.fillStyle(0xf59e0b, 0.11);
    g.fillCircle(0, 0, radius);
    g.fillStyle(0xfbbf24, 0.15);
    g.fillCircle(0, 0, Math.round(radius * 0.65));
    g.fillStyle(0xfef08a, 0.2);
    g.fillCircle(0, 0, Math.round(radius * 0.34));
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
          160
        )
      );
    }

    const maqamObs = this.layout.obstacles.find((o) => o.kind === 'maqam_ibrahim');
    if (maqamObs) {
      this.warmLightsContainer.add(
        this.createWarmPoolGraphics(maqamObs.x + maqamObs.w / 2, maqamObs.y + maqamObs.h / 2, 42)
      );
    }

    for (const bldg of this.layout.buildings) {
      this.warmLightsContainer.add(
        this.createWarmPoolGraphics(bldg.doorX, bldg.doorY, 72)
      );
    }

    for (const lamp of this.getCourtyardLampPositions()) {
      this.warmLightsContainer.add(this.createWarmPoolGraphics(lamp.x, lamp.y, 56));
    }
  }

  private getCourtyardLampPositions(): Array<{ x: number; y: number }> {
    return [
      { x: 380, y: 210 },
      { x: 740, y: 210 },
      { x: 250, y: 560 },
      { x: 870, y: 560 },
      { x: 380, y: 900 },
      { x: 740, y: 900 }
    ];
  }

  private buildWarmInteriorLights(roomId: Exclude<RoomId, 'courtyard'>): void {
    if (!this.warmLightsContainer) return;
    for (const st of INTERIOR_STATIONS[roomId]) {
      this.warmLightsContainer.add(this.createWarmPoolGraphics(st.x, st.y, 64));
    }
  }

  /**
   * Builds continuous arched gallery arcades around the stepped/polygonal
   * courtyard perimeter plus minaret towers along the upper gallery like the reference photos.
   */
  private buildColonnadePorticoes(): void {
    if (!this.worldContainer) return;

    const cols = this.layout.obstacles.filter((o) => o.kind === 'column');
    const topCols = cols.filter((c) => c.y < 200).sort((a, b) => a.x - b.x);
    const botCols = cols.filter((c) => c.y > 800).sort((a, b) => a.x - b.x);
    const leftCols = cols.filter((c) => c.x < 200).sort((a, b) => a.y - b.y);
    const rightCols = cols.filter((c) => c.x > 800).sort((a, b) => a.y - b.y);

    const g = this.add.graphics().setDepth(2);

    const drawHorizontalSpan = (
      x1: number,
      x2: number,
      y: number,
      h: number,
      archCount: number
    ) => {
      const spanW = x2 - x1;
      if (spanW <= 8) return;

      g.fillStyle(0x362a1d, 0.22);
      g.fillRect(x1 + 2, y + 4, spanW, h);

      g.fillStyle(0x233552, 1);
      g.fillRect(x1, y, spanW, 5);
      g.fillStyle(0xf2e7d0, 1);
      g.fillRect(x1, y + 5, spanW, h - 7);
      g.fillStyle(0xd4af37, 1);
      g.fillRect(x1, y + 4, spanW, 1);
      g.fillRect(x1, y + h - 2, spanW, 2);

      const bayW = spanW / archCount;
      for (let i = 0; i < archCount; i++) {
        const bx = x1 + i * bayW;
        const archW = Math.max(8, bayW - 6);
        const archX = bx + (bayW - archW) / 2;
        g.fillStyle(0x162238, 1);
        g.fillRoundedRect(archX, y + 7, archW, Math.max(6, h - 10), 4);
        g.lineStyle(1, 0xd4af37, 0.9);
        g.strokeRoundedRect(archX, y + 7, archW, Math.max(6, h - 10), 4);
      }
    };

    const drawVerticalSpan = (
      x: number,
      y1: number,
      y2: number,
      w: number,
      archCount: number
    ) => {
      const spanH = y2 - y1;
      if (spanH <= 8) return;

      g.fillStyle(0x362a1d, 0.22);
      g.fillRect(x + 3, y1 + 3, w, spanH);

      g.fillStyle(0x233552, 1);
      g.fillRect(x, y1, 5, spanH);
      g.fillStyle(0xf2e7d0, 1);
      g.fillRect(x + 5, y1, w - 7, spanH);
      g.fillStyle(0xd4af37, 1);
      g.fillRect(x + 4, y1, 1, spanH);
      g.fillRect(x + w - 2, y1, 2, spanH);

      const bayH = spanH / archCount;
      for (let i = 0; i < archCount; i++) {
        const by = y1 + i * bayH;
        const archH = Math.max(8, bayH - 6);
        const archY = by + (bayH - archH) / 2;
        g.fillStyle(0x162238, 1);
        g.fillRoundedRect(x + 7, archY, Math.max(6, w - 10), archH, 4);
        g.lineStyle(1, 0xd4af37, 0.9);
        g.strokeRoundedRect(x + 7, archY, Math.max(6, w - 10), archH, 4);
      }
    };

    for (let i = 0; i < topCols.length - 1; i++) {
      drawHorizontalSpan(
        topCols[i].x + topCols[i].w,
        topCols[i + 1].x,
        topCols[i].y + 2,
        18,
        2
      );
    }

    for (let i = 0; i < botCols.length - 1; i++) {
      drawHorizontalSpan(
        botCols[i].x + botCols[i].w,
        botCols[i + 1].x,
        botCols[i].y + 2,
        18,
        2
      );
    }

    for (let j = 0; j < leftCols.length - 1; j++) {
      drawVerticalSpan(
        leftCols[j].x + 2,
        leftCols[j].y + leftCols[j].h,
        leftCols[j + 1].y,
        18,
        2
      );
    }

    for (let j = 0; j < rightCols.length - 1; j++) {
      drawVerticalSpan(
        rightCols[j].x + 2,
        rightCols[j].y + rightCols[j].h,
        rightCols[j + 1].y,
        18,
        2
      );
    }

    // Minaret landmarks along the upper arcade wall echoing the reference photos
    for (const mx of [430, 690]) {
      g.fillStyle(0xe8dac2, 1);
      g.fillRect(mx - 6, 12, 12, 50);
      g.fillStyle(0xd4af37, 1);
      g.fillRect(mx - 8, 28, 16, 3);
      g.fillRect(mx - 8, 44, 16, 3);
      g.fillStyle(0x233552, 1);
      g.fillRect(mx - 5, 6, 10, 6);
    }

    this.worldContainer.add(g);
  }

  private buildCourtyardVisuals(locale: LocaleCode): void {
    if (!this.worldContainer) return;

    const kaabaObs = this.layout.obstacles.find((o) => o.kind === 'kaaba');
    const kaabaCx = kaabaObs ? kaabaObs.x + kaabaObs.w / 2 : this.layout.worldWidth / 2;
    const kaabaCy = kaabaObs ? kaabaObs.y + kaabaObs.h / 2 : 476;
    const kaabaW = kaabaObs ? kaabaObs.w : 128;
    const kaabaH = kaabaObs ? kaabaObs.h : 112;

    const groundKey = CourtyardArtGenerator.generateCourtyardGround(
      this,
      this.layout.worldWidth,
      this.layout.worldHeight,
      kaabaCx,
      kaabaCy,
      kaabaW,
      kaabaH
    );
    this.groundImage = this.add.image(0, 0, groundKey).setOrigin(0, 0).setDepth(0);
    this.worldContainer.add(this.groundImage);

    this.buildColonnadePorticoes();

    for (const lamp of this.getCourtyardLampPositions()) {
      const lg = this.add.graphics().setDepth(2);
      lg.fillStyle(0x362a1d, 0.34);
      lg.fillEllipse(lamp.x + 2, lamp.y + 4, 10, 5);
      lg.fillStyle(0x162032, 1);
      lg.fillRect(lamp.x - 2, lamp.y - 3, 4, 6);
      lg.fillStyle(0xfacc15, 1);
      lg.fillRect(lamp.x - 2, lamp.y - 4, 5, 4);
      lg.fillStyle(0xfef08a, 1);
      lg.fillRect(lamp.x - 1, lamp.y - 3, 2, 2);
      this.worldContainer.add(lg);
    }

    for (const obs of this.layout.obstacles) {
      if (obs.kind === 'kaaba') {
        const kaabaKey = CourtyardArtGenerator.generateKaabaTexture(this, obs.w, obs.h);
        this.worldContainer.add(
          this.add
            .image(obs.x + obs.w / 2, obs.y + obs.h / 2, kaabaKey)
            .setOrigin(0.5, 0.5)
            .setDepth(3)
        );
      } else if (obs.kind === 'hijr_ismail') {
        const hijrKey = CourtyardArtGenerator.generateHijrIsmailTexture(this, obs.w, obs.h);
        this.worldContainer.add(
          this.add
            .image(obs.x + obs.w / 2, obs.y + obs.h / 2, hijrKey)
            .setOrigin(0.5, 0.5)
            .setDepth(3)
        );
      } else if (obs.kind === 'maqam_ibrahim') {
        const maqamKey = CourtyardArtGenerator.generateMaqamIbrahimTexture(this, obs.w, obs.h);
        this.worldContainer.add(
          this.add
            .image(obs.x + obs.w / 2, obs.y + obs.h / 2, maqamKey)
            .setOrigin(0.5, 0.5)
            .setDepth(3)
        );
      } else if (obs.kind === 'arcade_wall' || obs.kind === 'column') {
        const g = this.add.graphics().setDepth(2);
        if (obs.kind === 'arcade_wall') {
          g.fillStyle(0x162238, 1);
          g.fillRect(obs.x, obs.y, obs.w, obs.h);
          g.fillStyle(0x283c5e, 1);
          g.fillRect(obs.x, obs.y, obs.w, 12);
          g.lineStyle(1.5, 0xd4af37, 0.9);
          g.strokeRect(obs.x + 1, obs.y + 1, obs.w - 2, obs.h - 2);
        } else {
          g.fillStyle(0x362a1d, 0.32);
          g.fillRect(obs.x + 3, obs.y + 4, obs.w, obs.h);
          g.fillStyle(0xb8a382, 1);
          g.fillRect(obs.x - 2, obs.y + obs.h - 4, obs.w + 4, 4);
          g.fillStyle(0xf2e7d0, 1);
          g.fillRect(obs.x, obs.y + 3, obs.w - 4, obs.h - 7);
          g.fillStyle(0xc8b393, 1);
          g.fillRect(obs.x + obs.w - 4, obs.y + 3, 4, obs.h - 7);
          g.fillStyle(0xfcf6ea, 1);
          g.fillRect(obs.x - 2, obs.y, obs.w + 4, 4);
          g.lineStyle(1, 0x7d6b52, 0.9);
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

      const doorIndicator = this.add.graphics().setDepth(3);
      doorIndicator.lineStyle(1.5, 0xfacc15, 0.85);
      doorIndicator.strokeRoundedRect(bldg.doorX - 16, bldg.doorY - 8, 32, 16, 4);
      this.worldContainer.add(doorIndicator);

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
    this.groundImage = this.add.image(0, 0, roomKey).setOrigin(0, 0).setDepth(0);
    this.worldContainer.add(this.groundImage);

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

    this.npcSystem?.update(delta);
    this.ambientLife?.update(delta);
    this.applyLighting();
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
    this.applyLighting();
    void locale;
  }

  private applyLighting(): void {
    const activeHour = this.useMakkahTime ? getMakkahHourFloat() : this.manualHour;
    const state = computeLightingForHour(activeHour);

    if (this.groundImage) {
      if (state.isNight) {
        this.groundImage.setTint(0x4f6ba8);
      } else if (state.overlayColor === 0xd97706 || state.overlayColor === 0xb45309) {
        this.groundImage.setTint(0xf5cfa0);
      } else {
        this.groundImage.clearTint();
      }
    }

    if (this.warmLightsContainer) {
      this.warmLightsContainer.setAlpha(state.warmGlowAlpha);
    }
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
