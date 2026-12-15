import Phaser from 'phaser';
import { getStrings, LocaleCode } from '../../i18n/strings';
import { EventBus, GameEvents } from '../events/EventBus';
import { CourtyardArtGenerator } from '../art/courtyardArtGenerator';
import {
  CharacterAppearanceConfig,
  DEFAULT_APPEARANCE,
  generateCharacterSprites
} from '../character/characterAppearance';
import { RoamingNpcSystem } from '../npc/npcSystem';
import { AmbientLifeSystem } from '../environment/ambientLifeSystem';
import {
  computeLightingForHour,
  formatHourClock,
  getMakkahHourFloat
} from '../environment/dayNightSystem';
import { AmbientAudioSystem, AudioCategoryId } from '../audio/ambientAudioSystem';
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

const UI_FONT = '"Segoe UI", Roboto, "Noto Sans Arabic", "Noto Naskh Arabic", Arial, sans-serif';

export class WorldScene extends Phaser.Scene {
  private layout!: WorldLayoutData;
  private player?: Phaser.GameObjects.Sprite;
  private playerSprites?: { idleKey: string; walkAKey: string; walkBKey: string };
  private targetMarker?: Phaser.GameObjects.Graphics;
  private lightingOverlay?: Phaser.GameObjects.Rectangle;
  private npcSystem?: RoamingNpcSystem;
  private ambientLife?: AmbientLifeSystem;
  private audioSystem = new AmbientAudioSystem();

  private waypoints: WorldPoint[] = [];
  private readonly moveSpeed = 150;
  private walkAnimTimer = 0;
  private walkStepFlag = false;
  private footstepSoundTimer = 0;

  // Makkah time vs manual toggle
  private useMakkahTime = true;
  private manualHour = 12;
  private timeBadgeText?: Phaser.GameObjects.Text;
  private panelContainer?: Phaser.GameObjects.Container;
  private panelOpen = false;

  // Pinch-to-zoom & pointer tracking state
  private activePointers = new Map<number, { x: number; y: number }>();
  private isPinching = false;
  private lastPinchDistance = 0;
  private pointerDownPos: { x: number; y: number; time: number } | null = null;
  private readonly minZoom = 0.4;
  private readonly maxZoom = 2.5;

  constructor() {
    super({ key: 'WorldScene' });
  }

  public create(): void {
    this.layout = createCourtyardLayout();
    this.waypoints = [];
    this.activePointers.clear();
    this.isPinching = false;
    this.lastPinchDistance = 0;
    this.panelOpen = false;
    this.useMakkahTime = true;
    this.manualHour = getMakkahHourFloat();

    // Ensure multi-touch pointers are available on mobile browsers
    this.input.addPointer(2);

    const { width, height } = this.scale;
    const locale = (this.game.registry.get('locale') as LocaleCode | undefined) ?? 'en';
    const strings = getStrings(locale);
    const appearance =
      (this.game.registry.get('appearance') as CharacterAppearanceConfig | undefined) ??
      DEFAULT_APPEARANCE;

    this.cameras.main.setBounds(0, 0, this.layout.worldWidth, this.layout.worldHeight);
    this.cameras.main.setZoom(0.85);

    // 1. Ground & courtyard micro-pixel layer
    const groundKey = CourtyardArtGenerator.generateCourtyardGround(this, this.layout);
    this.add.image(0, 0, groundKey).setOrigin(0, 0).setDepth(0);

    // 2. Architectural structures, arcades & columns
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

    // 4. Non-interactive roaming NPCs (increased crowd)
    this.npcSystem = new RoamingNpcSystem(this, this.layout);
    this.npcSystem.spawnCrowd(26);

    // 5. Living environment (birds, butterflies, bees, courtyard glow)
    this.ambientLife = new AmbientLifeSystem(this, this.layout);
    this.ambientLife.spawnAll();

    // 6. Player character with selected appearance
    this.playerSprites = generateCharacterSprites(this, appearance, 'player_world');
    this.player = this.add
      .sprite(this.layout.spawnX, this.layout.spawnY, this.playerSprites.idleKey)
      .setOrigin(0.5, 0.78)
      .setDepth(5);

    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);

    // 7. Day/night atmospheric lighting overlay
    this.lightingOverlay = this.add
      .rectangle(0, 0, this.layout.worldWidth, this.layout.worldHeight, 0x000000, 0)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setSize(width * 2, height * 2)
      .setDepth(15);
    this.applyLighting(locale);

    // 8. Input listeners & HUD
    this.setupInputHandlers();
    this.createHud(width, height, locale, strings.backToMenu, strings.worldHint);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupInputHandlers();
      this.npcSystem?.destroy();
      this.ambientLife?.destroy();
      this.audioSystem.destroy();
    });
  }

  public update(_time: number, delta: number): void {
    const dtSeconds = delta / 1000;
    const locale = (this.game.registry.get('locale') as LocaleCode | undefined) ?? 'en';

    this.npcSystem?.update(delta);
    this.ambientLife?.update(delta);
    this.applyLighting(locale);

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

  private applyLighting(locale: LocaleCode): void {
    const activeHour = this.useMakkahTime ? getMakkahHourFloat() : this.manualHour;
    const state = computeLightingForHour(activeHour);

    if (this.lightingOverlay) {
      this.lightingOverlay.setFillStyle(state.overlayColor, state.overlayAlpha);
    }

    if (this.timeBadgeText) {
      const modeTag = this.useMakkahTime
        ? locale === 'ar'
          ? 'مكة'
          : 'Makkah'
        : locale === 'ar'
          ? 'يدوي'
          : 'Manual';
      const phase = locale === 'ar' ? state.phaseLabelAr : state.phaseLabelEn;
      this.timeBadgeText.setText(`${modeTag} ${formatHourClock(activeHour)} • ${phase}`);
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
    const entries = Array.from(this.activePointers.values());
    if (entries.length < 2) return null;
    return Math.hypot(entries[1].x - entries[0].x, entries[1].y - entries[0].y);
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    this.audioSystem.unlock();
    this.activePointers.set(pointer.id, { x: pointer.x, y: pointer.y });

    const pinchDist = this.getTwoPointerDistance();
    if (pinchDist !== null) {
      this.isPinching = true;
      this.pointerDownPos = null;
      this.lastPinchDistance = Math.max(1, pinchDist);
      return;
    }

    if (!this.isPinching) {
      this.pointerDownPos = { x: pointer.x, y: pointer.y, time: this.time.now };
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.activePointers.has(pointer.id)) return;
    this.activePointers.set(pointer.id, { x: pointer.x, y: pointer.y });

    const pinchDist = this.getTwoPointerDistance();
    if (pinchDist !== null) {
      this.isPinching = true;
      this.pointerDownPos = null;

      if (this.lastPinchDistance > 4 && pinchDist > 4) {
        const ratio = pinchDist / this.lastPinchDistance;
        const clampedRatio = Phaser.Math.Clamp(ratio, 0.75, 1.35);
        const nextZoom = Phaser.Math.Clamp(
          this.cameras.main.zoom * clampedRatio,
          this.minZoom,
          this.maxZoom
        );
        this.cameras.main.setZoom(nextZoom);
      }
      this.lastPinchDistance = pinchDist;
    }
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    const downInfo = this.pointerDownPos;
    this.activePointers.delete(pointer.id);

    const remainingDist = this.getTwoPointerDistance();
    if (remainingDist !== null) {
      this.lastPinchDistance = remainingDist;
      return;
    }

    const wasPinching = this.isPinching;
    this.isPinching = false;
    this.lastPinchDistance = 0;

    if (wasPinching || !downInfo || this.activePointers.size > 0 || this.panelOpen) {
      this.pointerDownPos = null;
      return;
    }

    const movedDist = Math.hypot(pointer.x - downInfo.x, pointer.y - downInfo.y);
    const elapsed = this.time.now - downInfo.time;
    this.pointerDownPos = null;

    if (movedDist < 18 && elapsed < 500) {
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
    const step = dy > 0 ? -0.12 : 0.12;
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
    this.waypoints = gridPathToWorldWaypoints(gridPath, cellSize);

    if (this.waypoints.length > 0 && this.targetMarker) {
      const dest = this.waypoints[this.waypoints.length - 1];
      this.targetMarker.clear();
      this.targetMarker.lineStyle(2.5, 0xfacc15, 0.95);
      this.targetMarker.strokeCircle(dest.x, dest.y, 11);
    } else {
      this.targetMarker?.clear();
    }
  }

  private createHud(
    width: number,
    height: number,
    locale: LocaleCode,
    menuLabel: string,
    hintLabel: string
  ): void {
    const strings = getStrings(locale);

    // Top-left MENU button
    const btnW = 104;
    const btnH = 42;
    const btnX = 14;
    const btnY = 14;

    const btnBg = this.add.graphics().setScrollFactor(0).setDepth(20);
    btnBg.fillStyle(0x0f172a, 0.95);
    btnBg.fillRoundedRect(btnX, btnY, btnW, btnH, 9);
    btnBg.lineStyle(1.5, 0xfacc15, 0.8);
    btnBg.strokeRoundedRect(btnX, btnY, btnW, btnH, 9);

    this.add
      .text(btnX + btnW / 2, btnY + btnH / 2, menuLabel, {
        fontFamily: UI_FONT,
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#facc15',
        stroke: '#000000',
        strokeThickness: 2
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(21);

    const menuHit = this.add
      .zone(btnX + btnW / 2, btnY + btnH / 2, btnW, btnH)
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(22)
      .setInteractive({ useHandCursor: true });

    menuHit.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
    });
    menuHit.on('pointerup', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      EventBus.emit(GameEvents.RETURN_MENU);
      this.scene.start('MenuScene');
    });

    // Top-right Time & Audio drawer toggle button
    const ctrlW = 192;
    const ctrlH = 42;
    const ctrlX = width - ctrlW - 14;
    const ctrlY = 14;

    const ctrlBg = this.add.graphics().setScrollFactor(0).setDepth(20);
    ctrlBg.fillStyle(0x0f172a, 0.95);
    ctrlBg.fillRoundedRect(ctrlX, ctrlY, ctrlW, ctrlH, 9);
    ctrlBg.lineStyle(1.5, 0xfacc15, 0.7);
    ctrlBg.strokeRoundedRect(ctrlX, ctrlY, ctrlW, ctrlH, 9);

    this.timeBadgeText = this.add
      .text(ctrlX + ctrlW / 2, ctrlY + ctrlH / 2, '', {
        fontFamily: UI_FONT,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 2
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(21);
    this.applyLighting(locale);

    const ctrlHit = this.add
      .zone(ctrlX + ctrlW / 2, ctrlY + ctrlH / 2, ctrlW, ctrlH)
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(22)
      .setInteractive({ useHandCursor: true });

    ctrlHit.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.audioSystem.unlock();
    });
    ctrlHit.on('pointerup', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.panelOpen = !this.panelOpen;
      this.rebuildControlPanel(width, locale, strings);
    });

    // Bottom hint banner
    const hintBg = this.add.graphics().setScrollFactor(0).setDepth(20);
    const hintW = Math.min(390, width - 28);
    const hintH = 38;
    const hintX = (width - hintW) / 2;
    const hintY = height - hintH - 14;

    hintBg.fillStyle(0x0f172a, 0.92);
    hintBg.fillRoundedRect(hintX, hintY, hintW, hintH, 9);
    hintBg.lineStyle(1.5, 0xfacc15, 0.5);
    hintBg.strokeRoundedRect(hintX, hintY, hintW, hintH, 9);

    this.add
      .text(width / 2, hintY + hintH / 2, hintLabel, {
        fontFamily: UI_FONT,
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#f8fafc',
        stroke: '#000000',
        strokeThickness: 2
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(21);
  }

  private rebuildControlPanel(
    width: number,
    locale: LocaleCode,
    strings: ReturnType<typeof getStrings>
  ): void {
    this.panelContainer?.destroy(true);
    this.panelContainer = undefined;

    if (!this.panelOpen) return;

    const pw = Math.min(400, width - 24);
    const ph = 340;
    const px = (width - pw) / 2;
    const py = 66;

    const container = this.add.container(0, 0).setScrollFactor(0).setDepth(25);
    const bg = this.add.graphics();
    bg.fillStyle(0x0f172a, 0.98);
    bg.fillRoundedRect(px, py, pw, ph, 14);
    bg.lineStyle(2, 0xfacc15, 0.8);
    bg.strokeRoundedRect(px, py, pw, ph, 14);
    container.add(bg);

    const blocker = this.add.zone(px + pw / 2, py + ph / 2, pw, ph).setInteractive();
    blocker.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.audioSystem.unlock();
    });
    blocker.on('pointerup', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
    });
    container.add(blocker);

    container.add(
      this.add
        .text(px + pw / 2, py + 22, strings.audioPanelTitle, {
          fontFamily: UI_FONT,
          fontSize: '16px',
          fontStyle: 'bold',
          color: '#facc15',
          stroke: '#000000',
          strokeThickness: 2
        })
        .setOrigin(0.5)
    );

    // Time mode toggle
    const modeBtnW = 152;
    const modeBtnH = 34;
    const modeBtnX = px + 14;
    const modeBtnY = py + 46;

    const modeBg = this.add.graphics();
    modeBg.fillStyle(0x1e314d, 1);
    modeBg.fillRoundedRect(modeBtnX, modeBtnY, modeBtnW, modeBtnH, 8);
    modeBg.lineStyle(1.5, 0xfacc15, 0.6);
    modeBg.strokeRoundedRect(modeBtnX, modeBtnY, modeBtnW, modeBtnH, 8);
    container.add(modeBg);

    container.add(
      this.add
        .text(
          modeBtnX + modeBtnW / 2,
          modeBtnY + modeBtnH / 2,
          this.useMakkahTime ? strings.makkahTimeMode : strings.manualTimeMode,
          { fontFamily: UI_FONT, fontSize: '13px', fontStyle: 'bold', color: '#ffffff' }
        )
        .setOrigin(0.5)
    );

    const modeHit = this.add
      .zone(modeBtnX + modeBtnW / 2, modeBtnY + modeBtnH / 2, modeBtnW, modeBtnH)
      .setInteractive();
    modeHit.on('pointerup', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.useMakkahTime = !this.useMakkahTime;
      if (this.useMakkahTime) {
        this.manualHour = getMakkahHourFloat();
      }
      this.applyLighting(locale);
      this.rebuildControlPanel(width, locale, strings);
    });
    container.add(modeHit);

    // Step manual hour (+3h)
    const stepBtnW = 166;
    const stepBtnH = 34;
    const stepBtnX = px + pw - stepBtnW - 14;
    const stepBtnY = py + 46;

    const stepBg = this.add.graphics();
    stepBg.fillStyle(this.useMakkahTime ? 0x1e293b : 0xfacc15, 1);
    stepBg.fillRoundedRect(stepBtnX, stepBtnY, stepBtnW, stepBtnH, 8);
    container.add(stepBg);

    container.add(
      this.add
        .text(
          stepBtnX + stepBtnW / 2,
          stepBtnY + stepBtnH / 2,
          locale === 'ar' ? '+3 ساعات (يدوي)' : '+3h Manual Hour',
          {
            fontFamily: UI_FONT,
            fontSize: '13px',
            fontStyle: 'bold',
            color: this.useMakkahTime ? '#94a3b8' : '#0b1320'
          }
        )
        .setOrigin(0.5)
    );

    const stepHit = this.add
      .zone(stepBtnX + stepBtnW / 2, stepBtnY + stepBtnH / 2, stepBtnW, stepBtnH)
      .setInteractive();
    stepHit.on('pointerup', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.useMakkahTime = false;
      this.manualHour = (this.manualHour + 3) % 24;
      this.applyLighting(locale);
      this.rebuildControlPanel(width, locale, strings);
    });
    container.add(stepHit);

    // Audio categories
    const categories: Array<{ id: AudioCategoryId; label: string }> = [
      { id: 'footsteps', label: strings.catFootsteps },
      { id: 'crowd', label: strings.catCrowd },
      { id: 'wind', label: strings.catWind },
      { id: 'mosque', label: strings.catMosque }
    ];

    categories.forEach((cat, idx) => {
      const rowY = py + 112 + idx * 52;
      const st = this.audioSystem.state[cat.id];
      const pct = Math.round(st.volume * 100);

      container.add(
        this.add.text(px + 14, rowY - 10, `${cat.label}: ${pct}%`, {
          fontFamily: UI_FONT,
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#ffffff'
        })
      );

      const volW = 74;
      const volH = 32;
      const volX = px + pw - 156;
      const volBg = this.add.graphics();
      volBg.fillStyle(0x1e314d, 1);
      volBg.fillRoundedRect(volX, rowY - 14, volW, volH, 7);
      container.add(volBg);

      container.add(
        this.add
          .text(volX + volW / 2, rowY + 2, 'VOL +', {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#facc15'
          })
          .setOrigin(0.5)
      );

      const volHit = this.add.zone(volX + volW / 2, rowY + 2, volW, volH).setInteractive();
      volHit.on('pointerup', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
        ev.stopPropagation();
        this.audioSystem.unlock();
        const nextVol = st.volume >= 0.99 ? 0.25 : Math.min(1, st.volume + 0.25);
        this.audioSystem.setCategoryVolume(cat.id, nextVol);
        this.rebuildControlPanel(width, locale, strings);
      });
      container.add(volHit);

      const muteW = 68;
      const muteH = 32;
      const muteX = px + pw - 76;
      const muteBg = this.add.graphics();
      muteBg.fillStyle(st.muted ? 0x991b1b : 0x1e314d, 1);
      muteBg.fillRoundedRect(muteX, rowY - 14, muteW, muteH, 7);
      container.add(muteBg);

      container.add(
        this.add
          .text(muteX + muteW / 2, rowY + 2, st.muted ? strings.muteLabel : strings.unmuteLabel, {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffffff'
          })
          .setOrigin(0.5)
      );

      const muteHit = this.add
        .zone(muteX + muteW / 2, rowY + 2, muteW, muteH)
        .setInteractive();
      muteHit.on('pointerup', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
        ev.stopPropagation();
        this.audioSystem.unlock();
        this.audioSystem.toggleCategoryMute(cat.id);
        this.rebuildControlPanel(width, locale, strings);
      });
      container.add(muteHit);
    });

    this.panelContainer = container;
  }
}
